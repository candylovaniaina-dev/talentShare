import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  History, MessageSquare, Eye, CheckCircle,
  XCircle, Clock, AlertCircle, FileText,
  Video, UserCheck, Heart, MessageCircle, Inbox, LoaderCircle,
  CalendarDays, RefreshCw, Activity, Rocket,
  ChevronRight, Search, Filter, RotateCcw, ArrowRight,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

/* ============================================================
   CONFIGURATION DES ÉVÉNEMENTS (tuiles pastel Aqua)
============================================================ */
const T = {
  blue: { tile: "bg-gradient-to-br from-[#E3F0FF] to-[#BBDFFF] text-[#1F5FB0]", dot: "#4F9BF0" },
  amber: { tile: "bg-gradient-to-br from-[#FFF0CF] to-[#FFD98A] text-[#8A5A00]", dot: "#F5A524" },
  green: { tile: "bg-gradient-to-br from-[#C9F3F5] to-[#A8EDE8] text-[#0B6F6B]", dot: "#16B8B1" },
  rose: { tile: "bg-gradient-to-br from-[#FFE9EE] to-[#FFC2CF] text-[#B42343]", dot: "#F27A8F" },
  violet: { tile: "bg-gradient-to-br from-[#EEE9FF] to-[#D6CCFF] text-[#5B49C9]", dot: "#8B7CF0" },
  slate: { tile: "bg-gradient-to-br from-[#EEF3F6] to-[#DCE6EC] text-[#5B7585]", dot: "#94A8B5" },
};

const cfg = (icon, tone) => ({ icon, ...T[tone] });

const ICONS = {
  new_message: cfg(MessageSquare, "blue"),
  offer_viewed: cfg(Eye, "amber"),
  proposal_accepted: cfg(CheckCircle, "green"),
  proposal_declined: cfg(XCircle, "rose"),
  mission_accepted: cfg(CheckCircle, "green"),
  mission_declined: cfg(XCircle, "rose"),
  new_application: cfg(FileText, "green"),
  proposal_sent: cfg(FileText, "green"),
  application_viewed: cfg(Eye, "blue"),
  application_shortlisted: cfg(UserCheck, "violet"),
  application_interview: cfg(Video, "amber"),
  application_accepted: cfg(CheckCircle, "green"),
  application_rejected: cfg(XCircle, "rose"),
  offer_liked: cfg(Heart, "rose"),
  offer_commented: cfg(MessageCircle, "blue"),
  default: cfg(History, "slate"),
};

const API_BASE = "http://127.0.0.1:8001";
const STORAGE_URL = `${API_BASE}/storage`;

const FILTERS = [
  { key: "all", label: "Tout", icon: Activity, types: null },
  { key: "applications", label: "Candidatures", icon: FileText, types: ["new_application", "proposal_sent", "application_viewed", "application_shortlisted", "application_interview", "application_accepted", "application_rejected", "proposal_accepted", "proposal_declined"] },
  { key: "missions", label: "Missions", icon: Rocket, types: ["mission_accepted", "mission_declined"] },
  { key: "messages", label: "Messages", icon: MessageSquare, types: ["new_message"] },
  { key: "social", label: "Interactions", icon: Heart, types: ["offer_liked", "offer_commented"] },
];

const PERIODS = [
  { key: "all", label: "Tout" },
  { key: "today", label: "Aujourd'hui" },
  { key: "week", label: "7 derniers jours" },
  { key: "month", label: "Ce mois-ci" },
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
@keyframes ah-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
.ah-rise { animation: ah-rise .5s cubic-bezier(.22,1,.36,1) backwards }
@media (prefers-reduced-motion: reduce) { .ah-rise { animation: none } }
`;

function formatTime(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function buildImageUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${STORAGE_URL}/${String(pathOrUrl).replace(/^\/+/, "")}`;
}

function ActorAvatar({ actor, size = 48, typeConfig }) {
  const [error, setError] = useState(false);
  const Icon = typeConfig?.icon || History;
  const initials = actor?.name ? actor.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() : null;
  const imageUrl = buildImageUrl(actor?.avatar_path);

  useEffect(() => {
    setError(false);
  }, [actor?.avatar_path]);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {imageUrl && !error ? (
        <img src={imageUrl} alt={actor?.name || "Profil"} onError={() => setError(true)} className="h-full w-full rounded-2xl object-cover ring-2 ring-white shadow-[0_10px_20px_-12px_rgba(11,52,69,.5)]" />
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-[#E4DCFF] to-[#BBDFFF] text-sm font-extrabold text-[#0B3445] ring-2 ring-white">
          {initials || <Icon size={20} />}
        </div>
      )}
      <span className={`absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-white ${typeConfig?.tile || T.slate.tile}`}>
        <Icon size={12} strokeWidth={2.5} />
      </span>
    </div>
  );
}

/* Bande de synthèse unique : les 4 mesures dans une seule surface */
function StatStrip({ items }) {
  const tiles = {
    teal: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
    blue: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
    violet: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
    amber: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  };
  return (
    <div className="ah-rise ts-glass-strong grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] overflow-hidden rounded-[30px]">
      {items.map(({ label, value, icon: Icon, accent, note }, i) => (
        <div key={label} className={`flex items-center gap-4 px-5 py-5 ${i > 0 ? "sm:border-l sm:border-[#0B3445]/[0.07]" : ""}`}>
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/40 shadow-[0_14px_24px_-12px_rgba(11,52,69,.5)] ${tiles[accent] || tiles.teal}`}>
            <Icon size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-[28px] font-extrabold leading-none tracking-tight tabular-nums text-[#0B3445]">{value}</p>
            <p className="mt-1.5 truncate text-xs font-extrabold text-[#0B3445]/70">{label}</p>
            {note && <p className="truncate text-[11px] font-medium text-[#0B3445]/45">{note}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function getTargetUrl(item) {
  if (item.url) return item.url;
  if (item.action_url) return item.action_url;

  const safeId = String(item.id || "");

  if (item.subject_type && item.subject_id) {
    if (item.subject_type.includes("Application")) return `/applications/${item.subject_id}`;
    if (item.subject_type.includes("Proposal")) return `/proposals/${item.subject_id}`;
    if (item.subject_type.includes("Mission")) return `/missions/${item.subject_id}`;
  }

  if (item.type.includes("mission")) return `/missions/${safeId.replace("mission-", "")}`;
  if (item.type.includes("application")) return `/applications/${safeId.replace("app-", "")}`;
  if (item.type.includes("proposal")) return `/proposals/${safeId.replace("proposal-", "")}`;

  return null;
}

const panel = "ah-rise ts-glass rounded-[30px]";

export default function ActivityHistoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCompany = user?.role === "company";

  const [history, setHistory] = useState([]);
  const [sentProposals, setSentProposals] = useState([]);
  const [sentApplications, setSentApplications] = useState([]);
  const [missions, setMissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [activeFilter, setActiveFilter] = useState("all");
  const [activePeriod, setActivePeriod] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const [histRes, proposalsRes, applicationsRes, missionsRes] = await Promise.all([
        api.get("/notifications/history").catch(() => ({ data: { history: [] } })),
        api.get("/proposals/sent").catch(() => ({ data: [] })),
        api.get("/applications").catch(() => ({ data: [] })),
        api.get("/missions").catch(() => ({ data: [] })),
      ]);

      const histData = Array.isArray(histRes.data?.history) ? histRes.data.history : [];
      const proposalsData = Array.isArray(proposalsRes.data) ? proposalsRes.data : [];
      let applicationsData = [];
      if (applicationsRes.data && Array.isArray(applicationsRes.data)) applicationsData = applicationsRes.data;
      else if (applicationsRes.data && Array.isArray(applicationsRes.data.data)) applicationsData = applicationsRes.data.data;

      let missionsData = [];
      if (missionsRes.data && Array.isArray(missionsRes.data)) missionsData = missionsRes.data;
      else if (missionsRes.data && Array.isArray(missionsRes.data.data)) missionsData = missionsRes.data.data;

      setHistory(histData);
      setSentProposals(proposalsData);
      setSentApplications(applicationsData);
      setMissions(missionsData);
    } catch {
      setError("Impossible de charger l'historique.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const mergedItems = useMemo(() => {
    const items = [];

    sentApplications.forEach((app) => {
      const talentName = app.user?.name || app.professional_profile?.user?.name || "le talent";
      const talentAvatar = app.user?.avatar_path || app.professional_profile?.user?.avatar_path || app.professional_profile?.avatar_path;
      const companyName = app.job_offer?.company?.name || app.company?.name || "l'entreprise";
      const companyAvatar = app.job_offer?.company?.logo_path || app.company?.logo_path;
      const offerTitle = app.job_offer?.title || app.offer?.title || "une offre";

      items.push({
        id: `app-${app.id}`,
        type: "new_application",
        title: isCompany ? "Candidature reçue" : "Candidature envoyée",
        body: isCompany
          ? `${talentName} a postulé à votre offre « ${offerTitle} »`
          : `Vous avez postulé pour « ${offerTitle} »`,
        created_at: app.created_at,
        url: `/applications/${app.id}`,
        actor: {
          name: isCompany ? talentName : companyName,
          avatar_path: isCompany ? talentAvatar : companyAvatar,
        },
      });
    });

    sentProposals.forEach((p) => {
      const talentName = p.profile?.user?.name || "le talent";
      const talentAvatar = p.profile?.user?.avatar_path || p.profile?.avatar_path;
      const companyName = p.to_company?.name || p.resource_request?.company?.name || "l'entreprise";
      const companyAvatar = p.to_company?.logo_path || p.resource_request?.company?.logo_path;
      const reqTitle = p.resource_request?.title || "une demande";

      items.push({
        id: `proposal-${p.id}`,
        type: "proposal_sent",
        title: isCompany ? "Proposition envoyée" : "Candidature (Demande)",
        body: isCompany
          ? `Vous avez proposé une offre à ${talentName} pour « ${reqTitle} »`
          : `Vous avez postulé à « ${reqTitle} »`,
        created_at: p.created_at,
        url: `/proposals/${p.id}`,
        actor: {
          name: isCompany ? talentName : companyName,
          avatar_path: isCompany ? talentAvatar : companyAvatar,
        },
      });
    });

    missions.forEach((m) => {
      const talentName = m.profile?.user?.name || "le talent";
      const talentAvatar = m.profile?.user?.avatar_path || m.profile?.avatar_path;
      const companyName = m.requesting_company?.name || "l'entreprise";
      const companyAvatar = m.requesting_company?.logo_path || m.requesting_company?.logo_url;
      const missionTitle = m.title || m.proposal?.resource_request?.title || m.resource_offer?.title || m.job_offer?.title || `Mission de ${talentName}`;

      let title = "Mission créée";
      let body = "";

      if (m.status === "planned") {
        title = isCompany ? "Mission planifiée" : "Mission acceptée";
        body = isCompany ? `La mission « ${missionTitle} » est prête à démarrer avec ${talentName}.` : `Mission « ${missionTitle} » chez ${companyName}.`;
      } else if (m.status === "active") {
        title = isCompany ? "Mission démarrée" : "Mission en cours";
        body = isCompany ? `La mission « ${missionTitle} » a démarré avec ${talentName}.` : `Mission « ${missionTitle} » chez ${companyName}.`;
      } else if (m.status === "completed") {
        title = "Mission terminée";
        body = isCompany ? `La mission « ${missionTitle} » avec ${talentName} est terminée.` : `Mission « ${missionTitle} » chez ${companyName} terminée.`;
      } else if (m.status === "cancelled") {
        title = "Mission annulée";
        body = `La mission « ${missionTitle} » a été annulée.`;
      } else if (m.status === "trial") {
        title = "Période d'essai";
        body = `La mission « ${missionTitle} » est en période d'essai.`;
      } else if (m.status === "pending_employee") {
        title = "En attente du talent";
        body = `En attente de la réponse de ${talentName} pour « ${missionTitle} ».`;
      }

      items.push({
        id: `mission-${m.id}`,
        type: "mission_accepted",
        title,
        body,
        created_at: m.created_at,
        url: `/missions/${m.id}`,
        actor: {
          name: isCompany ? talentName : companyName,
          avatar_path: isCompany ? talentAvatar : companyAvatar,
        },
      });
    });

    history.forEach((group) => {
      if (Array.isArray(group.items)) {
        group.items.forEach((it) => {
          if (!items.find((existing) => existing.id === it.id)) {
            items.push(it);
          }
        });
      }
    });

    return items.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [history, sentProposals, sentApplications, missions, isCompany]);

  const filteredHistory = useMemo(() => {
    const filterConfig = FILTERS.find((filter) => filter.key === activeFilter);
    const query = searchTerm.trim().toLocaleLowerCase("fr");
    const now = new Date();

    const groups = {};
    mergedItems.forEach((item) => {
      const matchesType = !filterConfig?.types || filterConfig.types.includes(item.type);
      const searchableText = [item.title, item.body, item.actor?.name, item.type].filter(Boolean).join(" ").toLocaleLowerCase("fr");

      let matchesPeriod = true;
      const itemDate = new Date(item.created_at);
      if (activePeriod === "today") matchesPeriod = itemDate.toDateString() === now.toDateString();
      else if (activePeriod === "week") matchesPeriod = itemDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      else if (activePeriod === "month") matchesPeriod = itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();

      if (matchesType && matchesPeriod && (!query || searchableText.includes(query))) {
        const dateKey = itemDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
        if (!groups[dateKey]) groups[dateKey] = { date: dateKey, label: dateKey, items: [] };
        groups[dateKey].items.push(item);
      }
    });

    return Object.values(groups);
  }, [mergedItems, activeFilter, activePeriod, searchTerm]);

  const allItems = useMemo(() => mergedItems, [mergedItems]);
  const countsByFilter = useMemo(() => {
    const counts = {};
    FILTERS.forEach((filter) => { counts[filter.key] = allItems.filter((item) => !filter.types || filter.types.includes(item.type)).length; });
    return counts;
  }, [allItems]);

  const activityTypes = useMemo(() => ({
    applications: allItems.filter((item) => FILTERS[1].types.includes(item.type)).length,
    missions: allItems.filter((item) => FILTERS[2].types.includes(item.type)).length,
    messages: allItems.filter((item) => FILTERS[3].types.includes(item.type)).length,
    social: allItems.filter((item) => FILTERS[4].types.includes(item.type)).length,
  }), [allItems]);

  const recentActivities = allItems.slice(0, 5);

  const resetFilters = () => {
    setActiveFilter("all");
    setActivePeriod("all");
    setSearchTerm("");
  };
  const hasActiveFilters = activeFilter !== "all" || activePeriod !== "all" || searchTerm.trim() !== "";

  return (
    <AppShell>
      <style>{CSS}</style>

      <div className="w-full space-y-5 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B3445]">
        <StatStrip items={[
          { label: isCompany ? "Candidatures reçues" : "Candidatures", value: activityTypes.applications, icon: FileText, accent: "blue", note: "Offres & demandes" },
          { label: "Missions", value: activityTypes.missions, icon: Rocket, accent: "teal", note: "Suivi des missions" },
          { label: "Messages", value: activityTypes.messages, icon: MessageSquare, accent: "violet", note: "Nouveaux messages" },
          { label: "Interactions", value: activityTypes.social, icon: Heart, accent: "amber", note: "J'aime et commentaires" },
        ]} />

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <main className="min-w-0 space-y-5">

            {/* BARRE DE FILTRES */}
            <div className={`${panel} p-4 sm:p-5`}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2.5 text-sm font-extrabold text-[#0B3445]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_10px_18px_-10px_rgba(22,184,177,.9)]"><Filter size={15} /></span>
                  Filtrer l'historique
                </div>
                <div className="flex w-full items-center gap-2.5 rounded-2xl bg-white/80 px-4 py-2.5 ring-1 ring-white transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1]/50 lg:max-w-xs">
                  <Search size={16} className="shrink-0 text-[#0B3445]/40" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Rechercher…"
                    className="w-full !rounded-none !border-0 !bg-transparent !p-0 text-sm text-[#0B3445] !shadow-none placeholder:text-[#0B3445]/40 focus:!outline-none focus:!ring-0 focus:!shadow-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {FILTERS.map((filter) => {
                    const Icon = filter.icon;
                    const active = activeFilter === filter.key;
                    return (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => setActiveFilter(filter.key)}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                          active
                            ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_22px_-12px_rgba(22,184,177,.9)]"
                            : "bg-white/70 text-[#0B3445]/65 ring-1 ring-white hover:bg-white hover:text-[#0B3445]"
                        }`}
                      >
                        <Icon size={14} />
                        {filter.label}
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${active ? "bg-white/40" : "bg-[#0B3445]/[0.07] text-[#0B3445]/50"}`}>{countsByFilter[filter.key]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="hidden h-5 w-px bg-[#0B3445]/10 sm:block" />

                <select value={activePeriod} onChange={(e) => setActivePeriod(e.target.value)} className="!rounded-2xl px-3.5 py-2 text-xs font-bold text-[#0B3445]/75 outline-none">
                  {PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>

                {hasActiveFilters && (
                  <button onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50">
                    <RotateCcw size={14} /> Effacer
                  </button>
                )}
              </div>
            </div>

            {/* LISTE DE L'HISTORIQUE */}
            <section className={`${panel} overflow-hidden`}>
              <div className="flex items-center justify-between border-b border-[#0B3445]/8 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#5EE0DA] to-[#16B8B1]" />
                  <h2 className="text-base font-extrabold tracking-tight text-[#0B3445]">Activité récente</h2>
                  {refreshing && <LoaderCircle size={14} className="animate-spin text-[#16B8B1]" />}
                </div>

                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => load({ quiet: true })} disabled={refreshing} aria-label="Actualiser" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/70 text-[#0B3445]/60 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691] disabled:opacity-50">
                    <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
                  </button>
                  {activeFilter === "missions" && (
                    <Link
                      to="/missions"
                      className="inline-flex items-center gap-2 rounded-xl bg-white/70 px-3.5 py-2 text-xs font-bold text-[#0B3445]/70 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691]"
                    >
                      Voir tout
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-6">
                {error ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 shrink-0 text-rose-600" size={18} />
                      <div>
                        <p className="text-sm font-bold text-rose-700">Chargement impossible</p>
                        <button type="button" onClick={() => load()} className="mt-2 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"><RefreshCw size={12} /> Réessayer</button>
                      </div>
                    </div>
                  </div>
                ) : loading ? (
                  <div className="flex flex-col items-center justify-center py-16"><LoaderCircle size={28} className="animate-spin text-[#16B8B1]" /><p className="mt-3 text-sm font-semibold text-[#0B3445]/55">Chargement...</p></div>
                ) : filteredHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-[#C9F3F5] to-[#E4DCFF] text-[#0F9691]">{searchTerm ? <Search size={26} /> : <Inbox size={28} strokeWidth={1.6} />}</span>
                    <h3 className="mt-4 text-base font-extrabold tracking-tight text-[#0B3445]">{searchTerm ? "Aucun résultat" : "Aucune activité"}</h3>
                    <p className="mt-1 max-w-xs text-xs text-[#0B3445]/50">{searchTerm ? "Essayez un autre mot-clé." : "Vos candidatures, missions et messages apparaîtront ici."}</p>
                    {hasActiveFilters && (
                      <button onClick={resetFilters} className="mt-4 rounded-xl bg-white/80 px-4 py-2 text-xs font-bold text-[#0B3445]/70 ring-1 ring-white transition hover:bg-white">Réinitialiser</button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-7">
                    {filteredHistory.map((group, groupIndex) => (
                      <div key={group.date || group.label || groupIndex}>
                        <div className="mb-3 flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C9F3F5] to-[#A8EDE8] text-[#0B6F6B]"><CalendarDays size={14} /></span>
                          <h3 className="text-[13px] font-extrabold capitalize text-[#0B3445]/75">{group.label || group.date}</h3>
                          <div className="h-px flex-1 bg-gradient-to-r from-[#0B3445]/10 to-transparent" />
                        </div>
                        <div className="relative ml-3.5 space-y-3 border-l-2 border-[#0B3445]/[0.07] pl-4 sm:ml-4 sm:pl-6">
                          {group.items.map((item, itemIndex) => {
                            const c = ICONS[item.type] || ICONS.default;
                            const targetUrl = getTargetUrl(item);

                            return (
                              <div
                                key={item.id ?? `${group.date}-${item.type}-${itemIndex}`}
                                onClick={() => targetUrl && navigate(targetUrl)}
                                className={`group relative rounded-[22px] bg-white/60 p-4 ring-1 ring-white transition duration-200 hover:bg-white/95 hover:shadow-[0_20px_36px_-22px_rgba(11,52,69,.45)] ${targetUrl ? "cursor-pointer" : ""}`}
                              >
                                <span className="absolute -left-[22px] top-7 h-3 w-3 rounded-full border-2 border-white sm:-left-[32px]" style={{ background: c.dot, boxShadow: `0 0 10px ${c.dot}99` }} />
                                <div className="flex items-start gap-3.5">
                                  <ActorAvatar actor={item.actor} typeConfig={c} size={44} />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
                                      <div className="min-w-0">
                                        <h4 className="text-sm font-extrabold leading-tight tracking-tight text-[#0B3445] transition group-hover:text-[#0F9691]">{item.title || "Activité"}</h4>
                                        {item.body && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#0B3445]/60">{item.body}</p>}
                                      </div>
                                      <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#0B3445]/50 ring-1 ring-white"><Clock size={12} />{formatTime(item.created_at) || "—"}</span>
                                    </div>
                                  </div>
                                  {targetUrl && (
                                    <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#0B3445]/40 transition group-hover:bg-[#16B8B1] group-hover:text-white sm:flex">
                                      <ChevronRight size={16} />
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </main>

          {/* PANNEAU LATÉRAL */}
          <aside className="space-y-5 xl:sticky xl:top-[104px]">
            <section className={`${panel} p-5`}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_22px_-12px_rgba(22,184,177,.9)]"><Activity size={17} /></span>
                <h2 className="text-sm font-extrabold tracking-tight text-[#0B3445]">Dernières activités</h2>
              </div>
              <div className="mt-4 space-y-1">
                {recentActivities.length === 0 ? (
                  <p className="text-xs text-[#0B3445]/45">Aucune activité.</p>
                ) : (
                  recentActivities.map((item, i) => {
                    const c = ICONS[item.type] || ICONS.default;
                    const targetUrl = getTargetUrl(item);
                    return (
                      <button
                        key={item.id ?? i}
                        type="button"
                        onClick={() => targetUrl && navigate(targetUrl)}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition hover:translate-x-0.5 hover:bg-white/70"
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.dot, boxShadow: `0 0 8px ${c.dot}88` }} />
                        <span className="min-w-0 flex-1 truncate font-bold text-[#0B3445]/75">{item.title}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            <section className={`${panel} p-5`}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66] shadow-[0_12px_22px_-12px_rgba(139,124,240,.9)]"><Rocket size={17} /></span>
                <h2 className="text-sm font-extrabold tracking-tight text-[#0B3445]">Vue d'ensemble</h2>
              </div>
              <div className="mt-5 space-y-4">
                {[
                  { label: isCompany ? "Candidatures reçues" : "Candidatures", value: activityTypes.applications, color: "linear-gradient(90deg,#9CCBFF,#4F9BF0)" },
                  { label: "Missions", value: activityTypes.missions, color: "linear-gradient(90deg,#7CF0E8,#16B8B1)" },
                  { label: "Messages", value: activityTypes.messages, color: "linear-gradient(90deg,#CFC6FF,#8B7CF0)" },
                  { label: "Interactions", value: activityTypes.social, color: "linear-gradient(90deg,#FFD479,#F5A524)" },
                ].map((row) => {
                  const percent = allItems.length ? Math.round((row.value / allItems.length) * 100) : 0;
                  return (
                    <div key={row.label}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0B3445]/60">{row.label}</span>
                        <span className="font-extrabold text-[#0B3445]">{row.value}<span className="ml-1 font-semibold text-[#0B3445]/40">· {percent}%</span></span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#0B3445]/[0.07]"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${percent}%`, background: row.color }} /></div>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}