<?php

namespace App\Http\Controllers\Api\Admin\Concerns;

use App\Models\User;

trait ResolvesUserPhoto
{
    protected function userPhotoPath(User $user): ?string
    {
        $path = match ($user->role) {
            'company'    => $user->ownedCompanies->first()?->logo_path,
            'university' => $user->universities->first()?->logo_path,
            default      => null,
        };

        return $path
            ?: $user->professionalProfile?->avatar_path
            ?: $user->avatar_path
            ?: null;
    }

    protected function withPhoto(User $user): array
    {
        return $user->toArray() + ['photo_path' => $this->userPhotoPath($user)];
    }
}