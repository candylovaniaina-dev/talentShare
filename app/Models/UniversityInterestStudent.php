<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UniversityInterestStudent extends Model
{
    protected $guarded = [];

    protected $casts = ['student_available' => 'boolean', 'student_answered_at' => 'datetime'];
}
