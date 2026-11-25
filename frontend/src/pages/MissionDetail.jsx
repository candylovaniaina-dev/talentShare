import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, Building2, CalendarDays, Check, CheckCircle,
  Clock3, FileText, Flag, Loader2, MessageSquare, Play,
  UserRound, X, FolderOpen, Download, ShieldCheck, CircleCheck,
  RefreshCw, FileSignature, ChevronRight, AlertCircle,
  CalendarCheck2, Users, Star, HardDrive, Paperclip
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import { useToast } from "../context/ToastContext";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import DocumentUploader from "../components/documents/DocumentUploader";
import DocumentList from "../components/documents/DocumentList";
import ReviewModal from "../components/ReviewModal";
import ConfirmModal from "../components/ConfirmModal";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { CONTRACTS, getContractType, activeLabel, endDateText, monthsBetween } from "../utils/contracts";

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
const fileUrl = (p) => {
  if (!p) return null;
  if (/^https?:/.test(p)) return p;
  const cleanPath = p.startsWith('storage/') ? p.slice(8) : p;
  return `${BASE_URL}/storage/${cleanPath}`;
};

const STATUS_CONFIG = {
  pending_employee: { label: "En attente", tone: "amber", description: "En attente de la réponse du talent" },
  trial: { label: "Période d'essai", tone: "violet", description: "Période d'essai en cours avant confirmation en CDI" },
  planned: { label: "Planifiée", tone: "blue", description: "La mission est prête à démarrer" },
  active: { label: "En cours", tone: "teal", description: "La mission est actuellement en cours" },
  completed: { label: "Terminée", tone: "slate", description: "Cette mission est terminée" },
  cancelled: { label: "Annulée", tone: "rose", description: "Cette mission a été annulée" },
};

const STATUS_STYLES = {
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  blue: "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
  teal: "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/30 dark:text-[#16B8B1]",
  slate: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
  rose: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
  violet: "bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
};

const TABS = [
  { id: "documents", label: "Documents", Icon: FileText },
  { id: "details", label: "Détails", Icon: Building2 },
  { id: "exchanges", label: "Échanges", Icon: MessageSquare },
  { id: "ratings", label: "Avis", Icon: Star },
  { id: "history", label: "Historique", Icon: Clock3 },
];

const CSS = `
@keyframes md-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes md-pop { 0% { transform: scale(.92); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes md-draw { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
.md-fade { animation: md-fade .2s ease-out both }
.md-pop { animation: md-pop .28s cubic-bezier(.22,1,.36,1) both }
.md-draw { stroke-dasharray: 30; animation: md-draw .45s .15s ease-out both }
@media (prefers-reduced-motion: reduce) { .md-fade, .md-pop, .md-draw { animation: none } .md-draw { stroke-dasharray: none } }
`;

/* Styles réutilisables */
const PANEL = "rounded-[22px] bg-white shadow-[0_1px_2px_rgba(15,35,64,0.05)] ring-1 ring-slate-200/70 dark:bg-[#131E47] dark:ring-white/10";
const SUBTLE = "rounded-2xl bg-[#F3F6FC] dark:bg-[#0A1230]";
const EYEBROW = "text-xs font-semibold text-slate-400 dark:text-slate-500";
const PRIMARY_BTN = "inline-flex items-center justify-center gap-2 rounded-2xl bg-[#16B8B1] px-5 py-3 text-[13px] font-extrabold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.25)] transition hover:-translate-y-0.5 hover:bg-[#0F9691] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60";
const GHOST_BTN = "inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-[13px] font-bold text-slate-700 transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 disabled:opacity-60 dark:border-white/10 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/5";

function formatDate(value, options = { day: "2-digit", month: "short", year: "numeric" }) {
  if (!value) return "À définir";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "À définir" : date.toLocaleDateString("fr-FR", options);
}

function computeTimeline(mission) {
  const startValue = mission?.started_at || mission?.start_at;
  if (!startValue || !mission?.end_at) return null;
  const now = new Date();
  const start = new Date(startValue);
  const end = new Date(mission.end_at);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const totalMs = end - start;
  const remainingMs = end - now;
  const elapsedMs = now - start;
  const days = (ms) => Math.ceil(ms / 86400000);
  return {
    percent: totalMs > 0 ? Math.max(0, Math.min(100, Math.round((elapsedMs / totalMs) * 100))) : 0,
    remainingDays: Math.max(0, days(remainingMs)),
    daysUntilStart: Math.max(0, days(start - now)),
    notStarted: now < start,
    finished: now > end,
  };
}

function getMissionTitle(mission) {
  return (
    mission?.title || mission?.proposal?.title || mission?.resource_offer?.title ||
    mission?.proposal?.resource_request?.title || mission?.job_offer?.title ||
    mission?.resource_request?.title ||
    (mission?.profile?.user?.name ? `Mission de ${mission.profile.user.name}` : `Mission #${mission?.id ?? "—"}`)
  );
}

function parseList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; }
    catch { return value.split(/[\n,;]/).map((item) => item.trim()).filter(Boolean); }
  }
  return [];
}

function SectionHeading({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]">
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-[#0B1F33] dark:text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, subtext, imageSrc }) {
  return (
    <div className={`${PANEL} flex min-w-0 items-start gap-3.5 p-4`}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F3F6FC] text-[#0F9691] dark:bg-[#0A1230] dark:text-[#16B8B1]">
        {imageSrc ? <img src={imageSrc} alt={value} className="h-full w-full object-cover" /> : <Icon size={18} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={EYEBROW}>{label}</p>
        <p className="mt-0.5 truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{value}</p>
        {subtext && <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{subtext}</p>}
      </div>
    </div>
  );
}

function EmptyBlock({ icon: Icon, title, text }) {
  return (
    <div className="rounded-[20px] border border-dashed border-slate-300 bg-[#F3F6FC]/60 px-5 py-12 text-center dark:border-white/10 dark:bg-[#0A1230]">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/10 text-[#16B8B1] ring-8 ring-[#16B8B1]/5">
        <Icon size={24} />
      </span>
      <p className="mt-4 text-sm font-extrabold text-[#0B1F33] dark:text-white">{title}</p>
      {text && <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{text}</p>}
    </div>
  );
}

function SuccessScreen({ title, text, onContinue, redirecting }) {
  return (
    <div className={`${JAKARTA} fixed inset-0 z-[10000] flex items-center justify-center bg-[#0F2340]/70 p-5 backdrop-blur-md`} role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="md-pop w-full max-w-md overflow-hidden rounded-[30px] bg-white text-center shadow-[0_30px_90px_rgba(6,20,31,0.45)] dark:bg-[#131E47]">
        <div className="px-8 pb-8 pt-10">
          <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#16B8B1]/10 ring-8 ring-[#16B8B1]/5">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16B8B1]">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0F2340" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="md-draw" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </span>
          <h2 className="mt-7 text-2xl font-extrabold tracking-tight text-[#0F2340] dark:text-white">{title}</h2>
          <p className="mt-2.5 text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>
          {onContinue ? (
            <button onClick={onContinue} className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[#0F2340] text-sm font-bold text-white transition hover:bg-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 dark:bg-[#16B8B1] dark:text-[#0F2340] dark:hover:bg-[#0F9691] dark:hover:text-white">
              Continuer
            </button>
          ) : redirecting ? (
            <div className="mt-8 flex items-center justify-center gap-2 text-sm font-bold text-[#0F9691] dark:text-[#16B8B1]">
              <Loader2 size={16} className="animate-spin" /> Redirection…
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StudentDocumentView({ documentableType, documentableId, refreshKey = 0 }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadDocuments() {
      setLoading(true); setError(false);
      try {
        const res = await api.get("/documents", { params: { documentable_type: documentableType, documentable_id: documentableId } });
        const result = res.data?.data ?? res.data;
        if (!cancelled) setDocs(Array.isArray(result) ? result : []);
      } catch (err) {
        if (!cancelled) { setError(true); setDocs([]); }
      } finally { if (!cancelled) setLoading(false); }
    }
    if (!documentableId || !documentableType) { setDocs([]); setLoading(false); setError(false); }
    else { loadDocuments(); }
    return () => { cancelled = true; };
  }, [documentableType, documentableId, refreshKey, retryKey]);

  if (!documentableId) return null;

  if (loading) return (
    <div className={`${SUBTLE} flex min-h-40 items-center justify-center gap-3`}>
      <Loader2 size={20} className="animate-spin text-[#16B8B1]" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Chargement…</p>
    </div>
  );

  if (error) return (
    <div className="rounded-2xl bg-rose-50 p-5 dark:bg-rose-500/10">
      <div className="flex items-start gap-3">
        <AlertCircle size={19} className="mt-0.5 text-rose-600 dark:text-rose-400" />
        <div>
          <p className="text-sm font-bold text-rose-800 dark:text-rose-300">Impossible de charger les documents</p>
          <button type="button" onClick={() => setRetryKey((v) => v + 1)} className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-rose-700 underline dark:text-rose-300"><RefreshCw size={13} /> Réessayer</button>
        </div>
      </div>
    </div>
  );

  if (!docs.length) return <EmptyBlock icon={FolderOpen} title="Aucun document disponible" text="Les documents associés apparaîtront ici." />;

  return (
    <div className="space-y-3">
      {docs.map((doc) => {
        const isSigned = doc.is_signed || doc.status === "signed";

        const documentType = doc.document_type || doc.type || doc.category || "other";

        const typeLabels = { agreement: "Accord", contract: "Contrat", invoice: "Facture", other: "Document" };
        const typeColors = {
          agreement: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
          contract: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
          invoice: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
          other: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
        };

        return (
          <article key={doc.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 transition hover:ring-[#16B8B1]/40 dark:bg-[#0A1230] dark:ring-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isSigned ? "bg-[#16B8B1]/10 text-[#0F9691]" : "bg-[#F3F6FC] text-slate-500 dark:bg-white/5"}`}>
                {isSigned ? <ShieldCheck size={24} /> : <FileText size={24} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">
                    {doc.original_name || `Document #${doc.id}`}
                  </h3>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <HardDrive size={13} /> {doc.formatted_size || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <CalendarDays size={13} /> {formatDate(doc.created_at, { day: "2-digit", month: "short", year: "numeric" })}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${typeColors[documentType] || typeColors.other}`}>
                    <Paperclip size={10} />
                    {typeLabels[documentType] || "Document"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center">
              <a href={`/api/documents/${doc.id}/download`} target="_blank" rel="noreferrer" className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16B8B1]/10 px-4 py-2.5 text-xs font-bold text-[#0F9691] transition-colors hover:bg-[#16B8B1] hover:text-[#0B1F33] sm:w-auto dark:text-[#16B8B1]">
                <Download size={15} /> Télécharger
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function MissionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [mission, setMission] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("documents");
  const [docsRefresh, setDocsRefresh] = useState(0);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [ratings, setRatings] = useState([]);
  const [showRatingSuccess, setShowRatingSuccess] = useState(false);

  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionToConfirm, setActionToConfirm] = useState(null);

  const [confirmState, setConfirmState] = useState({
    isOpen: false, action: null, title: "", description: "", variant: "primary", confirmText: "Confirmer",
  });

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get(`/missions/${id}`);
      const missionData = res.data?.data ?? res.data ?? null;
      setMission(missionData);
      setProposal(null);
      try {
        const resRatings = await api.get(`/missions/${id}/ratings`);
        setRatings(resRatings.data?.data ?? resRatings.data ?? []);
      } catch { setRatings([]); }
      const linkedProposalId = missionData?.proposal_id ?? missionData?.proposal?.id ?? null;
      if (linkedProposalId) {
        try { const propRes = await api.get(`/proposals/${linkedProposalId}`); setProposal(propRes.data?.data ?? propRes.data ?? null); }
        catch (error) { setProposal(missionData?.proposal ?? null); }
      } else { setProposal(missionData?.proposal ?? null); }
    } catch (err) {
      setMission(null); setProposal(null);
      showToast(err.response?.data?.message || "Mission introuvable", "error");
    } finally { setLoading(false); }
  }, [id, showToast]);

  useEffect(() => { load(); }, [load]);

  const proposalId = mission?.proposal_id ?? mission?.proposal?.id ?? proposal?.id ?? null;
  const docTarget = mission?.id ? { type: "App\\Models\\Mission", id: mission.id } : null;

  const openConfirm = (action) => {
    const configs = {
      active: { title: "Démarrer la mission", description: "Démarrer la mission maintenant ? La date de démarrage réelle sera fixée à aujourd'hui.", variant: "primary", confirmText: "Démarrer" },
      completed: { title: "Terminer la mission", description: "Confirmez-vous la fin de cette mission ? Le talent pourra être évalué.", variant: "danger", confirmText: "Terminer" },
      "validate-trial": { title: "Confirmer en CDI", description: "Confirmer le talent ? Il passera en CDI (sans date de fin) et sera ajouté à vos salariés permanents.", variant: "success", confirmText: "Confirmer en CDI" },
      "reject-trial": { title: "Ne pas confirmer", description: "Ne pas confirmer le talent ? La collaboration prendra fin.", variant: "danger", confirmText: "Mettre fin à l'essai" },
    };
    const config = configs[action];
    if (!config) return;
    setConfirmState({ isOpen: true, action, title: config.title, description: config.description, variant: config.variant, confirmText: config.confirmText });
  };

  const doAction = async (action) => {
    setActionLoading(true);
    try {
      if (action === "accept") await api.post(`/missions/${id}/accept`);
      if (action === "decline") await api.post(`/missions/${id}/decline`);
      if (action === "active") await api.patch(`/missions/${id}/status`, { status: "active" });
      if (action === "completed") await api.patch(`/missions/${id}/status`, { status: "completed" });

      await load(true);

      if (action === "accept") setActionSuccess({ title: "Mission acceptée !", text: "Vous avez accepté la proposition. La mission va pouvoir démarrer." });
      else if (action === "decline") setActionSuccess({ title: "Mission refusée", text: "Vous avez décliné cette mission." });
      else if (action === "active") setActionSuccess({ title: "Mission démarrée !", text: "La mission est maintenant en cours." });
      else if (action === "completed") setActionSuccess({ title: "Mission terminée", text: "La mission est terminée avec succès." });

    } catch (err) {
      showToast(err.response?.data?.message || "Erreur serveur", "error");
    } finally {
      setActionLoading(false);
      setConfirmState((s) => ({ ...s, isOpen: false }));
      setActionToConfirm(null);
    }
  };

  const validateTrial = async () => {
    setActionLoading(true);
    try {
      await api.post(`/missions/${id}/validate-trial`);
      await load(true);
      setActionSuccess({ title: "Talent confirmé en CDI !", text: "Le talent est maintenant salarié en CDI dans votre entreprise." });
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur lors de la validation", "error");
    } finally {
      setActionLoading(false);
      setConfirmState((s) => ({ ...s, isOpen: false }));
      setActionToConfirm(null);
    }
  };

  const rejectTrial = async () => {
    setActionLoading(true);
    try {
      await api.post(`/missions/${id}/reject-trial`);
      await load(true);
      setActionSuccess({ title: "Essai non confirmé", text: "La collaboration prend fin. Le talent retourne chez son employeur." });
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur serveur", "error");
    } finally {
      setActionLoading(false);
      setConfirmState((s) => ({ ...s, isOpen: false }));
      setActionToConfirm(null);
    }
  };

  const handleActionWithConfirm = (action) => {
    setActionToConfirm(action);
    const configs = {
      accept: { title: "Accepter la mission ?", description: "En acceptant, vous confirmez votre participation à cette mission. L'entreprise sera notifiée.", variant: "success", confirmText: "Oui, accepter" },
      decline: { title: "Refuser la mission ?", description: "En refusant, la mission sera annulée. L'entreprise sera notifiée.", variant: "danger", confirmText: "Oui, refuser" },
    };
    const config = configs[action];
    if (config) setConfirmState({ isOpen: true, action, ...config });
  };

  const myProfileId = user?.professional_profile?.id || user?.professionalProfile?.id || user?.professional_profile_id;
  const myCompanyIds = (user?.companies || []).map((company) => Number(company.id));
  const isEmployee = Boolean(myProfileId) && Number(mission?.professional_profile_id) === Number(myProfileId);
  const isSupplying = myCompanyIds.includes(Number(mission?.supplying_company_id));
  const isRequesting = myCompanyIds.includes(Number(mission?.requesting_company_id));
  const isCompany = isSupplying || isRequesting;

  const contractType = getContractType(mission);
  const contract = CONTRACTS[contractType];
  const isSharing = contractType === "sharing";
  const isPermanent = contractType === "permanent";
  const isDirectContract = ["internship", "apprenticeship", "fixed_term", "permanent"].includes(contractType);
  const isTrial = mission?.status === "trial";
  const durationMonths = monthsBetween(mission?.start_at, mission?.end_at);

  const status = (() => {
    const base = STATUS_CONFIG[mission?.status] || STATUS_CONFIG.planned;
    if (mission?.status === "active" && isDirectContract) {
      const descriptions = {
        internship: "Le stagiaire effectue actuellement son stage dans l'entreprise",
        apprenticeship: "L'alternant est actuellement en alternance dans l'entreprise",
        fixed_term: "Le talent est salarié de l'entreprise en CDD",
        permanent: "Le talent est salarié de l'entreprise en CDI",
      };
      return { ...base, label: activeLabel(contractType), description: descriptions[contractType] };
    }
    return base;
  })();

  const timeline = useMemo(() => computeTimeline(mission), [mission]);
  const title = getMissionTitle(mission);
  const employeeName = mission?.profile?.user?.name || "Salarié à confirmer";
  const employeePosition = mission?.employee?.position || mission?.profile?.user?.employee?.position || mission?.profile?.headline;
  const requesterName = mission?.requesting_company?.name || "Entreprise non renseignée";
  const supplierName = mission?.supplying_company?.name || "Recrutement direct";
  const criteria = parseList(mission?.resource_offer?.criteria || mission?.proposal?.resource_request?.skills || mission?.criteria);
  const objective = mission?.resource_offer?.description || mission?.proposal?.resource_request?.description || mission?.job_offer?.description || mission?.description || "Aucune description détaillée.";
  const employeeAvatar = fileUrl(mission?.profile?.user?.avatar_path || mission?.profile?.avatar_path);

  const nextStep = (() => {
    if (mission?.status === "trial") return isCompany ? "Confirmer ou non le talent à la fin de l'essai" : "Période d'essai en cours";
    if (mission?.status === "pending_employee") return isEmployee ? "Répondre à la proposition" : `En attente de ${employeeName}`;
    if (mission?.status === "planned") return isSupplying || isRequesting ? "Démarrer la mission quand tout est prêt" : "Préparer le démarrage";
    if (mission?.status === "active") { if (mission?.end_at) return `Fin prévue le ${formatDate(mission.end_at)}`; return isPermanent ? "Contrat en cours, sans date de fin" : "Mettre à jour la progression"; }
    if (mission?.status === "completed") return "Mission terminée";
    return "Consulter les informations";
  })();

  const canUploadDocs = docTarget && (isSupplying || (isRequesting && !mission?.supplying_company_id));

  if (loading) return (
    <AppShell>
      <JakartaStyle />
      <div className={`${JAKARTA} flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F3F6FC] dark:bg-transparent`}>
        <Loader2 className="animate-spin text-[#16B8B1]" size={32} />
        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Chargement de la mission…</p>
      </div>
    </AppShell>
  );

  if (!mission) return (
    <AppShell>
      <JakartaStyle />
      <div className={`${JAKARTA} flex min-h-screen flex-col items-center justify-center bg-[#F3F6FC] px-4 py-20 text-center dark:bg-transparent`}>
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200 dark:bg-[#131E47] dark:ring-white/10"><FolderOpen size={26} /></span>
        <h1 className="mt-5 text-xl font-extrabold text-[#0B1F33] dark:text-white">Mission introuvable</h1>
        <p className="mt-2 max-w-md text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">Cette mission est indisponible ou vous n'y avez pas accès.</p>
        <Link to="/missions" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#0B1F33] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0F9691] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white"><ArrowLeft size={16} /> Retour aux missions</Link>
      </div>
    </AppShell>
  );

  const periodValue = mission.start_at
    ? (mission.end_at
      ? `${formatDate(mission.start_at, { day: "2-digit", month: "short" })} – ${formatDate(mission.end_at, { day: "2-digit", month: "short", year: "numeric" })}`
      : `Depuis le ${formatDate(mission.start_at)}`)
    : "À définir";

  const periodSubtext = mission.started_at
    ? `Démarrée le ${formatDate(mission.started_at, { day: "2-digit", month: "short", year: "numeric" })}`
    : (mission.status === "planned" || mission.status === "trial"
      ? "En attente de démarrage"
      : (isTrial
        ? `Essai jusqu'au ${formatDate(mission.trial_ends_at)}`
        : (isPermanent
          ? "Contrat à durée indéterminée"
          : (durationMonths
            ? `Durée : ${durationMonths} mois · ${mission.workload_percent ?? 100}% du temps`
            : `${mission.workload_percent ?? 100}% du temps`))));

  const progressTitle =
    contractType === "internship" ? "Progression du stage"
      : contractType === "fixed_term" ? "Progression du CDD"
        : contractType === "apprenticeship" ? "Progression de l'alternance"
          : "Progression de la mission";

  const collaboratorStatus = (s) =>
    s === "active" ? "En cours" : s === "planned" ? "Planifié" : s === "trial" ? "Essai" : s === "inactive" ? "Terminé" : "En attente";

  const participantRow = (tone, avatar, FallbackIcon, label, name) => (
    <div className="flex min-w-0 items-center gap-3">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl ${tone}`}>
        {avatar ? <img src={avatar} alt={name} className="h-full w-full object-cover" /> : <FallbackIcon size={18} />}
      </div>
      <div className="min-w-0">
        <p className={EYEBROW}>{label}</p>
        <p className="mt-0.5 truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{name}</p>
      </div>
    </div>
  );

  const timelineStep = (dotClass, label, date) => (
    <div className="relative">
      <span className={`absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white dark:ring-[#131E47] ${dotClass}`} />
      <p className="text-sm font-extrabold text-[#0B1F33] dark:text-white">{label}</p>
      <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{date}</p>
    </div>
  );

  return (
    <AppShell>
      <JakartaStyle />
      <style>{CSS}</style>
      <main className={`${JAKARTA} min-h-screen bg-[#F3F6FC] px-3 pb-12 pt-5 transition-colors duration-300 dark:bg-transparent sm:px-5 lg:px-8`}>
        <div className="mx-auto max-w-[1350px]">

          {/* ============ EN-TÊTE ============ */}
          <div className="mb-5">
            <Link to="/missions" className="mb-4 inline-flex items-center gap-2 rounded-xl text-[13px] font-bold text-slate-500 transition hover:text-[#0F9691] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:text-slate-400 dark:hover:text-[#16B8B1]">
              <ArrowLeft size={15} /> Toutes mes missions
            </Link>

            <section className={`${PANEL} p-5 sm:p-7`}>
              <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-3.5 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${STATUS_STYLES[status.tone]}`}>
                      <CircleCheck size={13} /> {status.label}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F6FC] px-3 py-1.5 text-xs font-bold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                      <FileSignature size={12} />
                      {contract ? `${contract.label}${durationMonths ? ` · ${durationMonths} mois` : ""}` : "Mission professionnelle"}
                    </span>
                  </div>
                  <h1 className="break-words text-2xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white sm:text-[30px] sm:leading-[1.15]">{title}</h1>
                  <p className="mt-2 text-[13px] font-medium leading-5 text-slate-500 dark:text-slate-400">{status.description}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-2"><UserRound size={15} className="text-[#0F9691] dark:text-[#16B8B1]" /> {employeeName}</span>
                    <span className="inline-flex items-center gap-2"><Building2 size={15} className="text-[#0F9691] dark:text-[#16B8B1]" /> {requesterName}</span>
                    <span className="inline-flex items-center gap-2"><Clock3 size={15} className="text-[#0F9691] dark:text-[#16B8B1]" /> {mission.workload_percent ?? 100}% du temps</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 xl:max-w-[340px] xl:justify-end">
                  {isEmployee && mission.status === "pending_employee" && (
                    <>
                      <button type="button" onClick={() => handleActionWithConfirm("accept")} disabled={actionLoading} className={PRIMARY_BTN}>
                        {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Accepter
                      </button>
                      <button type="button" onClick={() => handleActionWithConfirm("decline")} disabled={actionLoading} className={GHOST_BTN}>
                        <X size={14} /> Refuser
                      </button>
                    </>
                  )}
                  {/* Le bouton Démarrer n'est visible que pour l'entreprise fournisseuse */}
                  {isSupplying && mission.status === "planned" && (
                    <button type="button" onClick={() => openConfirm("active")} disabled={actionLoading} className={PRIMARY_BTN}>
                      {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                      Démarrer la mission
                    </button>
                  )}
                  {isCompany && mission.status === "active" && (
                    <button type="button" onClick={() => openConfirm("completed")} disabled={actionLoading} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#16B8B1]/10 px-5 py-3 text-[13px] font-extrabold text-[#0F9691] transition hover:bg-[#16B8B1]/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 disabled:opacity-60 dark:text-[#16B8B1]">
                      {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <Flag size={15} />}
                      {isDirectContract ? "Mettre fin au contrat" : "Terminer la mission"}
                    </button>
                  )}
                  {mission.status === "completed" && (isCompany || isEmployee) && !ratings.some((r) => r.rated_by === user?.id) && (
                    <button type="button" onClick={() => setShowReviewModal(true)} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-amber-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/30">
                      <Star size={15} /> Évaluer
                    </button>
                  )}
                  {isCompany && isTrial && (
                    <>
                      <button type="button" onClick={() => openConfirm("validate-trial")} disabled={actionLoading} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-[13px] font-extrabold text-white transition hover:bg-violet-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-400/30 disabled:opacity-60">
                        {actionLoading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />} Confirmer en CDI
                      </button>
                      <button type="button" onClick={() => openConfirm("reject-trial")} disabled={actionLoading} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-5 py-3 text-[13px] font-bold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300/30 disabled:opacity-60 dark:border-rose-500/20 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10">
                        <X size={14} /> Ne pas confirmer
                      </button>
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* ============ CARTES D'INFO ============ */}
          <div className={`mb-5 grid gap-3 sm:grid-cols-2 ${isSharing ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
            <InfoCard icon={UserRound} label={contract && contract.group ? contract.short : "Talent mobilisé"} value={employeeName} subtext={employeePosition || "Professionnel concerné"} imageSrc={employeeAvatar} />
            <InfoCard icon={Building2} label="Entreprise demandeuse" value={requesterName} subtext={isSharing ? "Bénéficiaire de la mission" : "Entreprise d'accueil"} imageSrc={fileUrl(mission?.requesting_company?.logo_path || mission?.requesting_company?.logo_url)} />
            {isSharing && (
              <InfoCard icon={Users} label="Entreprise fournisseuse" value={supplierName} subtext="Organisation mobilisatrice" imageSrc={fileUrl(mission?.supplying_company?.logo_path || mission?.supplying_company?.logo_url)} />
            )}
            <InfoCard icon={CalendarDays} label={isPermanent ? "Début du contrat" : "Période prévue"} value={periodValue} subtext={periodSubtext} />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-5">

              {isTrial && (
                <section className="rounded-[22px] bg-violet-50 p-5 ring-1 ring-violet-200 dark:bg-violet-500/10 dark:ring-violet-500/20">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"><ShieldCheck size={18} /></div>
                    <div>
                      <h2 className="text-sm font-extrabold text-violet-900 dark:text-violet-200">Période d'essai en cours {mission.trial_ends_at && ` · jusqu'au ${formatDate(mission.trial_ends_at)}`}</h2>
                      <p className="mt-1 text-xs font-medium leading-5 text-violet-800 dark:text-violet-300">{isCompany ? "À l'issue de l'essai, confirmez le talent pour le passer en CDI et l'ajouter à vos salariés permanents, ou mettez fin à la collaboration." : "Si l'entreprise vous confirme à la fin de l'essai, vous devenez salarié en CDI."}</p>
                    </div>
                  </div>
                </section>
              )}

              {timeline && ["planned", "active"].includes(mission.status) && (
                <section className={`${PANEL} p-5 sm:p-6`}>
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><CheckCircle size={19} /></div>
                      <div>
                        <h2 className="text-sm font-extrabold text-[#0B1F33] dark:text-white">{progressTitle}</h2>
                        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{mission.started_at ? `Depuis le ${formatDate(mission.started_at)}` : "Suivi de la période prévue"}</p>
                      </div>
                    </div>
                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#16B8B1]/10 px-3.5 py-1.5 text-xs font-bold text-[#0F9691] dark:text-[#16B8B1]">
                      <Clock3 size={13} /> {timeline.notStarted ? `${timeline.daysUntilStart} jours avant le début` : timeline.finished ? "Période échue" : `${timeline.remainingDays} jours restants`}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#0F9691] to-[#16B8B1] transition-all duration-700" style={{ width: `${Math.max(timeline.percent, timeline.percent === 0 ? 2 : 0)}%` }} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
                    <span>{formatDate(mission.started_at || mission.start_at)}</span>
                    <span className="font-extrabold text-[#0F9691] dark:text-[#16B8B1]">{timeline.percent}% écoulé</span>
                    <span>{formatDate(mission.end_at)}</span>
                  </div>
                </section>
              )}

              {proposal && (
                <section className={`${PANEL} overflow-hidden`}>
                  <SectionHeading icon={FileSignature} title="Résumé de la proposition" subtitle="Conditions et informations transmises par le talent." />
                  <div className="space-y-5 p-5 sm:p-6">
                    {proposal.message && (
                      <div>
                        <h3 className="mb-2 text-xs font-bold text-slate-400 dark:text-slate-500">Lettre de motivation / Message</h3>
                        <div className={`${SUBTLE} p-4`}>
                          <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">{proposal.message}</p>
                        </div>
                      </div>
                    )}
                    {proposal.conditions && (
                      <div>
                        <h3 className="mb-2 text-xs font-bold text-slate-400 dark:text-slate-500">Conditions</h3>
                        <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">{proposal.conditions}</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* ============ ONGLETS ============ */}
              <section className={`${PANEL} overflow-hidden`}>
                <div className="border-b border-slate-100 dark:border-white/10">
                  <div className="flex overflow-x-auto px-2 sm:px-3">
                    {TABS.map(({ id: tabId, label, Icon }) => {
                      const selected = activeTab === tabId;
                      return (
                        <button
                          key={tabId}
                          type="button"
                          onClick={() => setActiveTab(tabId)}
                          className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-4 text-[13px] font-bold transition focus:outline-none focus-visible:bg-[#F3F6FC] dark:focus-visible:bg-white/5 ${selected ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-500 hover:text-[#0B1F33] dark:text-slate-400 dark:hover:text-white"}`}
                        >
                          <Icon size={15} /> {label}
                          {selected && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-[#16B8B1]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeTab === "documents" && (
                  <div className="p-4 sm:p-6">
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-base font-extrabold text-[#0B1F33] dark:text-white">Documents de la mission</h2>
                        <p className="mt-1 text-xs font-medium leading-5 text-slate-500 dark:text-slate-400">Retrouvez les contrats et pièces justificatives associés à cette mission.</p>
                      </div>
                      {canUploadDocs && (
                        <button type="button" onClick={() => setShowUploadModal(true)} className={`${PRIMARY_BTN} shrink-0`}>
                          <FolderOpen size={15} /> Ajouter un document
                        </button>
                      )}
                    </div>
                    {!docTarget ? (
                      <EmptyBlock icon={FolderOpen} title="Aucun document" text="Les documents de la mission apparaîtront ici." />
                    ) : isEmployee ? (
                      <StudentDocumentView documentableType={docTarget.type} documentableId={docTarget.id} refreshKey={docsRefresh} />
                    ) : (
                      <div className="overflow-hidden rounded-[20px] bg-white ring-1 ring-slate-200/70 dark:bg-[#0A1230] dark:ring-white/10">
                        <div className="p-3 sm:p-4">
                          <DocumentList key={`${docTarget.type}-${docTarget.id}-${docsRefresh}`} documentableType={docTarget.type} documentableId={docTarget.id} refreshKey={docsRefresh} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "details" && (
                  <div className="space-y-6 p-5 sm:p-6">
                    <div>
                      <h2 className="mb-2 text-sm font-extrabold text-[#0B1F33] dark:text-white">Objectif et description</h2>
                      <p className="whitespace-pre-line text-sm font-medium leading-7 text-slate-600 dark:text-slate-300">{objective}</p>
                    </div>
                    {criteria.length > 0 && (
                      <div>
                        <h2 className="mb-3 text-sm font-extrabold text-[#0B1F33] dark:text-white">Compétences requises</h2>
                        <div className="flex flex-wrap gap-2">
                          {criteria.map((item, index) => (
                            <span key={index} className="rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-xs font-bold text-[#0F9691] dark:text-[#16B8B1]">
                              {typeof item === "string" ? item : item.name || item.label || "Compétence"}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid gap-4 border-t border-slate-100 pt-5 dark:border-white/10 sm:grid-cols-2">
                      <div className={`${SUBTLE} p-4`}>
                        <p className={EYEBROW}>Type de contrat</p>
                        <p className="mt-1 text-sm font-extrabold text-[#0B1F33] dark:text-slate-100">{contract?.label || "Mission professionnelle"}</p>
                      </div>
                      <div className={`${SUBTLE} p-4`}>
                        <p className={EYEBROW}>Entreprise demandeuse</p>
                        <p className="mt-1 text-sm font-extrabold text-[#0B1F33] dark:text-slate-100">{requesterName}</p>
                      </div>
                      {isSharing && (
                        <div className={`${SUBTLE} p-4`}>
                          <p className={EYEBROW}>Entreprise fournisseuse</p>
                          <p className="mt-1 text-sm font-extrabold text-[#0B1F33] dark:text-slate-100">{supplierName}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === "exchanges" && (
                  <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/10 text-[#16B8B1] ring-8 ring-[#16B8B1]/5"><MessageSquare size={24} /></span>
                    <h2 className="mt-5 text-base font-extrabold text-[#0B1F33] dark:text-white">Échanges autour de la mission</h2>
                    <p className="mt-2 max-w-sm text-xs font-medium leading-6 text-slate-500 dark:text-slate-400">Retrouvez vos conversations et coordonnez les prochaines étapes de la mission.</p>
                    <Link to="/messages" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#0B1F33] px-5 py-3 text-[13px] font-bold text-white transition hover:bg-[#0F9691] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white">
                      Ouvrir la messagerie <ChevronRight size={15} />
                    </Link>
                  </div>
                )}

                {activeTab === "ratings" && (
                  <div className="space-y-4 p-5 sm:p-6">
                    <h2 className="text-sm font-extrabold text-[#0B1F33] dark:text-white">Évaluations de la mission</h2>
                    {ratings.length === 0 ? (
                      <EmptyBlock icon={Star} title="Aucune évaluation" text={mission.status === "completed" ? "Soyez le premier à évaluer cette mission." : "Les évaluations seront disponibles une fois la mission terminée."} />
                    ) : (
                      <div className="space-y-4">
                        {ratings.map((r) => {
                          const avg = ((r.skills_score + r.quality_score + r.communication_score + r.punctuality_score + r.collaboration_score) / 5).toFixed(1);
                          const rows = r.rater_role === "company"
                            ? [["Compétences", r.skills_score], ["Qualité", r.quality_score], ["Communication", r.communication_score], ["Ponctualité", r.punctuality_score], ["Collaboration", r.collaboration_score]]
                            : [["Environnement", r.skills_score], ["Management", r.quality_score], ["Communication", r.communication_score], ["Engagements", r.punctuality_score], ["Ambiance", r.collaboration_score]];
                          return (
                            <div key={r.id} className="rounded-[20px] bg-white p-5 ring-1 ring-slate-200/70 dark:bg-[#0A1230] dark:ring-white/10">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-extrabold text-[#0B1F33] dark:text-white">{r.rater?.name || "Utilisateur"}</p>
                                  <p className="mt-0.5 text-xs font-medium text-slate-500">{r.rater_role === "company" ? "Entreprise" : "Talent"}</p>
                                </div>
                                <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-500 dark:bg-amber-500/10">
                                  <Star size={15} fill="currentColor" />
                                  <span className="text-sm font-extrabold">{avg}</span>
                                  <span className="text-xs font-semibold text-slate-400">/5</span>
                                </div>
                              </div>
                              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                                {rows.map(([label, score]) => (
                                  <div key={label} className="rounded-xl bg-[#F3F6FC] px-3 py-2 dark:bg-white/5">
                                    <p className="text-[11px] font-semibold text-slate-400">{label}</p>
                                    <p className="mt-0.5 text-sm font-extrabold text-[#0B1F33] dark:text-white">{score}/5</p>
                                  </div>
                                ))}
                              </div>
                              {r.comment && (<p className="mt-4 text-sm font-medium italic leading-6 text-slate-600 dark:text-slate-300">« {r.comment} »</p>)}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "history" && (
                  <div className="p-5 sm:p-6">
                    <h2 className="mb-6 text-sm font-extrabold text-[#0B1F33] dark:text-white">Historique de la mission</h2>
                    <div className="space-y-6 border-l-2 border-slate-100 pl-6 dark:border-white/10">
                      {timelineStep("bg-[#16B8B1]", "Mission créée", formatDate(mission.created_at))}
                      {mission.started_at && timelineStep("bg-[#0F9691]", "Mission démarrée", formatDate(mission.started_at))}
                      {timelineStep("bg-slate-300 dark:bg-slate-600", "Statut actuel", status.label)}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* ============ COLONNE LATÉRALE ============ */}
            <aside className="space-y-4">
              <section className={`${PANEL} p-5`}>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><Flag size={18} /></div>
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0B1F33] dark:text-white">Prochaine étape</h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">Action recommandée</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-[#16B8B1]/10 p-4">
                  <p className="text-[13px] font-bold leading-5 text-[#0B1F33] dark:text-[#16B8B1]">{nextStep}</p>
                </div>
              </section>

              {mission.collaborators && mission.collaborators.length > 0 && (
                <section className={`${PANEL} overflow-hidden`}>
                  <SectionHeading icon={Users} title="Les collaborateurs" subtitle={`${mission.collaborators.length} membre(s) sur cette mission`} />
                  <div className="space-y-1 p-3">
                    {mission.collaborators.map((c) => (
                      <Link key={c.id} to={`/missions/${c.id}`} className={`flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-[#F3F6FC] dark:hover:bg-white/5 ${c.id === mission.id ? 'bg-[#F3F6FC]/70 dark:bg-white/[0.03] cursor-default pointer-events-none' : ''}`}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]">
                          {c.avatar_path ? (<img src={fileUrl(c.avatar_path)} alt={c.name} className="h-full w-full object-cover" />) : (<UserRound size={16} />)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-extrabold text-[#0B1F33] dark:text-white">{c.name} {c.id === mission.id && <span className="text-[11px] font-medium text-slate-400">(Vous)</span>}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{collaboratorStatus(c.status)}</p>
                        </div>
                        {c.id !== mission.id && <ChevronRight size={14} className="text-slate-400" />}
                      </Link>
                    ))}
                    <Link to="/messages" className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16B8B1]/10 px-3 py-2.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
                      <MessageSquare size={14} /> Ouvrir le groupe de discussion
                    </Link>
                  </div>
                </section>
              )}

              <section className={`${PANEL} overflow-hidden`}>
                <SectionHeading icon={CalendarCheck2} title="Période de mission" subtitle="Dates prévisionnelles" />
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F6FC] text-slate-500 dark:bg-white/5 dark:text-slate-300"><Play size={14} /></div>
                    <div>
                      <p className={EYEBROW}>{mission.started_at ? "Début réel" : "Début prévu"}</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#0B1F33] dark:text-white">{formatDate(mission.started_at || mission.start_at)}</p>
                      {mission.started_at && mission.start_at && (<p className="mt-0.5 text-[11px] font-medium text-slate-400">Prévu : {formatDate(mission.start_at)}</p>)}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F6FC] text-slate-500 dark:bg-white/5 dark:text-slate-300"><CheckCircle size={14} /></div>
                    <div>
                      <p className={EYEBROW}>{mission.end_at ? "Fin prévue" : "Échéance"}</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#0B1F33] dark:text-white">{mission.end_at ? formatDate(mission.end_at) : endDateText(mission, contractType)}</p>
                    </div>
                  </div>
                  {isTrial && mission.trial_ends_at && (
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300"><ShieldCheck size={14} /></div>
                      <div>
                        <p className={EYEBROW}>Fin de l'essai</p>
                        <p className="mt-0.5 text-sm font-extrabold text-[#0B1F33] dark:text-white">{formatDate(mission.trial_ends_at)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className={`${PANEL} overflow-hidden`}>
                <SectionHeading icon={Users} title="Participants" subtitle={isSharing ? "Organisations et talent" : "Entreprise et talent"} />
                <div className="space-y-5 p-5">
                  {participantRow("bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]", employeeAvatar, UserRound, contract && contract.group ? contract.short : "Talent", employeeName)}
                  {participantRow("bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300", fileUrl(mission?.requesting_company?.logo_path || mission?.requesting_company?.logo_url), Building2, "Entreprise demandeuse", requesterName)}
                  {isSharing && participantRow("bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300", fileUrl(mission?.supplying_company?.logo_path || mission?.supplying_company?.logo_url), Building2, "Entreprise fournisseuse", supplierName)}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>

      {/* ============ MODAL D'AJOUT DE DOCUMENT ============ */}
      {showUploadModal && docTarget && (
        <div className={`${JAKARTA} md-fade fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F33]/60 p-4 backdrop-blur-sm`} onClick={() => setShowUploadModal(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="upload-document-title" className="md-pop relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_90px_rgba(6,20,31,0.35)] dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10 sm:px-6">
              <div>
                <h3 id="upload-document-title" className="text-base font-extrabold text-[#0B1F33] dark:text-white">Ajouter un document</h3>
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">Joignez une pièce utile à la mission.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setShowUploadModal(false)} className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:hover:bg-white/10 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-5 sm:p-6">
              <DocumentUploader documentableType={docTarget.type} documentableId={docTarget.id} allowedTypes={["contract", "agreement", "invoice", "attachment"]} onUploaded={() => { setDocsRefresh((v) => v + 1); setShowUploadModal(false); }} />
            </div>
          </div>
        </div>
      )}

      {showReviewModal && (
        <ReviewModal
          mission={mission}
          isTalent={isEmployee}
          onClose={() => setShowReviewModal(false)}
          onSuccess={() => { setShowReviewModal(false); setShowRatingSuccess(true); load(true); setActiveTab("ratings"); setTimeout(() => setShowRatingSuccess(false), 2500); }}
        />
      )}

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState((s) => ({ ...s, isOpen: false }))}
        onConfirm={() => {
          if (confirmState.action === "accept" || confirmState.action === "decline") {
            doAction(confirmState.action);
          } else if (confirmState.action === "active" || confirmState.action === "completed") {
            doAction(confirmState.action);
          } else if (confirmState.action === "validate-trial") {
            validateTrial();
          } else if (confirmState.action === "reject-trial") {
            rejectTrial();
          }
        }}
        title={confirmState.title}
        description={confirmState.description}
        confirmText={confirmState.confirmText}
        variant={confirmState.variant}
        loading={actionLoading}
      />

      {/* ÉCRAN DE SUCCÈS APRÈS ÉVALUATION */}
      {showRatingSuccess && (
        <SuccessScreen
          title="Merci pour votre évaluation !"
          text="Votre avis a bien été enregistré. Il aidera à améliorer l'expérience sur TalentShare."
          redirecting
        />
      )}

      {/* ÉCRAN DE SUCCÈS APRÈS ACTION (Accepter / Refuser / Démarrer / Terminer / Essai) */}
      {actionSuccess && (
        <SuccessScreen
          title={actionSuccess.title}
          text={actionSuccess.text}
          onContinue={() => setActionSuccess(null)}
        />
      )}
    </AppShell>
  );
}