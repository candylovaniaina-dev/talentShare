import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ArrowRight, Check, Lightbulb, Loader2, X } from "lucide-react";
import { JAKARTA, Photo, cx } from "../../components/university/uniShared";

/* src/pages/university/ModalShell.jsx — style Aqua (clair par défaut, sombre automatique) */

/* ---------- Styles partagés par toutes les modales ---------- */
export const INPUT =
  "mt-1.5 w-full rounded-2xl border border-[#D3E8F1] bg-white/90 px-4 py-3 text-[13.5px] font-medium text-[#0B2235] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/[0.06] dark:text-white dark:focus:bg-white/10";
export const LABEL = "block text-[12.5px] font-bold text-[#0B2235] dark:text-white";
export const pill = (on) =>
  cx(
    "rounded-full px-4 py-2 text-[12.5px] font-bold transition",
    on
      ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#06303A] shadow-md shadow-teal-500/25"
      : "bg-white text-slate-600 ring-1 ring-[#D3E8F1] hover:ring-[#16B8B1] dark:bg-white/5 dark:text-slate-200 dark:ring-white/10"
  );
export const AQUA_BANNER = "bg-gradient-to-r from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] dark:from-[#0F5F66] dark:via-[#1B4F7A] dark:to-[#3A2F7A]";

/* ---------- Carte de section ---------- */
export const Section = ({ title, hint, icon: Icon, tag, children }) => (
  <section className="rounded-[28px] border border-white bg-white/90 p-5 shadow-[0_18px_40px_-28px_rgba(11,52,69,0.5)] dark:border-white/10 dark:bg-white/[0.05] dark:shadow-none">
    <div className="mb-4 flex items-center gap-3">
      {Icon && (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-white shadow-lg shadow-teal-500/25">
          <Icon size={18} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="text-[14.5px] font-extrabold">{title}</h3>
        {hint && <p className="text-[12px] text-slate-400">{hint}</p>}
      </div>
      {tag && <span className="shrink-0 text-[11px] font-semibold text-slate-400">{tag}</span>}
    </div>
    {children}
  </section>
);

/* ---------- Lignes d'information ---------- */
export const Rows = ({ rows }) => (
  <dl className="mt-3 divide-y divide-[#DCEAF2]/70 dark:divide-white/10">
    {rows.map(([k, v]) => (
      <div key={k} className="flex justify-between gap-3 py-1.5 text-[12px]">
        <dt className="text-slate-400">{k}</dt>
        <dd className="truncate text-right font-bold">{v || <span className="font-medium text-slate-300 dark:text-slate-500">Non renseigné</span>}</dd>
      </div>
    ))}
  </dl>
);

/* ---------- Fiche sélectionnable ---------- */
export const ChoiceCard = ({ active, onClick, img, name, round = "rounded-2xl", rows = [] }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cx(
      "relative overflow-hidden rounded-3xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1] hover:shadow-lg hover:shadow-teal-500/10",
      active
        ? "border-[#16B8B1] bg-gradient-to-br from-[#D9F5F3] via-white to-[#EAF5FF] ring-4 ring-[#16B8B1]/15 dark:from-[#16B8B1]/20 dark:via-transparent dark:to-transparent"
        : "border-[#DCEAF2] bg-white/90 dark:border-white/10 dark:bg-white/[0.04]"
    )}
  >
    {active && (
      <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-white shadow-md shadow-teal-500/30">
        <Check size={13} strokeWidth={3} />
      </span>
    )}
    <div className="flex items-center gap-3 pr-7">
      <Photo src={img} name={name} size={48} round={round} />
      <p className="line-clamp-2 text-[13.5px] font-extrabold">{name}</p>
    </div>
    <Rows rows={rows} />
  </button>
);

/* ---------- Anneau de progression ---------- */
const Ring = ({ value }) => {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid h-12 w-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" className="stroke-[#D3E8F1] dark:stroke-white/10" />
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="stroke-[#16B8B1] transition-all duration-500" />
      </svg>
      <span className="absolute text-[10.5px] font-extrabold">{value}%</span>
    </div>
  );
};

/* ---------- Liste de contrôle (à droite, sous l'aperçu) ---------- */
const Checklist = ({ items }) => (
  <ul className="mt-4 space-y-2">
    {items.map(([label, done]) => (
      <li key={label} className={cx("flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[12px] font-bold transition", done ? "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#35E0D6]" : "bg-white/80 text-slate-400 dark:bg-white/[0.04]")}>
        <span className={cx("grid h-4 w-4 place-items-center rounded-full border", done ? "border-[#16B8B1] bg-[#16B8B1] text-white" : "border-dashed border-slate-300 dark:border-white/20")}>
          {done && <Check size={10} strokeWidth={3.5} />}
        </span>
        {label}
      </li>
    ))}
  </ul>
);

export default function ModalShell({
  icon: Icon, title, subtitle, steps, step, setStep, canNext, onSubmit, submitLabel, busy, error, clearError,
  preview, onClose, children,
  progress, checklist, missing, tip = "Les champs marqués d'un * sont obligatoires. Le reste améliore la visibilité.",
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); };
  }, [onClose]);

  const last = step === steps.length - 1;
  const pct = Math.max(0, Math.min(100, Math.round(progress ?? ((step + 1) / steps.length) * 100)));

  return createPortal(
    <div className={cx(JAKARTA, "fixed inset-0 z-[100] flex items-center justify-center bg-[#0B2235]/40 p-3 text-[#0B2235] backdrop-blur-md dark:text-white")}>
      <div role="dialog" aria-modal="true" aria-label={title} className="relative flex h-full max-h-[820px] w-full max-w-6xl flex-col overflow-hidden rounded-[32px] bg-[#F3FAFD] shadow-[0_40px_90px_-30px_rgba(11,34,53,0.6)] ring-1 ring-white/70 dark:bg-[#0B2234] dark:ring-white/10">
        {/* En-tête aqua */}
        <header className="relative flex items-center gap-4 bg-gradient-to-r from-[#A8EDE8] via-[#BBDFFF] to-[#EAF3FF] px-6 py-5 dark:from-[#0F4F5A] dark:via-[#16324F] dark:to-[#0B2234]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-[#0F9691] shadow-lg shadow-teal-500/20 dark:bg-white/10 dark:text-[#35E0D6]">
            {Icon && <Icon size={20} />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-extrabold leading-tight">{title}</h2>
            <p className="truncate text-[12.5px] text-[#2B5B6B] dark:text-slate-300">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-slate-500 shadow-sm transition hover:bg-white hover:text-[#0B2235] dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20">
            <X size={17} />
          </button>
        </header>

        {/* Corps : étapes | formulaire | aperçu */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[220px_1fr] lg:grid-cols-[230px_1fr_340px] lg:overflow-hidden">
          <nav aria-label="Étapes" className="flex gap-2 overflow-x-auto border-b border-[#DCEAF2] bg-white/70 p-3 md:flex-col md:gap-1 md:overflow-visible md:border-b-0 md:border-r md:p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="mb-2 hidden text-[11px] font-bold tracking-wide text-slate-400 md:block">Étapes</p>
            {steps.map(([label, hint], i) => {
              const done = i < step;
              const current = i === step;
              const locked = i > step && !(i === step + 1 && canNext);
              return (
                <button key={label} type="button" disabled={locked} onClick={() => setStep(i)}
                  aria-current={current ? "step" : undefined}
                  className={cx("flex shrink-0 items-center gap-3 rounded-2xl p-2 text-left transition md:w-full", current ? "bg-[#D9F5F3]/70 dark:bg-[#16B8B1]/15" : "hover:bg-white dark:hover:bg-white/5", locked && "opacity-50")}>
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-extrabold transition",
                    done ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-white shadow-md shadow-teal-500/30"
                      : current ? "bg-white text-[#0F9691] ring-2 ring-[#16B8B1] dark:bg-[#0B2234]"
                        : "bg-slate-100 text-slate-400 dark:bg-white/10")}>
                    {done ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0">
                    <b className="block text-[12.5px] leading-tight">{label}</b>
                    <span className="hidden text-[11px] leading-tight text-slate-400 md:block">{hint}</span>
                  </span>
                </button>
              );
            })}
            {tip && (
              <div className="mt-auto hidden rounded-2xl bg-gradient-to-br from-[#D9F5F3] to-[#E8F2FF] p-4 text-[11.5px] leading-relaxed text-[#2B5B6B] md:block dark:from-[#16B8B1]/15 dark:to-white/5 dark:text-slate-300">
                <Lightbulb size={14} className="mb-1.5 text-[#0F9691] dark:text-[#35E0D6]" />
                {tip}
              </div>
            )}
          </nav>

          <div className="space-y-4 p-5 lg:overflow-y-auto">{children}</div>

          <aside className="border-t border-[#DCEAF2] bg-white/60 p-5 md:col-span-2 lg:col-span-1 lg:overflow-y-auto lg:border-l lg:border-t-0 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="mb-4 flex items-center gap-3">
              <Ring value={pct} />
              <div>
                <h3 className="text-[14px] font-extrabold">Aperçu en direct</h3>
                <p className="text-[11.5px] leading-snug text-slate-400">Complétez le formulaire pour un meilleur rendu.</p>
              </div>
            </div>
            {preview}
            {checklist && <Checklist items={checklist} />}
          </aside>
        </div>

        {/* Pied */}
        <footer className="flex flex-wrap items-center gap-3 border-t border-[#DCEAF2] bg-white px-6 py-3.5 dark:border-white/10 dark:bg-[#0B2234]">
          {!canNext && missing ? (
            <span className="mr-auto flex items-center gap-2 text-[12px] font-bold text-amber-600 dark:text-amber-400">
              <AlertCircle size={14} /> À compléter : {missing}
            </span>
          ) : (
            <span className="mr-auto text-[12px] text-slate-400">Étape {step + 1} sur {steps.length}</span>
          )}
          <button type="button" onClick={step ? () => setStep(step - 1) : onClose} className="rounded-xl px-4 py-2.5 text-[12.5px] font-bold text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
            {step ? "Retour" : "Annuler"}
          </button>
          <button type="button" disabled={!canNext || busy} onClick={last ? onSubmit : () => setStep(step + 1)}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] px-6 py-3 text-[13px] font-extrabold text-[#06303A] shadow-lg shadow-teal-500/30 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
            {busy && <Loader2 size={14} className="animate-spin" />}
            {last ? submitLabel : "Continuer"}
            <ArrowRight size={14} />
          </button>
        </footer>

        {/* Erreur */}
        {error && (
          <div role="alertdialog" className="absolute inset-0 z-10 grid place-items-center bg-[#0B2235]/40 p-6 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl dark:bg-[#16324F]">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300"><AlertCircle size={22} /></span>
              <h3 className="text-[15px] font-extrabold">Action impossible</h3>
              <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-300">{error}</p>
              <button type="button" onClick={clearError} className="mt-5 rounded-2xl bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] px-6 py-2.5 text-[12.5px] font-extrabold text-[#06303A] shadow-lg shadow-teal-500/25">Compris</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}