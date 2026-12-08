<?php

namespace App\Http\Controllers\Api\Admin\Concerns;

use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Database\Eloquent\Model;

trait NotifiesUsers
{
    /** Envoie une notification sans jamais casser l'action admin si elle échoue. */
    protected function notifyUser(?User $user, string $type, string $title, ?string $body = null, ?Model $subject = null, ?array $data = null): void
    {
        if (!$user) {
            return;
        }

        try {
            app(NotificationService::class)->notify($user, $type, $title, $body, $subject, $data);
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
