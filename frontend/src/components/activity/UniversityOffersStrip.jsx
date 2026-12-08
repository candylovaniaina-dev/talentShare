import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  ArrowRight, Building2, CalendarDays, Check, Clock, Copy, ExternalLink, FileText, Globe, GraduationCap,
  Loader2, Mail, MapPin, Paperclip, Printer, Users, X,
} from "lucide-react";
import api from "../../services/api";
import { Avatar, fileUrl } from "./shared";
import SuccessFlash from "../ui/SuccessFlash";

/* Emplacement : src/components/activity/UniversityOffersStrip.jsx
 * Props : offers, profile ({ has_cv, portfolio_slug }), focusId, onOpenJobOffer(id), onChanged() */

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
const cx = (...a) => a.filter(Boolean).join(" ");
const img = (p) => (!p ? null : /^https?:/.test(p) ? p : fileUrl(p));
const TYPE = { stage: "Stage", alternance: "Alternance", premier_emploi: "Premier emploi", autre: "Opportunité" };
const STEPS = ["Envoyée", "Consultée", "Présélectionnée", "Décision"];
const STEP_OF = { sent: 1, viewed: 2, shortlisted: 3, forwarded: 3, interview: 3, accepted: 4, rejected: 4 };

const STATUS = {
  sent: { title: "Candidature envoyée", tone: "amber", hint: "L'université n'a pas encore ouvert votre dossier. Vous serez notifié(e) dès qu'il sera consulté." },
  viewed: { title: "Dossier consulté", tone: "blue", hint: "L'université a ouvert votre candidature. Une présélection ou une décision devrait suivre." },
  shortlisted: { title: "Vous êtes présélectionné(e)", tone: "teal", hint: "Votre profil fait partie des candidatures retenues. Restez disponible pour la suite." },
  forwarded: { title: "Profil transmis à l'entreprise", tone: "teal", hint: "L'université a recommandé votre profil à l'entreprise partenaire." },
  interview: { title: "Entretien en cours", tone: "teal", hint: "Un entretien est prévu ou en cours de planification." },
  accepted: { title: "Félicitations, vous êtes accepté(e) !", tone: "emerald", hint: "Votre candidature est validée. Consultez votre résumé pour les prochaines étapes." },
  rejected: { title: "Candidature non retenue", tone: "rose", hint: "Cette fois, votre candidature n'a pas été retenue. D'autres offres de votre université vous attendent." },
};
const TONE = {
  amber: "from-amber-50 to-white text-amber-900 ring-amber-200 dark:from-amber-500/10 dark:to-transparent dark:text-amber-200 dark:ring-amber-500/20",
  blue: "from-blue-50 to-white text-blue-900 ring-blue-200 dark:from-blue-500/10 dark:to-transparent dark:text-blue-200 dark:ring-blue-500/20",
  teal: "from-[#16B8B1]/10 to-white text-[#0B4F52] ring-[#16B8B1]/30 dark:from-[#16B8B1]/10 dark:to-transparent dark:text-[#7BE9D3] dark:ring-[#16B8B1]/20",
  emerald: "from-emerald-50 to-white text-emerald-900 ring-emerald-300 dark:from-emerald-500/10 dark:to-transparent dark:text-emerald-200 dark:ring-emerald-500/30",
  rose: "from-rose-50 to-white text-rose-900 ring-rose-200 dark:from-rose-500/10 dark:to-transparent dark:text-rose-200 dark:ring-rose-500/20",
};
const PILL = {
  amber: "bg-amber-100 text-amber-800", blue: "bg-blue-100 text-blue-800", teal: "bg-[#16B8B1]/15 text-[#0F9691]",
  emerald: "bg-emerald-100 text-emerald-800", rose: "bg-rose-100 text-rose-800",
};

const daysLeft = (d) => {
  if (!d) return null;
  const t = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  const n = new Date(); n.setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
};
const dlText = (dl) => (dl === null ? "Sans date limite" : dl < 0 ? "Clôturée" : dl === 0 ? "Dernier jour" : dl === 1 ? "Demain" : `${dl} jours restants`);
const fmt = (d) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "");
const fmtLong = (d) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—");
const isClosed = (o) => !!o.is_closed || (daysLeft(o.deadline) !== null && daysLeft(o.deadline) < 0);
const isAccepted = (o) => o.my_application?.status === "accepted" && !o.my_application?.via_job_offer;
const refOf = (o) => `UNI-${String(o.id).padStart(3, "0")}-${String(o.my_application?.id || 0).padStart(4, "0")}`;
const href = (u) => (/^https?:/.test(u) ? u : `https://${u}`);
const safeGet = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

const CSS = `
@keyframes uo-pop { 0% { opacity:0; transform: translateY(14px) scale(.97) } 100% { opacity:1; transform:none } }
@keyframes uo-fade { from { opacity:0 } to { opacity:1 } }
@keyframes uo-fall { 0% { transform: translateY(-10vh) rotate(0); opacity:0 } 10% { opacity:1 } 100% { transform: translateY(70vh) rotate(540deg); opacity:0 } }
@keyframes uo-check { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
.uo-pop { animation: uo-pop .32s cubic-bezier(.22,1,.36,1) both }
.uo-fade { animation: uo-fade .25s ease-out both }
.uo-confetti { position:absolute; top:0; width:8px; height:14px; border-radius:2px; animation: uo-fall linear infinite }
.uo-check path { stroke-dasharray: 30; animation: uo-check .6s .25s ease-out both }
@media (prefers-reduced-motion: reduce) { .uo-pop,.uo-fade,.uo-confetti,.uo-check path { animation:none } .uo-check path { stroke-dasharray:none } }
@media print {
  body > *:not(.ts-print-root) { display:none !important }
  .ts-print-root { position:static !important; overflow:visible !important; background:#fff !important }
  .ts-noprint { display:none !important }
}
`;

/* ---------------- Briques ---------------- */
function Timeline({ status, app }) {
  const cur = STEP_OF[status] || 1;
  const dates = { 1: app?.created_at, 4: app?.decided_at };
  return (
    <div className="flex items-start">
      {STEPS.map((s, i) => {
        const n = i + 1, done = n <= cur, last = i === STEPS.length - 1, now = n === cur && status !== "accepted" && status !== "rejected";
        const bad = status === "rejected" && n === 4;
        const label = n === 4 ? (status === "rejected" ? "Non retenu" : status === "accepted" ? "Acceptée" : "Décision") : s;
        return (
          <React.Fragment key={s}>
            <div className="flex min-w-0 flex-1 flex-col items-center">
              <span className={cx("relative flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-500",
                bad ? "bg-rose-500 text-white" : done ? "bg-[#16B8B1] text-[#0B1F33]" : "border border-[#0B3445]/10 text-slate-400 dark:border-white/10")}>
                {now && <span className="absolute inset-0 animate-ping rounded-full bg-[#16B8B1]/40" />}
                <span className="relative">{bad ? <X size={14} /> : done ? <Check size={14} strokeWidth={3} /> : n}</span>
              </span>
              <span className={cx("mt-2 text-center text-[11px] font-semibold", done ? "text-[#0B3445] dark:text-white" : "text-slate-400")}>{label}</span>
              <span className="text-[10px] font-medium text-slate-400">{done && dates[n] ? fmt(dates[n]) : ""}</span>
            </div>
            {!last && <div className={cx("mt-[17px] h-0.5 flex-1 rounded-full transition-all duration-700", n < cur ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10")} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function StatusBanner({ status }) {
  const m = STATUS[status] || STATUS.sent;
  return (
    <div className={cx("rounded-2xl bg-gradient-to-br p-4 ring-1", TONE[m.tone])}>
      <p className="text-sm font-semibold">{m.title}</p>
      <p className="mt-1 text-xs leading-relaxed opacity-90">{m.hint}</p>
    </div>
  );
}

function Tile({ icon: I, label, value, sub }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white/55 p-3 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-white/10 dark:text-[#16B8B1]"><I size={16} /></span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <p className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{value}</p>
        {sub && <p className="text-[11px] font-medium text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

function PlacesBar({ o }) {
  if (!o.places_total) return null;
  const pct = Math.min(100, Math.round((o.accepted_count / o.places_total) * 100));
  return (
    <div className="rounded-2xl border border-[#0B3445]/10 p-4 dark:border-white/10">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold">
        <span className="text-[#0B3445] dark:text-white">Places pourvues</span>
        <span className={o.is_closed ? "text-slate-500" : "text-[#0F9691] dark:text-[#16B8B1]"}>{o.accepted_count} / {o.places_total}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
        <div className={cx("h-full rounded-full transition-all duration-700", pct >= 100 ? "bg-slate-400" : pct >= 70 ? "bg-amber-400" : "bg-[#16B8B1]")} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[11.5px] font-medium text-slate-500">
        {o.is_closed ? "Offre clôturée : toutes les places sont pourvues." : `${o.places_left} place${o.places_left > 1 ? "s" : ""} encore disponible${o.places_left > 1 ? "s" : ""}.`}
      </p>
    </div>
  );
}

const QUICK = [
  "Très motivé(e) par cette opportunité, je suis disponible rapidement.",
  "Mon parcours correspond aux compétences recherchées dans votre offre.",
  "Je reste à votre disposition pour un échange ou un entretien.",
];

function ApplyForm({ letter, setLetter, profile }) {
  const parts = [letter.trim().length > 0, !!profile?.has_cv, !!profile?.portfolio_slug];
  const pct = Math.round((parts.filter(Boolean).length / parts.length) * 100);
  const doc = (ok, label, missing) => (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
      ok ? "bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#16B8B1]" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300")}>
      {ok ? <Check size={12} strokeWidth={3} /> : <X size={12} />}{ok ? label : missing}
    </span>
  );
  return (
    <div className="uo-fade space-y-4 rounded-2xl bg-white/55 p-4 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#0B3445] dark:text-white">
          <span>Dossier complet à {pct} %</span><span className="text-slate-400">{letter.length}/3000</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white dark:bg-white/10"><div className="h-full rounded-full bg-[#16B8B1] transition-all duration-500" style={{ width: `${pct}%` }} /></div>
      </div>

      <div>
        <label htmlFor="uo-letter" className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[#0B3445] dark:text-white">
          Message d'accompagnement <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10">Facultatif</span>
        </label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setLetter((l) => (l ? `${l.trim()} ${q}` : q).slice(0, 3000))}
              className="rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-[#0F9691] shadow-sm transition hover:bg-[#16B8B1] hover:text-[#0B1F33] dark:bg-white/10 dark:text-[#16B8B1]">
              + {q.split(",")[0].split(".")[0]}
            </button>
          ))}
        </div>
        <textarea id="uo-letter" rows={5} value={letter} onChange={(e) => setLetter(e.target.value)} maxLength={3000}
          placeholder="Présentez rapidement votre motivation et vos disponibilités…"
          className="w-full resize-y rounded-xl border border-transparent bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/10 dark:bg-[#0B3445] dark:text-white" />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-slate-500">Joints automatiquement à votre candidature</p>
        <div className="flex flex-wrap gap-2">
          {doc(!!profile?.has_cv, "CV du profil", "Aucun CV sur votre profil")}
          {doc(!!profile?.portfolio_slug, "Portfolio public", "Aucun portfolio")}
        </div>
        {(!profile?.has_cv || !profile?.portfolio_slug) && (
          <p className="mt-2 text-xs text-slate-500">Complétez votre <Link to="/profile" className="font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">profil</Link> pour maximiser vos chances.</p>
        )}
      </div>
    </div>
  );
}

/* ---------------- Modale de détail ---------------- */
function DetailModal({ o, profile, onClose, onOpenJobOffer, onDone, onSummary }) {
  const mine = o.my_application;
  const [mode, setMode] = useState("view");
  const [tab, setTab] = useState(mine ? "mine" : "overview");
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => { api.get(`/student/university-opportunities/${o.id}`).catch(() => {}); }, [o.id]);

  const dl = daysLeft(o.deadline);
  const closed = isClosed(o);
  const canWithdraw = mine && !mine.via_job_offer && ["sent", "viewed", "shortlisted"].includes(mine.status);
  const meta = STATUS[mine?.status];

  const apply = async () => {
    setBusy(true); setErr(null);
    try {
      await api.post(`/student/university-opportunities/${o.id}/apply`, { cover_letter: letter.trim() || null });
      onDone({ title: "Candidature envoyée", message: `Votre candidature pour « ${o.title} » a bien été transmise à ${o.university}. Vous serez notifié(e) de chaque étape.` });
    } catch (e) {
      setErr(Object.values(e.response?.data?.errors || {})?.[0]?.[0] || e.response?.data?.message || "Impossible d'envoyer la candidature.");
      setBusy(false);
    }
  };
  const withdraw = async () => {
    setBusy(true); setErr(null);
    try {
      await api.delete(`/student/university-opportunities/${o.id}/apply`);
      onDone({ title: "Candidature retirée", message: `Votre candidature pour « ${o.title} » a été retirée.` });
    } catch (e) {
      setErr(e.response?.data?.message || "Impossible de retirer la candidature.");
      setBusy(false);
    }
  };

  const chip = "inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#526B83] ring-1 ring-white/80 transition hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";
  const primary = "inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-5 py-2.5 text-[12.5px] font-bold text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95";
  const tabBtn = (id, label) => (
    <button type="button" onClick={() => setTab(id)}
      className={cx("flex-1 rounded-xl px-4 py-2 text-[12.5px] font-semibold transition", tab === id ? "bg-white text-[#0B1F33] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500")}>{label}</button>
  );

  return createPortal(
    <div className={`${FONT} fixed inset-0 z-[10040] flex items-center justify-center p-4`} role="dialog" aria-modal="true" aria-label={o.title}>
      <style>{CSS}</style>
      <button type="button" aria-label="Fermer" onClick={onClose} className="uo-fade absolute inset-0 cursor-default bg-[#0B3445]/35 backdrop-blur-md" />
      <div className="uo-pop relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[30px] bg-white/90 shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white backdrop-blur-2xl dark:bg-[#0E2038]/95 dark:ring-white/10">
        <div className="relative shrink-0 overflow-hidden border-b border-[#0B3445]/[0.07] bg-gradient-to-br from-[#A8EDE8]/55 via-white/50 to-[#BBDFFF]/55 text-[#0B3445] dark:border-white/10 dark:from-white/5 dark:to-white/5 dark:text-white">
          {o.cover_url && <img src={o.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />}
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/95 via-white/55 to-transparent dark:from-[#0E2038]/95 dark:via-[#0E2038]/50" />
          <div className={cx("relative flex items-start gap-3 px-6 py-5", o.cover_url && "pt-16")}>
            <Avatar src={img(o.university_logo)} name={o.university} size={44} rounded="rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-[#0F9691]">{TYPE[o.type] || "Opportunité"} · votre université</p>
              <h2 className="mt-0.5 text-base font-extrabold leading-snug text-[#0B3445] dark:text-white">{o.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{o.university}</span>
                {mine && meta && <span className={cx("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", PILL[meta.tone])}>{mine.status === "accepted" ? "Acceptée" : mine.status === "rejected" ? "Non retenue" : "Candidature en cours"}</span>}
                {o.is_closed && <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-white/90">Offre clôturée</span>}
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3445]/5 text-[#0B3445] transition hover:bg-[#0B3445]/10 dark:bg-white/10 dark:text-white"><X size={16} /></button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {mine && (
            <div className="flex gap-1 rounded-2xl bg-white/60 p-1 dark:bg-white/5">{tabBtn("mine", "Ma candidature")}{tabBtn("overview", "Détails de l'offre")}</div>
          )}

          {tab === "mine" && mine ? (
            <div key="mine" className="uo-fade space-y-4">
              <StatusBanner status={mine.status} />
              <div className="rounded-2xl border border-[#0B3445]/10 p-4 dark:border-white/10"><Timeline status={mine.status} app={mine} /></div>

              {mine.status === "rejected" && mine.note && (
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
                  <p className="mb-1 text-[11px] font-semibold text-slate-400">Message de l'université</p>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300">{mine.note}</p>
                </div>
              )}

              {!mine.via_job_offer && (
                <div className="space-y-3 rounded-2xl border border-[#0B3445]/10 p-4 dark:border-white/10">
                  <p className="text-xs font-semibold text-[#0B3445] dark:text-white">Ce que vous avez envoyé</p>
                  <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">{mine.cover_letter || "Aucun message d'accompagnement."}</p>
                  <div className="flex flex-wrap gap-2">
                    {mine.cv_url ? <a href={mine.cv_url} target="_blank" rel="noreferrer" className={chip}><FileText size={13} />Mon CV</a> : <span className={chip}>Pas de CV joint</span>}
                    {profile?.portfolio_slug ? <a href={`/portfolio/${profile.portfolio_slug}`} target="_blank" rel="noreferrer" className={chip}><Globe size={13} />Mon portfolio</a> : <span className={chip}>Pas de portfolio</span>}
                  </div>
                </div>
              )}
              {mine.via_job_offer && <p className="text-xs text-slate-400">Cette candidature est suivie directement par l'entreprise : retrouvez-la dans « Suivi de votre activité ».</p>}

              {isAccepted(o) && (
                <button type="button" onClick={() => onSummary(o)}
                  className="group flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#16B8B1] to-[#7BE9D3] px-5 py-4 text-left text-[#0B1F33] shadow-lg shadow-[#16B8B1]/30 transition hover:-translate-y-0.5">
                  <span><span className="block text-sm font-semibold">Voir mon résumé d'acceptation</span><span className="text-xs font-medium opacity-80">Récapitulatif complet, contact et prochaines étapes</span></span>
                  <ArrowRight size={18} className="transition group-hover:translate-x-1" />
                </button>
              )}
            </div>
          ) : (
            <div key="overview" className="uo-fade space-y-5">
              {o.company?.name && (
                <div className="flex items-center gap-3 rounded-2xl bg-white/55 p-3 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
                  <Avatar src={img(o.company.logo_path)} name={o.company.name} size={38} rounded="rounded-xl" fit="contain" />
                  <div><p className="text-[11px] text-slate-400">Entreprise partenaire</p><p className="text-[13px] font-semibold text-[#0B3445] dark:text-white">{o.company.name}</p></div>
                </div>
              )}

              {o.description ? <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">{o.description}</p> : <p className="text-[13px] text-slate-400">Aucune description fournie.</p>}

              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                {o.location && <Tile icon={MapPin} label="Lieu" value={o.location} />}
                {o.duration && <Tile icon={Clock} label="Durée" value={o.duration} />}
                <Tile icon={CalendarDays} label="Échéance" value={o.deadline ? fmt(o.deadline) : "Sans limite"} sub={o.deadline ? dlText(dl) : null} />
                {o.places_total && <Tile icon={Users} label="Places" value={o.is_closed ? "Complet" : `${o.places_left} restante${o.places_left > 1 ? "s" : ""}`} sub={`sur ${o.places_total}`} />}
              </div>

              <PlacesBar o={o} />

              {o.skills?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#0B3445] dark:text-white">Compétences recherchées</p>
                  <div className="flex flex-wrap gap-1.5">{o.skills.map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-xs font-semibold text-[#0F9691] dark:text-[#16B8B1]">{s}</span>)}</div>
                </div>
              )}

              {(o.attachment_url || o.external_url || o.contact_email) && (
                <div className="flex flex-wrap gap-2">
                  {o.attachment_url && <a href={o.attachment_url} target="_blank" rel="noreferrer" className={chip}><Paperclip size={13} />{o.attachment_name || "Document joint"}</a>}
                  {o.external_url && <a href={o.external_url} target="_blank" rel="noreferrer" className={chip}><ExternalLink size={13} />Lien</a>}
                  {o.contact_email && <a href={`mailto:${o.contact_email}`} className={chip}><Mail size={13} />{o.contact_email}</a>}
                </div>
              )}

              {mode === "apply" && <ApplyForm letter={letter} setLetter={setLetter} profile={profile} />}
            </div>
          )}

          {err && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-[12.5px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{err}</p>}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#0B3445]/[0.07] bg-white/50 px-6 py-3.5 dark:border-white/5 dark:bg-white/5">
          <button type="button" onClick={onClose} className="rounded-xl border border-[#0B3445]/10 px-4 py-2 text-[12.5px] font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300">Fermer</button>
          {canWithdraw && (
            <button type="button" onClick={withdraw} disabled={busy} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:hover:bg-rose-500/10">
              {busy && <Loader2 size={13} className="animate-spin" />}Retirer ma candidature
            </button>
          )}
          {isAccepted(o) && <button type="button" onClick={() => onSummary(o)} className={primary}>Voir mon résumé <ArrowRight size={14} /></button>}
          {!mine && !closed && o.job_offer_id && <button type="button" onClick={() => { onClose(); onOpenJobOffer?.(o.job_offer_id); }} className={primary}>Postuler <ArrowRight size={14} /></button>}
          {!mine && !closed && !o.job_offer_id && mode === "view" && <button type="button" onClick={() => { setTab("overview"); setMode("apply"); }} className={primary}>Postuler <ArrowRight size={14} /></button>}
          {mode === "apply" && (
            <>
              <button type="button" onClick={() => setMode("view")} disabled={busy} className="rounded-xl px-4 py-2 text-[12.5px] font-semibold text-slate-500">Annuler</button>
              <button type="button" onClick={apply} disabled={busy} className={cx(primary, "disabled:opacity-60")}>{busy && <Loader2 size={13} className="animate-spin" />}Envoyer ma candidature</button>
            </>
          )}
          {closed && !mine && <span className="self-center text-[12.5px] font-semibold text-rose-500">{o.is_closed ? "Offre clôturée" : "Candidatures closes"}</span>}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Page de résumé d'acceptation ---------------- */
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 4.7 + 3) % 100}%`, delay: `${(i % 7) * 0.35}s`, dur: `${3.2 + (i % 5) * 0.6}s`,
  color: ["#16B8B1", "#7BE9D3", "#F5C451", "#3478E8", "#fff"][i % 5],
}));

function AcceptanceSummary({ o, profile, onClose }) {
  const mine = o.my_application || {};
  const ref = refOf(o);
  const todoKey = `ts_uo_todo_${mine.id}`;
  const [done, setDone] = useState(() => safeGet(todoKey, []));
  const [copied, setCopied] = useState(false);

  useEffect(() => { safeSet(todoKey, done); }, [done, todoKey]);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);

  const todos = useMemo(() => [
    { id: "contact", label: o.contact_email ? `Écrire à ${o.university} (${o.contact_email}) pour confirmer votre place` : `Contacter ${o.university} pour confirmer votre place` },
    ...(o.attachment_url ? [{ id: "doc", label: `Lire le document joint : ${o.attachment_name || "fiche de l'offre"}`, href: o.attachment_url }] : []),
    { id: "dates", label: "Confirmer les dates, le lieu et les modalités pratiques" },
    { id: "docs", label: "Garder votre CV et votre portfolio à jour" },
  ], [o]);
  const pct = Math.round((todos.filter((t) => done.includes(t.id)).length / todos.length) * 100);
  const toggle = (id) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const copy = async () => { try { await navigator.clipboard.writeText(ref); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ } };

  const rows = [
    ["Offre", o.title], ["Type", TYPE[o.type] || "Opportunité"], ["Établissement", o.university],
    o.company?.name && ["Entreprise partenaire", o.company.name],
    o.location && ["Lieu", o.location], o.duration && ["Durée", o.duration],
    o.places_total && ["Places", `${o.accepted_count} / ${o.places_total} pourvues`],
    ["Candidature envoyée le", fmtLong(mine.created_at)],
    ["Acceptée le", fmtLong(mine.decided_at || mine.created_at)],
  ].filter(Boolean);
  const info = o.university_info || {};
  const card = "rounded-[26px] bg-white/70 p-5 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_22px_48px_-28px_rgba(11,52,69,0.34)] backdrop-blur-xl dark:bg-[#102242]/60 dark:ring-white/10";

  return createPortal(
    <div className={`ts-print-root ${FONT} fixed inset-0 z-[10050] overflow-y-auto bg-gradient-to-br from-[#EAF8FF] via-[#D7F2F7] to-[#D3E6FF] dark:from-[#071826] dark:via-[#0B3445] dark:to-[#12294D]`} role="dialog" aria-modal="true" aria-label="Résumé d'acceptation">
      <style>{CSS}</style>

      <div className="relative overflow-hidden bg-gradient-to-br from-[#A8EDE8]/70 via-white/40 to-[#E4DCFF]/70 text-[#0B3445] dark:from-white/5 dark:to-white/5 dark:text-white">
        <div className="ts-noprint pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CONFETTI.map((c, i) => <span key={i} className="uo-confetti" style={{ left: c.left, animationDelay: c.delay, animationDuration: c.dur, background: c.color }} />)}
        </div>
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-8 pt-5">
          <div className="ts-noprint mb-5 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-[12.5px] font-semibold text-[#0B3445] ring-1 ring-white/90 transition hover:bg-white"><X size={14} />Fermer</button>
            <div className="flex gap-2">
              <button type="button" onClick={copy} className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-[12.5px] font-semibold text-[#0B3445] ring-1 ring-white/90 transition hover:bg-white">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copié" : "Copier la référence"}</button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-4 py-2 text-[12.5px] font-bold text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95"><Printer size={14} />Imprimer / PDF</button>
            </div>
          </div>

          <div className="uo-pop flex flex-col items-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16B8B1]/20 ring-8 ring-[#16B8B1]/10">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16B8B1]">
                <svg className="uo-check" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0B1F33" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            </span>
            <span className="mt-4 rounded-full bg-[#16B8B1] px-4 py-1 text-[11px] font-semibold text-[#0B1F33]">Candidature acceptée</span>
            <h1 className="mt-3 max-w-3xl text-lg font-extrabold leading-snug text-[#0B3445] dark:text-white">{o.title}</h1>
            <p className="mt-2 flex items-center gap-2 text-[13px] font-medium text-slate-600 dark:text-slate-300"><Avatar src={img(o.university_logo)} name={o.university} size={24} rounded="rounded-lg" />{o.university} · acceptée le {fmtLong(mine.decided_at || mine.created_at)}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl gap-5 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className={card}>
            <h2 className="mb-4 text-sm font-semibold text-[#0B3445] dark:text-white">Récapitulatif de l'offre</h2>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}><dt className="text-[11px] font-medium text-slate-400">{k}</dt><dd className="mt-0.5 text-[13.5px] font-semibold text-[#0B3445] dark:text-white">{v}</dd></div>
              ))}
            </dl>
            {o.description && <p className="mt-5 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">{o.description}</p>}
            {o.skills?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{o.skills.map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-xs font-semibold text-[#0F9691]">{s}</span>)}</div>}
          </section>

          <section className={card}>
            <h2 className="mb-4 text-sm font-semibold text-[#0B3445] dark:text-white">Suivi de votre candidature</h2>
            <Timeline status="accepted" app={mine} />
          </section>

          <section className={card}>
            <h2 className="mb-3 text-sm font-semibold text-[#0B3445] dark:text-white">Votre dossier</h2>
            <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">{mine.cover_letter || "Aucun message d'accompagnement."}</p>
            <div className="ts-noprint mt-3 flex flex-wrap gap-2">
              {mine.cv_url && <a href={mine.cv_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#526B83] ring-1 ring-white/80 hover:text-[#0F9691] dark:bg-white/5"><FileText size={13} />Mon CV</a>}
              {profile?.portfolio_slug && <a href={`/portfolio/${profile.portfolio_slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#526B83] ring-1 ring-white/80 hover:text-[#0F9691] dark:bg-white/5"><Globe size={13} />Mon portfolio</a>}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className={cx(card, "text-center")}>
            <p className="text-[11px] font-medium text-slate-400">Référence</p>
            <p className="mt-1 font-mono text-base font-semibold tracking-wide text-[#0B3445] dark:text-white">{ref}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"><Check size={12} strokeWidth={3} />Statut : Acceptée</span>
          </section>

          <section className={card}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B3445] dark:text-white">Prochaines étapes</h2>
              <span className="text-xs font-semibold text-[#0F9691] dark:text-[#16B8B1]">{pct} %</span>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-[#16B8B1] transition-all duration-500" style={{ width: `${pct}%` }} /></div>
            <ul className="space-y-2">
              {todos.map((t) => {
                const on = done.includes(t.id);
                return (
                  <li key={t.id}>
                    <button type="button" onClick={() => toggle(t.id)} className={cx("flex w-full items-start gap-3 rounded-2xl p-3 text-left transition", on ? "bg-[#16B8B1]/10" : "bg-slate-50 hover:bg-[#16B8B1]/5 dark:bg-white/5")}>
                      <span className={cx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition", on ? "border-[#16B8B1] bg-[#16B8B1] text-[#0B1F33]" : "border-slate-300")}>{on && <Check size={11} strokeWidth={4} />}</span>
                      <span className={cx("text-[12.5px] font-medium leading-snug", on ? "text-slate-400 line-through" : "text-[#0B1F33] dark:text-slate-200")}>{t.label}</span>
                    </button>
                    {t.href && <a href={t.href} target="_blank" rel="noreferrer" className="ts-noprint ml-11 mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F9691] hover:underline"><ExternalLink size={11} />Ouvrir le document</a>}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={card}>
            <h2 className="mb-3 text-sm font-semibold text-[#0B3445] dark:text-white">Contact et lieu</h2>
            <ul className="space-y-2.5 text-[13px] font-medium text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2.5"><GraduationCap size={15} className="text-[#16B8B1]" />{o.university}</li>
              {o.contact_email && <li><a href={`mailto:${o.contact_email}`} className="flex items-center gap-2.5 hover:text-[#0F9691]"><Mail size={15} className="text-[#16B8B1]" />{o.contact_email}</a></li>}
              {info.website && <li><a href={href(info.website)} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-[#0F9691]"><Globe size={15} className="text-[#16B8B1]" />{info.website}</a></li>}
              {(info.address || info.city) && <li className="flex items-start gap-2.5"><MapPin size={15} className="mt-0.5 shrink-0 text-[#16B8B1]" />{[info.address, info.city].filter(Boolean).join(", ")}</li>}
              {o.company?.name && <li className="flex items-center gap-2.5"><Building2 size={15} className="text-[#16B8B1]" />{o.company.name}</li>}
            </ul>
          </section>
        </aside>
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Bande d'offres ---------------- */
export default function UniversityOffersStrip({ offers = [], profile, focusId, onOpenJobOffer, onChanged }) {
  const [openId, setOpenId] = useState(null);
  const [summaryId, setSummaryId] = useState(null);
  const [success, setSuccess] = useState(null);
  const handled = useRef(null);
  const autoShown = useRef(false);
  const open = offers.find((x) => x.id === openId) || null;
  const summary = offers.find((x) => x.id === summaryId) || null;

  useEffect(() => {
    if (!focusId || handled.current === String(focusId)) return;
    const o = offers.find((x) => String(x.id) === String(focusId));
    if (o) { handled.current = String(focusId); setOpenId(o.id); }
  }, [focusId, offers]);

  // Première fois qu'une acceptation est détectée : la page de résumé s'ouvre toute seule (une seule fois par candidature)
  useEffect(() => {
    if (autoShown.current || openId || success) return;
    const a = offers.find((x) => isAccepted(x) && !safeGet(`ts_uo_summary_seen_${x.my_application.id}`, false));
    if (a) { autoShown.current = true; openSummary(a); }
  }, [offers]); // eslint-disable-line react-hooks/exhaustive-deps

  const openSummary = (o) => {
    safeSet(`ts_uo_summary_seen_${o.my_application.id}`, true);
    setOpenId(null);
    setSummaryId(o.id);
  };
  const handleDone = (msg) => { setOpenId(null); setSuccess(msg); onChanged?.(); };

  if (!offers.length) return null;
  const sorted = [...offers].sort((a, b) => Number(isClosed(a)) - Number(isClosed(b)));

  return (
    <section className={`${FONT} w-full rounded-[26px] bg-white/70 p-5 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_22px_48px_-28px_rgba(11,52,69,0.34)] backdrop-blur-xl dark:bg-[#102242]/60 dark:ring-white/10`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E4DCFF] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90"><GraduationCap size={18} /></span>
          <div>
            <h2 className="text-sm font-extrabold text-[#0B3445] dark:text-white">De votre université</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Opportunités réservées à vos étudiants</p>
          </div>
        </div>
        <span className="rounded-full bg-[#16B8B1]/10 px-3 py-1 text-[11px] font-semibold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">{offers.length}</span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
        {sorted.map((o) => {
          const dl = daysLeft(o.deadline);
          const closed = isClosed(o);
          const urgent = !closed && dl !== null && dl >= 0 && dl <= 7;
          const acc = isAccepted(o);
          return (
            <button key={o.id} type="button" onClick={() => (acc ? openSummary(o) : setOpenId(o.id))}
              className={cx("group flex min-w-[270px] flex-1 basis-[270px] flex-col overflow-hidden rounded-2xl border bg-white/60 text-left transition hover:-translate-y-0.5 hover:bg-white/85 hover:shadow-[0_20px_36px_-22px_rgba(11,52,69,0.4)] dark:bg-white/5",
                acc ? "border-[#16B8B1] ring-2 ring-[#16B8B1]/30" : "border-white/90 hover:border-[#16B8B1]/50 dark:border-white/10",
                closed && !o.my_application && "opacity-70")}>
              {o.cover_url && <img src={o.cover_url} alt="" className="h-24 w-full object-cover" />}
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-center gap-2.5">
                  <Avatar src={img(o.university_logo)} name={o.university} size={30} rounded="rounded-lg" />
                  <p className="min-w-0 flex-1 truncate text-xs font-semibold text-[#526B83] dark:text-slate-300">{o.university}</p>
                  {closed
                    ? <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">Offre clôturée</span>
                    : <span className="rounded-full bg-[#16B8B1]/12 px-2 py-0.5 text-[10.5px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">{TYPE[o.type] || "Opportunité"}</span>}
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#0B3445] dark:text-white">{o.title}</h3>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                  {o.company?.name && <span className="flex items-center gap-1.5"><Building2 size={12} />{o.company.name}</span>}
                  {o.location && <span className="flex items-center gap-1.5"><MapPin size={12} />{o.location}</span>}
                  {o.places_total && <span className="flex items-center gap-1.5"><Users size={12} />{o.is_closed ? `${o.accepted_count}/${o.places_total} pourvues` : `${o.places_left}/${o.places_total} places`}</span>}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-[#0B3445]/[0.07] pt-3 text-[11.5px] dark:border-white/5">
                  {o.my_application
                    ? <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold", acc ? "bg-emerald-100 text-emerald-800" : "bg-[#16B8B1]/12 text-[#0F9691]")}><Check size={12} strokeWidth={3} />{acc ? "Acceptée" : o.my_application.status === "rejected" ? "Non retenue" : "Postulé"}</span>
                    : closed ? <span className="font-semibold text-slate-500">{o.is_closed ? "Offre clôturée" : "Candidatures closes"}</span>
                      : <span className={urgent ? "font-semibold text-amber-600" : "font-medium text-slate-400"}>{dlText(dl)}</span>}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F9691] dark:text-[#16B8B1]">{acc ? "Résumé" : o.my_application ? "Suivre" : closed ? "Voir" : "Postuler"}<ArrowRight size={13} className="transition group-hover:translate-x-0.5" /></span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {open && <DetailModal key={open.id} o={open} profile={profile} onClose={() => setOpenId(null)} onOpenJobOffer={onOpenJobOffer} onDone={handleDone} onSummary={openSummary} />}
      {summary && <AcceptanceSummary o={summary} profile={profile} onClose={() => setSummaryId(null)} />}
      {success && createPortal(<SuccessFlash title={success.title} message={success.message} duration={3200} onClose={() => setSuccess(null)} />, document.body)}
    </section>
  );
}