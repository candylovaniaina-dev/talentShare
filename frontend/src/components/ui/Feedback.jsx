/* Emplacement : src/components/ui/Feedback.jsx
 * Retours utilisateur de la plateforme, branchés sur le système UNIQUE de toasts
 * (src/context/ToastContext.jsx) :
 *  - succès / erreur / info / avertissement -> toast flottant en haut à droite (jamais plein écran)
 *  - confirmation -> petite modale (remplace window.confirm)
 *
 * Utilisation (inchangée) :
 *   import { FeedbackHost, notify, askConfirm } from "../components/ui/Feedback";
 *   <FeedbackHost />                                  // une fois dans la page (pour askConfirm)
 *   notify("Message", "success" | "error" | "info" | "warning")   // même signature que showToast
 *   if (await askConfirm({ title, text, confirmLabel })) { ... }
 */

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toastBridge } from "../../context/ToastContext";

const hosts = [];
const top = () => hosts[hosts.length - 1];

/* Retire les emojis de début/fin pour garder un rendu sobre */
const clean = (s) =>
  String(s ?? "")
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+|[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, "")
    .trim();

/* Si aucune page n'a monté <FeedbackHost />, un hôte est monté automatiquement
   (les confirmations ne sont donc jamais perdues, même depuis une modale isolée). */
let autoMounted = false;
const ensureHost = () => {
  if (top() || autoMounted || typeof document === "undefined") return;
  autoMounted = true;
  const el = document.createElement("div");
  document.body.appendChild(el);
  createRoot(el).render(<FeedbackHost />);
};

/* Messages émis avant que le ToastProvider soit prêt : on les garde quelques instants */
const pending = [];

export const notify = (message, type = "success") => {
  const text = clean(message);
  if (!text) return;
  const kind = type === "warn" ? "warning" : type;

  if (toastBridge.show) {
    toastBridge.show(text, kind);
    return;
  }

  pending.push([text, kind]);
  setTimeout(() => {
    if (!toastBridge.show) return;
    while (pending.length) {
      const [t, k] = pending.shift();
      toastBridge.show(t, k);
    }
  }, 120);
};

export const askConfirm = (opts = {}) => {
  if (top()) return top().confirm(opts);
  ensureHost();
  return new Promise((resolve) => {
    setTimeout(() => {
      if (top()) top().confirm(opts).then(resolve);
      else resolve(window.confirm(opts.title || "Confirmer ?"));
    }, 60);
  });
};

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.fb-root,.fb-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes fbFade{from{opacity:0}to{opacity:1}}
@keyframes fbPop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
.fb-fade{animation:fbFade .2s ease both}
.fb-pop{animation:fbPop .28s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.fb-fade,.fb-pop{animation:none!important}}
`;

/* Conservé pour compatibilité : carte de succès centrée et compacte (plus d'écran plein) */
export function SuccessScreen({ title, text, onClose, actionLabel = "Continuer", busyLabel }) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fb-root fb-fade fixed inset-0 z-[10100] flex items-center justify-center bg-[#0B3445]/30 p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="fb-pop w-full max-w-sm rounded-[28px] bg-white p-7 text-center shadow-[0_30px_80px_-20px_rgba(11,52,69,.5)]" onClick={(e) => e.stopPropagation()}>
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_14px_26px_-10px_rgba(22,184,177,.85)]">
          <CheckCircle2 size={30} />
        </span>
        <h2 className="mt-5 text-lg font-extrabold text-[#0B3445]">{title}</h2>
        {text && <p className="mt-2 text-sm font-medium leading-6 text-[#0B3445]/60">{text}</p>}
        {onClose && (
          <button type="button" onClick={onClose} className="mt-6 h-11 w-full rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-sm font-extrabold text-[#06303A] transition hover:brightness-105 active:scale-95">
            {actionLabel}
          </button>
        )}
        {busyLabel && <p className="mt-4 text-sm font-semibold text-[#0F9691]">{busyLabel}</p>}
      </div>
    </div>
  );
}

function ConfirmDialog({ title, text, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fb-root fb-fade fixed inset-0 z-[10110] flex items-center justify-center bg-[#0B3445]/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-label={title} className="fb-pop w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(11,52,69,.5)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF0CF] to-[#FFD98A] text-[#8A5A00]"><AlertTriangle size={26} /></span>
          <h3 className="mt-4 text-[16px] font-extrabold text-[#0B3445]">{title}</h3>
          {text && <p className="mt-2 text-[13px] font-medium leading-6 text-[#0B3445]/60">{text}</p>}
        </div>
        <div className="flex gap-2 px-6 pb-6 pt-5">{children}</div>
      </div>
    </div>
  );
}

export function FeedbackHost() {
  const [ask, setAsk] = useState(null);

  useEffect(() => {
    const host = {
      confirm: (opts) => new Promise((resolve) => setAsk({ ...opts, resolve })),
    };
    hosts.push(host);
    return () => {
      const i = hosts.indexOf(host);
      if (i >= 0) hosts.splice(i, 1);
    };
  }, []);

  const answer = (v) => { ask?.resolve(v); setAsk(null); };

  return (
    <>
      <style>{STYLES}</style>

      {ask && (
        <ConfirmDialog title={ask.title} text={ask.text} onClose={() => answer(false)}>
          <button type="button" onClick={() => answer(false)} className="h-10 flex-1 rounded-xl border border-[#0B3445]/10 bg-white text-[12px] font-bold text-[#0B3445]/70 transition hover:bg-[#EAF8FF]">Annuler</button>
          <button type="button" onClick={() => answer(true)} className="h-10 flex-1 rounded-xl bg-rose-500 text-[12px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(244,63,94,.8)] transition hover:bg-rose-600 active:scale-95">{ask.confirmLabel || "Confirmer"}</button>
        </ConfirmDialog>
      )}
    </>
  );
}

export default FeedbackHost;