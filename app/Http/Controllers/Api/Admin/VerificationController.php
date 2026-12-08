<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Admin\Concerns\NotifiesUsers;
use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Company;
use App\Models\ProfessionalProfile;
use App\Models\University;
use App\Models\VerificationRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VerificationController extends Controller
{
    use NotifiesUsers;

    private const TYPES = [
        'company'    => Company::class,
        'university' => University::class,
        'profile'    => ProfessionalProfile::class,
    ];

    public function index(Request $request)
    {
        $status = $request->query('status', 'pending');

        $q = VerificationRequest::query()->with(['verifiable', 'requester:id,name,email', 'reviewer:id,name']);

        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $q->where('status', $status);
        }

        if (isset(self::TYPES[$request->query('type')])) {
            $q->where('verifiable_type', self::TYPES[$request->query('type')]);
        }

        $page = $q->orderByDesc('created_at')->paginate(max(5, min(50, (int) $request->query('per_page', 15))));

        $counts = VerificationRequest::selectRaw('status, COUNT(*) as c')->groupBy('status')->pluck('c', 'status');

        return response()->json([
            'data'   => $page->getCollection()->map(fn ($v) => $this->present($v))->values(),
            'meta'   => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
            'counts' => [
                'pending'  => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
            ],
        ]);
    }

    // ⚠ Le paramètre de route doit s'appeler {verificationRequest} (même nom que la variable)
    public function review(Request $request, VerificationRequest $verificationRequest)
    {
        $data = $request->validate([
            'status'      => ['required', 'in:approved,rejected'],
            'review_note' => ['required_if:status,rejected', 'nullable', 'string', 'max:1000'],
        ], [
            'review_note.required_if' => 'Un motif est obligatoire pour refuser une demande.',
        ]);

        if ($verificationRequest->status !== 'pending') {
            return response()->json(['message' => 'Cette demande a déjà été traitée.'], 409);
        }

        $verificationRequest->forceFill([
            'status'      => $data['status'],
            'review_note' => $data['review_note'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ])->save();

        $target = $verificationRequest->verifiable;

        if ($data['status'] === 'approved' && $target) {
            $target->is_verified = true;
            $target->save();
        }

        $approved = $data['status'] === 'approved';

        $this->notifyUser(
            $verificationRequest->requester,
            $approved ? 'verification.approved' : 'verification.rejected',
            $approved ? 'Demande de vérification acceptée' : 'Demande de vérification refusée',
            $approved ? 'Votre badge « vérifié » est maintenant actif.' : ($data['review_note'] ?? null),
            $verificationRequest
        );

        AdminAuditLog::record(
            $request,
            'verification.' . $data['status'],
            $verificationRequest,
            ($approved ? 'Validation' : 'Refus') . ' de la demande #' . $verificationRequest->id,
            ['target_type' => class_basename($verificationRequest->verifiable_type), 'target_id' => $verificationRequest->verifiable_id, 'note' => $data['review_note'] ?? null]
        );

        return response()->json(['message' => $approved ? 'Demande approuvée.' : 'Demande refusée.', 'data' => $this->present($verificationRequest->fresh(['verifiable', 'requester', 'reviewer']))]);
    }

    private function present(VerificationRequest $v): array
    {
        $target = $v->verifiable;
        $type = array_search($v->verifiable_type, self::TYPES, true) ?: 'other';

        $name = match ($type) {
            'company', 'university' => $target?->name,
            'profile'               => $target?->headline,
            default                 => null,
        };

        $photo = match ($type) {
            'company', 'university' => $target?->logo_path,
            'profile'               => $target?->avatar_path,
            default                 => null,
        };

        $doc = $v->document_path;
        $docUrl = $doc ? (preg_match('#^https?://#', $doc) ? $doc : Storage::disk('public')->url($doc)) : null;

        return [
            'id'            => $v->id,
            'type'          => $type,
            'target_id'     => $v->verifiable_id,
            'target_name'   => $name ?: '(élément supprimé)',
            'target_exists' => (bool) $target,
            'target_photo'  => $photo,
            'status'        => $v->status,
            'document_url'  => $docUrl,
            'review_note'   => $v->review_note,
            'requester'     => $v->requester ? ['id' => $v->requester->id, 'name' => $v->requester->name, 'email' => $v->requester->email] : null,
            'reviewer'      => $v->reviewer ? ['id' => $v->reviewer->id, 'name' => $v->reviewer->name] : null,
            'created_at'    => $v->created_at,
            'reviewed_at'   => $v->reviewed_at ?? null,
        ];
    }
}