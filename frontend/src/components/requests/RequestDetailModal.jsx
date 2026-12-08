import React, { useEffect, useState } from "react";
import {
  CheckCircle, MapPin, Building2, UserRound, CalendarDays, Banknote, FileText, Target, Send, Clock3,
  ClipboardList, Monitor, Users, MessageCircle, AlertCircle, LoaderCircle, Tags, Layers, Hourglass, Percent,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import CandidatesModal from "./CandidatesModal";
import ApplyToRequestModal from "./ApplyToRequestModal";
import SuccessOverlay from "./SuccessOverlay";
import ProposalsList from "./ProposalsList";
import useRequestProposals from "../../hooks/useRequestProposals";
import ProposeTalentModal from "../resource-sharing/ProposeTalentModal";
import {
  Avatar, BACKDROP, BTN_PRIMARY, BTN_SECONDARY, CARD, CloseButton, FONT, Fact, INK, INSET, LevelBars, MUTED, ModalHeader,
  PANEL, Pill, RequestStyle, Section, SUB, cx, fileUrl, useDialog,
} from "./RequestKit";

/* Emplacement : src/components/requests/RequestDetailModal.jsx
 * Détail d'une demande de ressource : en-tête d'identité, faits clés, description, compétences,
 * compatibilité, postes, échéance. Le propriétaire ouvre un second panneau (propositions / matching). */

/* ───────────────────────── Libellés ───────────────────────── */

const STATUS_LABELS = {
  draft: "Brouillon", published: "Publiée", paused: "En pause",
  closed: "Fermée", filled: "Pourvue", expired: "Expirée",
};

const STATUS_TONES = {
  draft: "slate", published: "teal", paused: "amber", closed: "rose", filled: "sky", expired: "slate",
};

const CONTRACT_LABELS = {
  stage: "Stage", alternance: "Alternance", emploi: "Emploi (CDI)",
  cdi: "CDI", mission: "Mission freelance",
};

const MISSION_TYPE_LABELS = {
  staffing: "Mise à disposition",
  punctual: "Mission ponctuelle",
  freelance: "Prestation freelance",
};

const LEVEL_LABEL = {
  beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert",
};

const LEVEL_STEPS = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

/* ───────────────────────── Utilitaires ───────────────────────── */

const formatDate = (date) => {
  if (!date) return "Non précisée";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Non précisée";
  return parsed.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};

const toTime = (date, fallback) => {
  if (!date) return fallback;
  const t = new Date(date).getTime();
  return Number.isNaN(t) ? fallback : t;
};

const periodsOverlap = (aStart, aEnd, bStart, bEnd) =>
  toTime(aStart, -Infinity) <= toTime(bEnd, Infinity) &&
  toTime(bStart, -Infinity) <= toTime(aEnd, Infinity);

const INACTIVE_MISSION_STATUSES = ["completed", "cancelled", "terminated", "ended"];

const clampScore = (score) => {
  const number = Number(score);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, number));
};

const safeParseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  }
  return [];
};

const getTagLabel = (tag) => {
  if (!tag) return "";
  if (typeof tag === "string") return tag;
  if (typeof tag === "object") return tag.name || tag.label || "";
  return String(tag);
};

function getMatchLevel(score) {
  if (score >= 90) return { color: "#16B8B1", label: "Excellente", description: "Votre profil correspond très fortement aux besoins." };
  if (score >= 75) return { color: "#0F9691", label: "Très bonne", description: "Votre profil présente une très bonne correspondance." };
  if (score >= 60) return { color: "#0F9691", label: "Bonne", description: "Plusieurs éléments de votre profil correspondent." };
  if (score >= 40) return { color: "#D97706", label: "Partielle", description: "Une partie des compétences correspond aux besoins." };
  if (score >= 20) return { color: "#EA580C", label: "Faible", description: "La correspondance avec les besoins reste limitée." };
  return { color: "#64748B", label: "Faible", description: "Peu d'éléments de correspondance ont été détectés." };
}

/* ───────────────────────── Briques locales ───────────────────────── */

function MatchCircle({ score, size = 84 }) {
  const safeScore = clampScore(score);
  const { color } = getMatchLevel(safeScore);
  const radius = size / 2 - 6;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safeScore / 100);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Compatibilité : ${safeScore} %`}>
      <svg className="-rotate-90" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" className="text-[#0B3445]/10 dark:text-white/10" strokeWidth="7" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 700ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-extrabold tracking-tight" style={{ color }}>{safeScore}%</span>
      </div>
    </div>
  );
}

function ActionButton({ children, onClick, variant = "primary", disabled = false, icon: Icon, className = "" }) {
  const variants = {
    primary: BTN_PRIMARY,
    success: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-[13px] font-extrabold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    secondary: BTN_SECONDARY,
  };
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cx(variants[variant], "disabled:cursor-not-allowed disabled:opacity-50", className)}>
      {Icon && <Icon size={15} strokeWidth={2.1} />}
      {children}
    </button>
  );
}

/* Petite fenêtre centrée (chargement / erreur) */
function CenteredCard({ children, onClose }) {
  return (
    <div className={cx(FONT, "fixed inset-0 z-[60] flex items-center justify-center p-4")} onClick={onClose}>
      <RequestStyle />
      <div className={cx("rq-fade absolute inset-0", BACKDROP)} />
      <div className={cx("rq-pop relative w-full max-w-sm rounded-[28px] p-7", PANEL)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────── Composant principal ───────────────────────── */

export default function RequestDetailModal({ requestId, onClose, autoOpenCandidates = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showRightPanel, setShowRightPanel] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState("proposals");

  const {
    received: receivedProposals,
    sent: sentProposals,
    byProfile: proposalsByProfile,
    loading: proposalsLoading,
    reload: reloadProposals,
  } = useRequestProposals(requestId);

  const [showApply, setShowApply] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [checkingApplied, setCheckingApplied] = useState(true);

  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successTitle, setSuccessTitle] = useState("Candidature envoyée");
  const [showProposeEmployee, setShowProposeEmployee] = useState(false);
  const [myCompanies, setMyCompanies] = useState([]);

  const [conflictMission, setConflictMission] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  /* Focus clavier + retour du focus au déclencheur (Échap et scroll restent gérés ci-dessous) */
  const dialogRef = useDialog({ escape: false, lockScroll: false, active: !loading && !error && !!request });

  /* ── Entreprises de l'utilisateur ── */
  useEffect(() => {
    if (!user || !(user.role === "company" || user.role === "entreprise")) return;
    api.get("/companies/my/all")
      .then((r) => setMyCompanies(Array.isArray(r.data) ? r.data : r.data?.data || []))
      .catch(() => setMyCompanies([]));
  }, [user]);

  /* ── Chargement de la demande ── */
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setRequest(null);
    setAlreadyApplied(false);
    setCheckingApplied(true);

    api.get(`/resource-requests/${requestId}`)
      .then((res) => { if (active) setRequest(res.data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 404) setError("not_found");
        else if (err.response?.status === 403) setError("forbidden");
        else setError("error");
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [requestId]);

  /* ── Candidature déjà envoyée ? ── */
  useEffect(() => {
    if (!request || !user) { setCheckingApplied(false); return; }
    let active = true;
    setCheckingApplied(true);

    api.get("/proposals/sent")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const applied = list.some(
          (proposal) =>
            String(proposal.resource_request_id) === String(request.id) &&
            ["sent", "viewed", "accepted", "pending"].includes(String(proposal.status || "").toLowerCase())
        );
        setAlreadyApplied(applied);
      })
      .catch(() => { if (active) setAlreadyApplied(false); })
      .finally(() => { if (active) setCheckingApplied(false); });

    return () => { active = false; };
  }, [request, user]);

  /* ── Conflit de mission ── */
  useEffect(() => {
    const isTalent = user?.role === "employee" || user?.role === "student";
    if (!request || !isTalent || !request.start_at) {
      setConflictMission(null);
      return;
    }
    let active = true;

    api.get("/missions")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const conflict = list.find(
          (m) =>
            !INACTIVE_MISSION_STATUSES.includes(String(m.status || "").toLowerCase()) &&
            periodsOverlap(m.start_at, m.end_at, request.start_at, request.end_at)
        );
        setConflictMission(conflict || null);
      })
      .catch(() => { if (active) setConflictMission(null); });

    return () => { active = false; };
  }, [request, user]);

  /* ── Ouverture auto du panneau propositions ── */
  useEffect(() => {
    if (!request || !user) return;
    const isOwner =
      user.id === request.created_by ||
      (user.role === "company" && user.companies?.some((company) => company.id === request.company_id));
    if (autoOpenCandidates && isOwner) {
      setShowRightPanel(true);
      setRightPanelTab("proposals");
    }
  }, [request, user, autoOpenCandidates]);

  /* ── Échap (par couches) + blocage du scroll ── */
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || showSuccessOverlay) return;
      if (showRightPanel) setShowRightPanel(false);
      else if (showApply) setShowApply(false);
      else onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, showRightPanel, showApply, showSuccessOverlay]);

  const handleDiscuss = () => {
    const ownerId = request?.author?.id || request?.created_by;
    if (!ownerId) return;
    onClose();
    setTimeout(() => { navigate(`/messages?to=${ownerId}`); }, 50);
  };

  const handleApplySuccess = () => {
    setShowApply(false);
    setAlreadyApplied(true);
    setSuccessTitle(alreadyApplied ? "Candidature déjà envoyée" : "Candidature envoyée");
    setShowSuccessOverlay(true);
  };

  /* ───────────── États chargement / erreur ───────────── */

  if (loading) {
    return (
      <CenteredCard>
        <div className="text-center" role="status">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] ring-1 ring-white/90">
            <LoaderCircle size={26} className="animate-spin text-[#0F9691]" />
          </div>
          <p className={cx("mt-4 text-sm font-extrabold", INK)}>Chargement de la demande</p>
          <p className={cx("mt-1 text-xs font-medium", MUTED)}>Quelques instants…</p>
        </div>
      </CenteredCard>
    );
  }

  if (error || !request) {
    const forbidden = error === "forbidden";
    const notFound = error === "not_found";
    return (
      <CenteredCard onClose={onClose}>
        <div role="alert">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
            <AlertCircle size={22} />
          </div>
          <h2 className={cx("mt-4 text-lg font-extrabold", INK)}>
            {forbidden ? "Accès refusé" : notFound ? "Demande introuvable" : "Impossible de charger la demande"}
          </h2>
          <p className={cx("mt-2 text-sm font-medium leading-6", SUB)}>
            {forbidden
              ? "Vous ne disposez pas des autorisations nécessaires."
              : notFound
              ? "Cette demande n'existe plus ou n'est plus disponible."
              : "Une erreur est survenue. Veuillez réessayer."}
          </p>
          <ActionButton onClick={onClose} className="mt-6 w-full">Fermer</ActionButton>
        </div>
      </CenteredCard>
    );
  }

  /* ───────────── Données dérivées ───────────── */

  const isOwner =
    user?.id === request.created_by ||
    (user?.role === "company" && user?.companies?.some((company) => company.id === request.company_id));

  const isCompanyRole = user?.role === "company" || user?.role === "entreprise";
  const isTalentRole = user?.role === "employee" || user?.role === "student";
  const isTalentRequest = request.author_type === "talent";

  const isCDI =
    request.contract_type === "emploi" ||
    request.contract_type === "cdi" ||
    request.contract_type === "CDI" ||
    (request.contract_type && String(request.contract_type).toLowerCase().includes("emploi")) ||
    (!request.end_at && request.start_at);

  const canSeeRightPanel = isOwner && !isTalentRequest && isCompanyRole;
  const canApply = !isOwner && isTalentRole && !isTalentRequest;
  const canProposeTalent = !isOwner && isCompanyRole && isTalentRequest;
  const canProposeEmployee = !isOwner && isCompanyRole && !isTalentRequest && myCompanies.length > 0;

  const isExpiringSoon =
    request.days_until_expiry != null &&
    request.days_until_expiry <= 7 &&
    request.days_until_expiry >= 0 &&
    request.display_status === "published";

  const tagsList = safeParseArray(request.tags);
  const skillsList = Array.isArray(request.skills) ? request.skills : [];

  const rawMatchScore = request.match_score;
  const hasMatchScore =
    rawMatchScore !== null && rawMatchScore !== undefined && rawMatchScore !== "" && Number.isFinite(Number(rawMatchScore));
  const matchScore = hasMatchScore ? clampScore(rawMatchScore) : null;
  const showMatch = hasMatchScore && matchScore > 0 && (isTalentRole || isCompanyRole);
  const matchLevel = showMatch ? getMatchLevel(matchScore) : null;

  const matchedSkills = request.matched_skills ?? null;
  const skillsText =
    matchedSkills !== null && skillsList.length > 0
      ? `${matchedSkills} compétence${Number(matchedSkills) > 1 ? "s" : ""} sur ${skillsList.length} correspondent`
      : null;

  const totalPositions = Number(request.positions_count) || 1;
  const remainingPositions =
    request.remaining_positions !== undefined && request.remaining_positions !== null
      ? Number(request.remaining_positions)
      : null;
  const filledPct =
    remainingPositions !== null ? Math.min(100, Math.max(0, ((totalPositions - remainingPositions) / totalPositions) * 100)) : 0;

  const hasBudget = request.budget_min != null && request.budget_max != null;

  const contractLabel =
    CONTRACT_LABELS[request.contract_type] ||
    MISSION_TYPE_LABELS[request.mission_type] ||
    request.contract_type ||
    request.mission_type ||
    "Non précisé";

  const workloadLabel = request.workload_percent != null ? `${request.workload_percent} %` : "Non précisée";
  const periodLabel = `${formatDate(request.start_at)} → ${isCDI ? "Indéterminée" : formatDate(request.end_at)}`;

  const description = request.description || "";
  const shouldTruncate = description.length > 320;
  const displayedDescription = isExpanded || !shouldTruncate ? description : `${description.slice(0, 320)}…`;

  const authorName = isTalentRequest ? request.author?.name : request.company?.name;
  const heroImage = isTalentRequest
    ? request.author?.professional_profile?.avatar_path || request.author?.avatar_path
    : request.company?.logo_path;

  const maxWidth = showRightPanel ? "max-w-[1320px]" : "max-w-6xl";

  const helperText = canSeeRightPanel
    ? "Consultez les propositions reçues ou proposez de nouveaux talents."
    : canApply && alreadyApplied
    ? "Votre candidature a déjà été envoyée."
    : canApply && !conflictMission
    ? "Envoyez votre candidature pour manifester votre intérêt."
    : canProposeTalent
    ? "Proposez une offre adaptée à ce profil."
    : canProposeEmployee
    ? "Proposez l'un de vos salariés pour cette demande."
    : !isOwner && !isTalentRequest
    ? "Contactez l'auteur de la demande."
    : "";

  const panelTabs = [
    { key: "proposals", label: `Propositions (${receivedProposals.length})` },
    { key: "matching", label: "Matching" },
  ];

  const mobileTab = (active) =>
    cx("flex-1 border-b-2 px-4 py-3 text-sm font-extrabold transition",
      active ? "border-[#16B8B1] text-[#0F9691]" : "border-transparent text-[#0B3445]/50 hover:text-[#0B3445]");

  /* ───────────── Rendu ───────────── */

  return (
    <>
      <div
        className={cx(FONT, "fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-detail-title"
      >
        <RequestStyle />
        <button type="button" aria-label="Fermer la fenêtre" onClick={onClose} className={cx("rq-fade absolute inset-0 h-full w-full cursor-default", BACKDROP)} />

        <div className={cx("relative z-10 flex w-full items-stretch justify-center gap-4", maxWidth)}>
          {/* ═════════ PANNEAU PRINCIPAL ═════════ */}
          <div
            ref={dialogRef}
            tabIndex={-1}
            className={cx(
              "rq-pop flex max-h-[94dvh] min-h-0 flex-col overflow-hidden rounded-t-[30px] outline-none sm:rounded-[30px]",
              PANEL,
              showRightPanel ? "hidden w-full lg:flex lg:w-1/2" : "w-full"
            )}
          >
            {/* ── EN-TÊTE : identité, statut, titre, lieu ── */}
            <ModalHeader
              eyebrow={isTalentRequest ? "Profil de talent" : "Besoin en ressources"}
              title={request.title || "Demande de ressource"}
              titleId="request-detail-title"
              onClose={onClose}
              lead={
                <Avatar
                  src={fileUrl(heroImage)}
                  name={authorName || ""}
                  size={56}
                  fit={isTalentRequest ? "cover" : "contain"}
                  icon={isTalentRequest ? UserRound : Building2}
                  className="ring-1 ring-white/90 shadow-sm"
                />
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                {authorName && <span className={cx("mr-1 text-[13px] font-extrabold", INK)}>{authorName}</span>}
                <Pill tone={STATUS_TONES[request.display_status] || "slate"} dot>
                  {STATUS_LABELS[request.display_status] || "Statut inconnu"}
                </Pill>
                {request.urgency === "urgent" && <Pill tone="amber" dot>Urgent</Pill>}
                {isExpiringSoon && (
                  <Pill tone="amber">
                    <Clock3 size={12} />
                    {request.days_until_expiry === 0 ? "Dernier jour" : `${request.days_until_expiry} j restants`}
                  </Pill>
                )}
                {alreadyApplied && <Pill tone="emerald"><CheckCircle size={12} /> Candidature envoyée</Pill>}
                {(request.city || request.country) && (
                  <Pill tone="slate"><MapPin size={12} className="text-[#16B8B1]" />{[request.city, request.country].filter(Boolean).join(", ")}</Pill>
                )}
                {request.remote && <Pill tone="slate"><Monitor size={12} className="text-[#16B8B1]" />Télétravail possible</Pill>}
                <Pill tone="slate">
                  {isTalentRequest ? <UserRound size={12} className="text-[#16B8B1]" /> : <Building2 size={12} className="text-[#16B8B1]" />}
                  {isTalentRequest ? "Demande de talent" : "Demande d'entreprise"}
                </Pill>
              </div>
            </ModalHeader>

            {/* ── CORPS (défile) ── */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-4 p-4 sm:p-7">
                {/* Faits clés : une seule bande, la rémunération en tête */}
                <div className={cx(CARD, "grid grid-cols-2 divide-[#0B3445]/[0.07] sm:grid-cols-4 sm:divide-x dark:divide-white/10")}>
                  <Fact
                    icon={Banknote}
                    label="Rémunération"
                    highlight={hasBudget}
                    value={hasBudget ? `${request.budget_min} – ${request.budget_max} € / jour` : "Non précisée"}
                  />
                  <Fact icon={ClipboardList} label="Contrat" value={contractLabel} />
                  <Fact icon={CalendarDays} label="Période" value={periodLabel} />
                  <Fact icon={Percent} label="Charge" value={workloadLabel} />
                </div>

                {canApply && !alreadyApplied && conflictMission && (
                  <div role="alert" className="flex items-start gap-3 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <p className="font-bold leading-5">
                      Vous avez déjà une mission en cours sur cette période
                      {conflictMission.end_at ? ` (jusqu'au ${formatDate(conflictMission.end_at)})` : " (sans date de fin)"}.
                    </p>
                  </div>
                )}

                <div className={cx("grid grid-cols-1 gap-4", showRightPanel ? "" : "lg:grid-cols-[minmax(0,1fr)_310px]")}>
                  {/* Colonne principale */}
                  <div className="min-w-0 space-y-4">
                    {description && (
                      <Section icon={FileText} title="Description">
                        <p className={cx("whitespace-pre-line break-words text-[13.5px] font-medium leading-7", SUB)}>{displayedDescription}</p>
                        {shouldTruncate && (
                          <button type="button" onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded} className="mt-2 text-xs font-extrabold text-[#0F9691] hover:underline dark:text-[#5EE0DA]">
                            {isExpanded ? "Voir moins" : "Lire la suite"}
                          </button>
                        )}
                      </Section>
                    )}

                    {skillsList.length > 0 && (
                      <Section
                        icon={Layers}
                        title="Compétences requises"
                        aside={<span className="rounded-full bg-[#16B8B1]/10 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0F9691] dark:text-[#5EE0DA]">{skillsList.length}</span>}
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {skillsList.map((skill, index) => (
                            <div key={skill.id ?? `${skill.name}-${index}`} className={cx(INSET, "px-3.5 py-3")}>
                              <p className={cx("break-words text-[13px] font-extrabold", INK)}>{skill.name}</p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <LevelBars steps={LEVEL_STEPS[skill.pivot?.min_level] || 2} />
                                <span className={cx("text-[11px] font-semibold", MUTED)}>{LEVEL_LABEL[skill.pivot?.min_level] || "Intermédiaire"}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Section>
                    )}

                    {tagsList.length > 0 && (
                      <Section icon={Tags} title="Mots-clés">
                        <div className="flex flex-wrap gap-2">
                          {tagsList.map((tag, index) => {
                            const label = getTagLabel(tag);
                            if (!label) return null;
                            return <Pill key={`${label}-${index}`} tone="teal">{label}</Pill>;
                          })}
                        </div>
                      </Section>
                    )}
                  </div>

                  {/* Colonne latérale : compatibilité, postes, échéance */}
                  <aside className="min-w-0 space-y-4">
                    {showMatch && (
                      <Section icon={Target} title="Compatibilité">
                        <div className="flex items-center gap-4">
                          <MatchCircle score={matchScore} />
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold" style={{ color: matchLevel.color }}>{matchLevel.label}</p>
                            <p className={cx("mt-1 text-xs font-medium leading-5", SUB)}>{matchLevel.description}</p>
                          </div>
                        </div>
                        {skillsText && <p className={cx(INSET, "mt-4 px-3 py-2 text-xs font-bold", SUB)}>{skillsText}</p>}
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10" role="progressbar" aria-valuenow={matchScore} aria-valuemin={0} aria-valuemax={100}>
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${matchScore}%`, backgroundColor: matchLevel.color }} />
                        </div>
                      </Section>
                    )}

                    <Section icon={Users} title="Postes disponibles">
                      <div className="flex items-end justify-between gap-3">
                        <p className={cx("text-3xl font-extrabold leading-none tracking-tight tabular-nums", INK)}>
                          {remainingPositions !== null ? remainingPositions : totalPositions}
                          {remainingPositions !== null && <span className={cx("text-sm font-bold", MUTED)}> / {totalPositions}</span>}
                        </p>
                        {remainingPositions !== null && (
                          <span className={cx("text-[11px] font-semibold", MUTED)}>
                            {totalPositions - remainingPositions} pourvu{totalPositions - remainingPositions > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      {remainingPositions !== null && (
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                          <div className="h-full rounded-full bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] transition-all duration-700" style={{ width: `${filledPct}%` }} />
                        </div>
                      )}
                    </Section>

                    {request.expires_at && (
                      <Section icon={Hourglass} title="Réponse avant le">
                        <div className="flex items-center justify-between gap-3">
                          <p className={cx("text-[15px] font-extrabold", isExpiringSoon ? "text-amber-600 dark:text-amber-400" : INK)}>{formatDate(request.expires_at)}</p>
                          {isExpiringSoon && (
                            <Pill tone="amber">{request.days_until_expiry === 0 ? "Dernier jour" : `J-${request.days_until_expiry}`}</Pill>
                          )}
                        </div>
                      </Section>
                    )}
                  </aside>
                </div>
              </div>
            </div>

            {/* ── BARRE D'ACTIONS ── */}
            <footer className="flex shrink-0 flex-col gap-3 border-t border-[#0B3445]/[0.07] bg-white/60 px-5 py-3.5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-7 dark:border-white/10 dark:bg-white/[0.03]">
              <p className={cx("text-xs font-medium leading-5", SUB)}>
                <span className={cx("font-extrabold", INK)}>{isOwner ? "Gestion de la demande" : "Vous êtes intéressé ?"}</span>
                {helperText && <span className="block sm:inline"> {helperText}</span>}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {!isOwner && !isTalentRequest && (
                  <ActionButton onClick={handleDiscuss} icon={MessageCircle} variant="secondary">Discuter</ActionButton>
                )}
                {canSeeRightPanel && !showRightPanel && (
                  <ActionButton onClick={() => { setRightPanelTab("proposals"); setShowRightPanel(true); }} icon={Users}>
                    Voir les propositions{receivedProposals.length > 0 ? ` (${receivedProposals.length})` : ""}
                  </ActionButton>
                )}
                {canApply && !alreadyApplied && (
                  <ActionButton onClick={() => setShowApply(true)} disabled={checkingApplied || !!conflictMission} icon={Send}>
                    Proposer ma candidature
                  </ActionButton>
                )}
                {canApply && alreadyApplied && (
                  <ActionButton variant="success" icon={CheckCircle} onClick={() => { onClose(); setTimeout(() => { navigate("/my-activity?tab=profile"); }, 50); }}>
                    Candidature envoyée
                  </ActionButton>
                )}
                {canProposeTalent && <ActionButton onClick={() => setShowApply(true)} icon={Send}>Proposer une offre</ActionButton>}
                {canProposeEmployee && <ActionButton onClick={() => setShowProposeEmployee(true)} icon={Users}>Proposer un salarié</ActionButton>}
              </div>
            </footer>
          </div>

          {/* ═════════ PANNEAU DROIT (bureau) ═════════ */}
          {showRightPanel && canSeeRightPanel && (
            <div className={cx("rq-pop hidden max-h-[94dvh] w-full flex-col overflow-hidden rounded-[30px] lg:flex lg:w-1/2", PANEL)}>
              <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-[#0B3445]/[0.07] px-4 py-3 dark:border-white/10">
                <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-14 h-32 w-60 rounded-full bg-gradient-to-r from-[#A8EDE8]/70 to-[#BBDFFF]/50 blur-3xl" />
                <div role="tablist" className="relative inline-flex gap-1 rounded-2xl bg-white/70 p-1.5 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
                  {panelTabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === t.key}
                      onClick={() => setRightPanelTab(t.key)}
                      className={cx(
                        "rounded-xl px-4 py-2 text-[13px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
                        rightPanelTab === t.key
                          ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)]"
                          : "text-[#0B3445]/60 hover:bg-white/80 hover:text-[#0F9691] dark:text-slate-400"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <CloseButton onClick={() => setShowRightPanel(false)} label="Fermer le panneau" className="relative" />
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto bg-[#F2F7FA]/50 p-4 sm:p-5 dark:bg-transparent">
                {rightPanelTab === "proposals" ? (
                  <ProposalsList received={receivedProposals} sent={sentProposals} loading={proposalsLoading} />
                ) : (
                  <CandidatesModal
                    requestId={request.id}
                    requestTitle={request.title}
                    onClose={() => setShowRightPanel(false)}
                    relations={proposalsByProfile}
                    onChanged={reloadProposals}
                    embedded
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* ═════════ PANNEAU DROIT (mobile) ═════════ */}
        {showRightPanel && canSeeRightPanel && (
          <div className="fixed inset-0 z-[55] overflow-y-auto bg-white/95 backdrop-blur-xl lg:hidden dark:bg-[#0B2234]/95">
            <div className="sticky top-0 z-10 flex items-center border-b border-[#0B3445]/[0.07] bg-white/90 px-4 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#0B2234]/90">
              <button type="button" onClick={() => setRightPanelTab("proposals")} className={mobileTab(rightPanelTab === "proposals")}>
                Propositions ({receivedProposals.length})
              </button>
              <button type="button" onClick={() => setRightPanelTab("matching")} className={mobileTab(rightPanelTab === "matching")}>
                Matching
              </button>
              <CloseButton onClick={() => setShowRightPanel(false)} label="Fermer le panneau" className="ml-2" />
            </div>

            {rightPanelTab === "proposals" ? (
              <div className="p-5">
                <ProposalsList received={receivedProposals} sent={sentProposals} loading={proposalsLoading} />
              </div>
            ) : (
              <CandidatesModal
                requestId={request.id}
                requestTitle={request.title}
                onClose={() => setShowRightPanel(false)}
                relations={proposalsByProfile}
                onChanged={reloadProposals}
              />
            )}
          </div>
        )}

        {showApply && (
          <ApplyToRequestModal request={request} onClose={() => setShowApply(false)} onSuccess={handleApplySuccess} />
        )}
        {showProposeEmployee && (
          <div className="relative z-[70]">
            <ProposeTalentModal
              myCompanies={myCompanies}
              targetCompany={request.company}
              resourceRequest={request}
              onClose={() => setShowProposeEmployee(false)}
              onSaved={() => {
                setShowProposeEmployee(false);
                setAlreadyApplied(true);
                setSuccessTitle("Proposition envoyée");
                setShowSuccessOverlay(true);
              }}
            />
          </div>
        )}
      </div>

      {showSuccessOverlay && (
        <SuccessOverlay
          title={successTitle}
          subtitle={`Transmise à ${request.author?.name || request.company?.name || "l'utilisateur"}. Vous serez notifié dès sa consultation.`}
          duration={2600}
          onComplete={() => {
            setShowSuccessOverlay(false);
            onClose();
          }}
        />
      )}
    </>
  );
}
