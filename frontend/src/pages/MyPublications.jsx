import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Loader2, ClipboardList, Share2, FileText, CheckCircle2,
  Pencil, Users, Eye, Inbox, Zap,
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import OffersSection from "../components/publications/OffersSection";
import RequestsSection from "../components/publications/RequestsSection";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { PubStyle, KpiStrip } from "../components/publications/PublicationsKit";

const TABS = [
  { id: "jobs", label: "Recrutement" },
  { id: "requests", label: "Demandes" },
  { id: "resources", label: "Ressources partagées" },
];

/* Utilitaires d'indicateurs contextuels */
const isNum = (v) => typeof v === "number";
const share = (a, b) => (isNum(a) && isNum(b) && b > 0 ? Math.round((a / b) * 100) : 0);
const avg = (a, b) =>
  isNum(a) && isNum(b) && b > 0
    ? (a / b).toLocaleString("fr-FR", { maximumFractionDigits: 1 })
    : null;

/* Chaque indicateur peut afficher une jauge (ratio) et une précision (hint) calculées
   à partir des statistiques déjà remontées par les sections. */
const KPIS = {
  jobs: [
    { key: "total", label: "Offres au total", icon: FileText, tone: "navy", hint: () => "Toutes vos offres" },
    { key: "published", label: "En ligne", icon: CheckCircle2, tone: "teal", ratio: (s) => share(s.published, s.total), hint: (s) => (s.total ? `${share(s.published, s.total)} % des offres` : "Aucune offre") },
    { key: "drafts", label: "Brouillons", icon: Pencil, tone: "slate", hint: (s) => (s.drafts ? "À finaliser et publier" : "Rien en attente") },
    { key: "applications", label: "Candidatures reçues", icon: Users, tone: "violet", hint: (s) => (avg(s.applications, s.total) ? `${avg(s.applications, s.total)} par offre` : null) },
  ],
  requests: [
    { key: "total", label: "Demandes au total", icon: ClipboardList, tone: "navy", hint: () => "Toutes vos demandes" },
    { key: "published", label: "En ligne", icon: CheckCircle2, tone: "teal", ratio: (s) => share(s.published, s.total), hint: (s) => (s.total ? `${share(s.published, s.total)} % des demandes` : "Aucune demande") },
    { key: "proposals", label: "Propositions reçues", icon: Inbox, tone: "violet", hint: (s) => (avg(s.proposals, s.total) ? `${avg(s.proposals, s.total)} par demande` : null) },
    { key: "views", label: "Vues", icon: Eye, tone: "blue", hint: (s) => (avg(s.views, s.total) ? `${avg(s.views, s.total)} par demande` : null) },
  ],
  resources: [
    { key: "total", label: "Ressources au total", icon: Share2, tone: "navy", hint: () => "Toutes vos ressources" },
    { key: "published", label: "En ligne", icon: CheckCircle2, tone: "teal", ratio: (s) => share(s.published, s.total), hint: (s) => (s.total ? `${share(s.published, s.total)} % des ressources` : "Aucune ressource") },
    { key: "drafts", label: "Brouillons", icon: Pencil, tone: "slate", hint: (s) => (s.drafts ? "À finaliser et publier" : "Rien en attente") },
    { key: "missions", label: "Missions", icon: Zap, tone: "amber", hint: () => "En attente, acceptées ou en cours" },
  ],
};

export default function MyPublications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const mainTab = rawTab === "offers" ? "jobs" : TABS.some((t) => t.id === rawTab) ? rawTab : "jobs";

  const [stats, setStats] = useState({ jobs: {}, requests: {}, resources: {} });
  const [isTransitioning, setIsTransitioning] = useState(false);

  const setJobsStats = useCallback((s) => setStats((p) => ({ ...p, jobs: s })), []);
  const setRequestsStats = useCallback((s) => setStats((p) => ({ ...p, requests: s })), []);
  const setResourcesStats = useCallback((s) => setStats((p) => ({ ...p, resources: s })), []);

  const handleTabChange = (id) => {
    if (id === mainTab) return;

    setIsTransitioning(true);
    setSearchParams({ tab: id }, { replace: true });

    setTimeout(() => {
      setIsTransitioning(false);
    }, 400);
  };

  /* Pastille glissante sous l'onglet actif */
  const tabRefs = useRef({});
  const [ind, setInd] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[mainTab];
      if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    document.fonts?.ready?.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mainTab, stats]);

  const current = stats[mainTab] || {};
  const kpiItems = KPIS[mainTab].map((k) => ({
    key: k.key,
    label: k.label,
    icon: k.icon,
    tone: k.tone,
    value: current[k.key],
    ratio: k.ratio && isNum(current.total) ? k.ratio(current) : undefined,
    hint: isNum(current.total) ? k.hint(current) : null,
  }));

  return (
    <AppShell>
      <JakartaStyle />
      <PubStyle />
      <main className={`${JAKARTA} w-full space-y-5 px-3 py-5 pb-14 sm:px-6`}>
        {/* Centre de pilotage : onglets + indicateurs dans une seule surface flottante */}
        <section className="pub-glass pub-rise overflow-hidden rounded-[28px]">
          <header className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
            <div
              role="tablist"
              aria-label="Type de publication"
              className="relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-white/55 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 rounded-xl bg-white shadow-[0_6px_16px_-8px_rgba(16,45,67,.35)] transition-all duration-300 ease-out dark:bg-white/10"
                style={{ left: ind.left, width: ind.width }}
              />
              {TABS.map(({ id, label }) => {
                const active = mainTab === id;
                const total = stats[id]?.total;

                return (
                  <button
                    key={id}
                    ref={(el) => { tabRefs.current[id] = el; }}
                    id={`tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`panel-${id}`}
                    onClick={() => handleTabChange(id)}
                    disabled={isTransitioning}
                    className={`group relative z-10 flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[13px] font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] sm:px-5 ${
                      active
                        ? "text-[#102D43] dark:text-white"
                        : "text-slate-500 hover:text-[#102D43] dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <span>{label}</span>

                    {typeof total === "number" && (
                      <span
                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums transition-colors duration-200 ${
                          active
                            ? "bg-[#2CC4BE] text-[#062B33]"
                            : "bg-slate-200/70 text-slate-500 group-hover:bg-slate-200 dark:bg-white/10 dark:text-slate-400"
                        }`}
                      >
                        {total}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className={`hidden shrink-0 transition-opacity duration-300 sm:block ${isTransitioning ? "opacity-100" : "opacity-0"}`} aria-live="polite">
              <span className="flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 px-3 py-1.5 text-xs font-bold text-[#0B7F7A] dark:text-[#5EE0DA]">
                <Loader2 size={12} className="animate-spin" />
                Chargement…
              </span>
            </div>
          </header>

          {/* Indicateurs de l'onglet actif */}
          <div key={mainTab} className="border-t border-[#102D43]/[.06] dark:border-white/10">
            <KpiStrip items={kpiItems} />
          </div>
        </section>

        {/* Contenu avec fondu */}
        <section
          className={`transition-all duration-300 ease-in-out ${
            isTransitioning ? "translate-y-1 opacity-40" : "translate-y-0 opacity-100"
          }`}
        >
          <div id="panel-jobs" role="tabpanel" aria-labelledby="tab-jobs" hidden={mainTab !== "jobs"} className={mainTab === "jobs" ? "block" : "hidden"}>
            <OffersSection mode="jobs" onStats={setJobsStats} />
          </div>

          <div id="panel-requests" role="tabpanel" aria-labelledby="tab-requests" hidden={mainTab !== "requests"} className={mainTab === "requests" ? "block" : "hidden"}>
            <RequestsSection onStats={setRequestsStats} />
          </div>

          <div id="panel-resources" role="tabpanel" aria-labelledby="tab-resources" hidden={mainTab !== "resources"} className={mainTab === "resources" ? "block" : "hidden"}>
            <OffersSection mode="resources" onStats={setResourcesStats} />
          </div>
        </section>
      </main>
    </AppShell>
  );
}