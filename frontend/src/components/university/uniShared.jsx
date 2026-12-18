import React, { useEffect, useState } from "react";
import { GraduationCap, CalendarClock, Rocket, Target, Layers } from "lucide-react";

/* src/components/university/uniShared.jsx */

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

/* Durée lisible entre deux dates : "3 mois", "12 jours"… */
export const durationText = (s, e) => {
  if (!s || !e) return null;
  const a = new Date(`${String(s).slice(0, 10)}T12:00:00`);
  const b = new Date(`${String(e).slice(0, 10)}T12:00:00`);
  const days = Math.round((b - a) / 86400000) + 1;
  if (!(days > 0)) return null;
  if (days < 45) return `${days} jour${days > 1 ? "s" : ""}`;
  return `${Math.round(days / 30.44)} mois`;
};

export const deadlineText = (dl) =>
  dl === null ? "Pas de limite" : dl < 0 ? `Délai dépassé de ${-dl} j` : dl === 0 ? "Aujourd'hui" : dl === 1 ? "Demain" : `Dans ${dl} j`;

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

export const JAKARTA = "font-['Plus_Jakarta_Sans',sans-serif]";
export const INK = "text-[#0B2235] dark:text-white";
export const SUB = "text-[#0B2235]/60 dark:text-slate-400";
export const MUTED = "text-[#0B2235]/45 dark:text-slate-500";

export const GLASS =
  "bg-white/75 ring-1 ring-white shadow-[0_18px_44px_-30px_rgba(11,52,69,0.35)] backdrop-blur-xl dark:bg-white/[0.06] dark:ring-white/10";
export const INSET = "bg-[#F1F8FC] ring-1 ring-[#DCEAF2] dark:bg-white/[0.05] dark:ring-white/10";
export const PANEL = "bg-white/95 ring-1 ring-white backdrop-blur-2xl dark:bg-[#0B2234]/95 dark:ring-white/10";

/* Dégradés du thème (turquoise + marine) */
export const AQUA = "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1]";
export const NAVY = "bg-gradient-to-br from-[#16324F] to-[#0B2235]";

/* Bandeau coloré en haut des cartes, selon le statut */
export const BANNER = {
  pending: "from-amber-200/90 via-amber-100 to-[#EAF5FC] dark:from-amber-400/25 dark:via-amber-400/10 dark:to-transparent",
  active: "from-[#A8EDE8] via-[#CDEBFA] to-[#EAF5FC] dark:from-[#16B8B1]/30 dark:via-[#4678D2]/15 dark:to-transparent",
  declined: "from-rose-200/90 via-rose-100 to-[#EAF5FC] dark:from-rose-400/25 dark:via-rose-400/10 dark:to-transparent",
  ended: "from-slate-200 via-slate-100 to-[#EAF5FC] dark:from-white/15 dark:via-white/5 dark:to-transparent",
};

export const EYEBROW = "text-[12.5px] font-bold text-[#0F9691] dark:text-[#5EE0DA]";

const PILL = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-1.5 text-[12.5px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50";
export const PILL_PRIMARY = `${PILL} bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B2235] hover:brightness-95`;
export const PILL_GHOST = `${PILL} bg-white text-[#0B2235] ring-1 ring-[#DCEAF2] hover:text-[#0F9691] dark:bg-white/10 dark:text-white dark:ring-white/10`;
export const PILL_DANGER = `${PILL} text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10`;

export const FIELD =
  "w-full rounded-xl border-0 bg-[#F1F8FC] px-4 py-2.5 text-sm text-[#0B2235] ring-1 ring-[#DCEAF2] outline-none transition placeholder:text-slate-400 " +
  "focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10";

export const TYPE_LABEL = { stage: "Stage", alternance: "Alternance", premier_emploi: "Premier emploi", mission: "Mission", autre: "Autre" };

/* Nuances du thème uniquement : turquoise et marine */
export const TYPE_STYLE = {
  stage: { icon: GraduationCap, band: "from-[#A8EDE8] to-[#16B8B1]", chip: "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]" },
  alternance: { icon: CalendarClock, band: "from-[#EAF5FC] to-[#5EE0DA]", chip: "bg-[#EAF5FC] text-[#16324F] dark:bg-white/10 dark:text-slate-200" },
  premier_emploi: { icon: Rocket, band: "from-[#16B8B1] to-[#0F9691]", chip: "bg-[#0F9691]/15 text-[#0F9691] dark:text-[#5EE0DA]" },
  mission: { icon: Target, band: "from-[#16324F] to-[#0B2235]", chip: "bg-[#0B2235]/10 text-[#0B2235] dark:bg-white/10 dark:text-white" },
  autre: { icon: Layers, band: "from-[#EAF1F5] to-[#DCEAF2]", chip: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
};

export const REQ_STATUS = {
  pending: ["En attente", "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20"],
  accepted: ["Acceptée", "bg-[#D9F5F3] text-[#0F9691] ring-[#16B8B1]/30 dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA] dark:ring-[#16B8B1]/25"],
  declined: ["Refusée", "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"],
  withdrawn: ["Retirée", "bg-slate-100 text-slate-500 ring-slate-200 dark:bg-white/10 dark:text-slate-400 dark:ring-white/10"],
};

export const CONV_STATUS = {
  draft: ["Brouillon", "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"],
  to_sign: ["À signer", "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"],
  signed: ["Signée", "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]"],
  archived: ["Archivée", "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"],
};

export function Photo({ src, name = "", size = 40, round = "rounded-2xl", className = "" }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  const box = { width: size, height: size, minWidth: size };
  return src && !bad ? (
    <img src={src} alt={name} style={box} onError={() => setBad(true)} className={cx("shrink-0 bg-white object-cover", round, className)} />
  ) : (
    <span style={{ ...box, fontSize: Math.max(10, size * 0.34) }}
      className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#D9F5F3] to-[#A8EDE8] font-bold text-[#0B2235]", round, className)}>
      {initials}
    </span>
  );
}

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
        <span style={{ height: size, minWidth: size }} className="-ml-2.5 flex items-center justify-center rounded-full bg-[#0B2235] px-1.5 text-[11.5px] font-bold text-white ring-2 ring-white dark:ring-[#0E2A3D]">
          +{n - max}
        </span>
      )}
    </div>
  );
}