<?php

namespace App\Http\Controllers\University;

use App\Http\Controllers\University\Concerns\PublicUrl; // ✅ AJOUT
use App\Models\Portfolio;
use App\Models\ProfessionalProfile;
use App\Models\University;
use App\Models\UniversityProgram;
use App\Models\UniversityStudent;
use App\Models\User;
use App\Services\UniversityNotifier;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class StudentController extends BaseUniversityController
{
    use PublicUrl; // ✅ AJOUT

    private const STOP = ['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'et', 'of', 'the', 'and', 'a', 'au', 'aux'];

    /* =========================================================
       GESTION CLASSIQUE DES ÉTUDIANTS (CRUD)
    ========================================================= */

    public function index(Request $request)
    {
        $uni = $this->uni($request);

        $query = UniversityStudent::where('university_id', $uni->id)
            ->with([
                'program',
                'user:id,name,email,avatar_path',
                'user.professionalProfile:id,user_id,avatar_path',
            ]);

        // Filtres
        if ($request->filled('search')) {
            $q = $request->input('search');
            $query->where(function ($w) use ($q) {
                $w->where('full_name', 'ilike', "%$q%")
                  ->orWhere('email', 'ilike', "%$q%")
                  ->orWhere('student_number', 'ilike', "%$q%");
            });
        }
        if ($request->filled('verification_status')) {
            $query->where('verification_status', $request->input('verification_status'));
        }
        if ($request->filled('placement_status')) {
            $query->where('placement_status', $request->input('placement_status'));
        }
        if ($request->filled('program_id')) {
            $query->where('program_id', $request->input('program_id'));
        }
        if ($request->filled('level')) {
            $query->where('level', $request->input('level'));
        }

        // ✅ AJOUT : Exclusion des étudiants déjà publiés (sur le marché des talents)
        $engaged = $this->engagedStudentIds($uni->id);
        if ($request->boolean('exclude_published')) {
            $query->whereNotIn('id', $engaged);
        }

        $perPage = min((int) $request->input('per_page', 12), 200);
        $paginator = $query->latest()->paginate($perPage);

        // ✅ AJOUT : Enrichissement des étudiants (has_active_offer + avatar_url)
        $paginator->getCollection()->transform(function ($s) use ($engaged) {
            $s->has_active_offer = in_array((int) $s->id, $engaged, true);
            $s->avatar_url = $this->studentAvatar($s);
            return $s;
        });

        // Portfolios : ne doivent jamais empêcher la liste de s'afficher.
        // Un portfolio est rattaché au PROFIL professionnel (professional_profile_id), pas à l'utilisateur.
        try {
            $userIds = $paginator->pluck('user_id')->filter()->unique()->values();

            // user_id => id du profil professionnel
            $profiles = ProfessionalProfile::whereIn('user_id', $userIds)->pluck('id', 'user_id');

            // id du profil => slug (uniquement les portfolios publics)
            $slugs = Portfolio::whereIn('professional_profile_id', $profiles->values())
                ->where('visibility', 'public')
                ->pluck('public_slug', 'professional_profile_id');

            $paginator->getCollection()->transform(function ($student) use ($profiles, $slugs) {
                $profileId = $profiles->get($student->user_id);
                $student->portfolio_slug = $profileId ? $slugs->get($profileId) : null;
                return $student;
            });
        } catch (\Throwable $e) {
            \Log::warning('Portfolios étudiants : ' . $e->getMessage());
        }

        return $paginator;
    }

    public function show(Request $request, int $id)
    {
        $uni = $this->uni($request);
        $student = UniversityStudent::where('university_id', $uni->id)
            ->with(['program', 'conventions'])
            ->findOrFail($id);

        // Snapshot du profil public si l'étudiant a un compte
        $snapshot = null;
        if ($student->user_id) {
            $profile = ProfessionalProfile::with(['user:id,name,email,avatar_path', 'educations', 'skills'])
                ->where('user_id', $student->user_id)
                ->first();

            $portfolio = null;
            $availability = null;

            if ($profile) {
                try {
                    $portfolio = Portfolio::where('professional_profile_id', $profile->id)
                        ->where('visibility', 'public')
                        ->first();
                } catch (\Throwable $e) {
                    \Log::warning('Snapshot portfolio : ' . $e->getMessage());
                }

                try {
                    $availability = $profile->availabilityWindows()->orderByDesc('start_at')->first();
                } catch (\Throwable $e) {
                    \Log::warning('Snapshot disponibilité : ' . $e->getMessage());
                }
            }

            $snapshot = [
                'profile'        => $profile,
                'portfolio_slug' => $portfolio?->public_slug,
                'availability'   => $availability,
                'skills'         => $profile?->skills->pluck('name')->toArray() ?? [],
            ];
        }

        return [
            'student'  => $student,
            'snapshot' => $snapshot,
        ];
    }

    public function store(Request $request)
    {
        $this->requireWrite($request);
        $uni = $this->uni($request);

        $data = $request->validate([
            'full_name'       => ['required', 'string', 'max:160'],
            'email'           => ['nullable', 'email', 'max:255'],
            'student_number'  => ['nullable', 'string', 'max:60'],
            'program_id'      => ['nullable', 'exists:university_programs,id'],
            'level'           => ['nullable', 'string', 'max:30'],
            'academic_year'   => ['nullable', 'string', 'max:20'],
            'graduation_year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
        ]);

        $data['university_id'] = $uni->id;
        $data['origin'] = 'university';
        $data['verification_status'] = 'verified'; // Ajouté manuellement par l'université = vérifié direct
        $data['verified_at'] = now();
        $data['verified_by'] = $request->user()->id;

        $student = UniversityStudent::create($data);

        return response()->json(['student' => $student->load('program')], 201);
    }

    public function import(Request $request)
    {
        $this->requireWrite($request);
        $uni = $this->uni($request);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:2048']]);

        $file = $request->file('file');
        $handle = fopen($file->getRealPath(), 'r');

        $created = 0; $skipped = 0; $errors = [];
        $programs = UniversityProgram::where('university_id', $uni->id)->get();

        // Détecter le séparateur (virgule ou point-virgule)
        $firstLine = fgets($handle);
        $separator = str_contains($firstLine, ';') ? ';' : ',';
        rewind($handle);

        $header = fgetcsv($handle, 0, $separator);

        while (($row = fgetcsv($handle, 0, $separator)) !== false) {
            if (count($row) < 1) continue;
            $line = array_combine($header, array_pad($row, count($header), null));

            $email = trim($line['email'] ?? '');
            $fullName = trim($line['full_name'] ?? '');
            if (!$fullName) { $errors[] = "Ligne ignorée : Nom manquant."; continue; }

            // Vérifier si l'étudiant existe déjà
            $exists = UniversityStudent::where('university_id', $uni->id)
                ->where(fn($q) => $q->where('email', $email)->orWhere('full_name', $fullName))
                ->exists();
            if ($exists) { $skipped++; continue; }

            // Chercher la filière
            $progName = trim($line['program'] ?? '');
            $prog = $programs->first(fn($p) => strtolower($p->name) === strtolower($progName));
            if (!$prog && $progName) {
                $prog = UniversityProgram::create(['university_id' => $uni->id, 'name' => $progName]);
                $programs->push($prog);
            }

            UniversityStudent::create([
                'university_id'       => $uni->id,
                'full_name'           => $fullName,
                'email'               => $email ?: null,
                'student_number'      => trim($line['student_number'] ?? '') ?: null,
                'program_id'          => $prog?->id,
                'level'               => trim($line['level'] ?? '') ?: null,
                'academic_year'       => trim($line['academic_year'] ?? '') ?: null,
                'origin'              => 'import',
                'verification_status' => 'pending',
            ]);
            $created++;
        }
        fclose($handle);
        return ['created' => $created, 'skipped' => $skipped, 'errors' => $errors];
    }

    public function update(Request $request, int $id)
    {
        $this->requireWrite($request);
        $uni = $this->uni($request);
        $student = UniversityStudent::where('university_id', $uni->id)->findOrFail($id);

        $student->update($request->validate([
            'full_name'       => ['sometimes', 'string', 'max:160'],
            'email'           => ['nullable', 'email', 'max:255'],
            'student_number'  => ['nullable', 'string', 'max:60'],
            'program_id'      => ['nullable', 'exists:university_programs,id'],
            'level'           => ['nullable', 'string', 'max:30'],
            'academic_year'   => ['nullable', 'string', 'max:20'],
            'graduation_year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
        ]));

        return ['student' => $student->fresh('program')];
    }

    public function verify(Request $request, int $id)
    {
        $this->requireWrite($request);
        $student = UniversityStudent::where('university_id', $this->uni($request)->id)->findOrFail($id);

        $student->update([
            'verification_status' => 'verified',
            'verified_at'         => now(),
            'verified_by'         => $request->user()->id,
        ]);

        if ($student->user_id) {
            UniversityNotifier::send($student->user_id, 'university_student_verified',
                'Statut étudiant vérifié', "Votre statut d'étudiant a été certifié par votre établissement.", []);
        }

        return ['student' => $student->fresh()];
    }

    public function reject(Request $request, int $id)
    {
        $this->requireWrite($request);
        $student = UniversityStudent::where('university_id', $this->uni($request)->id)->findOrFail($id);
        $request->validate(['note' => ['nullable', 'string', 'max:500']]);

        $student->update([
            'verification_status' => 'rejected',
            'verification_note'   => $request->input('note'),
        ]);

        return ['student' => $student->fresh()];
    }

    public function destroy(Request $request, int $id)
    {
        $this->requireWrite($request);
        UniversityStudent::where('university_id', $this->uni($request)->id)->findOrFail($id)->delete();
        return response()->noContent();
    }

    public function placement(Request $request, int $id)
    {
        $this->requireWrite($request);
        $student = UniversityStudent::where('university_id', $this->uni($request)->id)->findOrFail($id);

        $data = $request->validate([
            'placement_status'       => ['required', 'in:searching,internship,employed,continuing,unavailable'],
            'placement_company_name' => ['nullable', 'string', 'max:160'],
            'placement_title'        => ['nullable', 'string', 'max:160'],
            'placement_start'        => ['nullable', 'date'],
        ]);

        $student->update($data);
        return ['student' => $student->fresh()];
    }

    /* =========================================================
       DÉTECTION AUTOMATIQUE (StudentDetect)
    ========================================================= */

    private function acronym(string $name): string
    {
        $out = '';
        foreach (preg_split("/[\s'’\-]+/u", $name, -1, PREG_SPLIT_NO_EMPTY) as $w) {
            if (! in_array(mb_strtolower($w), self::STOP, true)) {
                $out .= mb_strtoupper(mb_substr($w, 0, 1));
            }
        }
        return $out;
    }

    private function instMatches(?string $text, University $uni): bool
    {
        if (! $text) return false;
        $ac = $this->acronym($uni->name);
        if (stripos($text, $uni->name) !== false) return true;
        return strlen($ac) >= 2 && strlen($ac) <= 8 && preg_match('/\b' . preg_quote($ac, '/') . '\b/iu', $text) === 1;
    }

    private function matchScope($q, University $uni, string $col): void
    {
        $ac = $this->acronym($uni->name);
        $q->where(function ($w) use ($uni, $col, $ac) {
            $w->where($col, 'ilike', '%' . $uni->name . '%');
            if (strlen($ac) >= 2 && strlen($ac) <= 8) {
                $w->orWhereRaw("$col ~* ?", ['\y' . $ac . '\y']);
            }
        });
    }

    private function scopeProfiles($query, University $uni): void
    {
        $query->where(function ($q) use ($uni) {
            $q->whereHas('educations', fn ($e) => $this->matchScope($e, $uni, 'institution'));
            if (Schema::hasColumn('professional_profiles', 'university')) {
                $q->orWhere(fn ($w) => $this->matchScope($w, $uni, 'professional_profiles.university'));
            }
        });
    }

    private function normalizeLevel(?string $v, bool $loose = false): ?string
    {
        $v = trim((string) $v);
        if ($v === '') return null;
        $s = Str::lower(Str::ascii($v));

        if (preg_match('/\bl\s*-?([123])\b/', $s, $m) || preg_match('/licen[cs]e\s*-?\s*([123])\b/', $s, $m)) return 'L' . $m[1];
        if (preg_match('/\bm\s*-?([12])\b/', $s, $m) || preg_match('/master\s*-?\s*([12])\b/', $s, $m)) return 'M' . $m[1];
        if (preg_match('/bac\s*\+\s*([1-5])/', $s, $m)) return ['1' => 'L1', '2' => 'L2', '3' => 'L3', '4' => 'M1', '5' => 'M2'][$m[1]];
        if (str_contains($s, 'licen')) return 'Licence';
        if (str_contains($s, 'master')) return 'Master';
        if (preg_match('/\bbts\b/', $s)) return 'BTS';
        if (preg_match('/\bdut\b/', $s)) return 'DUT';
        if (str_contains($s, 'ingenieur')) return 'Ingénieur';
        if (str_contains($s, 'doctorat') || str_contains($s, 'phd')) return 'Doctorat';

        return $loose ? null : Str::limit($v, 30, '');
    }

    private function levelKind(?string $level): ?string
    {
        return match (true) {
            $level === null => null,
            str_starts_with($level, 'L') => 'licence',
            str_starts_with($level, 'M') => 'master',
            $level === 'BTS' => 'bts',
            $level === 'DUT' => 'dut',
            $level === 'Ingénieur' => 'ingenieur',
            $level === 'Doctorat' => 'doctorat',
            default => null,
        };
    }

    private function matchProgram(?string $field, $programs): ?UniversityProgram
    {
        if (! $field) return null;
        $f = Str::lower(Str::ascii($field));
        foreach ($programs as $p) {
            $n = Str::lower(Str::ascii($p->name));
            if ($n === $f || (strlen($n) >= 4 && (str_contains($n, $f) || str_contains($f, $n)))) return $p;
        }
        return null;
    }

    private function academicYear($edu): ?string
    {
        if ($edu && ! $edu->is_current && $edu->end_date && Carbon::parse($edu->end_date)->lt(now())) return null;
        $y = (int) now()->format('Y');
        return (int) now()->format('n') >= 9 ? "$y-" . ($y + 1) : ($y - 1) . "-$y";
    }

    private function maskEmail(?string $e): ?string
    {
        if (! $e) return null;
        [$l, $d] = array_pad(explode('@', $e, 2), 2, '');
        return mb_substr($l, 0, 1) . str_repeat('•', max(2, min(6, mb_strlen($l) - 1))) . '@' . $d;
    }

    private function suggest(ProfessionalProfile $p, University $uni, $programs, bool $fullEmail): array
    {
        $edus = $p->educations ?? collect();
        $edu = $edus->first(fn ($e) => $this->instMatches($e->institution, $uni)) ?? $edus->sortByDesc('start_date')->first();

        $level = $this->normalizeLevel($edu->study_level ?? null)
            ?: $this->normalizeLevel($p->study_level ?? null)
            ?: $this->normalizeLevel($edu->degree ?? null, true);
        $field = $edu->field_of_study ?? ($p->field_of_study ?? null);
        $prog = $this->matchProgram($field, $programs);

        $grad = null;
        if ($edu && $edu->end_date) {
            $yr = (int) Carbon::parse($edu->end_date)->format('Y');
            $grad = $yr >= (int) now()->format('Y') ? $yr : null;
        }

        return [
            'user_id'         => $p->user_id,
            'name'            => $p->user?->name,
            'email'           => $fullEmail ? $p->user?->email : $this->maskEmail($p->user?->email),
            'avatar_path'     => $p->avatar_path ?: $p->user?->avatar_path,
            'headline'        => $p->headline,
            'institution'     => $edu->institution ?? ($p->university ?? null),
            'level'           => $level,
            'field'           => $field ?: null,
            'program_id'      => $prog?->id,
            'program_name'    => $prog?->name ?? ($field ?: null),
            'program_is_new'  => ! $prog && (bool) $field,
            'academic_year'   => $this->academicYear($edu),
            'graduation_year' => $grad,
        ];
    }

    public function detect(Request $r)
    {
        $uni = $this->uni($r);
        $email = Str::lower(trim((string) $r->query('email')));
        $none = ['account' => false, 'matches' => false, 'student' => null];
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) return $none;

        $user = User::where('email', $email)->where('role', 'student')->first();
        if (! $user) return $none;

        $profile = ProfessionalProfile::with(['user:id,name,email,avatar_path', 'educations'])->where('user_id', $user->id)->first();
        $matches = $profile && ($this->instMatches($profile->university ?? null, $uni)
            || $profile->educations->contains(fn ($e) => $this->instMatches($e->institution, $uni)));

        if (! $matches) return ['account' => true, 'matches' => false, 'student' => null];

        $programs = UniversityProgram::where('university_id', $uni->id)->get();
        return ['account' => true, 'matches' => true, 'student' => $this->suggest($profile, $uni, $programs, true)];
    }

    public function discover(Request $r)
    {
        $uni = $this->uni($r);
        $q = trim((string) $r->query('q', ''));

        $query = ProfessionalProfile::with(['user:id,name,email,avatar_path', 'educations'])
            ->whereHas('user', fn ($u) => $u->where('role', 'student'))
            ->where('visibility', '!=', 'private');
        $this->scopeProfiles($query, $uni);

        if ($q !== '') {
            $query->where(function ($w) use ($q) {
                $w->whereHas('user', fn ($u) => $u->where('name', 'ilike', "%$q%")->orWhere('email', 'ilike', "%$q%"))
                  ->orWhere('headline', 'ilike', "%$q%");
                if (Schema::hasColumn('professional_profiles', 'field_of_study')) {
                    $w->orWhere('field_of_study', 'ilike', "%$q%");
                }
            });
        }

        $programs = UniversityProgram::where('university_id', $uni->id)->get();
        $linked = UniversityStudent::where('university_id', $uni->id)->whereNotNull('user_id')->pluck('verification_status', 'user_id');

        $rows = $query->limit(60)->get()
            ->map(fn ($p) => $this->suggest($p, $uni, $programs, false) + ['link_status' => $linked[$p->user_id] ?? null])
            ->sortBy(fn ($x) => match ($x['link_status']) { 'pending' => 0, null => 1, default => 2 })
            ->values();

        return ['data' => $rows, 'institution' => $uni->name, 'acronym' => $this->acronym($uni->name)];
    }

    public function attach(Request $r)
    {
        $this->requireWrite($r);
        $uni = $this->uni($r);
        $data = $r->validate(['user_ids' => ['required', 'array', 'min:1', 'max:200'], 'user_ids.*' => ['integer']]);

        $programs = UniversityProgram::where('university_id', $uni->id)->get();
        $profiles = ProfessionalProfile::with(['user:id,name,email,avatar_path', 'educations'])
            ->whereIn('user_id', $data['user_ids'])
            ->whereHas('user', fn ($u) => $u->where('role', 'student'))
            ->get();

        $created = $updated = $skipped = $newPrograms = 0;

        foreach ($profiles as $p) {
            $declares = $this->instMatches($p->university ?? null, $uni)
                || $p->educations->contains(fn ($e) => $this->instMatches($e->institution, $uni));
            if (! $declares) { $skipped++; continue; }

            $s = $this->suggest($p, $uni, $programs, true);

            $programId = $s['program_id'];
            if (! $programId && $s['program_name']) {
                $kind = $this->levelKind($s['level']);
                $prog = UniversityProgram::create([
                    'university_id'  => $uni->id,
                    'name'           => Str::limit($s['program_name'], 160, ''),
                    'level'          => $kind,
                    'duration_years' => ['licence' => 3, 'master' => 2][$kind] ?? null,
                ]);
                $programs->push($prog);
                $programId = $prog->id;
                $newPrograms++;
            }

            $fields = [
                'full_name'           => $s['name'],
                'email'               => Str::lower((string) $s['email']) ?: null,
                'program_id'          => $programId,
                'level'               => $s['level'],
                'academic_year'       => $s['academic_year'],
                'graduation_year'     => $s['graduation_year'],
                'verification_status' => 'verified',
                'verified_at'         => now(),
                'verified_by'         => $r->user()->id,
            ];

            $existing = UniversityStudent::where('university_id', $uni->id)->where('user_id', $p->user_id)->first();
            if ($existing) {
                if ($existing->verification_status === 'verified') { $skipped++; continue; }
                $existing->update($fields);
                $updated++;
            } else {
                UniversityStudent::create($fields + ['university_id' => $uni->id, 'user_id' => $p->user_id, 'origin' => 'university']);
                $created++;
            }

            UniversityNotifier::send($p->user_id, 'university_student_verified',
                'Statut étudiant vérifié', "{$uni->name} a certifié votre statut d'étudiant.", ['university_id' => $uni->id]);
        }

        return ['created' => $created, 'updated' => $updated, 'skipped' => $skipped, 'programs_created' => $newPrograms];
    }
}