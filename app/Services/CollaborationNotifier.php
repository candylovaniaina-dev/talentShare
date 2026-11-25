<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Company;
use App\Models\University;
use App\Models\UniversityOpportunity;
use App\Models\UniversityOpportunityApplication;
use App\Models\UniversityPartnership;
use App\Models\UniversityStudent;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Emplacement : app/Services/CollaborationNotifier.php
 * Centralise les notifications université <-> entreprise <-> étudiants.
 * S'appuie sur UniversityNotifier::send($userId, $type, $title, $body, $data).
 */
class CollaborationNotifier
{
    /** Propriétaire + membres actifs d'une entreprise. */
    public static function companyUserIds(?Company $c): Collection
    {
        if (! $c) {
            return collect();
        }

        return collect([$c->owner_user_id])
            ->merge($c->members()->where('status', 'active')->pluck('user_id'))
            ->filter()
            ->map(fn ($i) => (int) $i)
            ->unique()
            ->values();
    }

    /** Notifie toute l'équipe d'une entreprise. Retourne le nombre de destinataires. */
    public static function toCompany(?Company $c, string $type, string $title, string $body, array $data = []): int
    {
        $ids = self::companyUserIds($c);
        $ids->each(fn ($uid) => UniversityNotifier::send($uid, $type, $title, $body, $data));

        return $ids->count();
    }

    /** Invitation envoyée par l'université à une entreprise. */
    public static function partnershipInvite(UniversityPartnership $p, University $uni): int
    {
        return self::toCompany(
            Company::find($p->company_id),
            'university_partnership_invite',
            'Invitation de partenariat',
            "{$uni->name} souhaite collaborer avec vous.",
            [
                'partnership_id' => $p->id,
                'university_id'  => $uni->id,
                'company_id'     => $p->company_id,
                'actor_kind'     => 'university',
                'actor_org_id'   => $uni->id,
            ]
        );
    }

    /** L'université répond (accepte / refuse / met fin) : on prévient l'entreprise. */
    public static function partnershipUpdated(UniversityPartnership $p, University $uni, string $status): int
    {
        [$type, $title, $body] = match ($status) {
            'active'   => ['company_partnership_accepted', 'Partenariat confirmé', "{$uni->name} a accepté votre demande de partenariat."],
            'declined' => ['company_partnership_declined', 'Demande refusée', "{$uni->name} n'a pas donné suite à votre demande."],
            'ended'    => ['company_partnership_ended', 'Partenariat terminé', "{$uni->name} a mis fin au partenariat."],
            default    => [null, null, null],
        };
        if (! $type) {
            return 0;
        }

        return self::toCompany(Company::find($p->company_id), $type, $title, $body, [
            'partnership_id' => $p->id,
            'university_id'  => $uni->id,
            'actor_kind'     => 'university',
            'actor_org_id'   => $uni->id,
        ]);
    }

    /**
     * Après diffusion d'une offre : notifie les étudiants vérifiés concernés
     * et les entreprises (celle de l'offre, sinon tous les partenaires actifs).
     */
    public static function opportunityBroadcast(UniversityOpportunity $o, University $uni): array
    {
        $data = [
            'opportunity_id' => $o->id,
            'job_offer_id'   => $o->job_offer_id,
            'university_id'  => $uni->id,
            'company_id'     => $o->company_id,
            'actor_kind'     => 'university',
            'actor_org_id'   => $uni->id,
        ];

        // 1) Étudiants vérifiés (filière ciblée si renseignée)
        $studentIds = UniversityStudent::where('university_id', $uni->id)
            ->where('verification_status', 'verified')
            ->whereNotNull('user_id')
            ->when($o->program_id, fn ($q) => $q->where('program_id', $o->program_id))
            ->limit(500)
            ->pluck('user_id')
            ->unique();

        $studentIds->each(fn ($uid) => UniversityNotifier::send(
            $uid,
            'university_opportunity',
            'Nouvelle opportunité de votre université',
            $o->title,
            $data
        ));

        // 2) Entreprises
        if ($o->company_id) {
            $companies = Company::whereKey($o->company_id)->get();
            $title = 'Votre offre a été diffusée';
            $body  = "« {$o->title} » est maintenant visible par les étudiants de {$uni->name}.";
        } else {
            $ids = UniversityPartnership::where('university_id', $uni->id)->where('status', 'active')->pluck('company_id');
            $companies = Company::whereIn('id', $ids)->get();
            $title = 'Nouvelle offre diffusée par votre université partenaire';
            $body  = "{$uni->name} a diffusé « {$o->title} » auprès de ses étudiants.";
        }

        $companyCount = 0;
        foreach ($companies as $c) {
            $companyCount += self::toCompany($c, 'university_opportunity_published', $title, $body, $data);
        }

        return ['students' => $studentIds->count(), 'companies' => $companyCount];
    }

    /* ---------------- Candidatures aux offres diffusées ---------------- */

    /** Un étudiant postule : l'université est prévenue. */
    public static function opportunityApplied(UniversityOpportunity $o, University $uni, User $student, int $appId): void
    {
        UniversityNotifier::send($uni->user_id, 'university_opportunity_applied', 'Nouvelle candidature',
            "{$student->name} a postulé à « {$o->title} ».", [
                'opportunity_id' => $o->id, 'application_id' => $appId, 'university_id' => $uni->id, 'actor_id' => $student->id,
            ]);
    }

    /** L'université traite une candidature : l'étudiant est prévenu. */
    public static function applicationReviewed(UniversityOpportunity $o, University $uni, int $studentUserId, string $status, ?int $appId = null): void
    {
        $company = $o->company_id ? (Company::find($o->company_id)?->getAttribute('name') ?? "l'entreprise") : "l'entreprise";
        [$title, $body] = match ($status) {
            'viewed'      => ['Candidature consultée', "{$uni->name} a consulté votre candidature pour « {$o->title} »."],
            'shortlisted' => ['Candidature présélectionnée', "Bonne nouvelle : votre candidature pour « {$o->title} » est présélectionnée."],
            'forwarded'   => ['Candidature transmise', "{$uni->name} a transmis votre candidature à {$company}."],
            'accepted'    => ['Candidature acceptée', "Félicitations ! Votre candidature pour « {$o->title} » est acceptée."],
            'rejected'    => ['Candidature non retenue', "Votre candidature pour « {$o->title} » n'a pas été retenue."],
            default       => [null, null],
        };
        if (! $title) {
            return;
        }
        UniversityNotifier::send($studentUserId, 'university_application_update', $title, $body, [
            'opportunity_id' => $o->id, 'application_id' => $appId, 'status' => $status, 'university_id' => $uni->id,
            'actor_kind' => 'university', 'actor_org_id' => $uni->id,
        ]);
    }

    /** L'université recommande un candidat à l'entreprise liée à l'offre. */
    public static function candidateForwarded(UniversityOpportunity $o, University $uni, UniversityOpportunityApplication $a): int
    {
        return self::toCompany(Company::find($o->company_id), 'university_candidate_forwarded', 'Candidat recommandé par ' . $uni->name,
            ($a->user?->name ?? 'Un étudiant') . " est recommandé(e) pour « {$o->title} ».", [
                'opportunity_id' => $o->id, 'application_id' => $a->id, 'university_id' => $uni->id, 'company_id' => $o->company_id,
                'actor_kind' => 'university', 'actor_org_id' => $uni->id,
            ]);
    }

    /** Candidature déposée via /applications sur une offre diffusée par l'université de l'étudiant : on la reflète côté université. */
    public static function mirrorJobApplication(Application $app, User $user): void
    {
        UniversityOpportunity::where('job_offer_id', $app->job_offer_id)->where('status', 'published')->get()->each(function ($o) use ($app, $user) {
            $verified = UniversityStudent::where('university_id', $o->university_id)->where('user_id', $user->id)
                ->where('verification_status', 'verified')->exists();
            if (! $verified) {
                return;
            }
            $rec = UniversityOpportunityApplication::firstOrCreate(
                ['university_opportunity_id' => $o->id, 'user_id' => $user->id],
                ['application_id' => $app->id, 'cover_letter' => $app->cover_letter, 'cv_path' => $app->cv_path, 'status' => 'sent']
            );
            if ($rec->wasRecentlyCreated && ($uni = University::find($o->university_id))) {
                self::opportunityApplied($o, $uni, $user, $rec->id);
            }
        });
    }

    /** La décision de l'entreprise est répercutée côté université. */
    public static function syncJobApplication(Application $app): void
    {
        $map = ['viewed' => 'viewed', 'shortlisted' => 'shortlisted', 'interview' => 'shortlisted', 'accepted' => 'accepted', 'rejected' => 'rejected'];
        $status = $map[$app->status] ?? null;
        if (! $status) {
            return;
        }
        UniversityOpportunityApplication::with(['opportunity', 'user'])->where('application_id', $app->id)->get()->each(function ($rec) use ($status) {
            if ($rec->status === $status) {
                return;
            }
            $rec->update(['status' => $status, 'decided_at' => in_array($status, ['accepted', 'rejected'], true) ? now() : $rec->decided_at]);
            $o = $rec->opportunity;
            $uni = $o ? University::find($o->university_id) : null;
            if ($uni && $status === 'accepted') {
                UniversityNotifier::send($uni->user_id, 'university_candidate_update', 'Étudiant retenu',
                    ($rec->user?->name ?? 'Un étudiant') . " a été accepté(e) pour « {$o->title} ».", [
                        'opportunity_id' => $o->id, 'university_id' => $uni->id, 'actor_id' => $rec->user_id,
                    ]);
            }
        });
    }
}