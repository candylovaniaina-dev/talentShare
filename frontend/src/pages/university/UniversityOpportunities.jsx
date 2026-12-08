import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2, CalendarDays, Clock, Eye, FileText, GraduationCap, ImagePlus, Link2, MapPin, Megaphone,
  Paperclip, PenLine, Send, Trash2, Users, X,
} from "lucide-react";
import api from "../../services/api";
import { LABELS } from "./ui";
import { Photo, cx, errText, fmt } from "../../components/university/uniShared";
import { Board, Btn, Chips, Empty, Field, ListRow, Modal, PickGrid, Segmented, Tag, inputCls } from "../../components/university/uniKit";

/* Emplacement : src/pages/university/UniversityOpportunities.jsx (remplace l'ancien fichier)
 * Onglet « Offres diffusées » : diffusion enrichie (photo, lieu, durée, places, compétences, pièce jointe, aperçu)
 * + gestion des candidatures des étudiants. */

const EMPTY = {
  job_offer_id: "", title: "", type: "stage", company_id: "", program_id: "", description: "", deadline: "",
  location: "", duration: "", positions: "", contact_email: "", external_url: "",
};
const daysTo = (d) => (d ? Math.ceil((new Date(d) - new Date()) / 864e5) : null);
const errOf = (e) => Object.values(e?.response?.data?.errors || {})?.[0]?.[0] || errText(e);

export const META = {
  cols: [
    { id: "published", label: "Diffusées", dot: "bg-blue-500", top: "border-t-blue-500" },
    { id: "closed", label: "Clôturées", dot: "bg-slate-400", top: "border-t-slate-400" },
  ],
  status: (o) => (o.status === "published" ? "published" : "closed"),
  text: (o) => `${o.title} ${o.company?.name || ""} ${o.program?.name || ""} ${o.location || ""}`,
  types: Object.entries(LABELS.oppType),
  type: (o) => o.type,
  desc: "Offres envoyées à vos étudiants",
  action: "Diffuser une offre",
  searchHint: "Rechercher une offre…",
};

/* ---------------- Petits champs ---------------- */
function SkillsInput({ value, onChange }) {
  const [t, setT] = useState("");
  const add = (raw) => {
    const v = raw.trim().replace(/,$/, "");
    if (!v || value.includes(v) || value.length >= 12) return;
    onChange([...value, v]);
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border-0 bg-white/80 ring-1 ring-[#0B3445]/10 p-2 focus-within:border-[#16B8B1] focus-within:ring-4 focus-within:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5">
      {value.map((s) => (
        <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[12px] font-semibold text-[#0F9691]">
          {s}<button type="button" onClick={() => onChange(value.filter((x) => x !== s))} aria-label={`Retirer ${s}`}><X size={12} /></button>
        </span>
      ))}
      <input value={t} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(t); setT(""); }
          else if (e.key === "Backspace" && !t && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => { add(t); setT(""); }}
        placeholder={value.length ? "" : "React, Excel, Communication… (Entrée pour ajouter)"}
        className="min-w-[160px] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none dark:text-white" />
    </div>
  );
}

function CoverPicker({ file, onChange, onError }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const pick = (f) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) return onError("Choisissez une image (JPG, PNG ou WebP).");
    if (f.size > 4 * 1024 * 1024) return onError("L'image ne doit pas dépasser 4 Mo.");
    onChange(f);
  };

  if (url) {
    return (
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/90 dark:ring-white/10">
        <img src={url} alt="Aperçu de la couverture" className="h-40 w-full object-cover" />
        <button type="button" onClick={() => onChange(null)} aria-label="Retirer la photo"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3445]/70 text-white backdrop-blur transition hover:bg-[#0B3445]"><X size={15} /></button>
      </div>
    );
  }
  return (
    <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
      className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition",
        drag ? "border-[#16B8B1] bg-[#16B8B1]/10" : "border-[#0B3445]/15 hover:border-[#16B8B1] dark:border-white/15")}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F9691] dark:bg-white/10"><ImagePlus size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-bold text-[#0B3445] dark:text-white">Ajouter une photo de couverture</span>
        <span className="block text-[12px] text-slate-400">JPG, PNG ou WebP · 4 Mo maximum</span>
      </span>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
}

/* ---------------- Modale de diffusion ---------------- */
export function DiffuseModal({ onClose, onDone, notify }) {
  const [mode, setMode] = useState("offer");
  const [f, setF] = useState(EMPTY);
  const [skills, setSkills] = useState([]);
  const [cover, setCover] = useState(null);
  const [attach, setAttach] = useState(null);
  const [cands, setCands] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [partners, setPartners] = useState(null);
  const [reach, setReach] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const coverUrl = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  useEffect(() => () => { if (coverUrl) URL.revokeObjectURL(coverUrl); }, [coverUrl]);

  // Tout se charge automatiquement à l'ouverture
  useEffect(() => {
    api.get("/university/opportunities/candidates").then((r) => setCands(r.data.offers || [])).catch(() => setCands([]));
    api.get("/university/academic").then((r) => setPrograms(r.data.programs || [])).catch(() => {});
    api.get("/university/partnerships", { params: { status: "active" } }).then((r) => setPartners((r.data.partnerships || []).filter((p) => p.company))).catch(() => setPartners([]));
  }, []);

  // Aperçu du public touché
  useEffect(() => {
    api.get("/university/opportunities/reach", { params: f.program_id ? { program_id: f.program_id } : {} })
      .then((r) => setReach(r.data)).catch(() => setReach(null));
  }, [f.program_id]);

  const offerItems = (cands || []).map((o) => ({ id: o.id, title: o.title, sub: o.company_name, img: o.company_logo_url || o.logo_url }));
  const partnerItems = (partners || []).map((p) => ({ id: p.company.id, title: p.company.name, sub: [p.company.sector, p.company.city].filter(Boolean).join(" · "), img: p.company.logo_url }));
  const valid = mode === "offer" ? !!f.job_offer_id : f.title.trim().length > 2;
  const previewTitle = mode === "offer" ? (cands || []).find((o) => String(o.id) === String(f.job_offer_id))?.title : f.title;

  const pickAttach = (file) => {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) return notify("Format accepté : PDF, DOC ou DOCX.", "err");
    if (file.size > 8 * 1024 * 1024) return notify("Le fichier ne doit pas dépasser 8 Mo.", "err");
    setAttach(file);
  };

  const submit = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      const add = (k, v) => { if (v !== "" && v !== null && v !== undefined) fd.append(k, v); };
      if (mode === "offer") add("job_offer_id", f.job_offer_id);
      else { add("title", f.title.trim()); add("type", f.type); add("company_id", f.company_id); }
      ["program_id", "description", "deadline", "location", "duration", "positions", "contact_email", "external_url"].forEach((k) => add(k, typeof f[k] === "string" ? f[k].trim() : f[k]));
      if (skills.length) fd.append("skills", JSON.stringify(skills));
      if (cover) fd.append("cover", cover);
      if (attach) fd.append("attachment", attach);
      const res = await api.post("/university/opportunities", fd, { headers: { "Content-Type": "multipart/form-data" } });
      onDone(res.data);
    } catch (e) { notify(errOf(e), "err"); setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} wide icon={Megaphone} title="Diffuser une offre" subtitle="Vos étudiants vérifiés (ou ceux d'une filière) sont notifiés."
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit} loading={busy} disabled={!valid}><Send size={14} />Diffuser</Btn></>}>
      <Segmented value={mode} onChange={setMode} className="justify-self-start"
        options={[{ id: "offer", label: "Offre d'un partenaire", icon: Users }, { id: "custom", label: "Rédiger une offre", icon: PenLine }]} />

      {mode === "offer" ? (
        <Field label="Offre de recrutement">
          <PickGrid items={offerItems} value={f.job_offer_id} onChange={set("job_offer_id")} loading={cands === null} round="rounded-xl" empty="Aucune offre disponible : invitez d'abord des entreprises partenaires." />
        </Field>
      ) : (
        <>
          <Field label="Intitulé"><input className={inputCls} value={f.title} onChange={(e) => set("title")(e.target.value)} placeholder="Stage de fin d'études en développement web" /></Field>
          <Field label="Type d'offre"><Chips value={f.type} onChange={set("type")} options={Object.entries(LABELS.oppType).map(([value, label]) => ({ value, label }))} /></Field>
          <Field label="Entreprise partenaire"><PickGrid items={partnerItems} value={f.company_id} onChange={set("company_id")} loading={partners === null} noneLabel="Aucune" round="rounded-xl" empty="Aucun partenaire actif." /></Field>
        </>
      )}

      <Field label="Photo de couverture" hint="Elle s'affiche sur la carte et dans le détail de l'offre."><CoverPicker file={cover} onChange={setCover} onError={(m) => notify(m, "err")} /></Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Lieu"><input className={inputCls} value={f.location} onChange={(e) => set("location")(e.target.value)} placeholder="Antananarivo" /></Field>
        <Field label="Durée"><input className={inputCls} value={f.duration} onChange={(e) => set("duration")(e.target.value)} placeholder="3 mois" /></Field>
        <Field label="Places disponibles"><input type="number" min="1" className={inputCls} value={f.positions} onChange={(e) => set("positions")(e.target.value)} placeholder="6" /></Field>
      </div>

      <Field label="Compétences recherchées"><SkillsInput value={skills} onChange={setSkills} /></Field>

      <Field label="Filière ciblée"><Chips value={f.program_id} onChange={set("program_id")} options={[{ value: "", label: "Tous les étudiants" }, ...programs.map((p) => ({ value: p.id, label: p.name }))]} /></Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date limite"><input type="date" className={inputCls} value={f.deadline} onChange={(e) => set("deadline")(e.target.value)} /></Field>
        <Field label="Email de contact"><input type="email" className={inputCls} value={f.contact_email} onChange={(e) => set("contact_email")(e.target.value)} placeholder="stages@ecole.mg" /></Field>
      </div>
      <Field label="Lien externe" hint="Site de l'entreprise, formulaire, page de l'événement…"><input type="url" className={inputCls} value={f.external_url} onChange={(e) => set("external_url")(e.target.value)} placeholder="https://" /></Field>

      <Field label="Pièce jointe" hint="Fiche de poste, programme de la formation (PDF, DOC · 8 Mo max).">
        {attach ? (
          <div className="flex items-center gap-3 rounded-2xl bg-white/50 p-3 dark:bg-white/5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/75 text-[#0F9691] shadow-sm dark:bg-white/10"><FileText size={17} /></span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{attach.name}</span>
            <button type="button" onClick={() => setAttach(null)} aria-label="Retirer" className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"><X size={14} /></button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-[#0B3445]/15 px-4 py-3 text-[13px] font-semibold text-slate-500 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/15">
            <Paperclip size={15} />Joindre un document
            <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => { pickAttach(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}
      </Field>

      <Field label="Message aux étudiants"><textarea rows={3} className={inputCls} value={f.description} onChange={(e) => set("description")(e.target.value)} placeholder="Précisions, conditions de candidature…" /></Field>

      {/* Aperçu */}
      <div className="rounded-2xl bg-white/50 p-4 dark:bg-white/5">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Aperçu côté étudiant</p>
        <div className="overflow-hidden rounded-2xl border border-[#0B3445]/10 bg-white/75 dark:border-white/10 dark:bg-white/[0.06]">
          {coverUrl && <img src={coverUrl} alt="" className="h-28 w-full object-cover" />}
          <div className="space-y-2 p-4">
            <div className="flex items-center gap-2"><Tag tone="teal">{LABELS.oppType[f.type] || "Opportunité"}</Tag>{f.location && <span className="flex items-center gap-1 text-[11.5px] text-slate-400"><MapPin size={11} />{f.location}</span>}</div>
            <p className="text-[14px] font-bold text-[#0B3445] dark:text-white">{previewTitle || "Titre de l'offre"}</p>
            <div className="flex flex-wrap gap-1.5">{skills.slice(0, 4).map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F9691]">{s}</span>)}</div>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-2 text-[12.5px] font-semibold text-[#0B3445] dark:text-white">
          <Users size={14} className="text-[#16B8B1]" />
          {reach ? `${reach.students} étudiant${reach.students > 1 ? "s" : ""} vérifié${reach.students > 1 ? "s" : ""} et ${reach.companies} entreprise${reach.companies > 1 ? "s" : ""} partenaire${reach.companies > 1 ? "s" : ""} seront notifiés` : "Calcul du public touché…"}
        </p>
      </div>
    </Modal>
  );
}

/* ---------------- Candidatures ---------------- */
const ST = {
  sent: ["Nouvelle", "amber"], viewed: ["Consultée", "blue"], shortlisted: ["Présélectionnée", "teal"],
  forwarded: ["Transmise", "blue"], accepted: ["Acceptée", "emerald"], rejected: ["Refusée", "rose"],
};

function CandidatesModal({ offer, onClose, notify, canWrite }) {
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState({ accepted: 0, total: null, closed: false });
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);
  const [f, setF] = useState("all");

  useEffect(() => {
    if (!offer) return;
    setRows(null); setF("all");
    api.get(`/university/opportunities/${offer.id}/applications`)
      .then((r) => {
        setRows(r.data.applications || []);
        const o = r.data.offer || {};
        setInfo({ accepted: o.accepted_count || 0, total: o.places_total ?? null, closed: o.status === "closed" });
      })
      .catch((e) => { notify(errText(e), "err"); setRows([]); });
  }, [offer?.id]);

  if (!offer) return null;

  const full = !!info.total && info.accepted >= info.total;
  const pct = info.total ? Math.min(100, Math.round((info.accepted / info.total) * 100)) : 0;

  const act = (a, status) => {
    setBusy(`${a.id}${status}`);
    api.put(`/university/opportunities/${offer.id}/applications/${a.id}`, { status })
      .then((res) => {
        const rejected = res.data.auto_rejected_ids || [];
        const now = new Date().toISOString();
        setRows((rs) => rs.map((x) => (x.id === a.id ? { ...x, status, decided_at: ["accepted", "rejected"].includes(status) ? now : x.decided_at }
          : rejected.includes(x.id) ? { ...x, status: "rejected", decided_at: now } : x)));
        setInfo((i) => ({ accepted: res.data.accepted_count ?? i.accepted, total: res.data.places_total ?? i.total, closed: i.closed || !!res.data.offer_closed }));
      })
      .catch((e) => notify(errOf(e), "err"))
      .finally(() => setBusy(null));
  };

  const FILTERS = [
    ["all", "Toutes"], ["sent", "Nouvelles"], ["shortlisted", "Présélectionnées"], ["accepted", "Acceptées"], ["rejected", "Refusées"],
  ];
  const countOf = (id) => (rows || []).filter((a) => id === "all" || (id === "sent" ? ["sent", "viewed"].includes(a.status) : a.status === id)).length;
  const shown = (rows || []).filter((a) => f === "all" || (f === "sent" ? ["sent", "viewed"].includes(a.status) : a.status === f));

  return (
    <Modal open onClose={onClose} wide icon={Users} title="Candidatures" subtitle={offer.title} footer={<Btn variant="ghost" onClick={onClose}>Fermer</Btn>}>
      {rows !== null && (
        <div className={cx("rounded-2xl px-4 py-3", info.closed || full ? "bg-slate-100 dark:bg-white/5" : "bg-[#16B8B1]/10")}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-bold">
            <span className={info.closed || full ? "text-slate-600 dark:text-slate-300" : "text-[#0F9691]"}>
              {info.total ? `${info.accepted} / ${info.total} étudiant${info.total > 1 ? "s" : ""} accepté${info.accepted > 1 ? "s" : ""}` : `${info.accepted} candidat accepté${info.accepted > 1 ? "s" : ""} `}
            </span>
            {(info.closed || full) && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] text-slate-600">Offre clôturée</span>}
          </div>
          {info.total && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-white/10"><div className="h-full rounded-full bg-[#16B8B1] transition-all duration-700" style={{ width: `${pct}%` }} /></div>}
        </div>
      )}

      {rows !== null && rows.length > 0 && (
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setF(id)}
              className={cx("shrink-0 rounded-xl px-3.5 py-1.5 text-[12px] font-bold transition", f === id ? "bg-white/75 text-[#0B3445] shadow-sm dark:bg-[#16B8B1]" : "text-slate-500")}>
              {label} <span className="ml-1 opacity-60">{countOf(id)}</span>
            </button>
          ))}
        </div>
      )}

      {rows === null ? (
        <p className="py-10 text-center text-[13px] text-slate-400">Chargement…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#0B3445]/15 py-12 text-center text-[13px] text-slate-400 dark:border-white/10">Aucune candidature dans cette catégorie.</p>
      ) : (
        <ul className="grid gap-3">
          {shown.map((a) => {
            const [label, tone] = ST[a.status] || ST.sent;
            const done = ["accepted", "rejected"].includes(a.status);
            const isOpen = open === a.id;
            return (
              <li key={a.id} className={cx("rounded-2xl border bg-white/75 p-4 transition dark:bg-white/[0.06]",
                a.status === "accepted" ? "border-emerald-300 ring-2 ring-emerald-100 dark:ring-emerald-500/10" : "border-[#0B3445]/10 dark:border-white/10")}>
                <div className="flex flex-wrap items-center gap-3">
                  <Photo src={a.student.avatar_url} name={a.student.name} size={44} round="rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold text-[#0B3445] dark:text-white">{a.student.name}</p>
                    <p className="truncate text-[12px] text-slate-400">{[a.student.program, a.student.level].filter(Boolean).join(" · ") || "Filière non renseignée"}</p>
                    {a.student.email && <a href={`mailto:${a.student.email}`} className="truncate text-[12px] font-semibold text-[#0F9691] hover:underline">{a.student.email}</a>}
                  </div>
                  <div className="text-right">
                    <Tag tone={tone}>{label}</Tag>
                    <p className="mt-1 text-[11px] text-slate-400">Reçue le {fmt(a.created_at)}</p>
                    {a.decided_at && <p className="text-[11px] font-semibold text-slate-500">{a.status === "accepted" ? "Acceptée" : "Refusée"} le {fmt(a.decided_at)}</p>}
                  </div>
                </div>

                {a.cover_letter && (
                  <div className="mt-3">
                    <p className={cx("whitespace-pre-line rounded-xl bg-white/50 p-3 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300", !isOpen && "line-clamp-3")}>{a.cover_letter}</p>
                    {a.cover_letter.length > 180 && <button type="button" onClick={() => setOpen(isOpen ? null : a.id)} className="mt-1 text-[12px] font-semibold text-[#0F9691]">{isOpen ? "Voir moins" : "Lire la suite"}</button>}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {a.cv_url ? <a href={a.cv_url} target="_blank" rel="noreferrer"><Btn size="sm" variant="soft">Voir le CV</Btn></a> : <span className="text-[12px] text-slate-400">Pas de CV</span>}
                  {a.portfolio_slug ? <a href={`/portfolio/${a.portfolio_slug}`} target="_blank" rel="noreferrer"><Btn size="sm" variant="soft">Voir le portfolio</Btn></a> : <span className="text-[12px] text-slate-400">Pas de portfolio</span>}
                </div>

                {(a.via_job_offer || (canWrite && !done)) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#0B3445]/[0.07] pt-3 dark:border-white/10">
                    {a.via_job_offer ? (
                      <span className="text-[12px] text-slate-400">Suivi directement par l'entreprise</span>
                    ) : (
                      <>
                        {a.status !== "shortlisted" && a.status !== "forwarded" && <Btn size="sm" variant="ghost" loading={busy === `${a.id}shortlisted`} onClick={() => act(a, "shortlisted")}>Présélectionner</Btn>}
                        {offer.company && a.status !== "forwarded" && <Btn size="sm" variant="ghost" loading={busy === `${a.id}forwarded`} onClick={() => act(a, "forwarded")}>Transmettre à {offer.company.name}</Btn>}
                        <Btn size="sm" disabled={full || info.closed} loading={busy === `${a.id}accepted`} onClick={() => act(a, "accepted")}>Accepter</Btn>
                        <Btn size="sm" variant="danger" loading={busy === `${a.id}rejected`} onClick={() => act(a, "rejected")}>Refuser</Btn>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

/* ---------------- Modale "Places" ---------------- */
function PlacesModal({ offer, onClose, onSaved, notify }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setV(offer?.places_total ? String(offer.places_total) : ""); }, [offer?.id]);
  if (!offer) return null;

  const save = () => {
    setBusy(true);
    api.put(`/university/opportunities/${offer.id}`, { positions: v ? Number(v) : null })
      .then(onSaved)
      .catch((e) => notify(errOf(e), "err"))
      .finally(() => setBusy(false));
  };

  return (
    <Modal open onClose={onClose} icon={Users} title="Nombre de places" subtitle={offer.title}
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={save} loading={busy}>Enregistrer</Btn></>}>
      <Field label="Étudiants recherchés" hint={`Quand ce nombre d'étudiants est accepté, l'offre est clôturée automatiquement. ${offer.accepted_count} déjà accepté(s). Laissez vide pour ne pas limiter.`}>
        <input type="number" min="1" className={inputCls} value={v} onChange={(e) => setV(e.target.value)} placeholder="6" />
      </Field>
    </Modal>
  );
}

/* ---------------- Carte (pipeline) ---------------- */
function Stats({ o, onCandidates }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300"><Eye size={12} />{o.views_count} vue{o.views_count > 1 ? "s" : ""}</span>
      <button type="button" onClick={onCandidates}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#16B8B1]/10 px-2.5 py-1.5 text-[11.5px] font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20">
        <Users size={12} />{o.applications_count} candidature{o.applications_count > 1 ? "s" : ""}
        {o.new_applications_count > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[10px] text-[#0B3445]">{o.new_applications_count} new</span>}
      </button>
    </div>
  );
}

function OppCard({ o, col, canWrite, setStatus, remove, onCandidates, onPlaces }) {
  const on = o.status === "published";
  const d = daysTo(o.deadline);
  return (
    <article className={cx("overflow-hidden rounded-[18px] border border-t-[3px] border-[#0B3445]/10/80 bg-white/75 transition hover:shadow-[0_18px_40px_-22px_rgba(11,31,51,0.45)] dark:border-white/10 dark:bg-white/[0.06]", col.top)}>
      {o.cover_url && <img src={o.cover_url} alt="" className="h-28 w-full object-cover" />}
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <Photo src={o.company?.logo_url} name={o.company?.name || "Université"} size={44} round="rounded-xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="line-clamp-2 text-[14px] font-bold text-[#0B3445] dark:text-white">{o.title}</p>
              <Tag tone="blue">{LABELS.oppType[o.type] || o.type}</Tag>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-slate-400"><Building2 size={12} />{o.company?.name || "Offre de l'université"}<span className="text-slate-300">#{o.id}</span></p>
          </div>
        </div>
        {o.description && <p className="line-clamp-2 text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">{o.description}</p>}

        {(o.location || o.duration || o.places_total) && (
          <div className="flex flex-wrap gap-1.5">
            {o.location && <Tag tone="slate"><MapPin size={11} className="mr-1" />{o.location}</Tag>}
            {o.duration && <Tag tone="slate"><Clock size={11} className="mr-1" />{o.duration}</Tag>}
            {o.places_total && (
              <Tag tone={o.accepted_count >= o.places_total ? "rose" : "slate"}>
                <Users size={11} className="mr-1" />{o.accepted_count}/{o.places_total} accepté{o.accepted_count > 1 ? "s" : ""}
              </Tag>
            )}
          </div>
        )}
        {o.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {o.skills.slice(0, 3).map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F9691]">{s}</span>)}
            {o.skills.length > 3 && <span className="self-center text-[11px] text-slate-400">+{o.skills.length - 3}</span>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/50 p-3 dark:bg-white/5">
          <Tag tone="slate"><GraduationCap size={11} className="mr-1" />{o.program?.name || "Tous les étudiants"}</Tag>
          {d !== null && on && <Tag tone={d < 0 ? "rose" : d <= 7 ? "amber" : "emerald"}>{d < 0 ? "Échue" : `${d} j restants`}</Tag>}
          {o.attachment_url && <a href={o.attachment_url} target="_blank" rel="noreferrer"><Tag tone="blue"><Paperclip size={11} className="mr-1" />Pièce jointe</Tag></a>}
          {o.external_url && <a href={o.external_url} target="_blank" rel="noreferrer"><Tag tone="blue"><Link2 size={11} className="mr-1" />Lien</Tag></a>}
        </div>
        <Stats o={o} onCandidates={onCandidates} />
        <p className="flex items-center gap-2 text-[12px] text-slate-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10"><CalendarDays size={14} /></span>
          Limite : {o.deadline ? fmt(o.deadline) : "—"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-[#0B3445]/[0.07] px-4 py-2.5 dark:border-white/10">
        {o.job_offer_id && <Link to={`/job-offers/${o.job_offer_id}`}><Btn size="sm" variant="soft">Voir l'offre</Btn></Link>}
        {canWrite && <Btn size="sm" variant="ghost" onClick={() => setStatus(o, on ? "closed" : "published")}>{on ? "Clôturer" : "Republier"}</Btn>}
        {canWrite && <Btn size="sm" variant="ghost" onClick={() => onPlaces(o)}>Places</Btn>}
        {canWrite && <Btn size="sm" variant="danger" className="ml-auto" onClick={() => remove(o)}><Trash2 size={13} /></Btn>}
      </div>
    </article>
  );
}

/* ---------------- Onglet ---------------- */
export default function UniversityOpportunities({ items, filter, view, canWrite, reload, mutate, notify, ask }) {
  const [cand, setCand] = useState(null);
  const [placesFor, setPlacesFor] = useState(null);

  const setStatus = (o, status) => {
    mutate(o.id, { status });
    api.put(`/university/opportunities/${o.id}`, { status }).catch((e) => { notify(errOf(e), "err"); reload(); });
  };
  const remove = (o) => ask({
    title: "Supprimer cette diffusion ?", text: o.title, danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/university/opportunities/${o.id}`).then(reload).catch((e) => notify(errText(e), "err")),
  });
  const closeCand = () => { setCand(null); reload(); };

  return (
    <>
      <Board cols={META.cols} items={items} status={META.status} filter={filter} view={view}
        onDropTo={canWrite ? (o, col) => setStatus(o, col) : undefined}
        renderCard={(o, col) => <OppCard o={o} col={col} canWrite={canWrite} setStatus={setStatus} remove={remove} onCandidates={() => setCand(o)} onPlaces={setPlacesFor} />}
        renderRow={(o) => (
          <ListRow lead={<Photo src={o.cover_url || o.company?.logo_url} name={o.company?.name || "Université"} size={44} round="rounded-xl" />}
            title={o.title} sub={`${o.company?.name || "Offre de l'université"} · ${o.program?.name || "Tous les étudiants"}${o.location ? ` · ${o.location}` : ""}`}
            tags={<><Tag tone={o.status === "published" ? "blue" : "slate"}>{o.status === "published" ? "Diffusée" : "Clôturée"}</Tag><Tag tone="slate">{LABELS.oppType[o.type] || o.type}</Tag></>}
            meta={`Limite : ${o.deadline ? fmt(o.deadline) : "—"}`}
            actions={<>
              <Btn size="sm" variant="soft" onClick={() => setCand(o)}><Users size={13} />{o.applications_count}</Btn>
              {o.job_offer_id && <Link to={`/job-offers/${o.job_offer_id}`}><Btn size="sm" variant="soft">Voir</Btn></Link>}
              {canWrite && <Btn size="sm" variant="ghost" onClick={() => setStatus(o, o.status === "published" ? "closed" : "published")}>{o.status === "published" ? "Clôturer" : "Republier"}</Btn>}
              {canWrite && <Btn size="sm" variant="danger" onClick={() => remove(o)}><Trash2 size={13} /></Btn>}
            </>} />
        )}
        empty={<Empty icon={Megaphone} title="Aucune offre ici" text="Choisissez une offre d'un partenaire ou rédigez la vôtre : vos étudiants sont notifiés." />} />
      <CandidatesModal offer={cand} onClose={closeCand} notify={notify} canWrite={canWrite} />
      <PlacesModal offer={placesFor} onClose={() => setPlacesFor(null)} notify={notify} onSaved={() => { setPlacesFor(null); reload(); }} />
    </>
  );
}