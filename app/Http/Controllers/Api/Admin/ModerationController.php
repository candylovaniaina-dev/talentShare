<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Admin\Concerns\NotifiesUsers;
use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\JobOffer;
use App\Models\Mission;
use App\Models\ResourceOffer;
use App\Models\ResourceRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ModerationController extends Controller
{
    use NotifiesUsers;

    /* ============================ RECRUTEMENT (job_offers) ============================ */

    public function jobOffers(Request $request)
    {
        $q = JobOffer::query()->with('company:id,name')->withCount('applications');

        $this->filters($q, $request, 'title', ['draft', 'published', 'closed', 'expired']);

        return $q->orderByDesc('created_at')->paginate($this->perPage($request));
    }

    public function setJobOfferStatus(Request $request, $id)
    {
        $data  = $this->validateModeration($request);
        $offer = JobOffer::with('company')->findOrFail($id);
        $old   = $offer->status;

        $offer->status = $data['status'];
        $offer->save();

        $this->afterModeration($request, 'job_offer', $offer, $old, $data, User::find($offer->created_by));

        return response()->json(['message' => 'Statut de l\'offre mis à jour.', 'status' => $offer->status]);
    }

    /* ============================ DEMANDES DE RESSOURCES ============================ */

    public function resourceRequests(Request $request)
    {
        $q = ResourceRequest::query()->with(['company:id,name', 'creator:id,name'])->withCount('proposals');

        $this->filters($q, $request, 'title', ['draft', 'published', 'paused', 'closed', 'filled', 'expired']);

        return $q->orderByDesc('created_at')->paginate($this->perPage($request));
    }

    public function setResourceRequestStatus(Request $request, $id)
    {
        $data = $this->validateModeration($request);
        $req  = ResourceRequest::findOrFail($id);
        $old  = $req->status;

        $req->status        = $data['status'];
        $req->closed_reason = $data['status'] === 'closed' ? 'admin' : null;
        $req->closed_at     = $data['status'] === 'closed' ? now() : null;
        $req->save();

        $this->afterModeration($request, 'resource_request', $req, $old, $data, User::find($req->created_by));

        return response()->json(['message' => 'Statut de la demande mis à jour.', 'status' => $req->status]);
    }

    /* ============================ RESSOURCES PARTAGÉES (resource_offers) ============================ */

    public function resourceOffers(Request $request)
    {
        $q = ResourceOffer::query()->with(['company:id,name', 'profile:id,user_id,headline']);

        $this->filters($q, $request, 'title', ['draft', 'published', 'closed']);

        return $q->orderByDesc('created_at')->paginate($this->perPage($request));
    }

    public function setResourceOfferStatus(Request $request, $id)
    {
        $data  = $this->validateModeration($request);
        $offer = ResourceOffer::with('company')->findOrFail($id);
        $old   = $offer->status;

        $offer->status = $data['status'];
        $offer->save();

        $owner = $offer->company?->owner_user_id ? User::find($offer->company->owner_user_id) : null;
        $this->afterModeration($request, 'resource_offer', $offer, $old, $data, $owner);

        return response()->json(['message' => 'Statut de la ressource mis à jour.', 'status' => $offer->status]);
    }

    /* ============================ MISSIONS (lecture seule) ============================ */

    public function missions(Request $request)
    {
        $q = Mission::query()->with([
            'requestingCompany:id,name',
            'supplyingCompany:id,name',
            'professionalProfile:id,user_id,headline',
        ]);

        $this->filters($q, $request, 'title', ['pending_employee', 'planned', 'active', 'completed', 'cancelled', 'trial']);

        if ($request->filled('contract_type')) {
            $q->where('contract_type', $request->query('contract_type'));
        }

        return $q->orderByDesc('created_at')->paginate($this->perPage($request));
    }

    /* ============================ CONVENTIONS (lecture seule) ============================ */

    public function conventions(Request $request)
    {
        $q = DB::table('university_conventions as c')
            ->leftJoin('universities as u', 'u.id', '=', 'c.university_id')
            ->leftJoin('companies as co', 'co.id', '=', 'c.company_id')
            ->select('c.id', 'c.title', 'c.type', 'c.status', 'c.start_date', 'c.end_date', 'c.created_at',
                     'u.name as university_name', 'co.name as company_name');

        if ($s = trim((string) $request->query('q', ''))) {
            $q->whereRaw('LOWER(c.title) LIKE ?', ['%' . mb_strtolower($s) . '%']);
        }
        if ($request->filled('status')) {
            $q->where('c.status', $request->query('status'));
        }

        return $q->orderByDesc('c.created_at')->paginate($this->perPage($request));
    }

    /* ============================ HELPERS ============================ */

    private function filters($q, Request $request, string $titleCol, array $statuses): void
    {
        if ($s = trim((string) $request->query('q', ''))) {
            $q->whereRaw("LOWER({$titleCol}) LIKE ?", ['%' . mb_strtolower($s) . '%']);
        }
        if (in_array($request->query('status'), $statuses, true)) {
            $q->where('status', $request->query('status'));
        }
    }

    private function validateModeration(Request $request): array
    {
        return $request->validate([
            'status' => ['required', 'in:published,closed'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
    }

    private function afterModeration(Request $request, string $kind, $model, string $old, array $data, ?User $owner): void
    {
        $title  = $model->title ?? ('#' . $model->getKey());
        $closed = $data['status'] === 'closed';

        $this->notifyUser(
            $owner,
            $closed ? 'moderation.closed' : 'moderation.restored',
            $closed ? "Votre publication « {$title} » a été fermée par la modération" : "Votre publication « {$title} » a été republiée",
            $data['reason'] ?? null,
            $model
        );

        AdminAuditLog::record(
            $request,
            "{$kind}.moderate",
            $model,
            "Modération « {$title} » : {$old} → {$data['status']}",
            ['from' => $old, 'to' => $data['status'], 'reason' => $data['reason'] ?? null]
        );
    }

    private function perPage(Request $request): int
    {
        return max(5, min(50, (int) $request->query('per_page', 15)));
    }
}
