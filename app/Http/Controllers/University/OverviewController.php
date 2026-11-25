<?php

namespace App\Http\Controllers\University;

use App\Models\UniversityConvention;
use App\Models\UniversityMember;
use App\Models\UniversityPartnership;
use App\Models\UniversityProgram;
use App\Models\UniversityResourceInterest;
use App\Models\UniversityResourceOffer;
use App\Models\UniversityStudent;
use Illuminate\Http\Request;

/** Onglet « Accueil » : indicateurs, fil d'activité et complétude de la fiche. */
class OverviewController extends BaseUniversityController
{
    public function show(Request $r)
    {
        $uni = $this->uni($r);
        $uid = $uni->id;

        $students = UniversityStudent::where('university_id', $uid);
        $verified = (clone $students)->where('verification_status', 'verified')->count();
        $pendingStudents = (clone $students)->where('verification_status', 'pending')->count();
        $interestsPending = UniversityResourceInterest::where('status', 'pending')
            ->whereHas('offer', fn ($q) => $q->where('university_id', $uid))->count();

        $kpis = [
            'resources_published' => UniversityResourceOffer::where('university_id', $uid)->where('status', 'published')->count(),
            'requests_pending'    => $interestsPending,
            'students_verified'   => $verified,
            'students_total'      => (clone $students)->count(),
            'students_pending'    => $pendingStudents,
            'partners_active'     => UniversityPartnership::where('university_id', $uid)->where('status', 'active')->count(),
            'conventions_open'    => UniversityConvention::where('university_id', $uid)->whereIn('status', ['draft', 'to_sign'])->count(),
            'team'                => UniversityMember::where('university_id', $uid)->where('status', 'active')->count() + 1,
        ];

        /* Fil d'activité fusionné */
        $feed = collect();

        UniversityResourceInterest::with(['company', 'offer'])->whereHas('offer', fn ($q) => $q->where('university_id', $uid))
            ->latest()->limit(8)->get()->each(fn ($i) => $feed->push([
                'kind' => 'request', 'label' => 'Demande', 'id' => $i->id, 'offer_id' => $i->offer_id,
                'title' => $i->offer->title,
                'sub' => 'Avec ' . ($i->company?->getAttribute('name') ?? 'une entreprise'),
                'status' => $i->status, 'at' => $i->created_at,
            ]));

        UniversityResourceOffer::withCount('students')->where('university_id', $uid)->latest()->limit(8)->get()
            ->each(fn ($o) => $feed->push([
                'kind' => 'resource', 'label' => 'Ressource', 'id' => $o->id, 'type' => $o->type,
                'title' => $o->title,
                'sub' => $o->students_count . ' étudiant' . ($o->students_count > 1 ? 's' : ''),
                'status' => $o->status, 'at' => $o->created_at,
            ]));

        UniversityPartnership::with('company')->where('university_id', $uid)->latest('updated_at')->limit(6)->get()
            ->each(fn ($p) => $feed->push([
                'kind' => 'partnership', 'label' => 'Partenariat', 'id' => $p->id,
                'title' => $p->company?->getAttribute('name') ?? 'Entreprise',
                'sub' => $p->initiated_by === 'company' ? 'Demande de l\'entreprise' : 'Invitation envoyée',
                'status' => $p->status, 'at' => $p->updated_at,
            ]));

        UniversityConvention::with('student:id,full_name')->where('university_id', $uid)->latest()->limit(6)->get()
            ->each(fn ($c) => $feed->push([
                'kind' => 'convention', 'label' => 'Convention', 'id' => $c->id,
                'title' => $c->title,
                'sub' => $c->student?->full_name,
                'status' => $c->status, 'at' => $c->created_at,
            ]));

        /* Complétude de la fiche */
        $checks = [
            ['key' => 'logo',        'label' => 'Logo de l\'établissement', 'done' => (bool) $uni->logo_path],
            ['key' => 'description', 'label' => 'Présentation',             'done' => strlen((string) $uni->description) >= 40],
            ['key' => 'contact',     'label' => 'Coordonnées',              'done' => (bool) ($uni->contact_email && $uni->phone)],
            ['key' => 'website',     'label' => 'Site web',                 'done' => (bool) $uni->website],
            ['key' => 'location',    'label' => 'Géolocalisation',          'done' => $uni->latitude !== null && $uni->longitude !== null],
            ['key' => 'academic',    'label' => 'Offre académique',         'done' => UniversityProgram::where('university_id', $uid)->exists()],
            ['key' => 'team',        'label' => 'Équipe',                   'done' => $kpis['team'] > 1],
            ['key' => 'students',    'label' => 'Étudiants rattachés',      'done' => $kpis['students_total'] > 0],
        ];
        $done = collect($checks)->where('done', true)->count();

        return [
            'kpis'         => $kpis,
            'activity'     => $feed->sortByDesc('at')->take(14)->values(),
            'completeness' => ['percent' => (int) round($done / count($checks) * 100), 'items' => $checks],
        ];
    }
}
