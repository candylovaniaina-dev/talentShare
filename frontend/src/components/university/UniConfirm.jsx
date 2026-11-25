import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, X } from "lucide-react";
import { cx } from "./uniShared";

/* Emplacement : src/components/university/UniConfirm.jsx
 * Remplace useConfirm de ./ui : texte complet (plus de troncature),
 * rendu dans <body> avec un z-index supérieur aux panneaux latéraux. */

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

export function useUniConfirm() {
  useJakartaFont();

  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);

  const ask = useCallback((c) => setCfg(c), []);
  const close = () => { if (!busy) setCfg(null); };

  const yes = async () => {
    setBusy(true);
    try { await cfg?.onYes?.(); } finally { setBusy(false); setCfg(null); }
  };

  useEffect(() => {
    if (!cfg) return undefined;
    const onKey = (e) => e.key === "Escape" && !busy && setCfg(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cfg, busy]);

  const node = cfg
    ? createPortal(
        <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
          <button type="button" aria-label="Fermer" onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-[#06141F]/70 backdrop-blur-sm" />
          <div role="alertdialog" aria-modal="true" aria-labelledby="uc-title"
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)] dark:bg-[#0F2A40]">
            <div className={cx("h-1", cfg.danger ? "bg-gradient-to-r from-rose-400 to-rose-600" : "bg-gradient-to-r from-[#7BE9D3] to-[#16B8B1]")} />

            <div className="flex items-start gap-4 p-6">
              <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                cfg.danger ? "bg-rose-50 text-rose-600 dark:bg-rose-400/10" : "bg-[#16B8B1]/12 text-[#0F9691]")}>
                {cfg.danger ? <AlertTriangle size={18} /> : <HelpCircle size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <h3 id="uc-title" className="text-[16px] font-semibold leading-snug text-[#0B1F33] dark:text-white">{cfg.title}</h3>
                {cfg.text && <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-300">{cfg.text}</p>}
              </div>
              <button type="button" onClick={close} aria-label="Fermer"
                className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"><X size={16} /></button>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-white/10 dark:bg-white/5">
              <button type="button" onClick={close} disabled={busy}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:bg-transparent dark:text-slate-200">
                Annuler
              </button>
              <button type="button" onClick={yes} disabled={busy}
                className={cx("inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition disabled:opacity-60",
                  cfg.danger ? "bg-rose-600 text-white hover:bg-rose-500" : "bg-[#16B8B1] text-[#0B1F33] hover:bg-[#0F9691] hover:text-white")}>
                {busy && <Loader2 size={14} className="animate-spin" />}
                {cfg.confirmLabel || "Confirmer"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return [node, ask];
}

/** Écran de réussite. primary = { label, onClick } (optionnel). */
export function UniDone({ open, title, text, children, primary, onClose, closeLabel = "Terminer" }) {
  useJakartaFont();

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[10060] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="absolute inset-0 bg-[#06141F]/80 backdrop-blur-md" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-2xl dark:bg-[#0F2A40]">
        <div className="h-1 bg-gradient-to-r from-[#7BE9D3] to-[#16B8B1]" />
        <div className="p-7">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16B8B1]/12 text-[#0F9691] ring-8 ring-[#16B8B1]/[0.06]">
            <CheckCircle2 size={28} />
          </span>
          <h3 className="mt-5 text-[19px] font-semibold text-[#0B1F33] dark:text-white">{title}</h3>
          {text && <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-300">{text}</p>}
          {children && <div className="mt-5 text-left">{children}</div>}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {primary && (
              <button type="button" onClick={primary.onClick}
                className="rounded-full bg-[#16B8B1] px-5 py-2.5 text-[13px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white">
                {primary.label}
              </button>
            )}
            <button type="button" onClick={onClose}
              className="rounded-full border border-slate-200 px-5 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">
              {closeLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}