import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  FileSearch,
  GraduationCap,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import Toast from "../components/ui/Toast";
import SuccessFlash from "../components/ui/SuccessFlash";
import { useToast } from "../hooks/useToast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { CONTRACTS, getContractType, activeLabel } from "../utils/contracts";

const STATUS_CONFIG = {
  pending_employee: {
    label: "En attente",
    badge: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    dot: "bg-amber-500",
  },
  trial: {
    label: "Période d'essai",
    badge: "bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
    dot: "bg-violet-500",
  },
  planned: {
    label: "Acceptée",
    badge: "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
    dot: "bg-blue-500",
  },
  active: {
    label: "En cours",
    badge: "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/30 dark:text-[#16B8B1]",
    dot: "bg-[#16B8B1]",
  },
  completed: {
    label: "Terminée",
    badge: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
    dot: "bg-slate-400",
  },
  cancelled: {
    label: "Annulée",
    badge: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
    dot: "bg-rose-500",
  },
};

const TABS = [
  { id: "all", label: "Toutes" },
  { id: "pending", label: "En attente", statuses: ["pending_employee"] },
  { id: "planned", label: "Acceptées", statuses: ["planned"] },
  { id: "trial", label: "Période d'essai", statuses: ["trial"] },
  { id: "active", label: "En cours", statuses: ["active"] },
  { id: "completed", label: "Terminées", statuses: ["completed"] },
  { id: "cancelled", label: "Annulées", statuses: ["cancelled"] },
];

// Filtres par type de contrat
const MISSION_TYPES = [
  { id: "all", label: "Tous les types", icon: LayoutGrid },
  { id: "internship", label: "Stagiaires", icon: GraduationCap },
  { id: "apprenticeship", label: "Alternants", icon: GraduationCap },
  { id: "fixed_term", label: "CDD", icon: CalendarDays },
  { id: "permanent", label: "CDI", icon: Users },
  { id: "sharing", label: "Partage de talent", icon: Building2 },
];

function formatDate(value) {
  if (!value) return "À définir";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "À définir";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getMissionTitle(mission) {
  if (mission?.title) return mission.title;
  if (mission?.resource_offer?.title) return mission.resource_offer.title;
  if (mission?.proposal?.resource_request?.title) return mission.proposal.resource_request.title;
  if (mission?.job_offer?.title) return mission.job_offer.title;
  if (mission?.resource_request?.title) return mission.resource_request.title;

  const companyName = mission?.requesting_company?.name || "votre entreprise";
  const talentName = mission?.profile?.user?.name;

  if (talentName) return `Recrutement chez ${companyName} · ${talentName}`;

  return `Mission #${mission?.id ?? "—"}`;
}

function normalized(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// Le type vient du champ contract_type (calculé par le backend) ; repli sur les anciennes données
function getMissionType(mission) {
  return getContractType(mission) ?? "other";
}

export default function Missions() {
  const { user } = useAuth();

  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const [activeTab, setActiveTab] = useState("all");
  const [activeType, setActiveType] = useState("all");
  const [search, setSearch] = useState("");
  const [success, setSuccess] = useState(null);

  const { toast, show: baseShowToast, close: closeToast } = useToast();

  // Succès → modal ; autres types (error, info) → toast
  const showToast = (message, type) => {
    if (type === "success") setSuccess(message);
    else baseShowToast(message, type);
  };

  const load = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await api.get("/missions");
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];

      setMissions(data);
      setError(null);
    } catch (err) {
      console.error("Erreur missions:", err.response?.data || err.message);

      setError(
        "Impossible de charger les missions. Vérifiez votre connexion puis réessayez."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();

    const interval = window.setInterval(() => {
      load(true);
    }, 30000);

    return () => window.clearInterval(interval);
  }, []);

  const acceptMission = async (id) => {
    setActionLoading(id);

    try {
      await api.post(`/missions/${id}/accept`);

      showToast("Mission acceptée.", "success");
      await load(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur serveur", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const declineMission = async (id) => {
    if (!window.confirm("Refuser cette mission ?")) return;

    setActionLoading(id);

    try {
      await api.post(`/missions/${id}/decline`);

      showToast("Mission refusée.", "info");
      await load(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur serveur", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const updateStatus = async (id, status) => {
    setActionLoading(id);

    try {
      await api.patch(`/missions/${id}/status`, { status });

      showToast(
        status === "active" ? "Mission démarrée." : "Mission terminée.",
        "success"
      );

      await load(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Erreur serveur", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const countByTab = (tabId) => {
    if (tabId === "all") return missions.length;

    const statuses = TABS.find((tab) => tab.id === tabId)?.statuses || [];

    return missions.filter((mission) => statuses.includes(mission.status)).length;
  };

  const countByType = (typeId) => {
    if (typeId === "all") return missions.length;

    return missions.filter(
      (mission) => getMissionType(mission) === typeId
    ).length;
  };

  // Filtrage combiné : statut + type + recherche
  const filteredMissions = useMemo(() => {
    const tab = TABS.find((item) => item.id === activeTab);
    const query = normalized(search.trim());

    return missions.filter((mission) => {
      const matchesStatus =
        activeTab === "all" ||
        (tab?.statuses || []).includes(mission.status);

      const matchesType =
        activeType === "all" ||
        getMissionType(mission) === activeType;

      const companyNames = [
        mission.supplying_company?.name,
        mission.requesting_company?.name,
      ]
        .filter(Boolean)
        .join(" ");

      const haystack = normalized(
        [
          getMissionTitle(mission),
          mission.profile?.user?.name,
          companyNames,
          mission.id,
        ].join(" ")
      );

      const matchesSearch = !query || haystack.includes(query);

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [missions, activeTab, activeType, search]);

  const myProfileId =
    user?.professional_profile?.id ||
    user?.professionalProfile?.id ||
    user?.professional_profile_id;

  const myCompanyIds = (user?.companies || []).map((company) =>
    Number(company.id)
  );

  const resetFilters = () => {
    setSearch("");
    setActiveTab("all");
    setActiveType("all");
  };

  if (loading && missions.length === 0) {
    return (
      <AppShell>
        <JakartaStyle />
        <main className={`${JAKARTA} min-h-screen bg-[#F3F6FC] px-4 py-6 dark:bg-transparent sm:px-6 lg:px-8`}>
          <div className="mx-auto max-w-7xl animate-pulse space-y-5">
            <div className="h-8 w-52 rounded-xl bg-slate-200 dark:bg-white/10" />
            <div className="h-14 rounded-[22px] bg-white dark:bg-[#131E47]" />
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-40 rounded-[22px] bg-white dark:bg-[#131E47]" />
            ))}
          </div>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <JakartaStyle />
      <main className={`${JAKARTA} min-h-screen bg-[#F3F6FC] px-3 py-6 transition-colors dark:bg-transparent sm:px-6 lg:px-8`}>
        <div className="mx-auto max-w-7xl space-y-5">

          {/* En-tête */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white sm:text-[28px]">Missions</h1>
              <p className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16B8B1] opacity-40" />
                  <span className="relative h-2 w-2 rounded-full bg-[#16B8B1]" />
                </span>
                Actualisation automatique toutes les 30 secondes
              </p>
            </div>

            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex h-[42px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-bold text-[#0B1F33] shadow-sm transition hover:border-[#16B8B1] hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 disabled:opacity-50 dark:border-white/10 dark:bg-[#131E47] dark:text-white"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Actualisation…" : "Actualiser"}
            </button>
          </div>

          {/* Erreur */}
          {error && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-4 text-sm font-medium text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <X size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => load()}
                className="self-start rounded-xl bg-white px-3.5 py-2 text-xs font-bold ring-1 ring-rose-200 transition hover:bg-rose-100 dark:bg-transparent dark:ring-rose-500/30 sm:self-auto"
              >
                Réessayer
              </button>
            </div>
          )}

          {/* Barre de recherche + filtres */}
          <section className="rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(15,35,64,0.05)] ring-1 ring-slate-200/70 dark:bg-[#131E47] dark:ring-white/10 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <label className="flex w-full items-center gap-3 rounded-2xl bg-[#F3F6FC] px-4 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1] dark:bg-[#0A1230] dark:focus-within:bg-[#0A1230] lg:max-w-md">
                <Search size={16} className="shrink-0 text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  type="search"
                  placeholder="Rechercher une mission, un talent…"
                  className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 [&::-webkit-search-cancel-button]:appearance-none"
                  aria-label="Rechercher une mission"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Effacer la recherche"
                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>

              <p className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {filteredMissions.length} résultat{filteredMissions.length !== 1 ? "s" : ""} affiché{filteredMissions.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Type de contrat */}
            <div className="mt-3 flex flex-wrap gap-2">
              {MISSION_TYPES.map((type) => {
                const Icon = type.icon;
                const isActive = activeType === type.id;
                const count = countByType(type.id);

                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setActiveType(type.id)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
                      isActive
                        ? "bg-[#0B1F33] text-white shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]"
                        : "bg-[#F3F6FC] text-slate-600 hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:hover:text-[#16B8B1]"
                    }`}
                  >
                    <Icon size={14} />
                    {type.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isActive
                          ? "bg-white/20 text-inherit"
                          : "bg-white text-slate-500 dark:bg-white/10 dark:text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Statuts */}
            <nav
              className="mt-3 flex gap-1 overflow-x-auto border-t border-slate-100 pt-3 dark:border-white/10 [scrollbar-width:none]"
              aria-label="Filtrer les missions par statut"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-pressed={isActive}
                    className={`relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
                      isActive
                        ? "bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"
                        : "text-slate-500 hover:bg-[#F3F6FC] hover:text-[#0B1F33] dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isActive
                          ? "bg-[#16B8B1] text-[#0B1F33]"
                          : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                      }`}
                    >
                      {countByTab(tab.id)}
                    </span>
                  </button>
                );
              })}
            </nav>
          </section>

          {/* Liste */}
          <div className="space-y-3">
            {refreshing && missions.length > 0 && (
              <div className="flex items-center gap-2 px-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                <Loader2 size={13} className="animate-spin" />
                Mise à jour des données…
              </div>
            )}

            {/* Aucun résultat */}
            {!error && filteredMissions.length === 0 && (
              <div className="rounded-[24px] border border-dashed border-slate-300 bg-white px-5 py-16 text-center dark:border-white/10 dark:bg-[#131E47]">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/10 text-[#16B8B1] ring-8 ring-[#16B8B1]/5">
                  <FileSearch size={24} />
                </div>

                <h3 className="mt-5 text-base font-extrabold text-[#0B1F33] dark:text-white">
                  {search
                    ? "Aucun résultat trouvé"
                    : activeType !== "all"
                      ? `Aucune mission de type « ${MISSION_TYPES.find((type) => type.id === activeType)?.label} »`
                      : activeTab === "all"
                        ? "Aucune mission pour le moment"
                        : `Aucune mission « ${TABS.find((tab) => tab.id === activeTab)?.label} »`}
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">
                  {search
                    ? "Essayez avec un autre mot-clé ou vérifiez l'orthographe."
                    : "Aucune mission ne correspond à cette combinaison de filtres."}
                </p>

                {(search || activeTab !== "all" || activeType !== "all") && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#16B8B1]/10 px-4 py-2.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]"
                  >
                    <X size={14} />
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            )}

            {/* Cartes des missions */}
            {filteredMissions.map((mission, index) => {
              const cfg =
                STATUS_CONFIG[mission.status] || STATUS_CONFIG.planned;

              const isEmployee = Boolean(
                myProfileId &&
                  Number(mission.professional_profile_id) ===
                    Number(myProfileId)
              );

              const isSupplier = myCompanyIds.includes(
                Number(mission.supplying_company_id)
              );

              const isRequesting = myCompanyIds.includes(
                Number(mission.requesting_company_id)
              );

              const isDirectHire = !mission.supplying_company_id;
              const busy = actionLoading === mission.id;
              const talentName = mission.profile?.user?.name;

              const contractType = getContractType(mission);
              const contract = CONTRACTS[contractType];

              const badgeLabel =
                mission.status === "active" && contract
                  ? activeLabel(contractType)
                  : cfg.label;

              return (
                <article
                  key={mission.id}
                  className="mission-card group relative overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(15,35,64,0.05)] ring-1 ring-slate-200/70 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(15,35,64,0.08)] hover:ring-[#16B8B1]/40 dark:bg-[#131E47] dark:ring-white/10"
                  style={{
                    animationDelay: `${Math.min(index * 40, 240)}ms`,
                  }}
                >
                  <div className={`absolute inset-y-0 left-0 w-1.5 ${cfg.dot}`} />

                  <div className="p-4 pl-6 sm:p-6 sm:pl-7">
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ring-inset ${cfg.badge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                            {badgeLabel}
                          </span>

                          <span className="rounded-full bg-[#F3F6FC] px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
                            Réf. #{mission.id}
                          </span>

                          {contract && (
                            <span className="rounded-full bg-[#0B1F33] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-[#16B8B1] dark:text-[#0B1F33]">
                              {contract.label}
                            </span>
                          )}

                          {isEmployee && (
                            <RoleBadge tone="violet">Talent</RoleBadge>
                          )}

                          {isSupplier && !isEmployee && (
                            <RoleBadge tone="blue">Prêteur</RoleBadge>
                          )}

                          {isRequesting && (
                            <RoleBadge tone="green">
                              {isDirectHire ? "Recruteur" : "Bénéficiaire"}
                            </RoleBadge>
                          )}
                        </div>

                        <Link
                          to={`/missions/${mission.id}`}
                          className="mt-3.5 inline-block max-w-full break-words text-lg font-extrabold tracking-tight text-[#0B1F33] transition hover:text-[#0F9691] dark:text-white dark:hover:text-[#16B8B1] sm:text-xl"
                        >
                          {getMissionTitle(mission)}
                        </Link>

                        <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                          {talentName && (
                            <MetaItem
                              icon={Users}
                              label={contract && contract.group ? contract.short : "Talent"}
                              value={talentName}
                            />
                          )}

                          <MetaItem
                            icon={CalendarDays}
                            label={contractType === "permanent" ? "Contrat" : "Période"}
                            value={`${formatDate(mission.start_at)} — ${
                              mission.end_at
                                ? formatDate(mission.end_at)
                                : contractType === "permanent"
                                  ? "Sans date de fin (CDI)"
                                  : "À définir"
                            }`}
                          />

                          <MetaItem
                            icon={Activity}
                            label="Charge"
                            value={`${mission.workload_percent ?? 100}%`}
                          />

                          {(mission.supplying_company?.name ||
                            mission.requesting_company?.name) && (
                            <MetaItem
                              icon={Building2}
                              label={isDirectHire ? "Entreprise" : "Organisation"}
                              value={
                                mission.requesting_company?.name ||
                                mission.supplying_company?.name
                              }
                            />
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-white/10 xl:max-w-[380px] xl:justify-end xl:border-0 xl:pt-0">
                        {isEmployee && mission.status === "pending_employee" && (
                          <>
                            <button
                              type="button"
                              onClick={() => acceptMission(mission.id)}
                              disabled={busy}
                              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#16B8B1] px-5 py-2.5 text-xs font-extrabold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.25)] transition hover:bg-[#0F9691] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:cursor-wait disabled:opacity-60"
                            >
                              {busy ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Check size={14} />
                              )}
                              Accepter
                            </button>

                            <button
                              type="button"
                              onClick={() => declineMission(mission.id)}
                              disabled={busy}
                              className="rounded-2xl border border-rose-200 bg-white px-5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-500/20 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10"
                            >
                              Refuser
                            </button>
                          </>
                        )}

                        {isEmployee && mission.status === "planned" && (
                          <StatusNote>
                            En attente du démarrage
                          </StatusNote>
                        )}

                        {isEmployee && mission.status === "active" && (
                          <StatusNote tone="teal">
                            <Activity size={13} />
                            {contract && contract.group ? activeLabel(contractType) : "Mission en cours"}
                          </StatusNote>
                        )}

                        {((isSupplier && !isRequesting) ||
                          (isRequesting && isDirectHire)) &&
                          mission.status === "planned" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateStatus(mission.id, "active")
                              }
                              disabled={busy}
                              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B1F33] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:opacity-60 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white"
                            >
                              {busy ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Activity size={14} />
                              )}
                              Démarrer
                            </button>
                          )}

                        {(isSupplier || isRequesting) &&
                          mission.status === "active" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateStatus(mission.id, "completed")
                              }
                              disabled={busy}
                              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B1F33] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:opacity-60 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white"
                            >
                              {busy ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <CheckCircle2 size={14} />
                              )}
                              {contractType === "permanent" ? "Mettre fin" : "Terminer"}
                            </button>
                          )}

                        {!isEmployee &&
                          isRequesting &&
                          !isSupplier &&
                          !isDirectHire &&
                          mission.status === "planned" && (
                            <StatusNote tone="blue">
                              En attente du prêteur
                            </StatusNote>
                          )}

                        {mission.status === "trial" && isEmployee && (
                          <StatusNote tone="blue">
                            Période d'essai en cours
                          </StatusNote>
                        )}

                        {mission.status === "trial" &&
                          isRequesting &&
                          !isEmployee && (
                            <StatusNote tone="blue">
                              Essai à valider
                            </StatusNote>
                          )}

                        <Link
                          to={`/missions/${mission.id}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-transparent dark:text-slate-200 dark:hover:text-[#16B8B1]"
                        >
                          Détails
                          <ChevronRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <style>{`
          .mission-card {
            animation: mission-enter 320ms cubic-bezier(.2,.7,.2,1) both;
          }

          @keyframes mission-enter {
            from {
              opacity: 0;
              transform: translateY(6px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after {
              animation-duration: 0.01ms !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}</style>
      </main>

      {success && <SuccessFlash message={success} onClose={() => setSuccess(null)} />}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={closeToast}
        />
      )}
    </AppShell>
  );
}

function RoleBadge({ children, tone }) {
  const styles = {
    violet:
      "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
    blue:
      "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
    green:
      "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/30 dark:text-[#16B8B1]",
  };

  return (
    <span
      className={`rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ring-inset ${
        styles[tone] || styles.blue
      }`}
    >
      {children}
    </span>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl bg-[#F3F6FC] p-3 dark:bg-[#0A1230]">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-[#131E47] dark:text-[#16B8B1]">
        <Icon size={15} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
          {label}
        </p>

        <p className="mt-0.5 break-words text-xs font-extrabold leading-5 text-[#0B1F33] dark:text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusNote({ children, tone = "amber" }) {
  const styles = {
    amber:
      "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    teal:
      "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/30 dark:text-[#16B8B1]",
    blue:
      "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[11px] font-bold ring-1 ring-inset ${
        styles[tone] || styles.amber
      }`}
    >
      {children}
    </span>
  );
}