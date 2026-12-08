import React, { useEffect, useState } from "react";
import { GraduationCap, CalendarClock, Rocket, Target, Layers } from "lucide-react";

/* Emplacement : src/components/university/uniShared.jsx
 * Constantes, helpers et styles Aqua partagés par tout le module université. */

export const cx = (...a) => a.filter(Boolean).join(" ");
export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
export const errText = (e) => e?.response?.data?.message || e?.message || "Une erreur est survenue.";

export const fmt = (d, o = { day: "2-digit", month: "short", year: "numeric" }) => {
  if (!d) return "À définir";
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? "À définir" : x.toLocaleDateString("fr-FR", o);
};

export const daysLeft = (d) => {
  if (!d) return null;
  const t = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  const n = new Date(); n.setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
};

export const deadlineText = (dl) =>
  dl === null ? "Pas de limite" : dl < 0 ? `Délai dépassé de ${-dl} j` : dl === 0 ? "Aujourd'hui" : dl === 1 ? "Demain" : `Dans ${dl} j`;

/* ---------- Police Plus Jakarta Sans (chargée une seule fois) ---------- */
export function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(l);
  }, []);
}

/* ---------- Styles Aqua réutilisables ---------- */
export const JAKARTA = "font-['Plus_Jakarta_Sans',sans-serif]";
export const INK = "text-[#0B3445] dark:text-white";
export const SUB = "text-[#0B3445]/60 dark:text-slate-400";
export const MUTED = "text-[#0B3445]/45 dark:text-slate-500";

/* Carte en verre */
export const GLASS =
  "bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_22px_48px_-28px_rgba(11,52,69,0.34)] backdrop-blur-xl " +
  "dark:bg-white/[0.06] dark:ring-white/10 dark:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.65)]";
/* Bloc intérieur */
export const INSET = "bg-white/60 ring-1 ring-white/90 dark:bg-white/[0.05] dark:ring-white/10";
/* Panneaux flottants (tiroirs, modales) : plus opaques, rendus dans <body> */
export const PANEL = "bg-white/95 ring-1 ring-white backdrop-blur-2xl dark:bg-[#0B2234]/95 dark:ring-white/10";

export const EYEBROW = "text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0F9691] dark:text-[#5EE0DA]";

export const PILL_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-4 py-1.5 text-[12px] font-extrabold text-[#0B1F33] " +
  "shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50";
export const PILL_GHOST =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-[12px] font-bold text-[#0B3445] ring-1 ring-white/90 shadow-sm transition " +
  "hover:bg-white hover:text-[#0F9691] active:scale-[.98] disabled:opacity-50 dark:bg-white/10 dark:text-white dark:ring-white/10 dark:hover:bg-white/20";
export const PILL_DANGER =
  "inline-flex items-center justify-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10";

export const FIELD =
  "w-full rounded-2xl border-0 bg-white/80 px-4 py-3 text-sm font-medium text-[#0B3445] ring-1 ring-[#0B3445]/10 outline-none transition placeholder:text-slate-400 " +
  "hover:ring-[#0B3445]/20 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10 dark:hover:ring-white/20 dark:focus:bg-white/10";

export const TYPE_LABEL = { stage: "Stage", alternance: "Alternance", premier_emploi: "Premier emploi", mission: "Mission", autre: "Autre" };

/* band = filet de couleur · chip = pastille de compétences/type */
export const TYPE_STYLE = {
  stage: { icon: GraduationCap, band: "from-[#A8EDE8] via-[#35E0D6] to-[#16B8B1]", chip: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]" },
  alternance: { icon: CalendarClock, band: "from-[#BBDFFF] via-[#7FB2F5] to-[#3478E8]", chip: "bg-[#BBDFFF]/60 text-[#2457B5] dark:bg-[#4678D2]/25 dark:text-[#9CC0FF]" },
  premier_emploi: { icon: Rocket, band: "from-[#FDE68A] via-[#F5B95C] to-[#E8913A]", chip: "bg-amber-100/80 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300" },
  mission: { icon: Target, band: "from-[#E4DCFF] via-[#B7A6FF] to-[#7C5CFC]", chip: "bg-[#E4DCFF]/80 text-[#5B43C4] dark:bg-[#7860D2]/25 dark:text-[#C9BBFF]" },
  autre: { icon: Layers, band: "from-slate-200 via-slate-300 to-slate-400", chip: "bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
};

/** Statuts d'une demande d'entreprise : [libellé, classes]. */
export const REQ_STATUS = {
  pending: ["En attente", "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20"],
  accepted: ["Acceptée", "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20"],
  declined: ["Refusée", "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"],
  withdrawn: ["Retirée", "bg-slate-100 text-slate-500 ring-slate-200 dark:bg-white/10 dark:text-slate-400 dark:ring-white/10"],
};

/** Statuts d'une convention. */
export const CONV_STATUS = {
  draft: ["Brouillon", "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"],
  to_sign: ["À signer", "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"],
  signed: ["Signée", "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"],
  archived: ["Archivée", "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"],
};

/** Photo ou logo avec repli sur les initiales si l'image manque ou ne charge pas. */
export function Photo({ src, name = "", size = 40, round = "rounded-2xl", className = "" }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  const box = { width: size, height: size, minWidth: size };

  return src && !bad ? (
    <img src={src} alt={name} style={box} onError={() => setBad(true)}
      className={cx("shrink-0 bg-white object-cover", round, className)} />
  ) : (
    <span style={{ ...box, fontSize: Math.max(10, size * 0.34) }}
      className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] font-extrabold tracking-wide text-[#0B1F33]", round, className)}>
      {initials}
    </span>
  );
}

/** Pile de photos qui se chevauchent. */
export function PhotoStack({ people = [], total, size = 34, max = 4 }) {
  const n = total ?? people.length;
  return (
    <div className="flex items-center">
      {people.slice(0, max).map((p, i) => (
        <span key={p.id ?? i} className={cx("rounded-full ring-2 ring-white dark:ring-[#0E2A3D]", i && "-ml-2.5")}>
          <Photo src={p.avatar_url} name={p.name} size={size} round="rounded-full" />
        </span>
      ))}
      {n > max && (
        <span style={{ height: size, minWidth: size }}
          className="-ml-2.5 flex items-center justify-center rounded-full bg-[#0B3445] px-1.5 text-[10.5px] font-extrabold text-white ring-2 ring-white dark:bg-[#16B8B1]/30 dark:text-[#5EE0DA] dark:ring-[#0E2A3D]">
          +{n - max}
        </span>
      )}
    </div>
  );
}
