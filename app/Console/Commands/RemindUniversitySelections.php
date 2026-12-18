<?php

namespace App\Console\Commands;

use App\Models\UniversityInterestStudent as Selection;
use App\Models\UniversityResourceInterest as Interest;
use App\Models\UniversityStudent;
use App\Services\UniversityNotifier;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RemindUniversitySelections extends Command
{
    protected $signature = 'university:remind';
    protected $description = 'Relance les réponses attendues sur les sélections';

    public function handle(): int
    {
        $limit = now()->subDays(config('university.reminder_after_days', 3));

        Selection::whereIn('status', ['info_requested', 'retained', 'interview_requested'])
            ->where('reminder_count', '<', config('university.reminder_max', 3))
            ->where('updated_at', '<=', $limit)
            ->where(fn ($q) => $q->whereNull('reminded_at')->orWhere('reminded_at', '<=', $limit))
            ->get()->each(function ($s) {
                $i = Interest::with('offer.university')->find($s->interest_id);
                if (! $i || ! in_array($i->offer->status, ['published', 'filled'], true)) {
                    return;
                }
                $student = UniversityStudent::find($s->student_id);
                $owner = $i->offer->university?->owner_user_id;

                [$userId, $text] = match (true) {
                    $s->status === 'info_requested' => [$owner, 'Une entreprise attend des informations'],
                    $s->student_available === null && $student?->user_id !== null => [$student->user_id, 'Confirmez votre disponibilité'],
                    $s->status === 'retained' => [$owner, 'Un étudiant retenu attend votre confirmation'],
                    default => [null, null],
                };
                if (! $userId) {
                    return;
                }
                UniversityNotifier::send($userId, 'university_reminder', $text, "« {$i->offer->title} »", ['interest_id' => $i->id]);
                // Requête directe : ne pas modifier updated_at.
                DB::table('university_interest_students')->where('id', $s->id)
                    ->update(['reminded_at' => now(), 'reminder_count' => $s->reminder_count + 1]);
            });

        return self::SUCCESS;
    }
}
