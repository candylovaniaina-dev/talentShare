<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UniversityOpportunity extends Model
{
    protected $guarded = [];

    protected $casts = ['deadline' => 'date:Y-m-d', 'skills' => 'array'];

    public function university(): BelongsTo { return $this->belongsTo(University::class); }
    public function company(): BelongsTo    { return $this->belongsTo(Company::class); }
    public function program(): BelongsTo    { return $this->belongsTo(UniversityProgram::class, 'program_id'); }

    /** Candidatures reçues via l'université */
    public function applications(): HasMany { return $this->hasMany(UniversityOpportunityApplication::class, 'university_opportunity_id'); }

    public function acceptedCount(): int
    {
        return $this->applications()->where('status', 'accepted')->count();
    }

    /**
     * Nombre de places : champ « positions » s'il est rempli,
     * sinon détecté dans le titre / la description ("6 étudiants", "cinq stagiaires"…).
     * Retourne null = pas de limite.
     */
    public function effectivePositions(): ?int
    {
        if ($this->positions) {
            return (int) $this->positions;
        }

        $text  = mb_strtolower(trim(($this->title ?? '') . ' ' . ($this->description ?? '')));
        $noun  = '(?:étudiant|etudiant|stagiaire|candidat|personne|profil|place|poste|élève|eleve)';
        $words = ['un' => 1, 'une' => 1, 'deux' => 2, 'trois' => 3, 'quatre' => 4, 'cinq' => 5,
                  'six' => 6, 'sept' => 7, 'huit' => 8, 'neuf' => 9, 'dix' => 10];

        if (preg_match('/(\d{1,3})\s*' . $noun . '/u', $text, $m)) {
            return max(1, (int) $m[1]);
        }
        if (preg_match('/\b(' . implode('|', array_keys($words)) . ')\s+' . $noun . '/u', $text, $m)) {
            return $words[$m[1]];
        }
        return null;
    }
}