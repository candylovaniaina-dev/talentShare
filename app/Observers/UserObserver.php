<?php

namespace App\Observers;

use App\Models\User;
use App\Models\ProfessionalProfile;

class UserObserver
{
    public function created(User $user): void
    {
        // Un compte admin n'a pas de profil professionnel (il apparaîtrait dans la recherche de talents)
        if ($user->role === 'admin') {
            return;
        }

        ProfessionalProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'profile_type' => 'employee',
                'headline'     => $user->name ?? 'Professionnel',
                'visibility'   => 'network',
            ]
        );
    }
}
