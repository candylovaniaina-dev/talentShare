<?php

namespace App\Http\Controllers\University;

use App\Models\{Company, University, UniversityMember};
use App\Services\UniversityNotifier;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Convention tripartite : clauses, soumission à signature, signatures des 3 parties, PDF.
 * Prérequis : dans ConventionAccessController, passer resolve(), canWrite() et ensureCanWrite() en `protected`
 * et ajouter la branche « student » dans resolve() (voir PATCHES.md).
 */
class ConventionWorkflowController extends ConventionAccessController
{
    private const COMPANY_KEYS = ['missions', 'workplace', 'weekly_hours', 'schedule', 'gratification_amount', 'gratification_currency',
        'gratification_period', 'company_tutor', 'company_tutor_function', 'company_tutor_email', 'company_tutor_phone'];
    private const UNI_ONLY_KEYS = ['academic_tutor', 'academic_tutor_email', 'academic_tutor_phone', 'insurance_company',
        'insurance_policy', 'leave_days', 'learning_objectives', 'confidentiality'];
    private const COLUMNS = ['academic_tutor', 'company_tutor'];
    private const REQUIRED = ['missions' => 'Missions', 'workplace' => 'Lieu', 'weekly_hours' => 'Durée hebdomadaire',
        'academic_tutor' => 'Tuteur académique', 'company_tutor' => 'Tuteur en entreprise', 'insurance_company' => 'Assurance'];

    private function terms($c): array
    {
        return ($c->terms ?? []) + ['academic_tutor' => $c->academic_tutor, 'company_tutor' => $c->company_tutor];
    }

    private function missing($c): array
    {
        $t = $this->terms($c);
        $m = collect(self::REQUIRED)->filter(fn ($l, $k) => blank($t[$k] ?? null))->values()->all();
        if (! $c->start_date || ! $c->end_date) {
            $m[] = 'Dates de début et de fin';
        }
        return $m;
    }

    private function canActAs(Request $r, string $party): bool
    {
        return $party !== 'university' || $this->canWrite($r);
    }

    public function show(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);
        $sigs = DB::table('university_convention_signatures')->where('convention_id', $c->id)->get(['party', 'signer_name', 'signed_at'])->keyBy('party');
        $actor = $this->canActAs($r, $party);

        return [
            'party'     => $party,
            'status'    => $c->status,
            'terms'     => $this->terms($c) + ['start_date' => optional($c->start_date)->format('Y-m-d'), 'end_date' => optional($c->end_date)->format('Y-m-d')],
            'editable'  => $c->status === 'draft' && in_array($party, ['university', 'company'], true) && $actor,
            'editable_keys' => $party === 'university' ? array_merge(self::COMPANY_KEYS, self::UNI_ONLY_KEYS) : self::COMPANY_KEYS,
            'can_submit' => $c->status === 'draft' && $party === 'university' && $actor,
            'missing'   => $this->missing($c),
            'can_sign'  => $c->status === 'to_sign' && ! isset($sigs[$party]) && $actor,
            'signatures' => collect(['university', 'company', 'student'])->map(fn ($p) => [
                'party' => $p, 'signed_at' => $sigs[$p]->signed_at ?? null, 'signer' => $sigs[$p]->signer_name ?? null,
            ])->values(),
        ];
    }

    public function updateTerms(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);
        abort_unless($c->status === 'draft', 422, 'La convention est verrouillée : elle a été soumise à signature.');
        abort_unless(in_array($party, ['university', 'company'], true) && $this->canActAs($r, $party), 403);

        $keys = $party === 'university' ? array_merge(self::COMPANY_KEYS, self::UNI_ONLY_KEYS) : self::COMPANY_KEYS;
        $data = $r->validate([
            'missions' => ['nullable', 'string', 'max:3000'], 'learning_objectives' => ['nullable', 'string', 'max:2000'],
            'workplace' => ['nullable', 'string', 'max:300'], 'weekly_hours' => ['nullable', 'integer', 'between:1,48'],
            'schedule' => ['nullable', 'string', 'max:300'], 'leave_days' => ['nullable', 'integer', 'between:0,60'],
            'gratification_amount' => ['nullable', 'numeric', 'min:0'], 'gratification_currency' => ['nullable', 'string', 'size:3'],
            'gratification_period' => ['nullable', 'in:none,hour,month,total'], 'confidentiality' => ['nullable', 'boolean'],
            'company_tutor' => ['nullable', 'string', 'max:160'], 'company_tutor_function' => ['nullable', 'string', 'max:160'],
            'company_tutor_email' => ['nullable', 'email'], 'company_tutor_phone' => ['nullable', 'string', 'max:40'],
            'academic_tutor' => ['nullable', 'string', 'max:160'], 'academic_tutor_email' => ['nullable', 'email'],
            'academic_tutor_phone' => ['nullable', 'string', 'max:40'], 'insurance_company' => ['nullable', 'string', 'max:160'],
            'insurance_policy' => ['nullable', 'string', 'max:80'],
        ]);
        $data = array_intersect_key($data, array_flip($keys));

        $cols = array_intersect_key($data, array_flip(self::COLUMNS));
        $c->terms = array_merge($c->terms ?? [], array_diff_key($data, array_flip(self::COLUMNS)));
        $c->fill($cols)->save();

        return ['ok' => true];
    }

    /** L'université verrouille le texte et ouvre la signature. */
    public function submit(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);
        abort_unless($party === 'university', 403, 'Seule l\'université soumet la convention à signature.');
        $this->ensureCanWrite($r);
        abort_unless($c->status === 'draft', 422, 'Convention déjà soumise.');
        $missing = $this->missing($c);
        abort_if($missing, 422, 'Champs manquants : ' . implode(', ', $missing) . '.');

        $c->forceFill(['status' => 'to_sign', 'submitted_at' => now()])->save();
        $this->notifyAll($c, 'university_convention_to_sign', 'Convention à signer', "« {$c->title} » est prête : vérifiez-la et signez.", except: 'university');

        return ['ok' => true];
    }

    public function sign(Request $r, int $id)
    {
        [$c, $party] = $this->resolve($r, $id);
        $r->validate(['accept' => ['accepted']], ['accept.accepted' => 'Vous devez certifier avoir lu et approuvé la convention.']);
        abort_unless($this->canActAs($r, $party), 403, 'Droits insuffisants pour signer au nom de l\'université.');

        $all = DB::transaction(function () use ($r, $c, $party) {
            $c = $c->newQuery()->whereKey($c->id)->lockForUpdate()->first();
            abort_unless($c->status === 'to_sign', 422, 'La convention n\'est pas ouverte à la signature.');
            abort_if(DB::table('university_convention_signatures')->where(['convention_id' => $c->id, 'party' => $party])->exists(), 422, 'Déjà signée par votre partie.');

            DB::table('university_convention_signatures')->insert([
                'convention_id' => $c->id, 'party' => $party, 'user_id' => $r->user()->id, 'signer_name' => $r->user()->name,
                // Empreinte du contenu signé : prouve que le texte n'a pas changé après signature.
                'document_hash' => hash('sha256', json_encode([$c->id, $c->title, (string) $c->start_date, (string) $c->end_date, $c->terms, $c->academic_tutor, $c->company_tutor])),
                'ip' => $r->ip(), 'user_agent' => substr((string) $r->userAgent(), 0, 255), 'signed_at' => now(),
            ]);

            $done = DB::table('university_convention_signatures')->where('convention_id', $c->id)->count() >= 3;
            if ($done) {
                $c->forceFill(['status' => 'signed', 'fully_signed_at' => now()])->save();
            }
            return $done;
        });

        $labels = ['university' => 'L\'université', 'company' => 'L\'entreprise', 'student' => 'L\'étudiant'];
        $all
            ? $this->notifyAll($c, 'university_convention_signed', 'Convention signée par les 3 parties', "« {$c->title} » est signée. Le placement peut démarrer.")
            : $this->notifyAll($c, 'university_convention_signature', 'Nouvelle signature', "{$labels[$party]} a signé « {$c->title} ».", except: $party);

        return ['ok' => true, 'fully_signed' => $all];
    }

    public function pdf(Request $r, int $id)
    {
        [$c, , $uni] = $this->resolve($r, $id);
        $c->load(['student.program', 'company']);

        return Pdf::loadView('pdf.convention', [
            'c' => $c, 't' => $this->terms($c), 'uni' => $uni ?? University::find($c->university_id), 'company' => $c->company,
            'student' => $c->student,
            'sigs' => DB::table('university_convention_signatures')->where('convention_id', $c->id)->get()->keyBy('party'),
            'law' => config('app.convention_law', 'droit malgache'),
        ])->setPaper('a4')->download("convention-{$c->id}.pdf");
    }

    private function notifyAll($c, string $type, string $title, string $text, ?string $except = null): void
    {
        $uni = University::find($c->university_id);
        $users = [
            'university' => collect([$uni?->getAttribute('owner_user_id')])->merge(UniversityMember::where('university_id', $c->university_id)->where('status', 'active')->pluck('user_id')),
            'company'    => collect([Company::find($c->company_id)?->getAttribute('owner_user_id')]),
            'student'    => collect([$c->student?->user_id]),
        ];
        foreach ($users as $party => $ids) {
            if ($party === $except) {
                continue;
            }
            foreach ($ids->filter()->unique() as $uid) {
                UniversityNotifier::send($uid, $type, $title, $text, ['convention_id' => $c->id]);
            }
        }
    }
}