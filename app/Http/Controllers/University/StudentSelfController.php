<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\Controller;
use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\Application;
use App\Models\University;
use App\Models\UniversityOpportunity;
use App\Models\UniversityOpportunityApplication;
use App\Models\UniversityStudent;
use App\Services\CollaborationNotifier;
use App\Services\UniversityNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

/** Côté étudiant : rattachement, offres de son université (+ candidature), badge public
 *  Emplacement : app/Http/Controllers/University/StudentSelfController.php */
class StudentSelfController extends Controller
{
    use PublicUrl;

    private function guardStudent(Request $r): void
    {
        abort_unless($r->user()->role === 'student', 403, 'Réservé aux comptes étudiants.');
    }

    public function mine(Request $r)
    {
        $this->guardStudent($r);
        $rows = UniversityStudent::with(['university:id,name,city,logo_path', 'program:id,name,level'])
            ->where('user_id', $r->user()->id)->orderByDesc('created_at')->get();
        return ['links' => $rows];
    }

    public function request(Request $r)
    {
        $this->guardStudent($r);
        $data = $r->validate([
            'university_id'  => ['required', 'exists:universities,id'],
            'program_id'     => ['nullable', Rule::exists('university_programs', 'id')->where('university_id', $r->input('university_id'))],
            'student_number' => ['nullable', 'string', 'max:60'],
            'level'          => ['nullable', 'string', 'max:30'],
            'academic_year'  => ['nullable', 'string', 'max:20'],
        ]);
        $user = $r->user();

        $existing = UniversityStudent::where('university_id', $data['university_id'])->where('user_id', $user->id)->first();
        if ($existing) {
            return response()->json(['message' => 'Vous avez déjà une demande ou un rattachement pour cet établissement.'], 422);
        }

        $link = UniversityStudent::create($data + [
            'user_id' => $user->id, 'full_name' => $user->name, 'email' => $user->email,
            'origin' => 'student', 'verification_status' => 'pending',
        ]);

        $uni = University::find($data['university_id']);
        UniversityNotifier::send($uni?->user_id, 'university_link_request',
            "Nouvelle demande de rattachement", "{$user->name} demande à être rattaché(e) à votre établissement.", ['student_id' => $link->id]);

        return response()->json(['link' => $link], 201);
    }

    public function cancel(Request $r, int $id)
    {
        $this->guardStudent($r);
        UniversityStudent::where('user_id', $r->user()->id)->where('verification_status', 'pending')->findOrFail($id)->delete();
        return response()->noContent();
    }

    /* ---------------- Offres de l'université ---------------- */

    private function myLinks(Request $r)
    {
        return UniversityStudent::where('user_id', $r->user()->id)->where('verification_status', 'verified')->get(['university_id', 'program_id']);
    }

    private function acceptedCount(): array
    {
        return ['applications as accepted_count' => fn ($q) => $q->where('status', 'accepted')];
    }

    /** Une offre est visible si l'étudiant est vérifié dans l'université (et la filière ciblée, le cas échéant).
     *  Les offres clôturées restent visibles (affichées « Offre clôturée »). */
    private function findOpportunity(Request $r, int $id): UniversityOpportunity
    {
        $o = UniversityOpportunity::with(['company', 'university:id,name,logo_path,city,address,website'])
            ->withCount($this->acceptedCount())
            ->whereIn('status', ['published', 'closed'])->findOrFail($id);
        $ok = $this->myLinks($r)->contains(fn ($l) => (int) $l->university_id === (int) $o->university_id
            && (! $o->program_id || (int) $o->program_id === (int) $l->program_id));
        abort_unless($ok, 403, "Cette offre n'est pas destinée à votre profil.");
        return $o;
    }

      private function myApp(UniversityOpportunity $o, $mine, ?int $profileId): ?array
    {
        if ($a = $mine->get($o->id)) {
            return [
                'id' => $a->id, 'status' => $a->status, 'created_at' => $a->created_at,
                'decided_at' => $a->decided_at, 'via_job_offer' => (bool) $a->application_id,
                'note' => $a->university_note, 'cover_letter' => $a->cover_letter,
                'cv_url' => $this->publicUrl($a->cv_path),
            ];
        }
        if ($o->job_offer_id && $profileId) {
            $app = Application::where('job_offer_id', $o->job_offer_id)->where('professional_profile_id', $profileId)->first();
            if ($app) {
                return ['id' => $app->id, 'status' => $app->status, 'created_at' => $app->created_at, 'decided_at' => null,
                        'via_job_offer' => true, 'note' => null, 'cover_letter' => null, 'cv_url' => null];
            }
        }
        return null;
    }

    private function format(UniversityOpportunity $o, $mine, ?int $profileId): array
    {
        $total    = $o->effectivePositions();
        $accepted = (int) ($o->accepted_count ?? 0);
        $closed   = $o->status === 'closed' || ($total && $accepted >= $total);

        return [
            'id' => $o->id, 'title' => $o->title, 'type' => $o->type, 'description' => $o->description,
            'deadline' => optional($o->deadline)->format('Y-m-d'), 'job_offer_id' => $o->job_offer_id,
            'created_at' => $o->created_at,
            'status' => $o->status,
            'is_closed' => $closed,
            'places_total' => $total,
            'accepted_count' => $accepted,
            'places_left' => $total ? max(0, $total - $accepted) : null,
            'university' => $o->university?->name,
            'university_logo' => $this->publicUrl($o->university?->logo_path),
            'company' => $o->company ? [
                'id' => $o->company->id, 'name' => $o->company->getAttribute('name'),
                'logo_path' => $o->company->getAttribute('logo_path'),
            ] : null,
                        'university_info' => [
                'city' => $o->university?->city, 'address' => $o->university?->address, 'website' => $o->university?->website,
            ],
            'cover_url' => $this->publicUrl($o->cover_path),
            'location' => $o->location, 'duration' => $o->duration, 'positions' => $total,
            'skills' => $o->skills ?? [],
            'contact_email' => $o->contact_email, 'external_url' => $o->external_url,
            'attachment_url' => $this->publicUrl($o->attachment_path), 'attachment_name' => $o->attachment_name,
            'my_application' => $this->myApp($o, $mine, $profileId),
        ];
    }

    /** Ce qui sera joint automatiquement à la candidature. */
    private function myProfileInfo(Request $r): array
    {
        $p = $r->user()->professionalProfile;
        return [
            'has_cv' => ! empty($p?->cv_path),
            'portfolio_slug' => $p?->portfolio?->public_slug,
        ];
    }

    public function opportunities(Request $r)
    {
        $this->guardStudent($r);
        $links = $this->myLinks($r);
        if ($links->isEmpty()) {
            return ['opportunities' => [], 'profile' => $this->myProfileInfo($r)];
        }

        $rows = UniversityOpportunity::with(['company','university:id,name,logo_path,city,address,website'])
            ->withCount($this->acceptedCount())
            ->whereIn('status', ['published', 'closed'])
            ->where(fn ($q) => $q->where('status', 'closed')->orWhereNull('deadline')->orWhere('deadline', '>=', today()))
            ->where(function ($q) use ($links) {
                foreach ($links as $l) {
                    $q->orWhere(fn ($w) => $w->where('university_id', $l->university_id)
                        ->where(fn ($p) => $p->whereNull('program_id')->orWhere('program_id', $l->program_id)));
                }
            })->orderByDesc('created_at')->limit(50)->get();

        $mine = UniversityOpportunityApplication::where('user_id', $r->user()->id)
            ->whereIn('university_opportunity_id', $rows->pluck('id'))->get()->keyBy('university_opportunity_id');
        $profileId = $r->user()->professionalProfile?->id;

        return [
            'opportunities' => $rows->map(fn ($o) => $this->format($o, $mine, $profileId))->values(),
            'profile' => $this->myProfileInfo($r),
        ];
    }

    /** Ouverture d'une offre : compte une vue par étudiant et par jour. */
    public function showOpportunity(Request $r, int $id)
    {
        $this->guardStudent($r);
        $o = $this->findOpportunity($r, $id);
        if (Cache::add("uoview:{$o->id}:{$r->user()->id}", 1, now()->addDay())) {
            $o->increment('views_count');
        }
        $mine = UniversityOpportunityApplication::where('user_id', $r->user()->id)->where('university_opportunity_id', $o->id)->get()->keyBy('university_opportunity_id');
        return ['opportunity' => $this->format($o, $mine, $r->user()->professionalProfile?->id), 'profile' => $this->myProfileInfo($r)];
    }

    /** Candidature à une offre rédigée par l'université (les offres liées à un partenaire passent par /applications). */
    public function applyOpportunity(Request $r, int $id)
    {
        $this->guardStudent($r);
        $o = $this->findOpportunity($r, $id);
        $user = $r->user();

        abort_if($o->job_offer_id, 422, "Cette offre appartient à une entreprise : postulez directement depuis sa fiche.");

        $total = $o->effectivePositions();
        abort_if($o->status === 'closed' || ($total && (int) $o->accepted_count >= $total), 422,
            'Offre clôturée : toutes les places ont été pourvues.');
        abort_if($o->deadline && $o->deadline->copy()->endOfDay()->isPast(), 422, 'Les candidatures sont closes pour cette offre.');

        if (UniversityOpportunityApplication::where('university_opportunity_id', $o->id)->where('user_id', $user->id)->exists()) {
            return response()->json(['message' => 'Vous avez déjà postulé à cette offre.'], 409);
        }

        $data = $r->validate([
            'cover_letter' => ['nullable', 'string', 'max:3000'],
            'cv'           => ['nullable', 'file', 'mimes:pdf,doc,docx', 'max:5120'],
        ]);

        $cv = $r->hasFile('cv') ? $r->file('cv')->store('opportunity-cv', 'public') : $user->professionalProfile?->cv_path;

        $app = UniversityOpportunityApplication::create([
            'university_opportunity_id' => $o->id,
            'user_id' => $user->id,
            'cover_letter' => $data['cover_letter'] ?? null,
            'cv_path' => $cv,
            'status' => 'sent',
        ]);

        if ($uni = University::find($o->university_id)) {
            CollaborationNotifier::opportunityApplied($o, $uni, $user, $app->id);
        }

        return response()->json(['application' => ['id' => $app->id, 'status' => $app->status]], 201);
    }

    public function withdrawOpportunity(Request $r, int $id)
    {
        $this->guardStudent($r);
        $app = UniversityOpportunityApplication::where('university_opportunity_id', $id)->where('user_id', $r->user()->id)->firstOrFail();
        abort_if($app->application_id, 422, 'Retirez cette candidature depuis la liste de vos candidatures.');
        abort_unless(in_array($app->status, ['sent', 'viewed', 'shortlisted'], true), 422, 'Impossible de retirer cette candidature.');
        $app->delete();
        return response()->noContent();
    }

    /** Badge public « profil vérifié par l'université » (affichable sur le profil / portfolio d'un talent). */
    public function badge(int $userId)
    {
        $link = UniversityStudent::with(['university:id,name,logo_path,city,address,website', 'program:id,name,level'])
            ->where('user_id', $userId)->where('verification_status', 'verified')->orderByDesc('verified_at')->first();

        return ['verified' => (bool) $link, 'badge' => $link ? [
            'university' => $link->university?->name,
            'logo_path'  => $link->university?->logo_path,
            'program'    => $link->program?->name,
            'level'      => $link->level,
            'verified_at' => $link->verified_at,
        ] : null];
    }
}