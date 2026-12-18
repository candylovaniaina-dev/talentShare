<?php

namespace App\Http\Controllers\University;

use App\Models\{Company, UniversityConvention, UniversityInterestStudent as Selection, UniversityResourceInterest as Interest, UniversityStudent};
use App\Services\{PlacementService, UniversityNotifier};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Décisions par étudiant sur une demande de ressource.
 * NOUVEAU FLUX : l'ENTREPRISE décide ; l'ÉTUDIANT confirme sa disponibilité (=> placement auto) ;
 * l'UNIVERSITÉ suit (spectatrice) et ne peut que répondre à une demande d'infos ou déclarer l'étudiant indisponible.
 */
class SelectionController extends BaseUniversityController
{
    private const LABELS = [
        'retained' => 'retenu', 'refused' => 'non retenu', 'info_requested' => 'informations demandées',
        'interview_requested' => 'entretien demandé', 'pending' => 'en étude',
        'confirmed' => 'confirmé', 'unavailable' => 'indisponible', 'waitlisted' => 'sur liste d\'attente',
    ];

    public function companyShow(Request $r, int $id)
    {
        return $this->payload($this->companyInterest($r, $id), false);
    }

    public function universityShow(Request $r, int $id)
    {
        return $this->payload($this->universityInterest($r, $id), true);
    }

 public function companyDecide(Request $r, int $id, int $student)
{
    $data = $r->validate([
        'decision' => ['required', Rule::in(['retained', 'waitlisted', 'refused', 'info_requested', 'interview_requested'])],
        'comment'  => ['nullable', 'required_if:decision,info_requested', 'string', 'max:1000'],
    ]);
    $interest = $this->companyInterest($r, $id);
    $s = UniversityStudent::findOrFail($student);
    // Étudiant sans compte : pas de confirmation possible de sa part, on la considère acquise.
    $auto = $data['decision'] === 'retained' && ! $s->user_id;

    $conv = null;

    DB::transaction(function () use ($r, $interest, $student, $data, $auto, &$conv) {
        $this->transition($r, $interest, $student, function (string $from) use ($data, $auto) {
            abort_if(in_array($from, ['confirmed', 'unavailable'], true), 422, 'Cet étudiant ne peut plus recevoir de décision.');
            abort_if($from === $data['decision'], 422, 'Cette réponse est déjà enregistrée.');
            return [$data['decision'], [
                'company_comment'     => $data['comment'] ?? null,
                'student_available'   => $auto ? true : null,
                'student_answered_at' => $auto ? now() : null,
            ]];
        }, $data['comment'] ?? null);

        if ($auto) {
            $conv = PlacementService::confirm($interest->fresh(['offer.university', 'company']), $student, $r->user()->id, false);
        }
    });

    $co = $interest->company?->name;
    $title = $interest->offer->title;
    $meta = ['offer_id' => $interest->offer_id, 'interest_id' => $interest->id];

    // Université : toujours prévenue
    PlacementService::notifyUniversity($interest->offer, 'university_selection_response', 'Réponse d\'une entreprise',
        "{$co} : {$s->full_name}, " . self::LABELS[$data['decision']] . " (« {$title} »).", $meta);

    // Étudiant : prévenu à chaque décision qui le concerne
    if ($s->user_id) {
        match ($data['decision']) {
            'retained' => UniversityNotifier::send($s->user_id, 'university_student_retained', 'Votre profil est retenu !',
                "{$co} souhaite vous accueillir. Confirmez votre disponibilité pour lancer la convention.", $meta),
            'refused' => UniversityNotifier::send($s->user_id, 'university_selection_updated', 'Candidature non retenue',
                "{$co} ne poursuit pas pour « {$title} ».", $meta),
            'interview_requested' => UniversityNotifier::send($s->user_id, 'university_selection_updated', 'Entretien demandé',
                "{$co} souhaite un entretien pour « {$title} ». Vous serez notifié dès que des créneaux seront proposés.", $meta),
            'waitlisted' => UniversityNotifier::send($s->user_id, 'university_selection_updated', 'Profil en liste d\'attente',
                "{$co} a placé votre profil en liste d'attente pour « {$title} ».", $meta),
            default => null,
        };
    }

    if ($conv) {
        PlacementService::notifyConfirmed($interest->fresh(['offer.university', 'company']), $student, $conv);
    }

    return $this->payload($interest->fresh(), false);
}

/** Université : répondre à une question de l'entreprise ou déclarer l'étudiant indisponible. */
public function universityAct(Request $r, int $id, int $student)
{
    $this->requireWrite($r);
    $data = $r->validate([
        'action'  => ['required', Rule::in(['answer', 'unavailable'])],
        'comment' => ['nullable', 'required_if:action,answer', 'string', 'max:1000'],
    ]);
    $interest = $this->universityInterest($r, $id);

    $to = $this->transition($r, $interest, $student, function (string $from) use ($data) {
        $allowed = [
            'answer'      => ['info_requested'],
            'unavailable' => ['pending', 'retained', 'waitlisted', 'info_requested', 'interview_requested'],
        ];
        abort_unless(in_array($from, $allowed[$data['action']], true), 422, 'Action impossible à cette étape.');
        $to = $data['action'] === 'answer' ? 'pending' : 'unavailable';
        return [$to, ['university_comment' => $data['comment'] ?? null]];
    }, $data['comment'] ?? null);

    $stu = UniversityStudent::findOrFail($student);
    $first = explode(' ', trim($stu->full_name))[0];
    $title = $interest->offer->title;
    $meta = ['offer_id' => $interest->offer_id, 'interest_id' => $interest->id];

    // Entreprise
    PlacementService::notifyCompany($interest, 'university_selection_updated', 'Mise à jour d\'une sélection',
        "{$first} : " . self::LABELS[$to] . " (« {$title} »).", $meta);

    // Étudiant (quand l'université déclare un empêchement, il doit le savoir)
    if ($data['action'] === 'unavailable' && $stu->user_id) {
        UniversityNotifier::send($stu->user_id, 'university_selection_updated', 'Empêchement signalé',
            "Votre université a signalé que vous ne pouvez plus participer à « {$title} ».", $meta);
    }

    return $this->payload($interest->fresh(), true);
}
    /* ------------------------------------------------------------------ */

    private function transition(Request $r, Interest $interest, int $studentId, callable $rule, ?string $comment): string
    {
        return DB::transaction(function () use ($r, $interest, $studentId, $rule, $comment) {
            $locked = Interest::whereKey($interest->id)->lockForUpdate()->first();
            abort_unless(in_array($locked->status, ['pending', 'accepted'], true), 422, 'Cette demande est clôturée.');
            abort_unless(in_array($interest->offer->fresh()->status, ['published', 'filled'], true), 422, 'Cette ressource n\'est pas active.');
            abort_unless($interest->offer->students()->whereKey($studentId)->exists(), 404);

            $sel = Selection::firstOrNew(['interest_id' => $interest->id, 'student_id' => $studentId]);
            $from = $sel->status ?? 'pending';
            [$to, $attrs] = $rule($from);
            $sel->fill(['status' => $to] + $attrs)->save();

            PlacementService::log($interest->id, $studentId, $r->user()->id, 'status', $from, $comment, null, $to);
            PlacementService::syncStatuses($locked, $interest->offer);

            return $to;
        });
    }

    private function payload(Interest $interest, bool $full): array
    {
        $rows = Selection::where('interest_id', $interest->id)->get()->keyBy('student_id');
        $convs = UniversityConvention::where('university_id', $interest->offer->university_id)
            ->where('company_id', $interest->company_id)->where('title', $interest->offer->title)->pluck('id', 'student_id');

        return [
            'interest_id' => $interest->id,
            'status'      => $interest->status,
            'company'     => $this->companyCard($interest->company),
            'students'    => $interest->offer->students()->with('program')->get()->map(function ($s) use ($rows, $full, $convs) {
                $sel = $rows->get($s->id);
                $p = preg_split('/\s+/', trim($s->full_name));
                $slots = $sel
                    ? DB::table('university_interview_slots')->where('selection_id', $sel->id)->where('status', '!=', 'cancelled')->orderBy('starts_at')->get()
                        // L'université est spectatrice : elle ne reçoit pas le lien pour rejoindre.
                        ->map(fn ($x) => $full ? collect((array) $x)->except('meeting_url')->all() : (array) $x)->values()
                    : [];
                return [
                    'id'                 => $s->id,
                    'name'               => $full || $sel?->status === 'confirmed' ? $s->full_name : $p[0] . (count($p) > 1 ? ' ' . mb_substr(end($p), 0, 1) . '.' : ''),
                    'program'            => $s->program?->name,
                    'level'              => $s->level,
                    'status'             => $sel->status ?? 'pending',
                    'company_comment'    => $sel?->company_comment,
                    'university_comment' => $sel?->university_comment,
                    'updated_at'         => $sel?->updated_at,
                    'student_available'  => $sel?->student_available,
                    'convention_id'      => $convs[$s->id] ?? null,
                    'slots'              => $slots,
                ];
            })->values(),
            'history'     => DB::table('university_interest_events')->where('interest_id', $interest->id)
                ->orderByDesc('id')->get(['student_id', 'kind', 'from_status', 'to_status', 'comment', 'created_at']),
        ];
    }

    private function companyInterest(Request $r, int $id): Interest
    {
        $u = $r->user();
        abort_unless($u->role === 'company', 403);
        $c = Company::where('owner_user_id', $u->id)->first() ?? $u->memberCompanies()->first();
        abort_unless($c, 404);
        return Interest::with(['offer.university', 'company'])->where('company_id', $c->id)->findOrFail($id);
    }

    private function universityInterest(Request $r, int $id): Interest
    {
        $uid = $this->uni($r)->id;
        return Interest::with(['offer.university', 'company'])->whereHas('offer', fn ($q) => $q->where('university_id', $uid))->findOrFail($id);
    }
}