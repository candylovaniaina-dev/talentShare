<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\UniversityOpportunity;
use App\Models\UniversityPartnership;
use App\Models\UniversityStudent;
use App\Services\CollaborationNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;


/** Emplacement : app/Http/Controllers/University/OpportunityController.php
 *  Diffusion d'offres (photo, lieu, durée, compétences, pièce jointe) + candidatures des étudiants. */
class OpportunityController extends BaseUniversityController
{
    use PublicUrl;

    private function activePartnerIds(int $uid)
    {
        return UniversityPartnership::where('university_id', $uid)->where('status', 'active')->pluck('company_id');
    }

    private function canWrite(Request $r): bool
    {
        return in_array($this->role($r), ['owner', 'admin', 'internship_office'], true);
    }

    private function row(UniversityOpportunity $o): array
    {
        return [
            'id' => $o->id, 'title' => $o->title, 'type' => $o->type, 'description' => $o->description,
            'deadline' => optional($o->deadline)->format('Y-m-d'), 'status' => $o->status,
            'job_offer_id' => $o->job_offer_id, 'program' => $o->program, 'created_at' => $o->created_at,
            'company' => $this->companyCard($o->company),
            'cover_url' => $this->publicUrl($o->cover_path),
            'location' => $o->location, 'duration' => $o->duration,
            'positions' => $o->positions,
            'places_total' => $o->effectivePositions(),
            'accepted_count' => (int) ($o->accepted_count ?? 0),
            'skills' => $o->skills ?? [],
            'contact_email' => $o->contact_email, 'external_url' => $o->external_url,
            'attachment_url' => $this->publicUrl($o->attachment_path), 'attachment_name' => $o->attachment_name,
            'views_count' => (int) $o->views_count,
            'applications_count' => (int) ($o->applications_count ?? 0),
            'new_applications_count' => (int) ($o->new_applications_count ?? 0),
        ];
    }

    public function index(Request $r)
    {
        $uid = $this->uni($r)->id;
        $rows = UniversityOpportunity::with(['company', 'program:id,name'])
            ->withCount([
                'applications',
                'applications as new_applications_count' => fn ($q) => $q->where('status', 'sent'),
                'applications as accepted_count' => fn ($q) => $q->where('status', 'accepted'),
            ])
            ->where('university_id', $uid)
            ->when($r->filled('status'), fn ($q) => $q->where('status', $r->query('status')))
            ->orderByDesc('created_at')->get();

        return ['opportunities' => $rows->map(fn ($o) => $this->row($o))->values()];
    }

    /** Offres de recrutement des entreprises partenaires que l'on peut diffuser. */
    public function candidates(Request $r)
    {
        $uid = $this->uni($r)->id;
        $ids = $this->activePartnerIds($uid);
        if ($ids->isEmpty() || ! Schema::hasTable('job_offers')) {
            return ['offers' => []];
        }
        $already = UniversityOpportunity::where('university_id', $uid)->whereNotNull('job_offer_id')->pluck('job_offer_id')->all();
        $names = DB::table('companies')->whereIn('id', $ids)->pluck('name', 'id');

        $offers = DB::table('job_offers')->whereIn('company_id', $ids)->orderByDesc('id')->limit(100)->get()
            ->reject(fn ($o) => in_array($o->id, $already, true))
            ->map(fn ($o) => [
                'id'           => $o->id,
                'title'        => $o->title ?? $o->name ?? ('Offre #' . $o->id),
                'type'         => $o->type ?? $o->contract_type ?? $o->offer_type ?? null,
                'company_id'   => $o->company_id,
                'company_name' => $names[$o->company_id] ?? null,
                'location'     => $o->location ?? $o->city ?? null,
            ])->values();

        return ['offers' => $offers];
    }

    /** Aperçu avant envoi : combien de personnes seront notifiées. */
    public function reach(Request $r)
    {
        $uni = $this->uni($r);
        return [
            'students' => UniversityStudent::where('university_id', $uni->id)->where('verification_status', 'verified')->whereNotNull('user_id')
                ->when($r->filled('program_id'), fn ($q) => $q->where('program_id', $r->query('program_id')))->count(),
            'companies' => UniversityPartnership::where('university_id', $uni->id)->where('status', 'active')->count(),
        ];
    }

    public function store(Request $r)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);
        $data = $r->validate([
            'job_offer_id' => ['nullable', 'integer'],
            'company_id'   => ['nullable', 'exists:companies,id'],
            'program_id'   => ['nullable', Rule::exists('university_programs', 'id')->where('university_id', $uni->id)],
            'title'        => ['required_without:job_offer_id', 'nullable', 'string', 'max:200'],
            'type'         => ['nullable', Rule::in(['stage', 'alternance', 'premier_emploi', 'autre'])],
            'description'  => ['nullable', 'string', 'max:3000'],
            'deadline'     => ['nullable', 'date', 'after_or_equal:today'],
            'location'     => ['nullable', 'string', 'max:150'],
            'duration'     => ['nullable', 'string', 'max:80'],
            'positions'    => ['nullable', 'integer', 'min:1', 'max:999'],
            'skills'       => ['nullable', 'string'],
            'contact_email' => ['nullable', 'email', 'max:150'],
            'external_url' => ['nullable', 'url', 'max:300'],
            'cover'        => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'attachment'   => ['nullable', 'file', 'mimes:pdf,doc,docx', 'max:8192'],
        ]);

        $partners = $this->activePartnerIds($uni->id);

        if (! empty($data['job_offer_id'])) {
            $offer = Schema::hasTable('job_offers') ? DB::table('job_offers')->where('id', $data['job_offer_id'])->first() : null;
            abort_unless($offer && $partners->contains($offer->company_id), 422, "Cette offre n'appartient pas à une entreprise partenaire.");
            $data['company_id'] = $offer->company_id;
            $data['title'] = $data['title'] ?? ($offer->title ?? $offer->name ?? 'Offre partenaire');
            $raw = strtolower((string) ($offer->type ?? $offer->contract_type ?? $offer->offer_type ?? ''));
            $data['type'] = str_contains($raw, 'altern') ? 'alternance'
                : (str_contains($raw, 'stage') || str_contains($raw, 'intern') ? 'stage'
                : (preg_match('/cdi|cdd|emploi|permanent|job/', $raw) ? 'premier_emploi' : 'autre'));
        } elseif (! empty($data['company_id'])) {
            abort_unless($partners->contains((int) $data['company_id']), 422, "Cette entreprise n'est pas une partenaire active.");
        }

        $skills = collect(json_decode($data['skills'] ?? '[]', true) ?: [])
            ->map(fn ($s) => trim((string) $s))->filter()->unique()->take(12)->values()->all();

        $attrs = collect($data)->only(['job_offer_id', 'company_id', 'program_id', 'title', 'type', 'description', 'deadline',
            'location', 'duration', 'positions', 'contact_email', 'external_url'])->all();

        $o = UniversityOpportunity::create(array_merge($attrs, [
            'university_id'   => $uni->id,
            'status'          => 'published',
            'type'            => $attrs['type'] ?? 'stage',
            'created_by'      => $r->user()->id,
            'skills'          => $skills ?: null,
            'cover_path'      => $r->hasFile('cover') ? $r->file('cover')->store('opportunity-covers', 'public') : null,
            'attachment_path' => $r->hasFile('attachment') ? $r->file('attachment')->store('opportunity-files', 'public') : null,
            'attachment_name' => $r->hasFile('attachment') ? $r->file('attachment')->getClientOriginalName() : null,
        ]));

        $notified = CollaborationNotifier::opportunityBroadcast($o, $uni);

        return response()->json(['opportunity_id' => $o->id, 'notified' => $notified], 201);
    }

    public function update(Request $r, int $id)
    {
        $this->requireWrite($r);
        $o = UniversityOpportunity::where('university_id', $this->uni($r)->id)->findOrFail($id);
        $data = $r->validate([
            'title'         => ['sometimes', 'string', 'max:200'],
            'description'   => ['nullable', 'string', 'max:3000'],
            'deadline'      => ['nullable', 'date'],
            'status'        => ['sometimes', Rule::in(['draft', 'published', 'closed'])],
            'location'      => ['nullable', 'string', 'max:150'],
            'duration'      => ['nullable', 'string', 'max:80'],
            'positions'     => ['nullable', 'integer', 'min:1', 'max:999'],
            'contact_email' => ['nullable', 'email', 'max:150'],
            'external_url'  => ['nullable', 'url', 'max:300'],
        ]);

        $o->fill($data);
        $total    = $o->effectivePositions();
        $accepted = $o->acceptedCount();

        abort_if($total && $accepted > $total, 422, "Vous avez déjà accepté {$accepted} étudiant(s) : le nombre de places ne peut pas être inférieur.");
        abort_if(($data['status'] ?? null) === 'published' && $total && $accepted >= $total, 422,
            "Toutes les places sont pourvues ({$accepted}/{$total}). Augmentez le nombre de places avant de republier.");

        $o->save();
        return ['ok' => true];
    }

    public function destroy(Request $r, int $id)
    {
        $this->requireWrite($r);
        $o = UniversityOpportunity::where('university_id', $this->uni($r)->id)->findOrFail($id);
        foreach ([$o->cover_path, $o->attachment_path] as $p) {
            if ($p) Storage::disk('public')->delete($p);
        }
        $o->delete();
        return response()->noContent();
    }

    /* ---------------- Candidatures ---------------- */

    public function applications(Request $r, int $id)
    {
        $uni = $this->uni($r);
        $o = UniversityOpportunity::where('university_id', $uni->id)->findOrFail($id);

        $rows = $o->applications()->with('user.professionalProfile.portfolio')
            ->orderByRaw("case status when 'sent' then 0 when 'viewed' then 1 when 'shortlisted' then 2 when 'forwarded' then 3 else 4 end")
            ->orderByDesc('created_at')->get();

        if ($this->canWrite($r)) {
            foreach ($rows->where('status', 'sent') as $a) {
                $a->update(['status' => 'viewed']);
                CollaborationNotifier::applicationReviewed($o, $uni, (int) $a->user_id, 'viewed', $a->id);
            }
        }

        $students = UniversityStudent::with('program:id,name')->where('university_id', $uni->id)
            ->whereIn('user_id', $rows->pluck('user_id'))->get()->keyBy('user_id');

        return [
            'offer' => [
                'status' => $o->status,
                'places_total' => $o->effectivePositions(),
                'accepted_count' => $o->acceptedCount(),
            ],
            'applications' => $rows->map(function ($a) use ($students) {
                $s = $students->get($a->user_id);
                return [
                    'id' => $a->id, 'status' => $a->status, 'cover_letter' => $a->cover_letter,
                    'cv_url' => $this->publicUrl($a->cv_path), 'created_at' => $a->created_at,
                                        'decided_at' => $a->decided_at, 'note' => $a->university_note,
                    'portfolio_slug' => $a->user?->professionalProfile?->portfolio?->public_slug,
                    'via_job_offer' => (bool) $a->application_id,
                    'student' => [
                        'user_id' => $a->user_id, 'name' => $a->user?->name, 'email' => $a->user?->email,
                        'avatar_url' => $this->publicUrl($a->user?->professionalProfile?->avatar_path ?: $a->user?->avatar_path),
                        'program' => $s?->program?->name, 'level' => $s?->level,
                    ],
                ];
            })->values(),
        ];
    }

    public function review(Request $r, int $id, int $appId)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);

        $data = $r->validate([
            'status' => ['required', Rule::in(['viewed', 'shortlisted', 'forwarded', 'accepted', 'rejected'])],
            'note'   => ['nullable', 'string', 'max:1000'],
        ]);

        $res = DB::transaction(function () use ($uni, $id, $appId, $data) {
            // Verrou : évite de dépasser le nombre de places si deux acceptations arrivent en même temps
            $o = UniversityOpportunity::where('university_id', $uni->id)->lockForUpdate()->findOrFail($id);
            $a = $o->applications()->with('user')->findOrFail($appId);

            abort_if($a->application_id, 422, "Cette candidature est suivie directement par l'entreprise.");
            abort_if($data['status'] === 'forwarded' && ! $o->company_id, 422, "Cette offre n'est liée à aucune entreprise partenaire.");

            $total = $o->effectivePositions();
            if ($data['status'] === 'accepted' && $a->status !== 'accepted') {
                $accepted = $o->acceptedCount();
                abort_if($total && $accepted >= $total, 422, "Toutes les places sont pourvues ({$accepted}/{$total}).");
            }

            $a->update([
                'status' => $data['status'],
                'university_note' => $data['note'] ?? $a->university_note,
                'decided_at' => in_array($data['status'], ['accepted', 'rejected'], true) ? now() : $a->decided_at,
            ]);

            $closed = false;
            $autoRejected = collect();
            $acceptedNow = $o->acceptedCount();

            if ($data['status'] === 'accepted' && $total && $acceptedNow >= $total) {
                $o->update(['status' => 'closed']);
                $closed = true;
                $autoRejected = $o->applications()->whereNull('application_id')
                    ->whereIn('status', ['sent', 'viewed', 'shortlisted'])->where('id', '!=', $a->id)->get();
                foreach ($autoRejected as $p) {
                    $p->update(['status' => 'rejected', 'decided_at' => now(),
                        'university_note' => 'Offre clôturée : toutes les places ont été pourvues.']);
                }
            }

            return compact('o', 'a', 'closed', 'autoRejected', 'acceptedNow', 'total');
        });

        ['o' => $o, 'a' => $a] = $res;

        CollaborationNotifier::applicationReviewed($o, $uni, (int) $a->user_id, $data['status'], $a->id);
        if ($data['status'] === 'forwarded') {
            CollaborationNotifier::candidateForwarded($o, $uni, $a);
        }
        foreach ($res['autoRejected'] as $p) {
            CollaborationNotifier::applicationReviewed($o, $uni, (int) $p->user_id, 'rejected', $p->id);
        }

        return [
            'ok' => true,
            'status' => $a->status,
            'accepted_count' => $res['acceptedNow'],
            'places_total' => $res['total'],
            'offer_closed' => $res['closed'],
            'auto_rejected_ids' => $res['autoRejected']->pluck('id')->values(),
        ];
    }
}