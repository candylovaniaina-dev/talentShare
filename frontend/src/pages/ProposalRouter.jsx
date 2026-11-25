import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { FileText, ChevronRight, ShieldCheck, LoaderCircle } from "lucide-react";

import api from "../services/api";
import AppShell from "../components/layout/AppShell";
import ProposalDetail from "./ProposalDetail";
import ResourceProposalDetail from "./ResourceProposalDetail";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";

/* ============================================================
   DESIGN — TALENTSHARE
============================================================ */

const STYLES = `
@keyframes proposal-fade {
  from { opacity: 0; transform: translateY(12px); }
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
.proposal-loading { animation: proposal-fade .5s ease both; }
.proposal-shimmer {
  background: linear-gradient(90deg, #E8EEF6 25%, #F6F9FD 50%, #E8EEF6 75%);
  background-size: 1200px 100%;
  animation: proposal-shimmer 1.6s infinite linear;
}
.proposal-pulse { animation: proposal-pulse 1.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .proposal-loading, .proposal-shimmer, .proposal-pulse { animation: none; }
}
`;

const PANEL = "rounded-[24px] bg-white shadow-[0_1px_2px_rgba(15,35,64,0.05)] ring-1 ring-slate-200/70";

/* ============================================================
   ROUTING
============================================================ */

const isCompanyToCompany = (p) =>
  p && (
    p.resource_offer_id ||
    (p.proposed_by_company_id && p.to_company_id)
  );

/* ============================================================
   LOADING SCREEN
============================================================ */

function ProposalLoading() {
  return (
    <AppShell>
      <JakartaStyle />
      <style>{STYLES}</style>

      <div className={`${JAKARTA} proposal-loading min-h-[75vh] bg-[#F3F6FC] px-4 py-8 sm:px-6`}>
        <div className="mx-auto max-w-5xl">

          {/* Fil d'Ariane */}
          <div className="mb-7 flex items-center gap-2 text-xs font-bold text-slate-400">
            <span>TalentShare</span>
            <ChevronRight size={12} />
            <span className="text-[#0F9691]">Collaborations</span>
            <ChevronRight size={12} />
            <span>Détails</span>
          </div>

          {/* Intro */}
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#16B8B1]/10 text-[#0F9691]">
                <FileText size={25} strokeWidth={1.8} />
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#F3F6FC] bg-[#16B8B1]">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              </div>

              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F33] sm:text-2xl">
                  Votre collaboration
                </h1>
                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  Préparation des informations de votre proposition…
                </p>
              </div>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm ring-1 ring-[#16B8B1]/30">
              <LoaderCircle size={14} className="animate-spin text-[#16B8B1]" />
              <span className="text-[11px] font-bold text-[#0F9691]">Chargement en cours</span>
            </div>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-5">

              {/* Bandeau */}
              <section className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A] p-6 sm:p-8">
                <div className="h-3 w-28 rounded-full bg-white/20" />
                <div className="mt-4 h-8 w-3/4 rounded-xl bg-white/20" />
                <div className="mt-3 h-4 w-1/2 rounded-lg bg-white/15" />
                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 rounded-2xl bg-white/10" />
                  ))}
                </div>
              </section>

              {/* Carte principale */}
              <section className={`${PANEL} p-5 sm:p-7`}>
                <div className="mb-5 h-4 w-40 rounded proposal-shimmer" />
                <div className="space-y-2.5">
                  <div className="h-3 w-full rounded proposal-shimmer" />
                  <div className="h-3 w-11/12 rounded proposal-shimmer" />
                  <div className="h-3 w-4/5 rounded proposal-shimmer" />
                </div>
                <div className="my-6 h-px bg-slate-100" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="rounded-2xl bg-[#F3F6FC] p-4">
                      <div className="h-3 w-16 rounded proposal-shimmer" />
                      <div className="mt-3 h-5 w-24 rounded proposal-shimmer" />
                    </div>
                  ))}
                </div>
              </section>

              {/* Carte secondaire */}
              <section className={`${PANEL} p-5 sm:p-7`}>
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

            {/* Colonne latérale */}
            <aside className="space-y-5">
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

              <div className="rounded-[22px] bg-[#16B8B1]/10 p-4 ring-1 ring-[#16B8B1]/20">
                <div className="flex items-start gap-3">
                  <ShieldCheck size={19} className="shrink-0 text-[#16B8B1]" />
                  <div>
                    <p className="text-xs font-extrabold text-[#0B1F33]">Espace sécurisé</p>
                    <p className="mt-1 text-[11px] font-medium leading-5 text-slate-500">
                      Vos échanges et informations de collaboration sont protégés.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1] proposal-pulse" />
            TalentShare · Share Connect Grow
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* ============================================================
   MAIN COMPONENT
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