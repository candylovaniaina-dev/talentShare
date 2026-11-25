import React from "react";
import { ChevronRight } from "lucide-react";

export const JAKARTA = "font-['Plus_Jakarta_Sans',sans-serif]";

/* Police + animations (à rendre une fois par page) */
export function JakartaStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
      @keyframes tscIn { from { opacity: 0; transform: translateY(16px) scale(.985); } to { opacity: 1; transform: none; } }
      @keyframes tscShine { 0% { transform: translateX(-120%) skewX(-18deg); } 100% { transform: translateX(320%) skewX(-18deg); } }
      @keyframes tscBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      @keyframes tscPulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
      .tsc-in { animation: tscIn .55s cubic-bezier(.2,.7,.2,1) both; }
      .tsc-bar { transform-origin: left; animation: tscBar .9s cubic-bezier(.2,.7,.2,1) .2s both; }
      .tsc-dot { animation: tscPulse 2s ease-in-out infinite; }
      .tsc-card:hover .tsc-shine { animation: tscShine 1.1s ease-in-out; }
    `}</style>
  );
}

const GRADIENTS = {
  teal: "from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A]",
  indigo: "from-[#0B2235] via-[#1B2C66] to-[#3F51C4]",
};

const DOTS = {
  live: "bg-emerald-400",
  amber: "bg-amber-300",
  rose: "bg-rose-400",
  indigo: "bg-indigo-300",
  slate: "bg-slate-300",
};

/* ------------------------------ Carte (coque) ------------------------------ */
export function CardShell({ index = 0, className = "", children }) {
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      className={`tsc-in tsc-card group relative overflow-hidden rounded-[26px] border border-[#E3EAF3] bg-white shadow-[0_2px_14px_rgba(11,34,53,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#9FDCD8] hover:shadow-[0_22px_50px_-12px_rgba(15,143,138,0.28)] dark:border-white/10 dark:bg-[#131E47] dark:hover:border-[#16B8B1]/40 dark:hover:shadow-[0_22px_50px_-12px_rgba(0,0,0,0.7)] ${className}`}
    >
      {children}
    </article>
  );
}

/* ------------------------------ Badge verre ------------------------------- */
export function GlassBadge({ label, tone = "live" }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-md">
      <span className={`tsc-dot h-1.5 w-1.5 rounded-full ${DOTS[tone] || DOTS.live}`} />
      {label}
    </span>
  );
}

/* ------------------------------ Bouton verre ------------------------------ */
export function GlassButton({ children, active = false, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 backdrop-blur-md transition active:scale-90 ${
        active ? "bg-rose-500 text-white ring-rose-300/50" : "bg-white/12 text-white ring-white/20 hover:bg-white/25"
      } ${className}`}
    >
      {children}
    </button>
  );
}

/* ------------------------- En-tête dégradé (grille) ------------------------ */
export function CardHeader({ icon: Icon, kicker, title, badge, action, accent = "teal" }) {
  return (
    <header className={`relative overflow-hidden bg-gradient-to-br ${GRADIENTS[accent]} px-5 py-4 text-white`}>
      <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#16B8B1]/25 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
      <div className="tsc-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/20 backdrop-blur-md">
            {Icon && <Icon size={19} />}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-white/60">{kicker}</p>
            <p className="truncate text-[15px] font-extrabold tracking-tight">{title}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badge && <GlassBadge {...badge} />}
          {action}
        </div>
      </div>
    </header>
  );
}

/* --------------------------- Bloc latéral (liste) -------------------------- */
export function CardAside({ icon: Icon, kicker, title, badge, action, accent = "teal" }) {
  return (
    <div className={`relative flex shrink-0 items-center justify-between gap-3 overflow-hidden bg-gradient-to-br ${GRADIENTS[accent]} p-4 text-white md:w-[210px] md:flex-col md:items-start md:justify-between`}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-3xl" />
      <div className="tsc-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <div className="relative flex items-center gap-3 md:flex-col md:items-start">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/20 backdrop-blur-md">
          {Icon && <Icon size={19} />}
        </span>
        <div className="leading-tight">
          <p className="text-[11px] font-medium text-white/60">{kicker}</p>
          <p className="text-[15px] font-extrabold tracking-tight">{title}</p>
        </div>
      </div>
      <div className="relative flex items-center gap-2">
        {badge && <GlassBadge {...badge} />}
        {action}
      </div>
    </div>
  );
}

/* --------------------------------- Puces ---------------------------------- */
export function MetaPill({ icon: Icon, children, tone = "default" }) {
  const tones = {
    default: "bg-[#F1F5FA] text-slate-600 dark:bg-white/5 dark:text-slate-300",
    teal: "bg-[#E6F7F6] text-[#0F8F8A] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${tones[tone]}`}>
      {Icon && <Icon size={13} className="shrink-0 opacity-80" />}
      {children}
    </span>
  );
}

/* ------------------------------- Compétences ------------------------------- */
export function SkillRow({ skills = [], max = 4 }) {
  if (!skills.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {skills.slice(0, max).map((s, i) => (
        <span key={`${s}-${i}`} className="max-w-[140px] truncate text-[12.5px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">
          {String(s)}
        </span>
      ))}
      {skills.length > max && <span className="text-xs font-semibold text-slate-400">+{skills.length - max}</span>}
    </div>
  );
}

/* ------------------------------ Bloc auteur ------------------------------- */
export function AuthorRow({ avatar, name, meta, right }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F7FB] p-2.5 pr-3 dark:bg-white/5">
      <div className="flex min-w-0 items-center gap-3">
        {avatar}
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13.5px] font-semibold text-slate-700 dark:text-slate-100">{name}</p>
          {meta && <p className="mt-0.5 truncate text-[11px] text-slate-400">{meta}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

/* ------------------------------ Progression ------------------------------- */
export function ProgressBlock({ label, hint, value = 0, tone = "teal" }) {
  const fill = tone === "amber" ? "from-amber-300 to-amber-500" : tone === "rose" ? "from-rose-300 to-rose-500" : "from-[#7FE8E1] to-[#16B8B1]";
  const hintColor = tone === "amber" ? "text-amber-600 dark:text-amber-300" : tone === "rose" ? "text-rose-500" : "text-[#0F9691] dark:text-[#16B8B1]";
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-slate-400">{label}</span>
        <span className={`shrink-0 font-bold ${hintColor}`}>{hint}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
        <div className={`tsc-bar h-full rounded-full bg-gradient-to-r ${fill}`} style={{ width: `${Math.max(4, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------ Pied de carte ------------------------------ */
export function FooterChip({ icon: Icon, children, muted = false }) {
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        muted ? "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
      }`}
    >
      {Icon && <Icon size={13} className="shrink-0" />}
      <span className="truncate">{children}</span>
    </span>
  );
}

export function OpenLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#0F9691] transition group-hover/open:gap-1.5 dark:text-[#16B8B1]">
      {children}
      <ChevronRight size={15} className="transition group-hover/open:translate-x-0.5" />
    </span>
  );
}

export function CardFooter({ left, right }) {
  return (
    <footer className="flex items-center justify-between gap-3 border-t border-[#EDF1F6] px-5 py-3.5 dark:border-white/10">
      {left}
      {right}
    </footer>
  );
}