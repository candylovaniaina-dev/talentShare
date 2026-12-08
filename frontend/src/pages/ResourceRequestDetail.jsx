import React from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import RequestDetailModal from "../components/requests/RequestDetailModal";

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
.ts-shimmer{background-size:800px 100%;animation:ts-shimmer 1.6s linear infinite}
@media (prefers-reduced-motion: reduce){.ts-shimmer{animation:none}}
`;

const GLASS =
  "border border-white/90 bg-white/60 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.35)] backdrop-blur-xl";

/* Fond discret derrière la modale : reprend la structure d'une page
 * (titre, informations, panneau latéral) pour éviter un écran vide pendant le chargement. */
function Backdrop() {
  const bar =
    "ts-shimmer rounded-xl bg-gradient-to-r from-[#B9EDEB]/40 via-white/80 to-[#B9EDEB]/40 dark:from-white/5 dark:via-white/10 dark:to-white/5";
  return (
    <div className="w-full max-w-none space-y-4 px-4 py-6 sm:px-6 lg:px-8" aria-hidden="true">
      <div className={`${GLASS} flex items-center gap-4 rounded-2xl p-4`}>
        <div className={`h-9 w-9 shrink-0 ${bar}`} />
        <div className="flex-1 space-y-2">
          <div className={`h-5 w-64 max-w-full ${bar}`} />
          <div className={`h-3.5 w-80 max-w-full ${bar}`} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className={`${GLASS} h-72 rounded-3xl p-5`}><div className={`h-full ${bar}`} /></div>
        <div className={`${GLASS} h-72 rounded-3xl p-5`}><div className={`h-full ${bar}`} /></div>
      </div>
    </div>
  );
}

export default function ResourceRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Anciens liens (?candidates=1) et notifications : on ouvre la vraie page des candidats
  if (searchParams.get("candidates") === "1") {
    return <Navigate to={`/resource-requests/${id}/candidates`} replace />;
  }

  const handleClose = () => navigate(-1);

  return (
    <AppShell>
      <style>{FONT_CSS}</style>

      {/* Fond transparent : le dégradé aqua de l'application reste visible derrière la modale */}
      <div className="ts-font min-h-[60vh] bg-transparent">
        <Backdrop />
      </div>

      {/* Téléportation de la modale dans le body */}
      {createPortal(
        <div translate="no" className="ts-font relative z-[100]">
          <RequestDetailModal
            requestId={id}
            autoOpenCandidates={false}
            onClose={handleClose}
          />
        </div>,
        document.body
      )}
    </AppShell>
  );
}