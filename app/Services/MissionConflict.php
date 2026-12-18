<?php

namespace App\Services;

use App\Models\Mission;
use App\Models\ProfessionalProfile;
use Carbon\Carbon;

class MissionConflict
{
    /**
     * RÈGLE UNIQUE (Mission::scopeBlockingLoan) : seul un PRÊT en cours
     * (supplying_company_id renseigné) qui chevauche la période bloque.
     * Une embauche directe (CDI) ne bloque jamais. Fin nulle = sans limite.
     */
    public static function exists(?int $userId, $start, $end): bool
    {
        $profileId = $userId ? ProfessionalProfile::where('user_id', $userId)->value('id') : null;
        if (! $profileId) {
            return false;
        }

        return Mission::blockingLoan(
            $profileId,
            $start ? Carbon::parse($start) : today(),
            $end ? Carbon::parse($end) : null
        )->exists();
    }
}