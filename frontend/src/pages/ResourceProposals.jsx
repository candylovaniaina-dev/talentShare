import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Send,
  Inbox,
  CalendarDays,
  AlertTriangle,
  X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { Toast } from "../components/publications/PublicationsUI";
import {
  PROPOSAL_STATUS,
  StatusBadge,
  Avatar,
  EmptyState,
  Spinner,
  fmtDate,
  durationLabel,
} from "../components/resource-sharing/shared";

const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

const FILTERS = [
  { id: "all", label: "Toutes" },
  { id: "pending", label: "En attente" },
  { id: "accepted", label: "Acceptées" },
  { id: "declined", label: "Refusées" },
  { id: "expired", label: "Expirées" },
  { id: "draft", label: "Brouillons" },
];

const matchFilter = (proposal, filter) => {
  const status = proposal.display_status || proposal.status;

  if (filter === "all") return true;
  if (filter === "pending") return ["sent", "viewed"].includes(status);
  if (filter === "expired") return ["expired", "cancelled"].includes(status);

  return status === filter;
};

const isCompanyToCompany = (proposal) =>
  Boolean(
    proposal.resource_offer_id ||
      (proposal.proposed_by_company_id && proposal.to_company_id)
  );

export default function ResourceProposals() {
  const [tab, setTab] = useState("received");
  const [data, setData] = useState({ received: [], sent: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [failure, setFailure] = useState(false);
  // Erreur de chargement : toast global (haut à droite) + bloc de relance dans la liste
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const loadProposals = async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [receivedResponse, sentResponse] = await Promise.all([
        api.get("/proposals/received"),
        api.get("/proposals/sent"),
      ]);

      const received = Array.isArray(receivedResponse.data)
        ? receivedResponse.data
        : [];

      const sent = Array.isArray(sentResponse.data)
        ? sentResponse.data
        : [];

      setData({
        received: received.filter(isCompanyToCompany),
        sent: sent.filter(isCompanyToCompany),
      });
      setFailure(false);
    } catch (error) {
      console.error("Erreur de chargement des propositions :", error);
      setFailure(true);
      setToast({ type: "error", message: "Les propositions n'ont pas pu être chargées." });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProposals();
  }, []);

  const list = data[tab];

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();

    return list.filter((proposal) => {
      if (!matchFilter(proposal, filter)) return false;
      if (!query) return true;

      const text = [
        proposal.resource_offer?.title,
        proposal.resource_request?.title,
        proposal.profile?.user?.name,
        proposal.proposing_company?.name,
        proposal.to_company?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(query);
    });
  }, [list, filter, search]);

  const pendingReceived = data.received.filter((proposal) =>
    ["sent", "viewed"].includes(
      proposal.display_status || proposal.status
    )
  ).length;

  const counts = useMemo(
    () =>
      FILTERS.reduce((result, item) => {
        result[item.id] = list.filter((p) =>
          matchFilter(p, item.id)
        ).length;
        return result;
      }, {}),
    [list]
  );

  const tabItems = [
    { id: "received", label: "Reçues", icon: Inbox, count: data.received.length },
    { id: "sent", label: "Envoyées", icon: Send, count: data.sent.length },
  ];

  const hasActiveFilter = filter !== "all" || search.trim();
  const reset = () => { setFilter("all"); setSearch(""); };

  return (
    <AppShell>
      <JakartaStyle />
      <div className={`${JAKARTA} w-full max-w-none space-y-3 bg-transparent px-3 pb-10 pt-4 sm:px-5 lg:px-7`}>

        {/* Barre de contrôle unique : onglets, recherche, actions, filtres */}
        <div className={`rounded-2xl p-2.5 ${GLASS}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex items-center gap-1 rounded-xl bg-white/50 p-1 ring-1 ring-white/80 dark:bg-white/5" role="tablist">
              {tabItems.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => {
                    setTab(id);
                    setFilter("all");
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] transition ${
                    tab === id
                      ? "bg-white font-bold text-[#102D43] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B2235]"
                      : "font-semibold text-slate-500 hover:text-[#102D43] dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <Icon size={14} />
                  {label}
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] font-extrabold tabular-nums ${
                      tab === id ? "bg-[#2CC4BE] text-[#062B33]" : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-300"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {tab === "received" && pendingReceived > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-[11.5px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {pendingReceived} à traiter
              </span>
            )}

            <span className="hidden flex-1 lg:block" />

            <div className="relative w-full sm:w-64">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Entreprise, ressource, personne…"
                className="w-full rounded-xl border border-white/90 bg-white/80 py-2.5 pl-9 pr-3 text-[13px] font-medium outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => loadProposals(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/90 bg-white/75 px-3.5 py-2.5 text-[12px] font-semibold text-slate-600 transition hover:bg-white hover:text-[#0E8F8A] disabled:opacity-50 dark:border-white/10 dark:text-slate-300"
            >
              <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
              Actualiser
            </button>

            <Link
              to="/resource-offers/browse"
              className="inline-flex items-center rounded-xl bg-[#2CC4BE] px-3.5 py-2.5 text-[12px] font-bold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD]"
            >
              Explorer les ressources
            </Link>
          </div>

          {/* Filtres par statut avec compteurs */}
          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto border-t border-[#102D43]/[.07] pt-2.5 dark:border-white/10">
            {FILTERS.map((item) => {
              const on = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={on}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    on
                      ? "border-[#16B8B1]/50 bg-[#16B8B1]/12 text-[#0B7F7A] dark:text-[#5EE0DA]"
                      : "border-white/90 bg-white/60 text-slate-500 hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                  }`}
                >
                  {item.label}
                  <span className={`text-[11px] ${on ? "font-extrabold" : "text-slate-400"}`}>{counts[item.id]}</span>
                </button>
              );
            })}
            {hasActiveFilter && (
              <button type="button" onClick={reset} className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#0F9691] hover:underline">
                <X size={12} /> Réinitialiser
              </button>
            )}
          </div>
        </div>

        {/* Liste */}
        <section className={`overflow-hidden rounded-2xl ${GLASS}`}>
          {loading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <Spinner />
            </div>
          ) : failure && list.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><AlertTriangle size={22} /></span>
              <h3 className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">Chargement impossible</h3>
              <p className="mt-1.5 max-w-sm text-[13px] leading-6 text-slate-500 dark:text-slate-400">
                Vérifiez votre connexion puis réessayez.
              </p>
              <button
                type="button"
                onClick={() => loadProposals(true)}
                className="mt-5 rounded-xl bg-[#2CC4BE] px-4 py-2.5 text-xs font-bold text-[#062B33] transition hover:bg-[#22B3AD]"
              >
                Réessayer
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="px-5 py-12 sm:py-16">
              <EmptyState
                title={
                  search || filter !== "all"
                    ? "Aucun résultat trouvé"
                    : tab === "received"
                      ? "Aucune proposition reçue"
                      : "Aucune proposition envoyée"
                }
                text={
                  search || filter !== "all"
                    ? "Essayez un autre mot-clé ou choisissez un autre filtre."
                    : tab === "received"
                      ? "Les propositions des autres entreprises apparaîtront ici."
                      : "Explorez les ressources disponibles pour commencer une collaboration."
                }
              />
            </div>
          ) : (
            <>
              {/* En-têtes de colonnes (desktop) */}
              <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_150px_120px_32px] items-center gap-4 border-b border-[#102D43]/[.07] bg-white/50 px-6 py-2.5 text-xs font-bold text-slate-500 md:grid dark:border-white/10 dark:bg-white/5">
                <span>Personne et ressource</span>
                <span>{tab === "received" ? "Reçue de" : "Envoyée à"}</span>
                <span>Début</span>
                <span className="text-right">Statut</span>
                <span />
              </div>

              <div className="divide-y divide-[#102D43]/[.06] dark:divide-white/10">
                {visible.map((proposal) => {
                  const status = proposal.display_status || proposal.status;
                  const other = tab === "received" ? proposal.proposing_company : proposal.to_company;
                  const unread = tab === "received" && proposal.status === "sent";
                  const title =
                    proposal.resource_offer?.title ||
                    proposal.resource_request?.title ||
                    "Proposition directe";
                  const pending = ["sent", "viewed"].includes(status);
                  const left = proposal.days_until_expiry;
                  const urgent = pending && left != null && left <= 3;

                  return (
                    <Link
                      key={proposal.id}
                      to={`/proposals/${proposal.id}`}
                      className="group relative grid items-center gap-x-4 gap-y-2 px-4 py-3.5 transition hover:bg-[#16B8B1]/[0.06] sm:px-6 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_150px_120px_32px]"
                    >
                      {unread && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-[#2CC4BE]" />}

                      {/* Personne + ressource */}
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative shrink-0">
                          <Avatar name={proposal.profile?.user?.name} path={proposal.profile?.avatar_path} size={42} />
                          {unread && (
                            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#0F2A40]" title="Non consultée" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[13.5px] font-extrabold text-[#102D43] dark:text-slate-100">
                              {proposal.profile?.user?.name || "Salarié"}
                            </p>
                            {unread && (
                              <span className="rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0E8F8A] dark:text-[#5EE0DA]">Nouveau</span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[13px] font-medium text-slate-600 dark:text-slate-300">{title}</p>
                        </div>
                      </div>

                      {/* Entreprise */}
                      <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">
                        {tab === "received" ? <ArrowDownLeft size={13} className="shrink-0 text-slate-400" /> : <ArrowUpRight size={13} className="shrink-0 text-slate-400" />}
                        <span className="truncate">{other?.name || "Entreprise"}</span>
                      </div>

                      {/* Période */}
                      <div className="text-[12px]">
                        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                          <CalendarDays size={12} className="text-slate-400" />
                          {fmtDate(proposal.start_at)}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {proposal.start_at && proposal.end_at ? `${durationLabel(proposal.start_at, proposal.end_at)} · ` : ""}
                          {proposal.workload_percent || 100}% du temps
                        </p>
                      </div>

                      {/* Statut + échéance */}
                      <div className="flex flex-col items-start gap-1.5 md:items-end">
                        <StatusBadge map={PROPOSAL_STATUS} status={status} />
                        {pending && left != null && (
                          <div className="w-full max-w-[110px]">
                            <div className="h-1 overflow-hidden rounded-full bg-[#102D43]/[.08] dark:bg-white/10">
                              <div
                                className={`h-full rounded-full ${urgent ? "bg-amber-500" : "bg-[#16B8B1]"}`}
                                style={{ width: `${Math.max(6, Math.min(100, (left / 30) * 100))}%` }}
                              />
                            </div>
                            <p className={`mt-1 text-[10.5px] font-semibold md:text-right ${urgent ? "text-amber-600 dark:text-amber-400" : "text-slate-400"}`}>
                              {left} j restants
                            </p>
                          </div>
                        )}
                      </div>

                      <span className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:bg-[#16B8B1]/15 group-hover:text-[#0E8F8A] md:flex dark:text-slate-500">
                        <ChevronRight size={16} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </>
          )}

          {!loading && visible.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#102D43]/[.07] bg-white/40 px-4 py-2.5 text-[11.5px] font-medium text-slate-500 dark:border-white/10 sm:px-6">
              <span>
                {visible.length} résultat{visible.length > 1 ? "s" : ""}
                {filter !== "all" ? " · filtré" : ""}
              </span>
              <span>{tab === "received" ? "Propositions reçues" : "Propositions envoyées"}</span>
            </div>
          )}
        </section>
      </div>

      {toast && <Toast type={toast.type} title="Erreur" message={toast.message} onClose={closeToast} />}
    </AppShell>
  );
}