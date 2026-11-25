<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\Controller;
use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\University;
use App\Models\UniversityOpportunity;
use App\Models\UniversityPartnership;
use App\Models\UniversityStudent;
use App\Models\Company;
use App\Services\UniversityNotifier;
use Illuminate\Http\Request;

/**
 * Annuaire des établissements (étudiants & entreprises) + partenariats côté entreprise
 * Emplacement : app/Http/Controllers/University/DirectoryController.php
 */
class DirectoryController extends Controller
{
    use PublicUrl;

    public function index(Request $r)
    {
        $q = University::query();
        if ($s = trim((string) $r->query('q', ''))) {
            $q->where(fn ($w) => $w->where('name', 'ilike', "%$s%")->orWhere('city', 'ilike', "%$s%"));
        }
        return ['universities' => $q->where('name', '!=', '')->orderBy('name')->limit(30)
            ->get(['id', 'name', 'type', 'city', 'region', 'logo_path'])];
    }

    public function show(int $id)
    {
        $u = University::with(['departments.programs:id,department_id,name,level', 'programs:id,university_id,department_id,name,level'])->findOrFail($id);
        return ['university' => $u->only(['id', 'name', 'type', 'description', 'address', 'city', 'region', 'country', 'latitude', 'longitude', 'website', 'logo_path']),
                'departments' => $u->departments, 'programs' => $u->programs];
    }

    /* ----- Côté entreprise ----- */

    /** IDs des entreprises de l'utilisateur (propriétaire ou membre). */
    private function companyIds(Request $r)
    {
        $user = $r->user();
        abort_unless($user && $user->role === 'company', 403, 'Réservé aux comptes entreprise.');

        $ids = Company::where('owner_user_id', $user->id)->pluck('id')
            ->merge($user->memberCompanies()->get()->pluck('id'))
            ->map(fn ($x) => (int) $x)
            ->unique()
            ->values();

        abort_if($ids->isEmpty(), 403, "Aucune entreprise n'est rattachée à votre compte.");

        return $ids;
    }

    /** Entreprise « active » : celle passée dans la requête (si elle vous appartient), sinon la première. */
    private function company(Request $r): Company
    {
        $ids = $this->companyIds($r);
        $wanted = (int) $r->input('company_id', 0);
        $id = $ids->contains($wanted) ? $wanted : $ids->first();

        return Company::findOrFail($id);
    }

    private function partnershipRow(UniversityPartnership $p): array
    {
        $u = $p->university;

        return [
            'id'            => $p->id,
            'status'        => $p->status,
            'initiated_by'  => $p->initiated_by,
            'message'       => $p->message,
            'started_at'    => $p->started_at,
            'ended_at'      => $p->ended_at,
            'created_at'    => $p->created_at,
            'university_id' => $p->university_id,
            'company_id'    => $p->company_id,
            'university'    => $u ? [
                'id'       => $u->id,
                'name'     => $u->name,
                'city'     => $u->city,
                'logo_url' => $this->publicUrl($u->logo_path),
            ] : null,
        ];
    }

    public function companyPartnerships(Request $r)
    {
        $ids = $this->companyIds($r);

        $rows = UniversityPartnership::with('university:id,name,city,logo_path')
            ->whereIn('company_id', $ids)
            ->orderByRaw("case status when 'pending' then 0 when 'active' then 1 else 2 end")
            ->orderByDesc('updated_at')
            ->get();

        return ['partnerships' => $rows->map(fn ($p) => $this->partnershipRow($p))->values()];
    }

    /** Données communes aux notifications envoyées à l'université. */
    private function uniPayload(UniversityPartnership $p, ?Company $c): array
    {
        return [
            'partnership_id' => $p->id,
            'company_id'     => $p->company_id,
            'university_id'  => $p->university_id,
            'actor_kind'     => 'company',
            'actor_org_id'   => $c?->id,
        ];
    }

    public function companyRequest(Request $r)
    {
        $c = $this->company($r);
        $data = $r->validate(['university_id' => ['required', 'exists:universities,id'], 'message' => ['nullable', 'string', 'max:1000']]);

        $existing = UniversityPartnership::where('university_id', $data['university_id'])->where('company_id', $c->id)->first();
        if ($existing && in_array($existing->status, ['pending', 'active'], true)) {
            return response()->json(['message' => 'Un partenariat existe déjà avec cet établissement.'], 422);
        }
        $p = $existing ?: new UniversityPartnership(['university_id' => $data['university_id'], 'company_id' => $c->id]);
        $p->fill(['status' => 'pending', 'initiated_by' => 'company', 'message' => $data['message'] ?? null, 'started_at' => null, 'ended_at' => null])->save();

        UniversityNotifier::send(University::find($data['university_id'])?->user_id, 'university_partnership_request',
            'Demande de partenariat', ($c->getAttribute('name') ?? 'Une entreprise') . ' souhaite devenir partenaire.', $this->uniPayload($p, $c));

        return response()->json(['partnership_id' => $p->id], 201);
    }

    public function companyRespond(Request $r, int $id)
    {
        $ids = $this->companyIds($r);
        $data = $r->validate(['action' => ['required', 'in:accept,decline,end']]);
        $p = UniversityPartnership::whereIn('company_id', $ids)->findOrFail($id);
        $c = Company::find($p->company_id);
        $name = $c?->getAttribute('name') ?? 'Une entreprise';
        $uniUserId = $p->university?->user_id;

        if ($data['action'] === 'accept' && $p->status === 'pending' && $p->initiated_by === 'university') {
            $p->update(['status' => 'active', 'started_at' => now()]);
            UniversityNotifier::send($uniUserId, 'university_partnership_accepted',
                'Partenariat confirmé', "{$name} a accepté votre invitation.", $this->uniPayload($p, $c));
        } elseif ($data['action'] === 'decline' && $p->status === 'pending') {
            $p->update(['status' => 'declined']);
            UniversityNotifier::send($uniUserId, 'university_partnership_declined',
                'Invitation refusée', "{$name} a décliné votre invitation.", $this->uniPayload($p, $c));
        } elseif ($data['action'] === 'end' && $p->status === 'active') {
            $p->update(['status' => 'ended', 'ended_at' => now()]);
            UniversityNotifier::send($uniUserId, 'university_partnership_ended',
                'Partenariat terminé', "{$name} a mis fin au partenariat.", $this->uniPayload($p, $c));
        } else {
            abort(422, 'Action impossible.');
        }
        return ['ok' => true];
    }

    /** Offres diffusées par les universités partenaires actives (onglet « Offres diffusées » côté entreprise). */
    public function companyOpportunities(Request $r)
    {
        $ids = $this->companyIds($r);
        $uniIds = UniversityPartnership::whereIn('company_id', $ids)->where('status', 'active')->pluck('university_id');

        $rows = UniversityOpportunity::with(['university:id,name,city,logo_path', 'program:id,name'])
            ->whereIn('university_id', $uniIds)
            ->where('status', 'published')
            ->where(fn ($q) => $q->whereNull('company_id')->orWhereIn('company_id', $ids))
            ->orderByDesc('created_at')->limit(100)->get();

        return ['opportunities' => $rows->map(fn ($o) => [
            'id'           => $o->id,
            'title'        => $o->title,
            'type'         => $o->type,
            'description'  => $o->description,
            'deadline'     => optional($o->deadline)->format('Y-m-d'),
            'created_at'   => $o->created_at,
            'job_offer_id' => $o->job_offer_id,
            'program'      => $o->program?->name,
            'scope'        => $o->company_id ? 'mine' : 'network',
            'cover_url'    => $this->publicUrl($o->cover_path),
            'location'     => $o->location,
            'duration'     => $o->duration,
            'positions'    => $o->positions,
            'skills'       => $o->skills ?? [],
            'external_url' => $o->external_url,
            'contact_email' => $o->contact_email,
            'attachment_url'  => $this->publicUrl($o->attachment_path),
            'attachment_name' => $o->attachment_name,
            // Candidats que l'université recommande à cette entreprise
            'forwarded'    => $o->company_id && $ids->contains((int) $o->company_id)
                ? $o->applications()->with('user.professionalProfile')->where('status', 'forwarded')->get()->map(fn ($a) => [
                    'id'         => $a->id,
                    'user_id'    => $a->user_id,
                    'name'       => $a->user?->name,
                    'avatar_url' => $this->publicUrl($a->user?->professionalProfile?->avatar_path ?: $a->user?->avatar_path),
                    'letter'     => $a->cover_letter ? mb_strimwidth($a->cover_letter, 0, 160, '…') : null,
                    'cv_url'     => $this->publicUrl($a->cv_path),
                ])->values()
                : [],
            'reach'        => UniversityStudent::where('university_id', $o->university_id)
                ->where('verification_status', 'verified')
                ->when($o->program_id, fn ($q) => $q->where('program_id', $o->program_id))
                ->count(),
            'university'   => $o->university ? [
                'id'       => $o->university->id,
                'name'     => $o->university->name,
                'city'     => $o->university->city,
                'logo_url' => $this->publicUrl($o->university->logo_path),
            ] : null,
        ])->values()];
    }
}