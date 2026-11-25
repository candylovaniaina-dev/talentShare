import React, { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import {
  PROPOSAL_STATUS,
  StatusBadge,
  Avatar,
  EmptyState,
  Spinner,
  fmtDate,
  durationLabel,
} from "../components/resource-sharing/shared";

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-pop{0%{opacity:0;transform:scale(.92) translateY(8px)}100%{opacity:1;transform:none}}
@keyframes ts-fade{from{opacity:0}to{opacity:1}}
.ts-pop{animation:ts-pop .28s cubic-bezier(.2,.9,.3,1.2) both}
.ts-fade{animation:ts-fade .2s ease both}
@media (prefers-reduced-motion: reduce){.ts-pop,.ts-fade{animation:none}}
`;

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
    } catch (error) {
      console.error("Erreur de chargement des propositions :", error);
      setFailure(true);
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
    {
      id: "received",
      label: "Reçues",
      icon: Inbox,
      count: data.received.length,
    },
    {
      id: "sent",
      label: "Envoyées",
      icon: Send,
      count: data.sent.length,
    },
  ];

  return (
    <AppShell>
      <style>{FONT_CSS}</style>
      <div className="ts-font mx-auto max-w-[1200px] space-y-4 px-3 pb-12 pt-5 sm:px-5 lg:px-8">

        {/* Barre d'outils : onglets, recherche, actualiser */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 dark:border-white/10 dark:bg-[#0F2A40]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5" role="tablist">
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
                      ? "bg-white font-bold text-[#0B2235] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B2235]"
                      : "font-semibold text-slate-500 hover:text-[#0B2235] dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <Icon size={14} />
                  {label}
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] ${
                      tab === id
                        ? "bg-[#16B8B1]/15 text-[#0E8F8A] dark:bg-[#0B2235]/15 dark:text-[#0B2235]"
                        : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-300"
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Entreprise, ressource, personne…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-[13px] font-medium outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => loadProposals(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-[12px] font-semibold text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0E8F8A] disabled:opacity-50 dark:border-white/10 dark:text-slate-300"
            >
              <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
              Actualiser
            </button>

            <Link
              to="/resource-offers/browse"
              className="inline-flex items-center rounded-xl bg-[#16B8B1] px-3.5 py-2.5 text-[12px] font-bold text-[#0B2235] transition hover:bg-[#2BD0C9]"
            >
              Explorer les ressources
            </Link>
          </div>
        </div>

        {/* Filtres par statut avec compteurs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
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
                    ? "border-[#16B8B1] bg-[#16B8B1]/10 text-[#0E8F8A] dark:text-[#5EE0DA]"
                    : "border-slate-200 text-slate-500 hover:border-[#16B8B1]/60 dark:border-white/10 dark:text-slate-300"
                }`}
              >
                {item.label}
                <span className={`text-[11px] ${on ? "font-extrabold" : "text-slate-400"}`}>
                  {counts[item.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Liste */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#0F2A40]">
          {loading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <Spinner />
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
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {visible.map((proposal) => {
                const status =
                  proposal.display_status || proposal.status;

                const other =
                  tab === "received"
                    ? proposal.proposing_company
                    : proposal.to_company;

                const unread =
                  tab === "received" && proposal.status === "sent";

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
                    className="group relative flex items-center gap-3.5 px-4 py-4 transition hover:bg-[#16B8B1]/[0.05] sm:gap-4 sm:px-6"
                  >
                    {unread && (
                      <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-[#16B8B1]" />
                    )}

                    <div className="relative shrink-0">
                      <Avatar
                        name={proposal.profile?.user?.name}
                        path={proposal.profile?.avatar_path}
                        size={44}
                      />
                      {unread && (
                        <span
                          className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#0F2A40]"
                          title="Non consultée"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[13.5px] font-bold text-[#0B2235] dark:text-slate-100">
                          {proposal.profile?.user?.name || "Salarié"}
                        </p>
                        {unread && (
                          <span className="rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0E8F8A] dark:text-[#5EE0DA]">
                            Nouveau
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 truncate text-[13px] font-medium text-slate-600 dark:text-slate-300">
                        {title}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-slate-400">
                        <span className="inline-flex max-w-52 items-center gap-1.5 truncate">
                          {tab === "received" ? (
                            <ArrowDownLeft size={12} />
                          ) : (
                            <ArrowUpRight size={12} />
                          )}
                          {tab === "received" ? "De" : "À"}{" "}
                          {other?.name || "Entreprise"}
                        </span>

                        {proposal.start_at && proposal.end_at && (
                          <>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span>
                              {durationLabel(proposal.start_at, proposal.end_at)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="hidden min-w-[120px] shrink-0 text-right md:block">
                      <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                        <CalendarDays size={12} className="text-slate-400" />
                        {fmtDate(proposal.start_at)}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {proposal.workload_percent || 100}% du temps
                      </p>
                    </div>

                    <div className="flex w-[104px] shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge map={PROPOSAL_STATUS} status={status} />

                      {pending && left != null && (
                        <div className="w-full">
                          <div className="h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                            <div
                              className={`h-full rounded-full ${urgent ? "bg-amber-500" : "bg-[#16B8B1]"}`}
                              style={{ width: `${Math.max(6, Math.min(100, (left / 30) * 100))}%` }}
                            />
                          </div>
                          <p
                            className={`mt-1 text-right text-[10.5px] font-semibold ${
                              urgent
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-slate-400"
                            }`}
                          >
                            {left} j restants
                          </p>
                        </div>
                      )}
                    </div>

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:bg-[#16B8B1]/15 group-hover:text-[#0E8F8A] dark:text-slate-500">
                      <ChevronRight size={16} />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          {!loading && visible.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11.5px] font-medium text-slate-400 dark:border-white/10 sm:px-6">
              <span>
                {visible.length} résultat{visible.length > 1 ? "s" : ""}
                {filter !== "all" ? " · filtré" : ""}
              </span>
              <span>
                {tab === "received" ? "Propositions reçues" : "Propositions envoyées"}
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Modal d'erreur de chargement */}
      {failure && (
        <div
          className="ts-font ts-fade fixed inset-0 z-[90] flex items-center justify-center bg-[#0B1F33]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setFailure(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ts-pop w-full max-w-sm rounded-3xl border border-slate-200/70 bg-white p-7 text-center shadow-2xl dark:border-white/10 dark:bg-[#0F2A40]"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
              <AlertTriangle size={26} />
            </span>
            <h3 className="mt-5 text-lg font-extrabold text-[#0B2235] dark:text-white">
              Chargement impossible
            </h3>
            <p className="mt-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
              Les propositions n'ont pas pu être récupérées. Vérifiez votre connexion puis réessayez.
            </p>
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setFailure(false)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0E8F8A] dark:border-white/10 dark:text-slate-300"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setFailure(false);
                  loadProposals(true);
                }}
                className="flex-1 rounded-xl bg-[#16B8B1] px-4 py-2.5 text-xs font-bold text-[#0B2235] transition hover:bg-[#2BD0C9]"
              >
                Réessayer
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}