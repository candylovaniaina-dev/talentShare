<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\Company;
use App\Models\University;
use App\Models\UniversityConvention;
use App\Models\UniversityConventionDocument;
use App\Models\User;
use App\Services\UniversityContext;
use App\Services\UniversityNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Page « Convention » partagée : l'université la pilote (démarrage, documents),
 * l'entreprise la consulte et ajoute ses propres documents,
 * l'étudiant peut consulter et signer.
 * Emplacement : app/Http/Controllers/University/ConventionAccessController.php
 */
class ConventionAccessController extends BaseUniversityController
{
    use PublicUrl;

    /** Rôles université autorisés à écrire. */
    private const WRITE_ROLES = ['owner', 'admin', 'internship_office'];

    /** IDs des entreprises de l'utilisateur (propriétaire ou membre). */
    protected function companyIds($user)
    {
        return Company::where('owner_user_id', $user->id)->pluck('id')
            ->merge($user->memberCompanies()->get()->pluck('id'))
            ->map(fn ($x) => (int) $x)
            ->unique()
            ->values();
    }

    /** @return array{0: UniversityConvention, 1: string, 2: ?University} */
    protected function resolve(Request $r, int $id): array
    {
        $user = $r->user();
        abort_unless($user, 401, 'Authentification requise.');

        $c = UniversityConvention::with([
            'student.program',
            'student.user.professionalProfile',
            'company',
        ])->findOrFail($id);

        // ---- Cas Université ----
        if ($user->role === 'university') {
            $ctx = UniversityContext::resolve($user);
            abort_unless($ctx, 403, "Aucun établissement n'est rattaché à votre compte.");

            $uni = $ctx['university'];
            if (! $uni instanceof University) {
                $uni = University::find(is_array($uni) ? ($uni['id'] ?? null) : null);
            }
            abort_unless($uni, 403, "Aucun établissement n'est rattaché à votre compte.");

            abort_unless(
                (int) $c->university_id === (int) $uni->id,
                403,
                'Accès refusé à cette convention.'
            );

            return [$c, 'university', $uni];
        }

        // ---- Cas Étudiant ----
        if ($user->role === 'student') {
            abort_unless(
                $c->student && (int) $c->student->user_id === (int) $user->id,
                403,
                'Accès refusé à cette convention.'
            );

            return [$c, 'student', null];
        }

        // ---- Cas Entreprise ----
        abort_unless(
            $c->company_id && $this->companyIds($user)->contains((int) $c->company_id),
            403,
            'Accès refusé à cette convention.'
        );

        return [$c, 'company', null];
    }

    /** L'utilisateur (côté université) a-t-il le droit d'écrire ? */
    protected function canWrite(Request $r): bool
    {
        $ctx = UniversityContext::resolve($r->user());

        return $ctx && in_array($ctx['role'] ?? null, self::WRITE_ROLES, true);
    }

    protected function ensureCanWrite(Request $r): void
    {
        abort_unless($this->canWrite($r), 403, "Vous n'avez pas les droits pour effectuer cette action.");
    }

    /**
     * Côté entreprise : liste des conventions conclues avec les universités.
     * GET /api/company/university-conventions
     */
    public function companyIndex(Request $r)
    {
        $user = $r->user();
        abort_unless($user, 401, 'Authentification requise.');

        $rows = UniversityConvention::with([
                'student.program',
                'student.user.professionalProfile',
                'company',
                'university',
            ])
            ->whereIn('company_id', $this->companyIds($user))
            // ->where('status', '!=', 'draft') // décommentez pour masquer les brouillons aux entreprises
            ->orderByDesc('updated_at')
            ->get();

        return [
            'conventions' => $rows->map(function ($c) {
                $s = $c->student;
                $u = $c->university;

                return [
                    'id'             => $c->id,
                    'title'          => $c->title,
                    'type'           => $c->type,
                    'status'         => $c->status,
                    'start_date'     => optional($c->start_date)->format('Y-m-d'),
                    'end_date'       => optional($c->end_date)->format('Y-m-d'),
                    'started_at'     => $c->started_at,
                    'academic_tutor' => $c->academic_tutor,
                    'company_tutor'  => $c->company_tutor,
                    'company_id'     => $c->company_id,
                    'updated_at'     => $c->updated_at,
                    'university'     => $u ? [
                        'id'       => $u->id,
                        'name'     => $u->name,
                        'city'     => $u->getAttribute('city'),
                        'logo_url' => $this->publicUrl($u->getAttribute('logo_path')),
                    ] : null,
                    'student'        => $s ? [
                        'id'         => $s->id,
                        'full_name'  => $s->full_name,
                        'level'      => $s->level,
                        'program'    => $s->program?->name,
                        'avatar_url' => $this->studentAvatar($s),
                    ] : null,
                ];
            })->values(),
        ];
    }

    public function show(Request $r, int $id)
    {
        [$c, $party, $uni] = $this->resolve($r, $id);

        // Côté entreprise/étudiant : on recharge l'université par son id
        $uni = $uni ?? University::find($c->university_id);

        $write = $party === 'university' ? $this->canWrite($r) : false;

        $docs = UniversityConventionDocument::where('convention_id', $c->id)
            ->latest()
            ->get();

        $names = User::whereIn('id', $docs->pluck('uploaded_by')->filter()->unique())
            ->pluck('name', 'id');

        $s = $c->student;

        return [
            'party'      => $party,
            // ✅ Le démarrage n'est autorisé qu'après signature complète de la convention
            'can_start'  => $party === 'university' && $write && ! $c->started_at
                            && $c->company_id && $c->status === 'signed',
            'can_upload' => $party === 'company' || $write,
            'convention' => [
                'id'             => $c->id,
                'title'          => $c->title,
                'type'           => $c->type,
                'status'         => $c->status,
                'start_date'     => optional($c->start_date)->format('Y-m-d'),
                'end_date'       => optional($c->end_date)->format('Y-m-d'),
                'started_at'     => $c->started_at,
                'academic_tutor' => $c->academic_tutor,
                'company_tutor'  => $c->company_tutor,
                'notes'          => $c->notes,
                'created_at'     => $c->created_at,
            ],
            'university' => $uni ? [
                'id'       => $uni->id,
                'name'     => $uni->name,
                'city'     => $uni->getAttribute('city'),
                'logo_url' => $this->publicUrl($uni->getAttribute('logo_path')),
            ] : null,
            'company' => $this->companyCard($c->company),
            'student' => $s ? [
                'id'         => $s->id,
                'name'       => $s->full_name,
                'program'    => $s->program?->name,
                'level'      => $s->level,
                'user_id'    => $s->user_id,
                'avatar_url' => $this->studentAvatar($s),
            ] : null,
            'documents' => $docs->map(fn ($d) => [
                'id'         => $d->id,
                'name'       => $d->original_name,
                'type'       => $d->type,
                'party'      => $d->party,
                'size'       => $d->size,
                'notes'      => $d->notes,
                'created_at' => $d->created_at,
                'uploader'   => $names[$d->uploaded_by] ?? null,
                'can_delete' => $d->party === $party,
            ]),
        ];
    }

    /** L'université démarre la collaboration (uniquement après signature complète). */
    public function start(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);

        abort_unless($party === 'university', 403, 'Seule l\'université peut démarrer la collaboration.');
        $this->ensureCanWrite($r);

        abort_if($c->started_at, 422, 'La collaboration est déjà démarrée.');
        abort_unless($c->company_id, 422, 'Aucune entreprise n\'est associée à cette convention.');

        // ✅ Vérification : la convention doit être signée par toutes les parties
        abort_unless(
            $c->status === 'signed',
            422,
            'La convention doit être signée par toutes les parties avant de démarrer la collaboration.'
        );

        $c->forceFill(['started_at' => now()])->save();

        $uniName = University::find($c->university_id)?->name ?? 'L\'université';

        UniversityNotifier::send(
            $c->company?->getAttribute('owner_user_id'),
            'university_collaboration_started',
            'Collaboration démarrée',
            "{$uniName} a démarré la collaboration « {$c->title} ».",
            ['convention_id' => $c->id]
        );

        if ($c->student?->user_id) {
            UniversityNotifier::send(
                $c->student->user_id,
                'university_collaboration_started',
                'Votre collaboration démarre',
                "« {$c->title} » est maintenant en cours.",
                ['convention_id' => $c->id]
            );
        }

        return ['ok' => true, 'started_at' => $c->started_at];
    }

    public function upload(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);

        if ($party === 'university') {
            $this->ensureCanWrite($r);
        }

        $data = $r->validate([
            'file'  => ['required', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:10240'],
            'type'  => ['nullable', Rule::in(['contract', 'agreement', 'attachment', 'other'])],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $file = $r->file('file');

        $doc = UniversityConventionDocument::create([
            'convention_id' => $c->id,
            'uploaded_by'   => $r->user()->id,
            'party'         => $party,
            'type'          => $data['type'] ?? 'attachment',
            'original_name' => $file->getClientOriginalName(),
            'path'          => $file->store('universities/convention-docs', 'public'),
            'size'          => $file->getSize(),
            'notes'         => $data['notes'] ?? null,
        ]);

        return response()->json(['document_id' => $doc->id], 201);
    }

    public function download(Request $r, int $id, int $file)
    {
        [$c] = $this->resolve($r, $id);

        $d = UniversityConventionDocument::where('convention_id', $c->id)->findOrFail($file);

        abort_unless(Storage::disk('public')->exists($d->path), 404, 'Fichier introuvable.');

        return Storage::disk('public')->download($d->path, $d->original_name);
    }

    public function destroyFile(Request $r, int $id, int $file)
    {
        [$c, $party] = $this->resolve($r, $id);

        $d = UniversityConventionDocument::where('convention_id', $c->id)->findOrFail($file);

        abort_unless(
            $d->party === $party,
            403,
            'Vous ne pouvez supprimer que vos propres documents.'
        );

        Storage::disk('public')->delete($d->path);
        $d->delete();

        return response()->noContent();
    }
}