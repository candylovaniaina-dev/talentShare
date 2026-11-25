import React, { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";

import AppShell from "../components/layout/AppShell";
import OffersSection from "../components/publications/OffersSection";
import RequestsSection from "../components/publications/RequestsSection";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";

const TABS = {
  jobs: { label: "Recrutement" },
  requests: { label: "Demandes" },
  resources: { label: "Ressources partagées" },
};

export default function MyPublications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const mainTab = rawTab === "offers" ? "jobs" : TABS[rawTab] ? rawTab : "jobs";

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

  return (
    <AppShell>
      <JakartaStyle />
      <main className={`${JAKARTA} mx-auto max-w-[1500px] space-y-5 px-3 py-5 pb-12 sm:px-5`}>

        {/* En-tête + onglets */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
           
          </div>

          <div className="flex items-center gap-3">
            <div className={`transition-opacity duration-300 ${isTransitioning ? "opacity-100" : "opacity-0"}`} aria-live="polite">
              <span className="flex items-center gap-1.5 rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-xs font-bold text-[#0F9691] dark:text-[#16B8B1]">
                <Loader2 size={12} className="animate-spin" />
                Chargement…
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Type de publication"
              className="flex w-full items-center overflow-x-auto rounded-2xl bg-white p-1 shadow-[0_1px_2px_rgba(15,35,64,0.05)] ring-1 ring-slate-200/70 dark:bg-[#131E47] dark:ring-white/10 lg:w-auto"
            >
              {Object.entries(TABS).map(([id, item]) => {
                const active = mainTab === id;
                const total = stats[id]?.total;

                return (
                  <button
                    key={id}
                    id={`tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`panel-${id}`}
                    onClick={() => handleTabChange(id)}
                    disabled={isTransitioning}
                    className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] lg:flex-none ${
                      active
                        ? "bg-[#0B1F33] text-white shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]"
                        : "text-slate-500 hover:bg-[#F3F6FC] hover:text-[#0B1F33] dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                    } ${isTransitioning ? "opacity-70" : ""}`}
                  >
                    <span>{item.label}</span>

                    {typeof total === "number" && (
                      <span
                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums ${
                          active
                            ? "bg-white/20 text-inherit"
                            : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                        }`}
                      >
                        {total}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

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