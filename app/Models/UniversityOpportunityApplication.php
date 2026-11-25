<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UniversityOpportunityApplication extends Model
{
    protected $guarded = [];

    protected $casts = ['decided_at' => 'datetime'];

    public function opportunity(): BelongsTo { return $this->belongsTo(UniversityOpportunity::class, 'university_opportunity_id'); }
    public function user(): BelongsTo        { return $this->belongsTo(User::class); }
    public function application(): BelongsTo { return $this->belongsTo(Application::class); }
}