<?php

namespace App\Http\Controllers\University;

use App\Models\{Company, UniversityInterestStudent as Selection, UniversityResourceInterest as Interest, UniversityStudent};
use App\Services\{PlacementService, UniversityNotifier};
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Entretiens : l'entreprise propose, l'étudiant choisit, l'université suit. */
class InterviewController extends BaseUniversityController
{
    private const MODES = ['video' => 'Visio', 'onsite' => 'Présentiel', 'phone' => 'Téléphone'];
    private const MAX_PENDING = 5;

    /**
     * ✅ Génère un nom de salle Jitsi unique et non devinable.
     * Le domaine est configurable (config/services.php => jitsi.domain).
     * On retourne uniquement le nom de room ; le frontend construit l'URL via /interview/:roomId.
     */
    private function jitsiRoom(int $selectionId): string
    {
        return "TalentShare-{$selectionId}-" . Str::lower(Str::random(12));
    }

    private function fmtSlot($date): string
    {
        return Carbon::parse($date)->setTimezone(config('app.timezone'))->locale('fr')->translatedFormat('D j M Y à H\hi');
    }

    /** L'entreprise AJOUTE des créneaux. Le lien visio est créé à la réservation. */
    public function propose(Request $r, int $id, int $student)
    {
        $u = $r->user();
        abort_unless($u->role === 'company', 403);
        $company = Company::where('owner_user_id', $u->id)->first() ?? $u->memberCompanies()->first();
        abort_unless($company, 404);
        $interest = Interest::with('offer.university')->where('company_id', $company->id)->findOrFail($id);
        $sel = Selection::where('interest_id', $interest->id)->where('student_id', $student)->firstOrFail();
        abort_unless($sel->status === 'interview_requested', 422, "Demandez d'abord un entretien.");

        $data = $r->validate([
            'mode'                     => ['required', Rule::in(array_keys(self::MODES))],
            'location'                 => ['nullable', 'required_if:mode,onsite,phone', 'string', 'max:500'],
            'meeting_url'              => ['nullable', 'url', 'max:500'],
            'slots'                    => ['required', 'array', 'min:1', 'max:' . self::MAX_PENDING],
            'slots.*.starts_at'        => ['required', 'date', 'after:now'],
            'slots.*.duration_minutes' => ['nullable', 'integer', 'between:15,240'],
        ]);

        $tz = config('app.timezone');
        $ownUrl = $data['mode'] === 'video' ? ($data['meeting_url'] ?? null) : null;

        $incoming = collect($data['slots'])->map(fn ($s) => [
            'at' => Carbon::parse($s['starts_at'])->setTimezone($tz)->startOfMinute(),
            'duration' => $s['duration_minutes'] ?? 30,
        ])->unique(fn ($s) => $s['at']->timestamp)->values();

        $new = collect();
        $hadPending = false;

        DB::transaction(function () use ($sel, $data, $ownUrl, $incoming, &$new, &$hadPending) {
            Selection::whereKey($sel->id)->lockForUpdate()->first();
            $table = fn () => DB::table('university_interview_slots')->where('selection_id', $sel->id);

            abort_if($table()->where('status', 'booked')->exists(), 422, "Un créneau est déjà réservé : impossible d'en ajouter.");

            $pending = $table()->where('status', 'proposed')->where('starts_at', '>', now())->pluck('starts_at')
                ->map(fn ($v) => Carbon::parse($v)->timestamp);
            $hadPending = $pending->isNotEmpty();

            $new = $incoming->reject(fn ($s) => $pending->contains($s['at']->timestamp))->values();
            abort_if($new->isEmpty(), 422, 'Ces créneaux sont déjà proposés à l\'étudiant.');
            abort_if($pending->count() + $new->count() > self::MAX_PENDING, 422,
                'Maximum ' . self::MAX_PENDING . ' créneaux en attente de réponse pour cet étudiant.');

            foreach ($new as $s) {
                DB::table('university_interview_slots')->insert([
                    'selection_id' => $sel->id,
                    'starts_at' => $s['at'],
                    'duration_minutes' => $s['duration'],
                    'mode' => $data['mode'], 'location' => $data['location'] ?? null, 'meeting_url' => $ownUrl,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        });

        $label = self::MODES[$data['mode']];
        $n = $new->count();
        $list = $new->map(fn ($s) => $this->fmtSlot($s['at']))->implode(', ');
        $studentModel = UniversityStudent::find($student);

        PlacementService::log($interest->id, $student, $u->id, 'interview', $sel->status, "Créneaux proposés : {$list} · {$label}");

        $meta = ['selection_id' => $sel->id, 'interest_id' => $interest->id, 'offer_id' => $interest->offer_id];
        UniversityNotifier::send($studentModel?->user_id, 'university_interview_slots',
            $hadPending ? 'Nouveaux créneaux d\'entretien' : 'Choisissez un créneau d\'entretien',
            "{$company->name} vous propose {$n} créneau(x) d'entretien ({$label}).", $meta);
        PlacementService::notifyUniversity($interest->offer, 'university_interview_slots', 'Entretien proposé',
            "{$company->name} a proposé {$n} créneau(x) à " . $studentModel?->full_name . ' : ' . $list . '.', $meta);

        return response()->json(['ok' => true, 'added' => $n], 201);
    }

    /** Sélections de l'étudiant connecté (entretiens, retenu, confirmé). */
    public function mine(Request $r)
    {
        $rows = Selection::whereIn('student_id', UniversityStudent::where('user_id', $r->user()->id)->pluck('id'))
            ->whereIn('status', ['retained', 'interview_requested', 'confirmed'])->orderByDesc('updated_at')->get();

        return ['selections' => $this->formatSelections($rows)];
    }

    /**
     * ✅ NOUVEAU : Détail d'une sélection pour l'étudiant connecté.
     * GET /api/student/university-selections/{id}
     * Retourne { selection: { id, status, title, company, slots, ... } }
     */
    public function mineShow(Request $r, int $id)
    {
        $studentIds = UniversityStudent::where('user_id', $r->user()->id)->pluck('id');

        $row = Selection::whereIn('student_id', $studentIds)->find($id);

        if (! $row) {
            return response()->json([
                'message' => 'Sélection introuvable.',
            ], 404);
        }

        $formatted = $this->formatSelections(collect([$row]))->first();

        return ['selection' => $formatted];
    }

    /**
     * ✅ Factorisation : formate une collection de Selection au format attendu par le frontend.
     * Utilisé par mine() et mineShow() pour garantir un format identique.
     */
    private function formatSelections($rows)
    {
        if ($rows->isEmpty()) {
            return collect();
        }

        $interests = Interest::with(['offer.university', 'company'])
            ->whereIn('id', $rows->pluck('interest_id'))->get()->keyBy('id');

        $slots = DB::table('university_interview_slots')
            ->whereIn('selection_id', $rows->pluck('id'))
            ->where('status', '!=', 'cancelled')
            ->orderBy('starts_at')->get()->groupBy('selection_id');

        $convs = \App\Models\UniversityConvention::whereIn('student_id', $rows->pluck('student_id'))->get();

        $events = DB::table('university_interest_events')
            ->whereIn('interest_id', $rows->pluck('interest_id'))
            ->whereIn('student_id', $rows->pluck('student_id'))
            ->orderByDesc('id')
            ->get(['interest_id', 'student_id', 'kind', 'from_status', 'to_status', 'comment', 'created_at']);

        return $rows->map(function ($s) use ($interests, $slots, $convs, $events) {
            $i = $interests[$s->interest_id];

            $history = $events
                ->filter(fn ($e) => $e->interest_id == $s->interest_id && $e->student_id == $s->student_id)
                ->filter(fn ($e) => $e->kind === 'interview' || in_array($e->to_status, ['interview_requested', 'retained', 'confirmed', 'unavailable'], true))
                ->map(fn ($e) => [
                    'kind' => $e->kind,
                    'from_status' => $e->from_status,
                    'to_status' => $e->to_status,
                    'comment' => ($e->kind === 'interview' || str_starts_with((string) $e->comment, 'Disponibilité') || str_starts_with((string) $e->comment, 'Étudiant non'))
                        ? $e->comment : null,
                    'created_at' => $e->created_at,
                ])->values();

            return [
                'id' => $s->id,
                'status' => $s->status,
                'student_available' => $s->student_available,
                'title' => $i->offer->title,
                'university' => $i->offer->university?->name,
                'university_logo_path' => $i->offer->university?->logo_path,
                'company' => $this->companyCard($i->company),
                'offer' => [
                    'type' => data_get($i->offer, 'type'),
                    'duration_months' => data_get($i->offer, 'duration_months'),
                    'available_from' => data_get($i->offer, 'available_from'),
                ],
                'start_date' => data_get($i, 'start_date'),
                'slots' => $slots->get($s->id, collect())->map(fn ($x) => [
                    'id' => $x->id,
                    'starts_at' => $x->starts_at,
                    'duration_minutes' => $x->duration_minutes,
                    'mode' => $x->mode,
                    'location' => $x->location,
                    'status' => $x->status,
                    'meeting_url' => $x->status === 'booked' ? $x->meeting_url : null,
                ])->values(),
                'history' => $history,
                'convention_id' => $convs->first(fn ($c) => $c->student_id == $s->student_id && $c->company_id == $i->company_id && $c->title === $i->offer->title)?->id,
            ];
        })->values();
    }

    /** L'étudiant choisit un créneau. Le lien visio est généré ICI, selon le mode choisi. */
    public function book(Request $r, int $id, int $slot)
    {
        $sel = $this->own($r, $id);
        abort_unless($sel->status === 'interview_requested', 422, 'Aucun entretien en attente.');

        $row = null;
        DB::transaction(function () use ($sel, $slot, &$row) {
            Selection::whereKey($sel->id)->lockForUpdate()->first();
            $base = fn () => DB::table('university_interview_slots')->where('selection_id', $sel->id);

            abort_if($base()->where('status', 'booked')->exists(), 422, 'Un créneau est déjà réservé.');
            $ok = $base()->where('id', $slot)->where('status', 'proposed')->where('starts_at', '>', now())
                ->update(['status' => 'booked', 'booked_at' => now(), 'updated_at' => now()]);
            abort_unless($ok, 422, 'Ce créneau n\'est plus disponible.');

            $row = DB::table('university_interview_slots')->find($slot);

            // ✅ Visio sans lien fourni par l'entreprise : on génère un nom de room Jitsi
            if ($row->mode === 'video' && empty($row->meeting_url)) {
                $domain = config('services.jitsi.domain', 'meet.jit.si');
                $room   = $this->jitsiRoom($sel->id);
                $row->meeting_url = "https://{$domain}/{$room}";
                DB::table('university_interview_slots')->where('id', $slot)
                    ->update(['meeting_url' => $row->meeting_url, 'updated_at' => now()]);
            }

            // Les autres créneaux ne sont plus proposés.
            $base()->where('id', '!=', $slot)->where('status', 'proposed')
                ->update(['status' => 'cancelled', 'updated_at' => now()]);
        });

        $when = $this->fmtSlot($row->starts_at);
        $label = self::MODES[$row->mode] ?? 'Visio';
        $i = Interest::with(['offer.university', 'company'])->findOrFail($sel->interest_id);
        $name = UniversityStudent::find($sel->student_id)?->full_name;

        PlacementService::log($i->id, $sel->student_id, $r->user()->id, 'interview', $sel->status,
            "Entretien confirmé : {$when} · {$label}");

        $meta = [
            'interest_id'  => $i->id,
            'offer_id'     => $i->offer_id,
            'selection_id' => $sel->id,
            'meeting_url'  => $row->meeting_url,
        ];

        UniversityNotifier::send($i->company?->owner_user_id, 'university_interview_booked', 'Entretien confirmé',
            "{$name} a choisi : {$when} ({$label}).", $meta);
        PlacementService::notifyUniversity($i->offer, 'university_interview_booked', 'Entretien planifié',
            "{$name} / {$i->company?->name} : {$when} ({$label}).",
            ['interest_id' => $i->id, 'offer_id' => $i->offer_id]);
        UniversityNotifier::send($r->user()->id, 'university_interview_booked', 'Votre entretien est planifié',
            "{$i->company?->name} : {$when} ({$label}).", $meta);

        return ['ok' => true, 'meeting_url' => $row->meeting_url];
    }

    public function availability(Request $r, int $id)
    {
        $r->validate(['available' => ['required', 'boolean']]);
        $available = $r->boolean('available');
        $sel = $this->own($r, $id);

        $conv = null;
        $changed = false;

        DB::transaction(function () use ($r, $sel, $available, &$conv, &$changed) {
            $row = Selection::whereKey($sel->id)->lockForUpdate()->first();
            abort_unless(in_array($row->status, ['retained', 'interview_requested'], true), 422, 'Réponse impossible à cette étape.');

            $from = $row->status;
            $alreadyAnswered = $row->student_answered_at !== null && (bool) $row->student_available === $available;

            if (! $alreadyAnswered) {
                $row->update([
                    'student_available'   => $available,
                    'student_answered_at' => now(),
                    'status'              => $available ? $from : 'unavailable',
                ]);
                PlacementService::log($row->interest_id, $row->student_id, $r->user()->id, 'status', $from,
                    $available ? 'Disponibilité confirmée par l\'étudiant' : 'Étudiant non disponible', null, $row->status);
                $changed = true;
            }

            // Dans la MÊME transaction : si confirm() échoue, tout est annulé.
            if ($available && $from === 'retained') {
                $i = Interest::with(['offer.university', 'company'])->findOrFail($row->interest_id);
                $conv = PlacementService::confirm($i, $row->student_id, $r->user()->id, false);
            }
        });

        // ----- Notifications : uniquement APRÈS le commit -----
        $i = Interest::with(['offer.university', 'company'])->findOrFail($sel->interest_id);
        $name = UniversityStudent::find($sel->student_id)?->full_name;
        $meta = ['interest_id' => $i->id, 'offer_id' => $i->offer_id, 'selection_id' => $sel->id];

        if (! $available) {
            PlacementService::notifyCompany($i, 'university_student_response', 'Étudiant non disponible', "{$name} : « {$i->offer->title} »", $meta);
            PlacementService::notifyUniversity($i->offer, 'university_student_response', 'Étudiant non disponible', "{$name} : « {$i->offer->title} »", $meta);
            return ['ok' => true];
        }

        if ($conv) {
            PlacementService::notifyConfirmed($i, $sel->student_id, $conv);
            return ['ok' => true, 'convention_id' => $conv->id];
        }

        if ($changed) {
            PlacementService::notifyCompany($i, 'university_student_response', 'Disponibilité confirmée', "{$name} : « {$i->offer->title} »", $meta);
            PlacementService::notifyUniversity($i->offer, 'university_student_response', 'Disponibilité confirmée', "{$name} : « {$i->offer->title} »", $meta);
        }

        return ['ok' => true];
    }

    private function own(Request $r, int $id): Selection
    {
        return Selection::whereIn('student_id', UniversityStudent::where('user_id', $r->user()->id)->pluck('id'))->findOrFail($id);
    }
}