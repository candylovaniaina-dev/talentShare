import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams, useLocation, useNavigate } from "react-router-dom";
import {
  Handshake, Building2, Send, Target, Search, Heart, Loader2, Bookmark, Plus,
  ChevronLeft, TrendingUp, Clock, AlertCircle, X, Globe, Banknote, SlidersHorizontal, RotateCcw, Check,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import JobOfferDetail from "./JobOfferDetail";
import ApplyToRequestModal from "../components/requests/ApplyToRequestModal";
import SuccessFlash from "../components/ui/SuccessFlash";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import {
  STYLES, btnPrimary, card as GLASS, Avatar, Empty, StatusBadge, asArray, fileUrl, timeAgo, getAuthor, getMissionTitle,
  GRADIENTS, hash, useCountUp, useNow,
} from "../components/activity/shared";
import {
  buildAgenda, buildWeeklyReport, buildSkillGaps, upcomingEvents, nextInterviewOf, splitProposals, weekId,
} from "../components/activity/insights";
import PostCard from "../components/activity/PostCard";
import RadarStrip from "../components/activity/RadarStrip";
import UniversityOffersStrip from "../components/activity/UniversityOffersStrip";
import WeeklyReport, { GoalsMini } from "../components/activity/WeeklyReport";
import AgendaPanel, { AgendaMini, NextEvent, ReminderBanner } from "../components/activity/AgendaPanel";
import SkillGaps, { SkillGapMini } from "../components/activity/SkillGaps";
import { CompaniesTab, CompanyModal } from "../components/activity/Network";
import {
  HistoryModal, CreateRequestModal, EditPostModal, FavoritesModal, SavedOffersModal, CONTRACT_CHOICES,
} from "../components/activity/Modals";
import { useSavedOffersSync } from "../hooks/useSavedOffersSync";
import { useSavedIds } from "../components/explorer/ExplorerKit";

// ============================================================================
// STYLE LOCAL : surfaces flottantes translucides (le fond Aqua d'AppShell reste visible)
// ============================================================================
const card = `ma-rise ${GLASS}`;
// Petit relief au survol, à réserver aux petites cartes (jamais aux cartes qui contiennent une modale)
const lift =
  "transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_30px_56px_-26px_rgba(11,52,69,0.42)]";

const LOCAL_CSS = `
@keyframes ma-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ma-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
/* "backwards" : après l'entrée, le survol (translateY) reprend la main */
.ma-rise{animation:ma-rise .55s cubic-bezier(.22,1,.36,1) backwards}
.ma-float{animation:ma-float 4.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.ma-rise,.ma-float{animation:none!important}}
`;

// Tuiles d'icône (même langage que la barre latérale)
const TILE = {
  teal: "from-[#35E0D6] to-[#16B8B1] text-[#0B1F33]",
  amber: "from-[#FBBF24] to-[#F59E0B] text-white",
  slate: "from-slate-200 to-slate-300 text-slate-500",
  rose: "from-[#FB7185] to-[#F43F5E] text-white",
  blue: "from-[#6BA2F5] to-[#3478E8] text-white",
};

// ============================================================================
// CONFIGURATION
// ============================================================================
const TABS = [
  { id: "home", label: "Accueil" },
  { id: "profile", label: "Mon espace" },
  { id: "companies", label: "Réseau" },
];
const SECTIONS = [
  { id: "overview", label: "Vue d'ensemble" },
  { id: "report", label: "Rapport" },
  { id: "agenda", label: "Agenda" },
  { id: "skills", label: "Compétences" },
  { id: "activity", label: "Activité" },
];
const SORTS = [
  { id: "recent", label: "Plus récentes" },
  { id: "popular", label: "Plus populaires" },
];
const CONTRACT_LABELS = { stage: "Stage", alternance: "Alternance", emploi: "Emploi", mission: "Mission freelance" };

const readJson = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
};

function buildUpdatePayload(post, changes) {
  const d = (v) => (v ? String(v).slice(0, 10) : undefined);
  const base = {
    title: post.title, description: post.description, company_id: post.company_id,
    start_at: d(post.start_at), end_at: d(post.end_at), workload_percent: post.workload_percent,
    remote: !!post.remote, country: post.country, city: post.city, status: post.status,
    budget_min: post.budget_min, budget_max: post.budget_max, positions_count: post.positions_count,
    urgency: post.urgency, contract_type: post.contract_type, ...changes,
  };
  return Object.fromEntries(Object.entries(base).filter(([, v]) => v !== null && v !== undefined && v !== ""));
}

const getTargetUrl = (item) => {
  const realId = item.id.split("-")[1];
  if (item.kind === "missions") return `/missions/${realId}`;
  if (item.kind === "proposals") return `/proposals/${realId}`;
  if (item.kind === "applications") return `/applications/${realId}`;
  if (item.kind === "requests") return `/resource-requests/${realId}`;
  return "#";
};

function KindIcon({ kind, size = 14 }) {
  const I = kind === "missions" ? Building2 : kind === "proposals" ? Handshake : kind === "applications" ? Send : Target;
  return <I size={size} />;
}

/* Anneau de complétion du profil */
function CompletionRing({ value = 0, size = 64 }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Profil complété à ${pct} %`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" className="stroke-[#0B3445]/10 dark:stroke-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke="#16B8B1"
          strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} className="transition-all duration-700" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[13px] font-extrabold tabular-nums text-[#0B3445] dark:text-white">{pct}%</span>
    </div>
  );
}

function MiniStat({ value, label }) {
  const v = useCountUp(Number(value) || 0);
  return (
    <div className="rounded-2xl bg-white/60 px-2 py-2.5 text-center ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
      <p className="text-base font-extrabold tabular-nums leading-none text-[#0B3445] dark:text-white">{v}</p>
      <p className="mt-1 truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

function ActivityOverview({ items, filter, onFilter, limit = 8, showFilters = true }) {
  const filters = [
    { id: "all", label: "Tout" }, { id: "applications", label: "Candidatures" }, { id: "proposals", label: "Propositions" },
    { id: "missions", label: "Missions" }, { id: "requests", label: "Besoins" },
  ];
  const filtered = filter === "all" ? items : items.filter((i) => i.kind === filter);
  const statusLabels = {
    pending: "En attente", sent: "Envoyée", viewed: "Consultée", shortlisted: "Présélectionnée", interview: "Entretien",
    accepted: "Acceptée", rejected: "Refusée", active: "En cours", trial: "Essai", completed: "Terminée", draft: "Brouillon",
    published: "Publiée", paused: "En pause", closed: "Fermée", filled: "Pourvue", expired: "Expirée",
    "envoyée": "Envoyée", "à traiter": "À traiter", "en attente": "En attente",
  };

  return (
    <section className={`${card} overflow-hidden`}>
      <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-[#0B3445] dark:text-white">Suivi de votre activité</h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">Candidatures, propositions, missions et besoins.</p>
        </div>
        {showFilters && (
          <div className="ts-noscroll flex gap-1 overflow-x-auto rounded-xl bg-white/60 p-1 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
            {filters.map((f) => (
              <button key={f.id} type="button" onClick={() => onFilter(f.id)} aria-pressed={filter === f.id}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${filter === f.id ? "bg-white text-[#0B3445] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 hover:text-[#0B3445] dark:text-slate-400"}`}>
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 pb-6"><Empty icon={Clock} text="Aucune activité dans cette catégorie pour le moment." compact /></div>
      ) : (
        <ol className="px-3 pb-3">
          {filtered.slice(0, limit).map((item) => {
            const status = String(item.status || "").toLowerCase();
            const positive = ["accepted", "active", "completed", "published", "envoyée", "interview", "shortlisted"].includes(status);
            const waiting = ["pending", "sent", "viewed", "draft", "à traiter", "en attente"].includes(status);
            const tone = positive ? TILE.teal : waiting ? TILE.amber : TILE.slate;
            return (
              <li key={item.id}>
                <Link to={getTargetUrl(item)} className="group flex items-center gap-3.5 rounded-2xl p-3 transition hover:bg-white/70 dark:hover:bg-white/5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-sm transition duration-300 group-hover:scale-105 ${tone}`}>
                    <KindIcon kind={item.kind} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                      <span className="font-bold text-[#0F9691] dark:text-[#5EE0DA]">{item.label}</span>
                      {item.counterpart && <span className="truncate font-medium text-slate-500 dark:text-slate-400">· {item.counterpart}</span>}
                    </div>
                    <h3 className="mt-0.5 truncate text-sm font-extrabold text-[#0B3445] group-hover:text-[#0F9691] dark:text-slate-100 dark:group-hover:text-[#5EE0DA]">{item.title}</h3>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge tone={positive ? "teal" : waiting ? "amber" : "slate"}>{statusLabels[status] || item.status || "—"}</StatusBadge>
                    <time className="text-[11px] font-medium text-slate-400">{timeAgo(item.date)}</time>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function FeedSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="space-y-5">
        <div className="ts-skel h-52 rounded-[26px]" />
        {[0, 1, 2].map((i) => <div key={i} className="ts-skel h-60 rounded-[26px]" />)}
      </div>
      <div className="hidden space-y-5 lg:block"><div className="ts-skel h-64 rounded-[26px]" /><div className="ts-skel h-48 rounded-[26px]" /></div>
    </div>
  );
}

export default function MyActivity() {
  const { showToast: baseShowToast } = useToast();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const now = useNow(60000);

  const [success, setSuccess] = useState(null);
  // Succès → modal ; erreurs → toast
  const showToast = (message, type = "success") => {
    if (type === "success") setSuccess(message);
    else baseShowToast(message, type);
  };

  const uid = user?.id;
  const role = user?.role?.toLowerCase();
  const isCompany = role === "company" || role === "entreprise";
  const isStudent = role === "student" || role === "employee";

  const pendingRef = useRef(null);
  const handledNonce = useRef(null);
  const retriedRef = useRef(false);
  const [pendingTarget, setPendingTarget] = useState(null);

  const [tab, setTab] = useState(TABS.some((t) => t.id === searchParams.get("tab")) ? searchParams.get("tab") : "home");
  const [section, setSection] = useState(SECTIONS.some((s) => s.id === searchParams.get("section")) ? searchParams.get("section") : "overview");
  const [activityFilter, setActivityFilter] = useState("all");
  const [feedFilter, setFeedFilter] = useState("all");

  // Filtres compacts du fil (côté client uniquement)
  const [feedSort, setFeedSort] = useState("recent");
  const [feedCity, setFeedCity] = useState("");
  const [feedContract, setFeedContract] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const filtersRef = useRef(null);

  const [isPublishing, setIsPublishing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createPreset, setCreatePreset] = useState("stage");

  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [applications, setApplications] = useState([]);
  const [missions, setMissions] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [radar, setRadar] = useState(null);
  const [dashInfo, setDashInfo] = useState(null);
  const [myRequests, setMyRequests] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [feed, setFeed] = useState([]);
  const [stories, setStories] = useState([]);
  const [feedPage, setFeedPage] = useState(1);
  const [feedLastPage, setFeedLastPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  // Offres diffusées par l'université de l'étudiant
  const [uniOffers, setUniOffers] = useState([]);
  // Infos profil utiles au strip (CV / portfolio)
  const [uniProfile, setUniProfile] = useState({ has_cv: false, portfolio_slug: null });
  // Mémorisé à l'ouverture : la notification arrive avec ?university_offer=ID (le paramètre est ensuite nettoyé de l'URL)
  const [focusUniOffer, setFocusUniOffer] = useState(() => searchParams.get("university_offer"));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedSearch, setFeedSearch] = useState("");
  const [hiddenIds, setHiddenIds] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [historyModalType, setHistoryModalType] = useState(null);
  const [addingSkill, setAddingSkill] = useState(null);

  // Demandes enregistrées : même clé que l'onglet « Demandes de talents » d'Explorer
  const [savedRequestIds, toggleSavedRequest] = useSavedIds(`talentshare_saved_requests_${uid || "guest"}`);
  // Le modal attend des ids de type "req-12"
  const favorites = useMemo(() => savedRequestIds.map((id) => `req-${id}`), [savedRequestIds]);
  const [savedOffers, toggleSavedOffer] = useSavedOffersSync(uid);
  const skillsKey = `talentshare_skills_added_${uid}`;
  const [skillsAdded, setSkillsAdded] = useState(() => {
    const v = readJson(skillsKey, null);
    return v && v.week === weekId() ? v.ids || [] : [];
  });

  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showSavedOffersModal, setShowSavedOffersModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companySource, setCompanySource] = useState("network");
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [applyModalRequest, setApplyModalRequest] = useState(null);
  const [myCompanies, setMyCompanies] = useState([]);

  const avatarUrl = fileUrl(user?.avatar_path || user?.professional_profile?.avatar_path);

  useEffect(() => {
    const next = { tab };
    if (tab === "profile" && isStudent) next.section = section;
    setSearchParams(next, { replace: true, state: location.state });
  }, [tab, section, isStudent, setSearchParams]);

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (TABS.some((t) => t.id === urlTab) && urlTab !== tab) setTab(urlTab);
    const urlSection = searchParams.get("section");
    if (SECTIONS.some((s) => s.id === urlSection) && urlSection !== section) setSection(urlSection);
  }, [searchParams]);

  // Capture ?university_offer=ID quand on arrive depuis la cloche alors que la page est déjà ouverte
  useEffect(() => {
    const v = searchParams.get("university_offer");
    if (v) setFocusUniOffer(v);
  }, [searchParams]);

  useEffect(() => { if (uid) localStorage.setItem(skillsKey, JSON.stringify({ week: weekId(), ids: skillsAdded })); }, [skillsAdded, skillsKey, uid]);

  // Fermeture du panneau de filtres au clic extérieur
  useEffect(() => {
    if (!showFilters) return undefined;
    const close = (e) => { if (filtersRef.current && !filtersRef.current.contains(e.target)) setShowFilters(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [showFilters]);

  const loadData = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    setError(null);
    const empty = { data: [] };

    // Offres diffusées par l'université (étudiants vérifiés uniquement côté API)
    if (isStudent) {
      api.get("/student/university-opportunities")
        .then((r) => {
          setUniOffers(r.data?.opportunities || []);
          setUniProfile(r.data?.profile || { has_cv: false, portfolio_slug: null });
        })
        .catch(() => setUniOffers([]));
    }

    try {
      const [recRes, sentRes, misRes, myRes, compRes, feedRes, jobOffersRes, appRes, availRes, radarRes, dashRes] = await Promise.all([
        api.get("/proposals/received").catch(() => empty),
        api.get("/proposals/sent").catch(() => empty),
        api.get("/missions").catch(() => empty),
        api.get("/resource-requests?my=1").catch(() => empty),
        api.get("/companies").catch(() => empty),
        api.get("/resource-requests?per_page=15").catch(() => null),
        api.get("/job-offers").catch(() => empty),
        isStudent ? api.get("/applications").catch(() => empty) : Promise.resolve(empty),
        isStudent ? api.get("/availability").catch(() => empty) : Promise.resolve(empty),
        isStudent ? api.get("/radar", { params: { limit: 100 } }).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        isStudent ? api.get("/dashboard").catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      ]);

      if (!feedRes) setError("Impossible de charger le fil d'actualité.");

      const feedList = feedRes ? asArray(feedRes.data).map((r) => ({ ...r, id: `req-${r.id}`, real_id: r.id })) : [];
      const jobList = asArray(jobOffersRes.data).map((j) => ({ ...j, id: `job-${j.id}`, real_id: j.id, is_job_offer: true }));
      const combined = [...feedList, ...jobList].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      const likedMap = new Map(combined.map((r) => [r.id, r.is_liked]));

      setReceived(asArray(recRes.data));
      setSent(asArray(sentRes.data));
      setApplications(asArray(appRes.data));
      setMissions(asArray(misRes.data));
      setAvailability(asArray(availRes.data));
      setRadar(radarRes?.data ?? null);
      setDashInfo(dashRes?.data ?? null);
      setCompanies(asArray(compRes.data));
      setMyRequests(asArray(myRes.data).map((r) => ({ ...r, is_liked: r.is_liked ?? likedMap.get(`req-${r.id}`) ?? false })));
      setFeed(combined);
      setFeedPage(feedRes?.data?.current_page || 1);
      setFeedLastPage(feedRes?.data?.last_page || 1);
      setStories(combined.filter((r) => r.created_by !== user.id));
    } finally {
      setLoading(false);
    }
  }, [user?.id, isStudent]);

  useEffect(() => {
    loadData();
    const onFocus = () => loadData(true);
    window.addEventListener("focus", onFocus);
    if (user) api.get("/profile/my-companies").then((r) => setMyCompanies(asArray(r.data))).catch(() => setMyCompanies([]));
    return () => window.removeEventListener("focus", onFocus);
  }, [loadData, user]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await api.get(`/resource-requests?per_page=15&page=${feedPage + 1}`);
      const list = asArray(res.data).map((r) => ({ ...r, id: `req-${r.id}`, real_id: r.id }));
      setFeed((prev) => [...prev, ...list.filter((n) => !prev.some((p) => p.id === n.id))]);
      setFeedPage(res.data?.current_page || feedPage + 1);
      setFeedLastPage(res.data?.last_page || feedPage + 1);
    } catch {
      showToast("Impossible de charger plus de publications", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const patchPost = (id, patch) => {
    const upd = (l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setFeed(upd); setStories(upd);
    setMyRequests((prev) => prev.map((r) => (`req-${r.id}` === id ? { ...r, ...patch } : r)));
  };
  const removePost = (id) => {
    const rm = (l) => l.filter((r) => r.id !== id);
    setFeed(rm); setStories(rm);
    setMyRequests((prev) => prev.filter((r) => `req-${r.id}` !== id));
  };
  const openCreate = (preset = "stage") => { setCreatePreset(preset); setShowCreateModal(true); };

  const handlePublish = async (data) => {
    setIsPublishing(true);
    try {
      await api.post("/resource-requests", data);
      showToast(isCompany ? "Besoin publié avec succès !" : "Vos compétences ont été publiées !", "success");
      setShowCreateModal(false);
      loadData(true);
    } catch (err) {
      const errors = err.response?.data?.errors;
      showToast(errors ? Object.values(errors).flat().join(" · ") : err.response?.data?.message || "Erreur lors de la publication", "error");
    } finally {
      setIsPublishing(false);
    }
  };

  const toggleFavorite = (id) => {
    const raw = String(id).replace(/^req-/, "");
    toggleSavedRequest(Number.isNaN(Number(raw)) ? raw : Number(raw));
  };

  const handleLike = async (id, realId, isJobOffer) => {
    try {
      const cur = feed.find((p) => p.id === id);
      if (cur) {
        const liked = !cur.is_liked;
        patchPost(id, { is_liked: liked, likes_count: liked ? (cur.likes_count || 0) + 1 : Math.max(0, (cur.likes_count || 0) - 1) });
      }
      const res = await api.post(isJobOffer ? `/job-offers/${realId}/like` : `/resource-requests/${realId}/like`);
      patchPost(id, { is_liked: res.data.liked, likes_count: res.data.likes_count });
    } catch {
      showToast("Impossible d'enregistrer votre J'aime", "error");
      const cur = feed.find((p) => p.id === id);
      if (cur) patchPost(id, { is_liked: !cur.is_liked, likes_count: cur.likes_count });
    }
  };

  const handleShare = async (post) => {
    try {
      const url = `${window.location.origin}/resource-requests/${post.real_id || post.id}`;
      try { await navigator.clipboard.writeText(url); showToast("Lien copié dans le presse-papiers", "success"); }
      catch { showToast("Publication partagée", "success"); }
      const res = await api.post(`/resource-requests/${post.real_id || post.id}/share`);
      patchPost(post.id, { shares_count: res.data.shares_count });
    } catch {
      showToast("Impossible de partager", "error");
    }
  };

  const handleDelete = async (post) => {
    try {
      await api.delete(`/resource-requests/${post.real_id || post.id}`);
      removePost(post.id);
      showToast("Publication supprimée", "success");
    } catch (err) {
      if (err.response?.status === 403) showToast("Vous n'êtes pas autorisé à supprimer cette publication.", "error");
      else if (err.response?.status === 404) { showToast("Cette publication n'existe plus.", "error"); removePost(post.id); }
      else showToast(err.response?.data?.message || "Suppression impossible", "error");
    }
  };

  const handleEdit = async (post, changes) => {
    try {
      await api.patch(`/resource-requests/${post.real_id || post.id}`, buildUpdatePayload(post, changes));
      patchPost(post.id, changes);
      setEditingPost(null);
      showToast("Publication modifiée", "success");
    } catch (err) {
      const errors = err.response?.data?.errors;
      showToast(errors ? Object.values(errors).flat().join(" · ") : err.response?.data?.message || "Modification impossible", "error");
    }
  };

  const handleReport = (post) => { setHiddenIds((p) => [...p, post.id]); showToast("Publication masquée. Merci pour votre signalement.", "success"); };

  const handleAddSkill = async (gap, level) => {
    setAddingSkill(gap.id);
    try {
      await api.post("/skills/attach", { skill_id: gap.id, level });
      setSkillsAdded((p) => (p.includes(gap.id) ? p : [...p, gap.id]));
      showToast(`« ${gap.name} » ajoutée à votre profil`, "success");
      loadData(true);
    } catch (err) {
      const errors = err.response?.data?.errors;
      showToast(errors ? Object.values(errors).flat().join(" · ") : err.response?.data?.message || "Ajout impossible", "error");
    } finally {
      setAddingSkill(null);
    }
  };

  const openRadarItem = (it) => {
    if (it.kind === "job_offer") setSelectedOfferId(it.id);
    else navigate(`/resource-requests/${it.id}`);
  };

  const isMine = (post) =>
    post.created_by === user?.id || (post.company_id && (user?.companies || []).some((c) => c.id === post.company_id));

  // Options de filtres déduites des publications chargées
  const cityOptions = useMemo(() => [...new Set(feed.map((p) => p.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")), [feed]);
  const contractOptions = useMemo(() => [...new Set(feed.map((p) => p.contract_type).filter(Boolean))], [feed]);
  const activeFilterCount = (feedCity ? 1 : 0) + (feedContract ? 1 : 0) + (feedSort !== "recent" ? 1 : 0);
  const resetFilters = () => { setFeedCity(""); setFeedContract(""); setFeedSort("recent"); };

  const visibleFeed = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    const list = feed
      .filter((p) => !hiddenIds.includes(p.id) && !isMine(p))
      .filter((p) => (feedFilter === "all" ? true : feedFilter === "offers" ? p.is_job_offer : !p.is_job_offer))
      .filter((p) => !feedCity || p.city === feedCity)
      .filter((p) => !feedContract || p.contract_type === feedContract)
      .filter((p) => !q || p.title?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q) ||
        getAuthor(p).name.toLowerCase().includes(q) || (p.skills || []).some((s) => (s.name || s).toLowerCase().includes(q)));
    if (feedSort === "popular") {
      return [...list].sort((a, b) => ((b.likes_count || 0) + (b.comments_count || 0)) - ((a.likes_count || 0) + (a.comments_count || 0)));
    }
    return list;
  }, [feed, hiddenIds, feedSearch, feedFilter, feedCity, feedContract, feedSort]);

  const visibleMine = useMemo(() => myRequests.filter((p) => !hiddenIds.includes(`req-${p.id}`)), [myRequests, hiddenIds]);
  const visibleStories = useMemo(() => stories.filter((p) => !hiddenIds.includes(p.id)), [stories, hiddenIds]);

  const dismissed = useMemo(() => readJson(`talentshare_radar_dismissed_${uid}`, []), [radar, uid]);
  const radarItems = useMemo(() => (radar?.data || []).filter((i) => !dismissed.includes(i.key)), [radar, dismissed]);

  const incoming = useMemo(() => splitProposals(sent, received).incoming, [sent, received]);
  const events = useMemo(() => buildAgenda({ applications, sent, received, missions, availability }), [applications, sent, received, missions, availability]);
  const nextInterview = useMemo(() => nextInterviewOf(events, now), [events, now]);
  const upcomingInterviews = useMemo(() => upcomingEvents(events, now, 365).filter((e) => e.type === "interview").length, [events, now]);
  const gaps = useMemo(() => buildSkillGaps(radarItems, skillsAdded), [radarItems, skillsAdded]);
  const report = useMemo(
    () => buildWeeklyReport({
      applications, sent, received, missions, radar: radarItems, now,
      skillsAdded: skillsAdded.length,
      completion: dashInfo?.completion ?? radar?.profile?.completeness ?? 0,
    }),
    [applications, sent, received, missions, radarItems, now, skillsAdded, dashInfo, radar]
  );

  const activityItems = useMemo(() => {
    const rows = [];
    if (isCompany) {
      received.forEach((p) => rows.push({
        id: `received-${p.id}`, kind: "proposals", label: "Proposition reçue",
        title: p.title || p.resource_request?.title || "Proposition reçue",
        counterpart: p.profile?.user?.name || "Talent",
        status: p.status === "sent" ? "À traiter" : p.status, date: p.created_at || p.updated_at,
      }));
    }
    applications.forEach((a) => rows.push({
      id: `application-${a.id}`, kind: "applications", label: "Candidature",
      title: a.job_offer?.title || a.jobOffer?.title || "Offre d'emploi",
      counterpart: a.job_offer?.company?.name || "", status: a.status, date: a.updated_at || a.created_at,
    }));
    sent.forEach((p) => rows.push({
      id: `sent-${p.id}`, kind: "proposals", label: "Proposition envoyée",
      title: p.title || p.resource_request?.title || p.resourceRequest?.title || "Proposition envoyée",
      counterpart: p.to_company?.name || p.toCompany?.name || p.resource_request?.company?.name || "",
      status: p.status || "sent", date: p.created_at || p.updated_at,
    }));
    missions.forEach((m) => rows.push({
      id: `mission-${m.id}`, kind: "missions", label: "Mission", title: getMissionTitle(m),
      counterpart: m.requesting_company?.name || m.requestingCompany?.name || "",
      status: m.status, date: m.updated_at || m.created_at,
    }));
    visibleMine.forEach((r) => rows.push({
      id: `request-${r.id}`, kind: "requests", label: "Besoin publié", title: r.title || "Demande de ressource",
      counterpart: r.company?.name || "", status: r.status, date: r.updated_at || r.created_at,
    }));
    return rows.sort((a, b) => (new Date(b.date || 0).getTime() || 0) - (new Date(a.date || 0).getTime() || 0));
  }, [received, applications, sent, missions, visibleMine, isCompany]);

  const favoritesPool = useMemo(() => {
    const map = new Map();
    [...stories, ...feed, ...myRequests].forEach((r) => { if (!map.has(r.id)) map.set(r.id, r); });
    return [...map.values()];
  }, [stories, feed, myRequests]);

  const activeMissions = missions.filter((m) => ["active", "trial"].includes(m.status)).length;
  const receivedForModal = isStudent ? incoming : received;
  const completion = dashInfo?.completion ?? radar?.profile?.completeness ?? null;

  const appliedRequestIds = useMemo(() => new Set(
    sent.map((p) => p.resource_request_id ?? p.resourceRequest?.id ?? p.resource_request?.id ?? p.request_id ?? p.subject_id).filter(Boolean).map(String)
  ), [sent]);
  const appliedJobOfferIds = useMemo(() => new Set(applications.map((a) => a.job_offer_id).filter(Boolean).map(String)), [applications]);

  const cardProps = {
    onLike: handleLike, onShare: handleShare, onDelete: handleDelete, onEdit: setEditingPost,
    onReport: handleReport, onPatch: patchPost, showToast, sentProposals: sent, myApplications: applications,
    onOpenOffer: (id) => setSelectedOfferId(id), onApply: (req) => setApplyModalRequest(req),
  };

  const firstName = (user?.name || "").split(" ")[0] || "vous";

  useEffect(() => {
    const hashId = location.hash?.startsWith("#request-") ? location.hash.replace("#request-", "") : null;
    const target = location.state?.scrollToRequestId ?? hashId;
    const nonce = location.state?.nonce ?? location.hash ?? null;
    if (!target || handledNonce.current === nonce) return;
    handledNonce.current = nonce;
    retriedRef.current = false;
    setTab("profile");
    setSection("activity");
    setPendingTarget(String(target));
  }, [location.state, location.hash]);

  useEffect(() => {
    if (!pendingTarget || tab !== "profile" || loading) return undefined;
    const exists = visibleMine.some((p) => String(p.id) === pendingTarget);
    if (!exists) {
      if (!retriedRef.current) { retriedRef.current = true; loadData(true); return undefined; }
      setPendingTarget(null);
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(`request-${pendingTarget}`);
      if (!el) return;
      const hl = ["ring-4", "ring-teal-300", "rounded-2xl", "transition-all"];
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add(...hl);
      setTimeout(() => el.classList.remove(...hl), 3500);
      setPendingTarget(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingTarget, tab, loading, visibleMine, loadData]);

  const StoriesRail = () => (
    <div className="ts-noscroll flex gap-3 overflow-x-auto pb-2 pt-1">
      {visibleStories.slice(0, 12).map((story) => {
        const author = getAuthor(story);
        const realId = String(story.real_id || story.id).replace(/^(req|job)-/, "");
        const applied = story.is_job_offer ? appliedJobOfferIds.has(realId) : appliedRequestIds.has(realId);
        const grad = GRADIENTS[hash(author.name) % GRADIENTS.length];
        return (
          <button
            key={story.id} type="button" disabled={applied}
            onClick={() => (story.is_job_offer ? setSelectedOfferId(realId) : navigate(`/resource-requests/${realId}`))}
            className={`relative flex h-[200px] w-[150px] shrink-0 flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-b ${grad} p-3.5 text-left shadow-[0_14px_26px_-16px_rgba(11,52,69,0.55)] ring-1 ring-white/60 transition duration-300 ${applied ? "opacity-70" : "hover:-translate-y-1 hover:shadow-[0_22px_34px_-16px_rgba(11,52,69,0.6)]"}`}
          >
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/10" />
            <div className="relative flex items-center gap-2">
              <Avatar src={author.logo} name={author.name} size={28} className="ring-2 ring-white/80" />
              <p className="truncate text-[11px] font-semibold text-white">{author.name}</p>
            </div>
            <h3 className="relative line-clamp-4 text-[13px] font-extrabold leading-tight text-white">{story.title || "Demande sans titre"}</h3>
            <div className="relative">
              {applied ? (
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#0F9691]">Postulé</span>
              ) : (story.budget_min || story.budget_max) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-semibold text-white"><Banknote size={10} /> {story.budget_min || 0}-{story.budget_max || 0} €</span>
              )}
            </div>
          </button>
        );
      })}
      {visibleStories.length === 0 && <p className="w-full py-8 text-center text-xs font-medium text-slate-500">Aucune nouvelle demande pour le moment.</p>}
    </div>
  );

  const publicationsSection = (
    <section id="my-posts" className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between px-5 py-5">
        <h2 className="text-base font-extrabold text-[#0B3445] dark:text-white">Mes publications</h2>
        <StatusBadge tone="teal">{visibleMine.length}</StatusBadge>
      </div>
      <div className="px-4 pb-5 sm:px-5">
        {visibleMine.length === 0 ? (
          <Empty compact text={isStudent ? "Vos candidatures et propositions apparaissent dans le suivi d'activité." : "Vous n'avez pas encore publié de besoin."} />
        ) : (
          <div className="space-y-5">
            {visibleMine.map((post) => (
              <div key={`req-${post.id}`} id={`request-${post.id}`}>
                <PostCard post={{ ...post, id: `req-${post.id}`, real_id: post.id }} mine avatarUrl={avatarUrl} {...cardProps} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const companiesSection = myCompanies.length > 0 && (
    <section className={`${card} p-5`}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-[#0B3445] dark:text-white">Mes entreprises</h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Vous faites partie de l'équipe</p>
        </div>
        <StatusBadge tone="teal">{myCompanies.length}</StatusBadge>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {myCompanies.map((c) => (
          <button key={c.id} type="button" onClick={() => { setSelectedCompany(c); setCompanySource("profile"); }}
            className="flex flex-col items-center rounded-2xl bg-white/60 p-4 ring-1 ring-white/90 transition duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_18px_30px_-18px_rgba(11,52,69,0.35)] hover:ring-[#16B8B1]/30 dark:bg-white/5 dark:ring-white/10">
            <Avatar src={fileUrl(c.logo_path)} name={c.name} size={56} rounded="rounded-2xl" fit="contain" className="mb-3" />
            <span className="line-clamp-2 text-center text-xs font-bold text-[#0B3445] dark:text-slate-200">{c.name}</span>
            {c.city && <span className="mt-1 text-[11px] font-medium text-slate-500">{c.city}</span>}
          </button>
        ))}
      </div>
    </section>
  );

  const segment = (on) =>
    `rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${on ? "bg-white text-[#0B3445] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 hover:text-[#0B3445] dark:text-slate-400"}`;

  const selectCls = "w-full rounded-xl border-0 bg-white/80 px-3 py-2.5 text-xs font-semibold text-[#0B3445] outline-none ring-1 ring-[#0B3445]/10 focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10";

  const hasActiveFilters = Boolean(feedSearch.trim()) || feedFilter !== "all" || activeFilterCount > 0;

  return (
    <AppShell>
      <style>{STYLES}</style>
      <style>{LOCAL_CSS}</style>
      <JakartaStyle />
      {/* Fond transparent : le fond Aqua flottant d'AppShell reste visible */}
      <div className={`${JAKARTA} ts-root min-h-full bg-transparent px-3 py-5 sm:px-5 lg:px-7`}>
        <div className="mx-auto max-w-[1280px] space-y-5">
          {isStudent && !loading && <ReminderBanner ev={nextInterview} now={now} />}

          {loading ? (
            <FeedSkeleton />
          ) : (
            <div key={tab} className="ts-fade">
              {tab === "home" && (
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
                  {/* ───────── Colonne principale : le fil ───────── */}
                  <div className="min-w-0 space-y-5">
                    {isStudent ? (
                      <RadarStrip
                        items={radarItems.slice(0, 8)}
                        profileFound={radar?.profile_found !== false}
                        completeness={radar?.profile?.completeness}
                        tip={radar?.profile?.tips?.[0]}
                        onOpen={openRadarItem}
                      />
                    ) : (
                      <section className={`${card} p-5`}>
                        <div className="mb-3 flex items-center justify-between">
                          <h2 className="text-base font-extrabold text-[#0B3445] dark:text-white">À la une pour vous</h2>
                          <StatusBadge tone="slate">{visibleStories.length} nouveauté{visibleStories.length > 1 ? "s" : ""}</StatusBadge>
                        </div>
                        <StoriesRail />
                      </section>
                    )}

                    {/* Offres diffusées par l'université de l'étudiant */}
                    {isStudent && (
                      <UniversityOffersStrip
                        offers={uniOffers}
                        profile={uniProfile}
                        focusId={focusUniOffer}
                        onOpenJobOffer={(id) => setSelectedOfferId(id)}
                        onChanged={() => loadData(true)}
                      />
                    )}

                    {/* Composer (entreprises) */}
                    {isCompany && (
                      <section className={`${card} flex items-center gap-3 p-3.5`}>
                        <Avatar src={avatarUrl} name={user?.name} size={44} />
                        <button onClick={() => openCreate()} className="group flex h-11 flex-1 items-center justify-between rounded-full bg-white/70 px-5 text-left text-[13.5px] font-medium text-slate-500 ring-1 ring-white/90 transition hover:bg-white hover:ring-[#16B8B1] dark:bg-white/5 dark:text-slate-400 dark:ring-white/10">
                          <span className="truncate">Quel besoin souhaitez-vous publier, {firstName} ?</span>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] transition group-hover:rotate-90"><Plus size={15} strokeWidth={3} /></span>
                        </button>
                      </section>
                    )}

                    {/* Recherche + filtres compacts, flottants */}
                    <section className={`${card} sticky top-24 z-20 p-2.5`}>
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <label className="relative block flex-1">
                          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input type="text" value={feedSearch} onChange={(e) => setFeedSearch(e.target.value)} placeholder="Rechercher un besoin, une compétence, une entreprise…"
                            aria-label="Rechercher dans le fil"
                            className="h-[42px] w-full rounded-2xl border border-transparent bg-white/70 pl-11 pr-10 text-sm font-medium text-[#0B3445] outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/10 dark:bg-white/5 dark:text-white dark:focus:bg-white/10" />
                          {feedSearch && <button onClick={() => setFeedSearch("")} aria-label="Effacer" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/10"><X size={14} /></button>}
                        </label>

                        <div className="flex items-center gap-2">
                          <div className="flex gap-1 rounded-xl bg-white/60 p-1 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
                            {[["all", "Tout"], ["requests", "Demandes"], ["offers", "Offres"]].map(([id, label]) => (
                              <button key={id} onClick={() => setFeedFilter(id)} aria-pressed={feedFilter === id} className={segment(feedFilter === id)}>{label}</button>
                            ))}
                          </div>

                          <div className="relative" ref={filtersRef}>
                            <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-label="Filtres et tri"
                              className={`relative flex h-[42px] w-[42px] items-center justify-center rounded-xl ring-1 transition ${showFilters || activeFilterCount ? "bg-[#16B8B1]/15 text-[#0F9691] ring-[#16B8B1]/40" : "bg-white/60 text-slate-500 ring-white/90 hover:bg-white dark:bg-white/5 dark:ring-white/10"}`}>
                              <SlidersHorizontal size={16} />
                              {activeFilterCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16B8B1] px-1 text-[9px] font-extrabold text-[#0B1F33]">{activeFilterCount}</span>}
                            </button>
                            {showFilters && (
                              <div className="ts-pop absolute right-0 top-full z-30 mt-2 w-[280px] space-y-3.5 rounded-2xl bg-white/95 p-4 shadow-[0_28px_60px_-24px_rgba(11,52,69,0.5)] ring-1 ring-white backdrop-blur-xl dark:bg-[#102242] dark:ring-white/10">
                                <div>
                                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Trier par</p>
                                  <div className="flex gap-1 rounded-xl bg-[#0B3445]/5 p-1 dark:bg-white/5">
                                    {SORTS.map((s) => (
                                      <button key={s.id} type="button" onClick={() => setFeedSort(s.id)} aria-pressed={feedSort === s.id} className={`flex-1 ${segment(feedSort === s.id)}`}>{s.label}</button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <label htmlFor="feed-city" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Localisation</label>
                                  <select id="feed-city" value={feedCity} onChange={(e) => setFeedCity(e.target.value)} className={selectCls}>
                                    <option value="">Toutes les villes</option>
                                    {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                                  </select>
                                </div>
                                {contractOptions.length > 0 && (
                                  <div>
                                    <label htmlFor="feed-contract" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Contrat</label>
                                    <select id="feed-contract" value={feedContract} onChange={(e) => setFeedContract(e.target.value)} className={selectCls}>
                                      <option value="">Tous les contrats</option>
                                      {contractOptions.map((c) => <option key={c} value={c}>{CONTRACT_LABELS[String(c).toLowerCase()] || c}</option>)}
                                    </select>
                                  </div>
                                )}
                                <div className="flex items-center justify-between pt-1">
                                  <button type="button" onClick={resetFilters} disabled={!activeFilterCount} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-[#0F9691] disabled:opacity-40"><RotateCcw size={12} /> Réinitialiser</button>
                                  <button type="button" onClick={() => setShowFilters(false)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#16B8B1]/15 px-3 py-1.5 text-xs font-bold text-[#0F9691]"><Check size={12} /> Appliquer</button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {(feedCity || feedContract || feedSort !== "recent") && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
                          {feedSort !== "recent" && <button onClick={() => setFeedSort("recent")} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[11px] font-bold text-[#0F9691]">{SORTS.find((s) => s.id === feedSort)?.label} <X size={10} /></button>}
                          {feedCity && <button onClick={() => setFeedCity("")} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[11px] font-bold text-[#0F9691]">{feedCity} <X size={10} /></button>}
                          {feedContract && <button onClick={() => setFeedContract("")} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[11px] font-bold text-[#0F9691]">{CONTRACT_LABELS[String(feedContract).toLowerCase()] || feedContract} <X size={10} /></button>}
                        </div>
                      )}
                    </section>

                    {error && (
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-rose-50/90 p-4 text-sm font-medium text-rose-600 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20">
                        <span className="flex items-center gap-2"><AlertCircle size={16} /> {error}</span>
                        <button onClick={() => loadData()} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 active:scale-95">Réessayer</button>
                      </div>
                    )}

                    {!error && visibleFeed.length === 0 ? (
                      <div className={`${card} p-10`}>
                        <Empty text={hasActiveFilters ? "Aucune publication ne correspond à votre recherche ou à vos filtres." : "Aucune publication pour le moment."} />
                        {hasActiveFilters && (
                          <div className="mt-4 flex justify-center">
                            <button onClick={() => { setFeedSearch(""); setFeedFilter("all"); resetFilters(); }} className="inline-flex items-center gap-1.5 rounded-xl bg-[#16B8B1]/12 px-4 py-2 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20"><RotateCcw size={13} /> Tout réinitialiser</button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {visibleFeed.map((post, i) => (
                          <div key={post.id} className="ma-rise" style={{ animationDelay: `${Math.min(i, 5) * 60}ms` }}>
                            <PostCard post={post} mine={isMine(post)} avatarUrl={avatarUrl} {...cardProps} />
                          </div>
                        ))}
                      </div>
                    )}

                    {feedPage < feedLastPage && !feedSearch && (
                      <button onClick={loadMore} disabled={loadingMore} className="mx-auto flex items-center gap-2 rounded-xl bg-white/80 px-5 py-2.5 text-[13px] font-bold text-[#0B3445] ring-1 ring-white/90 shadow-sm transition hover:ring-[#16B8B1] active:scale-[0.98] disabled:opacity-60 dark:bg-white/10 dark:text-white dark:ring-white/10">
                        {loadingMore ? <Loader2 size={15} className="animate-spin" /> : <TrendingUp size={15} />} Charger plus de publications
                      </button>
                    )}

                    <section className={`${card} relative overflow-hidden p-7 text-center`}>
                      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#16B8B1]/20 blur-2xl" />
                      <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-8 h-40 w-40 rounded-full bg-[#E4DCFF]/70 blur-2xl" />
                      <h2 className="relative text-lg font-extrabold tracking-tight text-[#0B3445] dark:text-white">Découvrez les entreprises du réseau</h2>
                      <p className="relative mx-auto mt-2 max-w-md text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">Explorez les organisations partenaires, trouvez de nouvelles opportunités et connectez-vous avec les recruteurs.</p>
                      <button onClick={() => setTab("companies")} className={`${btnPrimary} relative mt-5`}><Globe size={15} /> Découvrir le réseau</button>
                    </section>
                  </div>

                  {/* ───────── Colonne secondaire : contexte ───────── */}
                  <aside className="hidden lg:block">
                    <div className="sticky top-24 space-y-5">
                      {/* Carte profil */}
                      <section className={`${card} ${lift} overflow-hidden`}>
                        <div className="relative h-20 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]">
                          <span aria-hidden="true" className="absolute -right-6 -top-10 h-28 w-28 rounded-full bg-white/60 blur-2xl" />
                          <span aria-hidden="true" className="absolute -bottom-10 left-8 h-20 w-20 rounded-full bg-[#16B8B1]/30 blur-2xl" />
                        </div>
                        <div className="relative z-10 -mt-10 px-5 pb-5">
                          <div className="flex items-end justify-between gap-3">
                            <Avatar src={avatarUrl} name={user?.name} size={72} className="ma-float shadow-[0_14px_24px_-12px_rgba(11,52,69,0.55)] ring-4 ring-white dark:ring-[#102242]" />
                            {isStudent && typeof completion === "number" && <CompletionRing value={completion} />}
                          </div>
                          <p className="mt-3 truncate text-base font-extrabold text-[#0B3445] dark:text-white">{user?.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="teal">{isCompany ? "Entreprise" : "Talent"}</StatusBadge>
                            {isStudent && availability.length > 0 && <StatusBadge tone="sky">Disponible</StatusBadge>}
                          </div>
                          <div className="mt-4 grid grid-cols-3 gap-2">
                            {isStudent ? (
                              <>
                                <MiniStat value={applications.length} label="Candidatures" />
                                <MiniStat value={upcomingInterviews} label="Entretiens" />
                                <MiniStat value={activeMissions} label="Missions" />
                              </>
                            ) : (
                              <>
                                <MiniStat value={visibleMine.length} label="Besoins" />
                                <MiniStat value={received.length} label="Propositions" />
                                <MiniStat value={activeMissions} label="Missions" />
                              </>
                            )}
                          </div>
                          {isStudent && typeof completion === "number" && completion < 100 && (
                            <button onClick={() => navigate("/profile")} className="mt-3 w-full rounded-xl bg-[#16B8B1]/12 py-2.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">Compléter mon profil</button>
                          )}
                        </div>
                      </section>

                      {isStudent && (
                        <>
                          <AgendaMini events={events} now={now} onSeeAll={() => { setSection("agenda"); setTab("profile"); }} />

                          <section className={`${card} p-5`}>
                            <h3 className="mb-3 text-sm font-extrabold text-[#0B3445] dark:text-white">Cette semaine</h3>
                            <p className="mb-4 text-xs font-medium leading-5 text-slate-600 dark:text-slate-300">{report.summary}</p>
                            <GoalsMini goals={report.goals} />
                            <button onClick={() => { setSection("report"); setTab("profile"); }} className="mt-3 w-full rounded-xl py-2.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/10 dark:text-[#5EE0DA]">Voir le rapport →</button>
                          </section>

                          <SkillGapMini gaps={gaps} onSeeAll={() => { setSection("skills"); setTab("profile"); }} />
                        </>
                      )}

                      {!isStudent && myCompanies.length > 0 && (
                        <section className={`${card} p-5`}>
                          <h3 className="mb-3 text-sm font-extrabold text-[#0B3445] dark:text-white">Mes entreprises</h3>
                          <div className="space-y-1">
                            {myCompanies.map((c) => (
                              <button key={c.id} onClick={() => { setSelectedCompany(c); setCompanySource("profile"); }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:translate-x-0.5 hover:bg-white/70 dark:hover:bg-white/5">
                                <Avatar src={fileUrl(c.logo_path)} name={c.name} size={36} rounded="rounded-xl" fit="contain" />
                                <div className="min-w-0"><p className="truncate text-xs font-bold text-[#0B3445] dark:text-slate-200">{c.name}</p><p className="text-[11px] font-medium text-slate-500">Salarié</p></div>
                              </button>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Raccourcis : ♥ = offres, 🔖 = demandes enregistrées */}
                      <section className={`${card} p-5`}>
                        <h3 className="mb-3 text-sm font-extrabold text-[#0B3445] dark:text-white">Raccourcis</h3>
                        <div className="grid grid-cols-2 gap-2">
                          <button onClick={() => setShowSavedOffersModal(true)} title="Offres d'emploi en favori (cœur)" className="group flex items-center gap-2.5 rounded-xl bg-white/60 p-2.5 text-left ring-1 ring-white/90 transition hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_14px_24px_-16px_rgba(11,52,69,0.35)] dark:bg-white/5 dark:ring-white/10">
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm transition group-hover:scale-105 ${TILE.rose}`}><Heart size={14} /></span>
                            <span className="text-xs font-bold text-[#0B3445] dark:text-slate-200">Offres <span className="text-slate-400">· {savedOffers.length}</span></span>
                          </button>
                          <button onClick={() => setShowFavoritesModal(true)} title="Demandes enregistrées (signet)" className="group flex items-center gap-2.5 rounded-xl bg-white/60 p-2.5 text-left ring-1 ring-white/90 transition hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_14px_24px_-16px_rgba(11,52,69,0.35)] dark:bg-white/5 dark:ring-white/10">
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm transition group-hover:scale-105 ${TILE.blue}`}><Bookmark size={14} /></span>
                            <span className="text-xs font-bold text-[#0B3445] dark:text-slate-200">Demandes <span className="text-slate-400">· {favorites.length}</span></span>
                          </button>
                        </div>
                      </section>
                    </div>
                  </aside>
                </div>
              )}

              {tab === "profile" && isStudent && (
                <div className="mx-auto max-w-5xl space-y-5">
                  <nav className={`${card} ts-noscroll flex gap-1 overflow-x-auto p-1.5`} aria-label="Sections">
                    {SECTIONS.map((s) => (
                      <button key={s.id} type="button" onClick={() => setSection(s.id)} aria-current={section === s.id ? "page" : undefined}
                        className={`shrink-0 rounded-xl px-4 py-2 text-[13px] font-bold transition ${section === s.id ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)]" : "text-slate-500 hover:bg-white/70 dark:text-slate-400 dark:hover:bg-white/10"}`}>
                        {s.label}
                        {s.id === "skills" && gaps.length > 0 && <span className="ml-2 rounded-full bg-white/50 px-1.5 py-0.5 text-[10px]">{gaps.length}</span>}
                      </button>
                    ))}
                  </nav>

                  <div key={section} className="ts-fade space-y-5">
                    {section === "overview" && (
                      <>
                        <NextEvent ev={nextInterview} now={now} />
                        <WeeklyReport report={report} compact />
                        <div className="grid gap-5 lg:grid-cols-2">
                          <SkillGaps gaps={gaps} limit={3} onAdd={handleAddSkill} addingId={addingSkill} />
                          <AgendaMini events={events} now={now} onSeeAll={() => setSection("agenda")} />
                        </div>
                        <ActivityOverview items={activityItems} filter="all" onFilter={() => {}} limit={5} showFilters={false} />
                      </>
                    )}
                    {section === "report" && <WeeklyReport report={report} />}
                    {section === "agenda" && (
                      <>
                        <NextEvent ev={nextInterview} now={now} />
                        <AgendaPanel events={events} now={now} />
                      </>
                    )}
                    {section === "skills" && <SkillGaps gaps={gaps} onAdd={handleAddSkill} addingId={addingSkill} />}
                    {section === "activity" && (
                      <>
                        <ActivityOverview items={activityItems} filter={activityFilter} onFilter={setActivityFilter} limit={12} />
                        {companiesSection}
                        {publicationsSection}
                      </>
                    )}
                  </div>
                </div>
              )}

              {tab === "profile" && !isStudent && (
                <div className="mx-auto max-w-4xl space-y-5">
                  <section className={`${card} overflow-hidden`}>
                    <div className="flex items-center gap-3 p-4 sm:p-5">
                      <Avatar src={avatarUrl} name={user?.name} size={48} />
                      <button onClick={() => openCreate()} className="group flex h-12 w-full flex-1 items-center justify-between rounded-full bg-white/70 px-5 text-left text-[15px] font-medium text-slate-500 ring-1 ring-white/90 transition hover:bg-white hover:ring-2 hover:ring-[#16B8B1] dark:bg-white/5 dark:text-slate-400 dark:ring-white/10 dark:hover:bg-white/10">
                        <span>Quel besoin souhaitez-vous publier, {firstName} ?</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] transition group-hover:rotate-90"><Plus size={16} strokeWidth={3} /></span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 p-4 pt-0 sm:grid-cols-4">
                      {CONTRACT_CHOICES.map((c) => (
                        <button key={c.id} onClick={() => openCreate(c.id)} className="group flex flex-col items-start rounded-2xl bg-white/60 p-4 text-left ring-1 ring-white/90 transition duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_18px_30px_-18px_rgba(11,52,69,0.35)] hover:ring-[#16B8B1]/30 dark:bg-white/5 dark:ring-white/10 dark:hover:bg-white/10">
                          <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition duration-300 group-hover:scale-105 ${c.color}`}><c.icon size={17} /></span>
                          <span className="text-[13px] font-extrabold text-[#0B3445] dark:text-slate-200">{c.label}</span>
                          <span className="mt-0.5 text-[11px] font-medium text-slate-500">{c.hint}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <ActivityOverview items={activityItems} filter={activityFilter} onFilter={setActivityFilter} />
                  {companiesSection}
                  {publicationsSection}
                </div>
              )}

              {tab === "companies" && (
                <div className="mx-auto max-w-6xl space-y-5">
                  <button onClick={() => setTab("home")} className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-[13px] font-bold text-slate-600 ring-1 ring-white/90 shadow-sm transition hover:text-[#0F9691] hover:ring-[#16B8B1] active:scale-[0.98] dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                    <ChevronLeft size={16} /> Retour à l'accueil
                  </button>
                  <CompaniesTab companies={companies} onSelect={(c) => { setSelectedCompany(c); setCompanySource("network"); }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {tab !== "companies" && !isStudent && (
        <button onClick={() => openCreate()} aria-label="Publier un besoin" className="fixed bottom-5 right-5 z-40 flex items-center justify-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] p-3.5 text-[#0B1F33] shadow-[0_12px_24px_-10px_rgba(22,184,177,0.8)] transition hover:scale-105 active:scale-95 lg:hidden">
          <Plus size={24} strokeWidth={2.5} />
        </button>
      )}

      {showCreateModal && <CreateRequestModal onClose={() => setShowCreateModal(false)} onPublish={handlePublish} user={user} isCompany={isCompany} publishing={isPublishing} preset={createPreset} />}
      {showFavoritesModal && <FavoritesModal allRequests={favoritesPool} favorites={favorites} onClose={() => setShowFavoritesModal(false)} onToggleFavorite={toggleFavorite} />}
      {showSavedOffersModal && <SavedOffersModal savedOffers={savedOffers} onClose={() => setShowSavedOffersModal(false)} onToggleSavedOffer={toggleSavedOffer} onSelectOffer={(id) => { setShowSavedOffersModal(false); setSelectedOfferId(id); }} />}
      {selectedCompany && <CompanyModal company={selectedCompany} onClose={() => setSelectedCompany(null)} showJobs={companySource === "network"} onSelectOffer={(id) => setSelectedOfferId(id)} />}
      {editingPost && <EditPostModal post={editingPost} onClose={() => setEditingPost(null)} onSubmit={handleEdit} />}
      {selectedOfferId && <JobOfferDetail offerId={selectedOfferId} onClose={() => setSelectedOfferId(null)} />}
      {historyModalType && <HistoryModal type={historyModalType} sent={sent} received={receivedForModal} missions={missions} onClose={() => setHistoryModalType(null)} />}
      {applyModalRequest && (
        <ApplyToRequestModal
          request={applyModalRequest}
          onClose={() => setApplyModalRequest(null)}
          onSuccess={() => { setApplyModalRequest(null); showToast("Votre proposition a été envoyée avec succès !", "success"); loadData(true); }}
        />
      )}

      {success && <SuccessFlash message={success} onClose={() => setSuccess(null)} />}
    </AppShell>
  );
}