import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, X } from "lucide-react";
import { JAKARTA, cx } from "../../components/university/uniShared";

/* src/pages/university/AquaDialog.jsx
   Dialogue simple, sobre et compact. Clair par défaut, sombre automatique. */

/* ---------- Boutons ---------- */
const VARIANTS = {
  primary: "bg-[#16B8B1] text-white shadow-sm shadow-teal-600/20 hover:bg-[#12A39D]",
  soft: "bg-[#E1F6F4] text-[#0B7A75] hover:bg-[#CDEFEC] dark:bg-[#16B8B1]/15 dark:text-[#5EE9DF]",
  ghost: "bg-transparent text-slate-600 ring-1 ring-[#DCEAF2] hover:bg-slate-50 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-white/5",
  danger: "bg-rose-50 text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20",
};

export const AquaBtn = ({ variant = "primary", size = "md", loading, disabled, className, children, type = "button", ...p }) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={cx(
      "inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none",
      size === "sm" ? "px-3 py-1.5 text-[11.5px]" : "px-4 py-2 text-[12.5px]",
      VARIANTS[variant],
      className
    )}
    {...p}
  >
    {loading && <Loader2 size={12} className="animate-spin" />}
    {children}
  </button>
);

/* ---------- Champs ---------- */
export const FIELD_INPUT =
  "w-full rounded-xl border border-[#DCEAF2] bg-[#F7FBFD] px-3 py-2 text-[12.5px] font-medium text-[#0B2235] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-[3px] focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-white/10";

/* Libellé + champ + explication sous le champ */
export const Field = ({ label, required, optional, hint, children, className }) => (
  <div className={className}>
    <div className="flex items-baseline gap-1.5">
      <span className="text-[12px] font-bold">{label}{required && <span className="text-[#0F9691]"> *</span>}</span>
      {optional && <span className="text-[10.5px] font-medium text-slate-400">facultatif</span>}
    </div>
    <div className="mt-1.5">{children}</div>
    {hint && <p className="mt-1 text-[11px] leading-snug text-slate-400">{hint}</p>}
  </div>
);

/* Pastille de choix (sélectionnée = fond aqua doux, bord aqua, coche) */
export const Chip = ({ on, children, className, ...p }) => (
  <button
    type="button"
    aria-pressed={!!on}
    className={cx(
      "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition",
      on
        ? "bg-[#E1F6F4] text-[#0B7A75] ring-1 ring-[#16B8B1] dark:bg-[#16B8B1]/15 dark:text-[#5EE9DF]"
        : "bg-white text-slate-600 ring-1 ring-[#DCEAF2] hover:ring-[#16B8B1]/70 dark:bg-white/5 dark:text-slate-200 dark:ring-white/10",
      className
    )}
    {...p}
  >
    {on && <Check size={11} strokeWidth={3} />}
    {children}
  </button>
);

/* ---------- Dialogue ---------- */
const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl", xl: "max-w-3xl" };

export function AquaDialog({ icon: Icon, title, subtitle, size = "md", wide, footer, footerLeft, onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); };
  }, [onClose]);

  return createPortal(
    <div
      className={cx(JAKARTA, "fixed inset-0 z-[100] flex items-center justify-center bg-[#0B2235]/40 p-3 text-[#0B2235] backdrop-blur-sm dark:text-white")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx("flex max-h-full w-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_30px_70px_-25px_rgba(11,34,53,0.55)] ring-1 ring-black/5 dark:bg-[#0B2234] dark:ring-white/10", SIZES[wide ? "xl" : size])}
      >
        <header className="flex items-center gap-3 bg-gradient-to-r from-[#D9F6F3] via-[#E3F0FD] to-white px-5 py-3.5 dark:from-[#0F4F5A] dark:via-[#16324F] dark:to-[#0B2234]">
          {Icon && (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-white/10 dark:text-[#5EE9DF]">
              <Icon size={16} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-extrabold leading-tight">{title}</h2>
            {subtitle && <p className="truncate text-[11.5px] text-[#4A7381] dark:text-slate-300">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-8 w-8 place-items-center rounded-full text-slate-500 transition hover:bg-white dark:text-slate-300 dark:hover:bg-white/10">
            <X size={15} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">{children}</div>

        {(footer || footerLeft) && (
          <footer className="flex flex-wrap items-center gap-3 border-t border-[#E3EEF4] bg-[#FAFDFE] px-5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="min-w-0 flex-1 text-[11.5px]">{footerLeft}</div>
            <div className="flex items-center gap-2">{footer}</div>
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}