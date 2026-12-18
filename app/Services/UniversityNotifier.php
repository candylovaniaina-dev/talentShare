<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Log;

/** Point d'entrée unique des notifications du module Université. */
class UniversityNotifier
{
    public static function send(?int $userId, string $type, string $title, string $body = '', array $data = []): void
    {
        if (! $userId) {
            return;
        }

        try {
            $user = User::find($userId);
            if (! $user) {
                return;
            }

            $data['url'] = $data['url'] ?? self::urlFor($user, $data);

            app(NotificationService::class)->notify($user, $type, $title, $body ?: null, null, $data);
        } catch (\Throwable $e) {
            Log::error('[UniversityNotifier] ' . $e->getMessage(), [
                'user_id' => $userId, 'type' => $type, 'trace' => $e->getTraceAsString(),
            ]);
        }
    }

    /** Écran à ouvrir au clic, selon le rôle du destinataire. */
    private static function urlFor(User $user, array $d): ?string
    {
        if (! empty($d['convention_id'])) {
            return "/conventions/{$d['convention_id']}";
        }

        return match ($user->role) {
            'student', 'professional', 'talent' => '/my-selections',
            'company'    => isset($d['offer_id'])
                ? "/resource-offers/browse?tab=universities&uoffer={$d['offer_id']}"
                : '/resource-offers/browse?tab=universities',
            'university' => isset($d['interest_id'])
                ? "/university/resources/requests/{$d['interest_id']}"
                : '/university/resources',
            default => null,
        };
    }
}