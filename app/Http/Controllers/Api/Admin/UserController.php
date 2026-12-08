<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Admin\Concerns\NotifiesUsers;
use App\Http\Controllers\Api\Admin\Concerns\ResolvesUserPhoto;
use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    use NotifiesUsers, ResolvesUserPhoto;

    private const ROLES    = ['admin', 'company', 'employee', 'student', 'university'];
    private const STATUSES = ['active', 'inactive', 'suspended'];

    /* ------------------------------------------------------------ LISTE */

    private function filtered(Request $request): Builder
    {
        $q = User::query();

        if ($request->boolean('trashed')) {
            $q->onlyTrashed();
        }

        if ($s = trim((string) $request->query('q', ''))) {
            $like = '%' . mb_strtolower($s) . '%';
            $q->where(function ($w) use ($like) {
                $w->whereRaw('LOWER(name) LIKE ?', [$like])
                  ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
            });
        }

        if (in_array($request->query('role'), self::ROLES, true)) {
            $q->where('role', $request->query('role'));
        }

        if (in_array($request->query('status'), self::STATUSES, true)) {
            $q->where('status', $request->query('status'));
        }

        if ($request->query('email_verified') === 'yes') {
            $q->whereNotNull('email_verified_at');
        } elseif ($request->query('email_verified') === 'no') {
            $q->whereNull('email_verified_at');
        }

        $sort = $request->query('sort', 'recent');
        match ($sort) {
            'name'       => $q->orderBy('name'),
            'last_login' => $q->orderByRaw('last_login_at DESC NULLS LAST'),
            default      => $q->orderByDesc('created_at'),
        };

        return $q;
    }

    public function index(Request $request)
    {
        $perPage = max(5, min(50, (int) $request->query('per_page', 15)));

        return $this->filtered($request)
            ->with([
                'ownedCompanies:id,owner_user_id,name,is_verified,logo_path',
                'universities:id,owner_user_id,name,is_verified,logo_path',
                'professionalProfile:id,user_id,is_verified,profile_type,headline,avatar_path',
            ])
            ->paginate($perPage)
            ->through(fn (User $u) => $this->withPhoto($u));
    }

    public function export(Request $request)
    {
        $query = $this->filtered($request);

        AdminAuditLog::record($request, 'user.export', null, 'Export CSV des utilisateurs', $request->only(['q', 'role', 'status']));

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // BOM pour Excel
            fputcsv($out, ['ID', 'Nom', 'Email', 'Rôle', 'Statut', 'Email vérifié', 'Pays', 'Inscrit le', 'Dernière connexion']);

            $query->chunk(500, function ($users) use ($out) {
                foreach ($users as $u) {
                    fputcsv($out, [
                        $u->id, $u->name, $u->email, $u->role, $u->status,
                        $u->email_verified_at ? 'oui' : 'non',
                        $u->country,
                        optional($u->created_at)->format('Y-m-d H:i'),
                        optional($u->last_login_at)->format('Y-m-d H:i'),
                    ]);
                }
            });
            fclose($out);
        }, 'utilisateurs_talentshare_' . now()->format('Ymd_His') . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /* ------------------------------------------------------------ DÉTAIL */

    public function show($id)
    {
        $user = User::withTrashed()->with([
            'ownedCompanies:id,owner_user_id,name,is_verified,logo_path',
            'universities:id,owner_user_id,name,is_verified,logo_path',
            'professionalProfile',
        ])->findOrFail($id);

        $profileId = $user->professionalProfile?->id;
        $companyIds = $user->ownedCompanies->pluck('id');

        $stats = [
            'applications'         => $profileId ? DB::table('applications')->where('professional_profile_id', $profileId)->count() : 0,
            'proposals'            => $profileId ? DB::table('proposals')->where('professional_profile_id', $profileId)->count() : 0,
            'missions'             => $profileId ? DB::table('missions')->where('professional_profile_id', $profileId)->count() : 0,
            'job_offers'           => $companyIds->isNotEmpty() ? DB::table('job_offers')->whereIn('company_id', $companyIds)->count() : 0,
            'resource_requests'    => DB::table('resource_requests')->where('created_by', $user->id)->count(),
            'conversations'        => DB::table('conversation_participants')->where('user_id', $user->id)->count(),
            'notifications_unread' => DB::table('notifications')->where('user_id', $user->id)->whereNull('read_at')->count(),
            'active_sessions'      => $user->tokens()->count(),
        ];

        $audit = AdminAuditLog::with('admin:id,name')
            ->where('target_type', 'User')->where('target_id', $user->id)
            ->latest('created_at')->limit(10)->get();

        return response()->json([
            'user'  => $this->withPhoto($user),
            'stats' => $stats,
            'audit' => $audit,
        ]);
    }

    /* ------------------------------------------------------------ CRÉER UN ADMIN */

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'     => ['required', 'string', 'max:255'],
            'email'    => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        $admin = User::withoutEvents(function () use ($data) {
            $user = new User();
            $user->forceFill([
                'name'              => $data['name'],
                'email'             => $data['email'],
                'password'          => $data['password'], // hashé par le cast
                'role'              => 'admin',
                'status'            => 'active',
                'email_verified_at' => now(),
            ])->save();
            return $user;
        });

        AdminAuditLog::record($request, 'user.create_admin', $admin, "Création du compte admin {$admin->email}");

        return response()->json(['message' => 'Compte administrateur créé.', 'user' => $admin], 201);
    }

    /* ------------------------------------------------------------ STATUT */

    public function updateStatus(Request $request, $id)
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,inactive,suspended'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Vous ne pouvez pas modifier le statut de votre propre compte.'], 422);
        }

        if ($data['status'] === 'suspended' && blank($data['reason'] ?? null)) {
            return response()->json(['message' => 'Un motif est obligatoire pour suspendre un compte.', 'errors' => ['reason' => ['Motif requis.']]], 422);
        }

        if ($user->isAdmin() && $data['status'] !== 'active' && $this->otherActiveAdmins($user->id) === 0) {
            return response()->json(['message' => 'Impossible : ce compte est le dernier administrateur actif.'], 422);
        }

        $old = $user->status;

        $user->forceFill([
            'status'            => $data['status'],
            'suspended_at'      => $data['status'] === 'suspended' ? now() : null,
            'suspension_reason' => $data['status'] === 'suspended' ? $data['reason'] : null,
        ])->save();

        if ($data['status'] !== 'active') {
            $user->tokens()->delete(); // déconnexion immédiate partout
        } elseif ($old !== 'active') {
            $this->notifyUser($user, 'account.reactivated', 'Votre compte a été réactivé', 'Un administrateur a réactivé votre compte TalentShare.', $user);
        }

        AdminAuditLog::record(
            $request,
            'user.status',
            $user,
            "Statut de {$user->email} : {$old} → {$data['status']}",
            ['from' => $old, 'to' => $data['status'], 'reason' => $data['reason'] ?? null]
        );

        return response()->json(['message' => 'Statut mis à jour.', 'user' => $user->fresh()]);
    }

    /* ------------------------------------------------------------ ACTIONS DIVERSES */

    public function revokeSessions(Request $request, $id)
    {
        $user  = User::findOrFail($id);
        $count = $user->tokens()->count();
        $user->tokens()->delete();

        AdminAuditLog::record($request, 'user.revoke_sessions', $user, "Sessions révoquées pour {$user->email}", ['count' => $count]);

        return response()->json(['message' => "{$count} session(s) révoquée(s)."]);
    }

    public function verifyEmail(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email déjà vérifié.'], 409);
        }

        $user->forceFill(['email_verified_at' => now()])->save();

        AdminAuditLog::record($request, 'user.verify_email', $user, "Email de {$user->email} marqué comme vérifié");

        return response()->json(['message' => 'Email marqué comme vérifié.', 'user' => $user]);
    }

    public function destroy(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.'], 422);
        }

        if ($user->isAdmin() && $this->otherActiveAdmins($user->id) === 0) {
            return response()->json(['message' => 'Impossible : ce compte est le dernier administrateur actif.'], 422);
        }

        $user->tokens()->delete();
        $user->delete(); // SoftDeletes

        AdminAuditLog::record($request, 'user.delete', $user, "Compte {$user->email} supprimé (restaurable)");

        return response()->json(['message' => 'Compte supprimé (restaurable depuis la corbeille).']);
    }

    public function restore(Request $request, $id)
    {
        $user = User::onlyTrashed()->findOrFail($id);
        $user->restore();

        AdminAuditLog::record($request, 'user.restore', $user, "Compte {$user->email} restauré");

        return response()->json(['message' => 'Compte restauré.', 'user' => $user]);
    }

    private function otherActiveAdmins(int $exceptId): int
    {
        return User::where('role', 'admin')->where('status', 'active')->where('id', '!=', $exceptId)->count();
    }
}