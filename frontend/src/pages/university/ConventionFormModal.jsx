import React, { useEffect, useState } from "react";
import { Building2, CalendarDays, FileSignature, FileText, GraduationCap, Search, Users } from "lucide-react";
import api from "../../services/api";
import { Photo, cx, errText, fmt } from "../../components/university/uniShared";
import ModalShell, { AQUA_BANNER, ChoiceCard, INPUT, LABEL, Rows, Section } from "./ModalShell";

/* src/pages/university/ConventionFormModal.jsx */

const TYPES = { internship: ["Stage", "Période en entreprise"], alternance: ["Alternance", "Cours et entreprise"], tripartite: ["Tripartite", "Étudiant, école, entreprise"], other: ["Autre", "Cas particulier"] };
const EMPTY = { student_id: "", company_id: "", title: "", type: "internship", start_date: "", end_date: "", academic_tutor: "", company_tutor: "", notes: "" };
const same = (a, b) => String(a) === String(b);

const addMonths = (d, n) => { const x = new Date(`${d}T12:00:00`); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10); };
const duration = (a, b) => {
  if (!a || !b || b < a) return null;
  const days = Math.round((new Date(b) - new Date(a)) / 864e5);
  return days >= 45 ? `${Math.round(days / 30.4)} mois` : `${days} jour(s)`;
};

const SearchBox = ({ value, onChange }) => (
  <label className="relative mb-4 block">
    <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
    <input className={cx(INPUT, "!mt-0 !pl-10")} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Rechercher…" />
  </label>
);

const QuickBtn = ({ children, ...p }) => (
  <button type="button" {...p} className="rounded-full bg-[#D9F5F3] px-4 py-2 text-[12px] font-bold text-[#0F9691] transition hover:bg-[#BFEFEA] dark:bg-[#16B8B1]/15 dark:text-[#35E0D6]">{children}</button>
);

export function ConventionFormModal({ initial, onClose, onSaved }) {
  const [f, setF] = useState(() => {
    const v = { ...EMPTY, ...initial };
    return { ...v, start_date: v.start_date?.slice(0, 10) || "", end_date: v.end_date?.slice(0, 10) || "" };
  });
  const [students, setStudents] = useState(null);
  const [partners, setPartners] = useState(null);
  const [step, setStep] = useState(0);
  const [qs, setQs] = useState("");
  const [qc, setQc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editing = !!initial?.id;
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const bind = (k) => ({ className: INPUT, value: f[k] ?? "", onChange: (e) => set(k, e.target.value) });

  useEffect(() => {
    api.get("/university/students", { params: { verification_status: "verified", per_page: 200 } })
      .then((r) => setStudents(r.data.data || [])).catch(() => setStudents([]));
    api.get("/university/partnerships", { params: { status: "active" } }).then((r) => {
      const list = r.data.partnerships || r.data.partners || r.data.data || (Array.isArray(r.data) ? r.data : []);
      setPartners(list.map((p) => ({ ...p, company: p.company || p })).filter((p) => p.company?.id && p.company?.name));
    }).catch(() => setPartners([]));
  }, []);

  const student = students?.find((s) => same(s.id, f.student_id)) || initial?.student;
  const company = partners?.find((p) => same(p.company.id, f.company_id))?.company || (f.company_id ? initial?.company : null);
  const program = (s) => s?.program?.name || s?.program;
  const suggestion = student ? `${TYPES[f.type][0]} de ${student.full_name}` : "";
  const badDates = f.start_date && f.end_date && f.end_date < f.start_date;
  const found = (text, q) => text.toLowerCase().includes(q.trim().toLowerCase());
  const canNext = !!f.student_id && (step === 0 || !badDates) && (step < 2 || !!f.title.trim());

  const missing = !f.student_id ? "l'étudiant" : badDates ? "les dates (la fin précède le début)" : "l'intitulé";
  const checks = [
    ["Étudiant", !!f.student_id], ["Entreprise", !!f.company_id], ["Dates", !!f.start_date && !!f.end_date && !badDates],
    ["Tuteur académique", !!f.academic_tutor.trim()], ["Tuteur entreprise", !!f.company_tutor.trim()], ["Intitulé", !!f.title.trim()],
  ];
  const progress = (checks.filter(([, ok]) => ok).length / checks.length) * 100;

  const goTo = (n) => {
    if (n === 2 && !f.title.trim()) set("title", suggestion);
    setStep(n);
  };
  const save = async () => {
    setBusy(true);
    const body = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k] === "" || f[k] === undefined ? null : f[k]]));
    try {
      if (editing) await api.put(`/university/conventions/${initial.id}`, body);
      else await api.post("/university/conventions", body);
      onSaved();
    } catch (e) { setError(errText(e)); setBusy(false); }
  };

  const preview = (
    <div className="overflow-hidden rounded-[28px] border border-[#DCEAF2] bg-white shadow-[0_18px_40px_-28px_rgba(11,52,69,0.5)] dark:border-white/10 dark:bg-white/[0.05]">
      <div className={cx("h-20", AQUA_BANNER)} />
      <div className="px-4 pb-4">
        <div className="-mt-8 w-fit rounded-full bg-white ring-4 ring-white dark:bg-[#0B2234] dark:ring-[#0B2234]"><Photo src={student?.avatar_url} name={student?.full_name} size={56} round="rounded-full" /></div>
        <p className="mt-2 text-[14.5px] font-extrabold">{student?.full_name || "Étudiant à choisir"}</p>
        <p className="text-[12px] text-slate-400">{[program(student), student?.level].filter(Boolean).join(", ")}</p>
        <p className="mt-3 text-[13.5px] font-extrabold">{f.title || suggestion || <span className="text-slate-400">Intitulé de la convention</span>}</p>
        <Rows rows={[
          ["Type", TYPES[f.type][0]], ["Entreprise", company?.name || "Sans entreprise"],
          ["Début", f.start_date && fmt(f.start_date)], ["Fin", f.end_date && fmt(f.end_date)], ["Durée", duration(f.start_date, f.end_date)],
          ["Tuteur académique", f.academic_tutor], ["Tuteur entreprise", f.company_tutor],
        ]} />
      </div>
    </div>
  );

  return (
    <ModalShell icon={FileSignature} title={editing ? "Modifier la convention" : "Nouvelle convention"} subtitle={student?.full_name || "Stage, alternance ou tripartite"}
      steps={[["Étudiant", "Profil et type"], ["Entreprise", "Accueil et période"], ["Finalisation", "Intitulé et notes"]]}
      step={step} setStep={goTo} canNext={canNext} onSubmit={save} submitLabel="Enregistrer" busy={busy}
      progress={progress} checklist={checks} missing={missing}
      error={error} clearError={() => setError("")} preview={preview} onClose={onClose}>
      {step === 0 && (
        <>
          <Section icon={FileText} tag="Étape 1/3" title="Type de convention" hint="Détermine le cadre du document.">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Object.entries(TYPES).map(([k, [label, hint]]) => (
                <button key={k} type="button" onClick={() => set("type", k)} aria-pressed={f.type === k}
                  className={cx("rounded-3xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-[#16B8B1]",
                    f.type === k ? "border-[#16B8B1] bg-gradient-to-br from-[#D9F5F3] via-white to-[#EAF5FF] ring-4 ring-[#16B8B1]/15 dark:from-[#16B8B1]/20 dark:via-transparent dark:to-transparent" : "border-[#DCEAF2] bg-white/90 dark:border-white/10 dark:bg-white/[0.04]")}>
                  <b className="block text-[13px]">{label}</b>
                  <span className="text-[11px] text-slate-400">{hint}</span>
                </button>
              ))}
            </div>
          </Section>
          <Section icon={GraduationCap} title="Étudiant concerné *" hint={students ? `${students.length} étudiant(s) vérifié(s)` : "Chargement…"}>
            <SearchBox value={qs} onChange={setQs} />
            <div className="grid gap-3 sm:grid-cols-2">
              {(students || []).filter((s) => found(`${s.full_name} ${program(s) || ""}`, qs)).map((s) => (
                <ChoiceCard key={s.id} active={same(s.id, f.student_id)} onClick={() => set("student_id", s.id)} img={s.avatar_url} name={s.full_name} round="rounded-full"
                  rows={[["Filière", program(s)], ["Niveau", s.level], ...(s.email ? [["E-mail", s.email]] : [])]} />
              ))}
            </div>
          </Section>
        </>
      )}
      {step === 1 && (
        <>
          <Section icon={Building2} tag="Étape 2/3" title="Entreprise d'accueil" hint="Seuls les partenariats acceptés apparaissent.">
            <SearchBox value={qc} onChange={setQc} />
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard active={!f.company_id} onClick={() => set("company_id", "")} name="Sans entreprise" rows={[["Usage", "À compléter plus tard"]]} />
              {(partners || []).filter((p) => found(p.company.name, qc)).map(({ company: c, placed_students }) => (
                <ChoiceCard key={c.id} active={same(c.id, f.company_id)} onClick={() => set("company_id", c.id)} img={c.logo_url} name={c.name}
                  rows={[["Secteur", c.sector], ["Ville", c.city], ["Étudiants placés", String(placed_students || 0)]]} />
              ))}
            </div>
          </Section>
          <Section icon={CalendarDays} title="Période" hint={badDates ? "La date de fin précède le début." : duration(f.start_date, f.end_date) || "Choisissez les dates."}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={LABEL}>Début<input type="date" {...bind("start_date")} /></label>
              <label className={LABEL}>Fin<input type="date" min={f.start_date || undefined} {...bind("end_date")} /></label>
            </div>
            {f.start_date && <div className="mt-3 flex flex-wrap gap-2">{[3, 6, 12].map((n) => <QuickBtn key={n} onClick={() => set("end_date", addMonths(f.start_date, n))}>{n} mois</QuickBtn>)}</div>}
          </Section>
          <Section icon={Users} title="Encadrement" hint="Les deux référents de l'étudiant.">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={LABEL}>Tuteur académique<input {...bind("academic_tutor")} /></label>
              <label className={LABEL}>Tuteur en entreprise<input {...bind("company_tutor")} /></label>
            </div>
          </Section>
        </>
      )}
      {step === 2 && (
        <Section icon={FileText} tag="Étape 3/3" title="Intitulé et notes" hint="L'intitulé est proposé automatiquement.">
          <label className={LABEL}>Intitulé *<input maxLength={200} {...bind("title")} /></label>
          <label className={cx(LABEL, "mt-4")}>Notes<textarea rows={5} {...bind("notes")} placeholder="Informations complémentaires…" /></label>
        </Section>
      )}
    </ModalShell>
  );
}