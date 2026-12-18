<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\University\Concerns\PublicUrl;
use App\Models\UniversityConvention;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/** Emplacement : app/Http/Controllers/University/ConventionController.php */
class ConventionController extends BaseUniversityController
{
    use PublicUrl;

    private function rules(int $uid): array
    {
        return [
            'student_id'     => ['required', Rule::exists('university_students', 'id')->where('university_id', $uid)],
            'company_id'     => ['nullable', 'exists:companies,id'],
            'job_offer_id'   => ['nullable', 'integer'],
            'mission_id'     => ['nullable', 'integer'],
            'title'          => ['required', 'string', 'max:200'],
            'type'           => ['required', Rule::in(['internship', 'alternance', 'tripartite', 'other'])],
            'status'         => ['nullable', Rule::in(['draft', 'to_sign', 'signed', 'archived'])],
            'start_date'     => ['nullable', 'date'],
            'end_date'       => ['nullable', 'date', 'after_or_equal:start_date'],
            'academic_tutor' => ['nullable', 'string', 'max:160'],
            'company_tutor'  => ['nullable', 'string', 'max:160'],
            'notes'          => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function index(Request $r)
    {
        $uid = $this->uni($r)->id;

        $rows = UniversityConvention::with([
                'student:id,full_name,program_id,user_id,level',
                'student.program:id,name',
                'student.user:id,avatar_path',
                'student.user.professionalProfile:id,user_id,avatar_path',
                'company',
            ])
            // ✅ Compteur de signatures par convention
            ->addSelect([
                'university_conventions.*',
                'signed_count' => DB::table('university_convention_signatures')
                    ->selectRaw('count(*)')
                    ->whereColumn('convention_id', 'university_conventions.id'),
            ])
            ->where('university_id', $uid)
            ->when($r->filled('status'), fn ($q) => $q->where('status', $r->query('status')))
            ->orderByDesc('updated_at')
            ->get();

        return ['conventions' => $rows->map(fn ($c) => [
            'id' => $c->id, 'title' => $c->title, 'type' => $c->type, 'status' => $c->status,
            'start_date' => optional($c->start_date)->format('Y-m-d'), 'end_date' => optional($c->end_date)->format('Y-m-d'),
            'started_at' => $c->started_at,
            'academic_tutor' => $c->academic_tutor, 'company_tutor' => $c->company_tutor, 'notes' => $c->notes,
            'document_path' => $c->document_path,
            // ✅ Exposer le compteur
            'signed_count' => (int) ($c->signed_count ?? 0),
            'student' => $c->student ? [
                'id' => $c->student->id, 'full_name' => $c->student->full_name, 'level' => $c->student->level,
                'program' => $c->student->program?->name, 'avatar_url' => $this->studentAvatar($c->student),
            ] : null,
            'student_id' => $c->student_id,
            'company_id' => $c->company_id, 'company' => $this->companyCard($c->company), 'updated_at' => $c->updated_at,
        ])];
    }

    public function store(Request $r)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);
        $data = $r->validate($this->rules($uni->id));

        // ✅ Forcer le brouillon à la création (le statut n'est jamais fixé par le client)
        $c = UniversityConvention::create(
            ['status' => 'draft']
            + collect($data)->except('status')->all()
            + ['university_id' => $uni->id, 'created_by' => $r->user()->id]
        );

        return response()->json(['convention_id' => $c->id], 201);
    }

    public function update(Request $r, int $id)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);
        $c = UniversityConvention::where('university_id', $uni->id)->findOrFail($id);

        // ✅ Modifiable uniquement en brouillon, et jamais de changement de statut ici
        abort_unless($c->status === 'draft', 422, 'Convention verrouillée : elle a été soumise à signature.');

        $c->update(
            collect($r->validate($this->rules($uni->id)))->except('status')->all()
        );

        return ['ok' => true];
    }

    public function setStatus(Request $r, int $id)
    {
        $this->requireWrite($r);
        $c = UniversityConvention::where('university_id', $this->uni($r)->id)->findOrFail($id);

        // ✅ Seul l'archivage manuel est autorisé (sur convention signée)
        $r->validate(['status' => ['required', Rule::in(['archived'])]]);
        abort_unless($c->status === 'signed', 422, 'Seule une convention signée peut être archivée.');

        $c->update(['status' => 'archived']);
        return ['ok' => true];
    }

    public function upload(Request $r, int $id)
    {
        $this->requireWrite($r);
        $r->validate(['document' => ['required', 'file', 'mimes:pdf,doc,docx', 'max:10240']]);
        $c = UniversityConvention::where('university_id', $this->uni($r)->id)->findOrFail($id);
        if ($c->document_path) {
            Storage::disk('public')->delete($c->document_path);
        }
        $c->update(['document_path' => $r->file('document')->store('universities/conventions', 'public')]);
        return ['document_path' => $c->document_path];
    }

    public function destroy(Request $r, int $id)
    {
        $this->requireWrite($r);
        $c = UniversityConvention::where('university_id', $this->uni($r)->id)->findOrFail($id);

        // ✅ Suppression autorisée uniquement sur un brouillon
        abort_unless($c->status === 'draft', 422, 'Seul un brouillon peut être supprimé.');

        if ($c->document_path) {
            Storage::disk('public')->delete($c->document_path);
        }
        $c->delete();
        return response()->noContent();
    }
}