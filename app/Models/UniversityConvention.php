<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UniversityConvention extends Model
{
    protected $guarded = [];

    protected $casts = [
        'start_date'      => 'date:Y-m-d',
        'end_date'        => 'date:Y-m-d',
        'started_at'      => 'datetime',
        'submitted_at'    => 'datetime',
        'fully_signed_at' => 'datetime',
        'terms'           => 'array',   // clauses de la convention tripartite
    ];

    public function university(): BelongsTo
    {
        return $this->belongsTo(University::class, 'university_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(UniversityStudent::class, 'student_id');
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function documents()
    {
        return $this->hasMany(UniversityConventionDocument::class, 'convention_id');
    }
}