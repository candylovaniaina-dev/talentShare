/* Emplacement : le fichier qui contient ProposalRouter (celui que vous m'avez envoyé, avec ProposalLoading)
 * Refonte Aqua de l'écran de chargement : compact, en verre, accent bleu "proposition".
 * Le routage (ProposalDetail / ResourceProposalDetail) et l'appel API sont inchangés. */

import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

import api from "../services/api";
import AppShell from "../components/layout/AppShell";
import ProposalDetail from "./ProposalDetail";
import ResourceProposalDetail from "./ResourceProposalDetail";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";

/* ============================================================
   DESIGN
============================================================ */
const STYLES = `
@keyframes proposal-fade {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes proposal-pulse {
  0%, 100% { opacity: .45; }
  50% { opacity: 1; }
}
@keyframes proposal-shimmer {
  0% { background-position: -600px 0; }
  100% { background-position: 600px 0; }
}
.proposal-loading { animation: proposal-fade .4s ease both; }
.proposal-shimmer {
  background: linear-gradient(90deg, rgba(255,255,255,.35) 25%, rgba(255,255,255,.85) 50%, rgba(255,255,255,.35) 75%);
  background-size: 1200px 100%;
  animation: proposal-shimmer 1.6s infinite linear;
}
.proposal-pulse { animation: proposal-pulse 1.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .proposal-loading, .proposal-shimmer, .proposal-pulse { animation: none; }
}
`;

const PANEL =
  "rounded-[24px] bg-white/75 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_20px_44px_-28px_rgba(11,52,69,.38)] backdrop-blur-xl";

/* ============================================================
   ROUTING
============================================================ */
const isCompanyToCompany = (p) =>
  p && (
    p.resource_offer_id ||
    (p.proposed_by_company_id && p.to_company_id)
  );

/* ============================================================
   ÉCRAN DE CHARGEMENT
============================================================ */
function ProposalLoading() {
  return (
    <AppShell>
      <JakartaStyle />
      <style>{STYLES}</style>

      <div className={`${JAKARTA} proposal-loading px-3 pb-10 pt-4 sm:px-5 lg:px-6`}>
        <div className="space-y-4">

          {/* Fil d'Ariane + indicateur */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
              <span>TalentShare</span>
              <span>/</span>
              <span className="text-[#0F9691]">Collaborations</span>
              <span>/</span>
              <span>Détails</span>
            </div>
            <div className="flex w-fit items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 ring-1 ring-[#16B8B1]/25">
              <LoaderCircle size={14} className="animate-spin text-[#16B8B1]" />
              <span className="text-[11px] font-bold text-[#0F9691]">Chargement en cours</span>
            </div>
          </div>

          {/* En-tête compact */}
          <section className={`${PANEL} relative overflow-hidden`}>
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]" />
            <div className="px-5 pb-4 pt-5 sm:px-6">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#16B8B1]/12 px-2 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-[#0F9691]">
                Proposition
              </span>
              <div className="mt-3 h-6 w-2/3 rounded-lg proposal-shimmer" />
              <div className="mt-2.5 h-3.5 w-1/3 rounded-lg proposal-shimmer" />
            </div>
            <div className="grid grid-cols-2 border-t border-[#0B3445]/8 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                  <div className="h-8 w-8 shrink-0 rounded-lg proposal-shimmer" />
                  <div className="flex-1 space-y-2">
                    <div className="h-2.5 w-12 rounded proposal-shimmer" />
                    <div className="h-3 w-20 rounded proposal-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-4">
              <section className={`${PANEL} p-5 sm:p-6`}>
                <div className="mb-5 h-4 w-40 rounded proposal-shimmer" />
                <div className="space-y-2.5">
                  <div className="h-3 w-full rounded proposal-shimmer" />
                  <div className="h-3 w-11/12 rounded proposal-shimmer" />
                  <div className="h-3 w-4/5 rounded proposal-shimmer" />
                </div>
                <div className="my-5 h-px bg-[#0B3445]/8" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="rounded-2xl bg-white/60 p-4 ring-1 ring-white/80">
                      <div className="h-3 w-16 rounded proposal-shimmer" />
                      <div className="mt-3 h-5 w-24 rounded proposal-shimmer" />
                    </div>
                  ))}
                </div>
              </section>

              <section className={`${PANEL} p-5 sm:p-6`}>
                <div className="mb-5 h-4 w-44 rounded proposal-shimmer" />
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 rounded-xl proposal-shimmer" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded proposal-shimmer" />
                        <div className="h-2.5 w-2/3 rounded proposal-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <aside className="space-y-4">
              <section className={`${PANEL} p-5`}>
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 shrink-0 rounded-2xl proposal-shimmer" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 rounded proposal-shimmer" />
                    <div className="h-3 w-1/2 rounded proposal-shimmer" />
                  </div>
                </div>
                <div className="mt-5 h-11 rounded-2xl proposal-shimmer" />
                <div className="mt-3 h-11 rounded-2xl proposal-shimmer" />
              </section>

              <div className="rounded-[22px] bg-[#16B8B1]/8 p-4 ring-1 ring-[#16B8B1]/20">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#16B8B1]" />
                  <div>
                    <p className="text-xs font-extrabold text-[#0B3445]">Espace sécurisé</p>
                    <p className="mt-1 text-[11px] font-medium leading-5 text-slate-500">
                      Vos échanges et informations de collaboration sont protégés.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2 text-[11px] font-semibold text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1] proposal-pulse" />
            TalentShare · Share Connect Grow
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* ============================================================
   COMPOSANT PRINCIPAL
============================================================ */
export default function ProposalRouter() {
  const { id } = useParams();

  const [state, setState] = useState({
    loading: true,
    proposal: null,
  });

  useEffect(() => {
    let active = true;

    setState({
      loading: true,
      proposal: null,
    });

    api.get(`/proposals/${id}`)
      .then((r) => {
        if (active) {
          setState({
            loading: false,
            proposal: r.data,
          });
        }
      })
      .catch(() => {
        if (active) {
          setState({
            loading: false,
            proposal: null,
          });
        }
      });

    return () => {
      active = false;
    };

  }, [id]);

  if (state.loading) {
    return <ProposalLoading />;
  }

  if (isCompanyToCompany(state.proposal)) {
    return (
      <ResourceProposalDetail
        key={id}
        initial={state.proposal}
      />
    );
  }

  return <ProposalDetail />;
}