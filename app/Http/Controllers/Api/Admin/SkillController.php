<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Skill;
use App\Models\SkillCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** Référentiel de compétences géré par l'admin */
class SkillController extends Controller
{
    public function index()
    {
        $categories = SkillCategory::query()
            ->with(['skills' => fn ($q) => $q->withCount('profiles')])
            ->orderBy('position')->orderBy('name')
            ->get();

        return response()->json([
            'categories'     => $categories,
            'uncategorized'  => Skill::whereNull('skill_category_id')->withCount('profiles')->orderBy('name')->get(),
            'totals'         => ['categories' => $categories->count(), 'skills' => Skill::count()],
        ]);
    }

    /* ---------- Catégories ---------- */

    public function storeCategory(Request $request)
    {
        $data = $request->validate([
            'name'        => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'parent_id'   => ['nullable', 'exists:skill_categories,id'],
        ]);

        $cat = SkillCategory::create($data + ['slug' => $this->uniqueSlug(SkillCategory::class, $data['name'])]);

        AdminAuditLog::record($request, 'skill_category.create', $cat, "Catégorie « {$cat->name} » créée");

        return response()->json($cat, 201);
    }

    public function updateCategory(Request $request, $id)
    {
        $cat  = SkillCategory::findOrFail($id);
        $data = $request->validate([
            'name'        => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $cat->update($data);

        AdminAuditLog::record($request, 'skill_category.update', $cat, "Catégorie « {$cat->name} » modifiée");

        return response()->json($cat);
    }

    public function destroyCategory(Request $request, $id)
    {
        $cat = SkillCategory::withCount(['skills', 'children'])->findOrFail($id);

        if ($cat->skills_count > 0 || $cat->children_count > 0) {
            return response()->json(['message' => 'Catégorie non vide : déplacez ou supprimez ses compétences d\'abord.'], 409);
        }

        $cat->delete();
        AdminAuditLog::record($request, 'skill_category.delete', $cat, "Catégorie « {$cat->name} » supprimée");

        return response()->json(['message' => 'Catégorie supprimée.']);
    }

    /* ---------- Compétences ---------- */

    public function storeSkill(Request $request)
    {
        $data = $request->validate([
            'name'              => ['required', 'string', 'max:120', 'unique:skills,name'],
            'skill_category_id' => ['nullable', 'exists:skill_categories,id'],
            'description'       => ['nullable', 'string', 'max:500'],
        ]);

        $skill = Skill::create($data + ['slug' => $this->uniqueSlug(Skill::class, $data['name'])]);

        AdminAuditLog::record($request, 'skill.create', $skill, "Compétence « {$skill->name} » créée");

        return response()->json($skill, 201);
    }

    public function updateSkill(Request $request, $id)
    {
        $skill = Skill::findOrFail($id);
        $data  = $request->validate([
            'name'              => ['required', 'string', 'max:120', 'unique:skills,name,' . $skill->id],
            'skill_category_id' => ['nullable', 'exists:skill_categories,id'],
            'description'       => ['nullable', 'string', 'max:500'],
        ]);

        $skill->update($data);

        AdminAuditLog::record($request, 'skill.update', $skill, "Compétence « {$skill->name} » modifiée");

        return response()->json($skill);
    }

    public function destroySkill(Request $request, $id)
    {
        $skill = Skill::withCount('profiles')->findOrFail($id);

        if ($skill->profiles_count > 0 && !$request->boolean('force')) {
            return response()->json([
                'message' => "Cette compétence est utilisée par {$skill->profiles_count} profil(s). Confirmez pour la supprimer quand même.",
                'profiles_count' => $skill->profiles_count,
            ], 409);
        }

        $skill->profiles()->detach();
        $skill->delete();

        AdminAuditLog::record($request, 'skill.delete', $skill, "Compétence « {$skill->name} » supprimée", ['profiles_count' => $skill->profiles_count]);

        return response()->json(['message' => 'Compétence supprimée.']);
    }

    private function uniqueSlug(string $model, string $name): string
    {
        $base = Str::slug($name) ?: 'item';
        $slug = $base;
        $i = 2;
        while ($model::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }
        return $slug;
    }
}
