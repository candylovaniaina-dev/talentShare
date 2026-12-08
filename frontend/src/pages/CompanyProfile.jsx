/* Emplacement : src/pages/CompanyProfile.jsx
 * Refonte UI/UX complète de « Mon activité · Profil » (espace entreprise).
 * Mêmes appels API, mêmes données, mêmes règles métier, mêmes modales.
 *
 * Correctifs majeurs :
 *  - Le rechargement intempestif est supprimé : l'ancien code relançait loadCompany() (qui affiche
 *    le loader plein écran et démonte toute la page) à chaque focus de la fenêtre, à chaque
 *    changement de visibilité et une seconde fois dès que company.id changeait.
 *    Désormais : chargement initial unique + rafraîchissement SILENCIEUX et limité (60 s).
 *  - Messages : toasts partagés (src/context/ToastContext.jsx via ui/Feedback.jsx), plus d'écran plein.
 *
 * Direction artistique Aqua : fond lumineux d'AppShell, panneaux de verre, accents turquoise.
 * Police : Plus Jakarta Sans. */

import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { countries } from "../utils/countries";
import { cities } from "../utils/cities";
import { CONTRACTS, formatDate } from "../utils/contracts";
import SuggestedTalentsSection from "../components/talents/SuggestedTalentsSection";
import CompanyOnboarding from "./CreateCompanyPage";
import ProposeTalentModal from "../components/resource-sharing/ProposeTalentModal";
import CreateOfferModal from "../components/publications/CreateJobOfferModal";
import CompanyUniversityRequests from "../components/university/CompanyUniversityRequests";
import { FeedbackHost, notify as showToast, askConfirm } from "../components/ui/Feedback";

import {
  Building2, MapPin, Globe, Phone, Users, Edit, Camera, X, Plus,
  Trash2, CheckCircle, AlertCircle, Loader2, Save, Building,
  Link2, ShieldCheck, Search, Mail, ArrowRight, ArrowUpRight,
  Layers, Star, Calendar, FileText, Clock, Heart, Badge,
  MessageCircle, Send, Zap, Euro, Quote, UserPlus, BadgeCheck, RefreshCw,
  Flame, GraduationCap, RotateCcw, Repeat, ClipboardList, Sparkles,
  Briefcase, ChevronDown, ChevronUp, ExternalLink, TrendingUp, Handshake,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*                                 CONSTANTES                                 */
/* -------------------------------------------------------------------------- */

const COMPANY_SIZES = [
  { value: "1-10", label: "1-10 employés" },
  { value: "11-50", label: "11-50 employés" },
  { value: "51-200", label: "51-200 employés" },
  { value: "201-500", label: "201-500 employés" },
  { value: "501-1000", label: "501-1000 employés" },
  { value: "1000+", label: "1000+ employés" },
];

const DEFAULT_MONTHS = { internship: 3, apprenticeship: 12, fixed_term: 6 };

/* Types de recrutement réellement disponibles à la création (cf. CreateJobOfferModal) */
const OFFER_TYPE_OPTIONS = [
  { value: "internship", label: "Stage", hint: "Durée déterminée", icon: GraduationCap, accent: "blue", note: `${DEFAULT_MONTHS.internship} mois par défaut` },
  { value: "apprenticeship", label: "Alternance", hint: "Rythme école / entreprise", icon: RotateCcw, accent: "violet", note: `${DEFAULT_MONTHS.apprenticeship} mois par défaut` },
  { value: "fixed_term", label: "CDD", hint: "Contrat à durée déterminée", icon: Calendar, accent: "amber", note: `${DEFAULT_MONTHS.fixed_term} mois par défaut` },
  { value: "permanent", label: "Recrutement permanent", hint: "CDI · sans date de fin", icon: ShieldCheck, accent: "teal", note: "Période d'essai possible" },
];

const OFFER_TYPE_LABELS = {
  internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD",
  permanent: "Recrutement permanent", first_job: "Recrutement permanent",
  junior_mission: "Mission junior", freelance: "Freelance", student_project: "Projet étudiant",
};

const CONTRACT_GROUPS = [
  { id: "interns", label: "Stagiaires", types: ["internship"], icon: GraduationCap, accent: "blue" },
  { id: "apprentices", label: "Alternants", types: ["apprenticeship"], icon: RotateCcw, accent: "violet" },
  { id: "fixed", label: "Salariés CDD", types: ["fixed_term"], icon: Calendar, accent: "amber" },
  { id: "permanent", label: "Salariés permanents (CDI)", types: ["permanent"], icon: ShieldCheck, accent: "teal" },
];

const employeeContract = (e) => e.contract_type || "permanent";

const employeesOfGroup = (list, groupId) =>
  groupId === "all"
    ? list
    : list.filter((e) =>
        CONTRACT_GROUPS.find((g) => g.id === groupId)?.types.includes(employeeContract(e))
      );

const toBorrowedPerson = (m) => ({
  id: `b-${m.id}`, is_borrowed: true, has_account: true, raw: m,
  user: { name: m.talent?.name }, first_name: m.talent?.name,
  position: m.talent?.headline, photo_path: m.talent?.avatar_url,
  contract_type: "temporary", start_date: m.start_at, end_date: m.end_at, lender: m.lender,
});

const peopleOfGroup = (employees, borrowed, g) => (g === "borrowed" ? borrowed : employeesOfGroup(employees, g));

const addMonthsISO = (iso, n) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
};

const dayDiff = (iso) => {
  if (!iso) return null;
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d - t) / 86400000);
};

const returnLabel = (iso) => {
  const n = dayDiff(iso);
  if (n === null) return "";
  if (n < 0) return "terminé";
  if (n === 0) return "aujourd'hui";
  if (n === 1) return "demain";
  if (n < 30) return `dans ${n} jours`;
  return `dans ${Math.round(n / 30.4)} mois`;
};

const elapsedPct = (start, end) => {
  const s = start ? new Date(`${String(start).slice(0, 10)}T00:00:00`) : null;
  const e = end ? new Date(`${String(end).slice(0, 10)}T00:00:00`) : null;
  if (!s || !e || e <= s) return null;
  return Math.min(100, Math.max(0, Math.round(((Date.now() - s) / (e - s)) * 100)));
};

const workDays = (a, b) => {
  if (!a || !b) return 0;
  const s = new Date(`${String(a).slice(0, 10)}T00:00:00`);
  const e = new Date(`${String(b).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  let n = 0;
  for (const c = new Date(s); c <= e; c.setDate(c.getDate() + 1)) { const w = c.getDay(); if (w !== 0 && w !== 6) n++; }
  return n;
};

const EMPTY_FORM = {
  name: "", description: "", industry: "", country: "Madagascar", city: "",
  website: "", address: "", phone: "", size: "", latitude: "", longitude: "",
};

const API_BASE = "http://localhost:8001";

/* Champs de formulaire (les modales héritent automatiquement de ce style) */
const inputCls =
  "w-full rounded-xl border border-[#0B3445]/12 bg-white/85 px-3.5 py-2.5 text-sm font-medium text-[#0B3445] placeholder:text-[#0B3445]/40 shadow-[inset_0_1px_2px_rgba(11,52,69,0.05)] transition focus:border-[#16B8B1] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0A1230] dark:text-white";

/* Panneau flottant en verre */
const card =
  "ts-rise rounded-[28px] border border-white/90 bg-white/70 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)] dark:border-white/10 dark:bg-[#0F2338]/80";

/* Tuiles d'icône dégradées aux couleurs Aqua */
const TILE = {
  navy: "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
  teal: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
  blue: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
  amber: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  violet: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
};

const GLOW = {
  navy: "shadow-[0_14px_24px_-10px_rgba(11,52,69,0.7)]",
  teal: "shadow-[0_14px_24px_-10px_rgba(22,184,177,0.85)]",
  blue: "shadow-[0_14px_24px_-10px_rgba(79,155,240,0.8)]",
  amber: "shadow-[0_14px_24px_-10px_rgba(245,165,36,0.8)]",
  violet: "shadow-[0_14px_24px_-10px_rgba(139,124,240,0.8)]",
};

const HEX = { navy: "#0B3445", teal: "#16B8B1", blue: "#4F9BF0", amber: "#F5A524", violet: "#8B7CF0" };

/* -------------------------------------------------------------------------- */
/*                                  HELPERS                                   */
/* -------------------------------------------------------------------------- */

function buildImageUrl(pathOrUrl, fallback = null) {
  if (!pathOrUrl) return fallback;
  if (pathOrUrl.startsWith("http")) return pathOrUrl;

  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl.slice(1) : pathOrUrl;

  if (cleanPath.startsWith("storage/")) {
    return `${API_BASE}/${cleanPath}`;
  }
  return `${API_BASE}/storage/${cleanPath}`;
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(0, Math.floor(diff / 60000));
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `il y a ${days}j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

const asList = (res) =>
  Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : [];

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Compteur animé : repart de la valeur précédente (pas de retour à 0 à chaque mise à jour) */
function useCountUp(target = 0, duration = 900) {
  const [val, setVal] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (prefersReducedMotion()) { setVal(target); prev.current = target; return undefined; }
    const from = prev.current;
    let raf; const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

/* Nombre d'éléments créés par semaine sur les N dernières semaines (données réelles) */
function weeklyCounts(dates = [], weeks = 8) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (weeks - 1) * 7);
  const starts = Array.from({ length: weeks }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i * 7); return d.getTime(); });
  return starts.map((a, i) => {
    const b = i < weeks - 1 ? starts[i + 1] : Infinity;
    return dates.filter((x) => { const t = x ? new Date(x).getTime() : NaN; return !Number.isNaN(t) && t >= a && t < b; }).length;
  });
}

const dayGroupOf = (dateStr) => {
  const d = dateStr ? new Date(dateStr) : null;
  if (!d || Number.isNaN(d.getTime())) return "Plus ancien";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.floor((today - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return "Aujourd'hui";
  if (days < 7) return "Cette semaine";
  if (days < 31) return "Ce mois-ci";
  return "Plus ancien";
};

const GROUP_ORDER = ["Aujourd'hui", "Cette semaine", "Ce mois-ci", "Plus ancien"];

const REQUEST_STATUS = {
  open: "Ouverte", published: "Publiée", closed: "Clôturée", draft: "Brouillon",
  filled: "Pourvue", cancelled: "Annulée", expired: "Expirée",
};

/* Missions (propositions acceptées), publications (offres) et demandes de ressources */
function buildActivities(myOffers = [], myProposals = [], myRequests = []) {
  const list = [];

  myProposals.forEach((p) => {
    if (p.status === "accepted" || p.mission) {
      let displayStatus = "En cours";
      let tone = "positive";

      if (p.mission?.status === "completed") { displayStatus = "Terminée"; tone = "neutral"; }
      else if (p.mission?.status === "cancelled") { displayStatus = "Annulée"; tone = "danger"; }
      else if (p.interview_status === "validated") { displayStatus = "En cours"; }
      else { displayStatus = "Validée"; tone = "info"; }

      const missionTitle =
        p.mission?.title ||
        p.resource_request?.title ||
        p.resource_offer?.title ||
        p.job_offer?.title ||
        `Mission de ${p.profile?.user?.name || "un talent"}`;

      const start = p.mission?.start_at || p.start_at || null;
      const end = p.mission?.end_at || p.end_at || null;

      list.push({
        id: `prop-${p.id}`, rawId: p.id, type: "mission",
        title: missionTitle,
        subtitle: `Avec ${p.profile?.user?.name || "un talent"}`,
        date: p.updated_at || p.created_at, status: displayStatus, tone,
        meta: {
          talent: p.profile?.user?.name || null,
          headline: p.profile?.headline || null,
          start, end, pct: elapsedPct(start, end),
          missionId: p.mission?.id || null,
        },
      });
    }
  });

  myOffers.forEach((o) => {
    list.push({
      id: `offer-${o.id}`, rawId: o.id, type: "publication",
      title: o.title || "Offre sans titre",
      subtitle: "Recrutement",
      date: o.created_at,
      status: o.status === "published" ? "Publiée" : "Brouillon",
      tone: o.status === "published" ? "positive" : "neutral",
      meta: {
        category: OFFER_TYPE_LABELS[o.offer_type] || o.offer_type || null,
        city: o.city || null,
        remote: !!o.remote,
        deadline: o.application_deadline || null,
        applications: o.applications_count,
        published: o.status === "published",
      },
    });
  });

  myRequests.forEach((r) => {
    list.push({
      id: `req-${r.id}`, rawId: r.id, type: "request",
      title: r.title || "Demande sans titre",
      subtitle: "Demande de ressources",
      date: r.created_at,
      status: REQUEST_STATUS[r.status] || "Publiée",
      tone: r.status === "closed" || r.status === "cancelled" || r.status === "expired" ? "neutral" : "positive",
      meta: {
        city: r.city || null,
        urgent: r.urgency === "urgent",
        budget: r.budget_min && r.budget_max ? `${r.budget_min}–${r.budget_max} €/j` : null,
        skills: Array.isArray(r.skills) ? r.skills.length : 0,
        start: r.start_at || null, end: r.end_at || null,
      },
    });
  });

  return list.sort((a, b) => new Date(b.date) - new Date(a.date));
}

const TONES = {
  positive: "bg-[#16B8B1]/15 text-[#0B6F6B] ring-1 ring-[#16B8B1]/25 dark:text-[#5EE0DA]",
  info: "bg-[#4F9BF0]/12 text-[#1F5FB0] ring-1 ring-[#4F9BF0]/25 dark:text-blue-300",
  danger: "bg-rose-50 text-rose-600 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-400",
  neutral: "bg-[#0B3445]/[0.06] text-[#0B3445]/60 ring-1 ring-[#0B3445]/10 dark:bg-white/10 dark:text-slate-400",
};

/* -------------------------------------------------------------------------- */
/*                           PETITS COMPOSANTS UI                             */
/* -------------------------------------------------------------------------- */

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0B3445]/70 dark:text-slate-400">
        {Icon && <Icon size={12} className="text-[#16B8B1]" />} {label}
      </label>
      {children}
    </div>
  );
}

function Avatar({ path, name, size = "md", rounded = "full" }) {
  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-lg",
    xl: "h-24 w-24 text-2xl",
  };
  const roundedCls = rounded === "full" ? "rounded-full" : "rounded-2xl";
  const initials = (name || "?").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const [error, setError] = useState(false);
  useEffect(() => setError(false), [path]);

  if (!path || error) {
    return (
      <div className={`${sizes[size]} ${roundedCls} flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] font-extrabold text-[#06303A]`}>
        {initials}
      </div>
    );
  }

  return (
    <img
      src={buildImageUrl(path)}
      alt={name}
      onError={() => setError(true)}
      className={`${sizes[size]} shrink-0 ${roundedCls} border border-white bg-white object-cover shadow-sm dark:border-white/10`}
    />
  );
}

function ProgressRing({ value, size = 80 }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90 drop-shadow-[0_8px_12px_rgba(22,184,177,0.3)]">
        <defs>
          <linearGradient id="cp-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7CF0E8" />
            <stop offset="100%" stopColor="#16B8B1" />
          </linearGradient>
        </defs>
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(11,52,69,0.08)" strokeWidth="8" />
        <circle
          cx="40" cy="40" r={r} fill="none" stroke="url(#cp-ring)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * value) / 100}
          style={{ transition: "stroke-dashoffset .9s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-base font-extrabold text-[#0B3445] dark:text-white">{value}%</span>
    </div>
  );
}

function MiniStat({ value, label }) {
  const n = useCountUp(value, 700);
  return (
    <div>
      <p className="text-lg font-extrabold tabular-nums text-[#0B3445] dark:text-white">{n}</p>
      <p className="text-[10px] font-semibold text-[#0B3445]/50 dark:text-slate-400">{label}</p>
    </div>
  );
}

/* Mini courbe d'évolution (données réelles uniquement) */
function Spark({ values = [], color = "#16B8B1" }) {
  const w = 86; const h = 28;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [2 + (i * (w - 4)) / Math.max(values.length - 1, 1), h - 4 - (v / max) * (h - 9)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const flat = values.every((v) => v === 0);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="shrink-0">
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={flat ? "2 4" : undefined} opacity={flat ? 0.45 : 1} />
      {!flat && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.8" fill="#fff" stroke={color} strokeWidth="2" />}
    </svg>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-5">
      {[0, 1, 2].map((i) => <div key={i} className="ts-skel h-56 rounded-[28px]" style={{ animationDelay: `${i * 120}ms` }} />)}
    </div>
  );
}

function EmptyBox({ icon: Icon = FileText, title, text, children, tone = "teal" }) {
  return (
    <div className="rounded-[22px] border border-dashed border-[#0B3445]/15 bg-white/40 px-5 py-9 text-center">
      <span className={`ts-float mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${TILE[tone]} ${GLOW[tone]}`}>
        <Icon size={21} />
      </span>
      <p className="mt-3 text-sm font-extrabold text-[#0B3445] dark:text-slate-200">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-xs font-medium leading-5 text-[#0B3445]/55 dark:text-slate-400">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                     MODALE DE BASE                                         */
/* -------------------------------------------------------------------------- */

function ModalShell({ icon: Icon = Plus, title, subtitle, onClose, children, footer, size = "max-w-lg" }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="ts-root ts-fade fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B3445]/40 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`ts-pop flex max-h-[92vh] w-full ${size} flex-col overflow-hidden rounded-[30px] bg-white shadow-[0_40px_90px_-30px_rgba(11,52,69,0.6)] dark:bg-[#0F2338]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] px-6 py-5">
          <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/60 blur-2xl" />
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#0F9691] shadow-sm">
            <Icon size={20} />
          </span>
          <div className="relative min-w-0 flex-1">
            <h2 className="truncate text-lg font-extrabold tracking-tight text-[#0B3445]">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate text-[11px] font-semibold text-[#0B3445]/60">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-[#0B3445] transition hover:rotate-90 hover:bg-white"
          >
            <X size={17} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[#0B3445]/8 bg-[#EAF8FF]/60 px-6 py-3.5 dark:border-white/5 dark:bg-white/5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function ModalFooter({ onClose, formId, onSubmit, saving, disabled, label = "Enregistrer", icon: Icon = CheckCircle, cancelLabel = "Annuler" }) {
  const hasSubmit = !!(formId || onSubmit);
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        className="rounded-xl border border-[#0B3445]/10 bg-white px-4 py-2 text-xs font-bold text-[#0B3445]/70 transition hover:bg-[#EAF8FF] dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5"
      >
        {cancelLabel}
      </button>
      {hasSubmit && (
        <button
          type={formId ? "submit" : "button"}
          form={formId}
          onClick={onSubmit}
          disabled={saving || disabled}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-2 text-xs font-extrabold text-[#06303A] shadow-[0_10px_20px_-10px_rgba(22,184,177,0.85)] transition hover:-translate-y-px active:scale-95 disabled:opacity-50"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Icon size={14} />}
          {label}
        </button>
      )}
    </>
  );
}

function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {children}
    </div>
  );
}

function PhotoPicker({ preview, onPick, label }) {
  const ref = useRef(null);
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/60 p-3.5 dark:border-white/10 dark:bg-white/5">
      <div className="group relative cursor-pointer" onClick={() => ref.current?.click()}>
        {preview ? (
          <img src={preview} alt="aperçu" className="h-16 w-16 rounded-full border-2 border-white object-cover shadow" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-[#0B3445]/25 bg-white text-[#0B3445]/40 dark:border-white/20 dark:bg-white/5">
            <Camera size={20} />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-[#0B3445]/55 opacity-0 transition group-hover:opacity-100">
          <span className="text-[9px] font-bold text-white">Changer</span>
        </div>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={onPick} />
      </div>
      <div>
        <p className="text-sm font-bold text-[#0B3445] dark:text-white">{label}</p>
        <p className="text-xs text-[#0B3445]/50">Optionnel · 2 Mo maximum</p>
      </div>
    </div>
  );
}

function AccountFound({ user }) {
  if (!user) return null;
  return (
    <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-2.5">
      <CheckCircle size={16} className="shrink-0 text-[#16B8B1]" />
      <p className="truncate text-xs font-bold text-[#0B6F6B] dark:text-[#16B8B1]">Compte trouvé : {user.name}</p>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/50 p-3 dark:border-white/10 dark:bg-white/5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#16B8B1] shadow-sm dark:bg-white/10">
        <Icon size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-[#0B3445]/45">{label}</p>
        <p className="mt-0.5 truncate text-sm font-bold text-[#0B3445] dark:text-white">{value}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                  1. CARTE D'IDENTITÉ DE L'ENTREPRISE                       */
/* -------------------------------------------------------------------------- */

function InfoChip({ icon: Icon, label, value, href, onAdd }) {
  if (!value) {
    return (
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#0B3445]/20 bg-white/40 px-3 py-1.5 text-[11px] font-bold text-[#0B3445]/50 transition hover:border-[#16B8B1] hover:bg-white/80 hover:text-[#0F9691]"
      >
        <Plus size={11} /> {label}
      </button>
    );
  }
  const cls = "inline-flex max-w-full items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-[12px] font-bold text-[#0B3445] ring-1 ring-white";
  const inner = (
    <>
      <Icon size={13} className="shrink-0 text-[#16B8B1]" />
      <span className="truncate">{value}</span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={`${cls} transition hover:bg-white hover:text-[#0F9691]`}>
      {inner}
      <ExternalLink size={11} className="shrink-0 opacity-50" />
    </a>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

function IdentityHero({ company, sizeLabel, location, onEdit, onVerify }) {
  const [open, setOpen] = useState(false);
  const description = company.description || "";
  const long = description.length > 220;

  const website = company.website
    ? (company.website.startsWith("http") ? company.website : `https://${company.website}`)
    : null;

  return (
    <section className={`${card} relative overflow-hidden`}>
      {/* Bandeau Aqua */}
      <div className="relative h-24 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] sm:h-28">
        <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute right-10 top-0 h-32 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-[#E4DCFF]/80 blur-2xl" />
      </div>

      <div className="relative px-5 pb-5 sm:px-7 sm:pb-6">
        <div className="-mt-12 flex flex-wrap items-end gap-4">
          <span className="ts-float relative shrink-0 rounded-[26px] border-4 border-white bg-white shadow-[0_18px_30px_-14px_rgba(11,52,69,0.5)]">
            <Avatar path={company.logo_url || company.logo_path} name={company.name} size="xl" rounded="lg" />
            {company.is_verified && (
              <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] ring-4 ring-white" title="Entreprise vérifiée">
                <BadgeCheck size={15} />
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1 basis-56 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-[#0B3445] dark:text-white sm:text-2xl">{company.name}</h1>
              {company.is_verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/15 px-2.5 py-1 text-[10px] font-extrabold text-[#0B6F6B] ring-1 ring-[#16B8B1]/25">
                  <BadgeCheck size={12} /> Vérifiée
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold text-amber-700 ring-1 ring-amber-200">
                  <ShieldCheck size={12} /> Non vérifiée
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-semibold text-[#0B3445]/55">
              {[company.industry, sizeLabel].filter(Boolean).join(" · ") || "Complétez les informations de votre entreprise"}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1">
            {!company.is_verified && (
              <button type="button" onClick={onVerify} className="ts-company-btn ts-company-secondary">
                <ShieldCheck size={13} /> Demander la vérification
              </button>
            )}
            <button type="button" onClick={onEdit} className="ts-company-btn ts-company-primary">
              <Edit size={13} /> Modifier
            </button>
          </div>
        </div>

        {/* Présentation */}
        <div className="mt-5">
          {description ? (
            <>
              <p className={`whitespace-pre-line text-[14px] font-medium leading-7 text-[#0B3445]/75 dark:text-slate-300 ${open ? "" : "line-clamp-3"}`}>{description}</p>
              {long && (
                <button type="button" onClick={() => setOpen((v) => !v)} className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-[#0F9691] hover:underline">
                  {open ? <>Voir moins <ChevronUp size={13} /></> : <>Voir plus <ChevronDown size={13} /></>}
                </button>
              )}
            </>
          ) : (
            <button type="button" onClick={onEdit} className="w-full rounded-2xl border border-dashed border-[#0B3445]/20 bg-white/40 px-4 py-3 text-left text-[13px] font-semibold text-[#0B3445]/50 transition hover:border-[#16B8B1] hover:bg-white/70">
              Présentez votre entreprise, vos domaines d'expertise et vos valeurs : une description claire aide les talents à mieux vous connaître.
            </button>
          )}
        </div>

        {/* Informations professionnelles */}
        <div className="mt-4 flex flex-wrap gap-2">
          <InfoChip icon={Layers} label="Secteur" value={company.industry} onAdd={onEdit} />
          <InfoChip icon={Users} label="Taille" value={company.size ? sizeLabel : ""} onAdd={onEdit} />
          <InfoChip icon={MapPin} label="Localisation" value={location} onAdd={onEdit} />
          <InfoChip icon={Globe} label="Site web" value={company.website} href={website} onAdd={onEdit} />
          <InfoChip icon={Phone} label="Téléphone" value={company.phone} onAdd={onEdit} />
          <InfoChip icon={Building2} label="Adresse" value={company.address} onAdd={onEdit} />
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                  2. ZONE DE PUBLICATION                                    */
/* -------------------------------------------------------------------------- */

function PublishComposer({ onPick, launching, publishedCount, draftCount, onSeeMine }) {
  return (
    <section className={`${card} relative overflow-hidden p-5 sm:p-6`} aria-label="Publier un recrutement">
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#A8EDE8]/60 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-64 rounded-full bg-[#E4DCFF]/70 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3.5">
         
          <div className="min-w-0">
            <h2 className="text-[16px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Publier un recrutement</h2>
            <p className="mt-0.5 text-xs font-medium leading-5 text-[#0B3445]/55 dark:text-slate-400">
              Choisissez un type de contrat : le formulaire s'adapte (durée, essai, rémunération) et l'aperçu se met à jour en direct.
            </p>
          </div>
        </div>
        <button type="button" onClick={onSeeMine} className="ts-company-btn ts-company-secondary shrink-0">
          Mes publications <ArrowRight size={13} />
        </button>
      </div>

      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {OFFER_TYPE_OPTIONS.map((o) => {
          const busy = launching === o.value;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => onPick(o.value)}
              disabled={!!launching}
              aria-label={`Publier : ${o.label}`}
              className="group relative overflow-hidden rounded-[22px] bg-white/65 p-4 text-left ring-1 ring-white transition duration-300 hover:-translate-y-1 hover:bg-white/95 hover:shadow-[0_22px_36px_-22px_rgba(11,52,69,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] active:translate-y-0 disabled:cursor-wait disabled:opacity-70"
            >
              <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full opacity-25 blur-2xl transition group-hover:opacity-45" style={{ background: HEX[o.accent] }} />
              <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${TILE[o.accent]} ${GLOW[o.accent]}`}>
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/40 via-white/0 to-transparent" />
                {busy ? <Loader2 size={20} className="relative animate-spin" /> : <o.icon size={20} className="relative" />}
              </span>
              <span className="relative mt-3 block text-[14px] font-extrabold leading-tight text-[#0B3445] dark:text-white">{o.label}</span>
              <span className="relative mt-0.5 block text-[11px] font-medium text-[#0B3445]/50">{o.hint}</span>
              <span className="relative mt-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#0B3445]/[0.06] px-2.5 py-1 text-[10px] font-bold text-[#0B3445]/60">{o.note}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0F9691] shadow-sm transition group-hover:bg-[#16B8B1] group-hover:text-white">
                  <ArrowUpRight size={14} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-[#0B3445]/55">
        <span className="inline-flex items-center gap-1.5"><Zap size={12} className="text-[#16B8B1]" /> Publication immédiate, visible par tous les talents du réseau</span>
        <span className="inline-flex items-center gap-1.5"><FileText size={12} className="text-[#16B8B1]" /> {publishedCount} en ligne{draftCount > 0 ? ` · ${draftCount} brouillon${draftCount > 1 ? "s" : ""}` : ""}</span>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                  3. STATISTIQUES DE L'ENTREPRISE                           */
/* -------------------------------------------------------------------------- */

function KpiCell({ icon: Icon, tone = "navy", label, value, suffix = "", hint, spark, progress, onClick }) {
  const n = useCountUp(value, 800);
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex min-w-0 flex-col gap-3 bg-white/65 p-4 text-left transition duration-300 hover:bg-white/95 focus:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[#16B8B1] sm:p-5"
    >
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:scale-110 group-hover:-rotate-3 ${TILE[tone]} ${GLOW[tone]}`}>
          <Icon size={16} />
        </span>
        <p className="min-w-0 flex-1 truncate text-[11px] font-extrabold uppercase tracking-wide text-[#0B3445]/50">{label}</p>
        <ArrowUpRight size={14} className="shrink-0 text-[#0B3445]/20 transition group-hover:text-[#16B8B1]" />
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums text-[#0B3445] dark:text-white">
          {n}
          {suffix && <span className="ml-0.5 text-lg font-bold text-[#0B3445]/40">{suffix}</span>}
        </p>
        {spark && <Spark values={spark} color={HEX[tone]} />}
      </div>

      {typeof progress === "number" && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/[0.08]">
          <div className="h-full rounded-full bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1] transition-all duration-700" style={{ width: `${progress}%` }} />
        </div>
      )}

      {hint && <p className="truncate text-[11px] font-semibold text-[#0B3445]/50">{hint}</p>}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                  4. SUIVI DE L'ACTIVITÉ                                    */
/* -------------------------------------------------------------------------- */

const ACT_META = {
  mission: { label: "Mission", icon: Zap, tone: "teal", text: "text-[#0B6F6B]" },
  publication: { label: "Publication", icon: FileText, tone: "blue", text: "text-[#1F5FB0]" },
  request: { label: "Demande", icon: ClipboardList, tone: "violet", text: "text-[#5B49C9]" },
};

function MetaChip({ icon: Icon, children, tone = "slate" }) {
  const cls = tone === "rose"
    ? "bg-rose-50 text-rose-600 ring-rose-100"
    : "bg-white/75 text-[#0B3445]/65 ring-white";
  return (
    <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ring-1 ${cls}`}>
      {Icon && <Icon size={10} />} {children}
    </span>
  );
}

function ActivityCard({ a, onOpen, navigate }) {
  const meta = ACT_META[a.type];
  const m = a.meta || {};
  const Icon = meta.icon;

  return (
    <div className="group relative flex gap-3.5 rounded-2xl bg-white/60 p-3.5 ring-1 ring-white transition duration-200 hover:bg-white/95 hover:shadow-[0_18px_30px_-22px_rgba(11,52,69,0.45)]">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:scale-105 ${TILE[meta.tone]} ${GLOW[meta.tone]}`}>
        <Icon size={16} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`text-[10px] font-extrabold uppercase tracking-wide ${meta.text}`}>{meta.label}</span>
          {m.category && <span className="rounded-full bg-[#0B3445]/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#0B3445]/60">{m.category}</span>}
          {m.urgent && <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600"><Zap size={9} /> Urgent</span>}
          <span className={`ml-auto rounded-full px-2.5 py-1 text-[10px] font-bold ${TONES[a.tone] || TONES.neutral}`}>{a.status}</span>
        </div>

        <button type="button" onClick={() => onOpen(a)} className="mt-1 block w-full truncate text-left text-sm font-extrabold text-[#0B3445] transition hover:text-[#0F9691] dark:text-slate-100">
          {a.title}
        </button>
        <p className="truncate text-xs font-medium text-[#0B3445]/50">{a.subtitle}{m.headline ? ` · ${m.headline}` : ""}</p>

        {/* Informations propres à chaque type */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {a.type === "publication" && (
            <>
              {m.city && <MetaChip icon={MapPin}>{m.city}</MetaChip>}
              {m.remote && <MetaChip icon={Globe}>Télétravail</MetaChip>}
              {m.deadline && <MetaChip icon={Calendar}>Limite {formatDate(m.deadline)}</MetaChip>}
              {m.applications !== undefined && m.applications !== null && <MetaChip icon={Users}>{m.applications} candidature{Number(m.applications) > 1 ? "s" : ""}</MetaChip>}
            </>
          )}
          {a.type === "mission" && (
            <>
              {m.start && m.end && <MetaChip icon={Calendar}>{formatDate(m.start)} → {formatDate(m.end)}</MetaChip>}
              {m.end && dayDiff(m.end) !== null && dayDiff(m.end) >= 0 && <MetaChip icon={Clock}>Fin {returnLabel(m.end)}</MetaChip>}
            </>
          )}
          {a.type === "request" && (
            <>
              {m.city && <MetaChip icon={MapPin}>{m.city}</MetaChip>}
              {m.budget && <MetaChip icon={Euro}>{m.budget}</MetaChip>}
              {m.skills > 0 && <MetaChip icon={Layers}>{m.skills} compétence{m.skills > 1 ? "s" : ""}</MetaChip>}
              {m.start && m.end && <MetaChip icon={Calendar}>{formatDate(m.start)} → {formatDate(m.end)}</MetaChip>}
            </>
          )}
        </div>

        {a.type === "mission" && m.pct != null && (
          <div className="mt-2.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/[0.08]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1] transition-all duration-700" style={{ width: `${m.pct}%` }} />
            </div>
            <p className="mt-1 text-[10px] font-bold text-[#0B3445]/45">{m.pct}% du temps écoulé</p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => onOpen(a)} className="inline-flex items-center gap-1 rounded-lg bg-[#0B3445]/[0.06] px-2.5 py-1.5 text-[11px] font-bold text-[#0B3445]/75 transition hover:bg-[#16B8B1]/15 hover:text-[#0B6F6B]">
            {a.type === "mission" ? "Voir la proposition" : "Ouvrir"} <ArrowRight size={11} />
          </button>
          {a.type === "publication" && m.published && (
            <button type="button" onClick={() => navigate(`/job-offers/${a.rawId}/applications`)} className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-2.5 py-1.5 text-[11px] font-extrabold text-[#06303A] transition hover:-translate-y-px">
              <Users size={11} /> Candidatures
            </button>
          )}
          {a.type === "mission" && m.missionId && (
            <button type="button" onClick={() => navigate(`/missions/${m.missionId}`)} className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-2.5 py-1.5 text-[11px] font-extrabold text-[#06303A] transition hover:-translate-y-px">
              <Zap size={11} /> Voir la mission
            </button>
          )}
        </div>
      </div>

      <time className="hidden shrink-0 text-[10px] font-bold text-[#0B3445]/40 sm:block">{timeAgo(a.date)}</time>
    </div>
  );
}

function ActivityCenter({ activities, loading, onOpen, navigate, onPublish }) {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);

  const counts = {
    all: activities.length,
    mission: activities.filter((a) => a.type === "mission").length,
    publication: activities.filter((a) => a.type === "publication").length,
    request: activities.filter((a) => a.type === "request").length,
  };
  const filters = [
    { id: "all", label: "Tout" },
    { id: "mission", label: "Missions" },
    { id: "publication", label: "Publications" },
    { id: "request", label: "Demandes" },
  ];

  const filtered = activities.filter((a) => filter === "all" || a.type === filter);
  const visible = expanded ? filtered : filtered.slice(0, 6);

  const groups = GROUP_ORDER
    .map((label) => ({ label, items: visible.filter((a) => dayGroupOf(a.date) === label) }))
    .filter((g) => g.items.length > 0);

  const emptyCopy = {
    all: { t: "Aucune activité pour le moment", x: "Vos publications, demandes et missions apparaîtront ici dès leur création." },
    mission: { t: "Aucune mission en cours", x: "Les missions démarrent lorsqu'une proposition est acceptée." },
    publication: { t: "Aucune publication", x: "Publiez votre première offre pour entrer en contact avec des talents." },
    request: { t: "Aucune demande de ressources", x: "Vos demandes de ressources publiées apparaîtront ici." },
  }[filter];

  return (
    <section className={`${card} overflow-hidden`}>
      <div className="flex flex-col gap-3 border-b border-[#0B3445]/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${TILE.blue} ${GLOW.blue}`}><TrendingUp size={17} /></span>
          <div>
            <h2 className="text-[15px] font-extrabold text-[#0B3445] dark:text-white">Suivi de votre activité</h2>
            <p className="mt-0.5 text-[11px] font-semibold text-[#0B3445]/50">Publications, demandes et missions, de la plus récente à la plus ancienne.</p>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-[#0B3445]/[0.06] p-1 ts-noscroll" role="tablist" aria-label="Filtrer l'activité">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => { setFilter(f.id); setExpanded(false); }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                filter === f.id ? "bg-white text-[#0B3445] shadow-sm" : "text-[#0B3445]/55 hover:text-[#0B3445]"
              }`}
            >
              {f.label}
              <span className={`rounded-full px-1.5 text-[10px] tabular-nums ${filter === f.id ? "bg-[#16B8B1]/20 text-[#0B6F6B]" : "bg-[#0B3445]/10 text-[#0B3445]/50"}`}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 sm:px-6">
        {loading && activities.length === 0 ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="ts-skel h-24 rounded-2xl" style={{ animationDelay: `${i * 100}ms` }} />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyBox icon={Clock} tone="blue" title={emptyCopy.t} text={emptyCopy.x}>
            {(filter === "all" || filter === "publication") && (
              <button type="button" onClick={onPublish} className="ts-company-btn ts-company-primary"><Plus size={14} /> Publier une offre</button>
            )}
          </EmptyBox>
        ) : (
          <>
            <div className="space-y-5">
              {groups.map((g) => (
                <div key={g.label}>
                  <p className="mb-2.5 flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#0F9691]">
                    <span className="h-px w-4 bg-[#16B8B1]/50" /> {g.label}
                  </p>
                  <ol className="relative ml-2 space-y-2.5 border-l border-[#0B3445]/10 pl-4">
                    {g.items.map((a, i) => (
                      <li key={a.id} className="ts-rise relative" style={{ animationDelay: `${i * 40}ms` }}>
                        <span aria-hidden="true" className="absolute -left-[21px] top-5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#16B8B1] shadow-[0_0_8px_rgba(22,184,177,.7)]" />
                        <ActivityCard a={a} onOpen={onOpen} navigate={navigate} />
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            {filtered.length > 6 && (
              <button type="button" onClick={() => setExpanded((v) => !v)} className="mx-auto mt-4 flex items-center gap-1.5 rounded-xl bg-white/70 px-4 py-2 text-xs font-extrabold text-[#0F9691] ring-1 ring-white transition hover:bg-white">
                {expanded ? <>Réduire <ChevronUp size={14} /></> : <>Voir les {filtered.length - 6} autres <ChevronDown size={14} /></>}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                               TÉMOIGNAGES                                  */
/* -------------------------------------------------------------------------- */

function TestimonialsSection({ companyId }) {
  const [testimonials, setTestimonials] = useState(() => {
    try {
      const saved = localStorage.getItem(`testimonials_${companyId}`);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [showModal, setShowModal] = useState(false);

  const save = (list) => {
    setTestimonials(list);
    try { localStorage.setItem(`testimonials_${companyId}`, JSON.stringify(list)); } catch {}
  };

  const remove = async (id) => {
    const ok = await askConfirm({ title: "Supprimer ce témoignage ?", text: "Cette action est définitive.", confirmLabel: "Supprimer" });
    if (!ok) return;
    save(testimonials.filter((t) => t.id !== id));
  };

  return (
    <>
      <section className={`${card} p-5 sm:p-6`}>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${TILE.amber} ${GLOW.amber}`}><Quote size={17} /></span>
            <h3 className="text-[15px] font-extrabold text-[#0B3445] dark:text-white">Témoignages</h3>
          </div>
          <button onClick={() => setShowModal(true)} className="ts-company-btn ts-company-secondary">
            <Plus size={14} /> Ajouter
          </button>
        </div>

        {testimonials.length === 0 ? (
          <EmptyBox icon={Quote} tone="amber" title="Aucun témoignage pour l'instant" text="Les avis de vos partenaires et collaborateurs renforcent la confiance des talents." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {testimonials.map((t) => (
              <div key={t.id} className="ts-lift group relative rounded-2xl bg-white/60 p-4 ring-1 ring-white">
                <button
                  onClick={() => remove(t.id)}
                  aria-label="Supprimer"
                  className="absolute right-3 top-3 hidden rounded-md p-1 text-[#0B3445]/40 hover:bg-rose-50 hover:text-rose-500 group-hover:block"
                >
                  <X size={13} />
                </button>
                <div className="flex items-center gap-3">
                  <Avatar name={t.author} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">{t.author}</p>
                    {t.role && <p className="truncate text-xs text-[#0B3445]/50">{t.role}</p>}
                  </div>
                </div>
                <div className="mt-3 flex gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={13} fill={n <= t.rating ? "currentColor" : "none"} />
                  ))}
                </div>
                <p className="mt-2 text-sm leading-6 text-[#0B3445]/70 dark:text-slate-300">« {t.text} »</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {showModal && (
        <AddTestimonialModal
          onClose={() => setShowModal(false)}
          onSuccess={(entry) => {
            save([entry, ...testimonials]);
            setShowModal(false);
            showToast("Témoignage publié", "success");
          }}
        />
      )}
    </>
  );
}

function AddTestimonialModal({ onClose, onSuccess }) {
  const [author, setAuthor] = useState("");
  const [role, setRole] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [error, setError] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!author.trim()) return setError("Le nom est requis.");
    if (!text.trim()) return setError("Le témoignage est requis.");
    onSuccess({
      id: Date.now(),
      author: author.trim(),
      role: role.trim(),
      text: text.trim(),
      rating,
      date: new Date().toISOString(),
    });
  };

  return (
    <ModalShell
      icon={Quote}
      title="Ajouter un témoignage"
      subtitle="Partagez votre expérience avec cette entreprise."
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} formId="testimonial-form" label="Publier le témoignage" />}
    >
      <form id="testimonial-form" onSubmit={submit} className="space-y-5">
        <ErrorBox>{error}</ErrorBox>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={Users} label="Nom de la personne *">
            <input required value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Ex: Jean Dupont" className={inputCls} />
          </Field>
          <Field icon={Badge} label="Poste / relation">
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Ex: Directeur RH" className={inputCls} />
          </Field>
        </div>

        <Field icon={Quote} label="Témoignage *">
          <textarea required rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Décrivez votre expérience avec cette entreprise..." className={inputCls} />
          <p className="mt-1 text-xs text-[#0B3445]/45">{text.length} caractère{text.length > 1 ? "s" : ""}</p>
        </Field>

        <Field icon={Star} label="Note">
          <div className="flex items-center gap-1.5 pt-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} className="text-amber-400 transition hover:scale-125">
                <Star size={26} fill={n <= rating ? "currentColor" : "none"} />
              </button>
            ))}
            <span className="ml-2 text-sm font-bold text-[#0B3445]/55">{rating}/5</span>
          </div>
        </Field>
      </form>
    </ModalShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                  5. TALENTS EMPRUNTÉS                                      */
/* -------------------------------------------------------------------------- */

const BORROWED_STATUS = {
  active: { label: "Mission en cours", cls: TONES.positive },
  planned: { label: "Planifiée", cls: TONES.info },
  pending_employee: { label: "En attente du talent", cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
  trial: { label: "Période d'essai", cls: "bg-[#8B7CF0]/12 text-[#5B49C9] ring-1 ring-[#8B7CF0]/25" },
};

function BorrowedSection({ items, onOpen }) {
  const endingSoon = items.filter((p) => { const n = dayDiff(p.raw.end_at); return n !== null && n >= 0 && n <= 14; }).length;

  return (
    <section className={`${card} p-5 sm:p-6`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${TILE.violet} ${GLOW.violet}`}><Repeat size={17} /></span>
          <div>
            <h3 className="text-[15px] font-extrabold text-[#0B3445] dark:text-white">Talents empruntés</h3>
            <p className="mt-0.5 max-w-xl text-[11px] font-semibold leading-5 text-[#0B3445]/50">
              Des talents d'autres entreprises travaillent temporairement pour vous, puis retournent chez leur employeur.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {items.length > 0 && <span className="rounded-full bg-white/80 px-3 py-1.5 text-[11px] font-extrabold text-[#0B3445]/70 ring-1 ring-white">{items.length} en cours</span>}
          {endingSoon > 0 && <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold text-amber-700 ring-1 ring-amber-200">{endingSoon} retour{endingSoon > 1 ? "s" : ""} sous 14 j</span>}
          <Link to="/resource-offers/browse" className="ts-company-btn ts-company-secondary shrink-0">Trouver un talent</Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#E4DCFF]/70 via-white/60 to-[#A8EDE8]/50 p-5 ring-1 ring-white sm:p-6">
          <div className="grid items-center gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-base font-extrabold text-[#0B3445]">Renforcez votre équipe le temps d'une mission</p>
              <p className="mt-1.5 text-xs font-medium leading-5 text-[#0B3445]/60">
                Empruntez un talent à une autre entreprise du réseau : vous gagnez en agilité, l'employeur d'origine le retrouve ensuite.
              </p>
              <Link to="/resource-offers/browse" className="ts-company-btn ts-company-primary mt-4 inline-flex">
                <Search size={14} /> Explorer le marché des talents
              </Link>
            </div>
            <ul className="space-y-2">
              {[
                ["Compétences ciblées", "Un expert sur la durée exacte de votre besoin.", Sparkles],
                ["Sans recrutement long", "Mise à disposition cadrée par une mission.", Clock],
                ["Retour garanti", "Le talent revient chez son employeur à l'échéance.", Repeat],
              ].map(([t, x, I]) => (
                <li key={t} className="flex items-start gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-white">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${TILE.violet}`}><I size={14} /></span>
                  <span><span className="block text-xs font-extrabold text-[#0B3445]">{t}</span><span className="block text-[11px] font-medium text-[#0B3445]/55">{x}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((p) => {
            const m = p.raw;
            const pct = elapsedPct(m.start_at, m.end_at);
            const st = BORROWED_STATUS[m.status];
            const left = dayDiff(m.end_at);
            return (
              <button key={p.id} type="button" onClick={() => onOpen(m)}
                className="ts-lift group flex w-full flex-col gap-3 rounded-[22px] bg-white/65 p-4 text-left ring-1 ring-white hover:bg-white/95">
                <div className="flex items-start gap-3">
                  <Avatar path={m.talent?.avatar_url} name={m.talent?.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">{m.talent?.name}</p>
                    <p className="truncate text-xs font-bold text-[#0F9691]">{m.talent?.headline || "Poste non précisé"}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-semibold text-[#0B3445]/50"><Building2 size={11} className="shrink-0" /> {m.lender || "Autre entreprise"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${st?.cls || TONES.neutral}`}>{st?.label || "Temporaire"}</span>
                </div>

                {m.title && (
                  <p className="flex items-center gap-1.5 truncate rounded-xl bg-[#EAF8FF]/70 px-3 py-2 text-[11px] font-bold text-[#0B3445]/70"><FileText size={12} className="shrink-0 text-[#16B8B1]" /> <span className="truncate">{m.title}</span></p>
                )}

                {pct != null ? (
                  <div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/[0.08]">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#CFC6FF] via-[#8B7CF0] to-[#4F9BF0] transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[10px] font-bold text-[#0B3445]/50">
                      <span>{formatDate(m.start_at)}</span>
                      <span>{left !== null && left >= 0 ? `Retour ${returnLabel(m.end_at)}` : "Terminé"}</span>
                    </div>
                  </div>
                ) : (
                  m.start_at && <p className="text-[10px] font-bold text-[#0B3445]/50">Depuis le {formatDate(m.start_at)}</p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function BorrowedDetailModal({ item: m, onClose }) {
  const navigate = useNavigate();
  const pct = elapsedPct(m.start_at, m.end_at);
  const left = dayDiff(m.end_at);
  const days = workDays(m.start_at, m.end_at);
  const factor = Math.min(Number(m.workload_percent) || 100, 100) / 100;
  const budget = m.daily_rate ? m.daily_rate * days * factor : null;
  const lender = m.lender_company || {};

  const slug = m.talent?.portfolio?.slug || m.talent?.portfolio_slug;

  const statusLabel = { active: "Mission en cours", planned: "Mission planifiée", pending_employee: "En attente d'accord du talent", trial: "Période d'essai" }[m.status] || m.status;

  return (
    <ModalShell
      icon={Repeat}
      title="Talent emprunté"
      subtitle={m.talent?.headline || m.title}
      size="max-w-xl"
      onClose={onClose}
      footer={
        <>
          <ModalFooter onClose={onClose} cancelLabel="Fermer" />
          {lender.owner_user_id && (
            <button type="button" onClick={() => navigate(`/messages?to=${lender.owner_user_id}`)} className="ts-company-btn ts-company-secondary">
              Contacter {lender.name || "l'employeur"}
            </button>
          )}
          <button type="button" onClick={() => navigate(`/missions/${m.id}`)} className="ts-company-btn ts-company-primary">Voir la mission</button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        <Avatar path={m.talent?.avatar_url} name={m.talent?.name} size="xl" />
        <h3 className="mt-3 text-base font-extrabold text-[#0B3445] dark:text-white">{m.talent?.name}</h3>
        {m.talent?.headline && <p className="mt-1 text-sm font-bold text-[#0F9691]">{m.talent.headline}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full bg-[#8B7CF0]/12 px-3 py-1 text-xs font-bold text-[#5B49C9]">Salarié temporaire</span>
          <span className="rounded-full bg-[#0B3445]/[0.06] px-3 py-1 text-xs font-bold text-[#0B3445]/65">{statusLabel}</span>
        </div>
      </div>

      {pct != null && (
        <div className="mt-5 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/50 p-4">
          <div className="flex items-end justify-between">
            <p className="text-xs font-semibold text-[#0B3445]/45">Avancement de la mission</p>
            <p className="text-sm font-extrabold text-[#0B3445]">{pct}%</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#0B3445]/[0.08]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#CFC6FF] via-[#8B7CF0] to-[#4F9BF0]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-[#0B3445]/55">
            {left != null && left >= 0 ? `Le talent retourne chez son employeur ${returnLabel(m.end_at)} (${formatDate(m.end_at)}).` : "La mission est terminée."}
          </p>
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        <DetailRow icon={Building2} label="Employeur d'origine" value={`${lender.name || m.lender || "—"}${lender.city ? `, ${lender.city}` : ""}`} />
        <DetailRow icon={FileText} label="Mission" value={m.title || "Mission de mise à disposition"} />
        <DetailRow icon={Calendar} label="Période" value={`${formatDate(m.start_at)} au ${formatDate(m.end_at)}`} />
        <DetailRow icon={Clock} label="Charge de travail" value={`${m.workload_percent || 100} % du temps`} />
        <DetailRow icon={MapPin} label="Lieu" value={[m.location_type === "remote" ? "Télétravail" : m.location_type === "hybrid" ? "Hybride" : m.location_type === "onsite" ? "Sur site" : (m.remote ? "À distance" : null), m.location_city].filter(Boolean).join(", ") || "Non précisé"} />
        <DetailRow icon={Euro} label="Tarif" value={m.daily_rate ? `${m.daily_rate} € / jour` : "À convenir avec l'employeur"} />
        {budget != null && budget > 0 && <DetailRow icon={Euro} label="Budget estimé sur la période" value={`≈ ${new Intl.NumberFormat("fr-FR").format(Math.round(budget))} € (${days} jours ouvrés)`} />}
      </div>

      {m.conditions && (
        <div className="mt-4 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/50 p-3.5">
          <p className="text-xs font-semibold text-[#0B3445]/45">Conditions</p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#0B3445]/70">{m.conditions}</p>
        </div>
      )}

      {slug && (
        <a href={`/portfolio/${slug}`} target="_blank" rel="noreferrer"
          className="mt-4 flex items-center justify-between rounded-2xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-3.5 text-sm font-bold text-[#0B6F6B] transition hover:bg-[#16B8B1]/20">
          Voir le portfolio de {m.talent?.name}
          <ArrowUpRight size={16} />
        </a>
      )}
    </ModalShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                  6. PANNEAUX LATÉRAUX                                      */
/* -------------------------------------------------------------------------- */

function TrustPanel({ items, completion, isVerified, onEdit, onVerify }) {
  const done = items.filter((i) => i.ok).length;
  const next = items.find((i) => !i.ok && i.action);
  const level = completion >= 100 ? "Profil exemplaire" : completion >= 60 ? "Profil solide" : completion >= 40 ? "Bon début" : "À renforcer";

  return (
    <section className={`${card} overflow-hidden`}>
      <div className="relative bg-gradient-to-br from-[#A8EDE8]/70 via-white/40 to-[#E4DCFF]/70 p-5">
        <div className="flex items-center gap-4">
          <ProgressRing value={completion} size={86} />
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">Qualité du profil</p>
            <h3 className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#0B3445] dark:text-white">{level}</h3>
            <p className="mt-0.5 text-xs font-semibold text-[#0B3445]/55">{done}/{items.length} éléments complétés</p>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {items.map((i) => (
            <button
              key={i.key}
              type="button"
              disabled={i.ok || !i.action}
              onClick={() => (i.action === "verify" ? onVerify() : onEdit())}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-[11px] font-bold transition ${
                i.ok
                  ? "bg-[#16B8B1]/12 text-[#0B6F6B]"
                  : i.action
                  ? "bg-white/70 text-[#0B3445]/70 ring-1 ring-white hover:bg-white hover:text-[#0F9691]"
                  : "bg-white/50 text-[#0B3445]/45"
              }`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${i.ok ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]" : "border-2 border-dashed border-[#0B3445]/25 text-transparent"}`}>
                {i.ok && <CheckCircle size={12} />}
              </span>
              <span className="min-w-0 flex-1 truncate">{i.label}</span>
              {!i.ok && i.action && <Plus size={12} className="shrink-0" />}
            </button>
          ))}
        </div>

        {next && (
          <button
            type="button"
            onClick={() => (next.action === "verify" ? onVerify() : onEdit())}
            className="group mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-3 text-left text-xs font-extrabold text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.9)] transition hover:-translate-y-0.5"
          >
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wide opacity-70">Prochaine étape</span>
              {next.label}
            </span>
            <ArrowRight size={15} className="shrink-0 transition group-hover:translate-x-1" />
          </button>
        )}

        {!isVerified && !next && (
          <button type="button" onClick={onVerify} className="ts-company-btn ts-company-secondary mt-4 w-full">
            <ShieldCheck size={14} /> Demander la vérification
          </button>
        )}
      </div>
    </section>
  );
}

function CollaboratorsPanel({ members, employees, borrowed, onOpenMembers, onOpenGroup, onAddMember, onAddEmployee }) {
  const total = members.length + employees.length + borrowed.length;
  const rows = [
    { id: "members", label: "Membres de l'équipe", count: members.length, icon: Users, accent: "navy", onClick: onOpenMembers },
    ...CONTRACT_GROUPS.map((g) => ({ id: g.id, label: g.label, count: employeesOfGroup(employees, g.id).length, icon: g.icon, accent: g.accent, onClick: () => onOpenGroup(g.id) })),
    { id: "borrowed", label: "Talents empruntés", count: borrowed.length, icon: Repeat, accent: "violet", onClick: () => onOpenGroup("borrowed") },
  ];

  return (
    <section className={`${card} p-5`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${TILE.teal} ${GLOW.teal}`}><Users size={17} /></span>
          <div>
            <h3 className="text-[15px] font-extrabold text-[#0B3445] dark:text-white">Collaborateurs</h3>
            <p className="text-[11px] font-semibold text-[#0B3445]/50">{total} personne{total > 1 ? "s" : ""} au total</p>
          </div>
        </div>
      </div>

      {/* Répartition visuelle */}
      {total > 0 && (
        <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-[#0B3445]/[0.06]" aria-hidden="true">
          {rows.filter((r) => r.count > 0).map((r) => (
            <span key={r.id} className="h-full transition-all duration-700" style={{ width: `${(r.count / total) * 100}%`, background: HEX[r.accent] }} />
          ))}
        </div>
      )}

      <div className="space-y-1.5">
        {rows.map((r) => (
          <button key={r.id} type="button" onClick={r.onClick} className="group flex w-full items-center gap-3 rounded-2xl bg-white/55 px-3 py-2.5 text-left ring-1 ring-white transition hover:-translate-y-px hover:bg-white/95">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br transition group-hover:scale-105 ${TILE[r.accent]}`}><r.icon size={14} /></span>
            <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#0B3445]/80">{r.label}</span>
            <span className="text-lg font-extrabold tabular-nums text-[#0B3445] dark:text-white">{r.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={onAddMember} className="ts-company-btn ts-company-secondary"><UserPlus size={13} /> Membre</button>
        <button onClick={onAddEmployee} className="ts-company-btn ts-company-secondary"><Plus size={13} /> Salarié</button>
      </div>
      <button onClick={() => onOpenGroup("all")} className="group mt-3 flex w-full items-center justify-between border-t border-[#0B3445]/8 pt-3 text-xs font-extrabold text-[#0F9691]">
        Voir toute l'équipe <ArrowRight size={14} className="transition group-hover:translate-x-1" />
      </button>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   STYLES                                   */
/* -------------------------------------------------------------------------- */

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-root,.ts-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes ts-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ts-pop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
@keyframes ts-fade{from{opacity:0}to{opacity:1}}
@keyframes ts-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes ts-shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
@keyframes ts-hl{0%,60%{box-shadow:0 0 0 3px rgba(22,184,177,.55)}100%{box-shadow:0 0 0 3px rgba(22,184,177,0)}}
/* "backwards" : après l'entrée, le survol (translateY) reprend la main */
.ts-rise{animation:ts-rise .55s cubic-bezier(.22,1,.36,1) backwards}
.ts-pop{animation:ts-pop .28s cubic-bezier(.2,.8,.2,1) both}
.ts-fade{animation:ts-fade .2s ease-out both}
.ts-float{animation:ts-float 4.6s ease-in-out infinite}
.ts-highlight{animation:ts-hl 4.5s ease}
.ts-skel{background:linear-gradient(90deg,rgba(255,255,255,.35) 25%,rgba(255,255,255,.9) 50%,rgba(255,255,255,.35) 75%);background-size:800px 100%;animation:ts-shimmer 1.4s linear infinite}
.ts-noscroll{scrollbar-width:none}.ts-noscroll::-webkit-scrollbar{display:none}
.ts-lift{transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
.ts-lift:hover{transform:translateY(-2px);box-shadow:0 20px 34px -22px rgba(11,52,69,.45)}
.ts-company-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:12px;padding:8px 14px;font-size:12px;font-weight:700;transition:transform .15s ease,box-shadow .15s ease,background .15s ease,color .15s ease}
.ts-company-btn:active{transform:scale(.97)}
.ts-company-primary{color:#06303A;font-weight:800;background:linear-gradient(135deg,#7CF0E8,#16B8B1);box-shadow:0 10px 20px -10px rgba(22,184,177,.85)}
.ts-company-primary:hover{transform:translateY(-1px);box-shadow:0 14px 24px -10px rgba(22,184,177,.9)}
.ts-company-secondary{background:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.95);color:#0B3445;box-shadow:0 8px 18px -14px rgba(11,52,69,.45)}
.ts-company-secondary:hover{background:#fff;color:#0F9691}
.dark .ts-company-secondary{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.1);color:#cbd5e1}
@media (prefers-reduced-motion:reduce){.ts-rise,.ts-pop,.ts-fade,.ts-float,.ts-skel,.ts-highlight{animation:none!important}.ts-lift,.ts-company-btn{transition:none!important}}
`;

/* -------------------------------------------------------------------------- */
/*                                PAGE PRINCIPALE                             */
/* -------------------------------------------------------------------------- */

export default function CompanyProfile() {
  return (
    <>
      <style>{STYLES}</style>
      <FeedbackHost />
      <CompanyProfileContent />
    </>
  );
}

function CompanyProfileContent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentTab = searchParams.get("tab") === "home" ? "home" : "profile";
  const highlightId = searchParams.get("highlight");
  const highlightKind = searchParams.get("kind");

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFormModal, setShowFormModal] = useState(false);
  const [members, setMembers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [borrowed, setBorrowed] = useState([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [employeesGroup, setEmployeesGroup] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedBorrowed, setSelectedBorrowed] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showCreateOffer, setShowCreateOffer] = useState(false);
  const [createPreset, setCreatePreset] = useState("internship");
  const [launching, setLaunching] = useState(null);
  const [applyOffer, setApplyOffer] = useState(null);
  const [recruiterProposal, setRecruiterProposal] = useState(null);
  const [talentProposal, setTalentProposal] = useState(null);

  const [newsFilter, setNewsFilter] = useState("all");
  const [myFilter, setMyFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [myOffers, setMyOffers] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [myProposals, setMyProposals] = useState([]);
  const [feedOffers, setFeedOffers] = useState([]);
  const [feedRequests, setFeedRequests] = useState([]);
  const [loadingHome, setLoadingHome] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [pendingHighlight, setPendingHighlight] = useState(null);

  /* Date du dernier chargement + minuteurs à nettoyer */
  const lastLoadRef = useRef(0);
  const launchTimer = useRef(null);
  const redirectTimer = useRef(null);

  useEffect(() => () => {
    clearTimeout(launchTimer.current);
    clearTimeout(redirectTimer.current);
  }, []);

  /* ----------------------------- CHARGEMENTS ----------------------------- */

  const loadHome = async () => {
    setLoadingHome(true);
    try {
      const [offersRes, reqRes, propRes] = await Promise.all([
        api.get("/job-offers", { params: { only_mine: 1, per_page: 20 } }).catch(() => ({ data: { data: [] } })),
        api.get("/resource-requests", { params: { my: 1, per_page: 20 } }).catch(() => ({ data: { data: [] } })),
        api.get("/proposals/sent", { params: { per_page: 20 } }).catch(() => ({ data: [] })),
      ]);
      const offers = asList(offersRes);
      const requests = asList(reqRes).filter(
        (r) => r.created_by === user?.id || (company?.id && r.company_id === company.id)
      );
      setMyOffers(offers);
      setMyRequests(requests);
      setMyProposals(asList(propRes));
      return { offers, requests };
    } catch {
      setMyOffers([]); setMyRequests([]); setMyProposals([]);
      return { offers: [], requests: [] };
    } finally {
      setLoadingHome(false);
    }
  };

  const loadActualite = async () => {
    setLoadingFeed(true);
    try {
      const [offersRes, requestsRes] = await Promise.all([
        api.get("/job-offers", { params: { exclude_mine: 1, per_page: 30 } }).catch(() => ({ data: { data: [] } })),
        api.get("/resource-requests", { params: { per_page: 40 } }).catch(() => ({ data: { data: [] } })),
      ]);
      const offers = asList(offersRes).filter((o) => o.company_id !== company?.id);
      const requests = asList(requestsRes).filter(
        (r) => r.company_id !== company?.id && r.created_by !== user?.id
      );
      setFeedOffers(offers);
      setFeedRequests(requests);
      return { offers, requests };
    } catch {
      setFeedOffers([]); setFeedRequests([]);
      return { offers: [], requests: [] };
    } finally {
      setLoadingFeed(false);
    }
  };

  /*
    silent = true : rafraîchissement en arrière-plan. Il NE DOIT PAS afficher le loader plein écran
    (qui démonte toute la page et ses modales) et ignore les erreurs réseau ponctuelles.
  */
  const loadCompany = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get("/companies/me");
      const data = res.data;
      setCompany(data);

      try {
        const r = await api.get(`/companies/${data.id}/members`);
        setMembers(r.data.data || []);
      } catch (err) {
        console.error("Erreur membres :", err);
        if (!silent) setMembers([]);
      }

      try {
        const r = await api.get(`/companies/${data.id}/employees`);
        const list = Array.isArray(r.data) ? r.data : (r.data.data || []);
        setEmployees(list);
      } catch (err) {
        console.error("Erreur salariés :", err);
        if (!silent) setEmployees([]);
      }

      // Salariés empruntés
      try {
        const r = await api.get(`/companies/${data.id}/borrowed`);
        setBorrowed((r.data.data || []).map(toBorrowedPerson));
      } catch {
        if (!silent) setBorrowed([]);
      }
    } catch (err) {
      if (silent) return;
      if (err.response?.status === 404) setCompany(null);
      else showToast("Erreur de chargement", "error");
    } finally {
      lastLoadRef.current = Date.now();
      if (!silent) setLoading(false);
    }
  };

  /* Chargement initial UNIQUE (l'ancien effet dépendait de company?.id et se relançait tout seul) */
  useEffect(() => {
    loadCompany();
  }, []);

  /* Rafraîchissement silencieux au retour sur l'onglet : au plus une fois par minute */
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastLoadRef.current < 60000) return;
      loadCompany({ silent: true });
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (!company) return;
    loadHome();
  }, [company?.id]);

  useEffect(() => {
    if (!company) return;
    if (currentTab === "home") loadActualite();
  }, [company?.id, currentTab]);

  useEffect(() => {
    if (!company || !highlightId) return;
    let cancelled = false;

    (async () => {
      const [mine, feed] = await Promise.all([loadHome(), loadActualite()]);
      if (cancelled) return;

      const id = String(highlightId);
      const has = (list) => list.some((x) => String(x.id) === id);
      const kinds = highlightKind === "offer" || highlightKind === "request" ? [highlightKind] : ["offer", "request"];
      let found = null;

      for (const kind of kinds) {
        const key = kind === "offer" ? "offers" : "requests";
        if (has(mine[key])) { found = { tab: "profile", kind }; break; }
        if (has(feed[key])) { found = { tab: "home", kind }; break; }
      }

      if (!found) {
        for (const kind of kinds) {
          try {
            const res = await api.get(kind === "offer" ? `/job-offers/${id}` : `/resource-requests/${id}`);
            const item = res.data?.data || res.data;
            if (!item?.id) continue;
            const isMine = item.company_id === company.id || item.created_by === user?.id;
            const merge = (prev) => [item, ...prev.filter((x) => x.id !== item.id)];
            if (kind === "offer") (isMine ? setMyOffers : setFeedOffers)(merge);
            else (isMine ? setMyRequests : setFeedRequests)(merge);
            found = { tab: isMine ? "profile" : "home", kind };
            break;
          } catch { /* on essaie le type suivant */ }
        }
      }

      if (cancelled) return;

      if (!found) {
        showToast("Cette publication n'est plus disponible.", "error");
        setSearchParams({ tab: "home" }, { replace: true });
        return;
      }

      setSearchQuery("");
      setNewsFilter("all");
      setMyFilter("all");
      setPendingHighlight({ id, kind: found.kind });
      setSearchParams({ tab: found.tab }, { replace: true });
    })();

    return () => { cancelled = true; };
  }, [company?.id, highlightId, highlightKind]);

  useEffect(() => {
    if (!pendingHighlight) return undefined;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      const el = document.getElementById(`${pendingHighlight.kind}-${pendingHighlight.id}`);
      if (el) {
        clearInterval(timer);
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ts-highlight");
        setTimeout(() => el.classList.remove("ts-highlight"), 4500);
        setPendingHighlight(null);
      } else if (tries > 40) {
        clearInterval(timer);
        setPendingHighlight(null);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [pendingHighlight]);

  /* ------------------------------- ACTIONS -------------------------------- */

  const goTab = (id) => setSearchParams({ tab: id });
  const openCreate = (preset = "internship") => { setCreatePreset(preset); setShowCreateOffer(true); };

  /* Petit état de chargement sur la tuile avant l'ouverture de l'assistant de création */
  const pickType = (type) => {
    if (launching) return;
    setLaunching(type);
    clearTimeout(launchTimer.current);
    launchTimer.current = setTimeout(() => {
      setLaunching(null);
      openCreate(type);
    }, 260);
  };

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const handleRemoveMember = async (memberId) => {
    const ok = await askConfirm({ title: "Retirer ce membre ?", text: "Il n'aura plus accès à l'espace de votre entreprise.", confirmLabel: "Retirer" });
    if (!ok) return;
    try { await api.delete(`/companies/${company.id}/members/${memberId}`); showToast("Membre retiré", "success"); loadCompany({ silent: true }); }
    catch { showToast("Erreur", "error"); }
  };
  const handleRemoveEmployee = async (employeeId) => {
    const ok = await askConfirm({ title: "Retirer ce salarié ?", text: "Il sera retiré de la liste de votre équipe.", confirmLabel: "Retirer" });
    if (!ok) return;
    try { await api.delete(`/companies/${company.id}/employees/${employeeId}`); showToast("Salarié retiré", "success"); loadCompany({ silent: true }); }
    catch { showToast("Erreur", "error"); }
  };
  const handleRequestVerification = async () => {
    try { await api.post(`/companies/${company.id}/verify`); showToast("Demande de vérification envoyée", "success"); loadCompany({ silent: true }); }
    catch (err) { showToast(err.response?.data?.message || "Erreur", "error"); }
  };

  /* ------------------------------- RENDU ---------------------------------- */

  if (loading) {
    return (
      <AppShell>
        <div className="ts-root flex min-h-[55vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-[#0B3445]/60">
            <Loader2 className="animate-spin text-[#16B8B1]" size={34} />
            <span className="text-sm font-bold">Préparation de votre espace entreprise…</span>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!company) {
    return (
      <AppShell>
        <CompanyOnboarding
          onCreated={() => {
            loadCompany();
            showToast("Entreprise créée : votre espace professionnel est prêt.", "success");
          }}
        />
      </AppShell>
    );
  }

  const sizeLabel = COMPANY_SIZES.find((s) => s.value === company?.size)?.label || company?.size || "Taille non renseignée";
  const location = [company.city, company.country].filter(Boolean).join(", ");

  /* Qualité du profil : mêmes 5 critères qu'avant */
  const trustItems = [
    { key: "logo", label: "Logo de l'entreprise", ok: !!(company?.logo_url || company?.logo_path), action: null },
    { key: "desc", label: "Présentation de l'activité", ok: !!company?.description, action: "edit" },
    { key: "web", label: "Site web", ok: !!company?.website, action: "edit" },
    { key: "contact", label: "Coordonnées", ok: !!(company?.phone || company?.address), action: "edit" },
    { key: "verified", label: "Entreprise vérifiée", ok: !!company?.is_verified, action: "verify" },
  ];
  const completion = Math.round((trustItems.filter((i) => i.ok).length / trustItems.length) * 100);

  const activities = buildActivities(myOffers, myProposals, myRequests);

  const openActivity = (a) => {
    if (a.type === "publication") navigate(`/company?tab=profile&highlight=${a.rawId}&kind=offer`);
    else if (a.type === "request") navigate(`/company?tab=profile&highlight=${a.rawId}&kind=request`);
    else navigate(`/proposals/${a.rawId}`);
  };

  /* Indicateurs : uniquement des données réelles */
  const publishedCount = myOffers.filter((o) => o.status === "published").length;
  const draftCount = myOffers.length - publishedCount;
  const monthAgo = Date.now() - 30 * 86400000;
  const offersThisMonth = myOffers.filter((o) => o.created_at && new Date(o.created_at).getTime() >= monthAgo).length;
  const publishSpark = weeklyCounts([...myOffers, ...myRequests].map((x) => x.created_at), 8);
  const adminCount = members.filter((m) => m.role === "owner" || m.role === "admin").length;
  const internCount = employeesOfGroup(employees, "interns").length + employeesOfGroup(employees, "apprentices").length;
  const cdiCount = employeesOfGroup(employees, "permanent").length;
  const missionCount = activities.filter((a) => a.type === "mission").length;
  const runningMissions = activities.filter((a) => a.type === "mission" && a.tone === "positive").length;

  const myPublications = [
    ...myOffers.map((o) => ({ ...o, _type: "offer" })),
    ...myRequests.map((r) => ({ ...r, _type: "request" })),
  ]
    .filter((p) => myFilter === "all" || (myFilter === "offers" ? p._type === "offer" : p._type === "request"))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  let allPublications =
    newsFilter === "all"
      ? [...feedOffers.map((o) => ({ ...o, _type: "offer" })), ...feedRequests.map((r) => ({ ...r, _type: "request" }))]
      : newsFilter === "offers"
      ? feedOffers.map((o) => ({ ...o, _type: "offer" }))
      : feedRequests.map((r) => ({ ...r, _type: "request" }));

  allPublications = allPublications
    .filter((pub) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        (pub.title || "").toLowerCase().includes(q) ||
        (pub.description || "").toLowerCase().includes(q) ||
        (pub.company?.name || pub.author?.name || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const renderPublication = (pub, onDeleted) =>
    pub._type === "offer" ? (
      <OfferFeedCard
        key={`offer-${pub.id}`}
        offer={pub}
        currentCompanyId={company.id}
        currentUser={user}
        onDeleted={onDeleted}
        onApply={(o) => setApplyOffer(o)}
      />
    ) : (
      <RequestFeedCard
        key={`request-${pub.id}`}
        request={pub}
        currentUser={user}
        onPropose={(req) =>
          req.author_type === "talent"
            ? setRecruiterProposal(req)
            : setTalentProposal(req)
        }
      />
    );

  const chipBtn = (active) =>
    `inline-flex items-center rounded-xl px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
      active
        ? "bg-white text-[#0B3445] shadow-sm"
        : "text-[#0B3445]/55 hover:text-[#0B3445]"
    }`;

  const groupModalTitle =
    employeesGroup === "all" ? "Toute l'équipe salariée"
    : employeesGroup === "borrowed" ? "Talents empruntés"
    : CONTRACT_GROUPS.find((g) => g.id === employeesGroup)?.label;

  return (
    <AppShell>
      {/* Pleine largeur, sans fond propre : le dégradé Aqua d'AppShell reste visible */}
      <div className="ts-root w-full bg-transparent">
        <div key={currentTab} className="ts-pop">
          {/* ======================= MON ENTREPRISE ======================= */}
          {currentTab === "profile" && (
            <div className="space-y-5">
              <IdentityHero
                company={company}
                sizeLabel={sizeLabel}
                location={location}
                onEdit={() => setShowFormModal(true)}
                onVerify={handleRequestVerification}
              />

              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
                {/* ---------------- Zone principale : l'activité ---------------- */}
                <div className="min-w-0 space-y-5">
                  <PublishComposer
                    onPick={pickType}
                    launching={launching}
                    publishedCount={publishedCount}
                    draftCount={draftCount}
                    onSeeMine={() => scrollTo("my-posts")}
                  />

                  {/* Indicateurs : une seule surface, six mesures réelles */}
                  <section aria-label="Indicateurs" className={`${card} overflow-hidden p-0`}>
                    <div className="grid grid-cols-2 gap-px bg-[#0B3445]/[0.07] lg:grid-cols-3">
                      <KpiCell icon={FileText} tone="navy" label="Offres publiées" value={myOffers.length}
                        hint={offersThisMonth > 0 ? `+${offersThisMonth} ce mois-ci` : `${publishedCount} en ligne${draftCount > 0 ? ` · ${draftCount} brouillon${draftCount > 1 ? "s" : ""}` : ""}`}
                        spark={publishSpark} onClick={() => { setMyFilter("offers"); scrollTo("my-posts"); }} />
                      <KpiCell icon={ClipboardList} tone="violet" label="Demandes de ressources" value={myRequests.length}
                        hint="Besoins publiés au réseau" onClick={() => { setMyFilter("requests"); scrollTo("my-posts"); }} />
                      <KpiCell icon={Zap} tone="teal" label="Missions" value={missionCount}
                        hint={missionCount > 0 ? `${runningMissions} en cours` : "Aucune mission pour l'instant"} onClick={() => scrollTo("activity-center")} />
                      <KpiCell icon={Users} tone="blue" label="Membres" value={members.length}
                        hint={`${adminCount} administrateur${adminCount > 1 ? "s" : ""}`} onClick={() => setShowAllMembers(true)} />
                      <KpiCell icon={Layers} tone="amber" label="Équipe salariée" value={employees.length}
                        hint={`${internCount} stagiaire${internCount > 1 ? "s" : ""}/alternant${internCount > 1 ? "s" : ""} · ${cdiCount} CDI`} onClick={() => setEmployeesGroup("all")} />
                      <KpiCell icon={CheckCircle} tone="teal" label="Profil complété" value={completion} suffix="%"
                        progress={completion} hint={`${trustItems.filter((i) => i.ok).length}/${trustItems.length} éléments`} onClick={() => setShowFormModal(true)} />
                    </div>
                  </section>

                  <div id="activity-center" className="scroll-mt-28">
                    <ActivityCenter
                      activities={activities}
                      loading={loadingHome}
                      onOpen={openActivity}
                      navigate={navigate}
                      onPublish={() => openCreate()}
                    />
                  </div>

                  <BorrowedSection items={borrowed} onOpen={setSelectedBorrowed} />

                  <section id="my-posts" className={`${card} scroll-mt-28 overflow-hidden`}>
                    <div className="flex flex-col gap-3 border-b border-[#0B3445]/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="flex items-center gap-3">

                        <div>
                          <h3 className="text-[15px] font-extrabold text-[#0B3445] dark:text-white">Mes publications</h3>
                          <p className="mt-0.5 text-[11px] font-semibold text-[#0B3445]/50">Gérez vos recrutements et demandes visibles par le réseau TalentShare.</p>
                        </div>
                      </div>
                      <div className="flex gap-1 rounded-2xl bg-[#0B3445]/[0.06] p-1">
                        {[["all", "Tout"], ["offers", "Recrutement"], ["requests", "Demandes"]].map(([id, label]) => (
                          <button key={id} onClick={() => setMyFilter(id)} className={chipBtn(myFilter === id)}>{label}</button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5">
                      {loadingHome ? (
                        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#16B8B1]" size={25} /></div>
                      ) : myPublications.length === 0 ? (
                        <EmptyBox icon={FileText} title="Votre première publication commence ici" text="Publiez une offre pour présenter un besoin et entrer en contact avec des profils adaptés.">
                          <button onClick={() => openCreate()} className="ts-company-btn ts-company-primary"><Plus size={14} /> Publier une offre</button>
                        </EmptyBox>
                      ) : (
                        <div className="space-y-5">
                          {myPublications.map((pub) => renderPublication(pub, loadHome))}
                        </div>
                      )}
                    </div>
                  </section>

                  <TestimonialsSection companyId={company.id} />
                </div>

                {/* ---------------- Panneau latéral : l'entreprise ---------------- */}
                <aside className="min-w-0 space-y-5 xl:sticky xl:top-[104px]">
                  <TrustPanel
                    items={trustItems}
                    completion={completion}
                    isVerified={!!company.is_verified}
                    onEdit={() => setShowFormModal(true)}
                    onVerify={handleRequestVerification}
                  />

                  <CollaboratorsPanel
                    members={members}
                    employees={employees}
                    borrowed={borrowed}
                    onOpenMembers={() => setShowAllMembers(true)}
                    onOpenGroup={setEmployeesGroup}
                    onAddMember={() => setShowAddMember(true)}
                    onAddEmployee={() => setShowAddEmployee(true)}
                  />

                  <section className="ts-rise relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#16B8B1] via-[#4F9BF0] to-[#8B7CF0] p-5 text-white shadow-[0_24px_44px_-24px_rgba(22,184,177,0.75)]">
                    <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/25 blur-2xl" />
                    <h3 className="relative text-base font-extrabold">Développez votre réseau</h3>
                    <p className="relative mt-2 text-xs font-medium leading-5 text-white/90">
                      Découvrez les demandes de ressources et les offres publiées par les autres acteurs de TalentShare.
                    </p>
                    <button onClick={() => goTab("home")} className="group relative mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0B6F6B] shadow-lg transition hover:-translate-y-px active:scale-95">
                      Explorer l'actualité <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                    </button>
                  </section>

                  <section className={`${card} p-4`}>
                    <p className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]"><GraduationCap size={13} /> Universités</p>
                    <div className="grid gap-2">
                      <Link to="/company/universities" className="ts-company-btn ts-company-primary w-full">
                        <GraduationCap size={14} /> Collaborations universitaires
                      </Link>
                      <Link to="/resource-offers/browse?tab=universities" className="ts-company-btn ts-company-secondary w-full">
                        <GraduationCap size={14} /> Ressources des universités
                      </Link>
                    </div>
                  </section>

                  <CompanyUniversityRequests />
                  <SuggestedTalentsSection />
                </aside>
              </div>
            </div>
          )}

          {/* ============================ ACTUALITÉ ============================ */}
          {currentTab === "home" && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-5">
                {/* Barre de recherche flottante (sous le header de l'application) */}
                <section className={`${card} sticky top-[96px] z-20 p-3 sm:p-4`}>
                  <div className="flex flex-col gap-3">
                    <label className="group relative block">
                      <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#0B3445]/40 transition group-focus-within:text-[#16B8B1]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rechercher une publication, une compétence, une entreprise…"
                        className={`${inputCls} !rounded-2xl !py-3 !pl-11 !pr-10`}
                      />
                      {searchQuery && (
                        <button type="button" onClick={() => setSearchQuery("")} aria-label="Effacer la recherche" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#0B3445]/40 hover:bg-[#0B3445]/10"><X size={14} /></button>
                      )}
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1 rounded-2xl bg-[#0B3445]/[0.06] p-1">
                        {[
                          { id: "all", label: "Tout voir", count: feedOffers.length + feedRequests.length },
                          { id: "offers", label: "Recrutement", count: feedOffers.length },
                          { id: "requests", label: "Demandes", count: feedRequests.length },
                        ].map((f) => (
                          <button key={f.id} onClick={() => setNewsFilter(f.id)} className={chipBtn(newsFilter === f.id)}>
                            {f.label}
                            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${newsFilter === f.id ? "bg-[#16B8B1]/20 text-[#0B6F6B]" : "bg-[#0B3445]/10 text-[#0B3445]/50"}`}>{f.count}</span>
                          </button>
                        ))}
                      </div>
                      <div className="ml-auto flex items-center gap-3">
                        <span className="hidden text-xs font-bold text-[#0B3445]/50 sm:inline-block">
                          {allPublications.length} résultat{allPublications.length > 1 ? "s" : ""}
                        </span>
                        <button onClick={loadActualite} disabled={loadingFeed} className="ts-company-btn ts-company-secondary" aria-label="Actualiser les publications">
                          <RefreshCw size={14} className={loadingFeed ? "animate-spin" : ""} /><span className="hidden sm:inline">Actualiser</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {loadingFeed && allPublications.length === 0 ? (
                  <FeedSkeleton />
                ) : allPublications.length === 0 ? (
                  <div className={`${card} px-5 py-14 text-center`}>
                    <EmptyBox icon={Search} tone="blue" title="Aucune publication trouvée" text="Essayez de modifier votre recherche ou actualisez le fil pour voir les dernières publications.">
                      <button onClick={() => { setSearchQuery(""); setNewsFilter("all"); loadActualite(); }} className="ts-company-btn ts-company-primary"><RefreshCw size={14} /> Réinitialiser</button>
                    </EmptyBox>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {allPublications.map((pub, i) => (
                      <div key={`${pub._type}-${pub.id}`} className="ts-rise" style={{ animationDelay: `${Math.min(i, 6) * 70}ms` }}>
                        {renderPublication(pub, loadActualite)}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <aside className="hidden space-y-5 lg:block">
                <div className="sticky top-[96px] space-y-5">
                  <section className={`${card} overflow-hidden`}>
                    <div className="relative h-16 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]">
                      <span aria-hidden="true" className="absolute -right-6 -top-10 h-28 w-28 rounded-full bg-white/60 blur-2xl" />
                    </div>

                    <div className="relative z-10 px-5 pb-5 text-center">
                      <div className="ts-float mx-auto -mt-10 flex h-[80px] w-[80px] items-center justify-center overflow-hidden rounded-[22px] border-4 border-white bg-white shadow-[0_14px_24px_-12px_rgba(11,52,69,0.55)]">
                        {company.logo_url || company.logo_path ? (
                          <img
                            src={buildImageUrl(company.logo_url || company.logo_path)}
                            alt={company.name}
                            className="h-full w-full object-contain p-2"
                            onError={(e) => { e.currentTarget.style.display = "none"; }}
                          />
                        ) : (
                          <span className="text-2xl font-extrabold text-[#0F9691]">{company.name?.charAt(0)?.toUpperCase()}</span>
                        )}
                      </div>

                      <p className="mt-2 truncate text-base font-extrabold text-[#0B3445] dark:text-white">{company.name}</p>
                      <p className="text-[11px] font-bold text-[#0F9691]">Entreprise</p>

                      <div className="mt-4 grid grid-cols-3 divide-x divide-[#0B3445]/8 rounded-2xl bg-white/60 py-3 ring-1 ring-white">
                        <MiniStat value={myOffers.length} label="Offres" />
                        <MiniStat value={members.length} label="Membres" />
                        <MiniStat value={employees.length} label="Salariés" />
                      </div>
                    </div>
                  </section>

                  <section className={`${card} p-4`}>
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#0B3445] dark:text-white"><Flame size={15} className="text-amber-500" /> Activité récente</h3>
                    {activities.slice(0, 4).length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#0B3445]/50">Rien pour l'instant.</p>
                    ) : (
                      <ul className="space-y-1">
                        {activities.slice(0, 4).map((a) => {
                          const meta = ACT_META[a.type];
                          return (
                            <li key={a.id}>
                              <button onClick={() => openActivity(a)} className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:translate-x-0.5 hover:bg-white/70">
                                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm ${TILE[meta.tone]}`}>
                                  <meta.icon size={14} />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-xs font-bold text-[#0B3445] group-hover:text-[#0F9691] dark:text-slate-200">{a.title}</span>
                                  <span className="block text-[10px] font-semibold text-[#0B3445]/45">{a.status} · {timeAgo(a.date)}</span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <button onClick={() => goTab("profile")} className="mt-2 w-full rounded-xl py-2 text-xs font-extrabold text-[#0F9691] transition hover:bg-[#16B8B1]/10">Tout voir</button>
                  </section>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>

      <button onClick={() => openCreate()} aria-label="Publier une offre" className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_14px_26px_-10px_rgba(22,184,177,0.85)] transition hover:scale-105 hover:rotate-90 active:scale-95 md:hidden">
        <Plus size={26} />
      </button>

      {showAllMembers && (
        <AllPeopleModal
          title="Tous les membres" subtitle={`${members.length} membre${members.length > 1 ? "s" : ""}`}
          icon={Users} people={members} type="member" companyLogo={company.logo_url || company.logo_path}
          onClose={() => setShowAllMembers(false)} onRemove={handleRemoveMember}
          onClick={(m) => { setShowAllMembers(false); setSelectedMember(m); }}
          onAdd={() => { setShowAllMembers(false); setShowAddMember(true); }}
        />
      )}

      {employeesGroup && (() => {
        const list = peopleOfGroup(employees, borrowed, employeesGroup);
        return (
          <AllPeopleModal
            title={groupModalTitle}
            subtitle={`${list.length} personne${list.length > 1 ? "s" : ""}`}
            icon={employeesGroup === "all" ? Users : employeesGroup === "borrowed" ? Repeat : CONTRACT_GROUPS.find((g) => g.id === employeesGroup)?.icon || Users}
            people={list} type="employee"
            onClose={() => setEmployeesGroup(null)}
            onRemove={handleRemoveEmployee}
            onClick={(emp) => {
              setEmployeesGroup(null);
              if (emp.is_borrowed) setSelectedBorrowed(emp.raw);
              else setSelectedEmployee(emp);
            }}
            onAdd={() => { setEmployeesGroup(null); setShowAddEmployee(true); }}
          />
        );
      })()}

      {showFormModal && (
        <CompanyFormModal
          company={company} onClose={() => setShowFormModal(false)}
          onSuccess={() => { setShowFormModal(false); showToast("Entreprise mise à jour", "success"); loadCompany({ silent: true }); }}
        />
      )}
      {showAddMember && <AddMemberModal companyId={company.id} onClose={() => setShowAddMember(false)} onSuccess={() => { setShowAddMember(false); loadCompany({ silent: true }); }} />}
      {showAddEmployee && (
        <AddEmployeeModal
          companyId={company.id}
          onClose={() => setShowAddEmployee(false)}
          onSuccess={() => {
            setShowAddEmployee(false);
            loadCompany({ silent: true });
            showToast("Salarié ajouté à votre équipe.", "success");
          }}
        />
      )}
      {selectedEmployee && <EmployeeDetailModal employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} />}
      {selectedBorrowed && <BorrowedDetailModal item={selectedBorrowed} onClose={() => setSelectedBorrowed(null)} />}
      {selectedMember && (
        <MemberDetailModal
          member={selectedMember} companyId={company.id} onClose={() => setSelectedMember(null)} companyLogo={company.logo_url || company.logo_path}
          onPhotoUpdated={() => { setSelectedMember(null); loadCompany({ silent: true }); }}
        />
      )}
      {showCreateOffer && (
        <CreateOfferModal
          company={company}
          presetType={createPreset}
          onClose={() => setShowCreateOffer(false)}
          onSuccess={() => {
            setShowCreateOffer(false);
            showToast("Offre publiée : elle est visible par tous les talents du réseau.", "success");
            loadHome();
            clearTimeout(redirectTimer.current);
            redirectTimer.current = setTimeout(() => navigate("/my-publications"), 1600);
          }}
        />
      )}

      {applyOffer && (
        <ApplyOfferModal
          offer={applyOffer}
          onClose={() => setApplyOffer(null)}
          onSuccess={() => { setApplyOffer(null); showToast("Candidature envoyée", "success"); }}
        />
      )}

      {recruiterProposal && (
        <RecruiterProposalModal
          request={recruiterProposal}
          company={company}
          onClose={() => setRecruiterProposal(null)}
          onSuccess={() => {
            setRecruiterProposal(null);
            showToast("Proposition envoyée avec succès", "success");
          }}
        />
      )}
      {talentProposal && (
        <ProposeTalentModal
          myCompanies={[company]}
          targetCompany={talentProposal.company}
          resourceRequest={talentProposal}
          onClose={() => setTalentProposal(null)}
          onSaved={(msg) => {
            setTalentProposal(null);
            showToast(msg || "Proposition envoyée", "success");
            loadActualite();
          }}
        />
      )}
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                     INTERACTIONS COMMUNES                                  */
/* -------------------------------------------------------------------------- */

function useEngagement({ basePath, item, shareUrl }) {
  const [liked, setLiked] = useState(item.is_liked || false);
  const [likesCount, setLikesCount] = useState(item.likes_count || 0);
  const [liking, setLiking] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [commentsCount, setCommentsCount] = useState(item.comments_count || 0);

  useEffect(() => {
    api.get(`${basePath}/comments`)
      .then((res) => setCommentsCount((res.data.data || []).length))
      .catch(() => {});
  }, [basePath]);

  const handleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const res = await api.post(`${basePath}/like`);
      setLiked(res.data.liked);
      setLikesCount(res.data.likes_count);
    } catch {
      setLiked((l) => {
        const next = !l;
        setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
        return next;
      });
    } finally {
      setLiking(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Lien copié", "success");
      api.post(`${basePath}/share`).catch(() => {});
    } catch {
      showToast("Impossible de copier", "error");
    }
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments.length === 0) {
      setLoadingComments(true);
      try {
        const res = await api.get(`${basePath}/comments`);
        setComments(res.data.data || []);
      } catch {
        setComments([]);
      }
      setLoadingComments(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.post(`${basePath}/comment`, { content: commentText.trim() });
      setComments([res.data.comment, ...comments]);
      setCommentsCount((c) => c + 1);
      setCommentText("");
      showToast("Commentaire ajouté", "success");
    } catch (err) {
      showToast(err.response?.data?.message || `Erreur ${err.response?.status || ""}`, "error");
    } finally {
      setPostingComment(false);
    }
  };

  return {
    liked, likesCount, liking, handleLike, handleShare, toggleComments,
    showComments, comments, commentText, setCommentText, loadingComments,
    postingComment, commentsCount, submitComment,
  };
}

function EngagementBar({ eng, currentUser, children }) {
  const btn = "flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-bold text-[#0B3445]/55 transition hover:bg-white/80 active:scale-95 dark:text-slate-400 dark:hover:bg-white/5";
  return (
    <>
      {eng.likesCount > 0 && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#0B3445]/45">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-rose-400 text-white">
            <Heart size={9} fill="currentColor" />
          </span>
          {eng.likesCount} {eng.likesCount > 1 ? "personnes aiment" : "personne aime"}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[#0B3445]/8 pt-2 dark:border-white/5">
        <button
          onClick={eng.handleLike}
          disabled={eng.liking}
          className={`${btn} ${eng.liked ? "!text-rose-500 hover:!bg-rose-50 dark:hover:!bg-rose-500/10" : ""}`}
        >
          <Heart size={16} fill={eng.liked ? "currentColor" : "none"} className={eng.liked ? "ts-pop" : ""} />
          J'aime
        </button>
        <button onClick={eng.toggleComments} className={`${btn} ${eng.showComments ? "bg-white/70 dark:bg-white/5" : ""}`}>
          <MessageCircle size={16} />
          {eng.commentsCount > 0 ? eng.commentsCount : "Commenter"}
        </button>
        <button onClick={eng.handleShare} className={btn}>
          <Send size={16} /> <span className="hidden sm:inline">Partager</span>
        </button>
        {children}
      </div>

      {eng.showComments && (
        <div className="ts-pop mt-3 space-y-3 rounded-2xl bg-[#EAF8FF]/60 p-4 dark:bg-white/5">
          <form onSubmit={eng.submitComment} className="flex items-center gap-2">
            <Avatar path={currentUser?.avatar_path} name={currentUser?.name || "?"} size="xs" />
            <input
              type="text"
              value={eng.commentText}
              onChange={(e) => eng.setCommentText(e.target.value)}
              placeholder="Écrivez un commentaire..."
              className="flex-1 rounded-full border border-[#0B3445]/10 bg-white px-4 py-2 text-xs font-medium text-[#0B3445] outline-none transition placeholder:text-[#0B3445]/40 focus:border-[#16B8B1] focus:ring-2 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0A1230] dark:text-white"
            />
            <button
              type="submit"
              disabled={eng.postingComment || !eng.commentText.trim()}
              aria-label="Envoyer le commentaire"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] transition hover:scale-110 disabled:opacity-40"
            >
              {eng.postingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
          </form>

          <div className="space-y-2">
            {eng.loadingComments ? (
              <div className="flex justify-center py-3"><Loader2 size={16} className="animate-spin text-[#16B8B1]" /></div>
            ) : eng.comments.length === 0 ? (
              <p className="py-2 text-center text-xs font-semibold text-[#0B3445]/40">Aucun commentaire pour le moment</p>
            ) : (
              eng.comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <Avatar path={c.user?.avatar_path} name={c.user?.name || "?"} size="xs" />
                  <div className="flex-1 rounded-xl rounded-tl-md bg-white px-3.5 py-2 shadow-sm ring-1 ring-white dark:bg-[#0A1230] dark:ring-white/5">
                    <p className="text-xs font-extrabold text-[#0B3445] dark:text-white">{c.user?.name || "Utilisateur"}</p>
                    <p className="mt-0.5 text-xs font-medium text-[#0B3445]/70 dark:text-slate-300">{c.content}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#0B3445]/40">{timeAgo(c.created_at)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                               CARTES DU FIL                                */
/* -------------------------------------------------------------------------- */

function RequestFeedCard({ request, currentUser, onPropose }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const eng = useEngagement({
    basePath: `/resource-requests/${request.id}`,
    item: request,
    shareUrl: `${window.location.origin}/resource-requests/${request.id}`,
  });

  const isOwner = currentUser?.id === request.created_by;
  const isTalent = request.author_type === "talent";
  const company = request.company;
  const author = request.author;
  const isUrgent = request.urgency === "urgent";
  const hasBudget = request.budget_min && request.budget_max;
  const hasSkills = request.skills?.length > 0;

  const badge = "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold";

  return (
    <article id={`request-${request.id}`} className={`${card} group relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_26px_44px_-24px_rgba(11,52,69,0.4)]`}>
      <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#CFC6FF] to-[#8B7CF0]" />

      <div className="p-5 pl-6">
        <div className="flex items-start gap-3">
          {isTalent ? (
            <Avatar
              path={author?.professional_profile?.avatar_path || author?.professionalProfile?.avatar_path || author?.avatar_path}
              name={author?.name || "Talent"}
              size="md"
            />
          ) : (
            <Avatar path={company?.logo_url || company?.logo_path} name={company?.name || "Entreprise"} size="md" rounded="lg" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">
                {isTalent ? author?.name || "Talent" : company?.name || "Entreprise"}
              </p>
              <span className={`${badge} border-[#8B7CF0]/25 bg-[#8B7CF0]/12 text-[#5B49C9]`}>Demande</span>
              {isUrgent && <span className={`${badge} border-rose-200 bg-rose-50 text-rose-600`}><Zap size={9} /> Urgent</span>}
              {isOwner && <span className={`${badge} border-[#0B3445]/10 bg-[#0B3445]/[0.06] text-[#0B3445]/65`}>Ma publication</span>}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B3445]/40">
              <Clock size={11} /> {timeAgo(request.created_at)}
              {request.city && (<><span>·</span><MapPin size={11} /> {request.city}</>)}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-extrabold leading-snug text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white">{request.title}</h3>
          {request.description && (
            <div className="mt-1.5">
              <p className={`text-[14px] font-medium leading-relaxed text-[#0B3445]/70 dark:text-slate-300 ${isExpanded ? "" : "line-clamp-3"}`}>
                {request.description}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                }}
                className="mt-1 text-sm font-bold text-[#0F9691] hover:underline"
              >
                {isExpanded ? "Voir moins" : "Voir plus"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold">
          {hasBudget && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 font-bold text-[#0B3445]/70 ring-1 ring-white">
              <Euro size={11} /> {request.budget_min}–{request.budget_max} €/j
            </span>
          )}
          {request.start_at && request.end_at && (
            <span className="inline-flex items-center gap-1.5 text-[#0B3445]/55">
              <Calendar size={11} />
              {new Date(request.start_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
              {" – "}
              {new Date(request.end_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            </span>
          )}
          {request.workload_percent && <span className="text-[#0B3445]/55">{request.workload_percent}%</span>}
        </div>

        {hasSkills && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {request.skills.slice(0, 5).map((s) => (
              <span key={s.id} className="rounded-lg bg-white/75 px-2.5 py-1 text-[11px] font-bold text-[#0B3445]/65 ring-1 ring-white transition hover:bg-[#16B8B1]/12 hover:text-[#0B6F6B]">
                {s.name}
              </span>
            ))}
            {request.skills.length > 5 && <span className="self-center text-xs font-semibold text-[#0B3445]/40">+{request.skills.length - 5}</span>}
          </div>
        )}

        <EngagementBar eng={eng} currentUser={currentUser}>
          {!isOwner && (currentUser?.role === "employee" || currentUser?.role === "student") && (
            <Link to={`/resource-requests/${request.id}`} className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2.5 text-[13px] font-bold text-[#0B3445]/70 ring-1 ring-white transition hover:bg-white dark:bg-white/10 dark:text-white">
              Proposer
            </Link>
          )}
          {!isOwner && currentUser?.role === "company" && (
            <button
              onClick={() => onPropose?.(request)}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-2.5 text-[13px] font-extrabold text-[#06303A] shadow-[0_10px_20px_-10px_rgba(22,184,177,0.85)] transition hover:-translate-y-px active:scale-95"
            >
              <UserPlus size={15} /> Proposer un salarié
            </button>
          )}
        </EngagementBar>
      </div>
    </article>
  );
}

function OfferFeedCard({ offer, currentCompanyId, currentUser, onDeleted, onApply }) {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const eng = useEngagement({
    basePath: `/job-offers/${offer.id}`,
    item: offer,
    shareUrl: `${window.location.origin}/actualite#offer-${offer.id}`,
  });

  const isMyOffer = offer.company_id === currentCompanyId;
  const company = offer.company;
  const typeLabel = OFFER_TYPE_LABELS[offer.offer_type] || offer.offer_type;
  const durationLabel = offer.duration_months
    ? `${offer.duration_months} mois`
    : offer.duration_text || null;

  const handleDelete = async () => {
    const ok = await askConfirm({ title: "Supprimer cette offre ?", text: "L'offre ne sera plus visible par les talents.", confirmLabel: "Supprimer" });
    if (!ok) return;
    setDeleting(true);
    try {
      await api.delete(`/job-offers/${offer.id}`);
      showToast("Offre supprimée", "success");
      onDeleted?.();
    } catch {
      showToast("Erreur suppression", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article id={`offer-${offer.id}`} className={`${card} group relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_26px_44px_-24px_rgba(11,52,69,0.4)]`}>
      <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#9CCBFF] to-[#4F9BF0]" />

      <div className="p-5 pl-6">
        <div className="flex items-start gap-3">
          <Avatar path={company?.logo_url || company?.logo_path} name={company?.name || "Entreprise"} size="md" rounded="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">{company?.name || "Entreprise"}</p>
              {company?.is_verified && <BadgeCheck size={14} className="text-[#16B8B1]" />}
              <span className="inline-flex items-center gap-1 rounded-full border border-[#4F9BF0]/25 bg-[#4F9BF0]/12 px-2 py-0.5 text-[10px] font-bold text-[#1F5FB0]">Recrutement</span>
              {isMyOffer && (
                <span className="rounded-full border border-[#0B3445]/10 bg-[#0B3445]/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#0B3445]/65">Ma publication</span>
              )}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B3445]/40">
              <Clock size={11} /> {timeAgo(offer.created_at)}
              {offer.city && (<><span>·</span><MapPin size={11} /> {offer.city}</>)}
              {offer.remote && (
                <span className="rounded-full bg-[#16B8B1]/12 px-2 py-0.5 text-[10px] font-bold text-[#0B6F6B]">Télétravail</span>
              )}
            </p>
          </div>

          {isMyOffer && (
            <button onClick={handleDelete} disabled={deleting} aria-label="Supprimer l'offre" className="rounded-lg p-2 text-[#0B3445]/40 transition hover:bg-rose-50 hover:text-rose-500">
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            </button>
          )}
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-white">
              {typeLabel}
            </span>
            {durationLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-3 py-1 text-[11px] font-bold text-[#0B6F6B]">
                <Clock size={11} /> {durationLabel}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-extrabold text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white">{offer.title}</h3>
          {offer.description && (
            <div className="mt-1.5">
              <p className={`text-[14px] font-medium leading-relaxed text-[#0B3445]/70 dark:text-slate-300 ${isExpanded ? "" : "line-clamp-4"}`}>
                {offer.description}
              </p>

              {(offer.description || "").length > 200 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                  }}
                  className="mt-1 text-sm font-bold text-[#0F9691] hover:underline"
                >
                  {isExpanded ? "Voir moins" : "Voir plus"}
                </button>
              )}
            </div>
          )}
        </div>

        <EngagementBar eng={eng} currentUser={currentUser}>
          {!isMyOffer && (currentUser?.role === "employee" || currentUser?.role === "student") && (
            <button onClick={() => onApply?.(offer)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-2.5 text-[13px] font-extrabold text-[#06303A] shadow-[0_10px_20px_-10px_rgba(22,184,177,0.85)] transition hover:-translate-y-px active:scale-95">
              Postuler
            </button>
          )}
          {!isMyOffer && currentUser?.role === "company" && (
            <button
              onClick={() => {
                const ownerId = offer.company?.owner_user_id;
                if (ownerId) navigate(`/messages?to=${ownerId}`);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2.5 text-[13px] font-bold text-[#0B3445]/70 ring-1 ring-white transition hover:bg-white dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
            >
              <MessageCircle size={15} /> Contacter
            </button>
          )}
        </EngagementBar>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  MODALES                                   */
/* -------------------------------------------------------------------------- */

function RecruiterProposalModal({ request, company, onClose, onSuccess }) {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [message, setMessage] = useState("");
  const [conditions, setConditions] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);

  useEffect(() => {
    api.get(`/companies/${company.id}/employees`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : (res.data.data || []);
        setEmployees(list);
      })
      .catch(() => setEmployees([]))
      .finally(() => setLoadingEmployees(false));
  }, [company.id]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedEmployeeId) {
      setError("Veuillez sélectionner un salarié à proposer.");
      return;
    }
    if (message.trim().length < 20) {
      setError("Le message d'accompagnement doit faire au moins 20 caractères.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/proposals/recruiter-apply", {
        resource_request_id: request.id,
        proposed_by_company_id: company.id,
        employee_id: selectedEmployeeId,
        message: message.trim(),
        conditions: conditions.trim() || null,
        start_at: startAt || null,
        end_at: endAt || null,
        status: "sent",
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi de la proposition.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      icon={Send}
      title="Proposer un salarié"
      subtitle={`Répondre à la demande de ${request.company?.name || "l'entreprise"}`}
      onClose={onClose}
      size="max-w-xl"
      footer={<ModalFooter onClose={onClose} formId="recruiter-proposal-form" saving={saving} icon={Send} label={saving ? "Envoi..." : "Envoyer la proposition"} />}
    >
      <form id="recruiter-proposal-form" onSubmit={submit} className="flex h-full flex-col space-y-5">
        <ErrorBox>{error}</ErrorBox>

        <div className="shrink-0 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/50 p-4 dark:border-white/10 dark:bg-white/5">
          <p className="text-sm font-extrabold text-[#0B3445] dark:text-white">{request.title}</p>
          <p className="mt-1 line-clamp-2 text-xs font-medium text-[#0B3445]/60 dark:text-slate-400">{request.description}</p>
          {request.start_at && request.end_at && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#0B6F6B] dark:text-[#16B8B1]">
              <Calendar size={12} />
              Du {new Date(request.start_at).toLocaleDateString("fr-FR")} au {new Date(request.end_at).toLocaleDateString("fr-FR")}
            </p>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">

          <Field icon={Users} label="Quel salarié souhaitez-vous proposer ? *">
            {loadingEmployees ? (
              <div className="flex items-center gap-2 px-3 py-2 text-sm text-[#0B3445]/50">
                <Loader2 size={14} className="animate-spin" /> Chargement de vos salariés...
              </div>
            ) : employees.length === 0 ? (
              <div className="rounded-xl border border-[#0B3445]/10 bg-[#EAF8FF]/50 px-3 py-2 text-sm text-[#0B3445]/55 dark:border-white/10 dark:bg-white/5">
                Vous n'avez pas encore de salarié enregistré.
              </div>
            ) : (
              <select
                required
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className={inputCls}
              >
                <option value="">— Choisir un salarié —</option>
                {employees.map((emp) => {
                  const profileId =
                    emp.professional_profile_id ||
                    emp.user?.professional_profile?.id ||
                    emp.user?.professionalProfile?.id;

                  const name = emp.user?.name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim() || "Salarié";

                  if (!profileId) {
                    return (
                      <option key={emp.id} value="" disabled>
                        {name} (Profil professionnel manquant)
                      </option>
                    );
                  }

                  return (
                    <option key={emp.id} value={profileId}>
                      {name} {emp.position ? `- ${emp.position}` : ""}
                    </option>
                  );
                })}
              </select>
            )}
          </Field>

          <Field icon={FileText} label="Message d'accompagnement *">
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Expliquez pourquoi ce talent correspond parfaitement à la demande..."
              className={inputCls}
            />
            <p className={`mt-1 text-xs ${message.length < 20 ? "text-amber-500" : "text-[#0B3445]/45"}`}>
              {message.length} / 20 caractères minimum
            </p>
          </Field>

          <Field icon={Quote} label="Conditions particulières (optionnel)">
            <textarea
              rows={2}
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              placeholder="Rémunération, avantages..."
              className={inputCls}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field icon={Calendar} label="Date de début (optionnel)">
              <input type="date" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={inputCls} />
            </Field>
            <Field icon={Calendar} label="Date de fin (optionnel)">
              <input type="date" value={endAt} min={startAt} onChange={(e) => setEndAt(e.target.value)} className={inputCls} />
            </Field>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

function EmployeeDetailModal({ employee, onClose }) {
  const name = employee.user?.name || `${employee.first_name || ""} ${employee.last_name || ""}`.trim() || "Salarié";
  const email = employee.user?.email || employee.email;
  const phone = employee.user?.phone || employee.phone;

  // Priorité absolue au champ 'position' de la table employees
  const rawPosition =
    employee.position ||
    employee.headline ||
    employee.user?.professional_profile?.headline ||
    employee.user?.professionalProfile?.headline;

  const position = rawPosition || "Poste non spécifié";

  const profile = employee.user?.professional_profile || employee.user?.professionalProfile;
  const bio = profile?.bio;
  const avatar = employee.photo_path || profile?.avatar_path;

  const contractType = employeeContract(employee);
  const contract = CONTRACTS[contractType];
  const isTrialEmployee = employee.status === "trial";
  const hasEnded = employee.status === "ended";

  const group = CONTRACT_GROUPS.find((g) => g.types.includes(contractType));
  const HeaderIcon = group?.icon || Users;

  return (
    <ModalShell
      icon={HeaderIcon}
      title="Détails du salarié"
      subtitle={position}
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} cancelLabel="Fermer" />}
    >
      <div className="flex flex-col items-center text-center">
        <Avatar path={avatar} name={name} size="xl" />

        <h3 className="mt-3 text-base font-extrabold text-[#0B3445] dark:text-white">{name}</h3>

        {position && (
          <p className="mt-1 text-sm font-bold text-[#0F9691]">{position}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[#0B3445]/[0.06] px-3 py-1 text-xs font-bold text-[#0B3445]/65">
            {employee.is_borrowed ? "Salarié temporaire" : contract?.short || "Salarié"}
          </span>
          {isTrialEmployee && (
            <span className="inline-flex items-center rounded-full bg-[#8B7CF0]/12 px-3 py-1 text-xs font-bold text-[#5B49C9]">Période d'essai</span>
          )}
          {hasEnded && (
            <span className="inline-flex items-center rounded-full bg-[#0B3445]/[0.06] px-3 py-1 text-xs font-bold text-[#0B3445]/50">Contrat terminé</span>
          )}
          {employee.has_account ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-3 py-1 text-xs font-bold text-[#0B6F6B]"><CheckCircle size={12} /> Compte actif</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B3445]/[0.06] px-3 py-1 text-xs font-bold text-[#0B3445]/50"><AlertCircle size={12} /> Sans compte</span>
          )}

          {employee.on_loan_to && (
            <span className="inline-flex items-center rounded-full bg-[#8B7CF0]/12 px-3 py-1 text-xs font-bold text-[#5B49C9]">
              Prêté à {employee.on_loan_to}
            </span>
          )}
        </div>
      </div>

      {bio && (
        <div className="mt-5 rounded-2xl border border-[#0B3445]/8 bg-[#EAF8FF]/50 p-3.5 dark:border-white/10 dark:bg-white/5">
          <p className="text-xs font-semibold text-[#0B3445]/45">À propos</p>
          <p className="mt-1 text-sm leading-relaxed text-[#0B3445]/70 dark:text-slate-300">{bio}</p>
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        {email && <DetailRow icon={Mail} label="Email" value={email} />}
        {phone && <DetailRow icon={Phone} label="Téléphone" value={phone} />}

        {position && (
          <DetailRow icon={Badge} label="Poste" value={position} />
        )}

        <DetailRow icon={FileText} label="Contrat" value={employee.is_borrowed ? `Prêté par ${employee.lender}` : (contract?.label || "CDI")} />

        {employee.start_date && <DetailRow icon={Calendar} label="Début" value={formatDate(employee.start_date)} />}
        <DetailRow
          icon={Calendar}
          label={employee.end_date ? "Fin prévue" : "Échéance"}
          value={employee.end_date ? formatDate(employee.end_date) : contractType === "permanent" ? "Sans date de fin (CDI)" : "À définir"}
        />
      </div>
    </ModalShell>
  );
}

function MemberDetailModal({ member, companyId, companyLogo, onClose, onPhotoUpdated }) {
  const [uploading, setUploading] = useState(false);
  const photoInputRef = useRef(null);

  const name = member.user?.name || "Utilisateur";
  const email = member.user?.email;
  const role = member.role;
  const profile = member.user?.professional_profile || member.user?.professionalProfile;
  const headline = profile?.headline;

  const avatar = profile?.avatar_path || member.user?.avatar_path || (role === "owner" ? companyLogo : null) || member.photo_path || null;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast("Photo trop lourde (2 Mo max)", "error"); return; }
    setUploading(true);
    const fd = new FormData();
    fd.append("photo", file);
    try {
      await api.post(`/companies/${companyId}/members/${member.id}/photo`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      showToast("Photo mise à jour", "success");
      onPhotoUpdated?.();
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur upload", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <ModalShell
      icon={Users}
      title="Détails du membre"
      subtitle={headline || "Membre de l'entreprise"}
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} cancelLabel="Fermer" />}
    >
      <div className="flex flex-col items-center text-center">
        <div className="group relative cursor-pointer" onClick={() => photoInputRef.current?.click()}>
          <Avatar path={avatar} name={name} size="xl" />
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-[#0B3445]/55 opacity-0 transition group-hover:opacity-100">
            {uploading ? <Loader2 size={20} className="animate-spin text-white" /> : <Camera size={20} className="text-white" />}
          </div>
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
        </div>
        <h3 className="mt-3 text-base font-extrabold text-[#0B3445] dark:text-white">{name}</h3>
        {headline && <p className="mt-1 text-xs text-[#0B3445]/55">{headline}</p>}
        <span className={`mt-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${role === "owner" || role === "admin" ? "bg-[#16B8B1]/12 text-[#0B6F6B]" : "bg-[#0B3445]/[0.06] text-[#0B3445]/55"}`}>
          {role}
        </span>
      </div>

      {email && <div className="mt-5"><DetailRow icon={Mail} label="Email" value={email} /></div>}
      <p className="mt-4 text-center text-xs text-[#0B3445]/40">Cliquez sur la photo pour la modifier</p>
    </ModalShell>
  );
}

function AllPeopleModal({ title, subtitle, icon, people, type, onClose, onAdd, onClick, onRemove, companyLogo }) {
  const [search, setSearch] = useState("");

  const filtered = people.filter((p) => {
    const name = p.user?.name || `${p.first_name || ""} ${p.last_name || ""}`.trim();
    const email = p.user?.email || p.email || "";
    const q = search.toLowerCase();
    return !q || name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
  });

  return (
    <ModalShell
      icon={icon}
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      size="max-w-4xl"
      footer={
        <>
          <p className="mr-auto text-xs font-semibold text-[#0B3445]/50">{filtered.length} sur {people.length}</p>
          <ModalFooter onClose={onClose} cancelLabel="Fermer" />
          <button onClick={onAdd} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-2 text-xs font-extrabold text-[#06303A] shadow-[0_10px_20px_-10px_rgba(22,184,177,0.85)] transition hover:-translate-y-px active:scale-95">
            <Plus size={15} /> Ajouter
          </button>
        </>
      }
    >
      <div className="mb-5 flex items-center gap-2 rounded-2xl border border-[#0B3445]/10 bg-white/80 px-3.5 py-2.5 transition focus-within:border-[#16B8B1] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0A1230]">
        <Search size={15} className="shrink-0 text-[#0B3445]/40" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom ou email..."
          className="w-full !border-0 !bg-transparent !p-0 !shadow-none text-sm font-medium text-[#0B3445] placeholder:text-[#0B3445]/40 focus:!outline-none focus:!ring-0 dark:text-white"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF8FF] text-[#0B3445]/40"><Search size={20} /></span>
          <p className="mt-3 text-sm font-bold text-[#0B3445]/60">Aucun résultat</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const isMember = type === "member";
            const name = p.user?.name || `${p.first_name || ""} ${p.last_name || ""}`.trim() || "Utilisateur";
            const email = p.user?.email || p.email;

            const isOwner = isMember && p.role === "owner";

            const avatar =
                p.user?.avatar_path ||
                p.photo_path ||
                p.user?.professional_profile?.avatar_path ||
                p.user?.professionalProfile?.avatar_path ||
                (isOwner ? companyLogo : null);

            const contractType = employeeContract(p);
            // Recherche approfondie du poste (y compris le headline injecté par le backend)
            const realPosition =
              p.position ||
              p.headline ||
              p.user?.employee?.position ||
              p.user?.professional_profile?.headline ||
              p.user?.professionalProfile?.headline;

            const cleanPosition = realPosition;
            const sub = isMember
              ? p.role
              : [cleanPosition, CONTRACTS[contractType]?.short].filter(Boolean).join(" · ");

            return (
              <div
                key={p.id}
                onClick={() => onClick?.(p)}
                className={`group relative rounded-[22px] border border-[#0B3445]/8 bg-[#EAF8FF]/40 p-4 transition duration-300 dark:border-white/10 dark:bg-white/5 ${onClick ? "cursor-pointer hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:bg-white hover:shadow-[0_18px_30px_-18px_rgba(11,52,69,0.35)] dark:hover:bg-white/10" : ""}`}
              >
                {/* On empêche la suppression d'un emprunté ou du propriétaire */}
                {onRemove && !isOwner && !p.is_borrowed && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onRemove(p.id); }}
                    className="absolute right-2 top-2 z-10 hidden rounded-md bg-white p-1.5 text-[#0B3445]/40 shadow-sm transition hover:bg-rose-50 hover:text-rose-500 group-hover:block dark:bg-[#0A1230]"
                    title={`Supprimer ce ${isMember ? "membre" : "salarié"}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}

                <div className="flex flex-col items-center text-center">
                  <Avatar path={avatar} name={name} size="lg" />
                  <p className="mt-3 line-clamp-1 text-sm font-extrabold text-[#0B3445] dark:text-white">{name}</p>
                  {sub && <p className="mt-0.5 line-clamp-1 text-xs font-bold text-[#0F9691]">{sub}</p>}
                  {email && <p className="mt-0.5 line-clamp-1 text-xs text-[#0B3445]/45">{email}</p>}

                  {p.on_loan_to && (
                    <span className="mt-2 inline-flex rounded-full bg-[#8B7CF0]/12 px-2.5 py-1 text-[10px] font-bold text-[#5B49C9]">
                      Prêté à {p.on_loan_to}{p.on_loan_until ? ` · jusqu'au ${formatDate(p.on_loan_until)}` : ""}
                    </span>
                  )}
                  {p.is_borrowed && (
                    <span className="mt-2 inline-flex rounded-full bg-[#8B7CF0]/12 px-2.5 py-1 text-[10px] font-bold text-[#5B49C9]">
                      Salarié temporaire · prêté par {p.lender}
                    </span>
                  )}

                  {!isMember && (p.end_date || contractType === "permanent") && (
                    <p className="mt-1.5 text-[10px] font-semibold text-[#0B3445]/45">
                      {p.end_date ? `Fin prévue : ${formatDate(p.end_date)}` : "Sans date de fin (CDI)"}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

function CompanyFormModal({ company, onClose, onSuccess }) {
  const isEditing = !!company;
  const [form, setForm] = useState(
    company ? {
      name: company.name || "", description: company.description || "",
      industry: company.industry || "", country: company.country || "Madagascar",
      city: company.city || "", website: company.website || "",
      address: company.address || "", phone: company.phone || "",
      size: company.size || "", latitude: company.latitude || "", longitude: company.longitude || "",
    } : { ...EMPTY_FORM }
  );
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form };
    Object.keys(payload).forEach((key) => {
      if (payload[key] === "" || payload[key] === undefined) payload[key] = null;
    });
    payload.name = form.name;

    try {
      if (isEditing) await api.patch(`/companies/${company.id}`, payload);
      else await api.post("/companies", payload);
      onSuccess();
    } catch (err) {
      const message = err.response?.data?.message || Object.values(err.response?.data?.errors || {})[0]?.[0] || "Erreur";
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      icon={Building}
      title={isEditing ? "Modifier l'entreprise" : "Créer mon entreprise"}
      subtitle={isEditing ? company.name : "Présentez votre activité au réseau."}
      onClose={onClose}
      size="max-w-2xl"
      footer={<ModalFooter onClose={onClose} formId="company-form" saving={saving} icon={Save} label={isEditing ? "Enregistrer" : "Créer"} />}
    >
      <form id="company-form" onSubmit={submit} className="space-y-4">
        <Field icon={Building} label="Nom *">
          <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
        </Field>
        <Field icon={FileText} label="Description">
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={Layers} label="Secteur">
            <input type="text" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={inputCls} />
          </Field>
          <Field icon={Users} label="Taille">
            <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className={inputCls}>
              <option value="">Sélectionner</option>
              {COMPANY_SIZES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={Globe} label="Pays">
            <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls}>
              {countries.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
            </select>
          </Field>
          <Field icon={MapPin} label="Ville">
            <input type="text" list="city-list" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
            <datalist id="city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
        </div>
        <Field icon={MapPin} label="Adresse">
          <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={Link2} label="Site web">
            <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." className={inputCls} />
          </Field>
          <Field icon={Phone} label="Téléphone">
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </Field>
        </div>
      </form>
    </ModalShell>
  );
}

function AddMemberModal({ companyId, onClose, onSuccess }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestedUser, setSuggestedUser] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  useEffect(() => {
    const e = email.trim();
    if (!e || !e.includes("@") || e.length < 5) { setSuggestedUser(null); return undefined; }
    setSearching(true);
    const timeout = setTimeout(() => {
      api.get(`/users/search?email=${encodeURIComponent(e)}`)
        .then((res) => {
          const u = res.data;
          setSuggestedUser(u);
          if (u.avatar_path) setAvatarPreview(`/storage/${u.avatar_path}`);
        })
        .catch(() => setSuggestedUser(null))
        .finally(() => setSearching(false));
    }, 500);
    return () => clearTimeout(timeout);
  }, [email]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast("Photo trop lourde (2 Mo max)", "error"); return; }
    setPhotoFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const userRes = await api.get(`/users/search?email=${encodeURIComponent(email)}`);
      const memberRes = await api.post(`/companies/${companyId}/members`, { user_id: userRes.data.id, role });
      const createdMember = memberRes.data.data;

      if (photoFile && createdMember?.id) {
        const fd = new FormData();
        fd.append("photo", photoFile);
        try {
          await api.post(`/companies/${companyId}/members/${createdMember.id}/photo`, fd, { headers: { "Content-Type": "multipart/form-data" } });
        } catch (err) {
          console.warn("Photo non uploadée :", err.response?.data);
        }
      }

      showToast("Membre ajouté", "success");
      onSuccess();
    } catch (err) {
      showToast(err.response?.data?.message || "Utilisateur introuvable", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      icon={UserPlus}
      title="Ajouter un membre"
      subtitle="Invitez un utilisateur TalentShare dans votre équipe."
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} formId="member-form" saving={saving} icon={Plus} label="Ajouter" />}
    >
      <form id="member-form" onSubmit={submit} className="space-y-5">
        <PhotoPicker preview={avatarPreview} onPick={handlePhotoSelect} label="Photo du membre" />

        <Field icon={Mail} label="Email *">
          <div className="relative">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemple.com" className={inputCls} />
            {searching && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#16B8B1]" />}
          </div>
          <AccountFound user={suggestedUser} />
        </Field>

        <Field icon={Users} label="Rôle">
          <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
            <option value="member">Membre</option>
            <option value="admin">Administrateur</option>
            <option value="viewer">Visualisateur</option>
          </select>
        </Field>
      </form>
    </ModalShell>
  );
}

function AddEmployeeModal({ companyId, onClose, onSuccess }) {
  const [form, setForm] = useState({
    email: "", first_name: "", last_name: "", position: "", phone: "",
    contract_type: "permanent", start_date: "", end_date: "",
  });
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestedUser, setSuggestedUser] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const updateContract = (patch) =>
    setForm((prev) => {
      const next = { ...prev, ...patch };
      const months = DEFAULT_MONTHS[next.contract_type];
      next.end_date = months ? addMonthsISO(next.start_date, months) : "";
      return next;
    });

  const formatPhoneNumber = (value) => {
    if (!value) return value;
    const phoneNumber = value.replace(/[^\d]/g, "");

    if (phoneNumber.length <= 3) return phoneNumber;
    if (phoneNumber.length <= 5) return `${phoneNumber.slice(0, 3)} ${phoneNumber.slice(3)}`;
    if (phoneNumber.length <= 8) return `${phoneNumber.slice(0, 3)} ${phoneNumber.slice(3, 5)} ${phoneNumber.slice(5)}`;

    return `${phoneNumber.slice(0, 3)} ${phoneNumber.slice(3, 5)} ${phoneNumber.slice(5, 8)} ${phoneNumber.slice(8, 10)}`;
  };

  useEffect(() => {
    const email = form.email.trim();
    if (!email || !email.includes("@") || email.length < 5) { setSuggestedUser(null); return undefined; }
    setSearching(true);
    const timeout = setTimeout(() => {
      api.get(`/users/search?email=${encodeURIComponent(email)}`)
        .then((res) => {
          const u = res.data;
          setSuggestedUser(u);
          setForm((prev) => ({
            ...prev,
            first_name: prev.first_name || u.first_name || "",
            last_name: prev.last_name || u.last_name || "",
            phone: prev.phone || (u.phone ? formatPhoneNumber(u.phone) : ""),
            position: prev.position || "",
          }));
          if (u.avatar_path) setAvatarPreview(`/storage/${u.avatar_path}`);
        })
        .catch(() => setSuggestedUser(null))
        .finally(() => setSearching(false));
    }, 500);
    return () => clearTimeout(timeout);
  }, [form.email]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast("Photo trop lourde (2 Mo max)", "error"); return; }
    setPhotoFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();

    if (!form.email.endsWith("@gmail.com")) {
      showToast("L'adresse email doit se terminer par @gmail.com", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => { if (payload[k] === "") payload[k] = null; });
      payload.email = form.email;
      payload.first_name = form.first_name;
      payload.last_name = form.last_name;
      if (form.contract_type === "permanent") payload.end_date = null;

      const res = await api.post(`/companies/${companyId}/employees`, payload);
      const created = res.data.data;

      if (photoFile && created?.id) {
        const fd = new FormData();
        fd.append("photo", photoFile);
        try {
          await api.post(`/companies/${companyId}/employees/${created.id}/photo`, fd, { headers: { "Content-Type": "multipart/form-data" } });
        } catch (err) {
          console.warn("Photo non uploadée :", err.response?.data);
        }
      }

      // Le toast de succès est émis par la page (onSuccess)
      onSuccess();
    } catch (err) {
      const msg = err.response?.data?.message || "";
      if (err.response?.status === 409 || err.response?.status === 500 || msg.includes("existe déjà") || msg.includes("dupliquée")) {
        showToast("Cette personne est déjà enregistrée dans l'entreprise.", "error");
      } else {
        showToast(msg || "Erreur", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      icon={UserPlus}
      title="Ajouter un salarié"
      subtitle="Renseignez les informations de votre collaborateur."
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} formId="employee-form" saving={saving} icon={Plus} label="Ajouter" />}
    >
      <form id="employee-form" onSubmit={submit} className="space-y-5">
        <PhotoPicker preview={avatarPreview} onPick={handlePhotoSelect} label="Photo du salarié" />

        <Field icon={Mail} label="Email ">
          <div className="relative">
            <input
              type="email"
              required
              pattern="^[a-zA-Z0-9._%+\-]+@gmail\.com$"
              title="L'adresse doit être une adresse @gmail.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="exemple@gmail.com"
              className={inputCls}
            />
            {searching && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#16B8B1]" />}
          </div>
          <AccountFound user={suggestedUser} />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={Users} label="Prénom *">
            <input type="text" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className={inputCls} />
          </Field>
          <Field icon={Users} label="Nom *">
            <input type="text" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className={inputCls} />
          </Field>
        </div>

        <Field icon={Badge} label="Poste">
          <input type="text" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="Ex: Développeur" className={inputCls} />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field icon={FileText} label="Type de contrat">
            <select value={form.contract_type} onChange={(e) => updateContract({ contract_type: e.target.value })} className={inputCls}>
              <option value="internship">Stage</option>
              <option value="apprenticeship">Alternance</option>
              <option value="fixed_term">CDD</option>
              <option value="permanent">CDI</option>
            </select>
          </Field>
          <Field icon={Calendar} label="Début">
            <input type="date" value={form.start_date} onChange={(e) => updateContract({ start_date: e.target.value })} className={inputCls} />
          </Field>
          <Field icon={Calendar} label={form.contract_type === "permanent" ? "Fin" : "Fin (auto)"}>
            <input
              type="date"
              value={form.end_date}
              disabled={form.contract_type === "permanent"}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className={`${inputCls} disabled:opacity-50`}
            />
          </Field>
        </div>
        {form.contract_type === "permanent" && (
          <p className="-mt-3 text-[11px] text-[#0B3445]/45">CDI : pas de date de fin.</p>
        )}

        <Field icon={Phone} label="Téléphone">
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: formatPhoneNumber(e.target.value) })}
            placeholder="034 56 789 99"
            maxLength={14}
            className={inputCls}
          />
        </Field>
      </form>
    </ModalShell>
  );
}

function ApplyOfferModal({ offer, onClose, onSuccess }) {
  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/profile/me").then((r) => r.data).catch(() => null),
      api.get("/portfolio/my").then((r) => r.data).catch(() => null),
    ]).then(([p, pf]) => {
      setProfile(p);
      setPortfolio(pf);
      setLoading(false);
    });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!profile) { setError("Vous devez d'abord créer votre profil professionnel."); return; }

    setSaving(true);
    try {
      await api.post("/applications", {
        job_offer_id: offer.id,
        cover_letter: coverLetter || null,
        portfolio_id: portfolio?.id || null,
        cv_path: profile?.cv_path || null,
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la candidature.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      icon={Send}
      title={offer.title}
      subtitle={`Postuler chez ${offer.company?.name || "l'entreprise"}`}
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} formId="apply-form" saving={saving} disabled={loading || !profile} icon={Send} label={saving ? "Envoi..." : "Envoyer ma candidature"} />}
    >
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#16B8B1]" size={24} /></div>
      ) : (
        <form id="apply-form" onSubmit={submit} className="space-y-4">
          <ErrorBox>{error}</ErrorBox>

          {!profile && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <div>
                Vous n'avez pas encore de profil professionnel.{" "}
                <a href="/profile" className="font-extrabold underline">Créez-le d'abord</a>.
              </div>
            </div>
          )}

          <Field icon={FileText} label="Lettre de motivation">
            <textarea rows={5} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Expliquez pourquoi cette offre vous intéresse..." className={inputCls} />
          </Field>

          {portfolio && (
            <div className="flex items-center gap-2 rounded-xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-3 text-xs font-bold text-[#0B6F6B] dark:text-[#16B8B1]">
              <CheckCircle size={14} /> Votre portfolio sera joint automatiquement
            </div>
          )}
          {profile?.cv_path && (
            <div className="flex items-center gap-2 rounded-xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-3 text-xs font-bold text-[#0B6F6B] dark:text-[#16B8B1]">
              <CheckCircle size={14} /> Votre CV sera joint automatiquement
            </div>
          )}
        </form>
      )}
    </ModalShell>
  );
}