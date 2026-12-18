<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\{Company, UniversityInterestStudent as Selection, UniversityResourceOffer as Offer, UniversityStudent};
use App\Services\UniversityNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Cycle de vie des ressources et remplacement d'étudiants. */
class ResourceLifecycleController extends BaseUniversityController
{
    use PublicUrl;

    /** action => [statuts de départ, statut d'arrivée] */
    private const MOVES = [
        'publish' => [['draft'], 'published'],
        'suspend' => [['published'], 'suspended'],
        'resume'  => [['suspended'], 'published'],
        'close'   => [['draft', 'published', 'suspended', 'expired'], 'closed'],
        'renew'   => [['expired', 'closed'], 'published'],
    ];

    public function transition(Request $r, int $id)
    {
        $this->requireWrite($r);
        $data = $r->validate([
            'action'   => ['required', Rule::in(array_keys(self::MOVES))],
            'deadline' => ['nullable', 'required_if:action,renew', 'date', 'after_or_equal:today'],
            'note'     => ['nullable', 'string', 'max:500'],
        ]);

        [$offer, $from] = DB::transaction(function () use ($r, $id, $data) {
            $offer = $this->locked($r, $id);
            $from = $offer->status;
            [$allowed, $to] = self::MOVES[$data['action']];
            abort_unless(in_array($from, $allowed, true), 422, 'Cette action est impossible dans le statut actuel.');

            if (isset($data['deadline'])) {
                $offer->deadline = $data['deadline'];
            }
            if ($to === 'published') {
                abort_if($offer->deadline && $offer->deadline->lt(today()), 422, 'La date limite est dépassée : renouvelez la ressource.');
                $ids = $offer->students()->pluck('university_students.id');
                abort_if($ids->isEmpty(), 422, 'La ressource ne contient aucun étudiant.');
                abort_if($this->busyElsewhere($offer, $ids->all()), 422, 'Un étudiant est déjà proposé dans une autre ressource.');
            }
            $offer->status = $to;
            $offer->save();
            $this->log($offer, $r->user()->id, $data['action'], $from, $to, $data['note'] ?? null);

            return [$offer, $from];
        });

        $messages = [
            'publish' => 'Nouvelle ressource disponible', 'renew' => 'Ressource renouvelée',
            'resume' => 'Ressource de nouveau disponible', 'suspend' => 'Ressource suspendue', 'close' => 'Ressource clôturée',
        ];
        // Un brouillon fermé n'a jamais été visible : personne à prévenir.
        if ($from !== 'draft' || $data['action'] === 'publish') {
            $this->notifyCompanies($offer, $messages[$data['action']], in_array($data['action'], ['publish', 'renew'], true));
        }

        return ['ok' => true, 'status' => $offer->status];
    }

    public function replaceStudent(Request $r, int $id)
    {
        $this->requireWrite($r);
        $data = $r->validate([
            'old_student_id' => ['required', 'integer'],
            'new_student_id' => ['required', 'integer', 'different:old_student_id'],
            'note'           => ['nullable', 'string', 'max:500'],
        ]);

        $offer = DB::transaction(function () use ($r, $id, $data) {
            $offer = $this->locked($r, $id);
            abort_unless(in_array($offer->status, ['draft', 'published', 'suspended'], true), 422, 'Cette ressource ne peut plus être modifiée.');

            $old = $offer->students()->whereKey($data['old_student_id'])->first();
            abort_unless($old, 404, 'Cet étudiant ne fait pas partie de la ressource.');
            $new = UniversityStudent::where('university_id', $offer->university_id)->where('verification_status', 'verified')
                ->lockForUpdate()->find($data['new_student_id']);
            abort_unless($new, 422, 'Le remplaçant doit être un étudiant vérifié de votre établissement.');
            abort_if($offer->students()->whereKey($new->id)->exists(), 422, 'Cet étudiant est déjà dans la ressource.');
            abort_if($new->placement_company_id && in_array($new->placement_status, ['internship', 'employed'], true), 422, 'Cet étudiant est déjà placé.');
            abort_if($this->busyElsewhere($offer, [$new->id]), 422, 'Cet étudiant est déjà proposé ailleurs.');

            $rows = Selection::whereIn('interest_id', $offer->interests()->pluck('id'))->where('student_id', $old->id)->get();
            abort_if($rows->contains('status', 'confirmed'), 422, 'Un étudiant confirmé ne peut pas être remplacé ici.');
            foreach ($rows as $row) {
                DB::table('university_interest_events')->insert([
                    'interest_id' => $row->interest_id, 'student_id' => $old->id, 'user_id' => $r->user()->id,
                    'from_status' => $row->status, 'to_status' => 'unavailable', 'comment' => $data['note'] ?? 'Remplacé',
                ]);
                $row->update(['status' => 'unavailable']);
            }

            $offer->students()->detach($old->id);
            $offer->students()->attach($new->id);
            $this->log($offer, $r->user()->id, 'replace', $offer->status, $offer->status, "{$old->full_name} remplacé par {$new->full_name}");

            return $offer;
        });

        if ($offer->status !== 'draft') {
            $this->notifyCompanies($offer, 'Un étudiant a été remplacé', false);
        }

        return ['ok' => true];
    }

    public function history(Request $r, int $id)
    {
        $offer = Offer::where('university_id', $this->uni($r)->id)->findOrFail($id);

        return ['history' => DB::table('university_resource_events')->where('offer_id', $offer->id)->orderByDesc('id')->get()];
    }

    private function locked(Request $r, int $id): Offer
    {
        return Offer::where('university_id', $this->uni($r)->id)->lockForUpdate()->findOrFail($id);
    }

    private function busyElsewhere(Offer $offer, array $ids): bool
    {
        return Offer::where('university_id', $offer->university_id)->whereKeyNot($offer->id)
            ->whereIn('status', ['published', 'filled', 'suspended'])
            ->whereHas('students', fn ($q) => $q->whereIn('university_students.id', $ids))->exists();
    }

    private function log(Offer $offer, int $userId, string $action, string $from, string $to, ?string $note): void
    {
        DB::table('university_resource_events')->insert([
            'offer_id' => $offer->id, 'user_id' => $userId, 'action' => $action,
            'from_status' => $from, 'to_status' => $to, 'note' => $note,
        ]);
    }

    /** Entreprises ayant une demande ; à la publication, aussi la cible ou les partenaires actifs. */
    private function notifyCompanies(Offer $offer, string $title, bool $broadcast): void
    {
        $ids = $offer->interests()->whereIn('status', ['pending', 'accepted'])->pluck('company_id');
        if ($broadcast) {
            $ids = $ids->merge($offer->target_company_id
                ? [$offer->target_company_id]
                : DB::table('university_partnerships')->where('university_id', $offer->university_id)->where('status', 'active')->pluck('company_id'));
        }
        Company::whereIn('id', $ids->unique())->pluck('owner_user_id')->each(fn ($uid) => UniversityNotifier::send(
            $uid, 'university_resource_status', $title, "« {$offer->title} »", ['offer_id' => $offer->id]
        ));
    }
}
