/* Emplacement : src/pages/ResourceProposalDetail.jsx (remplace l'ancien fichier)
 *
 * Refonte Aqua v3 :
 *  - Plus aucun bouton noir / bleu nuit : le bouton principal est turquoise.
 *  - Plus aucune barre épaisse : traits fins (2 px), anneau fin, piste de période de 8 px.
 *  - Les deux entreprises (émettrice / destinataire) sont présentées avec leur vrai logo.
 *  - La photo réelle du talent est conservée (repli sur les initiales uniquement si absente ou cassée).
 *  - Chiffres clés en grand, libellés discrets, sections différenciées (pas de cartes identiques).
 *
 * IMPORTANT : toutes les classes CSS locales sont préfixées "rp-" pour ne PAS entrer en conflit
 * avec index.css (qui définit déjà .ts-halo, .ts-rise… avec position:absolute — c'était la cause
 * du libellé « Consultée » écrasé par le cercle de la timeline).
 *
 * Logique, appels API, permissions, props et actions : inchangés. */

import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import ProposalFormModal from "../components/resource-sharing/ProposalFormModal";
import api from "../services/api";
import {
  SkillChips, Skeleton, Empty, SuccessScreen, ConfirmDialog,
  fmtDate, apiError,
} from "../components/talent-market/ui";

/* ============================================================
   STYLES LOCAUX (préfixe rp- = aucun conflit avec index.css)
============================================================ */
const FONT = "rp-font";
const FONT_CSS = `
.rp-font,.rp-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes rp-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes rp-pop{0%{opacity:0;transform:scale(.94) translateY(8px)}100%{opacity:1;transform:none}}
@keyframes rp-fade{from{opacity:0}to{opacity:1}}
@keyframes rp-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes rp-pulse{0%{box-shadow:0 0 0 0 rgba(22,184,177,.45)}100%{box-shadow:0 0 0 11px rgba(22,184,177,0)}}
@keyframes rp-flow{from{background-position:0 0}to{background-position:16px 0}}
.rp-grow{transform-origin:left;animation:rp-grow .8s cubic-bezier(.2,.75,.25,1) both}
.rp-pop{animation:rp-pop .28s cubic-bezier(.2,.9,.3,1.2) both}
.rp-fade{animation:rp-fade .2s ease both}
.rp-rise{animation:rp-rise .35s cubic-bezier(.2,.75,.25,1) both}
.rp-pulse{animation:rp-pulse 1.8s ease-out infinite}
.rp-flow{background-image:repeating-linear-gradient(90deg,#16B8B1 0 6px,transparent 6px 12px);background-size:16px 100%;animation:rp-flow 1s linear infinite}
@media (prefers-reduced-motion: reduce){.rp-grow,.rp-pop,.rp-fade,.rp-rise,.rp-pulse,.rp-flow{animation:none}}
`;

/* ---------- Surfaces Aqua (contrastées, pas « tout blanc ») ---------- */
const SURFACE = "rounded-[22px] bg-white/80 ring-1 ring-white shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_18px_40px_-26px_rgba(11,52,69,.42)] backdrop-blur-xl dark:bg-[#102242]/70 dark:ring-white/10";
const HERO = "relative overflow-hidden rounded-[26px] bg-gradient-to-br from-white/90 via-[#DDF4FA]/90 to-[#E4DCFF]/80 ring-1 ring-white shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_24px_50px_-28px_rgba(11,52,69,.45)] dark:from-[#12294D]/80 dark:via-[#0F2F45]/80 dark:to-[#1B2B5C]/70 dark:ring-white/10";
const INSET = "rounded-2xl bg-[#EAF8FF]/80 ring-1 ring-[#BBDFFF]/60 dark:bg-white/5 dark:ring-white/10";

/* ---------- Boutons (turquoise, aucun noir) ---------- */
const BTN_PRIMARY = "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#0F9691] to-[#16B8B1] px-5 py-3.5 text-[14px] font-extrabold text-white shadow-[0_14px_28px_-14px_rgba(15,150,145,.95)] transition hover:brightness-105 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60";
const BTN_GHOST = "inline-flex w-full items-center justify-center rounded-2xl px-5 py-2.5 text-[13px] font-bold text-[#0B3445]/75 ring-1 ring-[#0B3445]/15 transition hover:bg-white/70 hover:text-[#0B3445] hover:ring-[#16B8B1]/50 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-300 dark:ring-white/15 dark:hover:bg-white/10";
const BTN_SOFT = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/80 px-4 py-2 text-[12.5px] font-bold text-[#0B3445] ring-1 ring-[#BBDFFF] transition hover:bg-white hover:text-[#0F9691] hover:ring-[#16B8B1]/60 active:scale-95 dark:bg-white/10 dark:text-slate-100 dark:ring-white/15";

/* ---------- Données de présentation ---------- */
const STEPS = [["draft", "Brouillon"], ["sent", "Envoyée"], ["viewed", "Consultée"], ["accepted", "Acceptée"]];
const TERMINAL = { declined: "Refusée", expired: "Expirée", cancelled: "Annulée" };
const PILL = {
  draft: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
  sent: "bg-[#BBDFFF]/60 text-[#0B3445] ring-[#BBDFFF] dark:bg-white/10 dark:text-slate-200 dark:ring-white/15",
  viewed: "bg-[#C9F3F5] text-[#0B5F66] ring-[#A8EDE8] dark:bg-[#16B8B1]/10 dark:text-[#5EE0DA] dark:ring-[#16B8B1]/25",
  accepted: "bg-[#16B8B1]/15 text-[#0B7F7A] ring-[#16B8B1]/40 dark:text-[#5EE0DA]",
  declined: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25",
  expired: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
  cancelled: "bg-slate-200 text-slate-600 ring-slate-300 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
};
const TABS = [["overview", "Aperçu"], ["message", "Message et conditions"], ["docs", "Documents"], ["history", "Historique"]];

const DAY = 86400000;
const toMs = (d) => (d ? new Date(d).getTime() : NaN);
const clamp = (n) => Math.max(0, Math.min(100, n));
const fmtDT = (d) => d ? new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const spanLabel = (a, b) => {
  const d = Math.round((toMs(b) - toMs(a)) / DAY) + 1;
  if (!(d > 0)) return "—";
  if (d < 60) return `${d} jour${d > 1 ? "s" : ""}`;
  const m = Math.round(d / 30.4);
  return m >= 12 && m % 12 === 0 ? `${m / 12} an${m > 12 ? "s" : ""}` : `${m} mois`;
};
const initials = (name = "") =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

/* Résout un chemin d'image venant de l'API (URL complète, chemin absolu ou chemin de storage). */
const resolveImg = (v) => {
  if (!v || typeof v !== "string") return null;
  if (/^(https?:)?\/\//i.test(v) || v.startsWith("data:") || v.startsWith("blob:")) return v;
  if (v.startsWith("/")) return v;
  return `/storage/${v.replace(/^storage\//, "")}`;
};
/* Logo d'une entreprise : on teste les champs réellement utilisés dans l'application. */
const companyLogo = (c) =>
  resolveImg(c?.logo_url || c?.logo || c?.logo_path || c?.avatar_url || c?.profile_photo_url || c?.photo_url || c?.image_url);

/* ============================================================
   ICÔNES FONCTIONNELLES (SVG inline, aucun décor)
============================================================ */
const Ico = ({ d, size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{d}</svg>
);
const IcCheck = (p) => <Ico {...p} d={<polyline points="20 6 9 17 4 12" />} />;
const IcX = (p) => <Ico {...p} d={<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>} />;
const IcArrowLeft = (p) => <Ico {...p} d={<><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></>} />;
const IcArrowRight = (p) => <Ico {...p} d={<><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>} />;
const IcFile = (p) => <Ico {...p} d={<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><polyline points="14 3 14 8 19 8" /></>} />;
const IcExternal = (p) => <Ico {...p} d={<><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></>} />;
const IcMsg = (p) => <Ico {...p} d={<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />} />;
const IcClock = (p) => <Ico {...p} d={<><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></>} />;

/* ============================================================
   PETITS COMPOSANTS
============================================================ */

/* Photo / logo réel ; repli sur initiales uniquement si absent ou en erreur. */
function Pic({ src, name, size = 56, shape = "round", ring = true, className = "" }) {
  const [bad, setBad] = useState(false);
  const radius = shape === "round" ? "rounded-full" : shape === "soft" ? "rounded-2xl" : "rounded-xl";
  const show = src && !bad;
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${radius} ${show ? "bg-white" : "bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF]"} ${ring ? "ring-2 ring-white shadow-[0_10px_22px_-12px_rgba(11,52,69,.55)]" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      {show ? (
        <img key={src} src={src} alt={name || ""} onError={() => setBad(true)} className="h-full w-full object-cover" />
      ) : (
        <span className="font-extrabold text-[#0B3445]" style={{ fontSize: size * 0.34 }}>{initials(name)}</span>
      )}
    </span>
  );
}

function Collapsible({ text, limit = 280 }) {
  const [open, setOpen] = useState(false);
  if (!text) return <p className="text-sm text-slate-400">Non renseigné.</p>;
  const long = text.length > limit;
  return (
    <div>
      <p className="whitespace-pre-line break-words text-[14px] leading-7 text-slate-700 dark:text-slate-300">{open || !long ? text : `${text.slice(0, limit)}…`}</p>
      {long && <button type="button" onClick={() => setOpen(!open)} className="mt-1.5 text-[13px] font-bold text-[#0F9691] hover:underline dark:text-[#5EE0DA]">{open ? "Voir moins" : "Voir plus"}</button>}
    </div>
  );
}

/* Titre de section : repère turquoise fin + titre fort */
function SectionTitle({ children, hint }) {
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <span aria-hidden="true" className="mt-1 h-4 w-1 rounded-full bg-gradient-to-b from-[#16B8B1] to-[#BBDFFF]" />
      <div>
        <h3 className="text-[15px] font-extrabold leading-tight text-[#0B3445] dark:text-white">{children}</h3>
        {hint && <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

/* Ligne libellé / valeur : libellé discret, valeur en évidence */
function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#0B3445]/8 py-3 last:border-0 dark:border-white/10">
      <dt className="text-[13px] text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right text-[14.5px] font-extrabold text-[#0B3445] dark:text-white">{children}</dd>
    </div>
  );
}

/* Chiffre clé de la fiche */
function Stat({ label, value, sub, accent }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5">
      <dt className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className={`mt-1 truncate text-[22px] font-extrabold leading-tight tracking-tight sm:text-[24px] ${accent ? "text-[#0F9691] dark:text-[#5EE0DA]" : "text-[#0B3445] dark:text-white"}`}>{value}</dd>
      {sub && <p className="mt-0.5 truncate text-[12px] text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
  );
}

/* Bloc entreprise (logo réel + rôle + nom) */
function CompanyBlock({ company, role, mine }) {
  const logo = companyLogo(company);
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/85 p-3 ring-1 ring-white shadow-[0_12px_26px_-20px_rgba(11,52,69,.5)] dark:bg-white/5 dark:ring-white/10">
      <Pic src={logo} name={company?.name} size={52} shape="soft" />
      <div className="min-w-0">
        <p className="text-[11.5px] font-bold text-[#0F9691] dark:text-[#5EE0DA]">{role}</p>
        <p className="truncate text-[14.5px] font-extrabold text-[#0B3445] dark:text-white" title={company?.name}>{company?.name || "—"}</p>
        <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">
          {mine ? "Votre entreprise" : [company?.city, company?.country].filter(Boolean).join(", ") || " "}
        </p>
      </div>
    </div>
  );
}

/* Anneau fin de compte à rebours */
function Ring({ value, urgent, days }) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const gid = "rp-ring-grad";
  return (
    <svg width="92" height="92" viewBox="0 0 92 92" className="shrink-0" role="img" aria-label={`${days} jours restants`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={urgent ? "#F59E0B" : "#5EE0DA"} />
          <stop offset="100%" stopColor={urgent ? "#D97706" : "#0F9691"} />
        </linearGradient>
      </defs>
      <circle cx="46" cy="46" r={r} fill="none" strokeWidth="6" className="stroke-[#0B3445]/10 dark:stroke-white/10" />
      <circle
        cx="46" cy="46" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke={`url(#${gid})`}
        strokeDasharray={c} strokeDashoffset={c * (1 - clamp(value) / 100)}
        transform="rotate(-90 46 46)" className="transition-all duration-1000"
      />
      <text x="46" y="50" textAnchor="middle" fontSize="26" fontWeight="800" className="fill-[#0B3445] dark:fill-white">{days}</text>
      <text x="46" y="65" textAnchor="middle" fontSize="10" fontWeight="600" className="fill-slate-500">{days > 1 ? "jours" : "jour"}</text>
    </svg>
  );
}

function ErrorDialog({ text, onClose }) {
  return (
    <div className="rp-font rp-fade fixed inset-0 z-[90] flex items-center justify-center bg-[#0B3445]/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="rp-pop w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl dark:bg-[#131E47]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-8 ring-rose-50/60 dark:bg-rose-500/10 dark:ring-rose-500/5"><IcX size={22} /></span>
        <h3 className="mt-5 text-lg font-extrabold text-[#0B3445] dark:text-white">Action impossible</h3>
        <p className="mt-2 text-[13.5px] leading-6 text-slate-500 dark:text-slate-400">{text}</p>
        <button type="button" onClick={onClose} className={`${BTN_PRIMARY} mt-6`}>Compris</button>
      </div>
    </div>
  );
}

/* ============================================================
   PAGE
============================================================ */
export default function ResourceProposalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [p, setP] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [done, setDone] = useState(null);
  const [failure, setFailure] = useState(null);
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const r = await api.get(`/proposals/${id}`);
      setP(r.data?.data || r.data); setErr(null);
    } catch (e) { setErr(e.response?.status === 403 ? "forbidden" : "notfound"); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/companies/my/all")
      .then((r) => setCompanies(Array.isArray(r.data) ? r.data : r.data?.data || []))
      .catch(() => setCompanies([]));
  }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);

  const pending = p && ["sent", "viewed"].includes(p.status);
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => load(true), 30000); // synchro automatique
    return () => clearInterval(t);
  }, [pending, load]);

  if (loading) return <AppShell><style>{FONT_CSS}</style><main className={`px-3 py-4 sm:px-5 lg:px-6 ${FONT}`}><Skeleton rows={3} /></main></AppShell>;
  if (err || !p) {
    return (
      <AppShell>
        <style>{FONT_CSS}</style>
        <main className={`mx-auto max-w-lg p-6 ${FONT}`}>
          <Empty title={err === "forbidden" ? "Accès refusé" : "Proposition introuvable"} text="Vous n'avez pas accès à cette proposition ou elle n'existe plus.">
            <Link to="/collaborations" className={BTN_PRIMARY}>Retour aux collaborations</Link>
          </Empty>
        </main>
      </AppShell>
    );
  }

  /* ---------- Données dérivées ---------- */
  const offer = p.resource_offer || p.resourceOffer || p.offer || {};
  const profile = offer.profile || {};
  const talentName = profile.user?.name || offer.talent?.name || "Salarié";
  const headline = profile.headline || offer.talent?.headline || offer.title;
  /* Photo réelle du talent : on teste tous les champs possibles avant de se rabattre sur les initiales */
  const avatar = resolveImg(
    profile.avatar_path || profile.avatar_url || profile.photo_url || profile.photo ||
    profile.user?.avatar_url || profile.user?.profile_photo_url || profile.user?.avatar ||
    offer.talent?.avatar_url || offer.talent?.photo_url
  );
  const skills = (offer.skills || profile.skills || []).map((s) => ({ name: s.name, level: s.pivot?.level || s.level }));
  const offerCompany = offer.company || {};
  const proposing = p.proposing_company || p.proposingCompany || {};

  const myIds = companies.map((c) => Number(c.id));
  const isSender = myIds.includes(Number(p.proposed_by_company_id));
  const isReceiver = myIds.includes(Number(offer.company_id ?? offerCompany.id));
  const other = isSender ? offerCompany : proposing;

  const terminal = TERMINAL[p.status];
  const idx = terminal ? 2 : Math.max(0, STEPS.findIndex(([k]) => k === p.status));
  const stepDates = {
    draft: p.created_at, sent: p.sent_at, viewed: p.viewed_at,
    accepted: p.responded_at || p.accepted_at,
    end: p.responded_at || p.declined_at || p.cancelled_at || p.updated_at,
  };

  const expMs = toMs(p.expires_at);
  const daysLeft = Number.isNaN(expMs) ? null : Math.ceil((expMs - now) / DAY);
  const urgent = pending && daysLeft !== null && daysLeft <= 3;

  const oS = toMs(offer.start_at), oE = toMs(offer.end_at), pS = toMs(p.start_at), pE = toMs(p.end_at);
  const barOk = [oS, oE, pS, pE].every((n) => !Number.isNaN(n)) && oE > oS;
  const left = barOk ? clamp(((pS - oS) / (oE - oS)) * 100) : 0;
  const width = barOk ? clamp(((pE - pS) / (oE - oS)) * 100) : 0;
  const todayPct = barOk ? ((now - oS) / (oE - oS)) * 100 : -1;
  const showToday = barOk && todayPct > 0 && todayPct < 100;

  const workload = p.workload_percent ?? 100;
  const docs = p.documents || [];
  const mission = p.mission;
  const duration = p.start_at && p.end_at ? spanLabel(p.start_at, p.end_at) : "—";

  const nextStep = (() => {
    if (mission) return ["Collaboration lancée", "La mission a été créée. Retrouvez-la dans vos collaborations."];
    if (p.status === "draft") return ["Brouillon", "Votre proposition n'est pas encore envoyée. Complétez-la puis envoyez-la."];
    if (pending && isReceiver) return ["Votre réponse est attendue", `Acceptez pour lancer la mission de ${talentName}, ou refusez la proposition.`];
    if (pending && isSender) return ["En attente de réponse", `${offerCompany.name || "L'entreprise"} n'a pas encore répondu. Vous serez notifié dès sa décision.`];
    if (p.status === "declined") return ["Proposition refusée", "Le dossier est clôturé."];
    if (p.status === "expired") return ["Proposition expirée", "Le délai de réponse est dépassé."];
    if (p.status === "cancelled") return ["Proposition annulée", "Le dossier est clôturé."];
    return null;
  })();

  /* ---------- Actions (inchangées) ---------- */
  const act = async (path, title, text) => {
    setBusy(true);
    try {
      const r = await api.post(`/proposals/${id}/${path}`);
      setConfirm(null);
      await load(true);
      setDone({ title, text, missionId: r.data?.mission?.id });
    } catch (e) { setConfirm(null); setFailure(apiError(e)); }
    finally { setBusy(false); }
  };

  const ask = (kind) => {
    const cfg = {
      accept: { title: "Accepter la proposition ?", text: `${talentName} sera mis à disposition de ${proposing.name || "l'entreprise"} sur la période indiquée. Une mission sera créée.`, label: "Accepter", run: () => act("accept", "Proposition acceptée !", "La mission est créée. Les deux entreprises ont été notifiées.") },
      decline: { title: "Refuser la proposition ?", text: "Le processus s'arrêtera ici pour ce dossier.", label: "Refuser", danger: true, run: () => act("decline", "Proposition refusée", "L'entreprise a été informée de votre décision.") },
      cancel: { title: "Annuler la proposition ?", text: "Elle sera retirée définitivement.", label: "Annuler la proposition", danger: true, run: () => act("cancel", "Proposition annulée", "L'autre entreprise en a été informée.") },
    }[kind];
    setConfirm(cfg);
  };

  const history = [
    ["Brouillon créé", stepDates.draft],
    ["Proposition envoyée", stepDates.sent],
    ["Consultée par le destinataire", stepDates.viewed],
    [p.status === "accepted" ? "Proposition acceptée" : terminal ? `Proposition ${terminal.toLowerCase()}` : null, p.status === "accepted" ? stepDates.accepted : terminal ? stepDates.end : null],
  ].filter(([l, d]) => l && d);

  const statusLabel = terminal || STEPS[idx][1];

  return (
    <AppShell>
      <style>{FONT_CSS}</style>
      <main className={`space-y-4 px-3 pb-12 pt-4 ${FONT} sm:px-5 lg:px-6`}>

        {/* ================= FICHE DE COLLABORATION ================= */}
        <section className={HERO}>
          {/* Fine ligne d'accent (2 px) */}
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#A8EDE8] via-[#16B8B1] to-[#BBDFFF]" />

          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 sm:px-7">
            <Link to="/collaborations" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-600 transition hover:text-[#0F9691] dark:text-slate-300">
              <IcArrowLeft size={15} /> Collaborations
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="text-[12.5px] font-bold text-slate-500 dark:text-slate-400">
                {isSender ? "Proposition envoyée" : "Proposition reçue"} <span className="text-[#0B3445] dark:text-white">#{p.id}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-[12px] font-extrabold ring-1 ring-inset ${PILL[p.status] || PILL.draft}`}>{statusLabel}</span>
            </div>
          </div>

          {/* Talent + entreprises */}
          <div className="grid gap-5 px-5 pb-5 pt-5 sm:px-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:items-center">
            <div className="flex min-w-0 items-center gap-4">
              <Pic src={avatar} name={talentName} size={92} shape="soft" />
              <div className="min-w-0 flex-1">
                <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-[#0B3445] dark:text-white sm:text-[26px]">{talentName}</h1>
                {headline && <p className="mt-1 text-[14px] font-medium text-slate-600 dark:text-slate-300">{headline}</p>}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {mission && <Link to={`/missions/${mission.id}`} className={BTN_SOFT}>Voir la mission</Link>}
                  {offer.id && <Link to={`/resource-offers/${offer.id}`} className={BTN_SOFT}>Voir l'offre <IcExternal size={13} /></Link>}
                </div>
              </div>
            </div>

            {/* Deux entreprises reliées */}
            <div className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <CompanyBlock company={proposing} role="Entreprise demandeuse" mine={myIds.includes(Number(p.proposed_by_company_id))} />
              <div className="flex items-center justify-center gap-1 text-[#16B8B1] sm:flex-col sm:gap-1.5" aria-hidden="true">
                <span className="rp-flow hidden h-0.5 w-10 rounded-full sm:block" />
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0F9691] ring-1 ring-[#A8EDE8] shadow-[0_8px_18px_-10px_rgba(22,184,177,.9)] rotate-90 sm:rotate-0">
                  <IcArrowRight size={16} />
                </span>
                <span className="rp-flow hidden h-0.5 w-10 rounded-full sm:block" />
              </div>
           <CompanyBlock company={offerCompany} role="Entreprise prêteuse" mine={isReceiver} />
            </div>
          </div>

          {/* Chiffres clés, composition éditoriale */}
          <dl className="grid grid-cols-2 divide-[#0B3445]/10 border-t border-[#0B3445]/10 bg-white/55 dark:divide-white/10 dark:border-white/10 dark:bg-white/5 sm:grid-cols-3 sm:divide-x lg:grid-cols-5">
            <Stat label="Début" value={p.start_at ? fmtDate(p.start_at) : "À définir"} />
            <Stat label="Fin" value={p.end_at ? fmtDate(p.end_at) : "À définir"} />
            <Stat label="Durée" value={duration} accent />
            <Stat label="Charge" value={`${workload} %`} accent />
            <Stat label="Réponse avant le" value={p.expires_at ? fmtDate(p.expires_at) : "—"} />
          </dl>
        </section>

        {/* ================= PARCOURS ================= */}
        <section className={`${SURFACE} px-3 py-5 sm:px-8`}>
          <ol className="grid grid-cols-4">
            {STEPS.map(([key, label], i) => {
              const last = i === STEPS.length - 1;
              const failed = last && !!terminal;
              const reached = failed || i <= idx;
              const current = !terminal && i === idx && p.status !== "accepted";
              const date = failed ? stepDates.end : stepDates[key];
              const caption = failed ? "Clôturée" : current ? "En cours" : reached ? "Terminé" : "À venir";
              return (
                <li key={key} className="relative flex min-w-0 flex-col items-center px-1 text-center">
                  {i > 0 && (
                    <span className="absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                      {reached && <span className={`rp-grow block h-full w-full ${failed ? "bg-rose-400" : "bg-gradient-to-r from-[#16B8B1] to-[#5EE0DA]"}`} style={{ animationDelay: `${i * 140}ms` }} />}
                    </span>
                  )}
                  <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-extrabold ${
                    failed ? "bg-rose-500 text-white"
                      : current ? "bg-white text-[#0F9691] ring-[3px] ring-[#16B8B1] rp-pulse"
                      : reached ? "bg-[#16B8B1] text-white"
                      : "bg-white text-slate-400 ring-1 ring-slate-300 dark:bg-[#0A1230] dark:ring-white/20"}`}>
                    {failed ? <IcX size={15} /> : current ? <span className="h-2.5 w-2.5 rounded-full bg-[#16B8B1]" /> : reached ? <IcCheck size={15} /> : i + 1}
                  </span>
                  <span className={`mt-2.5 text-[13.5px] font-extrabold ${reached || current ? "text-[#0B3445] dark:text-white" : "text-slate-400"}`}>{failed ? terminal : label}</span>
                  <span className={`mt-0.5 text-[11.5px] font-semibold ${failed ? "text-rose-500" : current ? "text-[#0F9691] dark:text-[#5EE0DA]" : reached ? "text-slate-500" : "text-slate-400"}`}>{caption}</span>
                  <span className="mt-0.5 min-h-[16px] text-[11.5px] text-slate-500 dark:text-slate-400">{date ? fmtDate(date) : ""}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_370px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
          {/* ================= Colonne principale ================= */}
          <div className="min-w-0 space-y-4">
            {/* Onglets : sélecteur segmenté */}
            <div className="flex gap-1 overflow-x-auto rounded-2xl bg-[#0B3445]/[0.06] p-1 ring-1 ring-white/70 dark:bg-white/5 dark:ring-white/10" role="tablist">
              {TABS.map(([k, l]) => {
                const active = tab === k;
                return (
                  <button key={k} role="tab" aria-selected={active} onClick={() => setTab(k)}
                    className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[13.5px] font-bold transition ${
                      active
                        ? "bg-white text-[#0F9691] shadow-[0_8px_18px_-12px_rgba(11,52,69,.5)] ring-1 ring-[#A8EDE8] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA] dark:ring-[#16B8B1]/30"
                        : "text-slate-600 hover:bg-white/50 hover:text-[#0B3445] dark:text-slate-400 dark:hover:bg-white/5"}`}>
                    {l}
                    {k === "docs" && docs.length > 0 && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${active ? "bg-[#16B8B1] text-white" : "bg-[#0B3445]/10 text-slate-600 dark:bg-white/10"}`}>{docs.length}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div key={tab} className="rp-rise space-y-4">
              {/* ---------- APERÇU ---------- */}
              {tab === "overview" && (
                <>
                  {/* Période : fine piste de 8 px + trois repères chiffrés */}
                  <section className={`${SURFACE} p-5 sm:p-6`}>
                    <SectionTitle hint="Positionnée dans la période de disponibilité de l'offre.">Période proposée</SectionTitle>
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                      <div>
                        {barOk ? (
                          <>
                            <div className="relative mt-5 h-2 rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                              <div className="rp-grow absolute inset-y-0 rounded-full bg-gradient-to-r from-[#16B8B1] to-[#5EE0DA]" style={{ left: `${left}%`, width: `${Math.max(width, 2)}%` }} />
                              {showToday && (
                                <span className="absolute -top-1 bottom-[-4px] w-0.5 rounded-full bg-[#0B3445]/60 dark:bg-white/70" style={{ left: `${todayPct}%` }}>
                                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-[#0B3445] ring-1 ring-[#BBDFFF]">Aujourd'hui</span>
                                </span>
                              )}
                            </div>
                            <div className="mt-3 flex justify-between gap-3 text-[12.5px] text-slate-500 dark:text-slate-400">
                              <span>Offre : <b className="font-bold text-slate-700 dark:text-slate-200">{fmtDate(offer.start_at)}</b></span>
                              <span>Offre : <b className="font-bold text-slate-700 dark:text-slate-200">{fmtDate(offer.end_at)}</b></span>
                            </div>
                          </>
                        ) : <p className="text-sm text-slate-500">Période non précisée.</p>}
                      </div>

                      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-[#0B3445]/10 ring-1 ring-[#BBDFFF]/70 dark:bg-white/10 lg:min-w-[420px]">
                        {[["Du", p.start_at ? fmtDate(p.start_at) : "—"], ["Au", p.end_at ? fmtDate(p.end_at) : "—"], ["Durée", duration]].map(([k, v], i) => (
                          <div key={k} className={`px-3.5 py-3 ${i === 2 ? "bg-[#C9F3F5]/70 dark:bg-[#16B8B1]/10" : "bg-white/85 dark:bg-[#102242]"}`}>
                            <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">{k}</p>
                            <p className={`mt-0.5 text-[15px] font-extrabold ${i === 2 ? "text-[#0B7F7A] dark:text-[#5EE0DA]" : "text-[#0B3445] dark:text-white"}`}>{v}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Modalités : charge en évidence + liste libellé/valeur */}
                  <section className={`${SURFACE} p-5 sm:p-6`}>
                    <SectionTitle>Modalités de collaboration</SectionTitle>
                    <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
                      <div className="rounded-2xl bg-gradient-to-br from-[#A8EDE8]/70 via-[#C9F3F5]/70 to-[#BBDFFF]/60 p-5 ring-1 ring-white dark:from-[#16B8B1]/15 dark:via-white/5 dark:to-transparent dark:ring-white/10">
                        <p className="text-[12.5px] font-semibold text-[#0B3445]/70 dark:text-slate-300">Charge de travail</p>
                        <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight text-[#0B3445] dark:text-white">{workload}<span className="ml-0.5 text-[22px] text-[#0F9691] dark:text-[#5EE0DA]">%</span></p>
                        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/80 dark:bg-white/10">
                          <div className="rp-grow h-full rounded-full bg-gradient-to-r from-[#0F9691] to-[#16B8B1]" style={{ width: `${clamp(workload)}%` }} />
                        </div>
                      </div>
                      <dl>
                        <Row label="Lieu de travail">{offer.location_city || offer.city || "—"}</Row>
                        <Row label="Mode de travail">
                          <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ring-1 ring-inset ${p.remote ? "bg-[#C9F3F5] text-[#0B5F66] ring-[#A8EDE8]" : "bg-[#BBDFFF]/50 text-[#0B3445] ring-[#BBDFFF]"}`}>{p.remote ? "Télétravail possible" : "Sur site"}</span>
                        </Row>
                        <Row label="Tarif de l'offre">{offer.daily_rate ? `${offer.daily_rate} € / jour` : "À discuter"}</Row>
                        <Row label="Réponse attendue avant le">{p.expires_at ? fmtDate(p.expires_at) : "—"}</Row>
                      </dl>
                    </div>
                    {p.conditions && (
                      <div className={`${INSET} mt-5 p-4`}>
                        <p className="mb-1.5 text-[12.5px] font-bold text-[#0B3445] dark:text-white">Conditions particulières</p>
                        <Collapsible text={p.conditions} limit={220} />
                      </div>
                    )}
                  </section>

                  {p.description && (
                    <section className={`${SURFACE} p-5 sm:p-6`}>
                      <SectionTitle>Contexte du besoin</SectionTitle>
                      <Collapsible text={p.description} />
                    </section>
                  )}
                </>
              )}

              {/* ---------- MESSAGE ET CONDITIONS ---------- */}
              {tab === "message" && (
                <>
                  <section className={`${SURFACE} p-5 sm:p-6`}>
                    <SectionTitle hint={`Rédigé par ${proposing.name || "l'entreprise"}`}>Message d'accompagnement</SectionTitle>
                    <div className="flex gap-3">
                      <Pic src={companyLogo(proposing)} name={proposing.name} size={40} shape="soft" ring={false} />
                      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-[#EAF8FF] p-4 ring-1 ring-[#BBDFFF]/70 dark:bg-white/5 dark:ring-white/10">
                        <Collapsible text={p.message} />
                      </div>
                    </div>
                  </section>
                  <section className={`${SURFACE} p-5 sm:p-6`}>
                    <SectionTitle>Conditions particulières</SectionTitle>
                    <Collapsible text={p.conditions} />
                  </section>
                  {offer.conditions && (
                    <section className={`${SURFACE} p-5 sm:p-6`}>
                      <SectionTitle hint="Définies par l'entreprise qui met le talent à disposition.">Conditions de l'offre d'origine</SectionTitle>
                      <Collapsible text={offer.conditions} />
                    </section>
                  )}
                </>
              )}

              {/* ---------- DOCUMENTS ---------- */}
              {tab === "docs" && (
                <section className={`${SURFACE} p-5 sm:p-6`}>
                  <SectionTitle hint={docs.length ? `${docs.length} fichier${docs.length > 1 ? "s" : ""} joint${docs.length > 1 ? "s" : ""}` : undefined}>Documents joints</SectionTitle>
                  {docs.length === 0 ? <Empty title="Aucun document" text="Aucun fichier n'a été joint à cette proposition." /> : (
                    <ul className="space-y-2.5">
                      {docs.map((d) => {
                        const nm = d.original_name || d.name || d.file_path?.split("/").pop() || "Document";
                        const ext = (nm.includes(".") ? nm.split(".").pop() : "").slice(0, 4).toUpperCase();
                        return (
                          <li key={d.id}>
                            <a href={`/storage/${d.file_path}`} target="_blank" rel="noreferrer"
                              className="group flex items-center gap-3.5 rounded-2xl bg-[#EAF8FF]/80 p-3.5 ring-1 ring-[#BBDFFF]/60 transition hover:bg-white hover:ring-[#16B8B1]/50 hover:shadow-[0_14px_28px_-20px_rgba(11,52,69,.5)] dark:bg-white/5 dark:ring-white/10 dark:hover:bg-white/10">
                              <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445]">
                                <IcFile size={16} />
                                {ext && <span className="mt-0.5 text-[8.5px] font-extrabold leading-none">{ext}</span>}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[14px] font-bold text-[#0B3445] dark:text-white">{nm}</span>
                                {d.created_at && <span className="block text-[12px] text-slate-500">Ajouté le {fmtDate(d.created_at)}</span>}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#0F9691] ring-1 ring-[#A8EDE8] transition group-hover:bg-[#16B8B1] group-hover:text-white group-hover:ring-[#16B8B1]">
                                Ouvrir <IcExternal size={13} />
                              </span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}

              {/* ---------- HISTORIQUE ---------- */}
              {tab === "history" && (
                <section className={`${SURFACE} p-5 sm:p-6`}>
                  <SectionTitle>Historique de la proposition</SectionTitle>
                  {history.length === 0 ? <Empty title="Pas encore d'historique" /> : (
                    <ol className="relative ml-1.5">
                      <span aria-hidden="true" className="absolute bottom-3 left-[13px] top-3 w-0.5 rounded-full bg-gradient-to-b from-[#16B8B1]/70 to-[#BBDFFF]/40" />
                      {history.map(([l, d], i) => {
                        const lastEv = i === history.length - 1;
                        return (
                          <li key={l} className="rp-rise relative flex gap-4 pb-5 last:pb-0" style={{ animationDelay: `${i * 80}ms` }}>
                            <span className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${lastEv ? "bg-[#16B8B1] text-white" : "bg-white text-[#0F9691] ring-2 ring-[#A8EDE8]"} ${lastEv ? "rp-pulse" : ""}`}>
                              {terminal && lastEv && !["accepted"].includes(p.status) ? <IcX size={13} /> : <IcCheck size={13} />}
                            </span>
                            <div className="min-w-0 flex-1 rounded-2xl bg-[#EAF8FF]/70 px-4 py-3 ring-1 ring-[#BBDFFF]/50 dark:bg-white/5 dark:ring-white/10">
                              <p className="text-[14px] font-bold text-[#0B3445] dark:text-white">{l}</p>
                              <p className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500"><IcClock size={13} />{fmtDT(d)}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>
              )}
            </div>
          </div>

          {/* ================= Colonne latérale ================= */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            {nextStep && (
              <section className={`relative overflow-hidden rounded-[22px] p-5 ring-1 shadow-[0_22px_44px_-26px_rgba(11,52,69,.5)] ${urgent
                ? "bg-gradient-to-br from-amber-50 via-white/90 to-[#E4DCFF]/50 ring-amber-300/70 dark:from-amber-400/10 dark:via-transparent dark:to-transparent dark:ring-amber-400/30"
                : "bg-gradient-to-br from-[#A8EDE8]/70 via-[#EAF8FF]/90 to-[#E4DCFF]/70 ring-white dark:from-[#16B8B1]/15 dark:via-white/5 dark:to-transparent dark:ring-white/10"}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[16px] font-extrabold leading-tight text-[#0B3445] dark:text-white">{nextStep[0]}</h3>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ring-1 ring-inset ${PILL[p.status] || PILL.draft}`}>{statusLabel}</span>
                </div>
                <p className="mt-2 text-[13.5px] leading-6 text-slate-600 dark:text-slate-300">{nextStep[1]}</p>

                {pending && daysLeft !== null && (
                  <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/80 p-3.5 ring-1 ring-white dark:bg-white/5 dark:ring-white/10">
                    <Ring value={(Math.max(daysLeft, 0) / 30) * 100} urgent={urgent} days={Math.max(daysLeft, 0)} />
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-slate-500">Délai de réponse</p>
                      <p className={`text-[15px] font-extrabold leading-snug ${urgent ? "text-amber-700 dark:text-amber-300" : "text-[#0F9691] dark:text-[#5EE0DA]"}`}>{daysLeft > 0 ? `${daysLeft} jour${daysLeft > 1 ? "s" : ""} restant${daysLeft > 1 ? "s" : ""}` : "Expire aujourd'hui"}</p>
                      {p.expires_at && <p className="mt-0.5 text-[12px] text-slate-500">avant le {fmtDate(p.expires_at)}</p>}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3">
                  {pending && isReceiver && (
                    <>
                      <button disabled={busy} onClick={() => ask("accept")} className={BTN_PRIMARY}><IcCheck size={16} /> Accepter la proposition</button>
                      <button disabled={busy} onClick={() => ask("decline")} className={BTN_GHOST}>Refuser</button>
                    </>
                  )}
                  {pending && isSender && <button disabled={busy} onClick={() => ask("cancel")} className={BTN_GHOST}>Annuler la proposition</button>}
                  {p.status === "draft" && isSender && (
                    <>
                      <button disabled={busy} onClick={() => act("submit", "Proposition envoyée !", `${offerCompany.name || "L'entreprise"} a été notifiée.`)} className={BTN_PRIMARY}>Envoyer la proposition</button>
                      <button onClick={() => setEditing(true)} className={BTN_GHOST}>Modifier le brouillon</button>
                    </>
                  )}
                  {mission && <Link to={`/missions/${mission.id}`} className={BTN_PRIMARY}>Voir la mission</Link>}
                </div>
              </section>
            )}

            {/* Talent */}
            <section className={`${SURFACE} p-5`}>
              <p className="mb-3 text-[12.5px] font-extrabold text-[#0F9691] dark:text-[#5EE0DA]">Talent</p>
              <div className="flex items-center gap-3.5">
                <Pic src={avatar} name={talentName} size={56} shape="soft" />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-extrabold text-[#0B3445] dark:text-white">{talentName}</p>
                  <p className="truncate text-[12.5px] text-slate-500">{headline}</p>
                </div>
              </div>
              {skills.length > 0 && <div className="mt-4"><SkillChips skills={skills} max={8} /></div>}
              {profile.id && <Link to={`/talents/${profile.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0F9691] hover:underline dark:text-[#5EE0DA]">Voir le profil complet <IcArrowRight size={14} /></Link>}
            </section>

            {/* Contact de l'autre entreprise */}
            <section className={`${SURFACE} p-5`}>
              <p className="mb-3 text-[12.5px] font-extrabold text-[#0F9691] dark:text-[#5EE0DA]">{isSender ? "Entreprise destinataire" : "Entreprise émettrice"}</p>
              <div className="flex items-center gap-3.5">
                <Pic src={companyLogo(other)} name={other.name} size={52} shape="soft" />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-extrabold text-[#0B3445] dark:text-white">{other.name || "—"}</p>
                  <p className="truncate text-[12.5px] text-slate-500">{[other.city, other.country].filter(Boolean).join(", ")}{other.is_verified ? " · vérifiée" : ""}</p>
                </div>
              </div>
              {other.owner_user_id && (
                <Link to={{ pathname: "/messages", search: `?to=${other.owner_user_id}&name=${encodeURIComponent(other.name || "")}` }} className={`${BTN_GHOST} mt-4 gap-2`}>
                  <IcMsg size={15} /> Envoyer un message
                </Link>
              )}
            </section>
          </aside>
        </div>
      </main>

      {editing && (
        <ProposalFormModal offer={offer} companies={[]} proposal={p} onClose={() => setEditing(false)}
          onSaved={(msg) => { setEditing(false); load(true); setDone({ title: msg.replace(/^✅\s*/, ""), text: "Vos modifications sont enregistrées." }); }} />
      )}
      {confirm && (
        <ConfirmDialog title={confirm.title} text={confirm.text} confirmLabel={confirm.label} danger={confirm.danger} busy={busy} onConfirm={confirm.run} onCancel={() => setConfirm(null)} />
      )}
      {done && (
        <SuccessScreen title={done.title} text={done.text}
          actionLabel={done.missionId ? "Voir la mission" : "Continuer"}
          onClose={() => { const m = done.missionId; setDone(null); if (m) navigate(`/missions/${m}`); }} />
      )}
      {failure && <ErrorDialog text={failure} onClose={() => setFailure(null)} />}
    </AppShell>
  );
}