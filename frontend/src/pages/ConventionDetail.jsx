/* Emplacement : src/pages/ConventionDetail.jsx
 * Route : /conventions/:id (ProtectedRoute). Même page pour l'université et l'entreprise :
 * l'université démarre la collaboration, l'entreprise consulte et ajoute ses documents.
 * Refonte design uniquement : mêmes appels API, mêmes rôles, même logique.
 * Succès en écran plein écran, erreurs en modale (plus de toast). */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle, ArrowLeft, Building2, CalendarDays, CheckCircle, Clock3, Download, FileText, FileUp, Flag,
  FolderOpen, GraduationCap, Loader2, Play, ShieldCheck, Trash2, Upload, UserRound, X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useUniConfirm, UniDone } from "../components/university/UniConfirm";
import { CONV_STATUS, Photo, cx, errText, fmt } from "../components/university/uniShared";

const TYPE_LABEL = { internship: "Convention de stage", alternance: "Alternance", tripartite: "Convention tripartite", other: "Convention" };
const DOC_TYPES = { contract: "Contrat", agreement: "Convention", attachment: "Pièce jointe", other: "Autre" };
const DOC_TONE = {
  contract: "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/10 dark:text-blue-300",
  agreement: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  attachment: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  other: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
};
const TABS = [["documents", "Documents", FileText], ["details", "Détails", Building2], ["history", "Historique", Clock3]];

const size = (b) => (b < 1024 ? `${b} o` : b < 1048576 ? `${Math.round(b / 1024)} Ko` : `${(b / 1048576).toFixed(1)} Mo`);

const card = "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(11,34,53,0.04)] dark:border-white/10 dark:bg-[#131E47]";
const fieldCls = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.cv-root,.cv-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes cvFade{from{opacity:0}to{opacity:1}}
@keyframes cvPop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
@keyframes cvRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes cvRing{0%{transform:scale(.7);opacity:.9}100%{transform:scale(1.5);opacity:0}}
@keyframes cvCheck{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.cv-fade{animation:cvFade .2s ease both}
.cv-pop{animation:cvPop .28s cubic-bezier(.2,.8,.2,1) both}
.cv-rise{animation:cvRise .35s ease both}
.cv-ring{animation:cvRing 1.6s ease-out infinite}
.cv-check{stroke-dasharray:30;stroke-dashoffset:30;animation:cvCheck .5s .25s ease forwards}
@media (prefers-reduced-motion:reduce){.cv-fade,.cv-pop,.cv-rise,.cv-ring{animation:none!important}.cv-check{animation:none!important;stroke-dashoffset:0}}
`;

/* ---------- Retours : succès plein écran / erreur en modale ---------- */
function NoticeLayer({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    let t;
    if (notice.type === "success") t = setTimeout(onClose, 2800);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(t); };
  }, [notice, onClose]);

  if (!notice) return null;

  if (notice.type === "success") {
    return createPortal(
      <div role="status" aria-live="polite" className="cv-root cv-fade fixed inset-0 z-[10010] flex items-center justify-center bg-[#0B2235]/95 p-6 backdrop-blur-md" onClick={onClose}>
        <div className="cv-pop flex w-full max-w-md flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span className="cv-ring absolute inset-0 rounded-full bg-[#16B8B1]/25" />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B2235]">
              <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="cv-check" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
          </div>
          <h2 className="mt-8 text-2xl font-bold tracking-tight text-white">{notice.message}</h2>
          <button type="button" onClick={onClose} className="mt-9 inline-flex h-11 min-w-[180px] items-center justify-center rounded-xl bg-[#16B8B1] px-6 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95">Continuer</button>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="cv-root cv-fade fixed inset-0 z-[10010] flex items-center justify-center bg-[#0B2235]/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="cv-pop w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10"><AlertCircle size={26} /></span>
          <h3 className="mt-4 text-[16px] font-bold text-[#0B2235] dark:text-white">Action impossible</h3>
          <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{notice.message}</p>
        </div>
        <div className="flex justify-center px-6 pb-6 pt-5">
          <button type="button" onClick={onClose} className="h-10 min-w-[140px] rounded-xl bg-[#0B2235] px-5 text-[12px] font-bold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235]">Fermer</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Party({ icon: Icon, label, name, sub, src, round }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {src !== undefined
        ? <Photo src={src} name={name} size={44} round={round || "rounded-xl"} />
        : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/10"><Icon size={18} /></span>}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">{label}</p>
        <p className="mt-0.5 truncate text-[13px] font-bold text-[#0B2235] dark:text-white">{name || "—"}</p>
        {sub && <p className="truncate text-[11.5px] font-medium text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

/* ---------- Fenêtre d'ajout de document ---------- */
function UploadModal({ id, onClose, onDone }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState("contract");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async () => {
    if (!file) return setErr("Choisissez un fichier.");
    if (file.size > 10 * 1024 * 1024) return setErr("Le fichier dépasse 10 Mo.");
    setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("type", type); if (notes) fd.append("notes", notes);
      await api.post(`/conventions/${id}/files`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      onDone();
    } catch (e) { setErr(errText(e)); setBusy(false); }
  };

  return createPortal(
    <div className="cv-root fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <button type="button" aria-label="Fermer" onClick={onClose} className="cv-fade absolute inset-0 h-full w-full cursor-default bg-[#0B2235]/70 backdrop-blur-sm" />
      <div role="dialog" aria-modal="true" className="cv-pop relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]">
        <div className="relative flex items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#0B2235] to-[#163650] px-6 py-5">
          <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-2xl" />
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#16B8B1]"><FileUp size={20} /></span>
          <div className="relative min-w-0 flex-1">
            <h3 className="text-[16px] font-bold text-white">Ajouter un document</h3>
            <p className="text-[11px] font-medium text-white/70">Contrat, convention signée ou pièce utile. Visible par les deux parties.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"><X size={17} /></button>
        </div>
        <div className="space-y-4 p-6">
          {err && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{err}</p>}
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-[#16B8B1] hover:bg-teal-50/40 dark:border-white/15 dark:bg-white/5">
            <Upload size={26} className="text-[#0F9691]" />
            <span className="text-[13.5px] font-semibold text-slate-700 dark:text-slate-200">{file ? file.name : "Choisir un fichier"}</span>
            <span className="text-[11.5px] font-medium text-slate-400">{file ? size(file.size) : "PDF, DOC, DOCX, JPG ou PNG · 10 Mo max"}</span>
            <input type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={(e) => { setFile(e.target.files?.[0] || null); setErr(""); }} />
          </label>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold text-slate-700 dark:text-slate-200">Type de document</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={fieldCls}>
              {Object.entries(DOC_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold text-slate-700 dark:text-slate-200">Note <span className="font-normal text-slate-400">(facultatif)</span></label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={cx(fieldCls, "resize-y")} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-white/10 dark:bg-white/5">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-200">Annuler</button>
          <button type="button" onClick={send} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 disabled:opacity-60">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />}Ajouter
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Page ---------- */
export default function ConventionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const show = useCallback((message, type = "success") => setNotice({ message, type }), []);
  const closeNotice = useCallback(() => setNotice(null), []);
  const [confirmNode, ask] = useUniConfirm();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("documents");
  const [upload, setUpload] = useState(false);
  const [started, setStarted] = useState(false);
  const [dlId, setDlId] = useState(null);

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    try { setData((await api.get(`/conventions/${id}`)).data); }
    catch (e) { setData(null); show(errText(e), "error"); }
    finally { setLoading(false); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const c = data?.convention;
  const isUni = data?.party === "university";
  const backTo = isUni ? "/university/collaborations?tab=conventions" : "/resource-offers/browse?tab=universities";

  const progress = useMemo(() => {
    if (!c?.start_date || !c?.end_date) return null;
    const a = new Date(c.start_date).getTime(), b = new Date(c.end_date).getTime(), n = Date.now();
    if (!(b > a)) return null;
    return { pct: Math.max(0, Math.min(100, Math.round(((n - a) / (b - a)) * 100))), left: Math.max(0, Math.ceil((b - n) / 86400000)), before: n < a, after: n > b };
  }, [c]);

  const start = () => ask({
    title: "Démarrer la collaboration ?",
    text: `${data.company?.name} et ${data.student?.name} seront notifiés. La convention passera en cours.`,
    confirmLabel: "Démarrer la collaboration",
    onYes: () => api.post(`/conventions/${id}/start`).then(() => { setStarted(true); load(true); }).catch((e) => show(errText(e), "error")),
  });

  const download = async (d) => {
    setDlId(d.id);
    try {
      const res = await api.get(`/conventions/${id}/files/${d.id}/download`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = d.name; document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) { show("Téléchargement impossible.", "error"); }
    finally { setDlId(null); }
  };

  const remove = (d) => ask({
    title: "Supprimer ce document ?", text: d.name, danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/conventions/${id}/files/${d.id}`).then(() => { load(true); show("Document supprimé.", "success"); }).catch((e) => show(errText(e), "error")),
  });

  if (loading) {
    return (
      <AppShell>
        <style>{STYLES}</style>
        <div className="cv-root flex min-h-screen items-center justify-center"><Loader2 className="animate-spin text-[#16B8B1]" size={30} /></div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <style>{STYLES}</style>
        <div className="cv-root flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/10"><Flag size={26} /></span>
          <h1 className="mt-4 text-xl font-bold text-[#0B2235] dark:text-white">Convention introuvable</h1>
          <p className="mt-2 text-sm font-medium text-slate-500">Elle est indisponible ou vous n'y avez pas accès.</p>
          <button onClick={() => navigate(-1)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B2235] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#163650] dark:bg-[#16B8B1] dark:text-[#0B2235]"><ArrowLeft size={16} />Retour</button>
        </div>
        <NoticeLayer notice={notice} onClose={closeNotice} />
      </AppShell>
    );
  }

  const [stLabel, stCls] = CONV_STATUS[c.status] || CONV_STATUS.draft;
  const running = !!c.started_at;
  const nextStep = running
    ? (c.end_date ? `Fin prévue le ${fmt(c.end_date)}` : "Collaboration en cours")
    : isUni ? "Vérifier les documents puis démarrer la collaboration" : "En attente du démarrage par l'université";
  const phaseTone = running
    ? "border-teal-200 bg-teal-50 text-teal-800 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]"
    : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300";

  const history = [
    { label: "Convention créée", date: c.created_at, tone: "bg-[#16B8B1]" },
    ...(c.started_at ? [{ label: "Collaboration démarrée", date: c.started_at, tone: "bg-[#3478E8]" }] : []),
    ...data.documents.slice().reverse().map((d) => ({ label: `${d.party === "company" ? "Entreprise" : "Université"} : ${d.name}`, date: d.created_at, tone: "bg-slate-300" })),
  ];

  return (
    <AppShell>
      <style>{STYLES}</style>
      <main className="cv-root min-h-screen bg-[#F3F6FC] px-3 pb-10 pt-5 dark:bg-transparent sm:px-5 lg:px-8">
        <div className="mx-auto max-w-[1350px]">
          <Link to={backTo} className="mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] dark:border-white/10 dark:bg-[#131E47] dark:text-slate-300">
            <ArrowLeft size={15} />{isUni ? "Toutes les conventions" : "Ressources des universités"}
          </Link>

          {/* En-tête compact */}
          <section className={cx(card, "relative mb-5 overflow-hidden p-5 sm:p-6")}>
            <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#16B8B1] to-[#3478E8]" />
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold", phaseTone)}>
                    {running ? <CheckCircle size={12} /> : <Clock3 size={12} />}{running ? "En cours" : "En préparation"}
                  </span>
                  <span className={cx("rounded-full px-3 py-1.5 text-[11px] font-semibold", stCls)}>{stLabel}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"><GraduationCap size={12} />{TYPE_LABEL[c.type] || "Convention"}</span>
                </div>
                <h1 className="break-words text-xl font-bold tracking-tight text-[#0B2235] dark:text-white sm:text-2xl">{c.title}</h1>
                <p className="mt-2 max-w-2xl text-xs font-medium leading-6 text-slate-500 dark:text-slate-400">
                  {running ? "La collaboration est lancée entre l'université, l'entreprise et l'étudiant."
                    : "La convention est en cours de préparation : les deux parties peuvent y déposer leurs documents."}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 xl:max-w-[340px] xl:justify-end">
                {data.can_start && (
                  <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-3 text-xs font-bold text-[#0B2235] shadow-sm transition hover:bg-[#1ACBC3] active:scale-95">
                    <Play size={15} />Démarrer la collaboration
                  </button>
                )}
                {!isUni && !running && (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                    <Clock3 size={14} />Seule l'université peut démarrer
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Les trois parties */}
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className={cx(card, "p-4")}><Party icon={GraduationCap} label="Université" name={data.university?.name} sub={data.university?.city} src={data.university?.logo_url} /></div>
            <div className={cx(card, "p-4")}><Party icon={Building2} label="Entreprise d'accueil" name={data.company?.name} sub={data.company?.sector || data.company?.city} src={data.company?.logo_url} /></div>
            <div className={cx(card, "p-4")}><Party icon={UserRound} label="Étudiant" name={data.student?.name} sub={[data.student?.program, data.student?.level].filter(Boolean).join(" · ")} src={data.student?.avatar_url} round="rounded-full" /></div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0 space-y-5">
              {running && progress && (
                <section className={cx(card, "p-5 sm:p-6")}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#0B2235] dark:text-white">Progression de la collaboration</h2>
                      <p className="mt-1 text-xs font-medium text-slate-500">Démarrée le {fmt(c.started_at)}</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]"><Clock3 size={13} />{progress.before ? "Pas encore commencée" : progress.after ? "Période échue" : `${progress.left} jours restants`}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#3478E8] to-[#16B8B1] transition-all duration-700" style={{ width: `${Math.max(progress.pct, 2)}%` }} /></div>
                  <div className="mt-3 flex justify-between text-[11px] font-medium text-slate-400"><span>{fmt(c.start_date)}</span><span className="font-bold text-[#0F9691] dark:text-[#16B8B1]">{progress.pct}% écoulé</span><span>{fmt(c.end_date)}</span></div>
                </section>
              )}

              <section className={cx(card, "overflow-hidden")}>
                <div className="flex overflow-x-auto border-b border-slate-200 px-2 dark:border-white/10 sm:px-3">
                  {TABS.map(([k, l, I]) => (
                    <button key={k} type="button" onClick={() => setTab(k)}
                      className={cx("relative inline-flex shrink-0 items-center gap-2 px-4 py-4 text-xs font-semibold transition", tab === k ? "text-[#0B2235] dark:text-[#16B8B1]" : "text-slate-500 hover:text-slate-800 dark:text-slate-400")}>
                      <I size={15} />{l}{k === "documents" && <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-bold dark:bg-white/10">{data.documents.length}</span>}
                      {tab === k && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#16B8B1]" />}
                    </button>
                  ))}
                </div>

                {tab === "documents" && (
                  <div className="cv-rise p-4 sm:p-6">
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-base font-bold text-[#0B2235] dark:text-white">Contrats et documents</h2>
                        <p className="mt-1 text-xs font-medium text-slate-500">L'université et l'entreprise déposent ici leurs contrats. Chacun voit les documents de l'autre.</p>
                      </div>
                      {data.can_upload && (
                        <button type="button" onClick={() => setUpload(true)} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-3 text-xs font-bold text-[#0B2235] shadow-sm transition hover:bg-[#1ACBC3] active:scale-95"><FolderOpen size={15} />Ajouter un document</button>
                      )}
                    </div>

                    {data.documents.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center dark:border-white/15 dark:bg-[#0A1230]">
                        <FolderOpen size={30} className="mx-auto text-slate-400" />
                        <h3 className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Aucun document</h3>
                        <p className="mt-1 text-xs font-medium text-slate-500">Ajoutez le contrat ou la convention signée pour commencer.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {data.documents.map((d, i) => (
                          <article key={d.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} className="cv-rise flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-[#16B8B1]/50 hover:shadow-[0_10px_24px_-16px_rgba(11,34,53,0.3)] sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#0A1230]">
                            <div className="flex min-w-0 flex-1 items-center gap-4">
                              <span className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", d.party === "company" ? "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/10" : "bg-teal-50 text-teal-600 dark:bg-[#16B8B1]/10")}>
                                {d.type === "contract" || d.type === "agreement" ? <ShieldCheck size={24} /> : <FileText size={24} />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate text-sm font-bold text-[#0B2235] dark:text-white">{d.name}</h3>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-slate-500">
                                  <span>{size(d.size)}</span>
                                  <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} />{fmt(d.created_at)}</span>
                                  <span className={cx("rounded-md px-2 py-0.5 text-[10px] font-semibold", DOC_TONE[d.type] || DOC_TONE.other)}>{DOC_TYPES[d.type] || "Document"}</span>
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">{d.party === "company" ? "Entreprise" : "Université"}{d.uploader ? ` · ${d.uploader}` : ""}</span>
                                </div>
                                {d.notes && <p className="mt-1.5 text-xs italic text-slate-500">« {d.notes} »</p>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {d.can_delete && <button type="button" onClick={() => remove(d)} aria-label="Supprimer" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>}
                              <button type="button" onClick={() => download(d)} disabled={dlId === d.id}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E8F8F7] px-4 py-2.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1] hover:text-[#0B2235] disabled:opacity-60 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
                                {dlId === d.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={15} />}Télécharger
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === "details" && (
                  <div className="cv-rise grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                    {[["Type", TYPE_LABEL[c.type]], ["Statut du document", stLabel], ["Début", fmt(c.start_date)], ["Fin", fmt(c.end_date)],
                      ["Tuteur académique", c.academic_tutor || "Non renseigné"], ["Tuteur en entreprise", c.company_tutor || "Non renseigné"]].map(([k, v]) => (
                      <div key={k} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/5">
                        <p className="text-[11px] font-semibold text-slate-400">{k}</p>
                        <p className="mt-1.5 text-sm font-bold text-[#0B2235] dark:text-slate-200">{v}</p>
                      </div>
                    ))}
                    {c.notes && <div className="sm:col-span-2"><p className="text-[11px] font-semibold text-slate-400">Notes</p><p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">{c.notes}</p></div>}
                  </div>
                )}

                {tab === "history" && (
                  <div className="cv-rise p-5 sm:p-6">
                    <div className="space-y-6 border-l-2 border-slate-100 pl-5 dark:border-white/10">
                      {history.map((h, i) => (
                        <div key={i} className="relative">
                          <span className={cx("absolute -left-[26px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white dark:ring-[#131E47]", h.tone)} />
                          <p className="text-sm font-semibold text-[#0B2235] dark:text-white">{h.label}</p>
                          <p className="mt-1 text-xs font-medium text-slate-500">{fmt(h.date)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            <aside className="space-y-4">
              <section className={cx(card, "p-5")}>
                <h2 className="text-sm font-bold text-[#0B2235] dark:text-white">Prochaine étape</h2>
                <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/70 p-4 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10"><p className="text-xs font-semibold leading-5 text-teal-800 dark:text-[#16B8B1]">{nextStep}</p></div>
              </section>
              <section className={cx(card, "space-y-4 p-5")}>
                <h2 className="text-sm font-bold text-[#0B2235] dark:text-white">Période</h2>
                {[["Début prévu", c.start_date], ["Fin prévue", c.end_date], ...(c.started_at ? [["Démarrée le", c.started_at]] : [])].map(([k, v]) => (
                  <div key={k} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/10"><CalendarDays size={14} /></span>
                    <div><p className="text-[11px] font-semibold text-slate-400">{k}</p><p className="mt-0.5 text-sm font-bold text-[#0B2235] dark:text-white">{fmt(v)}</p></div>
                  </div>
                ))}
              </section>
            </aside>
          </div>
        </div>
      </main>

      {upload && <UploadModal id={id} onClose={() => setUpload(false)} onDone={() => { setUpload(false); load(true); show("Document ajouté", "success"); }} />}
      {confirmNode}
      <UniDone open={started} title="Collaboration démarrée !" text="La convention est maintenant en cours. L'entreprise et l'étudiant ont été notifiés." onClose={() => setStarted(false)} closeLabel="Continuer" />
      <NoticeLayer notice={notice} onClose={closeNotice} />
    </AppShell>
  );
}