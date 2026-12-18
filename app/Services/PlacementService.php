<?php

namespace App\Services;

use App\Models\{Mission, ProfessionalProfile, UniversityConvention, UniversityInterestStudent as Selection, UniversityMember, UniversityPartnership, UniversityResourceInterest as Interest, UniversityStudent};
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/** Logique partagée : journal, statuts, notifications, confirmation du placement. */
class PlacementService
{
    /** Tous les comptes de l'université (propriétaire + membres actifs). */
    public static function universityUserIds($offer): array
    {
        return collect([$offer->university?->owner_user_id])
            ->merge(UniversityMember::where('university_id', $offer->university_id)->where('status', 'active')->pluck('user_id'))
            ->filter()->unique()->values()->all();
    }

    public static function notifyUniversity($offer, string $type, string $title, string $text, array $data = []): void
    {
        foreach (self::universityUserIds($offer) as $uid) {
            UniversityNotifier::send($uid, $type, $title, $text, $data);
        }
    }

    /** Prévient l'étudiant (s'il a un compte). */
    public static function notifyStudent(int $studentId, string $type, string $title, string $text, array $data = []): void
    {
        if ($uid = UniversityStudent::find($studentId)?->user_id) {
            UniversityNotifier::send($uid, $type, $title, $text, $data);
        }
    }

    /** Prévient le propriétaire de l'entreprise. */
    public static function notifyCompany(Interest $interest, string $type, string $title, string $text, array $data = []): void
    {
        $interest->loadMissing('company');
        if ($uid = $interest->company?->owner_user_id) {
            UniversityNotifier::send($uid, $type, $title, $text, $data);
        }
    }

    /** Écrit une ligne dans le journal (visible par l'université, spectatrice). */
    public static function log(int $interestId, int $studentId, ?int $userId, string $kind, string $status, ?string $comment, ?array $meta = null, ?string $to = null): void
    {
        DB::table('university_interest_events')->insert([
            'interest_id' => $interestId, 'student_id' => $studentId, 'user_id' => $userId,
            'kind' => $kind, 'from_status' => $status, 'to_status' => $to ?? $status,
            'comment' => $comment, 'meta' => $meta ? json_encode($meta) : null,
        ]);
    }

    public static function syncStatuses(Interest $interest, $offer): void
    {
        $total = $offer->students()->count();
        $statuses = Selection::where('interest_id', $interest->id)
            ->whereIn('student_id', $offer->students()->pluck('university_students.id'))->pluck('status');
        $status = $statuses->contains('confirmed') ? 'accepted'
            : ($statuses->filter(fn ($s) => in_array($s, ['refused', 'unavailable'], true))->count() >= $total ? 'declined' : 'pending');
        $interest->update(['status' => $status, 'responded_at' => $status === 'pending' ? null : now()]);

        $confirmed = Selection::where('status', 'confirmed')
            ->whereIn('interest_id', Interest::where('offer_id', $offer->id)->select('id'))->count();
        if ($confirmed >= $total) {
            $offer->update(['status' => 'filled']);
        }
    }

    /**
     * RÈGLE UNIQUE (identique à Mission::scopeBlockingLoan) :
     * seul un PRÊT (supplying_company_id renseigné) en cours qui chevauche la période bloque.
     * Une embauche directe (CDI, supplying_company_id = null) ne bloque jamais.
     */
    private static function hasBlockingLoan(?int $userId, $start, $end): bool
    {
        if (! $userId) {
            return false;
        }
        $profileId = ProfessionalProfile::where('user_id', $userId)->value('id');
        if (! $profileId) {
            return false;
        }

        return Mission::blockingLoan(
            $profileId,
            $start ? Carbon::parse($start) : null,
            $end
        )->exists();
    }

    /**
     * Appelée quand l'étudiant retenu confirme sa disponibilité.
     * Place l'étudiant, active le partenariat, crée la convention TRIPARTITE (brouillon).
     *
     * $notify = false : l'appelant est dans une transaction et enverra lui-même
     * les notifications via notifyConfirmed() APRÈS le commit.
     */
    public static function confirm(Interest $interest, int $studentId, ?int $actorId, bool $notify = true): UniversityConvention
    {
        $interest->loadMissing(['offer.university', 'company']);
        $offer = $interest->offer;

        $conv = DB::transaction(function () use ($interest, $offer, $studentId, $actorId) {
            $locked = Interest::whereKey($interest->id)->lockForUpdate()->firstOrFail();
            $sel = Selection::where('interest_id', $interest->id)->where('student_id', $studentId)->lockForUpdate()->firstOrFail();
            abort_unless($sel->status === 'retained', 422, 'Cet étudiant n\'est pas à l\'étape « retenu ».');
            abort_unless($sel->student_available, 422, 'L\'étudiant n\'a pas encore confirmé sa disponibilité.');

            $s = UniversityStudent::whereKey($studentId)->lockForUpdate()->firstOrFail();
            abort_unless($s->verification_status === 'verified', 422, 'Étudiant non vérifié.');
            abort_if($s->placement_company_id && in_array($s->placement_status, ['internship', 'employed'], true), 422, 'Cet étudiant est déjà placé.');

            $start = $interest->start_date ?: $offer->available_from;
            $end = ($start && $offer->duration_months) ? Carbon::parse($start)->addMonths($offer->duration_months) : null;
            abort_if(self::hasBlockingLoan($s->user_id, $start, $end), 422, 'Cet étudiant est déjà mis à disposition d\'une entreprise sur cette période.');

            $s->update([
                'placement_status'       => $offer->type === 'premier_emploi' ? 'employed' : 'internship',
                'placement_company_id'   => $interest->company_id,
                'placement_company_name' => $interest->company?->name,
                'placement_title'        => $offer->title,
                'placement_start'        => $start,
            ]);

            $conv = UniversityConvention::firstOrCreate(
                ['university_id' => $offer->university_id, 'student_id' => $s->id, 'company_id' => $interest->company_id, 'title' => $offer->title],
                [
                    'type'       => 'tripartite',
                    'status'     => 'draft',
                    'start_date' => $start,
                    'end_date'   => $end?->format('Y-m-d'),
                    'terms'      => ['missions' => $offer->description, 'skills' => $offer->skills ?? [], 'duration_months' => $offer->duration_months],
                    'notes'      => 'Générée automatiquement après confirmation de l\'étudiant.',
                    'created_by' => $actorId ?? $interest->company?->owner_user_id,
                ]
            );

            $p = UniversityPartnership::firstOrNew(['university_id' => $offer->university_id, 'company_id' => $interest->company_id]);
            if ($p->status !== 'active') {
                $p->fill(['status' => 'active', 'initiated_by' => $p->initiated_by ?: 'company', 'started_at' => now(), 'ended_at' => null])->save();
            }

            $sel->update(['status' => 'confirmed']);
            self::log($interest->id, $studentId, $actorId, 'status', 'retained', 'Disponibilité confirmée : placement validé', null, 'confirmed');
            self::syncStatuses($locked, $offer);

            return $conv;
        });

        if ($notify) {
            self::notifyConfirmed($interest, $studentId, $conv);
        }

        return $conv;
    }

    /** Les 3 parties sont prévenues du placement confirmé. */
    public static function notifyConfirmed(Interest $interest, int $studentId, UniversityConvention $conv): void
    {
        $interest->loadMissing(['offer.university', 'company']);
        $offer = $interest->offer;
        $name = UniversityStudent::find($studentId)?->full_name;
        $co = $interest->company?->name;
        $meta = ['convention_id' => $conv->id, 'offer_id' => $offer->id, 'interest_id' => $interest->id];

        self::notifyUniversity($offer, 'university_student_placed', 'Étudiant retenu et confirmé',
            "{$co} accueille {$name} (« {$offer->title} »). La convention tripartite est prête à être complétée.", $meta);
        self::notifyCompany($interest, 'university_student_placed', 'Étudiant confirmé',
            "{$name} a confirmé sa disponibilité. Complétez la convention tripartite avec l'université.", $meta);
        self::notifyStudent($studentId, 'university_student_placed', 'Placement confirmé',
            "Votre accueil chez {$co} est confirmé. La convention de stage sera à signer.", $meta);
    }
}