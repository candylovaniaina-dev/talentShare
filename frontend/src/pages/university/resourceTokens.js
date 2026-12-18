/* Système de surfaces et de boutons partagé par PlacementHeader et UniversityResources */

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16B8B1]";

/* Surfaces */
export const CARD =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,34,53,0.04),0_10px_28px_-16px_rgba(15,34,53,0.18)] dark:border-white/10 dark:bg-slate-900/60";
export const CARD_LINK = `transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-[0_14px_30px_-16px_rgba(15,150,145,0.55)] ${FOCUS} motion-reduce:transform-none motion-reduce:transition-none`;
export const SUBTLE = "rounded-xl bg-slate-50 ring-1 ring-inset ring-slate-100 dark:bg-white/5 dark:ring-white/5";
export const FIELD =
  "rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12.5px] outline-none transition focus-within:border-[#16B8B1] focus-within:ring-4 focus-within:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5";

/* Pastilles */
export const PILL = "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold dark:bg-white/10";
export const CHIP = "inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300";

/* Boutons */
export const BTN = `inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#1CC7C0] to-[#0F9691] px-4 py-2.5 text-[12.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(15,150,145,0.85)] ring-1 ring-inset ring-white/25 transition hover:brightness-105 active:scale-[0.98] ${FOCUS} motion-reduce:transition-none motion-reduce:active:scale-100`;
export const BTN_GHOST = `inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-bold text-slate-700 shadow-sm transition hover:border-[#16B8B1]/60 hover:text-[#0F7F7A] active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-200 ${FOCUS} motion-reduce:transition-none motion-reduce:active:scale-100`;
export const ICON_BTN = `grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-[#0F7F7A] shadow-sm transition hover:border-[#16B8B1]/60 hover:bg-teal-50 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 ${FOCUS} motion-reduce:transition-none motion-reduce:active:scale-100`;
export const LINK = "inline-flex items-center gap-1 rounded-md text-[12px] font-bold text-[#0F7F7A] hover:underline";

/* Teintes d'icônes : fond doux + icône colorée */
export const TINTS = {
  blue: "bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300",
  violet: "bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
};