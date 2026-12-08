import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, X } from "lucide-react";
import { cx, useJakartaFont, JAKARTA, PANEL, INK, SUB, PILL_PRIMARY, PILL_GHOST } from "./uniShared";

/* Emplacement : src/components/university/UniConfirm.jsx
 * Confirmation + écran de réussite, rendus dans <body> au-dessus des panneaux latéraux. */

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
        <div className={cx("fixed inset-0 z-[10050] flex items-center justify-center p-4", JAKARTA)}>
          <button type="button" aria-label="Fermer" onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-[#0B3445]/40 backdrop-blur-md" />
          <div role="alertdialog" aria-modal="true" aria-labelledby="uc-title"
            className={cx(PANEL, "relative w-full max-w-md overflow-hidden rounded-[28px] shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)]")}>
            <div className={cx("h-1", cfg.danger ? "bg-gradient-to-r from-rose-300 to-rose-500" : "bg-gradient-to-r from-[#A8EDE8] via-[#35E0D6] to-[#16B8B1]")} />

            <div className="flex items-start gap-4 p-6">
              <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                cfg.danger ? "bg-rose-50 text-rose-500 dark:bg-rose-400/10" : "bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445]")}>
                {cfg.danger ? <AlertTriangle size={19} /> : <HelpCircle size={19} />}
              </span>
              <div className="min-w-0 flex-1">
                <h3 id="uc-title" className={cx("text-[16px] font-extrabold leading-snug tracking-tight", INK)}>{cfg.title}</h3>
                {cfg.text && <p className={cx("mt-2 text-[13.5px] font-medium leading-relaxed", SUB)}>{cfg.text}</p>}
              </div>
              <button type="button" onClick={close} aria-label="Fermer"
                className="rounded-xl p-2 text-slate-400 transition hover:bg-[#0B3445]/5 hover:text-[#0B3445] dark:hover:bg-white/10"><X size={16} /></button>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#0B3445]/[0.07] px-6 py-4 dark:border-white/10">
              <button type="button" onClick={close} disabled={busy} className={PILL_GHOST}>Annuler</button>
              <button type="button" onClick={yes} disabled={busy}
                className={cx(cfg.danger
                  ? "inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-4 py-1.5 text-[12px] font-extrabold text-white transition hover:bg-rose-700 active:scale-[.98] disabled:opacity-60"
                  : PILL_PRIMARY)}>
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
    <div className={cx("fixed inset-0 z-[10060] flex items-center justify-center p-4", JAKARTA)}>
      <div className="absolute inset-0 bg-[#0B3445]/45 backdrop-blur-md" onClick={onClose} />
      <div role="dialog" aria-modal="true" className={cx(PANEL, "relative w-full max-w-md overflow-hidden rounded-[28px] text-center shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)]")}>
        <div className="h-1 bg-gradient-to-r from-[#A8EDE8] via-[#35E0D6] to-[#16B8B1]" />
        <div className="p-7">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-8 ring-[#16B8B1]/[0.08]">
            <CheckCircle2 size={30} />
          </span>
          <h3 className={cx("mt-5 text-[19px] font-extrabold tracking-tight", INK)}>{title}</h3>
          {text && <p className={cx("mt-2 text-[13.5px] font-medium leading-relaxed", SUB)}>{text}</p>}
          {children && <div className="mt-5 text-left">{children}</div>}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {primary && <button type="button" onClick={primary.onClick} className={cx(PILL_PRIMARY, "px-5 py-2.5 text-[13px]")}>{primary.label}</button>}
            <button type="button" onClick={onClose} className={cx(PILL_GHOST, "px-5 py-2.5 text-[13px]")}>{closeLabel}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
