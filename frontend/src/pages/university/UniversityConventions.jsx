import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CalendarDays, ChevronRight, FileSignature, Pencil, Trash2 } from "lucide-react";
import api from "../../services/api";
import { Photo, cx, errText, fmt } from "../../components/university/uniShared";
import { Board, Btn, Chips, Empty, Field, ListRow, Modal, PickGrid, Stepper, Tag, TimeBar, inputCls, span } from "../../components/university/uniKit";

/* Emplacement : src/pages/university/UniversityConventions.jsx (remplace l'ancien fichier)
 * Onglet « Conventions » : le filtre, la recherche et le mode (Pipeline / Liste) viennent de la page parente. */

const TYPES = { internship: "Stage", alternance: "Alternance", tripartite: "Tripartite", other: "Autre" };
const STEPS = ["draft", "to_sign", "signed", "archived"];
const STEP_LABELS = ["Brouillon", "À signer", "Signée", "Archivée"];
const TONE = { draft: "slate", to_sign: "amber", signed: "emerald", archived: "slate" };
const NEXT = { draft: ["to_sign", "Passer à signer"], to_sign: ["signed", "Marquer signée"], signed: ["archived", "Archiver"] };
const EMPTY = { student_id: "", company_id: "", title: "", type: "internship", start_date: "", end_date: "", academic_tutor: "", company_tutor: "", notes: "" };

export const META = {
  cols: [
    { id: "draft", label: "Brouillon", dot: "bg-slate-400", top: "border-t-slate-400" },
    { id: "to_sign", label: "À signer", dot: "bg-amber-400", top: "border-t-amber-400" },
    { id: "signed", label: "Signée", dot: "bg-emerald-500", top: "border-t-emerald-500" },
    { id: "archived", label: "Archivée", dot: "bg-slate-300", top: "border-t-slate-300" },
  ],
  status: (c) => c.status,
  text: (c) => `${c.title} ${c.student?.full_name || ""} ${c.company?.name || ""}`,
  types: Object.entries(TYPES),
  type: (c) => c.type,
  desc: "Conventions de stage et d'alternance",
  action: "Nouvelle convention",
  searchHint: "Rechercher une convention…",
};

/* ---------------- Modale création / édition ---------------- */
export function ConventionFormModal({ initial, onClose, onSaved, notify }) {
  const [f, setF] = useState({ ...EMPTY, ...initial });
  const [students, setStudents] = useState(null);
  const [companies, setCompanies] = useState(null);
  const [busy, setBusy] = useState(false);
  const editing = !!initial?.id;
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const onInput = (k) => (e) => set(k)(e.target.value);

  // Étudiants vérifiés et partenaires actifs : chargés automatiquement à l'ouverture
  useEffect(() => {
    api.get("/university/students", { params: { verification_status: "verified", per_page: 200 } })
      .then((r) => setStudents(r.data.data || [])).catch(() => setStudents([]));
    api.get("/university/partnerships", { params: { status: "active" } }).then((r) => {
      const list = r.data.partnerships || r.data.partners || r.data.data || (Array.isArray(r.data) ? r.data : []);
      setCompanies(list.map((p) => p.company || p).filter((c) => c?.id && c?.name));
    }).catch(() => setCompanies([]));
  }, []);

  const studentItems = (students || []).map((s) => ({ id: s.id, title: s.full_name, sub: [s.program?.name || s.program, s.level].filter(Boolean).join(" · "), img: s.avatar_url }));
  const companyItems = (companies || []).map((c) => ({ id: c.id, title: c.name, sub: [c.sector, c.city].filter(Boolean).join(" · "), img: c.logo_url }));

  const save = async () => {
    setBusy(true);
    const body = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k] === "" || f[k] === undefined ? null : f[k]]));
    try {
      if (editing) await api.put(`/university/conventions/${initial.id}`, body);
      else await api.post("/university/conventions", body);
      onSaved();
    } catch (e) { notify(errText(e), "err"); setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} wide icon={FileSignature}
      title={editing ? "Modifier la convention" : "Nouvelle convention"} subtitle="Choisissez l'étudiant et l'entreprise d'un clic."
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={save} loading={busy} disabled={!f.student_id || !f.title.trim()}>Enregistrer</Btn></>}>
      <Field label="Intitulé"><input className={inputCls} value={f.title} onChange={onInput("title")} maxLength={200} placeholder="Stage de fin d'études en développement web" /></Field>
      <Field label="Étudiant"><PickGrid items={studentItems} value={f.student_id} onChange={set("student_id")} loading={students === null} empty="Aucun étudiant vérifié." /></Field>
      <Field label="Entreprise"><PickGrid items={companyItems} value={f.company_id} onChange={set("company_id")} loading={companies === null} noneLabel="Sans entreprise" round="rounded-xl" empty="Aucune entreprise partenaire active." /></Field>
      <Field label="Type"><Chips value={f.type} onChange={set("type")} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Début"><input type="date" className={inputCls} value={f.start_date ?? ""} onChange={onInput("start_date")} /></Field>
        <Field label="Fin"><input type="date" className={inputCls} value={f.end_date ?? ""} min={f.start_date || undefined} onChange={onInput("end_date")} /></Field>
        <Field label="Tuteur académique"><input className={inputCls} value={f.academic_tutor ?? ""} onChange={onInput("academic_tutor")} /></Field>
        <Field label="Tuteur en entreprise"><input className={inputCls} value={f.company_tutor ?? ""} onChange={onInput("company_tutor")} /></Field>
      </div>
      <Field label="Notes"><textarea rows={3} className={inputCls} value={f.notes ?? ""} onChange={onInput("notes")} /></Field>
    </Modal>
  );
}

/* ---------------- Carte (pipeline) ---------------- */
function ConvCard({ c, col, canWrite, onNext, onEdit, onRemove }) {
  const next = NEXT[c.status];
  const s = span(c.start_date, c.end_date);
  return (
    <article className={cx("overflow-hidden rounded-[18px] border border-t-[3px] border-[#0B3445]/10/80 bg-white/75 transition hover:shadow-[0_18px_40px_-22px_rgba(11,31,51,0.45)] dark:border-white/10 dark:bg-white/[0.06]", col.top)}>
      <Link to={`/conventions/${c.id}`} className="block space-y-3 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]">
        <div className="flex items-start gap-3">
          <Photo src={c.student?.avatar_url} name={c.student?.full_name} size={44} round="rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[14px] font-bold text-[#0B3445] dark:text-white">{c.student?.full_name || "Étudiant"}</p>
              <Tag tone="blue">{TYPES[c.type] || c.type}</Tag>
              {c.started_at && <Tag tone="teal">En cours</Tag>}
            </div>
            <p className="line-clamp-2 text-[13px] text-slate-600 dark:text-slate-300">{c.title}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-slate-400"><Building2 size={12} />{c.company?.name || "Sans entreprise"}<span className="text-slate-300">#{c.id}</span></p>
          </div>
        </div>
        <div className="rounded-2xl bg-white/50 p-3 dark:bg-white/5">
          <Stepper steps={STEP_LABELS} current={Math.max(0, STEPS.indexOf(c.status))} />
          {s && <div className="mt-3"><TimeBar start={c.start_date} end={c.end_date} /></div>}
        </div>
        <p className="flex items-center gap-2 text-[12px] text-slate-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10"><CalendarDays size={14} /></span>
          {c.start_date ? `${fmt(c.start_date)} → ${fmt(c.end_date)}` : "Dates à définir"}
        </p>
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-[#0B3445]/[0.07] px-4 py-2.5 dark:border-white/10">
        <Link to={`/conventions/${c.id}`} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F9691]">Ouvrir<ChevronRight size={13} /></Link>
        {canWrite && (
          <div className="flex items-center gap-1">
            {next && <Btn size="sm" variant="dark" onClick={() => onNext(c, next[0])}>{next[1]}</Btn>}
            <button type="button" onClick={() => onEdit(c)} aria-label="Modifier" className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"><Pencil size={13} /></button>
            <button type="button" onClick={() => onRemove(c)} aria-label="Supprimer" className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13} /></button>
          </div>
        )}
      </div>
    </article>
  );
}

/* ---------------- Onglet ---------------- */
export default function UniversityConventions({ items, filter, view, canWrite, reload, mutate, notify, ask, onEdit }) {
  const setStatus = (c, status) => {
    mutate(c.id, { status }); // affichage immédiat, puis synchronisation serveur
    api.put(`/university/conventions/${c.id}/status`, { status }).catch((e) => { notify(errText(e), "err"); reload(); });
  };
  const remove = (c) => ask({
    title: "Supprimer cette convention ?", text: c.title, danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/university/conventions/${c.id}`).then(reload).catch((e) => notify(errText(e), "err")),
  });
  const handlers = { canWrite, onNext: setStatus, onEdit, onRemove: remove };

  return (
    <Board cols={META.cols} items={items} status={META.status} filter={filter} view={view}
      onDropTo={canWrite ? (c, col) => setStatus(c, col) : undefined}
      renderCard={(c, col) => <ConvCard c={c} col={col} {...handlers} />}
      renderRow={(c) => {
        const next = NEXT[c.status];
        return (
          <ListRow href={`/conventions/${c.id}`}
            lead={<Photo src={c.student?.avatar_url} name={c.student?.full_name} size={44} round="rounded-full" />}
            title={c.title} sub={`${c.student?.full_name || "Étudiant"} · ${c.company?.name || "Sans entreprise"}`}
            tags={<><Tag tone={TONE[c.status]}>{STEP_LABELS[STEPS.indexOf(c.status)] || c.status}</Tag><Tag tone="blue">{TYPES[c.type] || c.type}</Tag>{c.started_at && <Tag tone="teal">En cours</Tag>}</>}
            meta={c.start_date ? `${fmt(c.start_date)} → ${fmt(c.end_date)}` : "Dates à définir"}
            actions={canWrite && <>
              {next && <Btn size="sm" variant="dark" onClick={() => setStatus(c, next[0])}>{next[1]}</Btn>}
              <button type="button" onClick={() => onEdit(c)} aria-label="Modifier" className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"><Pencil size={13} /></button>
              <button type="button" onClick={() => remove(c)} aria-label="Supprimer" className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13} /></button>
            </>} />
        );
      }}
      empty={<Empty icon={FileSignature} title="Aucune convention" text="Elles sont créées automatiquement quand vous acceptez la demande d'une entreprise." />} />
  );
}