/* Emplacement : src/pages/Collaborations.jsx (remplace l'ancien fichier)
 * Ajout : onglets « Universités » (partenariats) et « Conventions » côté entreprise,
 * synchronisés avec l'espace université (rafraîchissement automatique toutes les 30 s).
 * Police : Plus Jakarta Sans · Palette : #0B2235 / #163650 / #16B8B1 / #3478E8 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDot,
  Clock3,
  FileSearch,
  Flag,
  Inbox,
  LayoutGrid,
  List,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Zap,
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

import { CONTRACTS, getContractType, activeLabel } from "../utils/contracts";

import {
  Avatar,
  StatusPill,
  MISSION_STATUS,
  PROPOSAL_STATUS,
  fmt,
  durationText,
} from "../components/collab/ui";

/* =====================================================
   CONFIGURATION
===================================================== */

/* Adresse de la fiche publique d'une université (à adapter si votre route diffère) */
const universityPath = (id) => `/universities/${id}`;

const MISSION_STAGES = [
  { id: "pending_employee", label: "En attente", tone: "amber" },
  { id: "planned", label: "Acceptées", tone: "blue" },
  { id: "trial", label: "Essai", tone: "violet" },
  { id: "active", label: "En cours", tone: "teal" },
  { id: "completed", label: "Terminées", tone: "slate" },
  { id: "cancelled", label: "Annulées", tone: "rose" },
];

const PROPOSAL_STAGES = [
  { id: "draft", label: "Brouillons", tone: "slate" },
  { id: "sent", label: "Envoyées", tone: "blue" },
  { id: "viewed", label: "Consultées", tone: "violet" },
  { id: "accepted", label: "Acceptées", tone: "emerald" },
  { id: "declined", label: "Refusées", tone: "rose" },
  { id: "expired", label: "Expirées", tone: "amber" },
];

/* NOUVEAU : partenariats université */
const UNI_STAGES = [
  { id: "pending", label: "Invitations", tone: "amber" },
  { id: "active", label: "Partenaires", tone: "emerald" },
  { id: "declined", label: "Refusées", tone: "rose" },
  { id: "ended", label: "Terminés", tone: "slate" },
];

/* NOUVEAU : conventions de stage / alternance */
const CONVENTION_STAGES = [
  { id: "draft", label: "En préparation", tone: "slate" },
  { id: "to_sign", label: "À signer", tone: "amber" },
  { id: "signed", label: "Signées", tone: "emerald" },
  { id: "archived", label: "Archivées", tone: "violet" },
];

const UNI_LABEL = { pending: "Invitation", active: "Partenaire", declined: "Refusée", ended: "Terminé" };
const UNI_TONE = { pending: "amber", active: "emerald", declined: "rose", ended: "slate" };
const CONV_LABEL = { draft: "En préparation", to_sign: "À signer", signed: "Signée", archived: "Archivée" };
const CONV_TONE = { draft: "slate", to_sign: "amber", signed: "emerald", archived: "violet" };
const CONVENTION_TYPES = { internship: "Stage", alternance: "Alternance", tripartite: "Tripartite", other: "Autre" };

const CONTRACT_FILTERS = [
  { id: "all", label: "Tous les contrats" },
  { id: "internship", label: "Stage" },
  { id: "apprenticeship", label: "Alternance" },
  { id: "fixed_term", label: "CDD" },
  { id: "permanent", label: "CDI" },
  { id: "sharing", label: "Partage de talent" },
];

const STAGE_COLORS = {
  amber: "bg-amber-400",
  blue: "bg-[#3478E8]",
  violet: "bg-violet-400",
  teal: "bg-[#16B8B1]",
  emerald: "bg-emerald-400",
  slate: "bg-slate-300 dark:bg-slate-500",
  rose: "bg-rose-400",
};

const STAGE_LIGHT = {
  amber: "bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/20",
  blue: "bg-blue-50 text-[#3478E8] border-blue-100 dark:bg-[#3478E8]/10 dark:text-blue-300 dark:border-[#3478E8]/20",
  violet: "bg-violet-50 text-violet-600 border-violet-100 dark:bg-violet-400/10 dark:text-violet-300 dark:border-violet-400/20",
  teal: "bg-teal-50 text-teal-700 border-teal-100 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1] dark:border-[#16B8B1]/20",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/20",
  slate: "bg-slate-50 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10",
  rose: "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/20",
};

/* Parcours visuel (stepper) */
const MISSION_FLOW = ["Attente", "Acceptée", "En cours", "Terminée"];
const MISSION_INDEX = {
  pending_employee: 0,
  planned: 1,
  trial: 2,
  active: 2,
  completed: 3,
  cancelled: 0,
};

const PROPOSAL_FLOW = ["Envoyée", "Consultée", "Acceptée"];
const PROPOSAL_INDEX = {
  draft: -1,
  sent: 0,
  viewed: 1,
  accepted: 2,
  declined: 1,
  expired: 0,
  cancelled: 0,
};

const UNI_FLOW = ["Invitation", "Partenaire", "Terminé"];
const UNI_INDEX = { pending: 0, declined: 0, active: 1, ended: 2 };

const CONV_FLOW = ["Préparation", "À signer", "Signée", "Archivée"];
const CONV_INDEX = { draft: 0, to_sign: 1, signed: 2, archived: 3 };

const DAY_MS = 86400000;

/* Textes des états vides, par onglet */
const EMPTY_TEXT = {
  missions: ["Aucune mission pour le moment", "Vos prochaines collaborations apparaîtront ici et vous pourrez suivre leur évolution."],
  received: ["Aucune proposition reçue", "Vos prochaines collaborations apparaîtront ici et vous pourrez suivre leur évolution."],
  sent: ["Aucune proposition envoyée", "Explorez les ressources disponibles pour démarrer une collaboration avec une autre entreprise."],
  universities: ["Aucun partenariat universitaire", "Les universités qui vous invitent ou avec lesquelles vous collaborez apparaîtront ici."],
  conventions: ["Aucune convention", "Les conventions de stage ou d'alternance établies avec les universités apparaîtront ici."],
};

const SEARCH_HINT = {
  missions: "Rechercher une mission...",
  received: "Entreprise, ressource, personne...",
  sent: "Entreprise, ressource, personne...",
  universities: "Rechercher une université...",
  conventions: "Étudiant, université, convention...",
};

const SUBTITLE = {
  missions: "Missions et contrats en cours",
  received: "Demandes reçues des partenaires",
  sent: "Demandes adressées aux partenaires",
  universities: "Universités partenaires et invitations",
  conventions: "Conventions de stage et d'alternance",
};

/* Styles réutilisés */
const surface =
  "border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#131E47]";
const fieldCls =
  "h-9 rounded-xl border border-slate-200 bg-white text-[12px] font-medium text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#16B8B1] focus:ring-2 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0A1230] dark:text-slate-200 dark:hover:border-white/20";

/* =====================================================
   UTILITAIRES
===================================================== */

const normalized = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const asArray = (res) =>
  Array.isArray(res?.data) ? res.data : res?.data?.data || [];

/* Lecture tolérante : tableau direct, ou { clé: [...] }, ou { data: [...] } */
const pick = (res, ...keys) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  for (const k of keys) if (Array.isArray(d?.[k])) return d[k];
  if (Array.isArray(d?.data)) return d.data;
  // Dernier recours : regrouper tous les tableaux trouvés (ex. { pending: [...], active: [...] })
  return Object.values(d && typeof d === "object" ? d : {})
    .filter((v) => Array.isArray(v))
    .flat();
};

const isCompanyToCompany = (p) =>
  Boolean(
    p.resource_offer_id || (p.proposed_by_company_id && p.to_company_id)
  );

function getMissionTitle(m) {
  if (m?.title) return m.title;
  if (m?.resource_offer?.title) return m.resource_offer.title;
  if (m?.proposal?.resource_request?.title)
    return m.proposal.resource_request.title;
  if (m?.job_offer?.title) return m.job_offer.title;
  if (m?.resource_request?.title) return m.resource_request.title;

  const company = m?.requesting_company?.name || "votre entreprise";
  const talent = m?.profile?.user?.name;

  if (talent) return `Recrutement chez ${company} · ${talent}`;

  return `Mission #${m?.id ?? "—"}`;
}

function computeProgress(startAt, endAt) {
  if (!startAt || !endAt) return null;
  const s = new Date(startAt).getTime();
  const e = new Date(endAt).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;

  const now = Date.now();

  return {
    pct: Math.max(0, Math.min(100, Math.round(((now - s) / (e - s)) * 100))),
    notStarted: now < s,
    finished: now > e,
    daysLeft: Math.max(0, Math.ceil((e - now) / DAY_MS)),
    daysUntil: Math.max(0, Math.ceil((s - now) / DAY_MS)),
  };
}

const canStartMission = (flags, status) =>
  ((flags.isSupplier && !flags.isRequesting) ||
    (flags.isRequesting && flags.isDirectHire)) &&
  status === "planned";

/* =====================================================
   MODALES (succès plein écran, erreur, confirmation)
===================================================== */

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

/* Écran de succès plein écran (se ferme seul après quelques secondes) */
function SuccessScreen({ title, text, tone, onClose }) {
  useEscape(onClose);

  useEffect(() => {
    const t = window.setTimeout(onClose, 3200);
    return () => window.clearTimeout(t);
  }, [onClose]);

  const neutral = tone === "info";

  return (
    <div
      role="status"
      aria-live="polite"
      className="collab-fade fixed inset-0 z-[10000] flex items-center justify-center bg-[#0B2235]/95 p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="collab-pop relative flex w-full max-w-md flex-col items-center text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span
            className={`collab-ring absolute inset-0 rounded-full ${
              neutral ? "bg-slate-300/20" : "bg-[#16B8B1]/25"
            }`}
          />
          <span
            className={`relative flex h-24 w-24 items-center justify-center rounded-full ${
              neutral ? "bg-slate-200 text-[#163650]" : "bg-[#16B8B1] text-[#0B2235]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="collab-check" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </div>

        <h2 className="mt-8 text-2xl font-bold tracking-tight text-white">{title}</h2>
        {text && <p className="mt-3 max-w-sm text-sm font-medium leading-6 text-slate-300">{text}</p>}

        <button
          type="button"
          onClick={onClose}
          className="mt-9 inline-flex h-11 min-w-[180px] items-center justify-center rounded-xl bg-[#16B8B1] px-6 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Continuer
        </button>

        <span className="collab-timer mt-6 block h-0.5 w-24 origin-left rounded-full bg-[#16B8B1]/60" />
      </div>
    </div>
  );
}

/* Fenêtre générique centrée (erreur / confirmation) */
function DialogShell({ onClose, children }) {
  useEscape(onClose);

  return (
    <div
      className="collab-fade fixed inset-0 z-[10000] flex items-center justify-center bg-[#0B2235]/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="collab-pop w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function ErrorDialog({ title, text, onClose }) {
  return (
    <DialogShell onClose={onClose}>
      <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-400/10">
          <AlertCircle size={26} />
        </span>
        <h3 className="mt-4 text-[16px] font-bold text-[#0B2235] dark:text-white">{title}</h3>
        <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>
      </div>
      <div className="flex justify-center px-6 pb-6 pt-5">
        <button
          type="button"
          onClick={onClose}
          className="h-10 min-w-[140px] rounded-xl bg-[#0B2235] px-5 text-[12px] font-bold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235] dark:hover:bg-[#1ACBC3]"
        >
          Fermer
        </button>
      </div>
    </DialogShell>
  );
}

function ConfirmDialog({ title, text, confirmLabel, onConfirm, onClose }) {
  return (
    <DialogShell onClose={onClose}>
      <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-400/10">
          <AlertCircle size={26} />
        </span>
        <h3 className="mt-4 text-[16px] font-bold text-[#0B2235] dark:text-white">{title}</h3>
        {text && <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
      </div>
      <div className="flex gap-2 px-6 pb-6 pt-5">
        <button
          type="button"
          onClick={onClose}
          className="h-10 flex-1 rounded-xl border border-slate-200 bg-white text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-10 flex-1 rounded-xl bg-rose-500 text-[12px] font-bold text-white transition hover:bg-rose-600 active:scale-95"
        >
          {confirmLabel}
        </button>
      </div>
    </DialogShell>
  );
}

/* =====================================================
   PETITS COMPOSANTS
===================================================== */

function Stepper({ steps, index, failed }) {
  return (
    <div>
      <div className="flex items-center gap-1">
        {steps.map((s, i) => {
          const done = i <= index;
          const current = i === index;
          return (
            <span
              key={s}
              title={s}
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                done
                  ? failed
                    ? "bg-rose-300"
                    : current
                      ? "bg-[#16B8B1]"
                      : "bg-[#16B8B1]/55"
                  : "bg-slate-100 dark:bg-white/10"
              }`}
            />
          );
        })}
      </div>

      <div className="mt-1.5 flex justify-between gap-1">
        {steps.map((s, i) => (
          <span
            key={s}
            className={`min-w-0 flex-1 truncate text-[10px] ${
              i === index
                ? failed
                  ? "font-bold text-rose-500"
                  : "font-bold text-[#0B2235] dark:text-white"
                : "font-medium text-slate-400 dark:text-slate-500"
            } ${i === 0 ? "text-left" : i === steps.length - 1 ? "text-right" : "text-center"}`}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function TimeBar({ progress, indefinite }) {
  if (!progress && !indefinite) return null;

  if (!progress) {
    return (
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <Clock3 size={12} className="text-[#16B8B1]" />
        Contrat sans date de fin
      </p>
    );
  }

  const label = progress.notStarted
    ? `Démarre dans ${progress.daysUntil} j`
    : progress.finished
      ? "Période échue"
      : `${progress.daysLeft} j restants`;

  return (
    <div>
      <div className="h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3478E8] to-[#16B8B1] transition-all duration-700"
          style={{ width: `${Math.max(progress.pct, 3)}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400 dark:text-slate-500">
        <span>{label}</span>
        <span>{progress.pct}% écoulé</span>
      </div>
    </div>
  );
}

function Identity({ r, size = 44 }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative shrink-0">
        <Avatar name={r.avatarName} path={r.avatarPath} size={size} />
        {r.unread && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#131E47]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            to={r.href}
            className="truncate text-[13px] font-bold text-[#0B2235] transition hover:text-[#0F9691] dark:text-white dark:hover:text-[#16B8B1]"
          >
            {r.name}
          </Link>

          {r.unread && (
            <span className="rounded-md bg-[#16B8B1]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">
              Nouveau
            </span>
          )}

          {r.tag && (
            <span className="rounded-md bg-[#3478E8]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#3478E8] dark:text-blue-300">
              {r.tag}
            </span>
          )}
        </div>

        <p className="mt-0.5 truncate text-[12px] font-medium text-slate-600 dark:text-slate-300">
          {r.title}
        </p>

        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
          <Building2 size={11} className="shrink-0" />
          <span className="truncate">
            {r.direction === "received" && "De "}
            {r.direction === "sent" && "À "}
            {r.company || "—"}
          </span>
          <span className="shrink-0 text-slate-300 dark:text-slate-600">#{r.id}</span>
        </p>
      </div>
    </div>
  );
}

function Period({ r }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400 dark:bg-white/5 dark:text-slate-500">
        <CalendarDays size={15} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          {r.period}
        </p>
        <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500">{r.hint}</p>
      </div>
    </div>
  );
}

function Deadline({ r }) {
  if (!r.deadline) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
        r.urgent
          ? "bg-rose-50 text-rose-500 dark:bg-rose-400/10 dark:text-rose-300"
          : "bg-slate-50 text-slate-500 dark:bg-white/5 dark:text-slate-400"
      }`}
    >
      <Clock3 size={10} />
      {r.deadline}
    </span>
  );
}

function Lifecycle({ r }) {
  return (
    <div className="space-y-2.5">
      <Stepper steps={r.flow} index={r.flowIndex} failed={r.failed} />
      <TimeBar progress={r.progress} indefinite={r.indefinite} />
    </div>
  );
}

function DetailsLink({ r, label = "Détails" }) {
  return (
    <Link
      to={r.href}
      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-600 transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:text-[#16B8B1]"
    >
      {label}
      <ArrowRight size={12} />
    </Link>
  );
}

/* Carte (vue pipeline) */
function CollabCard({ r, actions, rail, dim, index = 0 }) {
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      className={`collab-item group relative overflow-hidden rounded-2xl p-4 shadow-[0_1px_2px_rgba(11,34,53,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_rgba(11,34,53,0.22)] ${surface} ${
        dim ? "opacity-50 hover:opacity-100" : ""
      }`}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${rail}`} />

      <Identity r={r} size={40} />

      <div className="mt-4 rounded-xl bg-slate-50/80 p-3 dark:bg-white/5">
        <Lifecycle r={r} />
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <Period r={r} />
        <Deadline r={r} />
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
        {actions}
        <span className="ml-auto">
          <DetailsLink r={r} />
        </span>
      </div>
    </article>
  );
}

/* Ligne (vue liste) */
function CollabRow({ r, actions, rail, index = 0 }) {
  return (
    <li
      style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
      className={`collab-item group relative overflow-hidden rounded-2xl transition duration-300 hover:shadow-[0_14px_30px_-16px_rgba(11,34,53,0.25)] ${surface}`}
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${rail}`} />

      <div className="grid gap-4 px-4 py-4 pl-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-6">
        <Identity r={r} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Lifecycle r={r} />
          <Period r={r} />
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:min-w-[260px] lg:flex-col lg:items-end">
          <div className="flex items-center gap-2">
            <Deadline r={r} />
            <StatusPill tone={r.tone}>{r.statusLabel}</StatusPill>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {actions}
            <DetailsLink r={r} label="Voir détails" />
          </div>
        </div>
      </div>
    </li>
  );
}

/* Navigation par étape : pastilles + bande de répartition proportionnelle */
function PipelineNav({ stages, stage, setStage, countOf, total }) {
  const chip = (active) =>
    `inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[12px] font-semibold transition active:scale-95 ${
      active
        ? "border-[#0B2235] bg-[#0B2235] text-white dark:border-[#16B8B1] dark:bg-[#16B8B1] dark:text-[#0B2235]"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:border-white/20"
    }`;

  const count = (active) =>
    `rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${
      active
        ? "bg-white/20 text-current"
        : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
    }`;

  return (
    <div className="space-y-2.5">
      <div className="collab-scroll flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrer par étape">
        <button type="button" onClick={() => setStage("all")} aria-pressed={stage === "all"} className={chip(stage === "all")}>
          Toutes
          <span className={count(stage === "all")}>{total}</span>
        </button>

        {stages.map((s) => {
          const n = countOf(s.id);
          const active = stage === s.id;

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStage(active ? "all" : s.id)}
              aria-pressed={active}
              className={chip(active)}
            >
              <span className={`h-2 w-2 rounded-full ${STAGE_COLORS[s.tone]}`} />
              {s.label}
              <span className={count(active)}>{n}</span>
            </button>
          );
        })}
      </div>

      {total > 0 && (
        <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-slate-100 dark:bg-white/10" aria-hidden="true">
          {stages.map((s) => {
            const n = countOf(s.id);
            if (!n) return null;
            return (
              <span
                key={s.id}
                title={`${s.label} : ${n}`}
                className={`${STAGE_COLORS[s.tone]} transition-all duration-700`}
                style={{ width: `${(n / total) * 100}%` }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/* Bloc prioritaire (ambre) */
function FocusStrip({ items }) {
  if (items.length === 0) return null;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3 pl-4 dark:border-amber-400/20 dark:bg-amber-400/5 sm:p-3.5 sm:pl-5">
      <span className="absolute inset-y-0 left-0 w-1 bg-amber-400" />

      <div className="mb-2.5 flex items-center gap-2">
        <Zap size={14} className="text-amber-500" />
        <h2 className="text-[12px] font-bold text-amber-900 dark:text-amber-200">À traiter en priorité</h2>
        <span className="rounded-full bg-amber-400 px-2 py-px text-[10px] font-bold text-amber-950">
          {items.length}
        </span>
      </div>

      <div className="collab-scroll flex gap-2 overflow-x-auto pb-1">
        {items.slice(0, 8).map((it) => (
          <Link
            key={it.key}
            to={it.href}
            className="group flex min-w-[220px] max-w-[300px] shrink-0 items-center gap-2.5 rounded-xl border border-amber-200/70 bg-white px-3 py-2 transition hover:border-amber-300 hover:shadow-sm dark:border-white/10 dark:bg-[#131E47] dark:hover:border-amber-400/40"
          >
            <span
              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${STAGE_LIGHT[it.tone]}`}
            >
              {it.kind}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-slate-700 dark:text-slate-200">
              {it.text}
            </span>
            <ArrowRight
              size={12}
              className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-amber-500"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

/* =====================================================
   PAGE COLLABORATIONS
===================================================== */

export default function Collaborations() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const isCompany = user?.role === "company";
  const isStudent = user?.role === "student" || user?.role === "employee";

  const [missions, setMissions] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [uniPartners, setUniPartners] = useState([]); // NOUVEAU
  const [uniConventions, setUniConventions] = useState([]); // NOUVEAU

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const [stage, setStage] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [requestFilter, setRequestFilter] = useState("all");

  /* Messages : succès plein écran, erreur et confirmation en modale */
  const [notice, setNotice] = useState(null);
  const [confirmDecline, setConfirmDecline] = useState(null);
  const [confirmUniDecline, setConfirmUniDecline] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);

  // Vue par défaut : "list" pour les étudiants, "board" pour les entreprises
  const [view, setView] = useState(isStudent ? "list" : "board");

  const rawTab = params.get("tab") || "missions";

  const allowedTabs = isCompany
    ? ["missions", "received", "sent", "universities", "conventions"]
    : ["missions"];

  const tab = allowedTabs.includes(rawTab) ? rawTab : "missions";

  const changeTab = (id) => {
    setParams({ tab: id }, { replace: true });
    setStage("all");
    setSearch("");
    setContractFilter("all");
    setRequestFilter("all");
  };

  /* =====================================================
     CHARGEMENT API
  ===================================================== */

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const calls = [api.get("/missions")];

        if (isCompany) {
          calls.push(
            api.get("/proposals/received"),
            api.get("/proposals/sent"),
            api.get("/resource-requests?my=1"),
            // Un échec sur ces deux appels ne bloque pas le reste de la page
            api.get("/company/university-partnerships").catch((e) => {
              console.warn("university-partnerships :", e.response?.status, e.response?.data || e.message);
              return null;
            }),
            api.get("/company/university-conventions").catch((e) => {
              console.warn("university-conventions :", e.response?.status, e.response?.data || e.message);
              return null;
            })
          );
        }

        const [m, r, s, reqs, up, uc] = await Promise.all(calls);

        setMissions(asArray(m));

        if (isCompany) {
          setReceived(asArray(r));
          setSent(asArray(s));
          setMyRequests(asArray(reqs));
          setUniPartners(pick(up, "partnerships", "partners", "universities", "requests", "items"));
          setUniConventions(pick(uc, "conventions"));
        }

        setError(null);
      } catch (err) {
        console.error("Erreur collaborations:", err.response?.data || err.message);

        setError(
          "Impossible de charger vos collaborations. Vérifiez votre connexion puis réessayez."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isCompany]
  );

  useEffect(() => {
    load();

    const timer = window.setInterval(() => load(true), 30000);

    return () => window.clearInterval(timer);
  }, [load]);

  /* =====================================================
     ACTIONS
  ===================================================== */

  const runAction = async (id, fn, message, type = "success", detail = "") => {
    setActionLoading(id);

    try {
      await fn();
      setNotice({ kind: "success", tone: type, title: message, text: detail });
      await load(true);
    } catch (err) {
      setNotice({
        kind: "error",
        title: "Action impossible",
        text: err.response?.data?.message || "Erreur serveur",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const acceptMission = (id) =>
    runAction(
      id,
      () => api.post(`/missions/${id}/accept`),
      "Mission acceptée",
      "success",
      "Vous pouvez suivre son avancement dans vos collaborations."
    );

  const declineMission = (id) => setConfirmDecline(id);

  const confirmDeclineMission = () => {
    const id = confirmDecline;
    setConfirmDecline(null);
    runAction(
      id,
      () => api.post(`/missions/${id}/decline`),
      "Mission refusée",
      "info",
      "La mission a été retirée de votre liste d'attente."
    );
  };

  const updateStatus = (id, status) =>
    runAction(
      id,
      () => api.patch(`/missions/${id}/status`, { status }),
      status === "active" ? "Mission démarrée" : "Mission terminée",
      "success",
      status === "active"
        ? "La collaboration est maintenant en cours."
        : "La collaboration est clôturée."
    );

  /* NOUVEAU : répondre à une invitation d'université */
  const acceptUniversity = (id) =>
    runAction(
      id,
      () => api.put(`/company/university-partnerships/${id}`, { action: "accept" }),
      "Partenariat accepté",
      "success",
      "Vous pouvez désormais collaborer avec cette université."
    );

  const confirmDeclineUniversity = () => {
    const id = confirmUniDecline;
    setConfirmUniDecline(null);
    runAction(
      id,
      () => api.put(`/company/university-partnerships/${id}`, { action: "decline" }),
      "Invitation refusée",
      "info",
      "L'invitation de l'université a été refusée."
    );
  };

  /* =====================================================
     IDENTITE UTILISATEUR
  ===================================================== */

  const myProfileId =
    user?.professional_profile?.id ||
    user?.professionalProfile?.id ||
    user?.professional_profile_id;

  const myCompanyIds = (user?.companies || []).map((c) => Number(c.id));

  /* =====================================================
     NORMALISATION MISSIONS
  ===================================================== */

  const missionRows = useMemo(
    () =>
      missions.map((m) => {
        const cfg = MISSION_STATUS[m.status] || MISSION_STATUS.planned;

        const type = getContractType(m) ?? "other";
        const contract = CONTRACTS[type];

        const isEmployee =
          Boolean(myProfileId) &&
          Number(m.professional_profile_id) === Number(myProfileId);

        const isSupplier = myCompanyIds.includes(Number(m.supplying_company_id));
        const isRequesting = myCompanyIds.includes(Number(m.requesting_company_id));
        const isDirectHire = !m.supplying_company_id;

        const talent = m.profile?.user?.name;
        const company = m.requesting_company?.name || m.supplying_company?.name || "";

        return {
          key: `m-${m.id}`,
          id: m.id,
          href: `/missions/${m.id}`,
          stage: m.status,
          type,
          avatarName: isStudent ? company : (talent || company),
          avatarPath: isStudent
            ? (
                m.requesting_company?.logo_url ||
                m.requesting_company?.logo_path ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(m.requesting_company?.name || "Entreprise")}&background=0B1F33&color=fff&bold=true&size=128`
              )
            : (m.profile?.avatar_path || m.profile?.user?.avatar_path),
          name: isStudent ? (company || "Entreprise") : (talent || "Talent à confirmer"),
          title: getMissionTitle(m),
          company: isStudent ? (talent || "") : company,
          tag: contract?.label,
          period: `${fmt(m.start_at, { day: "2-digit", month: "short" })} → ${
            m.end_at
              ? fmt(m.end_at, { day: "2-digit", month: "short", year: "numeric" })
              : type === "permanent"
                ? "CDI"
                : "À définir"
          }`,
          hint: `${m.workload_percent ?? 100}% du temps`,
          tone: cfg.tone,
          statusLabel: m.status === "active" && contract ? activeLabel(type) : cfg.label,
          flow: MISSION_FLOW,
          flowIndex: MISSION_INDEX[m.status] ?? 0,
          failed: m.status === "cancelled",
          progress: ["planned", "active", "trial"].includes(m.status)
            ? computeProgress(m.start_at, m.end_at)
            : null,
          indefinite: m.status === "active" && type === "permanent" && !m.end_at,
          haystack: normalized([getMissionTitle(m), talent, company, m.id].join(" ")),
          flags: { isEmployee, isSupplier, isRequesting, isDirectHire },
          status: m.status,
        };
      }),
    [missions, myProfileId, myCompanyIds.join(","), isStudent]
  );

  /* =====================================================
     NORMALISATION PROPOSITIONS
  ===================================================== */

  const proposalRows = (list, kind) =>
    list
      .filter((p) => {
        if (kind === "received" && requestFilter !== "all") {
          return String(p.resource_request_id) === String(requestFilter);
        }
        return true;
      })
      .map((p) => {
        const st = p.display_status || p.status;
        const cfg = PROPOSAL_STATUS[st] || PROPOSAL_STATUS.sent;

        const isApplication = kind === "received" && !p.proposed_by_company_id;
        const other = kind === "received" ? p.proposing_company : p.to_company;

        const title = p.resource_offer?.title || p.resource_request?.title || "Proposition directe";
        const talent = p.profile?.user?.name || "Salarié";
        const pending = ["sent", "viewed"].includes(st);

        return {
          key: `p-${kind}-${p.id}`,
          id: p.id,
          href: `/proposals/${p.id}`,
          stage: st === "cancelled" ? "expired" : st,
          avatarName: talent,
          avatarPath: p.profile?.avatar_path,
          name: talent,
          title,
          company: isApplication
            ? "Candidature talent"
            : other?.name || (kind === "sent" ? "Demande d'un talent" : "Entreprise"),
          direction: isApplication ? null : kind,
          tag: p.interview_status === "scheduled" ? "Entretien planifié" : null,
          period: p.start_at
            ? `${fmt(p.start_at, { day: "2-digit", month: "short" })} · ${
                durationText(p.start_at, p.end_at) || "Durée libre"
              }`
            : "Dates à définir",
          hint: `${p.workload_percent || 100}% du temps`,
          tone: cfg.tone,
          statusLabel: cfg.label,
          flow: PROPOSAL_FLOW,
          flowIndex: PROPOSAL_INDEX[st] ?? 0,
          failed: ["declined", "expired", "cancelled"].includes(st),
          progress: null,
          indefinite: false,
          unread: kind === "received" && p.status === "sent",
          deadline: pending && p.days_until_expiry != null ? `${p.days_until_expiry} j restants` : null,
          urgent: pending && p.days_until_expiry != null && p.days_until_expiry <= 3,
          haystack: normalized([title, talent, other?.name, p.id].join(" ")),
          status: st,
        };
      });

  const sentRows = useMemo(() => proposalRows(sent, "sent"), [sent]);

  const receivedRows = useMemo(
    () => proposalRows(received, "received"),
    [received, requestFilter]
  );

  /* =====================================================
     NOUVEAU : NORMALISATION UNIVERSITÉS & CONVENTIONS
  ===================================================== */

  const fullDate = { day: "2-digit", month: "short", year: "numeric" };

  const uniRows = useMemo(
    () =>
      uniPartners.map((p) => {
        const uni = p.university || p.school || p.institution || (p.name ? p : {});
        const st = p.status || "pending";
        const fromUni = p.initiated_by === "university";

        return {
          key: `u-${p.id}`,
          id: p.id,
          href: universityPath(uni.id ?? p.university_id),
          stage: st,
          avatarName: uni.name || "Université",
          avatarPath: uni.logo_url || uni.logo_path,
          name: uni.name || "Université",
          title:
            p.message ||
            (fromUni ? "Invitation de partenariat reçue" : "Demande de partenariat envoyée"),
          company: uni.city ? `Université · ${uni.city}` : "Université",
          direction: null,
          tag: "Université",
          period:
            st === "active"
              ? `Depuis le ${fmt(p.started_at || p.created_at, fullDate)}`
              : `Reçue le ${fmt(p.created_at, fullDate)}`,
          hint: fromUni ? "Invitation de l'université" : "Demande de votre entreprise",
          tone: UNI_TONE[st] || "slate",
          statusLabel: UNI_LABEL[st] || st,
          flow: UNI_FLOW,
          flowIndex: UNI_INDEX[st] ?? 0,
          failed: st === "declined",
          progress: null,
          indefinite: false,
          unread: st === "pending" && fromUni,
          deadline: null,
          urgent: false,
          haystack: normalized([uni.name, uni.city, p.message, p.id].join(" ")),
          status: st,
          fromUni,
        };
      }),
    [uniPartners]
  );

  const convRows = useMemo(
    () =>
      uniConventions.map((c) => {
        const st = c.status || "draft";
        const student = c.student?.full_name;
        const uni = c.university?.name;

        return {
          key: `c-${c.id}`,
          id: c.id,
          href: `/conventions/${c.id}`,
          stage: st,
          avatarName: student || "Étudiant",
          avatarPath: c.student?.avatar_url,
          name: student || "Étudiant",
          title: c.title,
          company: uni || "Université",
          direction: null,
          tag: CONVENTION_TYPES[c.type] || null,
          period: c.start_date
            ? `${fmt(c.start_date, { day: "2-digit", month: "short" })} → ${
                c.end_date ? fmt(c.end_date, fullDate) : "À définir"
              }`
            : "Dates à définir",
          hint: c.started_at ? "Collaboration en cours" : "Non démarrée",
          tone: CONV_TONE[st] || "slate",
          statusLabel: CONV_LABEL[st] || st,
          flow: CONV_FLOW,
          flowIndex: CONV_INDEX[st] ?? 0,
          failed: false,
          progress: st === "archived" ? null : computeProgress(c.start_date, c.end_date),
          indefinite: false,
          unread: false,
          deadline: st === "to_sign" ? "Signature attendue" : null,
          urgent: false,
          haystack: normalized([c.title, student, uni, c.id].join(" ")),
          status: st,
        };
      }),
    [uniConventions]
  );

  /* =====================================================
     FILTRES
  ===================================================== */

  const rowsByTab = {
    missions: missionRows,
    received: receivedRows,
    sent: sentRows,
    universities: uniRows,
    conventions: convRows,
  };

  const allRows = rowsByTab[tab] || [];

  const stages =
    tab === "missions"
      ? MISSION_STAGES
      : tab === "universities"
        ? UNI_STAGES
        : tab === "conventions"
          ? CONVENTION_STAGES
          : PROPOSAL_STAGES.filter((s) => tab !== "received" || s.id !== "draft");

  const baseRows = useMemo(() => {
    const q = normalized(search.trim());

    return allRows.filter((r) => {
      if (tab === "missions" && contractFilter !== "all" && r.type !== contractFilter) {
        return false;
      }
      return !q || r.haystack.includes(q);
    });
  }, [allRows, search, contractFilter, tab]);

  const visibleRows = useMemo(
    () => (stage === "all" ? baseRows : baseRows.filter((r) => r.stage === stage)),
    [baseRows, stage]
  );

  const countOf = (id) => baseRows.filter((r) => r.stage === id).length;
  const total = baseRows.length;

  const railOf = (r) => STAGE_COLORS[stages.find((s) => s.id === r.stage)?.tone] || "bg-slate-300";

  /* =====================================================
     ELEMENTS A TRAITER
  ===================================================== */

  const focusItems = useMemo(() => {
    const items = [];

    missionRows.forEach((r) => {
      if (r.flags.isEmployee && r.status === "pending_employee") {
        items.push({ key: r.key, href: r.href, kind: "Réponse attendue", text: r.title, tone: "amber" });
      } else if (canStartMission(r.flags, r.status)) {
        items.push({ key: r.key, href: r.href, kind: "Prête à démarrer", text: r.title, tone: "blue" });
      }
    });

    receivedRows.forEach((r) => {
      if (r.unread || r.urgent) {
        items.push({
          key: r.key,
          href: r.href,
          kind: r.urgent ? "Expire bientôt" : "Nouvelle",
          text: `${r.name} · ${r.company}`,
          tone: r.urgent ? "rose" : "teal",
        });
      }
    });

    sentRows.forEach((r) => {
      if (r.urgent) {
        items.push({ key: r.key, href: r.href, kind: "Expire bientôt", text: `${r.name} · ${r.company}`, tone: "rose" });
      }
    });

    /* NOUVEAU : invitations d'universités et conventions à signer */
    uniRows.forEach((r) => {
      if (r.unread) {
        items.push({ key: r.key, href: "?tab=universities", kind: "Invitation université", text: r.name, tone: "blue" });
      }
    });

    convRows.forEach((r) => {
      if (r.status === "to_sign") {
        items.push({ key: r.key, href: r.href, kind: "Convention à signer", text: `${r.name} · ${r.company}`, tone: "amber" });
      }
    });

    return items;
  }, [missionRows, receivedRows, sentRows, uniRows, convRows]);

  const tabsMeta = [
    { id: "missions", label: "Mes missions", count: missionRows.length },
    ...(isCompany
      ? [
          {
            id: "received",
            label: "Propositions reçues",
            count: receivedRows.length,
            alert: receivedRows.filter((r) => r.unread).length,
          },
          { id: "sent", label: "Propositions envoyées", count: sentRows.length },
          {
            id: "universities",
            label: "Universités",
            count: uniRows.length,
            alert: uniRows.filter((r) => r.unread).length,
          },
          {
            id: "conventions",
            label: "Conventions",
            count: convRows.length,
            alert: convRows.filter((r) => r.status === "to_sign").length,
          },
        ]
      : []),
  ];

  const resetFilters = () => {
    setSearch("");
    setStage("all");
    setContractFilter("all");
    setRequestFilter("all");
  };

  const hasFilters = search.trim() !== "" || stage !== "all" || contractFilter !== "all" || requestFilter !== "all";

  /* =====================================================
     ACTIONS
  ===================================================== */

  const actionBtn =
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition active:scale-95 disabled:opacity-50";

  const renderMissionActions = (r) => {
    if (isStudent) return [];

    const { isEmployee, isSupplier, isRequesting } = r.flags;
    const busy = actionLoading === r.id;
    const out = [];

    if (isEmployee && r.status === "pending_employee") {
      out.push(
        <button
          key="accept"
          type="button"
          disabled={busy}
          onClick={() => acceptMission(r.id)}
          className={`${actionBtn} bg-[#16B8B1] text-[#0B2235] hover:bg-[#1ACBC3]`}
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Accepter
        </button>,
        <button
          key="decline"
          type="button"
          disabled={busy}
          onClick={() => declineMission(r.id)}
          className={`${actionBtn} border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5`}
        >
          Refuser
        </button>
      );
    }

    if (canStartMission(r.flags, r.status)) {
      out.push(
        <button
          key="start"
          type="button"
          disabled={busy}
          onClick={() => updateStatus(r.id, "active")}
          className={`${actionBtn} bg-[#3478E8] text-white hover:bg-[#2A66CC]`}
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Play size={12} />} Démarrer
        </button>
      );
    }

    if ((isSupplier || isRequesting) && r.status === "active") {
      out.push(
        <button
          key="finish"
          type="button"
          disabled={busy}
          onClick={() => updateStatus(r.id, "completed")}
          className={`${actionBtn} border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5`}
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Flag size={12} />} {r.type === "permanent" ? "Mettre fin" : "Terminer"}
        </button>
      );
    }

    return out;
  };

  /* NOUVEAU : accepter / refuser une invitation d'université */
  const renderUniversityActions = (r) => {
    if (r.status !== "pending" || !r.fromUni) return [];
    const busy = actionLoading === r.id;

    return [
      <button
        key="accept"
        type="button"
        disabled={busy}
        onClick={() => acceptUniversity(r.id)}
        className={`${actionBtn} bg-[#16B8B1] text-[#0B2235] hover:bg-[#1ACBC3]`}
      >
        {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Accepter
      </button>,
      <button
        key="decline"
        type="button"
        disabled={busy}
        onClick={() => setConfirmUniDecline(r.id)}
        className={`${actionBtn} border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5`}
      >
        Refuser
      </button>,
    ];
  };

  const actionsOf = (r) =>
    tab === "missions"
      ? renderMissionActions(r)
      : tab === "universities"
        ? renderUniversityActions(r)
        : [];

  /* =====================================================
     STYLES GLOBAUX DE LA PAGE
  ===================================================== */

  const pageStyles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

      .collab-root, .collab-root * { font-family: 'Plus Jakarta Sans', sans-serif; }

      @keyframes collabIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes collabFade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes collabPop { from { opacity: 0; transform: scale(.94) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      @keyframes collabRing { 0% { transform: scale(.7); opacity: .9; } 100% { transform: scale(1.5); opacity: 0; } }
      @keyframes collabCheck { from { stroke-dashoffset: 30; } to { stroke-dashoffset: 0; } }
      @keyframes collabTimer { from { transform: scaleX(1); } to { transform: scaleX(0); } }

      .collab-scroll::-webkit-scrollbar { height: 4px; }
      .collab-scroll::-webkit-scrollbar-thumb { background: #D7E0EB; border-radius: 20px; }
      .collab-view { animation: collabFade .25s ease both; }
      .collab-item { animation: collabIn .35s ease both; }
      .collab-fade { animation: collabFade .2s ease both; }
      .collab-pop { animation: collabPop .3s cubic-bezier(.2,.8,.2,1) both; }
      .collab-ring { animation: collabRing 1.6s ease-out infinite; }
      .collab-check { stroke-dasharray: 30; stroke-dashoffset: 30; animation: collabCheck .5s .25s ease forwards; }
      .collab-timer { animation: collabTimer 3.2s linear forwards; }

      @media (prefers-reduced-motion: reduce) {
        .collab-view, .collab-item, .collab-fade, .collab-pop, .collab-ring, .collab-timer { animation: none; }
        .collab-check { animation: none; stroke-dashoffset: 0; }
      }
    `}</style>
  );

  /* =====================================================
     LOADING
  ===================================================== */

  if (loading && missions.length === 0 && received.length === 0 && sent.length === 0 && uniPartners.length === 0) {
    return (
      <AppShell>
        {pageStyles}
        <main className="collab-root min-h-screen bg-[#F3F6FC] px-4 py-7 dark:bg-transparent sm:px-7">
          <div className="mx-auto max-w-[1450px] space-y-4">
            <div className="h-24 animate-pulse rounded-2xl bg-white dark:bg-white/5" />
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-8 w-28 animate-pulse rounded-full bg-white dark:bg-white/5" />
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-64 animate-pulse rounded-2xl bg-white dark:bg-white/5" />
              ))}
            </div>
          </div>
        </main>
      </AppShell>
    );
  }

  /* =====================================================
     RENDU
  ===================================================== */

  const boardStages = stages.filter(
    (s) => countOf(s.id) > 0 || stage === s.id || !["cancelled", "expired"].includes(s.id)
  );

  const subtitle = SUBTITLE[tab];

  const viewOptions = [
    { id: "board", label: "Pipeline", icon: LayoutGrid },
    { id: "list", label: "Liste", icon: List },
  ];

  return (
    <AppShell>
      {pageStyles}

      <main className="collab-root min-h-screen bg-[#F3F6FC] px-3 pb-12 pt-5 dark:bg-transparent sm:px-5 sm:pt-7 lg:px-7">
        <div className="mx-auto max-w-[1450px] space-y-4">
          <FocusStrip items={focusItems} />

          {error && (
            <div role="alert" className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-medium text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2"><CircleDot size={15} />{error}</div>
              <button type="button" onClick={() => load()} className="self-start rounded-lg border border-rose-200 bg-white px-3 py-2 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-400/20 dark:bg-transparent sm:self-auto">
                Réessayer
              </button>
            </div>
          )}

          {/* Barre d'outils : onglets à gauche, puis recherche et filtres */}
          <section className={`flex flex-col gap-3 rounded-2xl p-2.5 xl:flex-row xl:items-center xl:justify-between ${surface}`}>
            <nav className="collab-scroll flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 dark:bg-white/5" aria-label="Sections des collaborations">
              {tabsMeta.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition ${
                      active
                        ? "bg-[#0B2235] text-white shadow-sm dark:bg-[#16B8B1] dark:text-[#0B2235]"
                        : "text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                    }`}
                  >
                    {item.label}
                    <span className={`flex min-w-[20px] items-center justify-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${active ? "bg-white/20 text-current" : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-400"}`}>
                      {item.count}
                    </span>
                    {item.alert > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />}
                  </button>
                );
              })}
            </nav>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <label className="relative block w-full sm:w-[260px] lg:w-[300px]">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  type="search"
                  aria-label="Rechercher une collaboration"
                  placeholder={SEARCH_HINT[tab]}
                  className={`${fieldCls} w-full pl-9 pr-3`}
                />
              </label>

              {tab === "received" && myRequests.length > 0 && (
                <div className="relative">
                  <select
                    value={requestFilter}
                    onChange={(e) => setRequestFilter(e.target.value)}
                    aria-label="Filtrer par demande"
                    className={`${fieldCls} w-full appearance-none py-1 pl-3 pr-8 sm:w-[220px]`}
                  >
                    <option value="all">Toutes les demandes</option>
                    {myRequests.map((req) => (
                      <option key={req.id} value={req.id}>{req.title}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              )}

              {tab === "missions" && (
                <div className="relative">
                  <select
                    value={contractFilter}
                    onChange={(e) => setContractFilter(e.target.value)}
                    aria-label="Type de contrat"
                    className={`${fieldCls} w-full appearance-none py-1 pl-3 pr-8 sm:w-[185px]`}
                  >
                    {CONTRACT_FILTERS.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              )}

              {/* Sélecteur de vue */}
              <div className="flex h-9 items-center gap-0.5 rounded-xl bg-slate-100/80 p-1 dark:bg-white/5" role="group" aria-label="Mode d'affichage">
                {viewOptions.map((v) => {
                  const Icon = v.icon;
                  const active = view === v.id;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setView(v.id)}
                      aria-pressed={active}
                      title={v.label}
                      className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition ${
                        active
                          ? "bg-white text-[#0B2235] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B2235]"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      <Icon size={13} />
                      <span className="hidden lg:inline">{v.label}</span>
                    </button>
                  );
                })}
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Réinitialiser les filtres"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5"
                >
                  <RotateCcw size={12} /> Effacer
                </button>
              )}
            </div>
          </section>

          <PipelineNav stages={stages} stage={stage} setStage={setStage} countOf={countOf} total={total} />

          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2">
              <Inbox size={14} className="text-slate-400" />
              <span className="text-[12px] font-bold text-[#0B2235] dark:text-white">
                {visibleRows.length} résultat{visibleRows.length > 1 ? "s" : ""}
              </span>
              <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">{subtitle}</span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              {refreshing ? <Loader2 size={12} className="animate-spin text-[#16B8B1]" /> : <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />}
              {refreshing ? "Actualisation…" : "Synchronisé"}
            </span>
          </div>

          {visibleRows.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-white/15 dark:bg-[#131E47]/60">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 dark:bg-white/5">
                <FileSearch size={27} strokeWidth={1.5} />
              </span>

              <h3 className="mt-5 text-[15px] font-bold text-[#0B2235] dark:text-white">
                {hasFilters ? "Aucun résultat trouvé" : EMPTY_TEXT[tab][0]}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-[12px] font-medium leading-6 text-slate-500 dark:text-slate-400">
                {hasFilters
                  ? "Aucun élément ne correspond à vos critères. Modifiez votre recherche ou réinitialisez les filtres."
                  : EMPTY_TEXT[tab][1]}
              </p>

              {hasFilters && (
                <button type="button" onClick={resetFilters} className="mt-5 inline-flex h-9 items-center gap-2 rounded-xl bg-[#0B2235] px-4 text-[12px] font-semibold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235]">
                  <RotateCcw size={13} /> Réinitialiser
                </button>
              )}
            </section>
          ) : view === "board" ? (
            /* Vue pipeline */
            <section
              key={`board-${tab}`}
              className="collab-view collab-scroll grid auto-cols-[minmax(280px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3"
            >
              {boardStages.map((s) => {
                const col = baseRows.filter((r) => r.stage === s.id);
                const dim = stage !== "all" && stage !== s.id;

                return (
                  <div key={s.id} className="flex min-w-0 flex-col rounded-2xl bg-slate-100/70 p-2 dark:bg-white/[0.03]">
                    <div className="mb-2 flex items-center justify-between px-2 pt-1">
                      <span className="flex items-center gap-2 text-[12px] font-bold text-[#0B2235] dark:text-white">
                        <span className={`h-2 w-2 rounded-full ${STAGE_COLORS[s.tone]}`} />
                        {s.label}
                      </span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-500 dark:bg-white/10 dark:text-slate-300">
                        {col.length}
                      </span>
                    </div>

                    <div className="collab-scroll flex-1 space-y-2.5 lg:max-h-[680px] lg:overflow-y-auto lg:pr-0.5">
                      {col.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 px-3 py-8 text-center text-[11px] font-medium text-slate-400 dark:border-white/10">
                          Aucun élément
                        </div>
                      ) : (
                        col.map((r, i) => (
                          <CollabCard key={r.key} r={r} actions={actionsOf(r)} rail={railOf(r)} dim={dim} index={i} />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ) : (
            /* Vue liste */
            <section key={`list-${tab}`} className="collab-view">
              <ul className="space-y-2.5">
                {visibleRows.map((r, i) => (
                  <CollabRow key={r.key} r={r} actions={actionsOf(r)} rail={railOf(r)} index={i} />
                ))}
              </ul>
              <div className="mt-3 px-1 text-[11px] font-medium text-slate-400">
                Affichage de {visibleRows.length} élément{visibleRows.length > 1 ? "s" : ""}{hasFilters ? " après filtrage" : ""}
              </div>
            </section>
          )}

          <footer className="flex flex-col items-center justify-between gap-2 py-3 text-center sm:flex-row sm:text-left">
            <p className="text-[11px] font-medium text-slate-400">
              © {new Date().getFullYear()} TalentShare · Ensemble, créons des opportunités.
            </p>
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
              Espace collaboratif opérationnel
            </div>
          </footer>
        </div>

        {/* Modales */}
        {confirmDecline !== null && (
          <ConfirmDialog
            title="Refuser cette mission ?"
            text="Cette action est définitive : la mission ne pourra plus être acceptée ensuite."
            confirmLabel="Refuser la mission"
            onConfirm={confirmDeclineMission}
            onClose={() => setConfirmDecline(null)}
          />
        )}

        {confirmUniDecline !== null && (
          <ConfirmDialog
            title="Refuser cette invitation ?"
            text="L'université sera informée de votre refus."
            confirmLabel="Refuser l'invitation"
            onConfirm={confirmDeclineUniversity}
            onClose={() => setConfirmUniDecline(null)}
          />
        )}

        {notice?.kind === "success" && (
          <SuccessScreen title={notice.title} text={notice.text} tone={notice.tone} onClose={closeNotice} />
        )}

        {notice?.kind === "error" && (
          <ErrorDialog title={notice.title} text={notice.text} onClose={closeNotice} />
        )}
      </main>
    </AppShell>
  );
}