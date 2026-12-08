import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import api from "../../services/api";

/* Emplacement : src/components/requests/RequestKit.jsx
 * Kit partagé des modales « demandes de ressources » (détail, candidature, candidats, propositions).
 * Aucune dépendance à CardKit : tout ce qu'il faut (animations, pastilles, focus clavier) est ici. */

export const cx = (...a) => a.filter(Boolean).join(" ");
export const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
export const fileUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`);

/* ---------- Tokens Floating Glass ---------- */
export const INK = "text-[#0B3445] dark:text-white";
export const SUB = "text-[#0B3445]/65 dark:text-slate-300";
export const MUTED = "text-[#0B3445]/45 dark:text-slate-500";
export const EYEBROW = "text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0F9691] dark:text-[#5EE0DA]";

/* Panneau flottant (assez opaque pour rester lisible) */
export const PANEL =
  "bg-white/90 ring-1 ring-white shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] backdrop-blur-2xl dark:bg-[#0B2234]/95 dark:ring-white/10";
export const BACKDROP = "bg-[#0B3445]/35 backdrop-blur-md";
/* Carte intérieure */
export const CARD =
  "rounded-[22px] bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_18px_40px_-28px_rgba(11,52,69,0.3)] dark:bg-white/[0.05] dark:ring-white/10";
export const INSET = "rounded-2xl bg-[#F2F7FA]/80 ring-1 ring-white/90 dark:bg-white/[0.04] dark:ring-white/10";

export const FIELD =
  "w-full rounded-2xl border-0 bg-white/80 px-4 py-3 text-sm font-medium text-[#0B3445] ring-1 ring-[#0B3445]/10 outline-none transition placeholder:text-slate-400 " +
  "hover:ring-[#0B3445]/20 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10 dark:hover:ring-white/20 dark:focus:bg-white/10";
export const LABEL = "mb-1.5 flex items-center justify-between text-xs font-bold text-[#0B3445]/80 dark:text-slate-200";

export const BTN_PRIMARY =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-5 py-2 text-[13px] font-extrabold text-[#0B1F33] " +
  "shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:-translate-y-0.5 hover:brightness-95 active:translate-y-0 active:scale-[.98] " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
export const BTN_SECONDARY =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-[13px] font-bold text-[#0B3445] ring-1 ring-white/90 shadow-sm transition " +
  "hover:bg-white hover:text-[#0F9691] active:scale-[.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 disabled:cursor-not-allowed disabled:opacity-50 " +
  "dark:bg-white/10 dark:text-white dark:ring-white/10 dark:hover:bg-white/20";
export const BTN_QUIET =
  "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#0B3445]/60 transition hover:bg-white/70 hover:text-[#0F9691] " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10";
export const CHIP =
  "rounded-full bg-white/80 px-3 py-1.5 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-white/90 transition hover:bg-white hover:text-[#0F9691] " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";

/* ---------- Animations (respectent prefers-reduced-motion) ---------- */
export function RequestStyle() {
  return (
    <style>{`
      @keyframes rq-fade { from { opacity: 0 } to { opacity: 1 } }
      @keyframes rq-pop { from { opacity: 0; transform: translateY(14px) scale(.975) } to { opacity: 1; transform: none } }
      @keyframes rq-rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
      @keyframes rq-grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }
      .rq-fade { animation: rq-fade .2s ease-out both }
      .rq-pop { animation: rq-pop .28s cubic-bezier(.2,.8,.2,1) both }
      .rq-rise { animation: rq-rise .38s cubic-bezier(.2,.8,.2,1) both }
      .rq-grow { transform-origin: left; animation: rq-grow .7s cubic-bezier(.2,.8,.2,1) both }
      @media (prefers-reduced-motion: reduce) { .rq-fade, .rq-pop, .rq-rise, .rq-grow { animation: none !important } }
    `}</style>
  );
}

/* ---------- Focus clavier, scroll et Échap ----------
 * - le dernier dialogue ouvert est « au sommet » : lui seul gère Tab et Échap
 * - le focus initial va sur [data-autofocus] ou le premier élément focalisable
 * - le focus revient à l'élément déclencheur à la fermeture */
const dialogStack = [];
const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useDialog({ onClose, busy = false, escape = true, active = true, lockScroll = true } = {}) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    if (!active) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = "hidden";
    dialogStack.push(ref);

    const items = () => {
      const node = ref.current;
      return node ? [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null) : [];
    };

    const timer = setTimeout(() => {
      const node = ref.current;
      if (!node || node.contains(document.activeElement)) return;
      (node.querySelector("[data-autofocus]") || items()[0] || node).focus?.({ preventScroll: true });
    }, 40);

    const onKey = (e) => {
      if (dialogStack[dialogStack.length - 1] !== ref) return;
      if (e.key === "Escape" && escape) {
        e.stopPropagation();
        if (!busyRef.current) closeRef.current?.();
        return;
      }
      const node = ref.current;
      if (e.key !== "Tab" || !node || !node.contains(document.activeElement)) return;
      const list = items();
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey, true);
      const i = dialogStack.lastIndexOf(ref);
      if (i >= 0) dialogStack.splice(i, 1);
      if (lockScroll) document.body.style.overflow = previousOverflow;
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus?.({ preventScroll: true });
    };
  }, [active, escape, lockScroll]);

  return ref;
}

/* ---------- Briques ---------- */
export function CloseButton({ onClick, disabled, label = "Fermer", className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cx(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3445]/5 text-[#0B3445] transition hover:bg-[#0B3445]/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:opacity-40 dark:bg-white/10 dark:text-white",
        className
      )}
    >
      <X size={17} />
    </button>
  );
}

/* En-tête de modale : halo Aqua, titre, description, fermeture */
export function ModalHeader({ eyebrow, title, titleId, subtitle, lead, onClose, closeDisabled, children, className = "" }) {
  return (
    <header className={cx("relative shrink-0 overflow-hidden border-b border-[#0B3445]/[0.07] px-5 py-4 sm:px-7 dark:border-white/10", className)}>
      <span aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-40 w-80 rounded-full bg-gradient-to-r from-[#A8EDE8]/70 to-[#BBDFFF]/50 blur-3xl dark:from-[#16B8B1]/20 dark:to-[#4678D2]/15" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-40 w-56 rounded-full bg-[#E4DCFF]/60 blur-3xl dark:bg-[#7860D2]/10" />
      <div className="relative flex items-start gap-4">
        {lead}
        <div className="min-w-0 flex-1">
          {eyebrow && <p className={EYEBROW}>{eyebrow}</p>}
          <h2 id={titleId} className={cx("mt-1 break-words text-[19px] font-extrabold leading-snug tracking-tight sm:text-[22px]", INK)}>{title}</h2>
          {subtitle && <p className={cx("mt-1 text-[12.5px] font-medium", SUB)}>{subtitle}</p>}
        </div>
        {onClose && <CloseButton onClick={onClose} disabled={closeDisabled} />}
      </div>
      {children && <div className="relative mt-3.5">{children}</div>}
    </header>
  );
}

export function Section({ icon: Icon, title, aside, children, className = "" }) {
  return (
    <section className={cx(CARD, "p-5", className)}>
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
              <Icon size={15} strokeWidth={2.1} />
            </span>
          )}
          <h3 className={cx("truncate text-[14px] font-extrabold tracking-tight", INK)}>{title}</h3>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Fact({ icon: Icon, label, value, highlight = false }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-4 py-3.5">
      <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
        highlight ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33]" : "bg-gradient-to-br from-[#A8EDE8]/70 to-[#BBDFFF]/70 text-[#0B3445]")}>
        <Icon size={16} strokeWidth={2.1} />
      </span>
      <div className="min-w-0">
        <p className={cx("text-[11px] font-semibold", MUTED)}>{label}</p>
        <p className={cx("break-words text-[13px] font-extrabold leading-snug", INK)}>{value ?? "Non précisé"}</p>
      </div>
    </div>
  );
}

const TONES = {
  teal: "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/25 dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]",
  amber: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
  rose: "bg-rose-50 text-rose-600 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
  sky: "bg-[#BBDFFF]/45 text-[#2457B5] ring-[#BBDFFF] dark:bg-[#4678D2]/20 dark:text-[#9CC0FF] dark:ring-[#4678D2]/30",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  violet: "bg-[#E4DCFF]/70 text-[#5B43C4] ring-[#E4DCFF] dark:bg-[#7860D2]/20 dark:text-[#C9BBFF] dark:ring-[#7860D2]/30",
  slate: "bg-white/75 text-[#0B3445]/70 ring-white/90 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
};
const DOTS = { teal: "bg-[#16B8B1]", amber: "bg-amber-400", rose: "bg-rose-400", sky: "bg-sky-400", emerald: "bg-emerald-400", violet: "bg-violet-400", slate: "bg-slate-400" };

export function Pill({ tone = "slate", dot = false, children, className = "" }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ring-inset", TONES[tone] || TONES.slate, className)}>
      {dot && <span className={cx("h-1.5 w-1.5 rounded-full", DOTS[tone] || DOTS.slate)} />}
      {children}
    </span>
  );
}

/* Équivalents locaux de GlassBadge / MetaPill / ProgressBlock */
export function GlassBadge({ label, tone = "live" }) {
  return <Pill tone={tone === "rose" ? "rose" : "teal"} dot>{label}</Pill>;
}

export function MetaPill({ icon: Icon, tone = "slate", children }) {
  return (
    <Pill tone={tone === "amber" ? "amber" : "slate"} className="px-3 py-1.5 text-xs">
      {Icon && <Icon size={13} />}
      {children}
    </Pill>
  );
}

export function ProgressBlock({ label, hint, value = 0, tone = "teal" }) {
  const bar = { rose: "from-rose-300 to-rose-500", amber: "from-amber-300 to-amber-500", teal: "from-[#35E0D6] to-[#16B8B1]" }[tone] || "from-[#35E0D6] to-[#16B8B1]";
  const txt = { rose: "text-rose-500", amber: "text-amber-600", teal: "text-[#0F9691] dark:text-[#5EE0DA]" }[tone] || "text-[#0F9691]";
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span className={MUTED}>{label}</span>
        {hint && <span className={cx("font-extrabold", txt)}>{hint}</span>}
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
        <div className={cx("h-full rounded-full bg-gradient-to-r transition-all duration-500", bar)} style={{ width: `${Math.max(3, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function LevelBars({ steps = 2 }) {
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={cx("h-1.5 w-4 rounded-full", i <= steps ? "bg-[#16B8B1]" : "bg-[#0B3445]/10 dark:bg-white/10")} />
      ))}
    </span>
  );
}

/* Avatar / logo avec repli sur les initiales ou une icône */
export function Avatar({ src, name = "", size = 48, round = "rounded-2xl", fit = "cover", icon: Icon, className = "" }) {
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => setBad(false), [src]);
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const box = { width: size, height: size };
  if (src && !bad) {
    return <img src={src} alt={name} style={box} onError={() => setBad(true)} className={cx("shrink-0 bg-white", fit === "contain" ? "object-contain p-1" : "object-cover", round, className)} />;
  }
  return (
    <span style={{ ...box, fontSize: Math.max(11, size * 0.34) }}
      className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] font-extrabold text-[#0B1F33]", round, className)}>
      {initials || (Icon ? <Icon size={size * 0.42} /> : "?")}
    </span>
  );
}
