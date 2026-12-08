import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Search, X, Check, LayoutList, LayoutGrid, ArrowUpDown, ChevronDown } from "lucide-react";
import { Toast } from "./PublicationsUI";

/* ============================================ */
/* Utilitaires                                  */
/* ============================================ */
export const grad = (a) => `linear-gradient(135deg, ${a.from}, ${a.to})`;

export const TEAL = { from: "#36CFC9", to: "#0F9691" };
export const NAVY = { from: "#17405F", to: "#102D43" };

// 400000 -> 400 000
export const fmtAmount = (v) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? String(v) : n.toLocaleString("fr-FR");
};

// Nombre de jours restants avant une date (négatif si dépassée)
export const daysLeft = (d) => {
  if (!d) return null;
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return null;
  const n = new Date();
  n.setHours(0, 0, 0, 0);
  t.setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
};

export const TONES = {
  teal: { pill: "bg-[#16B8B1]/12 text-[#0B7F7A] ring-[#16B8B1]/25 dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]", dot: "bg-[#16B8B1]", from: "#36CFC9", to: "#0F9691" },
  slate: { pill: "bg-slate-100/80 text-slate-600 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10", dot: "bg-slate-400", from: "#94A3B8", to: "#64748B" },
  rose: { pill: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/20", dot: "bg-rose-500", from: "#FB7185", to: "#E11D48" },
  amber: { pill: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20", dot: "bg-amber-500", from: "#FBBF24", to: "#D97706" },
  navy: { pill: "bg-[#102D43]/[.07] text-[#102D43] ring-[#102D43]/15 dark:bg-white/10 dark:text-white dark:ring-white/15", dot: "bg-[#102D43] dark:bg-white", from: "#17405F", to: "#102D43" },
  violet: { pill: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20", dot: "bg-violet-500", from: "#A78BFA", to: "#6D4AE6" },
  blue: { pill: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20", dot: "bg-sky-500", from: "#60A5FA", to: "#2563EB" },
};

/* ============================================ */
/* Styles & animations (surfaces verre)         */
/* ============================================ */
export function PubStyle() {
  return (
    <style>{`
      @keyframes pub-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
      @keyframes pub-drawer{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
      @keyframes pub-fade{from{opacity:0}to{opacity:1}}
      @keyframes pub-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
      @keyframes pub-pulse{0%{box-shadow:0 0 0 0 rgba(22,184,177,.5)}100%{box-shadow:0 0 0 7px rgba(22,184,177,0)}}
      .pub-rise{animation:pub-rise .42s cubic-bezier(.2,.8,.2,1) backwards}
      .pub-drawer{animation:pub-drawer .32s cubic-bezier(.2,.8,.2,1) both}
      .pub-fade{animation:pub-fade .2s ease-out both}
      .pub-live{animation:pub-pulse 1.8s ease-out infinite}
      .pub-glass{
        background:rgba(255,255,255,.68);
        border:1px solid rgba(255,255,255,.92);
        box-shadow:0 1px 0 rgba(255,255,255,.95) inset,0 18px 42px -28px rgba(16,45,67,.38);
        -webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);
      }
      .pub-card{
        background:rgba(255,255,255,.76);
        border:1px solid rgba(255,255,255,.95);
        box-shadow:0 1px 0 rgba(255,255,255,.95) inset,0 14px 34px -26px rgba(16,45,67,.38);
        -webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4);
        transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;
      }
      .pub-card:hover{transform:translateY(-2px);border-color:rgba(54,207,201,.55);box-shadow:0 1px 0 rgba(255,255,255,.95) inset,0 24px 46px -26px rgba(15,150,145,.38)}
      .dark .pub-glass,.dark .pub-card{background:rgba(16,34,66,.58);border-color:rgba(255,255,255,.1);box-shadow:0 18px 42px -28px rgba(0,0,0,.6)}
      .pub-skel{background:linear-gradient(90deg,rgba(185,237,235,.45) 25%,rgba(255,255,255,.8) 50%,rgba(185,237,235,.45) 75%);background-size:200% 100%;animation:pub-shimmer 1.6s linear infinite}
      .dark .pub-skel{background:linear-gradient(90deg,rgba(255,255,255,.06) 25%,rgba(255,255,255,.13) 50%,rgba(255,255,255,.06) 75%);background-size:200% 100%}
      @media (prefers-reduced-motion:reduce){.pub-rise,.pub-drawer,.pub-fade,.pub-live,.pub-skel{animation:none!important}.pub-card{transition:none}.pub-card:hover{transform:none}}
    `}</style>
  );
}

/* Compteur animé */
export function useCountUp(target, duration = 700) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const to = Number(target) || 0;
    const from = prev.current;
    if (from === to) { setV(to); return undefined; }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(from + (to - from) * e));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

/* ============================================ */
/* Boutons                                      */
/* ============================================ */
const BTN = {
  primary: "bg-[#2CC4BE] text-[#062B33] shadow-sm shadow-[#16B8B1]/30 hover:-translate-y-px hover:bg-[#22B3AD]",
  navy: "bg-[#102D43] text-white shadow-sm shadow-[#102D43]/25 hover:-translate-y-px hover:bg-[#17405F]",
  secondary: "border border-white/90 bg-white/75 text-[#102D43] shadow-sm hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10",
  soft: "bg-[#16B8B1]/12 text-[#0B7F7A] hover:bg-[#16B8B1]/22 dark:text-[#5EE0DA]",
  ghost: "text-slate-600 hover:bg-white/75 hover:text-[#102D43] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white",
  danger: "text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400",
};

export function Btn({ variant = "secondary", size = "sm", icon: Icon, to, className = "", children, ...rest }) {
  const cls = `inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-bold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 disabled:opacity-50 ${
    size === "md" ? "px-4 py-2.5 text-[13px]" : "px-3 py-2 text-xs"
  } ${BTN[variant]} ${className}`;
  const content = (
    <>
      {Icon && <Icon size={size === "md" ? 16 : 14} />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  return <button type="button" className={cls} {...rest}>{content}</button>;
}

/* ============================================ */
/* Briques visuelles                            */
/* ============================================ */
export function Panel({ className = "", children, ...rest }) {
  return <div className={`pub-glass rounded-3xl ${className}`} {...rest}>{children}</div>;
}

/* Pastille d'icône : fond teinté doux, icône colorée */
export function IconTile({ icon: Icon, accent = TEAL, size = "md" }) {
  const s = size === "lg" ? "h-14 w-14 rounded-2xl" : size === "sm" ? "h-10 w-10 rounded-xl" : "h-12 w-12 rounded-2xl";
  return (
    <span
      className={`flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 ${s}`}
      style={{ background: `${accent.from}26`, color: accent.to, boxShadow: `inset 0 0 0 1px ${accent.from}40` }}
    >
      <Icon size={size === "lg" ? 24 : size === "sm" ? 17 : 21} strokeWidth={1.9} />
    </span>
  );
}

export function StatusPill({ tone = "slate", label, live = false }) {
  const t = TONES[tone] || TONES.slate;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${t.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot} ${live ? "pub-live" : ""}`} />
      {label}
    </span>
  );
}

export function TypeBadge({ accent, icon: Icon, children }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: `${accent.from}22`, color: accent.to }}
    >
      {Icon && <Icon size={11} />}
      {children}
    </span>
  );
}

const CHIP_TONES = {
  default: "bg-white/70 text-slate-600 ring-1 ring-slate-200/60 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10",
  teal: "bg-[#16B8B1]/12 text-[#0B7F7A] ring-1 ring-[#16B8B1]/20 dark:text-[#5EE0DA]",
  warn: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-400",
  danger: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70 dark:bg-rose-500/10 dark:text-rose-400",
};

export function Chip({ icon: Icon, tone = "default", children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${CHIP_TONES[tone]}`}>
      {Icon && <Icon size={13} className="opacity-70" />}
      {children}
    </span>
  );
}

/* Étiquette de compétence */
export function SkillTag({ children, muted = false }) {
  return (
    <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${muted ? "text-slate-400" : "bg-[#16B8B1]/10 text-[#0B7F7A] ring-1 ring-[#16B8B1]/15 dark:text-[#5EE0DA]"}`}>
      {children}
    </span>
  );
}

export function StatTile({ value, label, accent = false, tone }) {
  return (
    <div
      className={`flex min-w-[92px] flex-col items-center justify-center rounded-2xl px-4 py-3 text-center ring-1 transition ${
        accent
          ? "bg-[#16B8B1]/12 ring-[#16B8B1]/25"
          : "bg-white/60 ring-white/80 dark:bg-white/5 dark:ring-white/10"
      } ${tone === "danger" ? "!bg-rose-50 !ring-rose-200 dark:!bg-rose-500/10" : ""}`}
    >
      <span className={`text-2xl font-extrabold leading-none tabular-nums ${accent ? "text-[#0B7F7A] dark:text-[#5EE0DA]" : "text-[#102D43] dark:text-white"}`}>
        {value}
      </span>
      <span className="mt-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

/* Rangée de petits indicateurs séparés par des filets (liens possibles) */
export function MetricStrip({ items = [] }) {
  return (
    <div
      className="grid divide-x divide-[#102D43]/[.08] rounded-2xl bg-white/60 ring-1 ring-white/85 dark:divide-white/10 dark:bg-white/5 dark:ring-white/10"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((m) => {
        const body = (
          <div className="px-2 py-2.5 text-center">
            <p className={`text-lg font-extrabold leading-none tabular-nums ${m.accent ? "text-[#0B7F7A] dark:text-[#5EE0DA]" : "text-[#102D43] dark:text-white"}`}>{m.value}</p>
            <p className="mt-1.5 text-[10.5px] font-semibold leading-tight text-slate-500 dark:text-slate-400">{m.label}</p>
          </div>
        );
        return m.to ? (
          <Link key={m.label} to={m.to} aria-label={m.ariaLabel || m.label} className="block transition first:rounded-l-2xl last:rounded-r-2xl hover:bg-[#16B8B1]/10">
            {body}
          </Link>
        ) : (
          <div key={m.label}>{body}</div>
        );
      })}
    </div>
  );
}

/* Montant mis en avant (budget, rémunération, tarif) */
export function PriceBlock({ label, value, unit, empty = "Non précisé" }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      {value ? (
        <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-xl font-extrabold tracking-tight text-[#0B7F7A] dark:text-[#5EE0DA]">{value}</span>
          {unit && <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{unit}</span>}
        </p>
      ) : (
        <p className="mt-1 text-sm font-semibold text-slate-400">{empty}</p>
      )}
    </div>
  );
}

/* Barre de progression compacte */
export function ProgressLine({ label, hint, value = 0, tone = "teal" }) {
  const fill = tone === "amber" ? "#F59E0B" : tone === "rose" ? "#F43F5E" : "#16B8B1";
  const hintCls = tone === "amber" ? "text-amber-600" : tone === "rose" ? "text-rose-600" : "text-[#0B7F7A] dark:text-[#5EE0DA]";
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-[11px] font-semibold">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className={hintCls}>{hint}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#102D43]/[.08] dark:bg-white/10">
        <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: fill }} />
      </div>
    </div>
  );
}

/* Indicateur individuel (conservé pour compatibilité) */
export function KpiCard({ icon: Icon, label, value, tone = "teal", delay = 0 }) {
  const t = TONES[tone] || TONES.teal;
  const n = useCountUp(value);
  return (
    <div className="pub-glass pub-rise group relative overflow-hidden rounded-2xl p-4" style={{ animationDelay: `${delay}ms` }}>
      <div className="relative flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${t.from}26`, color: t.to }}>
          <Icon size={19} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-extrabold leading-none tabular-nums text-[#102D43] dark:text-white">{typeof value === "number" ? n : "–"}</p>
          <p className="mt-1.5 truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        </div>
      </div>
    </div>
  );
}

function KpiCell({ item, delay }) {
  const t = TONES[item.tone] || TONES.teal;
  const n = useCountUp(item.value);
  const Icon = item.icon;
  return (
    <div className="pub-rise bg-white/55 p-4 dark:bg-white/5 sm:p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${t.from}26`, color: t.to }}>
          <Icon size={19} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-extrabold leading-none tabular-nums text-[#102D43] dark:text-white">{typeof item.value === "number" ? n : "–"}</p>
          <p className="mt-1.5 truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
        </div>
      </div>
      {typeof item.ratio === "number" && (
        <div className="mt-3.5 h-1 overflow-hidden rounded-full bg-[#102D43]/[.07] dark:bg-white/10">
          <span className="block h-full rounded-full bg-[#16B8B1] transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, item.ratio))}%` }} />
        </div>
      )}
      {item.hint && <p className="mt-2 text-[11px] font-medium text-slate-400">{item.hint}</p>}
    </div>
  );
}

/* Bandeau de pilotage : plusieurs indicateurs dans une seule surface */
export function KpiStrip({ items = [] }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden bg-[#102D43]/[.06] dark:bg-white/10 lg:grid-cols-4">
      {items.map((item, i) => <KpiCell key={item.key || item.label} item={item} delay={i * 60} />)}
    </div>
  );
}

/* ============================================ */
/* Barre d'outils                               */
/* ============================================ */
export function Toolbar({ children }) {
  return (
    <div className="pub-glass pub-rise flex flex-col gap-3 rounded-2xl p-3 sm:p-3.5 xl:flex-row xl:items-center">
      {children}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="group relative block w-full xl:w-72">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#16B8B1]" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-xl border border-white/90 bg-white/80 py-2.5 pl-10 pr-9 text-[13px] font-medium text-slate-800 outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Effacer la recherche" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700">
          <X size={13} />
        </button>
      )}
    </label>
  );
}

export function FilterPills({ options, value, onChange }) {
  return (
    <div role="tablist" aria-label="Filtrer" className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl bg-white/50 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.id)}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
              active
                ? "bg-white text-[#102D43] shadow-sm dark:bg-white/10 dark:text-white"
                : "text-slate-500 hover:text-[#102D43] dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`min-w-[18px] rounded-full px-1.5 py-px text-center text-[10px] font-extrabold tabular-nums ${active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-400"}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SortSelect({ value, onChange, options, label }) {
  return (
    <label className="relative block">
      <ArrowUpDown size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none rounded-xl border border-white/90 bg-white/80 py-2.5 pl-9 pr-9 text-[13px] font-semibold text-slate-700 outline-none transition hover:bg-white focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
      >
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

export function ViewSwitch({ value, onChange }) {
  const items = [
    { id: "list", icon: LayoutList, label: "Vue liste" },
    { id: "grid", icon: LayoutGrid, label: "Vue grille" },
  ];
  return (
    <div role="group" aria-label="Affichage" className="flex rounded-xl bg-white/50 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
      {items.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex h-8 w-9 items-center justify-center rounded-lg transition-all duration-200 ${
            value === id ? "bg-white text-[#0F9691] shadow-sm dark:bg-white/10" : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
          }`}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
  );
}

export function ResultCount({ shown, total, noun = "résultat" }) {
  return (
    <p className="whitespace-nowrap text-xs font-semibold text-slate-500 dark:text-slate-400">
      <span className="font-extrabold text-[#102D43] dark:text-white">{shown}</span> / {total} {noun}{total > 1 ? "s" : ""}
    </p>
  );
}

/* ============================================ */
/* Progression du cycle de vie                  */
/* ============================================ */
export function Lifecycle({ steps, current }) {
  return (
    <ol className="flex w-full items-center" aria-label="Progression">
      {steps.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={s.id} className={`flex items-center ${i < steps.length - 1 ? "flex-1" : ""}`}>
            <span className="flex flex-col items-center gap-1">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition ${
                  done
                    ? "bg-[#16B8B1] text-white"
                    : now
                    ? "bg-[#102D43] text-white ring-4 ring-[#16B8B1]/25 dark:bg-[#16B8B1] dark:text-[#102D43]"
                    : "bg-slate-200/80 text-slate-400 dark:bg-white/10"
                }`}
              >
                {done ? <Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`hidden text-[10px] font-semibold sm:block ${now ? "text-[#102D43] dark:text-white" : "text-slate-400"}`}>{s.label}</span>
            </span>
            {i < steps.length - 1 && <span className={`mx-2 h-0.5 flex-1 rounded-full sm:mb-4 ${done ? "bg-[#16B8B1]" : "bg-slate-200/80 dark:bg-white/10"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

/* ============================================ */
/* Chargement & états vides                     */
/* ============================================ */
export function Skeleton({ count = 3 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Chargement">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="pub-glass flex gap-4 rounded-2xl p-5">
          <div className="pub-skel h-12 w-12 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <div className="pub-skel h-4 w-1/3 rounded-md" />
            <div className="pub-skel h-3 w-2/3 rounded-md" />
            <div className="flex gap-2">
              <div className="pub-skel h-6 w-24 rounded-lg" />
              <div className="pub-skel h-6 w-20 rounded-lg" />
              <div className="pub-skel h-6 w-28 rounded-lg" />
            </div>
          </div>
          <div className="pub-skel hidden h-16 w-48 rounded-2xl lg:block" />
        </div>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="pub-glass pub-rise relative overflow-hidden rounded-3xl border-dashed px-6 py-14 text-center">
      <span className="pointer-events-none absolute left-1/2 top-4 h-44 w-44 -translate-x-1/2 rounded-full bg-[#36CFC9]/20 blur-3xl" />
      <span className="relative mx-auto flex h-20 w-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-[#16B8B1]/20" />
        <IconTile icon={Icon} accent={TEAL} size="lg" />
      </span>
      <h3 className="relative mt-5 text-lg font-extrabold tracking-tight text-[#102D43] dark:text-white">{title}</h3>
      {text && <p className="relative mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
      {children && <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2.5">{children}</div>}
    </div>
  );
}

/* ============================================ */
/* Confirmation de succès → toast               */
/* (même signature qu'avant ; plus de plein écran) */
/* ============================================ */
export function SuccessOverlay({ title, text, onClose, duration = 4500 }) {
  return <Toast type="success" title={title} message={text} onClose={onClose} duration={duration} />;
}

/* ============================================ */
/* Panneau latéral de détail                    */
/* ============================================ */
export function DetailModal({ onClose, accent = TEAL, logo, eyebrow, title, badges, children, footer }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="pub-fade fixed inset-0 z-[9999] flex justify-end bg-[#102D43]/30 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-[3px]"
      onClick={onClose}
    >
      <PubStyle />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Détail"}
        className="pub-drawer relative flex h-full w-full max-w-[580px] flex-col overflow-hidden bg-[#F4FAFC]/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:bg-[#0B2235]/95 sm:m-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[28px] sm:border sm:border-white/90 dark:sm:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="absolute inset-x-0 top-0 h-1" style={{ background: grad(accent) }} />

        <header className="relative shrink-0 border-b border-[#102D43]/[.07] px-6 pb-5 pt-6 dark:border-white/10">
          <span className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full opacity-30 blur-3xl" style={{ background: accent.from }} />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              {logo}
              <div className="min-w-0">
                {eyebrow && <p className="mb-1 text-xs font-bold" style={{ color: accent.to }}>{eyebrow}</p>}
                <h3 className="text-xl font-extrabold leading-tight tracking-tight text-[#102D43] dark:text-white">{title}</h3>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="shrink-0 rounded-xl bg-white/80 p-2 text-slate-500 shadow-sm transition hover:bg-white hover:text-[#102D43] dark:bg-white/10 dark:text-slate-300">
              <X size={18} />
            </button>
          </div>
          {badges && <div className="relative mt-4 flex flex-wrap gap-2">{badges}</div>}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#102D43]/[.07] bg-white/60 px-6 py-3.5 dark:border-white/10 dark:bg-white/5">
          {footer}
        </div>
      </aside>
    </div>,
    document.body
  );
}

export function HeaderBadge({ children, tone = "plain", dot }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
      tone === "live"
        ? "bg-[#16B8B1]/15 text-[#0B7F7A] dark:text-[#5EE0DA]"
        : tone === "danger"
        ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70"
        : "bg-white/80 text-[#102D43] ring-1 ring-slate-200/70 dark:bg-white/10 dark:text-white dark:ring-white/10"
    }`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${tone === "live" ? "bg-[#16B8B1]" : "bg-slate-400"}`} />}
      {children}
    </span>
  );
}

export function InfoTile({ icon: Icon, label, tone = "teal", children }) {
  const t = TONES[tone] || TONES.teal;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/90 bg-white/70 p-3.5 shadow-[0_8px_20px_-16px_rgba(16,45,67,.35)] transition hover:bg-white dark:border-white/10 dark:bg-white/5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${t.from}26`, color: t.to }}>
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-400">{label}</p>
        <p className="break-words text-sm font-bold text-[#102D43] dark:text-slate-100">{children}</p>
      </div>
    </div>
  );
}