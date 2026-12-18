<?php

namespace App\Http\Controllers\University;

use App\Models\{ProfessionalProfile, ResourceRequest, UniversityStudent};
use App\Services\{MatchingService, MissionConflict};
use Illuminate\Http\Request;

/** Étudiants vérifiés classés pour un besoin d'entreprise, avec score détaillé. */
class NeedMatchController extends BaseUniversityController
{
    public function index(Request $r, int $id, MatchingService $matcher)
    {
        $need = ResourceRequest::with('skills')->where('status', 'published')->findOrFail($id);
        $students = UniversityStudent::where('university_id', $this->uni($r)->id)
            ->where('verification_status', 'verified')->where('placement_status', 'searching')
            ->whereNotNull('user_id')->get();
        $profiles = ProfessionalProfile::with(['skills', 'availabilityWindows'])
            ->whereIn('user_id', $students->pluck('user_id'))->get()->keyBy('user_id');

        $matches = $students->filter(fn ($s) => $profiles->has($s->user_id))->map(function ($s) use ($profiles, $need, $matcher) {
            $p = $profiles[$s->user_id];
            $owned = $p->skills->pluck('id');

            return [
                'student_id' => $s->id, 'name' => $s->full_name,
                'matched_skills' => $need->skills->whereIn('id', $owned)->pluck('name')->values(),
                'missing_skills' => $need->skills->whereNotIn('id', $owned)->pluck('name')->values(),
                'mission_conflict' => MissionConflict::exists($s->user_id, $need->start_at, $need->end_at),
            ] + $matcher->score($need, $p);
        })->sortByDesc('total')->values();

        return ['matches' => $matches->take(30)];
    }
}
