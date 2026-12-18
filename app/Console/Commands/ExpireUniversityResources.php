<?php

namespace App\Console\Commands;

use App\Models\UniversityResourceOffer;
use App\Services\UniversityNotifier;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUniversityResources extends Command
{
    protected $signature = 'university-resources:expire';
    protected $description = 'Expire les ressources universitaires dont la date limite est dépassée';

    public function handle(): int
    {
        $today = now('Indian/Antananarivo')->toDateString();

        UniversityResourceOffer::with('university')->whereIn('status', ['published', 'suspended'])
            ->whereDate('deadline', '<', $today)->each(function ($o) {
                DB::transaction(function () use ($o) {
                    DB::table('university_resource_events')->insert([
                        'offer_id' => $o->id, 'action' => 'expire', 'from_status' => $o->status, 'to_status' => 'expired',
                    ]);
                    $o->update(['status' => 'expired']);
                });
                UniversityNotifier::send($o->university?->owner_user_id, 'university_resource_expired', 'Ressource expirée',
                    "« {$o->title} » a expiré. Vous pouvez la renouveler.", ['offer_id' => $o->id]);
            });

        return self::SUCCESS;
    }
}
