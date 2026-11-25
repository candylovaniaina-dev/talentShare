import React, { useEffect, useMemo, useRef, useState } from "react";

/* -------------------------------------------------------------------------- */
/*  Palette TalentShare : turquoise #16B8B1 · marine #0B1F33                  */
/* -------------------------------------------------------------------------- */

const TIERS = {
  excellent: {
    label: "Excellent match",
    main: "#10B981",
    deep: "#059669",
    text: "#047857",
    soft: "#ECFDF5",
    border: "#A7F3D0",
  },
  good: {
    label: "Bon match",
    main: "#16B8B1",
    deep: "#0F9691",
    text: "#087F70",
    soft: "#E8FBF5",
    border: "#B5EFE6",
  },
  medium: {
    label: "Match moyen",
    main: "#F59E0B",
    deep: "#D97706",
    text: "#B45309",
    soft: "#FFFBEB",
    border: "#FDE68A",
  },
  low: {
    label: "Match faible",
    main: "#94A3B8",
    deep: "#64748B",
    text: "#475569",
    soft: "#F1F5F9",
    border: "#E2E8F0",
  },
};

const getTierKey = (score) => {
  if (score >= 80) return "excellent";
  if (score >= 60) return "good";
  if (score >= 40) return "medium";
  return "low";
};

/* -------------------------------------------------------------------------- */
/*  Helpers exportés (compatibilité avec l'existant)                          */
/* -------------------------------------------------------------------------- */

export const scoreColor = (score) => {
  if (score === null || score === undefined) {
    return "border-slate-200 bg-slate-100 text-slate-600";
  }
  if (score >= 80) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (score >= 60) return "border-teal-200 bg-[#E8FBF5] text-[#087F70]";
  if (score >= 40) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-100 text-slate-600";
};

export const scoreLabel = (score) => {
  if (score === null || score === undefined) return "";
  return TIERS[getTierKey(score)].label;
};

/* -------------------------------------------------------------------------- */
/*  Normalisation automatique du score                                        */
/*  Accepte 87, "87", "87%", 87.4, ou un ratio 0.87                           */
/* -------------------------------------------------------------------------- */

const normalizeScore = (raw) => {
  if (raw === null || raw === undefined || raw === "") return null;

  const parsed =
    typeof raw === "string" ? parseFloat(raw.replace("%", "").replace(",", ".")) : Number(raw);

  if (!Number.isFinite(parsed)) return null;

  // Ratio 0 < x < 1 (ex. 0.87) -> pourcentage
  const asPercent = parsed > 0 && parsed < 1 ? parsed * 100 : parsed;

  return Math.round(Math.max(0, Math.min(100, asPercent)));
};

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                     */
/* -------------------------------------------------------------------------- */

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Compteur animé de 0 -> target (désactivé si l'utilisateur réduit les animations) */
function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  const previous = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      previous.current = target;
      return undefined;
    }

    const from = previous.current;
    const start = performance.now();
    let frame;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(Math.round(from + (target - from) * eased));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        previous.current = target;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/** Passe à true au prochain frame : déclenche les transitions CSS d'entrée */
function useMounted() {
  const [mounted, setMounted] = useState(prefersReducedMotion());

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return mounted;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1 : PILL (compacte, pour listes et cartes)                       */
/* -------------------------------------------------------------------------- */

const PILL_SIZES = {
  sm: "gap-1.5 py-1 pl-2 pr-2.5 text-[11px]",
  md: "gap-2 py-1.5 pl-2.5 pr-3 text-xs",
  lg: "gap-2.5 py-2 pl-3 pr-4 text-sm",
};

const DOT_SIZES = { sm: "h-1.5 w-1.5", md: "h-2 w-2", lg: "h-2.5 w-2.5" };

function PillBadge({ score, tier, size, showLabel }) {
  const shown = useCountUp(score);

  return (
    <div className="inline-flex flex-col items-end gap-1.5">
      <span
        role="img"
        aria-label={`Score de correspondance : ${score}%`}
        title={tier.label}
        style={{
          "--main": tier.main,
          "--text": tier.text,
          "--soft": tier.soft,
          "--border": tier.border,
        }}
        className={`inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--soft)] font-bold tabular-nums leading-none text-[var(--text)] transition-colors dark:border-[var(--main)]/25 dark:bg-[var(--main)]/10 dark:text-[var(--main)] ${PILL_SIZES[size]}`}
      >
        <span className={`relative flex shrink-0 ${DOT_SIZES[size]}`}>
          {score >= 80 && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--main)] opacity-40 motion-reduce:hidden" />
          )}
          <span className="relative inline-flex h-full w-full rounded-full bg-[var(--main)]" />
        </span>
        <span>
          {shown}%
          <span className="ml-1 font-semibold opacity-70">match</span>
        </span>
      </span>

      {showLabel && (
        <span className="font-['Plus_Jakarta_Sans',sans-serif] text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {tier.label}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 2 : RING (anneau de progression, pour profils et en-têtes)       */
/* -------------------------------------------------------------------------- */

const RING_SIZES = {
  sm: { box: 48, stroke: 5, number: "text-[13px]", unit: "text-[8px]" },
  md: { box: 68, stroke: 6, number: "text-lg", unit: "text-[9px]" },
  lg: { box: 96, stroke: 8, number: "text-2xl", unit: "text-[11px]" },
};

function RingBadge({ score, tier, size, showLabel }) {
  const { box, stroke, number, unit } = RING_SIZES[size];
  const mounted = useMounted();
  const shown = useCountUp(score, 1100);

  const radius = (box - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (mounted ? score : 0) / 100);
  const gradientId = useMemo(() => `ring-${Math.random().toString(36).slice(2, 9)}`, []);

  return (
    <div
      role="img"
      aria-label={`Score de correspondance : ${score}%`}
      className="inline-flex flex-col items-center gap-2"
    >
      <div className="relative" style={{ width: box, height: box }}>
        <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="-rotate-90">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={tier.main} />
              <stop offset="100%" stopColor={tier.deep} />
            </linearGradient>
          </defs>

          <circle
            cx={box / 2}
            cy={box / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            className="stroke-slate-200 dark:stroke-white/10"
          />
          <circle
            cx={box / 2}
            cy={box / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center font-['Plus_Jakarta_Sans',sans-serif]">
          <span
            className={`font-extrabold tabular-nums leading-none tracking-tight text-[#0B1F33] dark:text-white ${number}`}
          >
            {shown}
            <span className={`ml-px font-bold text-slate-400 ${unit}`}>%</span>
          </span>
        </div>
      </div>

      {showLabel && (
        <span
          style={{ color: tier.text }}
          className="font-['Plus_Jakarta_Sans',sans-serif] text-[11px] font-bold dark:!text-[var(--tier)]"
        >
          {tier.label}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 3 : BAR (barre détaillée, pour pages de détail)                  */
/* -------------------------------------------------------------------------- */

const BAR_SIZES = {
  sm: { track: "h-1.5", label: "text-[11px]", value: "text-xs" },
  md: { track: "h-2", label: "text-xs", value: "text-sm" },
  lg: { track: "h-2.5", label: "text-sm", value: "text-base" },
};

function BarBadge({ score, tier, size, showLabel }) {
  const s = BAR_SIZES[size];
  const mounted = useMounted();
  const shown = useCountUp(score, 1000);

  return (
    <div
      role="img"
      aria-label={`Score de correspondance : ${score}%`}
      style={{ "--main": tier.main, "--text": tier.text }}
      className="w-full min-w-[140px] max-w-xs"
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span
          className={`font-semibold text-slate-600 dark:text-slate-300 ${s.label}`}
        >
          {showLabel ? tier.label : "Compatibilité"}
        </span>
        <span
          className={`font-extrabold tabular-nums text-[var(--text)] dark:text-[var(--main)] ${s.value}`}
        >
          {shown}%
        </span>
      </div>

      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10 ${s.track}`}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: mounted ? `${score}%` : "0%",
            background: `linear-gradient(90deg, ${tier.main}, ${tier.deep})`,
            transition: "width 1000ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Composant principal                                                       */
/*                                                                            */
/*  Props                                                                     */
/*   - score      : number | string (87, "87%", 0.87)                         */
/*   - variant    : "pill" (défaut) | "ring" | "bar"                          */
/*   - size       : "sm" | "md" (défaut) | "lg"                               */
/*   - showLabel  : affiche le libellé (Excellent match, Bon match…)          */
/* -------------------------------------------------------------------------- */

export default function MatchScoreBadge({
  score,
  variant = "pill",
  size = "md",
  showLabel = false,
}) {
  const safeScore = normalizeScore(score);

  if (safeScore === null) return null;

  const tier = TIERS[getTierKey(safeScore)];
  const safeSize = ["sm", "md", "lg"].includes(size) ? size : "md";

  const props = { score: safeScore, tier, size: safeSize, showLabel };

  return (
    <div className="inline-flex font-['Plus_Jakarta_Sans',sans-serif]">
      {variant === "ring" && <RingBadge {...props} />}
      {variant === "bar" && <BarBadge {...props} />}
      {variant !== "ring" && variant !== "bar" && <PillBadge {...props} />}
    </div>
  );
}