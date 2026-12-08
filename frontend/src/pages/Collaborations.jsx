/* Emplacement : src/pages/Collaborations.jsx (remplace l'ancien fichier)
 * Refonte Aqua : vue en cartes ou en liste, sections par étape repliables,
 * identité visuelle propre à chaque type (mission · proposition · université · convention).
 * Aucune modification des appels API, des règles métier ni des permissions. */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, ChevronDown, Loader2, RefreshCw, Search, LayoutGrid, List, Play } from "lucide-react";

import AppShell from "../components/layout/AppShell";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { CONTRACTS, getContractType, activeLabel } from "../utils/contracts";
import {
  ACCENTS, Avatar, KIND_ACCENT, MISSION_STATUS, PROPOSAL_STATUS,
  StatusPill, Stepper, durationText, fmt,
} from "../components/collab/ui";

/* =====================================================
   CONFIGURATION
===================================================== */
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

const UNI_STAGES = [
  { id: "pending", label: "Invitations", tone: "amber" },
  { id: "active", label: "Partenaires", tone: "emerald" },
  { id: "declined", label: "Refusées", tone: "rose" },
  { id: "ended", label: "Terminés", tone: "slate" },
];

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
  amber: "bg-amber-400", blue: "bg-[#0B3445] dark:bg-slate-300", violet: "bg-[#5EE0DA]",
  teal: "bg-[#16B8B1]", emerald: "bg-emerald-400", slate: "bg-slate-300 dark:bg-slate-500", rose: "bg-rose-400",
};

const STAGE_LIGHT = {
  amber: "bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/20",
  blue: "bg-[#0B3445]/8 text-[#0B3445] border-[#0B3445]/15 dark:bg-white/10 dark:text-slate-200 dark:border-white/10",
  violet: "bg-[#C9F3F5]/70 text-[#0B5F66] border-[#A8EDE8] dark:bg-[#16B8B1]/10 dark:text-[#5EE0DA] dark:border-[#16B8B1]/20",
  teal: "bg-teal-50 text-teal-700 border-teal-100 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1] dark:border-[#16B8B1]/20",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/20",
  slate: "bg-slate-50 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10",
  rose: "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/20",
};

const MISSION_FLOW = ["Attente", "Acceptée", "En cours", "Terminée"];
const MISSION_INDEX = { pending_employee: 0, planned: 1, trial: 2, active: 2, completed: 3, cancelled: 0 };

const PROPOSAL_FLOW = ["Envoyée", "Consultée", "Acceptée"];
const PROPOSAL_INDEX = { draft: -1, sent: 0, viewed: 1, accepted: 2, declined: 1, expired: 0, cancelled: 0 };

const UNI_FLOW = ["Invitation", "Partenaire", "Terminé"];
const UNI_INDEX = { pending: 0, declined: 0, active: 1, ended: 2 };

const CONV_FLOW = ["Préparation", "À signer", "Signée", "Archivée"];
const CONV_INDEX = { draft: 0, to_sign: 1, signed: 2, archived: 3 };

const DAY_MS = 86400000;
const FULL_DATE = { day: "2-digit", month: "short", year: "numeric" };

const TAB_META = {
  missions: { label: "Mes missions", accent: "teal" },
  received: { label: "Propositions reçues", accent: "petrol" },
  sent: { label: "Propositions envoyées", accent: "petrol" },
  universities: { label: "Universités", accent: "teal" },
  conventions: { label: "Conventions", accent: "petrol" },
};

const EMPTY_TEXT = {
  missions: ["Aucune mission pour le moment", "Vos prochaines collaborations apparaîtront ici et vous pourrez suivre leur évolution."],
  received: ["Aucune proposition reçue", "Les propositions et candidatures qui vous sont adressées apparaîtront ici."],
  sent: ["Aucune proposition envoyée", "Explorez les ressources disponibles pour démarrer une collaboration avec une autre entreprise."],
  universities: ["Aucun partenariat universitaire", "Les universités qui vous invitent ou avec lesquelles vous collaborez apparaîtront ici."],
  conventions: ["Aucune convention", "Les conventions de stage ou d'alternance établies avec les universités apparaîtront ici."],
};

const SEARCH_HINT = {
  missions: "Rechercher une mission…", received: "Entreprise, ressource, personne…",
  sent: "Entreprise, ressource, personne…", universities: "Rechercher une université…", conventions: "Étudiant, université, convention…",
};

const SUBTITLE = {
  missions: "Missions et contrats", received: "Demandes reçues des partenaires",
  sent: "Demandes adressées aux partenaires", universities: "Universités partenaires et invitations",
  conventions: "Conventions de stage et d'alternance",
};

/* Surfaces Aqua */
const GLASS = "rounded-[26px] bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_22px_48px_-30px_rgba(11,52,69,.38)] backdrop-blur-xl dark:bg-[#102242]/60 dark:ring-white/10";
const TILE = "rounded-[20px] bg-white/80 ring-1 ring-white/90 shadow-[0_14px_30px_-22px_rgba(11,52,69,.45)] dark:bg-[#102242]/70 dark:ring-white/10";
const CARD = "rounded-[22px] bg-white/80 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_16px_36px_-26px_rgba(11,52,69,.4)] dark:bg-[#102242]/70 dark:ring-white/10";
const BTN = "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_22px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-95";
const fieldCls = "h-10 rounded-xl border border-white/80 bg-white/80 text-[13px] font-medium text-[#0B3445] outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:text-slate-100 dark:placeholder:text-slate-500";
const LIST_COLS = "lg:grid-cols-[minmax(0,1.5fr)_minmax(230px,1fr)_minmax(0,.8fr)_minmax(190px,auto)]";

/* =====================================================
   UTILITAIRES
===================================================== */
const normalized = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const asArray = (res) => Array.isArray(res?.data) ? res.data : res?.data?.data || [];

const pick = (res, ...keys) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  for (const k of keys) if (Array.isArray(d?.[k])) return d[k];
  if (Array.isArray(d?.data)) return d.data;
  return Object.values(d && typeof d === "object" ? d : {}).filter((v) => Array.isArray(v)).flat();
};

function getMissionTitle(m) {
  if (m?.title) return m.title;
  if (m?.resource_offer?.title) return m.resource_offer.title;
  if (m?.proposal?.resource_request?.title) return m.proposal.resource_request.title;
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
    notStarted: now < s, finished: now > e,
    daysLeft: Math.max(0, Math.ceil((e - now) / DAY_MS)),
    daysUntil: Math.max(0, Math.ceil((s - now) / DAY_MS)),
  };
}

const canStartMission = (flags, status) =>
  ((flags.isSupplier && !flags.isRequesting) || (flags.isRequesting && flags.isDirectHire)) && status === "planned";

/* Lignes "propositions" (reçues / envoyées) */
function buildProposalRows(list, kind, requestFilter) {
  return list
    .filter((p) => (kind === "received" && requestFilter !== "all" ? String(p.resource_request_id) === String(requestFilter) : true))
    .map((p) => {
      const st = p.display_status || p.status;
      const cfg = PROPOSAL_STATUS[st] || PROPOSAL_STATUS.sent;
      const isApplication = kind === "received" && !p.proposed_by_company_id;
      const other = kind === "received" ? p.proposing_company : p.to_company;
      const title = p.resource_offer?.title || p.resource_request?.title || "Proposition directe";
      const talent = p.profile?.user?.name || "Salarié";
      const pending = ["sent", "viewed"].includes(st);
      return {
        key: `p-${kind}-${p.id}`, id: p.id, href: `/proposals/${p.id}`, stage: st === "cancelled" ? "expired" : st,
        kind, accent: KIND_ACCENT[kind],
        kindLabel: isApplication ? "Candidature reçue" : kind === "received" ? "Proposition reçue" : "Proposition envoyée",
        avatarName: talent, avatarPath: p.profile?.avatar_path, name: talent, title,
        company: isApplication ? "Candidature talent" : other?.name || (kind === "sent" ? "Demande d'un talent" : "Entreprise"),
        direction: isApplication ? null : kind, tag: p.interview_status === "scheduled" ? "Entretien planifié" : null,
        period: p.start_at ? `${fmt(p.start_at, { day: "2-digit", month: "short" })} · ${durationText(p.start_at, p.end_at) || "Durée libre"}` : "Dates à définir",
        hint: `${p.workload_percent || 100}% du temps`, tone: cfg.tone, statusLabel: cfg.label,
        flow: PROPOSAL_FLOW, flowIndex: PROPOSAL_INDEX[st] ?? 0, failed: ["declined", "expired", "cancelled"].includes(st),
        progress: null, indefinite: false, unread: kind === "received" && p.status === "sent",
        deadline: pending && p.days_until_expiry != null ? `${p.days_until_expiry} j restants` : null,
        urgent: pending && p.days_until_expiry != null && p.days_until_expiry <= 3,
        haystack: normalized([title, talent, other?.name, p.id].join(" ")), status: st,
      };
    });
}

/* =====================================================
   MODALES
===================================================== */
function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

function SuccessScreen({ title, text, tone, onClose }) {
  useEscape(onClose);
  useEffect(() => {
    const t = window.setTimeout(onClose, 3200);
    return () => window.clearTimeout(t);
  }, [onClose]);
  const neutral = tone === "info";

  return (
    <div role="status" aria-live="polite" className="collab-fade fixed inset-0 z-[10000] flex items-center justify-center bg-[#0B3445]/45 p-6 backdrop-blur-md" onClick={onClose}>
      <div className="collab-pop relative w-full max-w-sm overflow-hidden rounded-[32px] bg-white p-9 text-center shadow-[0_40px_90px_-20px_rgba(11,52,69,0.55)] dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden="true" className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[#16B8B1]/25 blur-3xl" />
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className={`collab-ring absolute inset-0 rounded-full ${neutral ? "bg-slate-300/30" : "bg-[#16B8B1]/35"}`} />
          <span className={`relative flex h-24 w-24 items-center justify-center rounded-full ${neutral ? "bg-slate-200 text-[#17405F]" : "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33]"}`}>
            <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="collab-check" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </div>
        <h2 className="relative mt-7 text-2xl font-extrabold tracking-tight text-[#0B3445] dark:text-white">{title}</h2>
        {text && <p className="relative mt-2.5 text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
        <button type="button" onClick={onClose} className={`relative mt-8 inline-flex h-12 w-full items-center justify-center rounded-2xl text-sm font-bold ${BTN}`}>Continuer</button>
        <span className="collab-timer absolute inset-x-0 bottom-0 block h-1 origin-left bg-[#16B8B1]/50" />
      </div>
    </div>
  );
}

function DialogShell({ onClose, children }) {
  useEscape(onClose);
  return (
    <div className="collab-fade fixed inset-0 z-[10000] flex items-center justify-center bg-[#0B3445]/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="collab-pop w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function ErrorDialog({ title, text, onClose }) {
  return (
    <DialogShell onClose={onClose}>
      <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-400/10"><AlertCircle size={26} /></span>
        <h3 className="mt-4 text-[16px] font-extrabold text-[#0B3445] dark:text-white">{title}</h3>
        <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>
      </div>
      <div className="flex justify-center px-6 pb-6 pt-5">
        <button type="button" onClick={onClose} className={`h-11 min-w-[160px] rounded-2xl px-5 text-[13px] font-bold ${BTN}`}>Fermer</button>
      </div>
    </DialogShell>
  );
}

function ConfirmDialog({ title, text, confirmLabel, onConfirm, onClose }) {
  return (
    <DialogShell onClose={onClose}>
      <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-400/10"><AlertCircle size={26} /></span>
        <h3 className="mt-4 text-[16px] font-extrabold text-[#0B3445] dark:text-white">{title}</h3>
        {text && <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
      </div>
      <div className="flex gap-2 px-6 pb-6 pt-5">
        <button type="button" onClick={onClose} className="h-11 flex-1 rounded-2xl bg-slate-100 text-[13px] font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10">Annuler</button>
        <button type="button" onClick={onConfirm} className="h-11 flex-1 rounded-2xl bg-rose-500 text-[13px] font-bold text-white transition hover:bg-rose-600 active:scale-95">{confirmLabel}</button>
      </div>
    </DialogShell>
  );
}

/* =====================================================
   PETITS COMPOSANTS
===================================================== */
function KindTag({ r }) {
  const A = ACCENTS[r.accent];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-1 text-[10.5px] font-extrabold uppercase tracking-wide ${A.soft}`}>{r.kindLabel}</span>
  );
}

function TimeBar({ progress, indefinite, accent }) {
  const A = ACCENTS[accent];
  if (!progress && !indefinite) return null;
  if (!progress) return <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">Contrat sans date de fin</p>;
  const label = progress.notStarted ? `Démarre dans ${progress.daysUntil} j` : progress.finished ? "Période échue" : `${progress.daysLeft} j restants`;
  return (
    <div className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10">
        <div className={`h-full rounded-full bg-gradient-to-r ${A.grad} transition-all duration-700`} style={{ width: `${Math.max(progress.pct, 3)}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400 dark:text-slate-500">
        <span>{label}</span><span>{progress.pct}% écoulé</span>
      </div>
    </div>
  );
}

function Identity({ r, size = 44, lead }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative shrink-0">
        <Avatar name={r.avatarName} path={r.avatarPath} size={size} />
        {r.unread && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#131E47]" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          {lead}
          <Link to={r.href} className="min-w-0 truncate text-[14px] font-extrabold text-[#0B3445] transition after:absolute after:inset-0 after:content-[''] hover:text-[#0F9691] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#16B8B1] dark:text-white dark:hover:text-[#5EE0DA]">{r.name}</Link>
        </div>
        <p className="mt-0.5 truncate text-[12.5px] font-medium text-slate-600 dark:text-slate-300">{r.title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-400 dark:text-slate-500">
          <span className="truncate">{r.direction === "received" && "De "}{r.direction === "sent" && "À "}{r.company || "—"}</span>
        </p>
      </div>
    </div>
  );
}

function Period({ r }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden="true" className="h-8 w-0.5 shrink-0 rounded-full bg-[#16B8B1]/40" />
      <div className="min-w-0">
        <p className="truncate text-[12px] font-bold text-slate-700 dark:text-slate-200">{r.period}</p>
        <p className="truncate text-[11px] font-medium text-slate-400 dark:text-slate-500">{r.hint}</p>
      </div>
    </div>
  );
}

function Deadline({ r }) {
  if (!r.deadline) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${r.urgent ? "bg-rose-50 text-rose-500 dark:bg-rose-400/10 dark:text-rose-300" : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400"}`}>
      {r.deadline}
    </span>
  );
}

const variantOf = (r) => (r.kind === "received" || r.kind === "sent" ? "segments" : "dots");

/* Carte (vue "Cartes") */
function CollabCard({ r, actions, index = 0 }) {
  const A = ACCENTS[r.accent];
  return (
    <li style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }} className={`collab-item group relative flex flex-col overflow-hidden ${CARD} transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-26px_rgba(11,52,69,.5)]`}>
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${A.grad}`} />
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <KindTag r={r} />
        <div className="flex min-w-0 items-center gap-1.5">
          {r.unread && <span className="rounded-md bg-[#16B8B1]/12 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0F9691] dark:text-[#5EE0DA]">Nouveau</span>}
          <Deadline r={r} />
          {r.tag && <span className={`truncate text-[10.5px] font-bold ${A.text}`}>{r.tag}</span>}
          <span className="text-[10.5px] font-bold text-slate-300 dark:text-slate-600">#{r.id}</span>
        </div>
      </div>

      <div className="px-4 pt-3.5"><Identity r={r} /></div>

      <div className="px-4 pt-4">
        <Stepper steps={r.flow} index={r.flowIndex} failed={r.failed} accent={r.accent} variant={variantOf(r)} />
        <TimeBar progress={r.progress} indefinite={r.indefinite} accent={r.accent} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B3445]/8 px-4 py-3 dark:border-white/5">
        <Period r={r} />
        <StatusPill tone={r.tone}>{r.statusLabel}</StatusPill>
      </div>

      {actions.length > 0 && <div className="relative z-10 flex flex-wrap gap-2 px-4 pb-4">{actions}</div>}
    </li>
  );
}

/* Ligne compacte (vue "Liste") */
function CollabRow({ r, actions, index = 0 }) {
  const A = ACCENTS[r.accent];
  return (
  <li style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }} className={`collab-item group relative grid items-center gap-3 rounded-2xl bg-gradient-to-r from-[#EAF8FF]/80 to-white/80 py-3 pl-5 pr-4 ring-1 ring-white/90 transition hover:from-[#C9F3F5]/60 hover:to-white/90 dark:bg-[#102242]/60 dark:ring-white/10 dark:hover:bg-[#102242]/80 lg:gap-6 ${LIST_COLS}`}>
      <span aria-hidden="true" className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${A.line}`} />
      <Identity r={r} size={40} lead={<KindTag r={r} />} />
      <div className="min-w-0">
        <Stepper steps={r.flow} index={r.flowIndex} failed={r.failed} accent={r.accent} variant={variantOf(r)} />
        <TimeBar progress={r.progress} indefinite={r.indefinite} accent={r.accent} />
      </div>
      <Period r={r} />
      <div className="relative z-10 flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
        <div className="flex items-center gap-2"><Deadline r={r} /><StatusPill tone={r.tone}>{r.statusLabel}</StatusPill></div>
        {actions.length > 0 && <div className="flex flex-wrap items-center gap-2 lg:justify-end">{actions}</div>}
      </div>
    </li>
  );
}

function ColumnHeads() {
  return (
    <div className={`mb-2 hidden gap-6 px-5 text-[11px] font-bold text-slate-400 lg:grid ${LIST_COLS}`}>
      <span>Collaboration</span><span>Avancement</span><span>Période</span><span className="text-right">Statut</span>
    </div>
  );
}

function StageFilter({ stages, stage, setStage, countOf, total }) {
  const chip = (active) => `inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-[12px] font-bold transition active:scale-95 ${active ? "bg-white text-[#0B3445] shadow-sm ring-1 ring-[#16B8B1]/40 dark:bg-[#16B8B1]/15 dark:text-white" : "text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"}`;
  const count = (active) => `text-[11px] font-bold tabular-nums ${active ? "text-[#0F9691] dark:text-[#5EE0DA]" : "text-slate-400"}`;

  return (
    <div className="space-y-2.5">
      <div className="collab-scroll flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Filtrer par étape">
        <button type="button" onClick={() => setStage("all")} aria-pressed={stage === "all"} className={chip(stage === "all")}>Toutes<span className={count(stage === "all")}>{total}</span></button>
        {stages.map((s) => {
          const n = countOf(s.id); const active = stage === s.id;
          return (
            <button key={s.id} type="button" onClick={() => setStage(active ? "all" : s.id)} aria-pressed={active} className={chip(active)}>
              <span className={`h-2 w-2 rounded-full ${STAGE_COLORS[s.tone]}`} />{s.label}<span className={count(active)}>{n}</span>
            </button>
          );
        })}
      </div>
         {total > 0 && (
        <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-slate-200/50 dark:bg-white/10" aria-hidden="true">
          {stages.map((s) => {
            const n = countOf(s.id); if (!n) return null;
            // On force un dégradé vert peu importe l'étape
            return <span key={s.id} title={`${s.label} : ${n}`} className="bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] transition-all duration-700" style={{ width: `${(n / total) * 100}%` }} />;
          })}
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value, accent, onClick }) {
  const A = ACCENTS[accent];
  return (
    <button type="button" onClick={onClick} className={`${TILE} group relative flex items-center gap-3.5 overflow-hidden px-5 py-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_20px_36px_-22px_rgba(11,52,69,.5)] active:scale-[.98]`}>
      <span aria-hidden="true" className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${A.line}`} />
      <span className="text-[26px] font-extrabold leading-none tabular-nums text-[#0B3445] dark:text-white">{value}</span>
      <span className="min-w-0 truncate text-[12px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
    </button>
  );
}

function FocusStrip({ items }) {
  if (items.length === 0) return null;
  return (
    <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#A8EDE8]/45 via-white/70 to-white/60 py-3 pl-5 pr-3 ring-1 ring-[#16B8B1]/30 shadow-[0_16px_34px_-26px_rgba(15,150,145,.55)] dark:from-[#16B8B1]/15 dark:via-white/5 dark:to-transparent dark:ring-[#16B8B1]/25">
      <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-[#16B8B1]" />
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex shrink-0 items-center gap-3">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16B8B1] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#16B8B1]" />
          </span>
          <div>
            <h2 className="text-[13px] font-extrabold text-[#0B3445] dark:text-white">À traiter en priorité</h2>
            <p className="text-[11px] font-semibold text-[#0F9691] dark:text-[#5EE0DA]">{items.length} action{items.length > 1 ? "s" : ""} en attente</p>
          </div>
        </div>
        <div className="collab-scroll flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
          {items.slice(0, 8).map((it) => {
            const A = ACCENTS[it.accent];
            return (
              <Link key={it.key} to={it.href} className="group flex min-w-[250px] max-w-[330px] shrink-0 items-center gap-3 rounded-xl bg-white/85 px-3.5 py-2 ring-1 ring-white/90 transition hover:-translate-y-0.5 hover:ring-[#16B8B1]/50 dark:bg-[#131E47] dark:ring-white/10">
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[10.5px] font-extrabold uppercase tracking-wide ${A.text}`}>{it.label}</span>
                  <span className="block truncate text-[12px] font-semibold text-slate-700 dark:text-slate-200">{it.text}</span>
                  <span className="block truncate text-[10.5px] font-medium text-slate-400">{it.sub}</span>
                </span>
                <ArrowRight size={14} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SkeletonCards() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-3.5">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className={`${CARD} animate-pulse space-y-4 p-4`}>
          <div className="h-5 w-28 rounded-lg bg-slate-200/70 dark:bg-white/10" />
          <div className="flex items-center gap-3"><span className="h-11 w-11 rounded-2xl bg-slate-200/70 dark:bg-white/10" /><span className="flex-1 space-y-2"><span className="block h-3 w-3/4 rounded bg-slate-200/70 dark:bg-white/10" /><span className="block h-3 w-1/2 rounded bg-slate-100 dark:bg-white/5" /></span></div>
          <div className="h-7 rounded-lg bg-slate-100 dark:bg-white/5" />
        </div>
      ))}
    </div>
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
  const [uniPartners, setUniPartners] = useState([]);
  const [uniConventions, setUniConventions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const [stage, setStage] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [requestFilter, setRequestFilter] = useState("all");
  const [collapsed, setCollapsed] = useState({});

  const [notice, setNotice] = useState(null);
  const [confirmDecline, setConfirmDecline] = useState(null);
  const [confirmUniDecline, setConfirmUniDecline] = useState(null);
  const closeNotice = useCallback(() => setNotice(null), []);

  const [layout, setLayout] = useState("cards");
  const [grouped, setGrouped] = useState(!isStudent);
  const rawTab = params.get("tab") || "missions";
  const allowedTabs = isCompany ? ["missions", "received", "sent", "universities", "conventions"] : ["missions"];
  const tab = allowedTabs.includes(rawTab) ? rawTab : "missions";

  const changeTab = (id) => {
    setParams({ tab: id }, { replace: true });
    setStage("all"); setSearch(""); setContractFilter("all"); setRequestFilter("all"); setCollapsed({});
  };

  const goTo = (id, st = "all") => { changeTab(id); setStage(st); };

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const calls = [api.get("/missions")];
      if (isCompany) {
        calls.push(
          api.get("/proposals/received"), api.get("/proposals/sent"), api.get("/resource-requests?my=1"),
          api.get("/company/university-partnerships").catch((e) => { console.warn("university-partnerships :", e.response?.status); return null; }),
          api.get("/company/university-conventions").catch((e) => { console.warn("university-conventions :", e.response?.status); return null; })
        );
      }
      const [m, r, s, reqs, up, uc] = await Promise.all(calls);
      setMissions(asArray(m));
      if (isCompany) {
        setReceived(asArray(r)); setSent(asArray(s)); setMyRequests(asArray(reqs));
        setUniPartners(pick(up, "partnerships", "partners", "universities", "requests", "items"));
        setUniConventions(pick(uc, "conventions"));
      }
      setError(null);
    } catch (err) {
      console.error("Erreur collaborations:", err.response?.data || err.message);
      setError("Impossible de charger vos collaborations. Vérifiez votre connexion puis réessayez.");
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [isCompany]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => load(true), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const runAction = async (id, fn, message, type = "success", detail = "") => {
    setActionLoading(id);
    try {
      await fn();
      setNotice({ kind: "success", tone: type, title: message, text: detail });
      await load(true);
    } catch (err) {
      setNotice({ kind: "error", title: "Action impossible", text: err.response?.data?.message || "Erreur serveur" });
    } finally {
      setActionLoading(null);
    }
  };

  const acceptMission = (id) => runAction(id, () => api.post(`/missions/${id}/accept`), "Mission acceptée", "success", "Vous pouvez suivre son avancement dans vos collaborations.");
  const declineMission = (id) => setConfirmDecline(id);
  const confirmDeclineMission = () => {
    const id = confirmDecline; setConfirmDecline(null);
    runAction(id, () => api.post(`/missions/${id}/decline`), "Mission refusée", "info", "La mission a été retirée de votre liste d'attente.");
  };
  const updateStatus = (id, status) => runAction(id, () => api.patch(`/missions/${id}/status`, { status }), status === "active" ? "Mission démarrée" : "Mission terminée", "success", status === "active" ? "La collaboration est maintenant en cours." : "La collaboration est clôturée.");
  const acceptUniversity = (id) => runAction(id, () => api.put(`/company/university-partnerships/${id}`, { action: "accept" }), "Partenariat accepté", "success", "Vous pouvez désormais collaborer avec cette université.");
  const confirmDeclineUniversity = () => {
    const id = confirmUniDecline; setConfirmUniDecline(null);
    runAction(id, () => api.put(`/company/university-partnerships/${id}`, { action: "decline" }), "Invitation refusée", "info", "L'invitation de l'université a été refusée.");
  };

  const myProfileId = user?.professional_profile?.id || user?.professionalProfile?.id || user?.professional_profile_id;
  const myCompanyIds = (user?.companies || []).map((c) => Number(c.id));

  /* ---------- Missions ---------- */
  const missionRows = useMemo(() => missions.map((m) => {
    const cfg = MISSION_STATUS[m.status] || MISSION_STATUS.planned;
    const type = getContractType(m) ?? "other";
    const contract = CONTRACTS[type];
    const isEmployee = Boolean(myProfileId) && Number(m.professional_profile_id) === Number(myProfileId);
    const isSupplier = myCompanyIds.includes(Number(m.supplying_company_id));
    const isRequesting = myCompanyIds.includes(Number(m.requesting_company_id));
    const isDirectHire = !m.supplying_company_id;
    const talent = m.profile?.user?.name;
    const company = m.requesting_company?.name || m.supplying_company?.name || "";

    return {
      key: `m-${m.id}`, id: m.id, href: `/missions/${m.id}`, stage: m.status, type,
      kind: "mission", kindLabel: "Mission", accent: "teal",
      avatarName: isStudent ? company : (talent || company),
      avatarPath: isStudent ? (m.requesting_company?.logo_url || m.requesting_company?.logo_path || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.requesting_company?.name || "Entreprise")}&background=16B8B1&color=0B1F33&bold=true&size=128`) : (m.profile?.avatar_path || m.profile?.user?.avatar_path),
      name: isStudent ? (company || "Entreprise") : (talent || "Talent à confirmer"),
      title: getMissionTitle(m),
      company: isStudent ? (talent || "") : company,
      tag: contract?.label,
      period: `${fmt(m.start_at, { day: "2-digit", month: "short" })} → ${m.end_at ? fmt(m.end_at, FULL_DATE) : type === "permanent" ? "CDI" : "À définir"}`,
      hint: `${m.workload_percent ?? 100}% du temps`,
      tone: cfg.tone, statusLabel: m.status === "active" && contract ? activeLabel(type) : cfg.label,
      flow: MISSION_FLOW, flowIndex: MISSION_INDEX[m.status] ?? 0, failed: m.status === "cancelled",
      progress: ["planned", "active", "trial"].includes(m.status) ? computeProgress(m.start_at, m.end_at) : null,
      indefinite: m.status === "active" && type === "permanent" && !m.end_at,
      haystack: normalized([getMissionTitle(m), talent, company, m.id].join(" ")),
      flags: { isEmployee, isSupplier, isRequesting, isDirectHire }, status: m.status,
    };
  }), [missions, myProfileId, myCompanyIds.join(","), isStudent]);

  /* ---------- Propositions ---------- */
  const sentRows = useMemo(() => buildProposalRows(sent, "sent", "all"), [sent]);
  const receivedRows = useMemo(() => buildProposalRows(received, "received", requestFilter), [received, requestFilter]);

  /* ---------- Universités ---------- */
  const uniRows = useMemo(() => uniPartners.map((p) => {
    const uni = p.university || p.school || p.institution || (p.name ? p : {});
    const st = p.status || "pending";
    const fromUni = p.initiated_by === "university";
    return {
      key: `u-${p.id}`, id: p.id, href: universityPath(uni.id ?? p.university_id), stage: st,
      kind: "university", kindLabel: "Partenariat", accent: "teal",
      avatarName: uni.name || "Université", avatarPath: uni.logo_url || uni.logo_path, name: uni.name || "Université",
      title: p.message || (fromUni ? "Invitation de partenariat reçue" : "Demande de partenariat envoyée"),
      company: uni.city ? `Université · ${uni.city}` : "Université", direction: null, tag: null,
      period: st === "active" ? `Depuis le ${fmt(p.started_at || p.created_at, FULL_DATE)}` : `Reçue le ${fmt(p.created_at, FULL_DATE)}`,
      hint: fromUni ? "Invitation de l'université" : "Demande de votre entreprise", tone: UNI_TONE[st] || "slate",
      statusLabel: UNI_LABEL[st] || st, flow: UNI_FLOW, flowIndex: UNI_INDEX[st] ?? 0, failed: st === "declined",
      progress: null, indefinite: false, unread: st === "pending" && fromUni, deadline: null, urgent: false,
      haystack: normalized([uni.name, uni.city, p.message, p.id].join(" ")), status: st, fromUni,
    };
  }), [uniPartners]);

  /* ---------- Conventions ---------- */
  const convRows = useMemo(() => uniConventions.map((c) => {
    const st = c.status || "draft";
    const student = c.student?.full_name;
    const uni = c.university?.name;
    return {
      key: `c-${c.id}`, id: c.id, href: `/conventions/${c.id}`, stage: st,
      kind: "convention", kindLabel: "Convention", accent: "petrol",
      avatarName: student || "Étudiant", avatarPath: c.student?.avatar_url, name: student || "Étudiant",
      title: c.title, company: uni || "Université", direction: null, tag: CONVENTION_TYPES[c.type] || null,
      period: c.start_date ? `${fmt(c.start_date, { day: "2-digit", month: "short" })} → ${c.end_date ? fmt(c.end_date, FULL_DATE) : "À définir"}` : "Dates à définir",
      hint: c.started_at ? "Collaboration en cours" : "Non démarrée", tone: CONV_TONE[st] || "slate",
      statusLabel: CONV_LABEL[st] || st, flow: CONV_FLOW, flowIndex: CONV_INDEX[st] ?? 0, failed: false,
      progress: st === "archived" ? null : computeProgress(c.start_date, c.end_date), indefinite: false, unread: false,
      deadline: st === "to_sign" ? "Signature attendue" : null, urgent: false,
      haystack: normalized([c.title, student, uni, c.id].join(" ")), status: st,
    };
  }), [uniConventions]);

  /* ---------- Sélection de l'onglet ---------- */
  const rowsByTab = { missions: missionRows, received: receivedRows, sent: sentRows, universities: uniRows, conventions: convRows };
  const allRows = rowsByTab[tab] || [];
  const stages = tab === "missions" ? MISSION_STAGES : tab === "universities" ? UNI_STAGES : tab === "conventions" ? CONVENTION_STAGES : PROPOSAL_STAGES.filter((s) => tab !== "received" || s.id !== "draft");

  const baseRows = useMemo(() => {
    const q = normalized(search.trim());
    return allRows.filter((r) => {
      if (tab === "missions" && contractFilter !== "all" && r.type !== contractFilter) return false;
      return !q || r.haystack.includes(q);
    });
  }, [allRows, search, contractFilter, tab]);

  const visibleRows = useMemo(() => stage === "all" ? baseRows : baseRows.filter((r) => r.stage === stage), [baseRows, stage]);
  const countOf = (id) => baseRows.filter((r) => r.stage === id).length;
  const total = baseRows.length;

  const groups = useMemo(() => stages.map((s) => ({ stage: s, rows: visibleRows.filter((r) => r.stage === s.id) })).filter((g) => g.rows.length > 0), [stages, visibleRows]);

  /* ---------- À traiter en priorité ---------- */
  const focusItems = useMemo(() => {
    const items = [];
    missionRows.forEach((r) => {
      if (r.flags.isEmployee && r.status === "pending_employee") items.push({ key: r.key, href: r.href, kind: "mission", accent: "teal", label: "Réponse attendue", text: r.title, sub: r.statusLabel });
      else if (canStartMission(r.flags, r.status)) items.push({ key: r.key, href: r.href, kind: "mission", accent: "teal", label: "Prête à démarrer", text: r.title, sub: `${r.name} · ${r.statusLabel}` });
    });
    receivedRows.forEach((r) => { if (r.unread || r.urgent) items.push({ key: r.key, href: r.href, kind: "received", accent: "petrol", label: r.urgent ? "Expire bientôt" : "Nouvelle proposition", text: `${r.name} · ${r.company}`, sub: r.deadline || r.statusLabel }); });
    sentRows.forEach((r) => { if (r.urgent) items.push({ key: r.key, href: r.href, kind: "sent", accent: "petrol", label: "Expire bientôt", text: `${r.name} · ${r.company}`, sub: r.deadline || r.statusLabel }); });
    uniRows.forEach((r) => { if (r.unread) items.push({ key: r.key, href: "?tab=universities", kind: "university", accent: "teal", label: "Invitation université", text: r.name, sub: r.statusLabel }); });
    convRows.forEach((r) => { if (r.status === "to_sign") items.push({ key: r.key, href: r.href, kind: "convention", accent: "petrol", label: "Convention à signer", text: `${r.name} · ${r.company}`, sub: r.statusLabel }); });
    return items;
  }, [missionRows, receivedRows, sentRows, uniRows, convRows]);

  /* ---------- Indicateurs ---------- */
  const countBy = (rows, fn) => rows.filter(fn).length;
  const kpis = isCompany
    ? [
        { label: "Missions en cours", value: countBy(missionRows, (r) => r.status === "active"), accent: "teal", go: ["missions", "active"] },
        { label: "Propositions à traiter", value: countBy(receivedRows, (r) => ["sent", "viewed"].includes(r.status)), accent: "petrol", go: ["received", "all"] },
        { label: "Envoyées en attente", value: countBy(sentRows, (r) => ["sent", "viewed"].includes(r.status)), accent: "petrol", go: ["sent", "all"] },
        { label: "Conventions à signer", value: countBy(convRows, (r) => r.status === "to_sign"), accent: "petrol", go: ["conventions", "to_sign"] },
      ]
    : [
        { label: "Missions en cours", value: countBy(missionRows, (r) => r.status === "active"), accent: "teal", go: ["missions", "active"] },
        { label: "En attente de réponse", value: countBy(missionRows, (r) => r.status === "pending_employee"), accent: "teal", go: ["missions", "pending_employee"] },
        { label: "Terminées", value: countBy(missionRows, (r) => r.status === "completed"), accent: "petrol", go: ["missions", "completed"] },
      ];

  const tabsMeta = [
    { id: "missions", count: missionRows.length },
    ...(isCompany ? [
      { id: "received", count: receivedRows.length, alert: receivedRows.filter((r) => r.unread).length },
      { id: "sent", count: sentRows.length },
      { id: "universities", count: uniRows.length, alert: uniRows.filter((r) => r.unread).length },
      { id: "conventions", count: convRows.length, alert: convRows.filter((r) => r.status === "to_sign").length },
    ] : []),
  ];

  const resetFilters = () => { setSearch(""); setStage("all"); setContractFilter("all"); setRequestFilter("all"); };
  const hasFilters = search.trim() !== "" || stage !== "all" || contractFilter !== "all" || requestFilter !== "all";

  /* ---------- Actions par ligne ---------- */
  const actionBtn = "inline-flex h-8 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-bold transition active:scale-95 disabled:opacity-50";
  const ghostBtn = "bg-white/80 text-slate-600 ring-1 ring-slate-200/80 hover:bg-white dark:bg-white/5 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/10";

  const renderMissionActions = (r) => {
    if (isStudent) return [];
    const { isEmployee, isSupplier, isRequesting } = r.flags;
    const busy = actionLoading === r.id;
    const out = [];
    if (isEmployee && r.status === "pending_employee") {
      out.push(<button key="accept" type="button" disabled={busy} onClick={() => acceptMission(r.id)} className={`${actionBtn} ${BTN}`}>{busy && <Loader2 size={13} className="animate-spin" />}Accepter</button>);
      out.push(<button key="decline" type="button" disabled={busy} onClick={() => declineMission(r.id)} className={`${actionBtn} ${ghostBtn}`}>Refuser</button>);
    }
  if (canStartMission(r.flags, r.status)) {
if (canStartMission(r.flags, r.status)) {
  out.push(
    <button key="start" type="button" disabled={busy} onClick={() => updateStatus(r.id, "active")} className={`${actionBtn} bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_22px_-12px_rgba(22,184,177,0.9)] hover:brightness-95`}>
      {busy ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} fill="currentColor" />}
      Démarrer
    </button>
  );
}
}
  if ((isSupplier || isRequesting) && r.status === "active") {
  out.push(<button key="finish" type="button" disabled={busy} onClick={() => updateStatus(r.id, "completed")} className={`${actionBtn} bg-[#16B8B1]/10 text-[#0F9691] ring-1 ring-[#16B8B1]/30 hover:bg-[#16B8B1]/20`}>{busy && <Loader2 size={13} className="animate-spin" />}{r.type === "permanent" ? "Mettre fin" : "Terminer"}</button>);
}
    return out;
  };

  const renderUniversityActions = (r) => {
    if (r.status !== "pending" || !r.fromUni) return [];
    const busy = actionLoading === r.id;
    return [
      <button key="accept" type="button" disabled={busy} onClick={() => acceptUniversity(r.id)} className={`${actionBtn} ${BTN}`}>{busy && <Loader2 size={13} className="animate-spin" />}Accepter</button>,
      <button key="decline" type="button" disabled={busy} onClick={() => setConfirmUniDecline(r.id)} className={`${actionBtn} ${ghostBtn}`}>Refuser</button>,
    ];
  };

  const actionsOf = (r) => tab === "missions" ? renderMissionActions(r) : tab === "universities" ? renderUniversityActions(r) : [];

  const renderItems = (rows) => layout === "cards" ? (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-3.5">
      {rows.map((r, i) => <CollabCard key={r.key} r={r} actions={actionsOf(r)} index={i} />)}
    </ul>
  ) : (
    <ul className="space-y-2">
      {rows.map((r, i) => <CollabRow key={r.key} r={r} actions={actionsOf(r)} index={i} />)}
    </ul>
  );

  const pageStyles = (
    <style>{`
      @keyframes collabIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes collabFade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes collabPop { from { opacity: 0; transform: scale(.94) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      @keyframes collabRing { 0% { transform: scale(.7); opacity: .9; } 100% { transform: scale(1.5); opacity: 0; } }
      @keyframes collabCheck { from { stroke-dashoffset: 30; } to { stroke-dashoffset: 0; } }
      @keyframes collabTimer { from { transform: scaleX(1); } to { transform: scaleX(0); } }
      @keyframes collabTab { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
      .collab-scroll::-webkit-scrollbar { height: 4px; }
      .collab-scroll::-webkit-scrollbar-thumb { background: rgba(11,52,69,.18); border-radius: 20px; }
      .collab-view { animation: collabFade .25s ease both; }
      .collab-item { animation: collabIn .4s cubic-bezier(.2,.75,.25,1) both; }
      .collab-fade { animation: collabFade .2s ease both; }
      .collab-pop { animation: collabPop .3s cubic-bezier(.2,.8,.2,1) both; }
      .collab-ring { animation: collabRing 1.6s ease-out infinite; }
      .collab-check { stroke-dasharray: 30; stroke-dashoffset: 30; animation: collabCheck .5s .25s ease forwards; }
      .collab-timer { animation: collabTimer 3.2s linear forwards; }
      .collab-tab { animation: collabTab .35s cubic-bezier(.2,.75,.25,1) both; }
      @media (prefers-reduced-motion: reduce) {
        .collab-view, .collab-item, .collab-fade, .collab-pop, .collab-ring, .collab-timer, .collab-tab { animation: none; }
        .collab-check { animation: none; stroke-dashoffset: 0; }
      }
    `}</style>
  );

  /* ---------- Chargement initial ---------- */
  if (loading && missions.length === 0 && received.length === 0 && sent.length === 0 && uniPartners.length === 0) {
    return (
      <AppShell>
        {pageStyles}
        <main className="collab-root px-3 py-4 sm:px-5 lg:px-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className={`${TILE} h-[68px] animate-pulse`} />)}</div>
            <div className={`${GLASS} h-36 animate-pulse`} />
            <SkeletonCards />
          </div>
        </main>
      </AppShell>
    );
  }

  const subtitle = SUBTITLE[tab];
  const tabAccent = ACCENTS[TAB_META[tab].accent];

  return (
    <AppShell>
      {pageStyles}
      <main className="collab-root px-3 pb-10 pt-4 sm:px-5 lg:px-6">
        <div className="space-y-4">

          {/* ============ INDICATEURS ============ */}
          <section className={`grid grid-cols-2 gap-3 ${kpis.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`} aria-label="Vue d'ensemble">
            {kpis.map((k) => <Kpi key={k.label} label={k.label} value={k.value} accent={k.accent} onClick={() => goTo(...k.go)} />)}
          </section>

          <FocusStrip items={focusItems} />

          {error && (
            <div role="alert" className="flex flex-col justify-between gap-3 rounded-2xl bg-rose-50/90 px-4 py-3 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2"><AlertCircle size={15} />{error}</div>
              <button type="button" onClick={() => load()} className="self-start rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-transparent dark:ring-rose-400/20 sm:self-auto">Réessayer</button>
            </div>
          )}

          {/* ============ BARRE DE COMMANDE : ONGLETS + RECHERCHE + ÉTAPES ============ */}
          <section className={GLASS}>
            <div className="flex items-center border-b border-[#0B3445]/8 px-2 dark:border-white/5 sm:px-4">
              <nav className="collab-scroll flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto" aria-label="Sections des collaborations">
                {tabsMeta.map((item) => {
                  const meta = TAB_META[item.id];
                  const A = ACCENTS[meta.accent];
                  const active = tab === item.id;
                  return (
                    <button key={item.id} type="button" onClick={() => changeTab(item.id)} aria-current={active ? "page" : undefined} className={`relative inline-flex shrink-0 items-center gap-2 px-3 py-3.5 text-[13px] font-bold transition-colors ${active ? "text-[#0B3445] dark:text-white" : "text-slate-500 hover:text-[#0B3445] dark:text-slate-400 dark:hover:text-white"}`}>
                      {meta.label}
                      <span className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums transition ${active ? `${A.fill} text-white` : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-300"}`}>{item.count}</span>
                      {item.alert > 0 && <span className="absolute right-0.5 top-2.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#102242]" />}
                      {active && <span className={`collab-tab absolute inset-x-2 bottom-0 h-[3px] origin-left rounded-full bg-gradient-to-r ${A.grad}`} />}
                    </button>
                  );
                })}
              </nav>
              <button type="button" onClick={() => load(true)} disabled={refreshing} title="Actualiser" aria-label="Actualiser la liste" className="ml-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-white/80 hover:text-[#0F9691] active:scale-95 disabled:opacity-60 dark:text-slate-300 dark:hover:bg-white/10">
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              </button>
            </div>

            <div className="flex flex-col gap-3 px-3 pt-3.5 sm:px-5 lg:flex-row lg:items-center">
              <label className="relative block w-full lg:max-w-sm">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} type="search" aria-label="Rechercher une collaboration" placeholder={SEARCH_HINT[tab]} className={`${fieldCls} w-full pl-10 pr-3`} />
              </label>

              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                {tab === "received" && myRequests.length > 0 && (
                  <div className="relative">
                    <select value={requestFilter} onChange={(e) => setRequestFilter(e.target.value)} aria-label="Filtrer par demande" className={`${fieldCls} w-full appearance-none py-1 pl-3.5 pr-9 sm:w-[220px]`}>
                      <option value="all">Toutes les demandes</option>
                      {myRequests.map((req) => <option key={req.id} value={req.id}>{req.title}</option>)}
                    </select>
                    <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                )}

                {tab === "missions" && (
                  <div className="relative">
                    <select value={contractFilter} onChange={(e) => setContractFilter(e.target.value)} aria-label="Type de contrat" className={`${fieldCls} w-full appearance-none py-1 pl-3.5 pr-9 sm:w-[190px]`}>
                      {CONTRACT_FILTERS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                    <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                )}

                {hasFilters && (
                  <button type="button" onClick={resetFilters} title="Réinitialiser les filtres" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[12px] font-bold text-slate-500 transition hover:bg-white/80 hover:text-[#0F9691] dark:text-slate-300 dark:hover:bg-white/5">
                    Effacer
                  </button>
                )}

                <button type="button" onClick={() => setGrouped((g) => !g)} aria-pressed={grouped} title="Regrouper par étape" className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[12px] font-bold transition active:scale-95 ${grouped ? `${tabAccent.soft} ring-1 ${tabAccent.ring}` : "bg-white/70 text-slate-500 hover:text-slate-800 dark:bg-white/5 dark:text-slate-400"}`}>
                  Par étape
                </button>

                <div className="flex h-10 items-center gap-0.5 rounded-xl bg-white/60 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10" role="group" aria-label="Mode d'affichage">
  {[
    { id: "cards", label: "Cartes", icon: LayoutGrid },
    { id: "list", label: "Liste", icon: List }
  ].map((v) => {
    const active = layout === v.id;
    const Icon = v.icon;
    return (
      <button key={v.id} type="button" onClick={() => setLayout(v.id)} aria-pressed={active} title={v.label} className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-bold transition ${active ? "bg-white text-[#0B3445] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}>
        <Icon size={14} />
        {v.label}
      </button>
    );
  })}
</div>
              </div>
            </div>

            <div className="px-3 pb-3.5 pt-3 sm:px-5">
              <StageFilter stages={stages} stage={stage} setStage={setStage} countOf={countOf} total={total} />
            </div>
          </section>

          {/* ============ RÉSULTATS ============ */}
          <section>
            {visibleRows.length === 0 ? (
              <div className={`${GLASS} px-5 py-16 text-center`}>
                <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ring-8 ring-white/40 ${tabAccent.soft}`}><span className="h-3 w-3 rounded-full bg-current" /></span>
                <h3 className="mt-5 text-[15px] font-extrabold text-[#0B3445] dark:text-white">{hasFilters ? "Aucun résultat trouvé" : EMPTY_TEXT[tab][0]}</h3>
                <p className="mx-auto mt-2 max-w-sm text-[12.5px] font-medium leading-6 text-slate-500 dark:text-slate-400">{hasFilters ? "Aucun élément ne correspond à vos critères. Modifiez votre recherche ou réinitialisez les filtres." : EMPTY_TEXT[tab][1]}</p>
                {hasFilters && <button type="button" onClick={resetFilters} className={`mt-5 inline-flex h-10 items-center gap-2 rounded-2xl px-5 text-[12px] font-bold ${BTN}`}>Réinitialiser</button>}
              </div>
            ) : (
              <div key={`${layout}-${grouped}-${tab}`} className="collab-view">
                {layout === "list" && <ColumnHeads />}
                {grouped ? (
                  <div className="space-y-6">
                    {groups.map((g) => {
                      const isCollapsed = !!collapsed[g.stage.id];
                      return (
                        <div key={g.stage.id}>
                          <button type="button" onClick={() => setCollapsed((c) => ({ ...c, [g.stage.id]: !c[g.stage.id] }))} aria-expanded={!isCollapsed} className="group mb-3 flex w-full items-center gap-3 text-left">
                            <span className={`flex h-7 w-7 items-center justify-center rounded-lg border ${STAGE_LIGHT[g.stage.tone]}`}><span className={`h-2 w-2 rounded-full ${STAGE_COLORS[g.stage.tone]}`} /></span>
                            <span className="text-[13px] font-extrabold text-[#0B3445] dark:text-white">{g.stage.label}</span>
                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-500 ring-1 ring-white dark:bg-white/10 dark:ring-white/10">{g.rows.length}</span>
                            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-[#0B3445]/15 to-transparent dark:from-white/15" />
                            <ChevronDown size={16} className={`text-slate-400 transition-transform group-hover:text-[#0F9691] ${isCollapsed ? "-rotate-90" : ""}`} />
                          </button>
                          {!isCollapsed && renderItems(g.rows)}
                        </div>
                      );
                    })}
                  </div>
                ) : renderItems(visibleRows)}

                <div className="mt-5 flex items-center justify-between gap-3 px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-2"><span className="font-bold text-[#0B3445] dark:text-white">{visibleRows.length} résultat{visibleRows.length > 1 ? "s" : ""}</span><span className="hidden sm:inline">· {subtitle}</span></span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />Mise à jour automatique</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {confirmDecline !== null && <ConfirmDialog title="Refuser cette mission ?" text="Cette action est définitive : la mission ne pourra plus être acceptée ensuite." confirmLabel="Refuser la mission" onConfirm={confirmDeclineMission} onClose={() => setConfirmDecline(null)} />}
        {confirmUniDecline !== null && <ConfirmDialog title="Refuser cette invitation ?" text="L'université sera informée de votre refus." confirmLabel="Refuser l'invitation" onConfirm={confirmDeclineUniversity} onClose={() => setConfirmUniDecline(null)} />}
        {notice?.kind === "success" && <SuccessScreen title={notice.title} text={notice.text} tone={notice.tone} onClose={closeNotice} />}
        {notice?.kind === "error" && <ErrorDialog title={notice.title} text={notice.text} onClose={closeNotice} />}
      </main>
    </AppShell>
  );
}