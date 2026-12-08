<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProfessionalProfile;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TalentDirectoryController extends Controller
{
    /** niveau => [libellé, regex sur l'intitulé du diplôme] */
    private const LEVELS = [
        5 => ['Doctorat', '/doctorat|ph\.?d|bac\s?\+\s?8/u'],
        4 => ['Master / Bac+5', '/master|mast[eè]re|ing[eé]nieur|mba|bac\s?\+\s?5|\b(m1|m2)\b/u'],
        3 => ['Licence / Bac+3', '/licence|bachelor|bac\s?\+\s?3|\bl3\b/u'],
        2 => ['Bac+2', '/\bbts\b|\bdut\b|deug|\bdts\b|deust|bac\s?\+\s?2/u'],
        1 => ['Baccalauréat', '/baccalaur[eé]at|\bbac\b/u'],
    ];

    public function index(Request $request)
    {
        $model = new ProfessionalProfile();

        $with = ['user:id,name,role,avatar_path', 'skills', 'educations', 'experiences'];
        foreach (['portfolio', 'availabilityWindows'] as $relation) {
            if (method_exists($model, $relation)) {
                $with[] = $relation;
            }
        }

        $profiles = ProfessionalProfile::query()
            ->with($with)
            ->whereHas('user', fn ($q) => $q
                ->whereIn('role', ['employee', 'student'])
                ->where('users.id', '!=', $request->user()->id))
            ->where(fn ($q) => $q->whereNull('visibility')->orWhere('visibility', '!=', 'private'))
            ->orderByDesc('updated_at')
            ->limit(500)
            ->get();

        $data = $profiles->map(function ($p) {
            [$level, $label] = $this->educationLevel($p->educations);

            $latestEdu = $p->educations
                ->sortByDesc(fn ($e) => $e->start_date ? Carbon::parse($e->start_date)->timestamp : 0)
                ->first();

            $months = 0;
            foreach ($p->experiences as $e) {
                if (!$e->start_date) continue;
                $end = (!empty($e->is_current) || !$e->end_date) ? now() : Carbon::parse($e->end_date);
                $months += max(0, Carbon::parse($e->start_date)->diffInMonths($end));
            }

            $available = ($p->availability_status ?? null) === 'available';
            if (!$available && $p->relationLoaded('availabilityWindows')) {
                $available = $p->availabilityWindows->contains(
                    fn ($w) => $w->end_at && Carbon::parse($w->end_at)->isFuture()
                );
            }

            $portfolio = $p->relationLoaded('portfolio') ? $p->portfolio : null;

            return [
                'id'                 => $p->id,
                'user_id'            => $p->user_id,
                'name'               => $p->user?->name ?? 'Talent',
                'avatar_path'        => $p->avatar_path ?: $p->user?->avatar_path,
                'headline'           => $p->headline,
                'bio'                => Str::limit((string) $p->bio, 220),
                'city'               => $p->city,
                'country'            => $p->country,
                'profile_type'       => $p->profile_type,
                'is_verified'        => (bool) $p->is_verified,
                'skills'             => $p->skills->map(fn ($s) => [
                    'id'    => $s->id,
                    'name'  => $s->name,
                    'level' => $s->pivot->level ?? null,
                ])->values(),
                'education_level'    => $level,
                'education_label'    => $label,
                'latest_degree'      => $latestEdu?->degree,
                'latest_institution' => $latestEdu?->institution,
                'experience_months'  => $months,
                'available'          => $available,
                'portfolio_slug'     => $portfolio?->public_slug ?? $portfolio?->slug ?? null,
                'portfolio_url'      => $p->portfolio_url,
                'updated_at'         => $p->updated_at,
            ];
        });

        return response()->json(['data' => $data->values()]);
    }

    private function educationLevel($educations): array
    {
        $best = 0;
        foreach ($educations as $e) {
            $text = Str::lower((string) ($e->degree ?? ''));
            foreach (self::LEVELS as $level => [$label, $regex]) {
                if ($level > $best && preg_match($regex, $text)) {
                    $best = $level;
                }
            }
        }
        return [$best, $best ? self::LEVELS[$best][0] : null];
    }
}