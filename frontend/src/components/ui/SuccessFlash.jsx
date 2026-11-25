import React, { useEffect } from "react";

/**
 * Modal de succès réutilisable (coche animée, fermeture auto).
 * À placer dans : src/components/ui/SuccessFlash.jsx
 */
const CSS = `
@keyframes sf-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes sf-pop { 0% { transform: scale(.92); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes sf-draw { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
@keyframes sf-bar { from { transform: scaleX(1) } to { transform: scaleX(0) } }
.sf-fade { animation: sf-fade .2s ease-out both }
.sf-pop { animation: sf-pop .26s cubic-bezier(.22,1,.36,1) both }
.sf-draw { stroke-dasharray: 30; animation: sf-draw .45s .15s ease-out both }
.sf-bar { transform-origin: left; animation: sf-bar var(--sf-dur, 2.4s) linear forwards }
@media (prefers-reduced-motion: reduce) { .sf-fade, .sf-pop, .sf-draw, .sf-bar { animation: none } .sf-draw { stroke-dasharray: none } }
`;

export default function SuccessFlash({ message, title = "Succès", duration = 2400, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, duration);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, duration]);

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
    >
      <style>{CSS}</style>
      <div className="sf-fade absolute inset-0 bg-[#0F2340]/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className="sf-pop relative w-full max-w-sm overflow-hidden rounded-[28px] bg-white text-center shadow-[0_30px_80px_rgba(15,35,64,0.3)] dark:bg-[#131E47]"
        style={{ "--sf-dur": `${duration}ms` }}
      >
        <div className="px-8 pb-7 pt-9">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#16B8B1]/10 ring-8 ring-[#16B8B1]/5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#16B8B1]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0F2340" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="sf-draw" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </span>
          <h2 className="mt-6 text-xl font-extrabold tracking-tight text-[#0F2340] dark:text-white">{title}</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">{message}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-[#0F2340] text-sm font-bold text-white transition hover:bg-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 dark:bg-[#16B8B1] dark:text-[#0F2340] dark:hover:bg-[#0F9691] dark:hover:text-white"
          >
            Continuer
          </button>
        </div>
        <div className="h-1 w-full bg-[#16B8B1]/15">
          <div className="sf-bar h-full w-full bg-[#16B8B1]" />
        </div>
      </div>
    </div>
  );
}