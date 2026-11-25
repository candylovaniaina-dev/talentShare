import React, { useEffect, useState } from "react";
import {
  X, CheckCircle, MapPin, Building2, UserRound, CalendarDays,
  Banknote, FileText, Target, Send, Clock3, BriefcaseBusiness,
  Monitor, Users, MessageCircle, AlertCircle, LoaderCircle, Tags,
  Layers, Hourglass, Percent,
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

const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
const fileUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`);

/* ───────────────────────── Libellés ───────────────────────── */

const STATUS_LABELS = {
  draft: "Brouillon", published: "Publiée", paused: "En pause",
  closed: "Fermée", filled: "Pourvue", expired: "Expirée",
};

const STATUS_STYLES = {
  draft: "bg-white/15 text-white",
  published: "bg-[#16B8B1]/20 text-[#7CF0EA]",
  paused: "bg-amber-400/20 text-amber-200",
  closed: "bg-rose-400/20 text-rose-200",
  filled: "bg-sky-400/20 text-sky-200",
  expired: "bg-white/15 text-white/70",
};

const STATUS_DOT = {
  draft: "bg-white/70",
  published: "bg-[#16B8B1]",
  paused: "bg-amber-300",
  closed: "bg-rose-300",
  filled: "bg-sky-300",
  expired: "bg-white/50",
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

/* ───────────────────────── Briques UI ───────────────────────── */

function Card({ children, className = "", ...props }) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#0F2536] ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

function SectionTitle({ icon: Icon, title, aside }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F8F7] text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
            <Icon size={16} strokeWidth={2} />
          </span>
        )}
        <h2 className="text-sm font-bold tracking-tight text-[#0B1F33] dark:text-white">{title}</h2>
      </div>
      {aside}
    </div>
  );
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-4 py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F8F7] text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
        <Icon size={16} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="truncate text-[13px] font-bold text-[#0B1F33] dark:text-white">{value ?? "Non précisé"}</p>
      </div>
    </div>
  );
}

function Pill({ children, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${className}`}>
      {children}
    </span>
  );
}

function LevelBars({ level }) {
  const steps = LEVEL_STEPS[level] || 2;
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`h-1.5 w-4 rounded-full ${i <= steps ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10"}`}
        />
      ))}
    </span>
  );
}

function MatchCircle({ score, size = 84 }) {
  const safeScore = clampScore(score);
  const { color } = getMatchLevel(safeScore);
  const radius = size / 2 - 6;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safeScore / 100);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Compatibilité : ${safeScore} %`}
    >
      <svg className="-rotate-90" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" className="text-slate-100 dark:text-white/10" strokeWidth="7" />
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
    primary:
      "bg-[#0B1F33] text-white hover:bg-[#123A50] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#36D0C8]",
    success:
      "bg-[#16B8B1] text-[#0B1F33] hover:bg-[#0F9691] hover:text-white",
    secondary:
      "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/5",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {Icon && <Icon size={15} strokeWidth={2} />}
      {children}
    </button>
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

  /* ── Échap + blocage du scroll ── */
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
      <div className={`${FONT} fixed inset-0 z-[60] flex items-center justify-center bg-[#0B1F33]/60 p-4 backdrop-blur-sm`}>
        <div className="w-full max-w-xs rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-2xl dark:border-white/10 dark:bg-[#0F2536]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F8F7] dark:bg-[#16B8B1]/10">
            <LoaderCircle size={26} className="animate-spin text-[#16B8B1]" />
          </div>
          <p className="mt-4 text-sm font-bold text-[#0B1F33] dark:text-white">Chargement de la demande</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Quelques instants…</p>
        </div>
      </div>
    );
  }

  if (error || !request) {
    const forbidden = error === "forbidden";
    const notFound = error === "not_found";
    return (
      <div
        className={`${FONT} fixed inset-0 z-[60] flex items-center justify-center bg-[#0B1F33]/60 p-4 backdrop-blur-sm`}
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-white/10 dark:bg-[#0F2536]"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <AlertCircle size={22} />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#0B1F33] dark:text-white">
            {forbidden ? "Accès refusé" : notFound ? "Demande introuvable" : "Impossible de charger la demande"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {forbidden
              ? "Vous ne disposez pas des autorisations nécessaires."
              : notFound
              ? "Cette demande n'existe plus ou n'est plus disponible."
              : "Une erreur est survenue. Veuillez réessayer."}
          </p>
          <ActionButton onClick={onClose} className="mt-6 w-full">Fermer</ActionButton>
        </div>
      </div>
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

  const workloadLabel =
    request.workload_percent != null ? `${request.workload_percent} %` : "Non précisée";

  const description = request.description || "";
  const shouldTruncate = description.length > 320;
  const displayedDescription = isExpanded || !shouldTruncate ? description : `${description.slice(0, 320)}…`;

  const authorName = isTalentRequest ? request.author?.name : request.company?.name;
  const heroImage = isTalentRequest
    ? request.author?.professional_profile?.avatar_path || request.author?.avatar_path
    : request.company?.logo_path;

  const maxWidth = showRightPanel ? "max-w-[1240px]" : "max-w-5xl";

  const tabClass = (active) =>
    `flex-1 border-b-2 px-4 py-3 text-sm font-bold transition ${
      active
        ? "border-[#16B8B1] text-[#0B1F33] dark:text-[#16B8B1]"
        : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white"
    }`;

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

  /* ───────────── Rendu ───────────── */

  return (
    <>
      <div
        className={`${FONT} fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-detail-title"
      >
        <button
          type="button"
          aria-label="Fermer la fenêtre"
          onClick={onClose}
          className="absolute inset-0 bg-[#071522]/70 backdrop-blur-sm"
        />

        <div className={`relative z-10 flex w-full items-stretch justify-center gap-4 ${maxWidth}`}>
          {/* ═════════ PANNEAU PRINCIPAL ═════════ */}
          <div
            className={`flex max-h-[94vh] min-h-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-slate-50 shadow-[0_30px_80px_-20px_rgba(7,21,34,0.55)] dark:border-white/10 dark:bg-[#0B1F33] ${
              showRightPanel ? "hidden w-full lg:flex lg:w-1/2" : "w-full"
            }`}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              {/* ── HERO ── */}
              <header className="relative overflow-hidden bg-gradient-to-br from-[#0B1F33] via-[#0C3A48] to-[#0F8C88] px-5 pb-14 pt-5 text-white sm:px-8">
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.14]"
                  style={{
                    backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }}
                />
                <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#16B8B1]/30 blur-3xl" />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-1.5 backdrop-blur">
                      {heroImage ? (
                        <img
                          src={fileUrl(heroImage)}
                          alt={authorName || ""}
                          className={`h-full w-full rounded-xl ${isTalentRequest ? "object-cover" : "object-contain"}`}
                        />
                      ) : isTalentRequest ? (
                        <UserRound size={22} className="text-[#7CF0EA]" />
                      ) : (
                        <Building2 size={22} className="text-[#7CF0EA]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white/60">
                        {isTalentRequest ? "Profil de talent" : "Besoin en ressources"}
                      </p>
                      <p className="truncate text-base font-bold text-white">{authorName || "—"}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fermer"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="relative mt-6 flex flex-wrap items-center gap-2">
                  <Pill className={STATUS_STYLES[request.display_status] || STATUS_STYLES.draft}>
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[request.display_status] || STATUS_DOT.draft}`} />
                    {STATUS_LABELS[request.display_status] || "Statut inconnu"}
                  </Pill>
                  {request.urgency === "urgent" && (
                    <Pill className="bg-amber-400/20 text-amber-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                      Urgent
                    </Pill>
                  )}
                  {isExpiringSoon && (
                    <Pill className="bg-amber-400/20 text-amber-200">
                      <Clock3 size={12} />
                      {request.days_until_expiry === 0 ? "Dernier jour" : `${request.days_until_expiry} j restants`}
                    </Pill>
                  )}
                  {alreadyApplied && (
                    <Pill className="bg-[#16B8B1]/25 text-[#7CF0EA]">
                      <CheckCircle size={12} /> Candidature envoyée
                    </Pill>
                  )}
                </div>

                <h1
                  id="request-detail-title"
                  className="relative mt-3 max-w-3xl break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-[28px]"
                >
                  {request.title || "Demande de ressource"}
                </h1>

                <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/75">
                  {(request.city || request.country) && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="text-[#7CF0EA]" />
                      {[request.city, request.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {request.remote && (
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor size={14} className="text-[#7CF0EA]" />
                      Télétravail possible
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    {isTalentRequest ? <UserRound size={14} className="text-[#7CF0EA]" /> : <Building2 size={14} className="text-[#7CF0EA]" />}
                    {isTalentRequest ? "Demande de talent" : "Demande d'entreprise"}
                  </span>
                </div>
              </header>

              {/* ── BANDEAU DES FAITS CLÉS ── */}
              <div className="relative z-10 -mt-8 px-4 sm:px-8">
                <div className="grid grid-cols-2 divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_30px_-12px_rgba(11,31,51,0.25)] dark:divide-white/10 dark:border-white/10 dark:bg-[#0F2536] sm:grid-cols-4 sm:divide-x">
                  <Fact icon={BriefcaseBusiness} label="Contrat" value={contractLabel} />
                  <Fact icon={CalendarDays} label="Début" value={formatDate(request.start_at)} />
                  <Fact icon={Hourglass} label="Fin" value={isCDI ? "Indéterminée" : formatDate(request.end_at)} />
                  <Fact icon={Percent} label="Charge" value={workloadLabel} />
                </div>
              </div>

              {/* ── CORPS ── */}
              <div className="space-y-4 p-4 sm:p-8 sm:pt-6">
                {canApply && !alreadyApplied && conflictMission && (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <p className="font-medium leading-5">
                      Vous avez déjà une mission en cours sur cette période
                      {conflictMission.end_at
                        ? ` (jusqu'au ${formatDate(conflictMission.end_at)})`
                        : " (sans date de fin)"}
                      .
                    </p>
                  </div>
                )}

                <div className={`grid grid-cols-1 gap-4 ${showRightPanel ? "" : "lg:grid-cols-5"}`}>
                  {/* Colonne principale */}
                  <div className={`space-y-4 ${showRightPanel ? "" : "lg:col-span-3"}`}>
                    {description && (
                      <Card className="p-5">
                        <SectionTitle icon={FileText} title="Description" />
                        <p className="whitespace-pre-line break-words text-[13px] leading-7 text-slate-600 dark:text-slate-300">
                          {displayedDescription}
                        </p>
                        {shouldTruncate && (
                          <button
                            type="button"
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="mt-2 text-xs font-bold text-[#0F9691] hover:underline dark:text-[#16B8B1]"
                          >
                            {isExpanded ? "Voir moins" : "Lire la suite"}
                          </button>
                        )}
                      </Card>
                    )}

                    {skillsList.length > 0 && (
                      <Card className="p-5">
                        <SectionTitle
                          icon={Layers}
                          title="Compétences requises"
                          aside={
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                              {skillsList.length}
                            </span>
                          }
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {skillsList.map((skill, index) => (
                            <div
                              key={skill.id ?? `${skill.name}-${index}`}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.03]"
                            >
                              <p className="break-words text-[13px] font-bold text-[#0B1F33] dark:text-white">{skill.name}</p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <LevelBars level={skill.pivot?.min_level} />
                                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {LEVEL_LABEL[skill.pivot?.min_level] || "Intermédiaire"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}

                    {tagsList.length > 0 && (
                      <Card className="p-5">
                        <SectionTitle icon={Tags} title="Mots-clés" />
                        <div className="flex flex-wrap gap-2">
                          {tagsList.map((tag, index) => {
                            const label = getTagLabel(tag);
                            if (!label) return null;
                            return (
                              <span
                                key={`${label}-${index}`}
                                className="rounded-full border border-[#16B8B1]/25 bg-[#E8F8F7] px-3 py-1 text-[11px] font-semibold text-[#0B6F6B] dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#7CF0EA]"
                              >
                                {label}
                              </span>
                            );
                          })}
                        </div>
                      </Card>
                    )}
                  </div>

                  {/* Colonne latérale */}
                  <aside className={`space-y-4 ${showRightPanel ? "" : "lg:col-span-2"}`}>
                    {showMatch && (
                      <Card className="overflow-hidden p-5">
                        <SectionTitle icon={Target} title="Compatibilité" />
                        <div className="flex items-center gap-4">
                          <MatchCircle score={matchScore} />
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold" style={{ color: matchLevel.color }}>
                              {matchLevel.label}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
                              {matchLevel.description}
                            </p>
                          </div>
                        </div>
                        {skillsText && (
                          <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
                            {skillsText}
                          </p>
                        )}
                        <div
                          className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"
                          role="progressbar"
                          aria-valuenow={matchScore}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${matchScore}%`, backgroundColor: matchLevel.color }}
                          />
                        </div>
                      </Card>
                    )}

                    <Card className="p-5">
                      <SectionTitle icon={Banknote} title="Rémunération" />
                      {hasBudget ? (
                        <div>
                          <p className="text-2xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
                            {request.budget_min} – {request.budget_max} €
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">par jour</p>
                        </div>
                      ) : (
                        <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-400 dark:bg-white/[0.04] dark:text-slate-500">
                          Rémunération non précisée
                        </p>
                      )}
                    </Card>

                    <Card className="p-5">
                      <SectionTitle icon={Users} title="Postes disponibles" />
                      <div className="flex items-end justify-between gap-3">
                        <p className="text-2xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
                          {remainingPositions !== null ? remainingPositions : totalPositions}
                          {remainingPositions !== null && (
                            <span className="text-sm font-semibold text-slate-400"> / {totalPositions}</span>
                          )}
                        </p>
                        {remainingPositions !== null && (
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {totalPositions - remainingPositions} pourvu{totalPositions - remainingPositions > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      {remainingPositions !== null && (
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                          <div className="h-full rounded-full bg-[#16B8B1] transition-all duration-700" style={{ width: `${filledPct}%` }} />
                        </div>
                      )}
                    </Card>

                    {request.expires_at && (
                      <Card className="flex items-center justify-between gap-3 p-4">
                        <span className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <CalendarDays size={15} /> Réponse avant le
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            isExpiringSoon ? "text-amber-600 dark:text-amber-400" : "text-[#0B1F33] dark:text-white"
                          }`}
                        >
                          {formatDate(request.expires_at)}
                        </span>
                      </Card>
                    )}
                  </aside>
                </div>
              </div>
            </div>

            {/* ── BARRE D'ACTIONS ── */}
            <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#0F2536] sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <p className="text-xs font-medium leading-5 text-slate-500 dark:text-slate-400">
                <span className="font-bold text-[#0B1F33] dark:text-white">
                  {isOwner ? "Gestion de la demande" : "Vous êtes intéressé ?"}
                </span>
                {helperText && <span className="block sm:inline"> {helperText}</span>}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {!isOwner && !isTalentRequest && (
                  <ActionButton onClick={handleDiscuss} icon={MessageCircle} variant="secondary">
                    Discuter
                  </ActionButton>
                )}
                {canSeeRightPanel && !showRightPanel && (
                  <ActionButton
                    onClick={() => { setRightPanelTab("proposals"); setShowRightPanel(true); }}
                    icon={Users}
                  >
                    Voir les propositions{receivedProposals.length > 0 ? ` (${receivedProposals.length})` : ""}
                  </ActionButton>
                )}
                {canApply && !alreadyApplied && (
                  <ActionButton
                    onClick={() => setShowApply(true)}
                    disabled={checkingApplied || !!conflictMission}
                    icon={Send}
                  >
                    Proposer ma candidature
                  </ActionButton>
                )}
                {canApply && alreadyApplied && (
                  <ActionButton
                    variant="success"
                    icon={CheckCircle}
                    onClick={() => { onClose(); setTimeout(() => { navigate("/my-activity?tab=profile"); }, 50); }}
                  >
                    Candidature envoyée
                  </ActionButton>
                )}
                {canProposeTalent && (
                  <ActionButton onClick={() => setShowApply(true)} icon={Send}>
                    Proposer une offre
                  </ActionButton>
                )}
                {canProposeEmployee && (
                  <ActionButton onClick={() => setShowProposeEmployee(true)} icon={Users}>
                    Proposer un salarié
                  </ActionButton>
                )}
              </div>
            </footer>
          </div>

          {/* ═════════ PANNEAU DROIT (bureau) ═════════ */}
          {showRightPanel && canSeeRightPanel && (
            <div className="hidden max-h-[94vh] w-full flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_-20px_rgba(7,21,34,0.55)] dark:border-white/10 dark:bg-[#0F2536] lg:flex lg:w-1/2">
              <div className="relative flex shrink-0 items-center justify-between overflow-hidden bg-gradient-to-br from-[#0B1F33] via-[#0C3A48] to-[#0F8C88] px-4 py-3.5">
                <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#16B8B1]/25 blur-3xl" />

                <div className="relative z-10 flex rounded-full bg-white/10 p-1 backdrop-blur-sm">
                  {[
                    { key: "proposals", label: `Propositions (${receivedProposals.length})` },
                    { key: "matching", label: "Matching" },
                  ].map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setRightPanelTab(t.key)}
                      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-300 ${
                        rightPanelTab === t.key
                          ? "bg-[#16B8B1] text-[#0B1F33] shadow-sm"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowRightPanel(false)}
                  aria-label="Fermer le panneau"
                  className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 p-4 dark:bg-[#0B1F33]/40 sm:p-5">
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
          <div className="fixed inset-0 z-[55] overflow-y-auto bg-white dark:bg-[#0F2536] lg:hidden">
            <div className="sticky top-0 z-10 flex items-center border-b border-slate-100 bg-white px-4 pt-2 dark:border-white/10 dark:bg-[#0F2536]">
              <button type="button" onClick={() => setRightPanelTab("proposals")} className={tabClass(rightPanelTab === "proposals")}>
                Propositions ({receivedProposals.length})
              </button>
              <button type="button" onClick={() => setRightPanelTab("matching")} className={tabClass(rightPanelTab === "matching")}>
                Matching
              </button>
              <button
                type="button"
                onClick={() => setShowRightPanel(false)}
                aria-label="Fermer le panneau"
                className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
              >
                <X size={18} />
              </button>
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
          subtitle={`Votre proposition a bien été transmise à ${
            request.author?.name || request.company?.name || "l'utilisateur"
          }. Vous recevrez une notification dès qu'elle sera consultée.`}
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