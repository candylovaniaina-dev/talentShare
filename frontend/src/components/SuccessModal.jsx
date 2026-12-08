import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { X, ArrowRight, Check } from "lucide-react";

/**
 * Confirmation qui propose une action (lien). Pour un simple message de succès,
 * utiliser le toast global. Props identiques à la version précédente.
 */
export default function SuccessModal({
  open,
  onClose,
  title = "Candidature envoyée !",
  message,
  primaryLabel = "Voir mes candidatures",
  primaryLink = "/my-activity",
}) {
  const primaryRef = useRef(null);

  // Blocage du scroll + focus sur l'action principale
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    primaryRef.current?.focus();
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  // Touche Échap
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-title"
    >
      <button
        type="button"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#102D43]/30 backdrop-blur-sm"
      />

      <div className="animate-modalContent relative z-10 w-full max-w-sm overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95">
        <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#36CFC9] to-[#0F9691]" />
        <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-[#36CFC9]/25 blur-3xl" aria-hidden="true" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-3 top-3 z-10 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
        >
          <X size={17} />
        </button>

        <div className="relative flex flex-col items-center px-6 pb-6 pt-9 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16B8B1]/12 ring-8 ring-[#16B8B1]/5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2CC4BE] text-[#062B33]">
              <Check size={22} strokeWidth={3} />
            </span>
          </span>

          <h2 id="success-title" className="mt-5 text-lg font-extrabold tracking-tight text-[#102D43] dark:text-white">
            {title}
          </h2>
          {message && <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>}

          <div className="mt-6 flex w-full flex-col gap-2">
            <Link
              ref={primaryRef}
              to={primaryLink}
              onClick={onClose}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#2CC4BE] px-5 py-3 text-sm font-bold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30"
            >
              {primaryLabel}
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/90 bg-white/75 px-5 py-3 text-sm font-bold text-[#102D43] shadow-sm transition hover:bg-white dark:border-white/10 dark:bg-transparent dark:text-slate-300"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}