import React, { useEffect, useState } from "react";
import { GraduationCap, CalendarClock, Rocket, Target, Layers } from "lucide-react";

/* Emplacement : src/components/university/uniShared.jsx */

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

export const TYPE_LABEL = { stage: "Stage", alternance: "Alternance", premier_emploi: "Premier emploi", mission: "Mission", autre: "Autre" };

/* band = dégradé du filet de couleur (fin) · chip = pastille de compétences/type */
export const TYPE_STYLE = {
  stage: { icon: GraduationCap, band: "from-[#16B8B1] via-[#0F9691] to-[#0E6B6B]", chip: "bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5fd6d0]" },
  alternance: { icon: CalendarClock, band: "from-[#3478E8] via-[#2a62c4] to-[#1B2A6B]", chip: "bg-[#3478E8]/10 text-[#3478E8] dark:text-[#7ea6f0]" },
  premier_emploi: { icon: Rocket, band: "from-[#E8913A] via-[#B45F06] to-[#7A3E00]", chip: "bg-amber-400/15 text-amber-600 dark:text-amber-300" },
  mission: { icon: Target, band: "from-[#7C5CFC] via-[#5B34B0] to-[#3B1D6E]", chip: "bg-violet-500/10 text-violet-600 dark:text-violet-300" },
  autre: { icon: Layers, band: "from-slate-400 via-slate-500 to-slate-600", chip: "bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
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
export function Photo({ src, name = "", size = 40, round = "rounded-xl", className = "" }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  const box = { width: size, height: size, minWidth: size };

  return src && !bad ? (
    <img src={src} alt={name} style={box} onError={() => setBad(true)}
      className={cx("shrink-0 bg-white object-cover", round, className)} />
  ) : (
    <span style={{ ...box, fontSize: Math.max(10, size * 0.34) }}
      className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#16B8B1] to-[#0E6B6B] font-semibold tracking-wide text-white", round, className)}>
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
        <span key={p.id ?? i} className={cx("rounded-full ring-2 ring-white dark:ring-[#0F2A40]", i && "-ml-2.5")}>
          <Photo src={p.avatar_url} name={p.name} size={size} round="rounded-full" />
        </span>
      ))}
      {n > max && (
        <span style={{ height: size, minWidth: size }}
          className="-ml-2.5 flex items-center justify-center rounded-full bg-[#163650] px-1.5 text-[10.5px] font-semibold text-white ring-2 ring-white dark:bg-[#16B8B1]/25 dark:text-[#7be9d3] dark:ring-[#0F2A40]">
          +{n - max}
        </span>
      )}
    </div>
  );
}