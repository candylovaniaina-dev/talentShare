/* Emplacement : src/components/collab/ui.jsx (remplace l'ancien fichier)
 * Kit partagé : URL de fichiers, statuts, accents par type de contenu,
 * indicateur d'étapes (Stepper), avatar, formats de dates et classes communes.
 * Tous les anciens exports sont conservés (autres pages compatibles). */

import React, { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import api from "../../services/api";

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

export const fileUrl = (p) => {
  if (!p) return null;
  if (/^https?:/.test(p)) return p;
  const cleanPath = p.startsWith("/") ? p.slice(1) : p;
  if (cleanPath.startsWith("storage/")) return `${BASE_URL}/${cleanPath}`;
  return `${BASE_URL}/storage/${cleanPath}`;
};

/* =====================================================
   TONES / STATUTS (inchangés côté logique)
===================================================== */
export const TONES = {
  amber: { pill: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25", dot: "bg-amber-500" },
  blue: { pill: "bg-[#0B3445]/8 text-[#0B3445] ring-[#0B3445]/20 dark:bg-white/10 dark:text-slate-200 dark:ring-white/20", dot: "bg-[#0B3445] dark:bg-slate-300" },
  violet: { pill: "bg-[#C9F3F5]/70 text-[#0B5F66] ring-[#A8EDE8] dark:bg-[#16B8B1]/10 dark:text-[#5EE0DA] dark:ring-[#16B8B1]/25", dot: "bg-[#5EE0DA]" },
  teal: { pill: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/25", dot: "bg-[#16B8B1]" },
  emerald: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25", dot: "bg-emerald-500" },
  slate: { pill: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-500/25", dot: "bg-slate-400" },
  rose: { pill: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25", dot: "bg-rose-500" },
  navy: { pill: "bg-[#16B8B1] text-[#0B1F33] ring-[#16B8B1] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:ring-white/20", dot: "bg-[#0B1F33]" },
};

export const MISSION_STATUS = {
  pending_employee: { label: "En attente", tone: "amber", description: "En attente de la réponse du talent" },
  planned: { label: "Acceptée", tone: "navy", description: "La mission est prête à démarrer" },
  trial: { label: "Période d'essai", tone: "violet", description: "Période d'essai en cours avant confirmation en CDI" },
  active: { label: "En cours", tone: "teal", description: "La mission est actuellement en cours" },
  completed: { label: "Terminée", tone: "slate", description: "Cette mission est terminée" },
  cancelled: { label: "Annulée", tone: "rose", description: "Cette mission a été annulée" },
};

export const PROPOSAL_STATUS = {
  draft: { label: "Brouillon", tone: "slate" },
  sent: { label: "Envoyée", tone: "blue" },
  viewed: { label: "Consultée", tone: "violet" },
  accepted: { label: "Acceptée", tone: "emerald" },
  declined: { label: "Refusée", tone: "rose" },
  expired: { label: "Expirée", tone: "amber" },
  cancelled: { label: "Annulée", tone: "slate" },
};

/* =====================================================
   ACCENTS PAR TYPE DE CONTENU
   mission = turquoise · proposition = bleu · université = lavande · convention = pétrole
===================================================== */
export const ACCENTS = {
  /* turquoise : missions, universités */
  teal: {
    fill: "bg-[#16B8B1]", grad: "from-[#35E0D6] to-[#16B8B1]",
    soft: "bg-[#16B8B1]/12 text-[#0B7F7A] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]",
    text: "text-[#0F9691] dark:text-[#5EE0DA]", ring: "ring-[#16B8B1]/35", line: "bg-[#16B8B1]",
  },
  /* bleu pétrole : propositions, conventions */
   /* bleu pétrole : propositions, conventions */
  petrol: {
    fill: "bg-[#16B8B1]", // Vert Aqua
    grad: "from-[#35E0D6] to-[#16B8B1]", // Dégradé Vert Aqua
    soft: "bg-[#16B8B1]/12 text-[#0B7F7A] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]",
    text: "text-[#0F9691] dark:text-[#5EE0DA]", 
    ring: "ring-[#16B8B1]/35", 
    line: "bg-[#16B8B1]",
  },
};

export const KIND_ACCENT = { mission: "teal", received: "petrol", sent: "petrol", university: "teal", convention: "petrol" };

/* =====================================================
   STEPPER : "dots" (missions, conventions, universités) · "segments" (propositions)
===================================================== */
export function Stepper({ steps, index, failed = false, accent = "teal", variant = "dots" }) {
  const A = ACCENTS[accent] || ACCENTS.teal;
  const label = index >= 0 ? steps[Math.min(index, steps.length - 1)] : "Brouillon";

  if (variant === "segments") {
    return (
      <ol className="flex gap-1" aria-label={`Étape : ${label}`}>
        {steps.map((s, i) => {
          const done = i < index;
          const current = i === index;
                  let cls = "bg-white/60 text-slate-400 ring-1 ring-inset ring-slate-200/80 dark:bg-white/5 dark:text-slate-500 dark:ring-white/10";
          if (current) {
            cls = failed 
              ? "bg-rose-500 text-white" 
              : `bg-gradient-to-r ${A.grad} text-[#0B1F33] shadow-sm`; // On force le texte en bleu foncé (au lieu de blanc)
          } else if (done) {
            cls = A.soft;
          }
          return (
            <li key={s} className={`flex h-7 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1.5 text-[10.5px] font-bold transition-all duration-500 ${cls}`}>
              {done && <Check size={11} strokeWidth={3} className="shrink-0" />}
              {current && failed && <X size={11} strokeWidth={3} className="shrink-0" />}
              <span className="truncate">{s}</span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className="flex items-start" aria-label={`Étape : ${label}`}>
      {steps.map((s, i) => {
        const done = i < index;
        const current = i === index;
        const circle = current
          ? failed ? "bg-rose-500 text-white ring-4 ring-rose-200/70 dark:ring-rose-400/20" : `${A.fill} text-white ring-4 ${A.ring}`
          : done ? `${A.fill} text-white`
          : "bg-white text-slate-400 ring-1 ring-slate-200 dark:bg-[#0A1230] dark:ring-white/15";
        const link = i <= index ? (failed && current ? "bg-rose-300" : A.line) : "bg-slate-200/80 dark:bg-white/10";
        return (
          <li key={s} className="relative flex min-w-0 flex-1 flex-col items-center">
            {i > 0 && <span className={`absolute right-1/2 top-[10px] h-0.5 w-full -translate-y-1/2 rounded-full transition-colors duration-500 ${link}`} />}
            <span className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-extrabold transition-all duration-500 ${circle}`}>
              {done ? <Check size={11} strokeWidth={3.2} /> : current && failed ? <X size={11} strokeWidth={3.2} /> : i + 1}
            </span>
            <span className={`mt-1.5 max-w-full truncate px-0.5 text-[10px] font-semibold ${current ? "text-[#0B3445] dark:text-white" : "text-slate-400 dark:text-slate-500"}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* =====================================================
   PASTILLE DE STATUT
===================================================== */
export function StatusPill({ tone = "slate", children, className = "" }) {
  const t = TONES[tone] || TONES.slate;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${t.pill} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
      {children}
    </span>
  );
}

export function Avatar({ name, path, size = 40, className = "" }) {
  const [err, setErr] = useState(false);

  // 1. On ne génère l'URL que si le chemin existe réellement.
  //    On retire l'appel à ui-avatars.com pour laisser le CSS prendre le relais.
  const src = path ? fileUrl(path) : null;

  useEffect(() => setErr(false), [src]);

  const box = { width: size, height: size };

  // 2. Si pas d'image OU si l'image a échoué au chargement
  if (!src || err) {
    const initials = (name || "?").split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
    return (
      <span 
        style={box} 
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] font-extrabold ring-2 ring-white/80 dark:from-[#16B8B1]/40 dark:to-[#4678D2]/40 dark:text-white ${className}`}
      >
        <span style={{ fontSize: size * 0.4 }}>{initials}</span>
      </span>
    );
  }

  // 3. Affichage normal si l'image existe
  return (
    <span style={box} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 ring-2 ring-white/80 dark:ring-white/10 ${className}`}>
      <img src={src} alt={name || "Avatar"} onError={() => setErr(true)} className="h-full w-full object-cover" />
    </span>
  );
}

/* =====================================================
   FORMATS
===================================================== */
export function fmt(value, options = { day: "2-digit", month: "short", year: "numeric" }) {
  if (!value) return "À définir";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "À définir" : d.toLocaleDateString("fr-FR", options);
}

export function durationText(start, end) {
  if (!start || !end) return "";
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return "";
  const days = Math.round((e - s) / 86400000) + 1;
  if (days < 31) return `${days} jour${days > 1 ? "s" : ""}`;
  return `${Math.round(days / 30.44)} mois`;
}

/* =====================================================
   CLASSES PARTAGÉES (verre Aqua)
===================================================== */
export const card = "rounded-2xl bg-white/75 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_18px_40px_-28px_rgba(11,52,69,.35)] backdrop-blur-xl dark:bg-[#131E47]/70 dark:ring-white/10";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-4 py-2.5 text-xs font-bold text-[#0B1F33] transition hover:brightness-95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60";
export const btnNavy =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B3445] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#16506A] active:scale-95 disabled:opacity-60 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/90 bg-white/70 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0B3445] active:scale-95 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-[#16B8B1]/50";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white/70 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 active:scale-95 disabled:opacity-60 dark:border-rose-500/30 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10";

/* Boutons pour fonds sombres (conservés pour compatibilité) */
export const heroPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-2.5 text-xs font-bold text-[#0B1F33] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60";
export const heroGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 disabled:opacity-60";