<?php

namespace App\Http\Controllers\University;

use App\Models\{Company, UniversityConvention, UniversityResourceOffer as Offer, UniversityStudent};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Consultations, évaluations de fin et rapports. */
class InsightController extends BaseUniversityController
{
    public function recordView(Request $r, int $id)
    {
        $c = $this->company($r);
        Offer::where('status', 'published')
            ->where(fn ($q) => $q->whereNull('target_company_id')->orWhere('target_company_id', $c->id))->findOrFail($id);

        $key = ['offer_id' => $id, 'company_id' => $c->id];
        if (! DB::table('university_resource_views')->insertOrIgnore($key)) {
            DB::table('university_resource_views')->where($key)->increment('views', 1, ['last_viewed_at' => now()]);
        }

        return ['ok' => true];
    }

    public function views(Request $r, int $id)
    {
        Offer::where('university_id', $this->uni($r)->id)->findOrFail($id);
        $rows = DB::table('university_resource_views')->where('offer_id', $id)->orderByDesc('last_viewed_at')->get();
        $companies = Company::whereIn('id', $rows->pluck('company_id'))->get()->keyBy('id');

        return ['views' => $rows->map(fn ($v) => [
            'company' => $this->companyCard($companies->get($v->company_id)),
            'views' => $v->views, 'last_viewed_at' => $v->last_viewed_at,
        ])];
    }

    public function evaluateAsUniversity(Request $r, int $id)
    {
        $this->requireWrite($r);
        return $this->evaluate($r, UniversityConvention::where('university_id', $this->uni($r)->id)->findOrFail($id), 'university');
    }

    public function evaluateAsCompany(Request $r, int $id)
    {
        return $this->evaluate($r, UniversityConvention::where('company_id', $this->company($r)->id)->findOrFail($id), 'company');
    }

    public function report(Request $r)
    {
        $uid = $this->uni($r)->id;
        $offerIds = Offer::where('university_id', $uid)->pluck('id');
        $count = fn ($q) => $q->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return [
            'placements' => UniversityStudent::where('university_id', $uid)
                ->selectRaw('placement_status, count(*) as total')->groupBy('placement_status')->pluck('total', 'placement_status'),
            'resources' => $count(Offer::where('university_id', $uid)),
            'selections' => $count(DB::table('university_interest_students')
                ->whereIn('interest_id', DB::table('university_resource_interests')->whereIn('offer_id', $offerIds)->select('id'))),
            'views' => (int) DB::table('university_resource_views')->whereIn('offer_id', $offerIds)->sum('views'),
            'average_scores' => DB::table('university_evaluations as e')
                ->join('university_conventions as c', 'c.id', '=', 'e.convention_id')->where('c.university_id', $uid)
                ->selectRaw('e.rater, round(avg(e.score), 1) as average')->groupBy('e.rater')->pluck('average', 'rater'),
        ];
    }

    private function evaluate(Request $r, UniversityConvention $c, string $rater)
    {
        $data = $r->validate(['score' => ['required', 'integer', 'between:1,5'], 'comment' => ['nullable', 'string', 'max:1000']]);
        $ended = $c->end_date && \Carbon\Carbon::parse($c->end_date)->lt(today());
        abort_unless(in_array($c->status, ['signed', 'archived'], true) && $ended, 422, 'L\'évaluation est possible après la fin d\'une convention signée.');

        $key = ['convention_id' => $c->id, 'rater' => $rater];
        abort_if(DB::table('university_evaluations')->where($key)->exists(), 422, 'Vous avez déjà évalué cette collaboration.');
        DB::table('university_evaluations')->insert($key + $data + ['created_at' => now(), 'updated_at' => now()]);

        return response()->json(['ok' => true], 201);
    }

    private function company(Request $r): Company
    {
        $u = $r->user();
        abort_unless($u->role === 'company', 403);
        $c = Company::where('owner_user_id', $u->id)->first() ?? $u->memberCompanies()->first();
        abort_unless($c, 404);
        return $c;
    }
}
