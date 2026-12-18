import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, FileSignature, GraduationCap, Pencil, Trash2, UserRound } from "lucide-react";
import api from "../../services/api";
import EvaluateConvention from "./EvaluateConvention";
import { SuccessModal } from "./ui";
import {
  CONV_STATUS, Photo, cx, daysLeft, durationText, errText, fmt,
} from "../../components/university/uniShared";
import { Badge, Btn, Chips, Field, Modal, PickGrid, Row, Step, inputCls } from "../../components/university/uniKit";

/* src/pages/university/UniversityConventions.jsx
 * Les conventions sont créées automatiquement (tripartites) quand l'étudiant confirme sa disponibilité.
 * Le statut ne se change plus à la main : Brouillon -> À signer (soumission) -> Signée (3 signatures) -> Archivée. */

const TYPES = { internship: "Stage", alternance: "Alternance", tripartite: "Tripartite", other: "Autre" };
const EMPTY = { student_id: "", company_id: "", title: "", type: "tripartite", start_date: "", end_date: "", academic_tutor: "", company_tutor: "", notes: "" };
const CARD =
  "relative rounded-2xl border border-white bg-white/90 shadow-[0_14px_34px_-24px_rgba(11,52,69,0.45)] backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#16B8B1]/70 hover:shadow-[0_22px_40px_-24px_rgba(15,150,145,0.55)] dark:border-white/10 dark:bg-white/[0.06]";

/* Seule transition manuelle autorisée : archiver une convention signée. */
const NEXT = { signed: ["archived", "Archiver"] };
/* Ce qui reste à faire, par statut. */
const HINT = {
  draft: "Compléter les clauses puis soumettre",
  to_sign: "Signatures en cours",
  signed: "Signée par les 3 parties",
  archived: "Archivée",
};
const FLOW = ["draft", "to_sign", "signed", "archived"];
/* Teinte douce de l'en-tête de carte, selon le statut */
const TINT = {
  draft: "from-slate-100 to-[#EAF5FC] dark:from-white/10 dark:to-transparent",
  to_sign: "from-amber-100/80 to-[#EAF5FC] dark:from-amber-400/20 dark:to-transparent",
  signed: "from-[#CDF3F0] to-[#EAF5FC] dark:from-[#16B8B1]/25 dark:to-transparent",
  archived: "from-slate-100 to-slate-50 dark:from-white/10 dark:to-transparent",
};

export const META = {
  cols: [
    { id: "draft", label: "Brouillon", dot: "bg-slate-400" },
    { id: "to_sign", label: "À signer", dot: "bg-amber-400" },
    { id: "signed", label: "Signée", dot: "bg-[#16B8B1]" },
    { id: "archived", label: "Archivée", dot: "bg-slate-300" },
  ],
  status: (c) => c.status,
  text: (c) => `${c.title} ${c.student?.full_name || ""} ${c.company?.name || ""}`,
  types: Object.entries(TYPES),
  type: (c) => c.type,
  desc: "Conventions tripartites de stage et d'alternance",
  action: "Nouvelle convention",
  searchHint: "Rechercher une convention…",
};

const addMonths = (d, n) => {
  const x = new Date(`${d}T12:00:00`);
  x.setMonth(x.getMonth() + n);
  return x.toISOString().slice(0, 10);
};

/* Filière et niveau de l'étudiant, en champs séparés.
 * Repli : les intitulés générés automatiquement du type « 1 étudiant en Communication (L3), stage de 3 mois ». */
function studentInfo(c) {
  const s = c.student || {};
  let program = s.program?.name || s.program || s.field_of_study || "";
  let level = s.level || "";
  if (!program) {
    const m = String(c.title || "").match(/étudiant(?:e)? en (.+?)(?: \(([^)]+)\))?(?:,|$)/i);
    if (m) { program = m[1]; level = level || m[2] || ""; }
  }
  return { program, level };
}

/* Un intitulé généré automatiquement n'apporte rien : on ne l'affiche pas. */
const customTitle = (c) => (c.title && !/^\d+\s+étudiant/i.test(c.title) ? c.title : "");

export function ConventionFormModal({ initial, onClose, onSaved, notify }) {
  const [f, setF] = useState(() => {
    const v = { ...EMPTY, ...initial };
    return { ...v, start_date: v.start_date?.slice(0, 10) || "", end_date: v.end_date?.slice(0, 10) || "" };
  });
  const [students, setStudents] = useState(null);
  const [companies, setCompanies] = useState(null);
  const [busy, setBusy] = useState(false);
  const lastAuto = useRef("");
  const editing = !!initial?.id;
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const onInput = (k) => (e) => set(k)(e.target.value);

  useEffect(() => {
    api.get("/university/students", { params: { verification_status: "verified", per_page: 200 } })
      .then((r) => setStudents(r.data.data || []))
      .catch(() => setStudents([]));
    api.get("/university/partnerships", { params: { status: "active" } })
      .then((r) => {
        const list = r.data.partnerships || r.data.partners || r.data.data || (Array.isArray(r.data) ? r.data : []);
        setCompanies(list.map((p) => p.company || p).filter((c) => c?.id && c?.name));
      })
      .catch(() => setCompanies([]));
  }, []);

  const studentItems = (students || []).map((s) => ({
    id: s.id, title: s.full_name, sub: [s.program?.name || s.program, s.level].filter(Boolean).join(", "), img: s.avatar_url,
  }));
  const companyItems = (companies || []).map((c) => ({ id: c.id, title: c.name, sub: [c.sector, c.city].filter(Boolean).join(", "), img: c.logo_url }));
  const student = (students || []).find((s) => String(s.id) === String(f.student_id));
  const company = (companies || []).find((x) => String(x.id) === String(f.company_id));
  const suggestion = student ? `${TYPES[f.type]} de ${student.full_name}` : "";
  const badDates = f.start_date && f.end_date && f.end_date < f.start_date;
  const duration = durationText(f.start_date, f.end_date);

  /* Intitulé rempli automatiquement tant que vous ne l'avez pas modifié à la main */
  useEffect(() => {
    if (editing || !suggestion) return;
    setF((s) => (!s.title.trim() || s.title === lastAuto.current ? { ...s, title: suggestion } : s));
    lastAuto.current = suggestion;
  }, [suggestion, editing]);

  const checks = [
    ["Étudiant", !!f.student_id],
    ["Intitulé", !!f.title.trim()],
    ["Dates cohérentes", !badDates],
  ];
  const ready = checks.every(([, ok]) => ok);

  const save = async () => {
    setBusy(true);
    const body = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k] === "" || f[k] === undefined ? null : f[k]]));
    try {
      if (editing) await api.put(`/university/conventions/${initial.id}`, body);
      else await api.post("/university/conventions", body);
      onSaved();
    } catch (e) {
      notify(errText(e), "err");
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      icon={FileSignature}
      title={editing ? "Modifier la convention" : "Nouvelle convention"}
      subtitle="Convention manuelle (hors flux automatique). Les clauses se complètent ensuite dans la fiche."
      footer={
        <>
          <span className={cx("mr-auto inline-flex items-center gap-1.5 text-[12.5px] font-bold", ready ? "text-[#0F9691]" : "text-amber-600")}>
            {ready ? <Check size={14} /> : <AlertTriangle size={14} />}
            {ready ? "Prête à être enregistrée" : "Il manque des informations"}
          </span>
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn onClick={save} loading={busy} disabled={!ready}>Enregistrer</Btn>
        </>
      }
    >
      {/* Récapitulatif en direct */}
      <div className="rounded-2xl bg-gradient-to-br from-[#D9F5F3]/80 to-[#EAF5FC] p-4 ring-1 ring-[#16B8B1]/20 dark:from-[#16B8B1]/10 dark:to-transparent dark:ring-white/10">
        <div className="flex flex-wrap items-center gap-4">
          <span className="rounded-full shadow-sm ring-2 ring-white dark:ring-white/10">
            {student ? <Photo src={student.avatar_url} name={student.full_name} size={48} round="rounded-full" /> : <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-slate-300"><UserRound size={22} /></span>}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <p className="truncate text-[15px] font-extrabold text-[#0B2235] dark:text-white">{student?.full_name || "Étudiant à choisir"}</p>
            <p className="truncate text-[12.5px] font-semibold text-slate-500">
              {company ? company.name : "Sans entreprise"} · {TYPES[f.type]}
              {duration ? ` · ${duration}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {checks.map(([label, ok]) => (
              <Badge key={label} tone={ok ? "emerald" : "amber"} dot>{label}</Badge>
            ))}
          </div>
        </div>
      </div>

      <div>
        <Step n={1} title="Étudiant" hint="Seuls les étudiants vérifiés sont proposés." done={!!f.student_id}>
          <PickGrid items={studentItems} value={f.student_id} onChange={set("student_id")} loading={students === null} empty="Aucun étudiant vérifié." />
        </Step>
        <Step n={2} title="Entreprise" hint="Parmi vos partenaires actifs. Facultatif." done={!!f.company_id}>
          <PickGrid items={companyItems} value={f.company_id} onChange={set("company_id")} loading={companies === null} noneLabel="Sans entreprise" round="rounded-xl" empty="Aucune entreprise partenaire active." />
        </Step>
        <Step n={3} title="Contrat" hint="Le type, l'intitulé et la période." done={!!f.title.trim() && !badDates && !!f.start_date}>
          <div className="space-y-4">
            <Field label="Type">
              <Chips value={f.type} onChange={set("type")} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
            </Field>
            <Field label="Intitulé" hint={!editing && suggestion && f.title === suggestion ? "Proposé automatiquement, modifiable." : undefined}>
              <input className={inputCls} value={f.title} onChange={onInput("title")} maxLength={200} placeholder="Stage de fin d'études" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Début"><input type="date" className={inputCls} value={f.start_date} onChange={onInput("start_date")} /></Field>
              <Field label="Fin">
                <input type="date" className={inputCls} value={f.end_date} min={f.start_date || undefined} onChange={onInput("end_date")} />
              </Field>
            </div>
            {f.start_date && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-slate-400">Durée rapide :</span>
                {[3, 6, 12].map((n) => (
                  <button key={n} type="button" onClick={() => set("end_date")(addMonths(f.start_date, n))}
                    className="rounded-full bg-white px-3 py-1 text-[12.5px] font-bold text-[#0F9691] ring-1 ring-[#DCEAF2] transition hover:bg-[#D9F5F3] dark:bg-white/5 dark:ring-white/10">
                    {n} mois
                  </button>
                ))}
                {duration && !badDates && <span className="ml-auto text-[12.5px] font-bold text-[#0F9691]">{duration}</span>}
              </div>
            )}
            {badDates && (
              <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-rose-500"><AlertTriangle size={14} />La fin doit être après le début.</p>
            )}
          </div>
        </Step>
        <Step n={4} title="Suivi" hint="Tuteurs et notes internes. Facultatif." done={!!(f.academic_tutor || f.company_tutor)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tuteur académique"><input className={inputCls} value={f.academic_tutor ?? ""} onChange={onInput("academic_tutor")} /></Field>
            <Field label="Tuteur en entreprise"><input className={inputCls} value={f.company_tutor ?? ""} onChange={onInput("company_tutor")} /></Field>
            <Field label="Notes" className="sm:col-span-2"><textarea rows={3} className={inputCls} value={f.notes ?? ""} onChange={onInput("notes")} /></Field>
          </div>
        </Step>
      </div>
    </Modal>
  );
}

/* Frise du cycle de vie : Brouillon, À signer, Signée, Archivée */
function Flow({ status }) {
  const i = FLOW.indexOf(status);
  return (
    <div className="flex items-center" aria-label={`Étape : ${CONV_STATUS[status]?.[0] || status}`}>
      {FLOW.map((s, k) => (
        <React.Fragment key={s}>
          <span
            title={CONV_STATUS[s][0]}
            className={cx(
              "grid h-4 w-4 shrink-0 place-items-center rounded-full ring-2 ring-white transition dark:ring-[#0E2A3D]",
              k <= i ? "bg-[#16B8B1] text-white" : "bg-[#DCEAF2] dark:bg-white/10"
            )}
          >
            {k < i && <Check size={9} strokeWidth={4} />}
          </span>
          {k < FLOW.length - 1 && (
            <span className={cx("h-0.5 flex-1 rounded-full", k < i ? "bg-[#16B8B1]" : "bg-[#DCEAF2] dark:bg-white/10")} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function Period({ c }) {
  if (!c.start_date || !c.end_date) {
    return <p className="text-[12.5px] font-bold text-slate-400">{c.start_date ? `Début le ${fmt(c.start_date)}` : "Dates à définir"}</p>;
  }
  const total = daysLeft(c.end_date) - daysLeft(c.start_date);
  const left = daysLeft(c.end_date);
  const before = daysLeft(c.start_date);
  const pct = total > 0 ? Math.max(0, Math.min(100, (-before / total) * 100)) : 0;
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-[#DCEAF2] dark:bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#1CC7C0] to-[#16B8B1] transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
        <span>Du {fmt(c.start_date)} au {fmt(c.end_date)}</span>
        <span className="text-[#0F9691]">{before > 0 ? `Commence dans ${before} j` : left < 0 ? "Période terminée" : `${left} j restants`}</span>
      </p>
    </div>
  );
}

/* Progression des signatures (3 parties) */
function Sign({ c }) {
  if (c.status !== "to_sign") return null;
  const n = c.signed_count ?? 0;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
      <span className="flex gap-0.5">{[0, 1, 2].map((i) => <i key={i} className={cx("h-1.5 w-3 rounded-full", i < n ? "bg-[#16B8B1]" : "bg-amber-200")} />)}</span>
      {n}/3 signatures
    </span>
  );
}

function ConvCard({ c, row, canWrite, onNext, onEdit, onRemove }) {
  const next = NEXT[c.status];
  const { program, level } = studentInfo(c);
  const duration = durationText(c.start_date, c.end_date);
  const title = customTitle(c);
  const [label, tone] = CONV_STATUS[c.status] || [c.status, "slate"];

  const head = (
    <Link to={`/conventions/${c.id}`} className="flex min-w-0 items-center gap-3">
      <span className="rounded-full shadow-sm ring-2 ring-white dark:ring-white/10">
        <Photo src={c.student?.avatar_url} name={c.student?.full_name} size={44} round="rounded-full" />
      </span>
      <span className="min-w-0">
        <span className="line-clamp-2 block text-[14px] font-extrabold leading-snug text-[#0B2235] dark:text-white">{c.student?.full_name || "Étudiant"}</span>
        <span className="mt-0.5 block truncate text-[12.5px] text-slate-500 dark:text-slate-400">
          {[program, level].filter(Boolean).join(", ") || "Filière non renseignée"}
        </span>
      </span>
    </Link>
  );

  const facts = (
    <div className="space-y-3.5">
      <dl className="space-y-2">
        <Row label="Entreprise">{c.company?.name || "Sans entreprise"}</Row>
        <Row label="Type">{TYPES[c.type] || c.type}</Row>
        <Row label="Durée">{duration || "À définir"}</Row>
        {title && <Row label="Intitulé" wrap>{title}</Row>}
      </dl>
      <Period c={c} />
    </div>
  );

  const status = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={tone} dot>{label}</Badge>
        <Sign c={c} />
        {c.started_at && <Badge tone="blue">En cours</Badge>}
      </div>
      <Flow status={c.status} />
      {c.status !== "to_sign" && <p className="text-[12px] text-slate-400">{HINT[c.status]}</p>}
    </div>
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        to={`/conventions/${c.id}`}
        className="rounded-lg bg-[#D9F5F3] px-3 py-1.5 text-[13px] font-bold text-[#0F7F7A] transition hover:bg-[#c4efeb] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]"
      >
        {c.status === "draft" ? "Compléter" : "Ouvrir"}
      </Link>
      {canWrite && (
        <>
          <EvaluateConvention convention={c} />
          {next && <Btn size="sm" onClick={() => onNext(c, next[0])}>{next[1]}</Btn>}
          {c.status === "draft" && (
            <span className="ml-auto flex items-center gap-0.5">
              <button type="button" onClick={() => onEdit(c)} title="Modifier" aria-label="Modifier"
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-[#EAF5FC] hover:text-[#0F7F7A] dark:hover:bg-white/10">
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => onRemove(c)} title="Supprimer" aria-label="Supprimer"
                className="grid h-8 w-8 place-items-center rounded-lg text-rose-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                <Trash2 size={14} />
              </button>
            </span>
          )}
        </>
      )}
    </div>
  );

  const drag = {
    draggable: canWrite && !row && c.status === "signed",
    onDragStart: (e) => e.dataTransfer.setData("text/plain", String(c.id)),
  };

  if (row) {
    return (
      <article {...drag} className={cx(CARD, "grid items-center gap-5 p-4 md:grid-cols-[1fr_1.3fr_1fr_auto]")}>
        {head}
        {facts}
        {status}
        {actions}
      </article>
    );
  }

  return (
    <article {...drag} className={cx(CARD, drag.draggable && "cursor-grab active:cursor-grabbing")}>
      <div className={cx("rounded-t-2xl bg-gradient-to-br px-4 py-3.5", TINT[c.status] || TINT.draft)}>{head}</div>
      <div className="space-y-4 p-4">
        {facts}
        {status}
        <div className="border-t border-[#DCEAF2] pt-3 dark:border-white/10">{actions}</div>
      </div>
    </article>
  );
}

export default function UniversityConventions({ items, filter, view, canWrite, reload, mutate, notify, ask, onEdit }) {
  const [done, setDone] = useState(null);
  const setStatus = (c, status) => {
    mutate(c.id, { status });
    api
      .put(`/university/conventions/${c.id}/status`, { status })
      .then(() => setDone("Convention archivée"))
      .catch((e) => { notify(errText(e), "err"); reload(); });
  };
  const remove = (c) =>
    ask({
      title: "Supprimer ce brouillon ?", text: c.student?.full_name || c.title, danger: true, confirmLabel: "Supprimer",
      onYes: () => api.delete(`/university/conventions/${c.id}`).then(() => { reload(); setDone("Convention supprimée"); }).catch((e) => notify(errText(e), "err")),
    });
  const cols = META.cols.filter((c) => filter === "all" || c.id === filter);
  const shown = items.filter((c) => filter === "all" || c.status === filter);
  const card = (c, row) => <ConvCard key={c.id} c={c} row={row} canWrite={canWrite} onNext={setStatus} onEdit={onEdit} onRemove={remove} />;
  /* Glisser-déposer : uniquement signée -> archivée (les signatures ne se contournent pas). */
  const drop = (status) => (e) => {
    e.preventDefault();
    const c = items.find((x) => String(x.id) === e.dataTransfer.getData("text/plain"));
    if (canWrite && c && c.status === "signed" && status === "archived") setStatus(c, status);
  };

  return (
    <>
      {shown.length === 0 ? (
        <div className={cx(CARD, "flex flex-col items-center px-6 py-14 text-center")}>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B2235] ring-1 ring-white/90">
            <GraduationCap size={26} />
          </span>
          <p className="mt-4 text-[15px] font-extrabold text-[#0B2235] dark:text-white">Aucune convention ici</p>
          <p className="mt-1 max-w-md text-[13px] font-semibold text-slate-400">
            Elles sont créées automatiquement quand une entreprise retient un étudiant et que celui-ci confirme sa disponibilité.
          </p>
        </div>
      ) : view === "list" ? (
        <div className="space-y-2.5">{shown.map((c) => card(c, true))}</div>
      ) : (
        <div className={cx("grid items-start gap-4", cols.length > 1 && "md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(4,minmax(0,1fr))]")}>
          {cols.map((col) => {
            const list = shown.filter((c) => c.status === col.id);
            return (
              <section key={col.id} onDragOver={(e) => e.preventDefault()} onDrop={drop(col.id)}
                className="min-w-0 rounded-3xl border border-white/70 bg-white/45 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="flex items-center gap-2 px-2 py-2.5 text-[13px] font-bold text-[#0B2235] dark:text-white">
                  <i className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />
                  {col.label}
                  <span className="ml-auto grid h-5 min-w-[22px] tabular-nums place-items-center rounded-full bg-white/80 px-1.5 text-[12px] font-bold text-slate-500 shadow-sm dark:bg-white/10 dark:text-slate-300">{list.length}</span>
                </h3>
                <div className={cx("grid grid-cols-1 gap-3 [&>*]:min-w-0", cols.length === 1 && "md:grid-cols-2 xl:grid-cols-3")}>
                  {list.map((c) => card(c))}
                  {!list.length && (
                    <p className="rounded-2xl border border-dashed border-[#16B8B1]/35 py-8 text-center text-[12.5px] font-bold text-slate-400">Aucun élément</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
      <SuccessModal open={!!done} title={done} text="C'est fait." onClose={() => setDone(null)} />
    </>
  );
}