<?php

namespace App\Http\Controllers\University\Concerns;

use App\Models\UniversityResourceOffer;

/**
 * Emplacement : app/Http/Controllers/University/Concerns/PublicUrl.php
 * (créez le dossier Concerns s'il n'existe pas)
 */
trait PublicUrl
{
    /** Chemin stocké -> URL absolue affichable par le navigateur. */
    protected function publicUrl(?string $path): ?string
    {
        if (! $path) return null;
        if (preg_match('#^https?://#i', $path)) return $path;
        return asset('storage/' . ltrim(preg_replace('#^/?storage/#', '', $path), '/'));
    }

    /** Photo d'un étudiant : profil professionnel en priorité, sinon avatar du compte. */
    protected function studentAvatar($student): ?string
    {
        $user = $student->user ?? null;
        return $this->publicUrl($user?->professionalProfile?->avatar_path ?: $user?->avatar_path);
    }

    /**
     * Étudiants déjà proposés dans une ressource encore active (publiée) ou déjà pourvue.
     * Ils ne doivent plus apparaître dans « Publier une ressource ».
     * Pour libérer aussi les ressources « pourvues », remplacez ['published','filled'] par ['published'].
     */
    protected function engagedStudentIds(int $universityId): array
    {
        return UniversityResourceOffer::where('university_id', $universityId)
            ->whereIn('status', ['published', 'filled', 'suspended'])
            ->with('students:id')
            ->get()
            ->flatMap(fn ($o) => $o->students->pluck('id'))
            ->unique()->values()->map(fn ($i) => (int) $i)->all();
    }
}