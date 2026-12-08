<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Admin\Concerns\NotifiesUsers;
use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Company;
use App\Models\University;
use App\Models\User;
use App\Models\VerificationRequest;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class OrganizationController extends Controller
{
    use NotifiesUsers;

    /* ============================ ENTREPRISES ============================ */

    public function companies(Request $request)
    {
        $q = Company::query()
            ->with('owner:id,name,email,status')
            ->withCount(['employees', 'jobOffers', 'resourceRequests', 'resourceOffers']);

        if ($request->boolean('trashed')) {
            $q->onlyTrashed();
        }
        $this->applyCommonFilters($q, $request, ['name', 'city', 'industry']);

        return $q->orderByDesc('created_at')->paginate($this->perPage($request));
    }

    public function showCompany($id)
    {
        $company = Company::withTrashed()
            ->with('owner:id,name,email,status,last_login_at')
            ->withCount(['employees', 'jobOffers', 'resourceRequests', 'resourceOffers'])
            ->findOrFail($id);

        return response()->json([
            'company'       => $company,
            'job_offers'    => $company->jobOffers()->latest()->limit(5)->get(['id', 'title', 'status', 'offer_type', 'created_at']),
            'requests'      => $company->resourceRequests()->latest()->limit(5)->get(['id', 'title', 'status', 'created_at']),
            'verifications' => VerificationRequest::where('verifiable_type', Company::class)->where('verifiable_id', $company->id)
                                ->latest()->limit(5)->get(['id', 'status', 'review_note', 'created_at']),
        ]);
    }

    public function verifyCompany(Request $request, $id)
    {
        $company = Company::withTrashed()->findOrFail($id);

        return $this->setVerified($request, $company, 'company', $company->owner_user_id);
    }

    public function destroyCompany(Request $request, $id)
    {
        $company = Company::findOrFail($id);
        $company->delete(); // SoftDeletes

        AdminAuditLog::record($request, 'company.delete', $company, "Entreprise « {$company->name} » supprimée (restaurable)");

        return response()->json(['message' => 'Entreprise supprimée (restaurable).']);
    }

    public function restoreCompany(Request $request, $id)
    {
        $company = Company::onlyTrashed()->findOrFail($id);
        $company->restore();

        AdminAuditLog::record($request, 'company.restore', $company, "Entreprise « {$company->name} » restaurée");

        return response()->json(['message' => 'Entreprise restaurée.']);
    }

    /* ============================ UNIVERSITÉS ============================ */

    public function universities(Request $request)
    {
        $q = University::query()->withCount(['students', 'opportunities', 'partnerships', 'conventions']);

        $this->applyCommonFilters($q, $request, ['name', 'city', 'region']);

        $page = $q->orderByDesc('created_at')->paginate($this->perPage($request));

        $ownerIds = $page->getCollection()->map(fn ($u) => $u->owner_user_id ?? $u->user_id)->filter()->unique();
        $owners   = User::whereIn('id', $ownerIds)->get(['id', 'name', 'email', 'status'])->keyBy('id');

        return $page->through(function ($u) use ($owners) {
            $arr = $u->toArray();
            $arr['owner'] = $owners->get($u->owner_user_id ?? $u->user_id);
            return $arr;
        });
    }

    public function showUniversity($id)
    {
        $uni = University::withCount(['students', 'opportunities', 'partnerships', 'conventions', 'departments', 'programs'])->findOrFail($id);

        return response()->json([
            'university'    => $uni,
            'owner'         => User::find($uni->owner_user_id ?? $uni->user_id, ['id', 'name', 'email', 'status', 'last_login_at']),
            'verifications' => VerificationRequest::where('verifiable_type', University::class)->where('verifiable_id', $uni->id)
                                ->latest()->limit(5)->get(['id', 'status', 'review_note', 'created_at']),
        ]);
    }

    public function verifyUniversity(Request $request, $id)
    {
        $uni = University::findOrFail($id);

        return $this->setVerified($request, $uni, 'university', $uni->owner_user_id ?? $uni->user_id);
    }

    /* ============================ HELPERS ============================ */

    private function setVerified(Request $request, Model $org, string $type, ?int $ownerId)
    {
        $data = $request->validate([
            'verified' => ['required', 'boolean'],
            'note'     => ['nullable', 'string', 'max:500'],
        ]);

        $verified = (bool) $data['verified'];
        $org->is_verified = $verified;
        $org->save();

        // Si on valide directement, on solde les demandes en attente
        if ($verified) {
            VerificationRequest::where('verifiable_type', get_class($org))
                ->where('verifiable_id', $org->getKey())
                ->where('status', 'pending')
                ->update([
                    'status'      => 'approved',
                    'reviewed_by' => $request->user()->id,
                    'reviewed_at' => now(),
                    'review_note' => $data['note'] ?? 'Validée par l\'administrateur',
                ]);
        }

        $label = $type === 'company' ? 'entreprise' : 'université';

        $this->notifyUser(
            $ownerId ? User::find($ownerId) : null,
            $verified ? 'verification.approved' : 'verification.revoked',
            $verified ? "Votre {$label} est maintenant vérifiée" : "Le badge de vérification de votre {$label} a été retiré",
            $data['note'] ?? null,
            $org
        );

        AdminAuditLog::record(
            $request,
            "{$type}." . ($verified ? 'verify' : 'unverify'),
            $org,
            ($verified ? 'Vérification' : 'Retrait de la vérification') . " : {$org->name}",
            ['note' => $data['note'] ?? null]
        );

        return response()->json([
            'message'     => $verified ? 'Organisation vérifiée.' : 'Vérification retirée.',
            'is_verified' => $verified,
        ]);
    }

    private function applyCommonFilters($q, Request $request, array $searchCols): void
    {
        if ($s = trim((string) $request->query('q', ''))) {
            $like = '%' . mb_strtolower($s) . '%';
            $q->where(function ($w) use ($like, $searchCols) {
                foreach ($searchCols as $i => $col) {
                    $i === 0 ? $w->whereRaw("LOWER({$col}) LIKE ?", [$like]) : $w->orWhereRaw("LOWER({$col}) LIKE ?", [$like]);
                }
            });
        }

        if ($request->query('verified') === '1') {
            $q->where('is_verified', true);
        } elseif ($request->query('verified') === '0') {
            $q->where('is_verified', false);
        }
    }

    private function perPage(Request $request): int
    {
        return max(5, min(50, (int) $request->query('per_page', 15)));
    }
}
