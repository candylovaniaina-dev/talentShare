<?php

namespace App\Http\Controllers\University;

use App\Models\UniversityOpportunity;
use App\Services\CollaborationNotifier;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Emplacement : app/Http/Controllers/University/BroadcastController.php */
class BroadcastController extends BaseUniversityController
{
    public function index(Request $r)
    {
        $rows = UniversityOpportunity::where('university_id', $this->uni($r)->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['broadcasts' => $rows]);
    }

    public function store(Request $r)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);

        $data = $r->validate([
            'title'       => ['required', 'string', 'max:255'],
            'type'        => ['nullable', Rule::in(['stage', 'alternance', 'premier_emploi', 'autre'])],
            'program_id'  => ['nullable', Rule::exists('university_programs', 'id')->where('university_id', $uni->id)],
            'company_id'  => ['nullable', 'exists:companies,id'],
            'description' => ['nullable', 'string', 'max:3000'],
            'deadline'    => ['nullable', 'date', 'after_or_equal:today'],
        ]);

        $o = UniversityOpportunity::create([
            'university_id' => $uni->id,
            'title'         => $data['title'],
            'type'          => $data['type'] ?? 'stage',
            'program_id'    => $data['program_id'] ?? null,
            'company_id'    => $data['company_id'] ?? null,
            'description'   => $data['description'] ?? null,
            'deadline'      => $data['deadline'] ?? null,
            'status'        => 'published',
            'created_by'    => $r->user()->id,
        ]);

        $notified = CollaborationNotifier::opportunityBroadcast($o, $uni);

        return response()->json([
            'message'        => 'Offre diffusée avec succès',
            'opportunity'    => $o,
            'opportunity_id' => $o->id,
            'notified'       => $notified,
        ], 201);
    }
}