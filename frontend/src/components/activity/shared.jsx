import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "../../services/api";

export const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
export const fileUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`);
export const asArray = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.data) ? d.data : []);
export const formatShortDate = (d) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "");

// Correction du décalage de date (fuseau horaire)
export const toInputDate = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (typeof value === "string") return value.substring(0, 10);
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function timeAgo(d) {
  if (!d) return "";
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (!Number.isFinite(diff)) return "";
  if (diff < 60) return "À l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `il y a ${Math.floor(diff / 86400)} j`;
  return formatShortDate(d);
}

export const OFFER_TYPES = {
  internship: "Stage", apprenticeship: "Alternance", junior_mission: "Mission junior",
  first_job: "Emploi", fixed_term: "CDD", permanent: "Recrutement permanent",
};

export const hash = (value) => [...String(value || "")].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
export const GRADIENTS = [
  "from-[#16B8B1] to-[#0F9691]", "from-[#5B9BFF] to-[#3478E8]", "from-[#9A86F5] to-[#6D5BD0]", "from-[#2DD4CC] to-[#1596B8]",
];

export const getMissionTitle = (mission) => {
  if (mission.title) return mission.title;
  if (mission.resource_offer?.title) return mission.resource_offer.title;
  if (mission.resource_request?.title) return mission.resource_request.title;
  if (mission.proposal?.resource_request?.title) return mission.proposal.resource_request.title;
  if (mission.job_offer?.title) return mission.job_offer.title;
  const talent = mission.profile?.user?.name || "Talent";
  const company = mission.requesting_company?.name || mission.requestingCompany?.name || "Entreprise";
  return `Mission de ${talent} chez ${company}`;
};

export function getAuthor(post) {
  const isTalent = post.author_type === "talent";
  const prof = post.author?.professional_profile;
  return {
    isTalent,
    name: isTalent ? post.author?.name || "Talent" : post.company?.name || post.author?.name || "Entreprise",
    logo: fileUrl(isTalent ? prof?.avatar_path || post.author?.avatar_path : post.company?.logo_path),
    subtitle: isTalent ? prof?.headline : [post.company?.city, post.company?.country].filter(Boolean).join(", "),
  };
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function useCountUp(target = 0, duration = 700) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) { setVal(target); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

export function useNow(interval = 60000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

/* ============================================ */
/* Système de design « Floating Glass »         */
/* ============================================ */
// Pas de backdrop-filter ici : il piégerait les éléments « fixed » (modales) contenus dans les cartes.
export const card =
  "rounded-[26px] bg-white/75 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_22px_48px_-28px_rgba(11,52,69,0.34)] font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif] dark:bg-[#102242]/60 dark:ring-white/10 dark:shadow-none";

// Surface interne (blocs posés dans une carte)
export const inset =
  "rounded-2xl bg-white/55 ring-1 ring-white/80 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset] dark:bg-white/5 dark:ring-white/10";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-4 py-2.5 text-[13px] font-bold text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-[.98] disabled:opacity-50";

export const btnAccent = btnPrimary;

export const btnSoft =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-white/70 px-4 py-2.5 text-[13px] font-semibold text-[#0B3445] ring-1 ring-white/90 shadow-sm transition hover:bg-white active:scale-[.98] disabled:opacity-50 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-white/15";

export const inputGlass =
  "w-full rounded-xl border-0 bg-white/75 px-4 py-3 text-sm text-[#0B3445] outline-none ring-1 ring-[#0B3445]/10 transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10";

export const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-root{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ts-pop{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
@keyframes ts-shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
.ts-fade,.ts-rise{animation:ts-fade .4s ease-out backwards}
.ts-pop{animation:ts-pop .2s ease-out}
.ts-skel{background:linear-gradient(90deg,rgba(255,255,255,.35) 25%,rgba(255,255,255,.75) 50%,rgba(255,255,255,.35) 75%);background-size:800px 100%;animation:ts-shimmer 1.6s linear infinite}
.ts-noscroll{scrollbar-width:none}.ts-noscroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.ts-fade,.ts-rise,.ts-pop,.ts-skel{animation:none!important}}
`;

/* ============================================ */
/* Titre de section (léger, sans bandeau sombre) */
/* ============================================ */
export function SectionHeader({ icon: Icon, eyebrow, title, subtitle, badge, action, className = "" }) {
  return (
    <div className={`mb-4 flex flex-wrap items-center gap-3 ${className}`}>
      {Icon && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] shadow-[0_10px_20px_-12px_rgba(11,52,69,0.5)] ring-1 ring-white/90">
          <Icon size={18} strokeWidth={2} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0F9691] dark:text-[#5EE0DA]">{eyebrow}</p>}
        <h2 className="truncate text-[15px] font-extrabold leading-tight tracking-tight text-[#0B3445] dark:text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {badge && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#0F9691] ring-1 ring-white/90 dark:bg-white/10 dark:text-[#5EE0DA] dark:ring-white/10">
          <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
          {badge}
        </span>
      )}
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* Carte de statistique */
export function StatTile({ label, value, hint, icon: Icon, tone = "navy" }) {
  const tones = {
    navy: "from-[#BBDFFF] to-[#E4DCFF] text-[#0B3445]",
    teal: "from-[#A8EDE8] to-[#C9F3F5] text-[#0B3445]",
    blue: "from-[#BBDFFF] to-[#C9F3F5] text-[#0B3445]",
    amber: "from-[#FFE9A8] to-[#FFD6A0] text-[#6B4500]",
  };
  return (
    <div className={`flex items-start justify-between gap-3 p-4 ${inset}`}>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1.5 text-3xl font-extrabold leading-none tracking-tight text-[#0B3445] tabular-nums dark:text-white">{value}</p>
        {hint && <p className="mt-2 truncate text-[11px] text-slate-400">{hint}</p>}
      </div>
      {Icon && (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/90 ${tones[tone] || tones.navy}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
      )}
    </div>
  );
}

/* ============================================ */
/* Petits composants                            */
/* ============================================ */
export function Avatar({ src, name, size = 40, rounded = "rounded-full", fit = "cover", className = "" }) {
  const [err, setErr] = useState(false);
  useEffect(() => setErr(false), [src]);
  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] font-bold text-[#0B3445] ring-2 ring-white shadow-[0_8px_18px_-10px_rgba(11,52,69,0.5)] dark:ring-[#102242] ${rounded} ${className}`}
    >
      {src && !err ? (
        <img src={src} alt="" onError={() => setErr(true)} className={`h-full w-full ${fit === "contain" ? "bg-white object-contain p-1" : "object-cover"}`} />
      ) : (
        <span style={{ fontSize: size * 0.4 }}>{(name || "?").charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

export function Chip({ icon: Icon, children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-white/75 text-[#0B3445] ring-white/90 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10",
    teal: "bg-[#16B8B1]/12 text-[#0F9691] ring-[#16B8B1]/25 dark:text-[#5EE0DA]",
    sky: "bg-[#BBDFFF]/55 text-[#0B3445] ring-white/80 dark:text-sky-200",
    lavender: "bg-[#E4DCFF]/70 text-[#3B2D7A] ring-white/80 dark:text-violet-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${tones[tone] || tones.neutral}`}>
      {Icon && <Icon size={13} className="text-[#16B8B1]" />} {children}
    </span>
  );
}

/* Badge de statut harmonisé */
const BADGE_TONES = {
  teal: "bg-[#16B8B1]/12 text-[#0F9691] ring-[#16B8B1]/25 dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  amber: "bg-amber-50/90 text-amber-700 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300",
  rose: "bg-rose-50/90 text-rose-600 ring-rose-200/70 dark:bg-rose-500/10 dark:text-rose-300",
  sky: "bg-[#BBDFFF]/55 text-[#0B3445] ring-white/80 dark:bg-sky-500/10 dark:text-sky-200",
  slate: "bg-white/70 text-slate-600 ring-white/90 dark:bg-white/10 dark:text-slate-300",
};
export function StatusBadge({ tone = "teal", icon: Icon, children, className = "" }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${BADGE_TONES[tone] || BADGE_TONES.teal} ${className}`}>
      {Icon && <Icon size={11} />}{children}
    </span>
  );
}

export function Empty({ icon: Icon, text, compact = false }) {
  return (
    <div className={`flex w-full flex-col items-center justify-center rounded-2xl bg-white/45 px-4 text-center ring-1 ring-dashed ring-[#16B8B1]/35 dark:bg-white/[0.03] dark:ring-[#16B8B1]/20 ${compact ? "py-7" : "py-12"}`}>
      {Icon && (
        <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] shadow-[0_10px_20px_-12px_rgba(11,52,69,0.5)] ring-1 ring-white/90">
          <Icon size={19} />
        </span>
      )}
      <p className="max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  );
}

/* Fenêtre modale : verre clair, titre compact (plus de gros en-tête sombre) */
export function ModalShell({ title, subtitle, eyebrow, icon: Icon, onClose, children, footer, maxWidth = "max-w-3xl" }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ts-root fixed inset-0 z-[100] flex items-center justify-center bg-[#0B3445]/35 p-4 backdrop-blur-md" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`ts-pop flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-[30px] bg-white/90 shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white backdrop-blur-2xl dark:bg-[#0E2038]/95 dark:ring-white/10`}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#0B3445]/[0.07] px-6 py-4 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
                <Icon size={18} />
              </span>
            )}
            <div className="min-w-0">
              {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0F9691]">{eyebrow}</p>}
              <h3 className="truncate text-[15px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">{title}</h3>
              {subtitle && <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3445]/5 text-[#0B3445] transition hover:bg-[#0B3445]/10 dark:bg-white/10 dark:text-white">
            <X size={17} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer}
      </div>
    </div>
  );
}