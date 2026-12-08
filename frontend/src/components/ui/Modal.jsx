/* Emplacement : src/components/ui/Modal.jsx
 * Modale partagée Floating Glass : un seul comportement pour toutes les nouvelles modales.
 *  - formats : sm (confirmation) · md (ajout / modification) · lg · xl · 2xl (processus complexes)
 *  - Échap, blocage du scroll, piégeage du focus, focus initial, retour du focus au déclencheur
 *  - clic sur le fond = fermeture (sauf si le glissement a commencé dans la modale)
 *  - `busy` : empêche toute fermeture pendant un envoi (pas de perte de données)
 *  - mobile : feuille plein largeur ancrée en bas
 * Le hook useModalBehavior est exporté pour les modales à mise en page très spécifique. */

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/* Comportement commun : Échap, scroll, focus */
export function useModalBehavior(panelRef, { onClose, busy = false, initialFocus = true } = {}) {
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    if (panel && initialFocus) {
      const target =
        panel.querySelector("[data-autofocus]") ||
        panel.querySelector("input:not([type=hidden]),textarea,select") ||
        panel.querySelector(FOCUSABLE) ||
        panel;
      window.requestAnimationFrame(() => target?.focus?.({ preventScroll: true }));
    }

    const onKey = (e) => {
      if (e.key === "Escape" && !busyRef.current) {
        e.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!nodes.length) { e.preventDefault(); return; }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (opener && typeof opener.focus === "function") opener.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

const SIZES = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
  "2xl": "sm:max-w-6xl",
};

const CSS = `
@keyframes tsModalFade { from { opacity: 0 } to { opacity: 1 } }
@keyframes tsModalPop { from { opacity: 0; transform: translateY(14px) scale(.975) } to { opacity: 1; transform: none } }
@keyframes tsModalSheet { from { opacity: 0; transform: translateY(40px) } to { opacity: 1; transform: none } }
.ts-modal-fade { animation: tsModalFade .2s ease-out both }
.ts-modal-pop { animation: tsModalSheet .3s cubic-bezier(.2,.8,.2,1) both }
@media (min-width: 640px) { .ts-modal-pop { animation: tsModalPop .26s cubic-bezier(.2,.8,.2,1) both } }
@media (prefers-reduced-motion: reduce) { .ts-modal-fade, .ts-modal-pop { animation: none !important } }
`;

export default function Modal({
  onClose,
  title,
  description,
  icon: Icon,
  size = "md",
  children,
  footer,
  busy = false,
  hideHeader = false,
  bodyClassName = "px-5 py-5 sm:px-6",
  labelledBy = "ts-modal-title",
}) {
  const panelRef = useRef(null);
  const downOnOverlay = useRef(false);

  useModalBehavior(panelRef, { onClose, busy });

  const modal = (
    <div
      className="ts-modal-fade fixed inset-0 z-[9999] flex items-end justify-center bg-[#0B3445]/35 backdrop-blur-md sm:items-center sm:p-5"
      onMouseDown={(e) => { downOnOverlay.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnOverlay.current && !busy) onClose?.(); }}
    >
      <style>{CSS}</style>

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hideHeader ? undefined : labelledBy}
        aria-busy={busy || undefined}
        tabIndex={-1}
        className={`ts-modal-pop relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white/95 font-['Plus_Jakarta_Sans',sans-serif] shadow-[0_40px_100px_-30px_rgba(11,52,69,0.65)] outline-none ring-1 ring-white sm:max-h-[90vh] sm:rounded-[30px] ${SIZES[size] || SIZES.md}`}
      >
        {!hideHeader && (
          <header className="relative flex shrink-0 items-start gap-3.5 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] px-5 py-4 sm:px-6 sm:py-5">
            <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/60 blur-2xl" />
            {Icon && (
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#0F9691] shadow-sm">
                <Icon size={20} />
              </span>
            )}
            <div className="relative min-w-0 flex-1">
              <h2 id={labelledBy} className="truncate text-[17px] font-extrabold tracking-tight text-[#0B3445]">{title}</h2>
              {description && <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#0B3445]/60">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Fermer"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/75 text-[#0B3445] transition hover:rotate-90 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] disabled:opacity-50"
            >
              <X size={17} />
            </button>
          </header>
        )}

        <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>

        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#0B3445]/8 bg-[#EAF8FF]/70 px-5 py-3.5 sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

/* Boutons de pied de modale, pour garder la même hiérarchie partout */
export function ModalButton({ variant = "secondary", className = "", children, ...props }) {
  const styles = {
    primary:
      "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] font-extrabold shadow-[0_12px_22px_-10px_rgba(22,184,177,0.9)] hover:-translate-y-px hover:brightness-105",
    secondary: "bg-white text-[#0B3445]/70 font-bold ring-1 ring-[#0B3445]/10 hover:bg-[#EAF8FF]",
    danger: "bg-rose-500 text-white font-extrabold shadow-[0_12px_22px_-10px_rgba(244,63,94,0.8)] hover:bg-rose-600",
  };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[13px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}