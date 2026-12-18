<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResourceRequest\ResourceRequestRequest;
use App\Models\ResourceRequest;
use App\Services\MatchingService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use App\Models\ResourceRequestComment;
use App\Models\ResourceRequestLike;
use App\Models\Notification;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class ResourceRequestController extends Controller
{
    // ============================================
    // INDEX — Public OU Mes demandes
    // ============================================
    public function index(Request $request)
    {
        $user = auth('sanctum')->user();

        // ✅ Mes demandes
        if ($request->boolean('my')) {
            abort_unless($user, 401);

            $companyIds = $user->companies()->pluck('id')->toArray();

            return ResourceRequest::myPublications($user->id, $companyIds)
                ->with([
                    'company:id,name,logo_path',
                    'author:id,name,role',
                    'author.professionalProfile:id,user_id,avatar_path,headline',
                    'skills',
                ])
                ->withCount(['proposals', 'likes', 'comments'])
                ->latest()
                ->get()
                ->map(fn ($r) => $this->appendDisplayData($r));
        }

        // ✅ Liste publique
        return ResourceRequest::published()
            ->with([
                'company:id,name,logo_path,city,country,is_verified',
                'author:id,name,role',
                'author.professionalProfile:id,user_id,avatar_path,headline',
                'skills.category.parent',
                'skills.category',
            ])
            ->withCount(['proposals', 'likes', 'comments'])
            ->when($user, function ($q) use ($user) {
                $q->with(['likes' => fn ($lq) => $lq->where('user_id', $user->id)]);
            })
            ->when($request->search, fn ($q, $s) => $q->search($s))
            ->when($request->skill_id, fn ($q, $id) =>
                $q->whereHas('skills', fn ($sq) => $sq->where('skills.id', $id))
            )
            ->when($request->country, fn ($q, $v) => $q->where('country', $v))
            ->when($request->city, fn ($q, $v) => $q->where('city', 'ilike', "%{$v}%"))
            ->when($request->boolean('remote'), fn ($q) => $q->where('remote', true))
            ->when($request->urgency, fn ($q, $v) => $q->where('urgency', $v))
            ->when($request->budget_min, fn ($q, $v) => $q->where('budget_max', '>=', $v))
            ->when($request->budget_max, fn ($q, $v) => $q->where('budget_min', '<=', $v))
            ->latest()
            ->paginate($request->get('per_page', 15))
            ->through(function ($r) use ($user) {
                $r->is_liked = $user ? $r->likes->where('user_id', $user->id)->isNotEmpty() : false;
                unset($r->likes);
                return $this->appendDisplayData($r);
            });
    }

    // ============================================
    // MATCHING
    // ============================================
    public function matchingForMe(Request $request, MatchingService $matching)
    {
        $user = $request->user();
        $profile = $user->professionalProfile;

        if (!$profile) {
            return response()->json(['data' => [], 'match_count' => 0, 'profile_found' => false]);
        }

        $requests = ResourceRequest::published()
            ->where('created_by', '!=', $user->id)
            ->with([
                'company:id,name,logo_path,city,country,is_verified',
                'author:id,name,role',
                'author.professionalProfile:id,user_id,avatar_path,headline',
                'skills',
            ])
            ->withCount(['proposals', 'likes', 'comments'])
            ->latest()
            ->limit(50)
            ->get();

        $ranked = $requests->map(function ($r) use ($profile, $matching) {
            $r->match_score = $matching->score($r, $profile)['total'];
            $r->is_liked = false;
            return $this->appendDisplayData($r);
        })
        ->filter(fn ($r) => $r->match_score > 0)
        ->sortByDesc('match_score')
        ->values();

        return response()->json([
            'data' => $ranked,
            'match_count' => $ranked->count(),
            'profile_found' => true,
        ]);
    }

    // ============================================
    // SHOW (avec vue unique)
    // ============================================
    public function show(Request $request, ResourceRequest $resourceRequest)
    {
      \Illuminate\Support\Facades\Gate::forUser(auth('sanctum')->user())
    ->authorize('view', $resourceRequest);

        $user = auth('sanctum')->user();
        $isOwner = $user && (
            $user->id === $resourceRequest->created_by
            || $user->companies()->where('id', $resourceRequest->company_id)->exists()
        );

        // On vérifie si l'utilisateur a déjà vu la demande
        if (!$isOwner && $user) {
            $alreadyViewed = DB::table('resource_request_views')
                ->where('resource_request_id', $resourceRequest->id)
                ->where('user_id', $user->id)
                ->exists();

            if (!$alreadyViewed) {
                $resourceRequest->increment('views_count');

                DB::table('resource_request_views')->insert([
                    'resource_request_id' => $resourceRequest->id,
                    'user_id' => $user->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        $resourceRequest->load([
            'company:id,name,logo_path,city,country,is_verified,description',
            'author:id,name,role',
            'author.professionalProfile:id,user_id,avatar_path,headline',
            'skills.category.parent',
            'skills.category',
            'creator:id,name',
        ]);

        $resourceRequest->is_owner = $isOwner;
        $resourceRequest->proposals_count = $resourceRequest->proposals()->count();

        return $this->appendDisplayData($resourceRequest);
    }

    // ============================================
    // STORE
    // ============================================
    public function store(ResourceRequestRequest $request, NotificationService $notifications)
    {
        $user = $request->user();
        $data = $request->validated();
        $skills = $data['skills'] ?? [];
        unset($data['skills']);

        if (!empty($data['company_id'])) {
            if ($user->companies()->where('id', $data['company_id'])->doesntExist()) {
                return response()->json(['message' => 'Cette entreprise ne vous appartient pas.'], 403);
            }
            $data['author_type'] = 'company';
        } else {
            if (!$user->isTalent()) {
                return response()->json([
                    'message' => 'Seules les entreprises ou les talents peuvent publier.',
                ], 403);
            }
            $data['company_id'] = null;
            $data['author_type'] = 'talent';
        }

        $data['created_by'] = $user->id;

        if (empty($data['expires_at']) && ($data['status'] ?? 'draft') === 'published') {
            $data['expires_at'] = now()->addDays(60)->toDateString();
        }

        if (isset($data['tags']) && !is_array($data['tags'])) {
            $data['tags'] = $data['tags'] ? [$data['tags']] : null;
        }

        if (empty($data['positions_count'])) {
            $data['positions_count'] = 1;
        }

        if (empty($data['urgency'])) {
            $data['urgency'] = 'normal';
        }

        // ✅ SÉCURITÉ CDI
        if (isset($data['contract_type']) && in_array(strtolower($data['contract_type']), ['emploi', 'cdi'])) {
            $data['contract_type'] = 'emploi';
            $data['end_at'] = null;
        }

        $resourceRequest = ResourceRequest::create($data);
        $this->syncSkills($resourceRequest, $skills);

        if ($resourceRequest->status === 'published') {
            try {
                $notifications->notify(
                    $user,
                    'resource_request_published_self',
                    '✅ Votre besoin a été publié',
                    "Votre demande « {$resourceRequest->title} » est maintenant en ligne.",
                    $resourceRequest,
                    [
                        'url' => "/resource-requests/{$resourceRequest->id}",
                        'resource_request_id' => $resourceRequest->id,
                        'actor_id' => $user->id,
                    ]
                );
            } catch (\Exception $e) {
                \Log::warning('Erreur notif self: ' . $e->getMessage());
            }

            try {
                $this->notifyMatchingTalents($resourceRequest, $notifications);
            } catch (\Exception $e) {
                \Log::warning('notifyMatchingTalents failed: ' . $e->getMessage());
            }
        }

        return response()->json(
            $this->appendDisplayData($resourceRequest->load([
                'skills',
                'company',
                'author',
                'author.professionalProfile:id,user_id,avatar_path,headline',
            ])),
            201
        );
    }

    // ============================================
    // UPDATE
    // ============================================
    public function update(ResourceRequestRequest $request, ResourceRequest $resourceRequest)
    {
        $this->authorize('update', $resourceRequest);

        $data = $request->validated();
        $skills = $data['skills'] ?? null;
        unset($data['skills']);

        if (isset($data['tags']) && !is_array($data['tags'])) {
            $data['tags'] = $data['tags'] ? [$data['tags']] : null;
        }

        $wasDraft = $resourceRequest->status === 'draft';
        $resourceRequest->update($data);

        if ($skills !== null) {
            $this->syncSkills($resourceRequest, $skills);
        }

        if ($wasDraft && $resourceRequest->status === 'published') {
            try {
                $this->notifyMatchingTalents($resourceRequest, app(NotificationService::class));
            } catch (\Exception $e) {
                \Log::warning('notifyMatchingTalents failed: ' . $e->getMessage());
            }
        }

        return $this->appendDisplayData($resourceRequest->load([
            'skills',
            'company',
            'author',
            'author.professionalProfile:id,user_id,avatar_path,headline',
        ]));
    }

    // ============================================
    // DESTROY
    // ============================================
    public function destroy(ResourceRequest $resourceRequest)
    {
        $this->authorize('delete', $resourceRequest);
        $resourceRequest->delete();

        return response()->json(['message' => 'Demande supprimée.']);
    }

    // ============================================
    // ACTIONS DE STATUT
    // ============================================
    public function publish(ResourceRequest $resourceRequest, NotificationService $notifications)
    {
        $this->authorize('changeStatus', $resourceRequest);

        if (!in_array($resourceRequest->status, ['draft', 'paused'])) {
            return response()->json([
                'message' => 'Seules les demandes en brouillon ou en pause peuvent être publiées.',
                'current_status' => $resourceRequest->status,
            ], 409);
        }

        $resourceRequest->update([
            'status' => 'published',
            'expires_at' => $resourceRequest->expires_at ?? now()->addDays(60),
            'closed_reason' => null,
            'closed_at' => null,
        ]);

        try {
            $this->notifyMatchingTalents($resourceRequest, $notifications);
        } catch (\Exception $e) {
            \Log::warning('notifyMatchingTalents failed: ' . $e->getMessage());
        }

        return $this->appendDisplayData($resourceRequest->load([
            'skills',
            'company',
            'author',
            'author.professionalProfile:id,user_id,avatar_path,headline',
        ]));
    }

    public function pause(ResourceRequest $resourceRequest)
    {
        $this->authorize('changeStatus', $resourceRequest);

        if (!in_array($resourceRequest->status, ['published', 'expired'])) {
            return response()->json([
                'message' => 'Seule une demande publiée peut être mise en pause.',
                'current_status' => $resourceRequest->status,
            ], 409);
        }

        $resourceRequest->update([
            'status' => 'paused',
            'expires_at' => $resourceRequest->expires_at ?? now()->addDays(30),
        ]);

        return $this->appendDisplayData($resourceRequest);
    }

    public function close(ResourceRequest $resourceRequest)
    {
        $this->authorize('changeStatus', $resourceRequest);

        if (!in_array($resourceRequest->status, ['published', 'paused', 'expired'])) {
            return response()->json([
                'message' => 'Cette demande ne peut pas être fermée.',
                'current_status' => $resourceRequest->status,
            ], 409);
        }

        $resourceRequest->update([
            'status' => 'closed',
            'closed_reason' => 'manual',
            'closed_at' => now(),
        ]);

        return $this->appendDisplayData($resourceRequest);
    }

    public function markFilled(ResourceRequest $resourceRequest)
    {
        $this->authorize('changeStatus', $resourceRequest);

        if (!in_array($resourceRequest->status, ['published', 'paused', 'expired'])) {
            return response()->json([
                'message' => 'Cette demande ne peut pas être marquée comme pourvue.',
                'current_status' => $resourceRequest->status,
            ], 409);
        }

        $resourceRequest->update([
            'status' => 'filled',
            'closed_reason' => 'filled',
            'closed_at' => now(),
        ]);

        return $this->appendDisplayData($resourceRequest);
    }

    public function duplicate(ResourceRequest $resourceRequest)
    {
        $this->authorize('view', $resourceRequest);

        $clone = $resourceRequest->replicate();
        $clone->title = $resourceRequest->title . ' (copie)';
        $clone->status = 'draft';
        $clone->expires_at = now()->addDays(60);
        $clone->closed_reason = null;
        $clone->closed_at = null;
        $clone->views_count = 0;
        $clone->proposals_count = 0;
        $clone->save();

        $pivot = $resourceRequest->skills
            ->pluck('pivot.min_level', 'id')
            ->mapWithKeys(fn ($lvl, $id) => [$id => ['min_level' => $lvl]])
            ->toArray();

        if (!empty($pivot)) {
            $clone->skills()->sync($pivot);
        }

        return response()->json($clone->load('skills'), 201);
    }

    // ============================================
    // CANDIDATS (matching)
    // ============================================
    public function candidates(ResourceRequest $resourceRequest, MatchingService $matching)
    {
        $this->authorize('viewCandidates', $resourceRequest);

        $ranked = $matching->rankCandidates($resourceRequest, 30);

        $ranked = $ranked->filter(function ($item) {
            $user = $item['profile']->user ?? null;
            if (!$user) return false;
            return in_array($user->role, ['employee', 'student']);
        });

        return response()->json(
            $ranked->values()->map(fn ($item) => [
                'profile_id'   => $item['profile']->id,
                'user_id'      => $item['profile']->user_id,
                'name'         => $item['profile']->user->name,
                'headline'     => $item['profile']->headline,
                'avatar_path'  => $item['profile']->avatar_path,
                'city'         => $item['profile']->city,
                'role'         => $item['profile']->user->role,
                'match'        => $item['match'],
            ])
        );
    }

    // ============================================
    // INVITER UN TALENT À PROPOSER SON PROFIL
    // ============================================
    public function invite(Request $request, ResourceRequest $resourceRequest, NotificationService $notifications)
    {
        $this->authorize('viewCandidates', $resourceRequest);

        $data = $request->validate([
            'professional_profile_id' => ['required', 'exists:professional_profiles,id'],
        ]);

        if ($resourceRequest->display_status !== 'published') {
            return response()->json(['message' => "Cette demande n'accepte plus de propositions."], 409);
        }

        $profile = \App\Models\ProfessionalProfile::with('user')->findOrFail($data['professional_profile_id']);
        $target = $profile->user;
        abort_unless($target, 404);

        if (\App\Models\Proposal::where('resource_request_id', $resourceRequest->id)
            ->where('professional_profile_id', $profile->id)->exists()) {
            return response()->json([
                'message' => 'Ce talent a déjà proposé sa candidature.',
                'code' => 'duplicate_proposal',
            ], 409);
        }

        $already = Notification::where('user_id', $target->id)
            ->where('type', 'resource_request_invited')
            ->where('subject_type', ResourceRequest::class)
            ->where('subject_id', $resourceRequest->id)
            ->exists();

        if ($already) {
            return response()->json([
                'message' => 'Ce talent a déjà été invité.',
                'code' => 'already_invited',
            ], 409);
        }

        $sender = $resourceRequest->company?->name ?? $request->user()->name;

        $notifications->notify(
            $target,
            'resource_request_invited',
            '🎯 Invitation à proposer votre profil',
            "{$sender} vous invite à postuler : {$resourceRequest->title}",
            $resourceRequest,
            [
                'url' => "/resource-requests/{$resourceRequest->id}",
                'resource_request_id' => $resourceRequest->id,
                'actor_id' => $request->user()->id,
            ]
        );

        return response()->json(['message' => 'Invitation envoyée.']);
    }

    // ============================================
    // INTERACTIONS SOCIALES
    // ============================================
    public function toggleLike(Request $request, ResourceRequest $resourceRequest)
    {
        $user = $request->user();

        $existing = ResourceRequestLike::where('resource_request_id', $resourceRequest->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            $existing->delete();
            $liked = false;
        } else {
            ResourceRequestLike::create([
                'resource_request_id' => $resourceRequest->id,
                'user_id' => $user->id,
            ]);
            $liked = true;

            $ownerId = $resourceRequest->created_by;
            if ($ownerId && $ownerId !== $user->id) {
                try {
                    Notification::create([
                        'user_id' => $ownerId,
                        'type' => 'request_liked',
                        'title' => '❤️ Nouveau J\'aime',
                        'body' => "{$user->name} a aimé votre demande « {$resourceRequest->title} »",
                        'subject_type' => ResourceRequest::class,
                        'subject_id' => $resourceRequest->id,
                        'data' => [
                            'url' => "/resource-requests/{$resourceRequest->id}",
                            'request_id' => $resourceRequest->id,
                            'actor_id' => $user->id,
                        ],
                    ]);
                } catch (\Exception $e) {
                    \Log::warning('Erreur notif like: ' . $e->getMessage());
                }
            }
        }

        $likesCount = ResourceRequestLike::where('resource_request_id', $resourceRequest->id)->count();

        return response()->json([
            'liked' => $liked,
            'likes_count' => $likesCount,
        ]);
    }

    public function comment(Request $request, ResourceRequest $resourceRequest)
    {
        $data = $request->validate([
            'content' => 'required|string|max:2000',
        ]);

        $user = $request->user();

        $comment = ResourceRequestComment::create([
            'resource_request_id' => $resourceRequest->id,
            'user_id' => $user->id,
            'content' => $data['content'],
        ]);

        $ownerId = $resourceRequest->created_by;
        if ($ownerId && $ownerId !== $user->id) {
            try {
                Notification::create([
                    'user_id' => $ownerId,
                    'type' => 'request_commented',
                    'title' => '💬 Nouveau commentaire',
                    'body' => "{$user->name} a commenté votre demande « {$resourceRequest->title} » : "
                              . Str::limit($data['content'], 60),
                    'subject_type' => ResourceRequest::class,
                    'subject_id' => $resourceRequest->id,
                    'data' => [
                        'url' => "/resource-requests/{$resourceRequest->id}",
                        'request_id' => $resourceRequest->id,
                        'comment_id' => $comment->id,
                        'actor_id' => $user->id,
                    ],
                ]);
            } catch (\Exception $e) {
                \Log::warning('Erreur notif comment: ' . $e->getMessage());
            }
        }

        return response()->json([
            'message' => 'Commentaire ajouté ✅',
            'comment' => $comment->load('user:id,name,avatar_path'),
        ], 201);
    }

    public function comments(Request $request, ResourceRequest $resourceRequest)
    {
        $comments = ResourceRequestComment::where('resource_request_id', $resourceRequest->id)
            ->with([
                'user:id,name,avatar_path',
                'user.professionalProfile:id,user_id,avatar_path',
            ])
            ->latest()
            ->limit(50)
            ->get();

        return response()->json(['data' => $comments]);
    }

    public function share(Request $request, ResourceRequest $resourceRequest)
    {
        $resourceRequest->increment('shares_count');

        return response()->json([
            'success' => true,
            'shares_count' => $resourceRequest->fresh()->shares_count,
        ]);
    }

    // ============================================
    // COUNT-NEW / MARK-SEEN
    // ============================================
    public function countNew(Request $request)
    {
        $user = $request->user();
        if (!$user) return response()->json(['count' => 0]);

        $since = $user->resource_requests_last_seen_at;

        $count = ResourceRequest::published()
            ->when($since, fn ($q) => $q->where('created_at', '>', $since))
            ->when(!$since, fn ($q) => $q->where('created_at', '>', now()->subDays(30)))
            ->where('created_by', '!=', $user->id)
            ->count();

        return response()->json(['count' => $count]);
    }

    public function markSeen(Request $request)
    {
        $request->user()?->update([
            'resource_requests_last_seen_at' => now(),
        ]);

        return response()->json(['success' => true]);
    }

    // ============================================
    // HELPERS
    // ============================================
    private function appendDisplayData(ResourceRequest $r): ResourceRequest
    {
        try {
            $r->append(['display_status', 'status_label', 'days_until_expiry', 'is_open', 'is_talent_request']);
        } catch (\Exception $e) {
            \Log::warning('appendDisplayData failed: ' . $e->getMessage());
            $r->display_status = $r->status;
            $r->status_label = $r->status;
            $r->days_until_expiry = null;
            $r->is_open = false;
            $r->is_talent_request = false;
        }
        return $r;
    }

    private function notifyMatchingTalents(ResourceRequest $request, NotificationService $notifications): void
    {
        try {
            $matcher = app(MatchingService::class);
            $matches = $matcher->rankCandidates($request, 10)
                ->filter(fn ($m) => $m['match']['total'] >= 60);

            foreach ($matches as $item) {
                $user = $item['profile']->user;
                if (!$user) continue;

                if ($user->id === $request->created_by) {
                    continue;
                }

                $notifications->notify(
                    $user,
                    'resource_request_published',
                    'a publié une nouvelle demande',
                    $request->title,
                    $request,
                    [
                        'url' => "/resource-requests/{$request->id}",
                        'resource_request_id' => $request->id,
                        'match_score' => $item['match']['total'],
                        'actor_id' => $request->created_by,
                    ]
                );
            }
        } catch (\Exception $e) {
            \Log::warning('notifyMatchingTalents failed: ' . $e->getMessage());
        }
    }

    private function syncSkills(ResourceRequest $resourceRequest, array $skills): void
    {
        if (empty($skills)) {
            $resourceRequest->skills()->detach();
            return;
        }

        $syncData = [];

        foreach ($skills as $item) {
            $minLevel = $item['min_level'] ?? 'intermediate';
            $skillId = $item['skill_id'] ?? null;
            $name = isset($item['name']) ? trim($item['name']) : null;

            if ($skillId) {
                $exists = \App\Models\Skill::where('id', $skillId)->exists();
                if ($exists) {
                    $syncData[$skillId] = ['min_level' => $minLevel];
                    continue;
                }
            }

            if ($name) {
                $skill = \App\Models\Skill::whereRaw('LOWER(name) = ?', [strtolower($name)])->first();
                if (!$skill) {
                    $skill = \App\Models\Skill::create([
                        'name' => $name,
                        'slug' => \Str::slug($name),
                        'position' => 100,
                        'skill_category_id' => null,
                    ]);
                }
                $syncData[$skill->id] = ['min_level' => $minLevel];
            }
        }

        $resourceRequest->skills()->sync($syncData);
    }
}