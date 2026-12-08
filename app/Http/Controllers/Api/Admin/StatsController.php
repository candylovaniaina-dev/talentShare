<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Admin\Concerns\ResolvesUserPhoto;
use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Company;
use App\Models\University;
use App\Models\User;
use App\Models\VerificationRequest;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class StatsController extends Controller
{
    use ResolvesUserPhoto;

    public function overview()
    {
        $now = now();

        // ---------- Utilisateurs ----------
        $byRole   = User::select('role', DB::raw('COUNT(*) as c'))->groupBy('role')->pluck('c', 'role');
        $byStatus = User::select('status', DB::raw('COUNT(*) as c'))->groupBy('status')->pluck('c', 'status');

        $users = [
            'total'            => User::count(),
            'by_role'          => [
                'company'    => (int) ($byRole['company'] ?? 0),
                'employee'   => (int) ($byRole['employee'] ?? 0),
                'student'    => (int) ($byRole['student'] ?? 0),
                'university' => (int) ($byRole['university'] ?? 0),
                'admin'      => (int) ($byRole['admin'] ?? 0),
            ],
            'by_status'        => [
                'active'    => (int) ($byStatus['active'] ?? 0),
                'inactive'  => (int) ($byStatus['inactive'] ?? 0),
                'suspended' => (int) ($byStatus['suspended'] ?? 0),
            ],
            'new_7d'           => User::where('created_at', '>=', $now->copy()->subDays(7))->count(),
            'new_30d'          => User::where('created_at', '>=', $now->copy()->subDays(30))->count(),
            'active_30d'       => User::where('last_login_at', '>=', $now->copy()->subDays(30))->count(),
            'email_unverified' => User::whereNull('email_verified_at')->count(),
            'deleted'          => User::onlyTrashed()->count(),
        ];

        // ---------- Organisations ----------
        $organizations = [
            'companies'               => Company::count(),
            'companies_verified'      => Company::where('is_verified', true)->count(),
            'universities'            => University::count(),
            'universities_verified'   => University::where('is_verified', true)->count(),
            'profiles_verified'       => DB::table('professional_profiles')->where('is_verified', true)->count(),
        ];

        // ---------- Activité ----------
        $missionsByStatus = DB::table('missions')->select('status', DB::raw('COUNT(*) as c'))->groupBy('status')->pluck('c', 'status');

        $avgRating = DB::table('ratings')
            ->selectRaw('AVG((skills_score + quality_score + communication_score + punctuality_score + collaboration_score) / 5.0) as avg')
            ->value('avg');

        $activity = [
            'job_offers'          => DB::table('job_offers')->count(),
            'job_offers_open'     => DB::table('job_offers')->where('status', 'published')->count(),
            'resource_requests'   => DB::table('resource_requests')->count(),
            'resource_requests_open' => DB::table('resource_requests')->where('status', 'published')->count(),
            'resource_offers'     => DB::table('resource_offers')->whereNull('deleted_at')->count(),
            'resource_offers_open' => DB::table('resource_offers')->whereNull('deleted_at')->where('status', 'published')->count(),
            'applications'        => DB::table('applications')->count(),
            'proposals'           => DB::table('proposals')->count(),
            'proposals_accepted'  => DB::table('proposals')->where('status', 'accepted')->count(),
            'missions'            => (int) $missionsByStatus->sum(),
            'missions_by_status'  => $missionsByStatus,
            'conventions'         => DB::table('university_conventions')->count(),
            'university_students' => DB::table('university_students')->count(),
            'conversations'       => DB::table('conversations')->count(),
            'messages'            => DB::table('messages')->count(),
            'ratings'             => DB::table('ratings')->count(),
            'avg_rating'          => $avgRating !== null ? round((float) $avgRating, 2) : null,
        ];

        // ---------- À traiter ----------
        $pending = [
            'verifications'   => VerificationRequest::where('status', 'pending')->count(),
            'suspended_users' => $users['by_status']['suspended'],
        ];

        return response()->json([
            'users'         => $users,
            'organizations' => $organizations,
            'activity'      => $activity,
            'pending'       => $pending,
            'series'        => [
                'signups_30d'  => $this->signupsSeries(),
                'missions_6m'  => $this->missionsSeries(),
            ],
            'recent'        => [
                'users' => User::with([
                        'ownedCompanies:id,owner_user_id,logo_path',
                        'universities:id,owner_user_id,logo_path',
                        'professionalProfile:id,user_id,avatar_path',
                    ])->latest()->limit(6)->get(['id', 'name', 'email', 'role', 'status', 'avatar_path', 'created_at'])
                    ->map(fn (User $u) => [
                        'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role,
                        'status' => $u->status, 'created_at' => $u->created_at, 'photo_path' => $this->userPhotoPath($u),
                    ]),
                'verifications' => VerificationRequest::with('requester:id,name')
                    ->where('status', 'pending')->latest()->limit(5)->get()
                    ->map(fn ($v) => [
                        'id'        => $v->id,
                        'type'      => class_basename($v->verifiable_type),
                        'requester' => $v->requester?->name,
                        'created_at'=> $v->created_at,
                    ]),
                'audit' => AdminAuditLog::with('admin:id,name')->latest('created_at')->limit(8)->get(),
            ],
            'generated_at'  => $now->toIso8601String(),
        ]);
    }

    /** Inscriptions par jour sur 30 jours (talents = employee + student). */
    private function signupsSeries(): array
    {
        $from = now()->subDays(29)->startOfDay();

        $rows = DB::table('users')
            ->whereNull('deleted_at')
            ->where('created_at', '>=', $from)
            ->selectRaw('DATE(created_at) as d, role, COUNT(*) as c')
            ->groupByRaw('DATE(created_at), role')
            ->get();

        $days = [];
        for ($i = 0; $i < 30; $i++) {
            $d = $from->copy()->addDays($i)->toDateString();
            $days[$d] = ['date' => $d, 'talents' => 0, 'companies' => 0, 'universities' => 0, 'total' => 0];
        }

        foreach ($rows as $r) {
            $d = Carbon::parse($r->d)->toDateString();
            if (!isset($days[$d])) {
                continue;
            }
            $key = match ($r->role) {
                'company'    => 'companies',
                'university' => 'universities',
                'employee', 'student' => 'talents',
                default      => null,
            };
            if ($key) {
                $days[$d][$key] += (int) $r->c;
            }
            $days[$d]['total'] += (int) $r->c;
        }

        return array_values($days);
    }

    /** Missions créées par mois sur 6 mois. */
    private function missionsSeries(): array
    {
        $from = now()->subMonths(5)->startOfMonth();

        $months = [];
        for ($i = 0; $i < 6; $i++) {
            $m = $from->copy()->addMonths($i);
            $months[$m->format('Y-m')] = ['month' => $m->format('Y-m'), 'label' => $m->translatedFormat('M Y'), 'missions' => 0];
        }

        DB::table('missions')->where('created_at', '>=', $from)->pluck('created_at')->each(function ($createdAt) use (&$months) {
            $k = Carbon::parse($createdAt)->format('Y-m');
            if (isset($months[$k])) {
                $months[$k]['missions']++;
            }
        });

        return array_values($months);
    }
}