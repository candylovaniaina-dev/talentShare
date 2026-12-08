import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

/* Emplacement : src/components/resource-sharing/kit.jsx
 * Design system Aqua « Floating Glass » du module Partage de ressources (mêmes exports qu'avant). */

/* ───────────────────────── Police + animations ───────────────────────── */
export const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.ts-rise{animation:ts-rise .38s cubic-bezier(.2,.8,.2,1) both}
@keyframes ts-grow{from{width:0}}
.ts-grow{animation:ts-grow .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes tsPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
@keyframes tsUp{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion: reduce){.ts-rise,.ts-grow{animation:none!important}}
`;
export const Style = () => <style>{FONT_CSS}</style>;

/* ───────────────────────── Jetons de style ───────────────────────── */
export const T = {
  card:
    "rounded-[22px] bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_18px_40px_-28px_rgba(11,52,69,0.3)] backdrop-blur-xl " +
    "dark:bg-white/[0.05] dark:ring-white/10 dark:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.6)]",
  well: "rounded-2xl bg-[#F2F7FA]/80 ring-1 ring-white/90 dark:bg-white/[0.04] dark:ring-white/10",
  input:
    "w-full rounded-xl border-0 bg-white/80 px-3.5 py-2.5 text-[13px] font-medium text-[#0B3445] ring-1 ring-[#0B3445]/10 outline-none transition placeholder:font-normal placeholder:text-slate-400 " +
    "hover:ring-[#0B3445]/20 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10 dark:focus:bg-white/10",
  inputSm:
    "h-8 w-full rounded-xl border-0 bg-white/80 px-3 text-xs font-medium text-[#0B3445] ring-1 ring-[#0B3445]/10 outline-none transition placeholder:text-slate-400 " +
    "hover:ring-[#0B3445]/20 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10",
  title: "text-[#0B3445] dark:text-white",
  teal: "text-[#0F9691] dark:text-[#5EE0DA]",
  divide: "divide-y divide-[#0B3445]/[0.07] dark:divide-white/10",
};

export const fmtD = (d) => {
  if (!d) return "—";
  const x = new Date(d);
  return isNaN(x) ? "—" : x.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
};

/* ───────────────────────── Boutons ───────────────────────── */
const BTN = {
  primary: "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)] hover:brightness-95 active:scale-[.98]",
  dark: "bg-[#0B3445] text-white hover:bg-[#0B1F33] active:scale-[.98] dark:bg-[#16B8B1] dark:text-[#0B1F33]",
  soft: "bg-[#16B8B1]/10 text-[#0F9691] hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  ghost: "bg-white/80 text-[#0B3445] ring-1 ring-white/90 shadow-sm hover:bg-white hover:text-[#0F9691] active:scale-[.98] dark:bg-white/10 dark:text-white dark:ring-white/10 dark:hover:bg-white/20",
  plain: "text-[#0B3445]/60 hover:bg-white/70 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white",
  danger: "bg-rose-50 text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
  dangerPlain: "text-[#0B3445]/40 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10",
};

export function Btn({ to, href, variant = "ghost", size = "sm", icon: Icon, iconOnly, loading, className = "", children, ...rest }) {
  const sz = iconOnly ? "h-8 w-8" : size === "xs" ? "h-7 px-2.5 text-[11px]" : "h-9 px-3.5 text-xs";
  const cls = `inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:cursor-not-allowed disabled:opacity-50 ${sz} ${BTN[variant]} ${className}`;
  const I = loading ? Loader2 : Icon;
  const content = (<>{I && <I size={13} className={loading ? "animate-spin" : ""} />}{children}</>);
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{content}</a>;
  return <button type="button" className={cls} {...rest}>{content}</button>;
}

/* ───────────────────────── Pastilles ───────────────────────── */
export const TONES = {
  teal: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  blue: "bg-[#BBDFFF]/50 text-[#2457B5] dark:bg-[#4678D2]/25 dark:text-[#9CC0FF]",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  violet: "bg-[#E4DCFF]/80 text-[#5B43C4] dark:bg-[#7860D2]/25 dark:text-[#C9BBFF]",
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  slate: "bg-white/75 text-[#0B3445]/70 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
};
const DOTS = { teal: "bg-[#16B8B1]", blue: "bg-[#3478E8]", amber: "bg-amber-500", rose: "bg-rose-500", violet: "bg-violet-500", green: "bg-emerald-500", slate: "bg-slate-400" };

export function Chip({ tone = "slate", icon: Icon, dot, className = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${TONES[tone]} ${className}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOTS[tone]}`} />}
      {Icon && <Icon size={11} />}
      {children}
    </span>
  );
}

/* ───────────────────────── Blocs ───────────────────────── */
export function Panel({ title, icon: Icon, right, children, className = "", flush = false }) {
  return (
    <section className={`${T.card} ts-rise ${className}`}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-[#0B3445]/[0.07] px-5 py-3 dark:border-white/10">
          <h2 className="flex items-center gap-2.5 text-[13px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">
            {Icon && (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
                <Icon size={14} />
              </span>
            )}
            {title}
          </h2>
          {right}
        </header>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Prop({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-xs">
      <dt className="flex shrink-0 items-center gap-2 font-medium text-[#0B3445]/45 dark:text-slate-400">{Icon && <Icon size={13} />} {label}</dt>
      <dd className="min-w-0 text-right font-bold text-[#0B3445] dark:text-slate-100">{children || "—"}</dd>
    </div>
  );
}

export function Stat({ icon: Icon, label, value, sub, tone = "teal", pulse, visual, className = "" }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3.5 ${className}`}>
      {visual || (
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>{Icon && <Icon size={17} />}</span>
      )}
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B3445]/45 dark:text-slate-400">
          {label}
          {pulse && (
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
            </span>
          )}
        </p>
        <p className="truncate text-[17px] font-extrabold leading-tight tabular-nums text-[#0B3445] dark:text-white">{value}</p>
        {sub && <p className="truncate text-[11px] font-medium text-[#0B3445]/45 dark:text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

export function Meter({ value, tone = "teal", className = "" }) {
  const bg = tone === "amber" ? "bg-gradient-to-r from-amber-300 to-amber-400" : tone === "blue" ? "bg-gradient-to-r from-[#7FB2F5] to-[#3478E8]" : "bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]";
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10 ${className}`}>
      <div className={`ts-grow h-full rounded-full ${bg}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ pct, size = 40, label }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" className="stroke-[#0B3445]/10 dark:stroke-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" stroke="#16B8B1" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} className="transition-all duration-700" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-[#0B3445] dark:text-white">{label ?? `${Math.round(p)}%`}</span>
    </div>
  );
}

export function CountUp({ value }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    let raf; let t0;
    const step = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / 600);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n}</>;
}

/** Frise de période : progression, marqueur du jour, libération éventuelle */
export function Timeline({ start, end, freeFrom, showDates = true }) {
  const s = new Date(start), e = new Date(end);
  if (isNaN(s) || isNaN(e) || e <= s) return null;
  const now = new Date(), DAY = 864e5;
  const pos = (d) => Math.max(0, Math.min(100, ((d - s) / (e - s)) * 100));
  const today = pos(now);
  const free = freeFrom ? pos(new Date(freeFrom)) : 0;
  const phase = now < s ? "upcoming" : now > e ? "past" : "live";
  const label = phase === "upcoming" ? `Débute dans ${Math.ceil((s - now) / DAY)} j`
    : phase === "live" ? `${Math.max(0, Math.ceil((e - now) / DAY))} j restants` : "Période terminée";
  return (
    <div>
      <div className="relative h-1.5 rounded-full bg-[#0B3445]/10 dark:bg-white/10">
        {free > 0
          ? <div className="ts-grow absolute inset-y-0 left-0 rounded-full bg-amber-300" style={{ width: `${free}%` }} />
          : <div className="ts-grow absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]" style={{ width: `${today}%` }} />}
        {phase === "live" && (
          <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#16B8B1] shadow dark:border-[#0B2234]" style={{ left: `${today}%` }} />
        )}
      </div>
      {showDates && (
        <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-[#0B3445]/45 dark:text-slate-400"><span>{fmtD(start)}</span><span>{fmtD(end)}</span></div>
      )}
      <p className={`mt-1 text-[11px] font-extrabold ${T.teal}`}>{label}</p>
      {free > 0 && (
        <p className="mt-1.5 flex items-center gap-3 text-[10px] font-medium text-[#0B3445]/45 dark:text-slate-400">
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> En mission</span>
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /> Disponible</span>
        </p>
      )}
    </div>
  );
}

/* ───────────────────────── Onglets ───────────────────────── */
export function UTabs({ tabs, value, onChange, className = "" }) {
  return (
    <div className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-white/60 p-1.5 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10 ${className}`} role="tablist">
      {tabs.map((t) => {
        const on = value === t.id;
        const Icon = t.icon;
        return (
          <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(t.id)}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 ${
              on ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)]" : "text-[#0B3445]/60 hover:bg-white/80 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"}`}>
            {Icon && <Icon size={13} />}
            {t.label}
            {t.count != null && (
              <span className={`rounded-md px-1.5 text-[10px] font-extrabold tabular-nums ${on ? "bg-white/40" : "bg-[#0B3445]/5 dark:bg-white/10"}`}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Seg({ options, value, onChange, className = "" }) {
  return (
    <div className={`inline-flex rounded-xl bg-white/60 p-0.5 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10 ${className}`}>
      {options.map((o) => {
        const on = value === o.id;
        const Icon = o.icon;
        return (
          <button key={o.id} type="button" title={o.title || o.label} aria-pressed={on} onClick={() => onChange(o.id)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
              on ? "bg-white text-[#0F9691] shadow-sm dark:bg-white/15 dark:text-white" : "text-[#0B3445]/55 hover:text-[#0F9691] dark:text-slate-400"}`}>
            {Icon && <Icon size={13} />}{o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, required, hint, right, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[12px] font-bold text-[#0B3445]/80 dark:text-slate-300">{label}{required && <span className="text-[#16B8B1]"> *</span>}</span>
        {right}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-[11px] font-medium text-[#0B3445]/45 dark:text-slate-400">{hint}</span>}
    </label>
  );
}
