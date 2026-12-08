<?php

namespace App\Services\Assistant;

use App\Models\Application;
use App\Models\Company;
use App\Models\CompanyMember;
use App\Models\Employee;
use App\Models\JobOffer;
use App\Models\Mission;
use App\Models\ProfessionalProfile;
use App\Models\Proposal;
use App\Models\ResourceOffer;
use App\Models\ResourceRequest;
use App\Models\Skill;
use App\Models\University;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Outils que Tali peut appeler pour lire les VRAIES données de TalentShare.
 *
 * Ce que Tali PEUT voir :
 *  - tout ce qui est public ou visible aux membres : entreprises, universités, talents
 *    (profils "public" ; "network" pour les comptes non-talents), offres et demandes publiées ;
 *  - TOUT ce qui concerne le compte de l'utilisateur connecté (son profil, son entreprise,
 *    son université, ses candidatures, son activité).
 *
 * Ce que Tali ne voit JAMAIS (et qu'aucun outil ne renvoie) :
 *  - emails, téléphones, adresses personnelles ;
 *  - profils privés d'autres personnes, messagerie, notes internes des recruteurs ;
 *  - candidatures ou propositions d'un autre utilisateur.
 *
 * Tous les outils sont en LECTURE SEULE.
 */
class AssistantTools
{
    private const BUSY_MISSION_STATUSES = ['pending_employee', 'planned', 'active'];
    private const MAX_RESULTS = 10;

    private const STOPWORDS = [
        'de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'en', 'et', 'ou', 'au', 'aux', 'pour',
        'dans', 'sur', 'avec', 'the', 'of', 'and', 'for', 'in', 'a', 'an',
    ];

    public function __construct(private readonly User $user)
    {
    }

    /* ============================================================
       DÉFINITIONS envoyées au modèle (selon le rôle)
    ============================================================ */

    public function definitions(): array
    {
        $limit = ['type' => 'integer', 'description' => 'Nombre de résultats (1 à 10, 6 par défaut).'];
        $str   = fn (string $d) => ['type' => 'string', 'description' => $d];
        $bool  = fn (string $d) => ['type' => 'boolean', 'description' => $d];

        $tools = [
            $this->def('search_companies',
                "Cherche des ENTREPRISES inscrites sur TalentShare par nom, secteur d'activité, description ou ville. "
                . "À utiliser pour « trouve-moi des entreprises dans le secteur X ». Si peu de résultats, réessaie avec des synonymes (ex : informatique, IT, numérique, logiciel, technologie).",
                [
                    'query'         => $str("Mots-clés : secteur, activité ou nom."),
                    'city'          => $str('Ville.'),
                    'verified_only' => $bool('true = uniquement les entreprises vérifiées.'),
                    'limit'         => $limit,
                ]),
            $this->def('get_company_details',
                "Donne la fiche complète d'une entreprise (secteur, taille, description, site, offres ouvertes). Utilise l'id obtenu avec search_companies.",
                ['company_id' => ['type' => 'integer', 'description' => "Identifiant de l'entreprise."]],
                ['company_id']),
            $this->def('search_universities',
                "Cherche des UNIVERSITÉS / écoles inscrites sur TalentShare par nom, description ou ville.",
                [
                    'query' => $str('Mots-clés : nom, domaine.'),
                    'city'  => $str('Ville.'),
                    'limit' => $limit,
                ]),
            $this->def('search_talents',
                "Cherche des TALENTS (profils professionnels visibles) par métier, compétence, formation ou ville. Ne renvoie jamais de coordonnées.",
                [
                    'query'                   => $str('Mots-clés : métier, compétence, technologie, formation.'),
                    'city'                    => $str('Ville.'),
                    'looking_for_opportunity' => $bool('true = uniquement ceux qui cherchent activement une opportunité.'),
                    'limit'                   => $limit,
                ]),
            $this->def('get_talent_profile',
                "Donne le profil COMPLET d'un talent : titre, bio, compétences avec niveau, expériences, formations, certifications, langues, disponibilités, portfolio. Utilise l'id obtenu avec search_talents.",
                ['profile_id' => ['type' => 'integer', 'description' => 'Identifiant du profil (champ id de search_talents).']],
                ['profile_id']),
            $this->def('search_resource_offers',
                "Cherche des OFFRES DE RESSOURCES partagées (employés/talents qu'une entreprise met à disposition) publiées et disponibles.",
                [
                    'query'  => $str('Mots-clés : compétence, métier, technologie.'),
                    'city'   => $str('Ville.'),
                    'remote' => $bool('true = télétravail possible uniquement.'),
                    'limit'  => $limit,
                ]),
            $this->def('search_resource_requests',
                "Cherche des DEMANDES DE RESSOURCES publiées par des entreprises qui ont besoin d'un talent ou d'un renfort.",
                [
                    'query'  => $str('Mots-clés : compétence, métier.'),
                    'city'   => $str('Ville.'),
                    'remote' => $bool('true = télétravail possible uniquement.'),
                    'limit'  => $limit,
                ]),
            $this->def('search_job_offers',
                "Cherche des OFFRES D'EMPLOI / stage / mission publiées et encore ouvertes aux candidatures.",
                [
                    'query'  => $str('Mots-clés : intitulé, compétence.'),
                    'city'   => $str('Ville.'),
                    'remote' => $bool('true = télétravail possible uniquement.'),
                    'limit'  => $limit,
                ]),
            $this->def('get_item_details',
                "Donne le détail COMPLET d'une offre d'emploi, d'une offre de ressource ou d'une demande de ressource (description, compétences requises, dates, conditions, lieu…). Utilise l'id obtenu par une recherche.",
                [
                    'type' => ['type' => 'string', 'enum' => ['job_offer', 'resource_offer', 'resource_request'], 'description' => "Type d'élément."],
                    'id'   => ['type' => 'integer', 'description' => "Identifiant de l'élément."],
                ],
                ['type', 'id']),
            $this->def('list_skills',
                "Cherche des compétences existantes sur la plateforme par nom (pour proposer les bons mots-clés).",
                ['query' => $str('Début ou partie du nom de la compétence.')],
                ['query']),
            $this->def('get_platform_stats',
                "Donne les chiffres globaux de la plateforme : nombre d'entreprises, d'universités, de talents visibles, d'offres et de demandes publiées.",
                []),
        ];

        if ($this->isTalent()) {
            $tools[] = $this->def('get_my_profile',
                "Lit le profil COMPLET du talent connecté (titre, bio, compétences, expériences, formations, langues, disponibilités…) avec un score de complétude et la liste de ce qui manque. À utiliser pour toute question sur « mon profil ».",
                []);
            $tools[] = $this->def('get_my_applications',
                "Liste les candidatures du talent connecté avec leur statut (sent, viewed, shortlisted, interview, accepted, rejected).",
                []);
        }

        if ($this->user->isCompany()) {
            $tools[] = $this->def('get_my_company_profile',
                "Lit le profil COMPLET de l'entreprise (ou des entreprises) de l'utilisateur connecté, avec un score de complétude, ce qui manque, et ses chiffres clés. À utiliser pour toute question sur « mon profil », « mon entreprise ».",
                []);
            $tools[] = $this->def('get_company_overview',
                "Résumé de l'activité de l'entreprise connectée : offres d'emploi, demandes et offres de ressources par statut, nouvelles candidatures, propositions en attente.",
                []);
        }

        if ($this->user->isUniversity()) {
            $tools[] = $this->def('get_my_university_profile',
                "Lit le profil COMPLET de l'université connectée avec un score de complétude, ce qui manque, et ses chiffres clés (départements, filières, étudiants, partenariats, opportunités, conventions). À utiliser pour toute question sur « mon profil », « mon université ».",
                []);
        }

        return $tools;
    }

    /* ============================================================
       EXÉCUTION
    ============================================================ */

    public function execute(string $name, array $input): array
    {
        try {
            return match ($name) {
                'search_companies'          => $this->searchCompanies($input),
                'get_company_details'       => $this->getCompanyDetails($input),
                'search_universities'       => $this->searchUniversities($input),
                'search_talents'            => $this->searchTalents($input),
                'get_talent_profile'        => $this->getTalentProfile($input),
                'search_resource_offers'    => $this->searchResourceOffers($input),
                'search_resource_requests'  => $this->searchResourceRequests($input),
                'search_job_offers'         => $this->searchJobOffers($input),
                'get_item_details'          => $this->getItemDetails($input),
                'list_skills'               => $this->listSkills($input),
                'get_platform_stats'        => $this->getPlatformStats(),
                'get_my_profile'            => $this->isTalent() ? $this->getMyProfile() : $this->denied(),
                'get_my_applications'       => $this->isTalent() ? $this->getMyApplications() : $this->denied(),
                'get_my_company_profile'    => $this->user->isCompany() ? $this->getMyCompanyProfile() : $this->denied(),
                'get_company_overview'      => $this->user->isCompany() ? $this->getCompanyOverview() : $this->denied(),
                'get_my_university_profile' => $this->user->isUniversity() ? $this->getMyUniversityProfile() : $this->denied(),
                default                     => ['error' => "Outil inconnu : {$name}"],
            };
        } catch (\Throwable $e) {
            report($e);
            return ['error' => "Impossible de récupérer ces données pour le moment."];
        }
    }

    /* ============================================================
       ENTREPRISES & UNIVERSITÉS
    ============================================================ */

    private function searchCompanies(array $in): array
    {
        $q = Company::query();

        $this->applySearch($q, $this->text($in, 'query'), ['name', 'industry', 'description', 'city']);

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }
        if (($in['verified_only'] ?? null) === true) {
            $q->where('is_verified', true);
        }

        $rows = $q->orderByDesc('is_verified')->latest('id')->limit($this->limit($in))->get();

        $openJobs = JobOffer::whereIn('company_id', $rows->pluck('id'))
            ->where('status', 'published')
            ->selectRaw('company_id, COUNT(*) as total')
            ->groupBy('company_id')
            ->pluck('total', 'company_id');

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($c) => [
                'id'               => $c->id,
                'name'             => $c->name,
                'industry'         => $c->industry,
                'size'             => $c->size,
                'city'             => $c->city,
                'country'          => $c->country,
                'description'      => $this->cut($c->description, 300),
                'website'          => $c->website,
                'is_verified'      => (bool) $c->is_verified,
                'open_job_offers'  => (int) ($openJobs[$c->id] ?? 0),
                'link'             => "/entreprises/{$c->id}",
            ])->all(),
        ];
    }

    private function getCompanyDetails(array $in): array
    {
        $c = Company::find((int) ($in['company_id'] ?? 0));
        if (!$c) {
            return ['error' => 'Entreprise introuvable.'];
        }

        $jobs = JobOffer::where('company_id', $c->id)->where('status', 'published')
            ->latest('id')->limit(6)->get(['id', 'title', 'offer_type', 'city', 'remote']);

        return [
            'id'          => $c->id,
            'name'        => $c->name,
            'industry'    => $c->industry,
            'size'        => $c->size,
            'description' => $this->cut($c->description, 1500),
            'website'     => $c->website,
            'city'        => $c->city,
            'country'     => $c->country,
            'is_verified' => (bool) $c->is_verified,
            'open_job_offers' => $jobs->map(fn ($j) => [
                'id'     => $j->id,
                'title'  => $j->title,
                'type'   => $j->offer_type,
                'city'   => $j->city,
                'remote' => (bool) $j->remote,
                'link'   => $this->isTalent() ? "/opportunites/{$j->id}" : "/job-offers/{$j->id}",
            ])->all(),
            'published_resource_offers'   => ResourceOffer::where('company_id', $c->id)->where('status', 'published')->count(),
            'published_resource_requests' => ResourceRequest::where('company_id', $c->id)->where('status', 'published')->count(),
            'link'        => "/entreprises/{$c->id}",
        ];
    }

    private function searchUniversities(array $in): array
    {
        $q = University::query();

        $this->applySearch($q, $this->text($in, 'query'), ['name', 'description', 'city']);

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }

        $rows = $q->orderByDesc('is_verified')->latest('id')->limit($this->limit($in))
            ->get(['id', 'name', 'description', 'city', 'country', 'website', 'is_verified']);

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($u) => [
                'id'          => $u->id,
                'name'        => $u->name,
                'description' => $this->cut($u->description, 300),
                'city'        => $u->city,
                'country'     => $u->country,
                'website'     => $u->website,
                'is_verified' => (bool) $u->is_verified,
            ])->all(),
        ];
    }

    /* ============================================================
       TALENTS
    ============================================================ */

    private function profileVisibilities(): array
    {
        // Les recruteurs, universités et admins voient aussi les profils "network".
        return $this->isTalent() ? ['public'] : ['public', 'network'];
    }

    private function searchTalents(array $in): array
    {
        $q = ProfessionalProfile::query()
            ->with(['user:id,name', 'skills:id,name'])
            ->whereIn('visibility', $this->profileVisibilities());

        $this->applySearch(
            $q,
            $this->text($in, 'query'),
            ['headline', 'bio', 'field_of_study', 'university'],
            ['skills' => 'name', 'experiences' => 'title', 'educations' => 'field_of_study']
        );

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }
        if (($in['looking_for_opportunity'] ?? null) === true) {
            $q->where('looking_for_opportunity', true);
        }

        $rows = $q->latest('id')->limit($this->limit($in))->get();

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($p) => [
                'id'                      => $p->id,
                'name'                    => $p->user?->name,
                'headline'                => $p->headline,
                'city'                    => $p->city,
                'country'                 => $p->country,
                'skills'                  => $p->skills->pluck('name')->take(10)->all(),
                'is_verified'             => (bool) $p->is_verified,
                'looking_for_opportunity' => (bool) $p->looking_for_opportunity,
                'study'                   => $p->field_of_study ? trim($p->field_of_study . ' ' . ($p->university ?? '')) : null,
                'link'                    => "/talents/{$p->id}",
            ])->all(),
        ];
    }

    private function getTalentProfile(array $in): array
    {
        $p = ProfessionalProfile::find((int) ($in['profile_id'] ?? 0));
        if (!$p) {
            return ['error' => 'Profil introuvable.'];
        }

        $own = (int) $p->user_id === (int) $this->user->id;
        if (!$own && !in_array($p->visibility, $this->profileVisibilities(), true)) {
            return ['error' => "Ce profil n'est pas accessible (il est privé)."];
        }

        return $this->profileDetails($p);
    }

    private function getMyProfile(): array
    {
        $p = $this->user->professionalProfile;
        if (!$p) {
            return [
                'message'            => "Aucun profil professionnel créé.",
                'completion_percent' => 0,
                'missing'            => ['Créer le profil'],
                'link'               => '/profile',
            ];
        }

        $details = $this->profileDetails($p);

        return array_merge($details, [
            'visibility'    => $p->visibility,
            'cv_uploaded'   => !empty($p->cv_path),
            'completion'    => $this->completion([
                'Titre professionnel (headline)'  => !empty($p->headline),
                'Biographie détaillée'            => mb_strlen((string) $p->bio) >= 80,
                'Photo de profil'                 => !empty($p->avatar_path),
                'Ville et pays'                   => !empty($p->city) && !empty($p->country),
                'Au moins 5 compétences'          => $p->skills->count() >= 5,
                'Au moins 1 expérience'           => $p->experiences->count() >= 1,
                'Au moins 1 formation'            => $p->educations->count() >= 1,
                'Langues'                         => $p->languages->count() >= 1,
                'CV ou portfolio'                 => !empty($p->cv_path) || !empty($p->portfolio_url) || (bool) $p->portfolio,
                'Une disponibilité renseignée'    => $p->availabilityWindows->count() >= 1,
                'Certifications'                  => $p->certifications->count() >= 1,
            ]),
        ]);
    }

    /** Détail d'un profil professionnel (sans aucune coordonnée). */
    private function profileDetails(ProfessionalProfile $p): array
    {
        $p->loadMissing([
            'user:id,name',
            'skills',
            'experiences',
            'educations',
            'certifications',
            'languages',
            'portfolio',
            'availabilityWindows' => fn ($q) => $q->where('end_at', '>=', now()->startOfDay())->orderBy('start_at'),
        ]);

        $portfolio = $p->portfolio;
        $portfolioPublic = $portfolio && ($portfolio->visibility === 'public') && $portfolio->public_slug;

        return [
            'id'                      => $p->id,
            'name'                    => $p->user?->name,
            'headline'                => $p->headline,
            'bio'                     => $this->cut($p->bio, 1200),
            'city'                    => $p->city,
            'country'                 => $p->country,
            'profile_type'            => $p->profile_type,
            'is_verified'             => (bool) $p->is_verified,
            'looking_for_opportunity' => (bool) $p->looking_for_opportunity,
            'skills'                  => $p->skills->take(20)->map(fn ($s) => [
                'name'  => $s->name,
                'level' => $s->pivot?->level,
                'years' => $s->pivot?->years_experience,
            ])->all(),
            'experiences'             => $p->experiences->take(8)->map(fn ($e) => [
                'title'       => $e->title,
                'company'     => $e->company,
                'location'    => $e->location,
                'from'        => $this->d($e->start_date),
                'to'          => $e->is_current ? 'en cours' : $this->d($e->end_date),
                'description' => $this->cut($e->description, 250),
            ])->all(),
            'educations'              => $p->educations->take(6)->map(fn ($e) => [
                'institution' => $e->institution,
                'degree'      => $e->degree,
                'field'       => $e->field_of_study,
                'level'       => $e->study_level,
                'from'        => $this->d($e->start_date),
                'to'          => $e->is_current ? 'en cours' : $this->d($e->end_date),
            ])->all(),
            'certifications'          => $p->certifications->take(6)->map(fn ($c) => [
                'name'   => $c->name,
                'issuer' => $c->issuing_organization,
                'date'   => $this->d($c->issue_date),
            ])->all(),
            'languages'               => $p->languages->map(fn ($l) => ['name' => $l->name, 'level' => $l->level])->all(),
            'availabilities'          => $p->availabilityWindows->take(5)->map(fn ($a) => [
                'from'     => $this->d($a->start_at),
                'to'       => $this->d($a->end_at),
                'status'   => $a->status,
                'workload' => $a->workload_percent,
                'remote'   => (bool) $a->remote,
                'city'     => $a->location_city,
            ])->all(),
            'links'                   => array_filter([
                'portfolio_site' => $p->portfolio_url,
                'linkedin'       => $p->linkedin_url,
                'github'         => $p->github_url,
            ]),
            'public_portfolio'        => $portfolioPublic ? "/portfolio/{$portfolio->public_slug}" : null,
            'link'                    => "/talents/{$p->id}",
        ];
    }

    /* ============================================================
       OFFRES, DEMANDES, DÉTAILS
    ============================================================ */

    private function searchResourceOffers(array $in): array
    {
        $myIds = $this->myCompanyIds();

        $busy = Mission::whereNotNull('resource_offer_id')
            ->whereIn('status', self::BUSY_MISSION_STATUSES)
            ->select('resource_offer_id');

        $q = ResourceOffer::query()
            ->with(['company:id,name', 'skills:id,name'])
            ->where('status', 'published')
            ->whereDate('end_at', '>=', now()->toDateString())
            ->whereNotIn('id', $busy)
            ->where(function ($v) use ($myIds) {
                $v->where('visibility', 'public');
                if (!empty($myIds)) {
                    $v->orWhere('visibility', 'companies');
                }
            });

        if (!empty($myIds)) {
            $q->whereNotIn('company_id', $myIds);
        }

        $this->applySearch($q, $this->text($in, 'query'), ['title', 'description'], ['skills' => 'name']);

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }
        if (($in['remote'] ?? null) === true) {
            $q->where('remote', true);
        }

        $rows = $q->latest('id')->limit($this->limit($in))->get();

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($o) => [
                'id'               => $o->id,
                'title'            => $o->title,
                'company'          => $o->company?->name,
                'skills'           => $o->skills->pluck('name')->take(8)->all(),
                'remote'           => (bool) $o->remote,
                'city'             => $o->city,
                'country'          => $o->country,
                'available_from'   => $this->d($o->start_at),
                'available_until'  => $this->d($o->end_at),
                'workload_percent' => $o->workload_percent,
                'link'             => "/resource-offers/{$o->id}",
            ])->all(),
        ];
    }

    private function searchResourceRequests(array $in): array
    {
        $myIds = $this->myCompanyIds();

        $q = ResourceRequest::query()
            ->with(['company:id,name', 'skills:id,name'])
            ->published()
            ->notExpired();

        if (!empty($myIds)) {
            $q->whereNotIn('company_id', $myIds);
        }

        $this->applySearch($q, $this->text($in, 'query'), ['title', 'description'], ['skills' => 'name']);

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }
        if (($in['remote'] ?? null) === true) {
            $q->where('remote', true);
        }

        $rows = $q->latest('id')->limit($this->limit($in))->get();

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($r) => [
                'id'              => $r->id,
                'title'           => $r->title,
                'company'         => $r->company?->name,
                'skills'          => $r->skills->pluck('name')->take(8)->all(),
                'remote'          => (bool) $r->remote,
                'city'            => $r->city,
                'country'         => $r->country,
                'start_at'        => $this->d($r->start_at),
                'end_at'          => $this->d($r->end_at),
                'urgency'         => $r->urgency,
                'positions_count' => $r->positions_count,
                'link'            => "/resource-requests/{$r->id}",
            ])->all(),
        ];
    }

    private function searchJobOffers(array $in): array
    {
        $q = JobOffer::query()
            ->with(['company:id,name', 'skills:id,name'])
            ->where('status', 'published')
            ->where(function ($d) {
                $d->whereNull('application_deadline')
                  ->orWhereDate('application_deadline', '>=', now()->toDateString());
            });

        $this->applySearch($q, $this->text($in, 'query'), ['title', 'description'], ['skills' => 'name']);

        if ($c = $this->text($in, 'city')) {
            $q->where('city', $this->likeOp(), $this->like($c));
        }
        if (($in['remote'] ?? null) === true) {
            $q->where('remote', true);
        }

        $rows = $q->latest('id')->limit($this->limit($in))->get();
        $isTalent = $this->isTalent();

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($o) => [
                'id'       => $o->id,
                'title'    => $o->title,
                'company'  => $o->company?->name,
                'type'     => $o->offer_type,
                'skills'   => $o->skills->pluck('name')->take(8)->all(),
                'remote'   => (bool) $o->remote,
                'city'     => $o->city,
                'country'  => $o->country,
                'duration' => $o->duration_text,
                'salary'   => ($o->salary_min || $o->salary_max)
                    ? trim(($o->salary_min ?? '?') . ' - ' . ($o->salary_max ?? '?') . ' ' . $o->currency)
                    : null,
                'deadline' => $this->d($o->application_deadline),
                'link'     => $isTalent ? "/opportunites/{$o->id}" : "/job-offers/{$o->id}",
            ])->all(),
        ];
    }

    private function getItemDetails(array $in): array
    {
        $id   = (int) ($in['id'] ?? 0);
        $type = (string) ($in['type'] ?? '');
        $mine = $this->myCompanyIds();
        $isCompany = $this->user->isCompany();

        if ($type === 'job_offer') {
            $o = JobOffer::with(['company:id,name', 'skills'])->find($id);
            if (!$o || ($o->status !== 'published' && !in_array($o->company_id, $mine, true))) {
                return ['error' => 'Offre introuvable ou non accessible.'];
            }

            return [
                'type'        => 'job_offer',
                'id'          => $o->id,
                'title'       => $o->title,
                'company'     => $o->company?->name,
                'company_link' => $o->company ? "/entreprises/{$o->company->id}" : null,
                'offer_type'  => $o->offer_type,
                'description' => $this->cut($o->description, 2000),
                'skills'      => $o->skills->map(fn ($s) => ['name' => $s->name, 'min_level' => $s->pivot?->min_level])->all(),
                'criteria'    => $o->criteria,
                'remote'      => (bool) $o->remote,
                'city'        => $o->city,
                'country'     => $o->country,
                'duration'    => $o->duration_text,
                'trial_period' => (bool) $o->trial_enabled,
                'salary'      => ($o->salary_min || $o->salary_max) ? trim(($o->salary_min ?? '?') . ' - ' . ($o->salary_max ?? '?') . ' ' . $o->currency) : null,
                'deadline'    => $this->d($o->application_deadline),
                'status'      => $o->status,
                'link'        => $this->isTalent() ? "/opportunites/{$o->id}" : "/job-offers/{$o->id}",
            ];
        }

        if ($type === 'resource_offer') {
            $o = ResourceOffer::with(['company:id,name', 'skills', 'profile:id,user_id,headline'])->find($id);
            $visible = $o && ($o->status === 'published'
                && ($o->visibility === 'public' || ($o->visibility === 'companies' && $isCompany)))
                || ($o && in_array($o->company_id, $mine, true));
            if (!$visible) {
                return ['error' => 'Offre introuvable ou non accessible.'];
            }

            return [
                'type'        => 'resource_offer',
                'id'          => $o->id,
                'title'       => $o->title,
                'company'     => $o->company?->name,
                'company_link' => $o->company ? "/entreprises/{$o->company->id}" : null,
                'talent_headline' => $o->profile?->headline,
                'mission_type' => $o->mission_type,
                'description' => $this->cut($o->description, 2000),
                'skills'      => $o->skills->pluck('name')->take(15)->all(),
                'available_from'  => $this->d($o->start_at),
                'available_until' => $this->d($o->end_at),
                'workload_percent' => $o->workload_percent,
                'remote'      => (bool) $o->remote,
                'location_type' => $o->location_type,
                'city'        => $o->city,
                'country'     => $o->country,
                'conditions'  => $this->cut($o->conditions, 800),
                'daily_rate'  => $isCompany ? $o->daily_rate : null,
                'hourly_rate' => $isCompany ? $o->hourly_rate : null,
                'status'      => $o->status,
                'link'        => "/resource-offers/{$o->id}",
            ];
        }

        if ($type === 'resource_request') {
            $r = ResourceRequest::with(['company:id,name', 'skills'])->find($id);
            $visible = $r && (in_array($r->status, ['published'], true) || in_array($r->company_id, $mine, true));
            if (!$visible) {
                return ['error' => 'Demande introuvable ou non accessible.'];
            }

            return [
                'type'        => 'resource_request',
                'id'          => $r->id,
                'title'       => $r->title,
                'company'     => $r->company?->name,
                'company_link' => $r->company ? "/entreprises/{$r->company->id}" : null,
                'description' => $this->cut($r->description, 2000),
                'skills'      => $r->skills->map(fn ($s) => ['name' => $s->name, 'min_level' => $s->pivot?->min_level])->all(),
                'start_at'    => $this->d($r->start_at),
                'end_at'      => $this->d($r->end_at),
                'expires_at'  => $this->d($r->expires_at),
                'workload_percent' => $r->workload_percent,
                'remote'      => (bool) $r->remote,
                'city'        => $r->city,
                'country'     => $r->country,
                'urgency'     => $r->urgency,
                'positions_count' => $r->positions_count,
                'contract_type' => $r->contract_type,
                'mission_type'  => $r->mission_type,
                'budget'      => $isCompany && ($r->budget_min || $r->budget_max) ? trim(($r->budget_min ?? '?') . ' - ' . ($r->budget_max ?? '?')) : null,
                'status'      => $r->status,
                'link'        => "/resource-requests/{$r->id}",
            ];
        }

        return ['error' => "Type inconnu : utilise job_offer, resource_offer ou resource_request."];
    }

    private function listSkills(array $in): array
    {
        $s = $this->text($in, 'query');
        if (!$s) {
            return ['results' => []];
        }

        return [
            'results' => Skill::where('name', $this->likeOp(), $this->like($s))
                ->orderBy('name')->limit(15)->pluck('name')->all(),
        ];
    }

    private function getPlatformStats(): array
    {
        return [
            'companies'                    => Company::count(),
            'universities'                 => University::count(),
            'visible_talents'              => ProfessionalProfile::whereIn('visibility', $this->profileVisibilities())->count(),
            'published_job_offers'         => JobOffer::where('status', 'published')->count(),
            'published_resource_offers'    => ResourceOffer::where('status', 'published')->count(),
            'published_resource_requests'  => ResourceRequest::where('status', 'published')->count(),
        ];
    }

    /* ============================================================
       COMPTE DE L'UTILISATEUR CONNECTÉ
    ============================================================ */

    private function getMyApplications(): array
    {
        $profile = $this->user->professionalProfile;
        if (!$profile) {
            return ['message' => "Aucun profil professionnel : l'utilisateur doit d'abord compléter son profil.", 'results' => []];
        }

        $rows = Application::where('professional_profile_id', $profile->id)
            ->with(['jobOffer:id,title,company_id', 'jobOffer.company:id,name'])
            ->latest('id')->limit(15)->get();

        return [
            'count'   => $rows->count(),
            'results' => $rows->map(fn ($a) => [
                'id'           => $a->id,
                'job_title'    => $a->jobOffer?->title,
                'company'      => $a->jobOffer?->company?->name,
                'status'       => $a->status,
                'sent_at'      => $this->d($a->created_at),
                'interview_at' => $a->interview_at ? (string) $a->interview_at : null,
                'decided_at'   => $a->decided_at ? (string) $a->decided_at : null,
                'link'         => "/applications/{$a->id}",
            ])->all(),
        ];
    }

    private function getMyCompanyProfile(): array
    {
        $companies = $this->user->all_companies;
        if ($companies->isEmpty()) {
            return ['message' => "Aucune entreprise liée à ce compte.", 'link' => '/company/create'];
        }

        return [
            'companies' => $companies->map(function ($c) {
                return [
                    'id'          => $c->id,
                    'name'        => $c->name,
                    'industry'    => $c->industry,
                    'size'        => $c->size,
                    'description' => $this->cut($c->description, 1200),
                    'website'     => $c->website,
                    'address'     => $c->address,
                    'city'        => $c->city,
                    'country'     => $c->country,
                    'is_verified' => (bool) $c->is_verified,
                    'has_logo'    => !empty($c->logo_path),
                    'employees_count'  => Employee::where('company_id', $c->id)->count(),
                    'members_count'    => CompanyMember::where('company_id', $c->id)->count(),
                    'published_job_offers'        => JobOffer::where('company_id', $c->id)->where('status', 'published')->count(),
                    'published_resource_requests' => ResourceRequest::where('company_id', $c->id)->where('status', 'published')->count(),
                    'published_resource_offers'   => ResourceOffer::where('company_id', $c->id)->where('status', 'published')->count(),
                    'completion'  => $this->completion([
                        'Description détaillée (80 caractères minimum)' => mb_strlen((string) $c->description) >= 80,
                        "Secteur d'activité"        => !empty($c->industry),
                        "Taille de l'entreprise"    => !empty($c->size),
                        'Ville et pays'             => !empty($c->city) && !empty($c->country),
                        'Adresse'                   => !empty($c->address),
                        'Site web'                  => !empty($c->website),
                        'Logo'                      => !empty($c->logo_path),
                        'Entreprise vérifiée'       => (bool) $c->is_verified,
                    ]),
                    'link'        => "/entreprises/{$c->id}",
                ];
            })->all(),
        ];
    }

    private function getCompanyOverview(): array
    {
        $ids = $this->myCompanyIds();
        if (empty($ids)) {
            return ['message' => "Aucune entreprise liée à ce compte.", 'link' => '/company/create'];
        }

        $byStatus = fn ($model) => $model::whereIn('company_id', $ids)
            ->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status')->all();

        $newApplications = Application::whereHas('jobOffer', fn ($j) => $j->whereIn('company_id', $ids))
            ->where('status', 'sent')->count();

        $pendingProposals = Proposal::whereIn('to_company_id', $ids)
            ->whereIn('status', ['sent', 'viewed'])->count();

        return [
            'job_offers_by_status'        => $byStatus(JobOffer::class),
            'resource_requests_by_status' => $byStatus(ResourceRequest::class),
            'resource_offers_by_status'   => $byStatus(ResourceOffer::class),
            'new_applications_to_review'  => $newApplications,
            'pending_proposals_received'  => $pendingProposals,
            'links' => [
                'job_offers' => '/job-offers',
                'proposals'  => '/resource-proposals',
                'missions'   => '/missions',
            ],
        ];
    }

    private function getMyUniversityProfile(): array
    {
        $universities = $this->user->universities()
            ->withCount(['departments', 'programs', 'students', 'partnerships', 'opportunities', 'conventions'])
            ->get();

        if ($universities->isEmpty()) {
            return ['message' => "Aucune université liée à ce compte.", 'link' => '/university'];
        }

        return [
            'universities' => $universities->map(fn ($u) => [
                'id'          => $u->id,
                'name'        => $u->name,
                'description' => $this->cut($u->description, 1200),
                'website'     => $u->website,
                'address'     => $u->address,
                'city'        => $u->city,
                'country'     => $u->country,
                'is_verified' => (bool) $u->is_verified,
                'has_logo'    => !empty($u->logo_path),
                'departments_count'   => $u->departments_count,
                'programs_count'      => $u->programs_count,
                'students_count'      => $u->students_count,
                'partnerships_count'  => $u->partnerships_count,
                'opportunities_count' => $u->opportunities_count,
                'conventions_count'   => $u->conventions_count,
                'completion'  => $this->completion([
                    'Description détaillée (80 caractères minimum)' => mb_strlen((string) $u->description) >= 80,
                    'Ville et pays'             => !empty($u->city) && !empty($u->country),
                    'Adresse'                   => !empty($u->address),
                    'Site web'                  => !empty($u->website),
                    'Logo'                      => !empty($u->logo_path),
                    'Au moins 1 département'    => $u->departments_count >= 1,
                    'Au moins 1 filière'        => $u->programs_count >= 1,
                    'Au moins 1 partenariat'    => $u->partnerships_count >= 1,
                    'Université vérifiée'       => (bool) $u->is_verified,
                ]),
                'link'        => '/university?tab=profile',
            ])->all(),
        ];
    }

    /* ============================================================
       HELPERS
    ============================================================ */

    private function def(string $name, string $description, array $properties, array $required = []): array
    {
        return [
            'name'         => $name,
            'description'  => $description,
            'input_schema' => [
                'type'       => 'object',
                'properties' => empty($properties) ? new \stdClass() : $properties,
                'required'   => $required,
            ],
        ];
    }

    private function isTalent(): bool
    {
        return $this->user->isTalent();
    }

    private function myCompanyIds(): array
    {
        if (!$this->user->isCompany()) {
            return [];
        }

        return $this->user->all_companies->pluck('id')->all();
    }

    private function text(array $in, string $key): ?string
    {
        $v = trim((string) ($in[$key] ?? ''));
        return $v === '' ? null : mb_substr($v, 0, 100);
    }

    /** PostgreSQL : LIKE est sensible à la casse, on utilise ILIKE. */
    private function likeOp(): string
    {
        return DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
    }

    /** Échappe % et _ pour éviter les LIKE détournés. */
    private function like(string $s): string
    {
        return '%' . addcslashes($s, '%_\\') . '%';
    }

    /** Découpe la recherche en mots (avec variante sans accents), sans mots vides. */
    private function tokens(string $s): array
    {
        $out = [];
        foreach (preg_split('/[\s,;]+/u', mb_strtolower($s), -1, PREG_SPLIT_NO_EMPTY) as $t) {
            $t = trim($t, "\"'.()");
            if (mb_strlen($t) < 2 || in_array($t, self::STOPWORDS, true)) {
                continue;
            }
            $out[] = $t;
            $ascii = Str::ascii($t);
            if ($ascii !== $t) {
                $out[] = $ascii;
            }
        }

        return array_slice(array_values(array_unique($out)), 0, 8);
    }

    /**
     * Recherche tolérante : un résultat est gardé s'il correspond à AU MOINS UN mot,
     * sur l'une des colonnes (ou des relations) indiquées.
     */
    private function applySearch($q, ?string $s, array $columns, array $relations = []): void
    {
        if (!$s) {
            return;
        }

        $tokens = $this->tokens($s);
        if (empty($tokens)) {
            return;
        }

        $op = $this->likeOp();

        $q->where(function ($w) use ($tokens, $columns, $relations, $op) {
            foreach ($tokens as $t) {
                $pattern = $this->like($t);
                foreach ($columns as $col) {
                    $w->orWhere($col, $op, $pattern);
                }
                foreach ($relations as $rel => $col) {
                    $w->orWhereHas($rel, fn ($k) => $k->where($col, $op, $pattern));
                }
            }
        });
    }

    private function completion(array $checks): array
    {
        $done = array_keys(array_filter($checks));

        return [
            'percent' => (int) round(count($done) / max(1, count($checks)) * 100),
            'done'    => $done,
            'missing' => array_values(array_diff(array_keys($checks), $done)),
        ];
    }

    private function cut(?string $text, int $max): ?string
    {
        if (!$text) {
            return null;
        }

        return Str::limit(trim(strip_tags($text)), $max);
    }

    private function d($value): ?string
    {
        if (!$value) {
            return null;
        }

        return $value instanceof \DateTimeInterface ? $value->format('Y-m-d') : (string) $value;
    }

    private function limit(array $in): int
    {
        return max(1, min(self::MAX_RESULTS, (int) ($in['limit'] ?? 6)));
    }

    private function denied(): array
    {
        return ['error' => "Cette information n'est pas accessible avec ce type de compte."];
    }
}