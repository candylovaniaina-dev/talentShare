/* Emplacement : src/components/ui/Feedback.jsx
 * Retours utilisateur de la plateforme (remplace les toasts) :
 *  - succès  -> écran plein écran (se ferme seul)
 *  - erreur / info -> modale
 *  - confirmation -> modale (remplace window.confirm)
 *
 * Utilisation :
 *   import { FeedbackHost, notify, askConfirm } from "../components/ui/Feedback";
 *   <FeedbackHost />                      // une fois dans la page
 *   notify("Message", "success" | "error" | "info")   // même signature que showToast
 *   if (await askConfirm({ title, text, confirmLabel })) { ... }
 */

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertCircle, ArrowRight } from "lucide-react";

const hosts = [];
const top = () => hosts[hosts.length - 1];

/* Retire les emojis de début/fin pour garder un rendu sobre */
const clean = (s) =>
  String(s ?? "")
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+|[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, "")
    .trim();

/* Si aucune page n'a monté <FeedbackHost />, un hôte est monté automatiquement
   (les messages ne sont donc jamais perdus, même depuis une modale isolée). */
let autoMounted = false;
const ensureHost = () => {
  if (top() || autoMounted || typeof document === "undefined") return;
  autoMounted = true;
  const el = document.createElement("div");
  document.body.appendChild(el);
  createRoot(el).render(<FeedbackHost />);
};

export const notify = (message, type = "success") => {
  const text = clean(message);
  if (top()) { top().notify(text, type); return; }
  ensureHost();
  setTimeout(() => top()?.notify(text, type), 60);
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
@keyframes fbRing{0%{transform:scale(.7);opacity:.9}100%{transform:scale(1.5);opacity:0}}
@keyframes fbCheck{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
@keyframes fbTimer{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.fb-fade{animation:fbFade .2s ease both}
.fb-pop{animation:fbPop .3s cubic-bezier(.2,.8,.2,1) both}
.fb-ring{animation:fbRing 1.6s ease-out infinite}
.fb-check{stroke-dasharray:30;stroke-dashoffset:30;animation:fbCheck .5s .25s ease forwards}
.fb-timer{animation:fbTimer 2.8s linear forwards}
@media (prefers-reduced-motion:reduce){.fb-fade,.fb-pop,.fb-ring,.fb-timer{animation:none!important}.fb-check{animation:none!important;stroke-dashoffset:0}}
`;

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
      className="fb-root fb-fade fixed inset-0 z-[10100] flex items-center justify-center bg-[#0B2235]/95 p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div className="fb-pop flex w-full max-w-md flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span className="fb-ring absolute inset-0 rounded-full bg-[#16B8B1]/25" />
          <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B2235]">
            <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="fb-check" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </div>

        <h2 className="mt-8 text-2xl font-bold tracking-tight text-white">{title}</h2>
        {text && <p className="mt-3 max-w-sm text-sm font-medium leading-6 text-slate-300">{text}</p>}

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-9 inline-flex h-11 min-w-[190px] items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-6 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95"
          >
            {actionLabel} <ArrowRight size={15} />
          </button>
        )}
        {busyLabel && <p className="mt-6 text-sm font-medium text-[#16B8B1]">{busyLabel}</p>}
        {onClose && <span className="fb-timer mt-6 block h-0.5 w-24 origin-left rounded-full bg-[#16B8B1]/60" />}
      </div>
    </div>
  );
}

function Dialog({ tone = "error", title, text, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toneCls = {
    error: "bg-rose-50 text-rose-500 dark:bg-rose-500/10",
    warn: "bg-amber-50 text-amber-500 dark:bg-amber-400/10",
    info: "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/10",
  }[tone];

  return (
    <div className="fb-root fb-fade fixed inset-0 z-[10110] flex items-center justify-center bg-[#0B2235]/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="fb-pop w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
          <span className={`flex h-14 w-14 items-center justify-center rounded-full ${toneCls}`}><AlertCircle size={26} /></span>
          <h3 className="mt-4 text-[16px] font-bold text-[#0B2235] dark:text-white">{title}</h3>
          {text && <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
        </div>
        <div className="flex gap-2 px-6 pb-6 pt-5">{children}</div>
      </div>
    </div>
  );
}

export function FeedbackHost() {
  const [notice, setNotice] = useState(null);
  const [ask, setAsk] = useState(null);

  useEffect(() => {
    const host = {
      notify: (message, type) => setNotice({ message, type, id: Date.now() + Math.random() }),
      confirm: (opts) => new Promise((resolve) => setAsk({ ...opts, resolve })),
    };
    hosts.push(host);
    return () => {
      const i = hosts.indexOf(host);
      if (i >= 0) hosts.splice(i, 1);
    };
  }, []);

  useEffect(() => {
    if (notice?.type !== "success") return undefined;
    const t = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(t);
  }, [notice?.id]);

  const closeNotice = () => setNotice(null);
  const answer = (v) => { ask?.resolve(v); setAsk(null); };

  return (
    <>
      <style>{STYLES}</style>

      {notice?.type === "success" && <SuccessScreen title={notice.message} onClose={closeNotice} />}

      {notice && notice.type !== "success" && (
        <Dialog tone={notice.type === "info" ? "info" : "error"} title={notice.type === "info" ? "Information" : "Action impossible"} text={notice.message} onClose={closeNotice}>
          <button type="button" onClick={closeNotice} className="h-10 flex-1 rounded-xl bg-[#0B2235] text-[12px] font-bold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235]">Fermer</button>
        </Dialog>
      )}

      {ask && (
        <Dialog tone="warn" title={ask.title} text={ask.text} onClose={() => answer(false)}>
          <button type="button" onClick={() => answer(false)} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300">Annuler</button>
          <button type="button" onClick={() => answer(true)} className="h-10 flex-1 rounded-xl bg-rose-500 text-[12px] font-bold text-white transition hover:bg-rose-600 active:scale-95">{ask.confirmLabel || "Confirmer"}</button>
        </Dialog>
      )}
    </>
  );
}

export default FeedbackHost;