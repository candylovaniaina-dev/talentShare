import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  LayoutGrid,
  List,
} from "lucide-react";
// Système de notifications UNIQUE de la plateforme (haut à droite)
import { Toast as GlobalToast } from "../publications/PublicationsUI";

/* ============================================================
   POLICE + ANIMATIONS (une seule fois, partagées par les pages)
============================================================ */

export const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";

/** Conteneur de page pleine largeur : plus de marges mortes à gauche/droite. */
export const PAGE = "w-full max-w-none px-4 py-5 sm:px-6 lg:px-8 lg:py-7";

/* Surfaces en verre (Tailwind uniquement : fonctionne sans feuille de style supplémentaire) */
const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";
const CTRL =
  "border border-white/90 bg-white/75 text-slate-600 shadow-sm transition hover:bg-white hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10";
const PRIMARY =
  "bg-[#2CC4BE] text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30";

export function ExplorerStyles() {
  return (
    <style>{`
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
@keyframes ts-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes ts-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ts-slide { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: none; } }
@keyframes ts-toast { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes ts-live { 0% { box-shadow: 0 0 0 0 rgba(22,184,177,.55); } 100% { box-shadow: 0 0 0 8px rgba(22,184,177,0); } }
@keyframes ts-pop { 0% { opacity: 0; transform: scale(.92) translateY(12px); } 60% { transform: scale(1.015); } 100% { opacity: 1; transform: none; } }
@keyframes ts-check { from { stroke-dashoffset: 30; } to { stroke-dashoffset: 0; } }
@keyframes ts-ring { 0% { transform: scale(.6); opacity: .7; } 100% { transform: scale(1.6); opacity: 0; } }
@keyframes ts-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }
.ts-rise { animation: ts-rise .4s cubic-bezier(.2,.7,.2,1) both; }
.ts-fade { animation: ts-fade .2s ease both; }
.ts-slide { animation: ts-slide .3s cubic-bezier(.2,.7,.2,1) both; }
.ts-toast { animation: ts-toast .25s ease both; }
.ts-live { animation: ts-live 1.8s ease-out infinite; }
.ts-pop { animation: ts-pop .38s cubic-bezier(.2,.8,.2,1) both; }
.ts-check { stroke-dasharray: 30; animation: ts-check .5s .2s ease-out both; }
.ts-ring { animation: ts-ring 1.4s ease-out infinite; }
.ts-timer { transform-origin: left; animation: ts-timer linear forwards; }
@media (prefers-reduced-motion: reduce) {
  .ts-rise, .ts-fade, .ts-slide, .ts-toast, .ts-live, .ts-pop, .ts-check, .ts-ring, .ts-timer { animation: none !important; }
}
`}</style>
  );
}

/* ============================================================
   HELPERS
============================================================ */

const DAY = 86400000;

export const hasValue = (v) => v !== null && v !== undefined && v !== "";

export const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
};

export const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export const daysSince = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Math.floor((Date.now() - date.getTime()) / DAY);
};

export const daysUntil = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Math.ceil((date.getTime() - Date.now()) / DAY);
};

export const formatRelativeDate = (value) => {
  const diff = daysSince(value);
  if (diff === null) return null;
  if (diff <= 0) return "Aujourd'hui";
  if (diff === 1) return "Hier";
  if (diff < 30) return `Il y a ${diff} jours`;
  return formatDate(value);
};

export const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "TS";

/* ============================================================
   HOOKS
============================================================ */

/** Compteur animé : le nombre « roule » vers sa nouvelle valeur. */
export function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    if (typeof target !== "number") return undefined;
    const from = previous.current;
    const start = performance.now();
    let raf;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (target - from) * eased);
      previous.current = next;
      setValue(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function AnimatedNumber({ value }) {
  const animated = useCountUp(value);
  return <>{typeof value === "number" ? animated : "…"}</>;
}

const SAVED_EVENT = "ts-saved-change";

/** Favoris persistants (localStorage), synchronisés entre composants et onglets. */
export function useSavedIds(storageKey) {
  const read = useCallback(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [storageKey]);

  const [ids, setIds] = useState(read);

  useEffect(() => {
    setIds(read());
    const onStorage = (e) => { if (!e.key || e.key === storageKey) setIds(read()); };
    const onLocal = (e) => { if (e.detail === storageKey) setIds(read()); };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SAVED_EVENT, onLocal);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SAVED_EVENT, onLocal);
    };
  }, [storageKey, read]);

  const toggle = useCallback(
    (id) => {
      const current = read();
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* stockage indisponible */
      }
      setIds(next);
      window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: storageKey }));
    },
    [storageKey, read]
  );

  return [ids, toggle];
}

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const flash = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return [toast, flash, () => setToast(null)];
}

/* ============================================================
   PETITS ÉLÉMENTS D'INTERFACE
============================================================ */

export const LABEL = "text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400";

const FIELD =
  "h-11 w-full rounded-xl border border-white/90 bg-white/80 pl-10 pr-8 text-[13px] font-medium text-[#102D43] shadow-sm outline-none transition " +
  "placeholder:font-normal placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 " +
  "dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500";

export function SearchField({ value, onChange, placeholder, label, icon: Icon = Search, className = "" }) {
  return (
    <label className={`relative block ${className}`}>
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        className={FIELD}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Effacer"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-200/60 hover:text-[#102D43] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X size={13} />
        </button>
      )}
    </label>
  );
}

/** Filtre rapide en pastille (activable). tone: teal | rose | amber */
export function QuickChip({ active, onClick, icon: Icon, children, tone = "teal" }) {
  const tones = {
    teal: "border-[#16B8B1]/50 bg-[#16B8B1]/12 text-[#0B7F7A] dark:text-[#7FD3CF]",
    rose: "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400",
    amber: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition active:scale-[0.98] ${
        active ? tones[tone] : `${CTRL}`
      }`}
    >
      {Icon && <Icon size={14} fill={active && tone !== "teal" ? "currentColor" : "none"} />}
      {children}
    </button>
  );
}

export function SelectBox({ value, onChange, label, children }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 cursor-pointer appearance-none rounded-xl border border-white/90 bg-white/75 pl-4 pr-9 text-xs font-bold text-[#102D43] shadow-sm outline-none transition hover:bg-white focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

export function IconButton({ onClick, label, disabled, spinning, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`flex h-11 w-11 items-center justify-center rounded-xl ${CTRL}`}
    >
      {children || <RefreshCw size={15} className={spinning ? "animate-spin" : ""} />}
    </button>
  );
}

export function ViewToggle({ value, onChange }) {
  const options = [
    { id: "grid", label: "Affichage en grille", icon: LayoutGrid },
    { id: "list", label: "Affichage en liste", icon: List },
  ];

  return (
    <div className="flex h-11 items-center gap-0.5 rounded-xl bg-white/50 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-label={label}
          aria-pressed={value === id}
          title={label}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
            value === id
              ? "bg-white text-[#0F9691] shadow-sm dark:bg-white/10"
              : "text-slate-400 hover:text-[#0F9691]"
          }`}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

export function FiltersButton({ count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-bold ${CTRL}`}
    >
      <SlidersHorizontal size={14} />
      Filtres
      {count > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2CC4BE] px-1 text-[10px] font-bold text-[#062B33]">
          {count}
        </span>
      )}
    </button>
  );
}

/** Barre d'outils pleine largeur : recherche à gauche, actions à droite. */
export function Toolbar({ children, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl p-3 ${GLASS} ${className}`}>
      {children}
    </div>
  );
}

/** Rappel des filtres actifs, chacun supprimable d'un clic. */
export function ActiveFilters({ items, onReset }) {
  if (!items.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onRemove}
          className="group inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 py-1.5 pl-3 pr-2 text-[11px] font-bold text-[#0B7F7A] transition hover:bg-rose-50 hover:text-rose-600 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
        >
          {item.label}
          <X size={12} className="opacity-60 group-hover:opacity-100" />
        </button>
      ))}
      <button
        type="button"
        onClick={onReset}
        className="text-[11px] font-bold text-[#0F9691] transition hover:text-[#0B6F6B] dark:text-[#16B8B1]"
      >
        Tout effacer
      </button>
    </div>
  );
}

/* ============================================================
   TIROIR DE FILTRES (panneau flottant clair)
============================================================ */

export function FilterDrawer({ open, onClose, activeCount, onReset, resultCount, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] flex justify-end" role="dialog" aria-modal="true" aria-label="Filtres">
      <div className="ts-fade absolute inset-0 bg-[#102D43]/25 backdrop-blur-[3px]" onClick={onClose} />

      <aside className="ts-slide relative flex h-full w-full max-w-[420px] flex-col overflow-hidden bg-[#F4FAFC]/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:bg-[#0B2235]/95 sm:m-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[28px] sm:border sm:border-white/90 dark:sm:border-white/10">
        <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#36CFC9] to-[#0F9691]" />
        <header className="relative shrink-0 overflow-hidden border-b border-[#102D43]/[.07] px-5 py-5 dark:border-white/10">
          <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#36CFC9]/30 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#0B7F7A] ring-1 ring-[#16B8B1]/20">
                <SlidersHorizontal size={18} />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#102D43] dark:text-white">Filtres</h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeCount > 0 ? `${activeCount} filtre${activeCount > 1 ? "s" : ""} actif${activeCount > 1 ? "s" : ""}` : "Affinez votre recherche"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les filtres"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-slate-500 shadow-sm transition hover:bg-white hover:text-[#102D43]"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">{children}</div>

        <footer className="flex shrink-0 items-center gap-3 border-t border-[#102D43]/[.07] bg-white/60 px-5 py-4 dark:border-white/10 dark:bg-white/5">
          <button
            type="button"
            onClick={onReset}
            disabled={activeCount === 0}
            className={`h-12 rounded-xl px-5 text-xs font-bold ${CTRL} disabled:opacity-40`}
          >
            Réinitialiser
          </button>
          <button type="button" onClick={onClose} className={`h-12 flex-1 rounded-xl text-sm font-bold ${PRIMARY}`}>
            Voir {resultCount} résultat{resultCount > 1 ? "s" : ""}
          </button>
        </footer>
      </aside>
    </div>
  );
}

export function DrawerSection({ title, children }) {
  return (
    <section className="mb-7">
      <h3 className={`${LABEL} mb-3`}>{title}</h3>
      {children}
    </section>
  );
}

export function OptionPill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-2 text-xs transition ${
        active
          ? "border-[#16B8B1]/50 bg-[#16B8B1]/12 font-bold text-[#0B7F7A] dark:text-[#7FD3CF]"
          : "border-white/90 bg-white/75 font-medium text-slate-600 hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
      }`}
    >
      {children}
    </button>
  );
}

/* ============================================================
   LISTES, ÉTATS, PAGINATION
============================================================ */

export function ResultsGrid({ view, children }) {
  return (
    <div
      className={
        view === "list"
          ? "mt-5 flex w-full flex-col gap-3"
          : "mt-5 grid w-full items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      }
    >
      {children}
    </div>
  );
}

export function SkeletonCards({ view, count = 8 }) {
  return (
    <ResultsGrid view={view}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-3xl p-5 ${GLASS}`}>
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#B9EDEB]/50" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-2/5 rounded bg-[#B9EDEB]/50" />
              <div className="h-2.5 w-1/4 rounded bg-[#B9EDEB]/40" />
            </div>
          </div>
          <div className="mt-5 h-4 w-3/4 rounded bg-[#B9EDEB]/50" />
          <div className="mt-3 h-3 rounded bg-[#B9EDEB]/40" />
          <div className="mt-2 h-3 w-4/5 rounded bg-[#B9EDEB]/40" />
          <div className="mt-5 h-12 rounded-xl bg-[#B9EDEB]/40" />
        </div>
      ))}
    </ResultsGrid>
  );
}

export function EmptyState({ icon: Icon, title, text, actionLabel, onAction }) {
  return (
    <div className={`ts-rise mt-5 w-full rounded-3xl border-dashed px-5 py-20 text-center ${GLASS}`}>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0F9691] ring-8 ring-[#16B8B1]/5">
        <Icon size={26} />
      </div>
      <h3 className="mt-6 text-lg font-extrabold text-[#102D43] dark:text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>
      {onAction && (
        <button type="button" onClick={onAction} className={`mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold ${PRIMARY}`}>
          <X size={15} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

const buildPages = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…a");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("…b");
  pages.push(total);
  return pages;
};

export function Pagination({ page, totalPages, onChange, label }) {
  if (totalPages <= 1) return null;

  const base = `flex h-10 items-center justify-center rounded-xl text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${CTRL}`;

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-2 pt-8">
      <button type="button" onClick={() => onChange(Math.max(1, page - 1))} disabled={page === 1} aria-label="Page précédente" className={`${base} gap-1 px-3`}>
        <ChevronLeft size={15} />
        Précédent
      </button>

      {buildPages(page, totalPages).map((p) =>
        typeof p === "string" ? (
          <span key={p} className="px-1 text-xs text-slate-400">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={page === p ? "page" : undefined}
            className={
              page === p
                ? `flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-xs font-bold ${PRIMARY}`
                : `${base} min-w-10 px-3`
            }
          >
            {p}
          </button>
        )
      )}

      <button type="button" onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page === totalPages} aria-label="Page suivante" className={`${base} gap-1 px-3`}>
        Suivant
        <ChevronRight size={15} />
      </button>
    </nav>
  );
}

/* ============================================================
   NOTIFICATIONS : délégation au Toast global (haut à droite)
   Les signatures d'origine sont conservées.
============================================================ */

const TOAST_TITLES = { success: "Succès", error: "Erreur", warning: "Attention", info: "Information" };

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const type = TOAST_TITLES[toast.type] ? toast.type : "success";
  // La fermeture automatique est déjà gérée par useToast : duration = 0
  return <GlobalToast type={type} title={TOAST_TITLES[type]} message={toast.msg} onClose={onClose} duration={0} />;
}

/**
 * Anciennement un modal plein écran : c'est désormais un toast.
 * Usage inchangé : <SuccessModal open={ok} onClose={() => setOk(false)} title="Enregistré" message="…" />
 */
export function SuccessModal({ open, onClose, title = "Opération réussie", message, autoClose = 3500 }) {
  if (!open) return null;
  return <GlobalToast type="success" title={title} message={message} onClose={onClose} duration={autoClose} />;
}

/* ============================================================
   VISUELS DE CARTE
============================================================ */

export function MatchRing({ score, size = 44 }) {
  const color = score >= 70 ? "#16B8B1" : score >= 50 ? "#F59E0B" : "#94A3B8";

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      title={`${Math.round(score)}% de correspondance avec votre profil`}
      role="img"
      aria-label={`${Math.round(score)}% de correspondance avec votre profil`}
    >
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-[#102D43]/10 dark:text-white/10" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="94.25"
          strokeDashoffset={94.25 - (94.25 * score) / 100}
          style={{ transition: "stroke-dashoffset .8s ease" }}
        />
      </svg>
      <span className="relative text-[10px] font-extrabold" style={{ color }}>
        {Math.round(score)}%
      </span>
    </div>
  );
}

export function Avatar({ url, name, tone = "teal" }) {
  const [failed, setFailed] = useState(false);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name}
        onError={() => setFailed(true)}
        className="h-11 w-11 shrink-0 rounded-xl border border-white/90 object-cover shadow-sm dark:border-white/10"
      />
    );
  }

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold ${
        tone === "indigo"
          ? "border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-400"
          : "border-white/90 bg-gradient-to-br from-[#DDF8F7] to-[#B9EDEB] text-[#0F9691] dark:border-white/10 dark:from-[#16B8B1]/10 dark:to-[#16B8B1]/5 dark:text-[#16B8B1]"
      }`}
    >
      {getInitials(name)}
    </div>
  );
}

/** Pastille de statut calculée automatiquement (Nouveau, Clôture proche…). tone: teal | amber | rose | slate | indigo */
export function StatusBadge({ tone = "teal", children }) {
  const tones = {
    teal: "bg-[#16B8B1]/12 text-[#0B7F7A] dark:bg-[#16B8B1]/10 dark:text-[#7FD3CF]",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
    slate: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
    indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Mini-bloc d'information (icône + libellé + valeur). */
export function InfoTile({ icon: Icon, label, value, muted, tone }) {
  const toneClass = tone === "amber" ? "text-amber-600 dark:text-amber-400" : "text-[#102D43] dark:text-white";

  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-white/90 bg-white/60 px-3 py-2.5 dark:border-white/5 dark:bg-white/5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/12 text-[#0F9691] dark:bg-white/10 dark:text-[#16B8B1]">
        <Icon size={14} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className={`truncate text-xs font-extrabold ${muted ? "font-semibold text-slate-400 dark:text-slate-500" : toneClass}`}>{value}</p>
      </div>
    </div>
  );
}