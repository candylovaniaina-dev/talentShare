import React from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import RequestDetailModal from "../components/requests/RequestDetailModal";

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
.ts-shimmer{background-size:800px 100%;animation:ts-shimmer 1.6s linear infinite}
@media (prefers-reduced-motion: reduce){.ts-shimmer{animation:none}}
`;

/* Fond discret derrière la modale : reprend la structure d'une page
 * (titre + cartes) pour éviter un écran vide pendant le chargement. */
function Backdrop() {
  const bar =
    "ts-shimmer rounded-xl bg-gradient-to-r from-slate-200/70 via-slate-100 to-slate-200/70 dark:from-white/5 dark:via-white/10 dark:to-white/5";
  return (
    <div className="mx-auto max-w-[1100px] space-y-4 px-4 py-8 sm:px-6 lg:px-8" aria-hidden="true">
      <div className={`h-6 w-56 ${bar}`} />
      <div className={`h-4 w-80 max-w-full ${bar}`} />
      <div className="grid gap-4 pt-4 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className={`h-72 rounded-2xl ${bar}`} />
        <div className={`h-72 rounded-2xl ${bar}`} />
      </div>
    </div>
  );
}

export default function ResourceRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleClose = () => navigate(-1);

  return (
    <AppShell>
      <style>{FONT_CSS}</style>

      {/* Fond neutre aux couleurs du thème, derrière la modale */}
      <div className="ts-font min-h-screen bg-slate-50 dark:bg-[#0B1F33]">
        <Backdrop />
      </div>

      {/* ✅ TÉLÉPORTATION DU MODAL DANS LE BODY */}
      {createPortal(
        <div translate="no" className="ts-font relative z-[100]">
          <RequestDetailModal
            requestId={id}
            autoOpenCandidates={searchParams.get("candidates") === "1"}
            onClose={handleClose}
          />
        </div>,
        document.body
      )}
    </AppShell>
  );
}