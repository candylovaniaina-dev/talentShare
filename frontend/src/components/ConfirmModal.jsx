import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

/* Emplacement : src/components/ui/ConfirmModal.jsx
 * - ConfirmModal (défaut) : confirmation, mêmes props qu'avant
 * - SuccessModal : écran de succès PLEIN ÉCRAN
 * - ErrorModal : tout message d'erreur ou d'information passe par un modal */

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}

function useEscape(active, handler) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => e.key === "Escape" && handler();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, handler]);
}

const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";

/* ============ Confirmation ============ */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirmer",
  cancelText = "Annuler",
  variant = "primary", // "primary" | "danger" | "success"
  loading = false,
}) {
  useJakartaFont();
  useEscape(isOpen && !loading, onClose);

  if (!isOpen) return null;

  const variants = {
    primary: "bg-[#16B8B1] text-[#0B2235] hover:bg-[#0F9691] hover:text-white",
    danger: "bg-rose-600 text-white hover:bg-rose-500",
    success: "bg-emerald-600 text-white hover:bg-emerald-500",
  };

  const bar = {
    primary: "from-[#7BE9D3] to-[#16B8B1]",
    danger: "from-rose-400 to-rose-600",
    success: "from-emerald-300 to-emerald-500",
  };

  const iconVariants = {
    primary: "bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5fd6d0]",
    danger: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
    success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[10040] flex items-center justify-center bg-[#06141F]/70 p-4 backdrop-blur-sm ${FONT}`}
      onClick={() => !loading && onClose()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)] dark:bg-[#0F2A40]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`h-1 bg-gradient-to-r ${bar[variant]}`} />

        <div className="flex items-start gap-4 p-6">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconVariants[variant]}`}>
            <AlertCircle size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-semibold leading-snug text-[#0B2235] dark:text-white">{title}</h3>
            {description && <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-300">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fermer"
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-white/10 dark:bg-white/5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:bg-transparent dark:text-slate-200"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]}`}
          >
            {loading && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ============ Succès plein écran ============ */
export function SuccessModal({
  open,
  title = "C'est fait !",
  text,
  primaryLabel = "Terminer",
  onClose,
  secondary, // { label, onClick } optionnel
}) {
  useJakartaFont();
  useEscape(open, onClose);

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-[10060] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#163650] to-[#0e5560] p-6 ${FONT}`}
    >
      <style>{`
        @keyframes ts-pop { 0% { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }
        @keyframes ts-draw { to { stroke-dashoffset: 0 } }
        @keyframes ts-rise { from { transform: translateY(14px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes ts-ring { 0% { transform: scale(.8); opacity: .5 } 100% { transform: scale(1.9); opacity: 0 } }
      `}</style>

      <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#16B8B1]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-[380px] w-[380px] rounded-full bg-[#3478E8]/20 blur-3xl" />

      <div className="relative z-10 w-full max-w-md text-center">
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-[#16B8B1]/50" style={{ animation: "ts-ring 1.8s ease-out infinite" }} />
          <span className="absolute inset-0 rounded-full border border-[#16B8B1]/40" style={{ animation: "ts-ring 1.8s ease-out .6s infinite" }} />
          <span
            className="flex h-24 w-24 items-center justify-center rounded-full bg-[#16B8B1] shadow-[0_20px_60px_-10px_rgba(22,184,177,0.7)]"
            style={{ animation: "ts-pop .5s ease-out both" }}
          >
            <svg viewBox="0 0 52 52" className="h-11 w-11" aria-hidden="true">
              <path
                d="M14 27l8 8 16-17"
                fill="none"
                stroke="#0B2235"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="48"
                strokeDashoffset="48"
                style={{ animation: "ts-draw .5s ease-out .35s forwards" }}
              />
            </svg>
          </span>
        </div>

        <h2 className="mt-8 text-[26px] font-semibold tracking-tight text-white" style={{ animation: "ts-rise .5s ease-out .2s both" }}>
          {title}
        </h2>
        {text && (
          <p className="mx-auto mt-3 max-w-sm text-[14px] leading-7 text-white/70" style={{ animation: "ts-rise .5s ease-out .3s both" }}>
            {text}
          </p>
        )}

        <div className="mt-9 flex flex-col items-center justify-center gap-2.5 sm:flex-row" style={{ animation: "ts-rise .5s ease-out .4s both" }}>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="w-full rounded-full bg-[#16B8B1] px-7 py-3 text-[13px] font-semibold text-[#0B2235] transition hover:bg-[#7BE9D3] sm:w-auto"
          >
            {primaryLabel}
          </button>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              className="w-full rounded-full border border-white/20 px-7 py-3 text-[13px] font-medium text-white/90 transition hover:bg-white/10 sm:w-auto"
            >
              {secondary.label}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ============ Message d'erreur / information ============ */
export function ErrorModal({ open, title = "Une erreur est survenue", text, onClose, closeLabel = "Compris" }) {
  useJakartaFont();
  useEscape(open, onClose);

  if (!open) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[10050] flex items-center justify-center bg-[#06141F]/70 p-4 backdrop-blur-sm ${FONT}`}
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)] dark:bg-[#0F2A40]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 bg-gradient-to-r from-rose-400 to-rose-600" />
        <div className="flex items-start gap-4 p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <CheckCircle2 size={0} className="hidden" />
            <AlertCircle size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-semibold leading-snug text-[#0B2235] dark:text-white">{title}</h3>
            {text && <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-300">{text}</p>}
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-white/10 dark:bg-white/5">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-full bg-[#0B2235] px-5 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#163650] dark:bg-[#16B8B1] dark:text-[#0B2235]"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}