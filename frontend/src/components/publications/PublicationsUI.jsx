import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  Search, ChevronDown, MoreHorizontal, Trash2, X, Check, Loader2, Inbox,
  ChevronRight, LayoutList, LayoutGrid, AlertCircle, AlertTriangle, Info,
} from "lucide-react";

/* ============================================ */
/* Helpers (inchangés)                          */
/* ============================================ */
export const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export const timestamp = (item) => {
  const date = item?.created_at || item?.published_at || item?.updated_at;
  if (!date) return 0;
  const result = new Date(date).getTime();
  return Number.isNaN(result) ? 0 : result;
};

export const fmtDate = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(parsed);
};

export const initials = (name = "") =>
  String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

/* ============================================ */
/* Boutons                                      */
/* ============================================ */
const BUTTON_VARIANTS = {
  primary: "bg-[#2CC4BE] text-[#062B33] font-bold shadow-sm shadow-[#16B8B1]/30 hover:bg-[#22B3AD] focus-visible:ring-[#16B8B1]",
  secondary: "border border-white/90 bg-white/75 text-[#102D43] shadow-sm hover:bg-white focus-visible:ring-[#16B8B1]/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10",
  ghost: "text-slate-600 hover:bg-white/70 hover:text-[#102D43] focus-visible:ring-[#16B8B1]/60 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white",
  soft: "bg-[#16B8B1]/12 text-[#0B7F7A] hover:bg-[#16B8B1]/22 focus-visible:ring-[#16B8B1] dark:text-[#5EE0DA]",
  danger: "text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-rose-300 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400",
};

const BUTTON_SIZES = { sm: "h-8 px-3 text-xs", md: "h-9 px-3.5 text-[13px]" };

export function Button({ variant = "secondary", size = "sm", icon: Icon, to, className = "", children, ...props }) {
  const classes = `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`;
  if (to) return <Link to={to} className={classes} {...props}>{Icon && <Icon size={14} />}{children}</Link>;
  return <button type="button" className={classes} {...props}>{Icon && <Icon size={14} />}{children}</button>;
}

/* ============================================ */
/* Onglets en capsule                           */
/* ============================================ */
export function Segmented({ value, onChange, options = [] }) {
  return (
    <div role="tablist" className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-white/55 p-1 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
      {options.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] transition ${
              active
                ? "bg-white font-bold text-[#102D43] shadow-sm dark:bg-white/10 dark:text-white"
                : "font-medium text-slate-500 hover:text-[#102D43] dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {option.label}
            <span className={`min-w-5 rounded-md px-1.5 py-0.5 text-center text-[10px] font-bold tabular-nums ${active ? "bg-[#16B8B1]/15 text-[#0B7F7A] dark:text-[#5EE0DA]" : "bg-slate-100/80 text-slate-500 dark:bg-white/10 dark:text-slate-400"}`}>
              {option.count ?? 0}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* Commutateur liste / grille */
export function ViewToggle({ value, onChange }) {
  const items = [{ id: "list", icon: LayoutList, label: "Vue liste" }, { id: "grid", icon: LayoutGrid, label: "Vue grille" }];
  return (
    <div className="inline-flex h-9 items-center gap-0.5 rounded-xl bg-white/55 p-0.5 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
      {items.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex h-8 w-8 items-center justify-center rounded-[10px] transition ${value === id ? "bg-white text-[#0B7F7A] shadow-sm dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

/* Recherche */
export function SearchInput({ value, onChange, placeholder = "Rechercher..." }) {
  return (
    <div className="relative w-full sm:w-64">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-xl border border-white/90 bg-white/80 pl-9 pr-3 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
      />
    </div>
  );
}

/* Liste déroulante */
export function SelectField({ value, onChange, options = [], label }) {
  return (
    <label className="relative block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-9 w-full appearance-none rounded-xl border border-white/90 bg-white/80 pl-3 pr-8 text-[13px] text-slate-700 transition hover:bg-white focus:border-[#16B8B1] focus:outline-none focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
      >
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

/* Statuts */
export function StatusBadge({ status, config = {} }) {
  const item = config[status] || { label: status || "Non défini", style: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-400", dot: "bg-slate-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${item.style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />{item.label}
    </span>
  );
}

/* Briques de carte */
export function MetaItem({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      {Icon && <Icon size={13} className="text-slate-400" />}{children}
    </span>
  );
}

export function Figure({ value, label, accent = false }) {
  return (
    <div className="min-w-[56px]">
      <p className={`text-lg font-bold leading-none tabular-nums ${accent ? "text-[#0F9691]" : "text-[#102D43] dark:text-white"}`}>{value}</p>
      <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function Pipeline({ steps = [], current = -1 }) {
  return (
    <div className="flex w-full max-w-md items-start gap-1.5" aria-hidden="true">
      {steps.map((step, i) => (
        <div key={step.id} className="min-w-0 flex-1">
          <div className={`h-1 rounded-full ${i <= current ? "bg-[#16B8B1]" : "bg-slate-200/80 dark:bg-white/10"}`} />
          <p className={`mt-1.5 truncate text-[11px] ${i === current ? "font-bold text-[#102D43] dark:text-white" : "text-slate-400"}`}>{step.label}</p>
        </div>
      ))}
    </div>
  );
}

/* Menu contextuel */
export function DropdownActions({ items = [] }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const handleAction = (item) => { setOpen(false); if (item.onClick) item.onClick(); };
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        aria-label="Ouvrir les actions"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${open ? "bg-white text-[#102D43] shadow-sm dark:bg-white/10 dark:text-white" : "text-slate-400 hover:bg-white/80 hover:text-slate-700 dark:hover:bg-white/5 dark:hover:text-slate-200"}`}
      >
        <MoreHorizontal size={17} />
      </button>
      {open && (
        <>
          <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-9 z-40 min-w-[200px] overflow-hidden rounded-2xl border border-white/90 bg-white/95 p-1.5 shadow-[0_24px_50px_-20px_rgba(16,45,67,.4)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0B2235]/95">
            {items.map((item, index) => {
              const Icon = item.icon || ChevronRight;
              const classes = `flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${item.danger ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" : "text-slate-600 hover:bg-[#16B8B1]/10 hover:text-[#102D43] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"}`;
              return item.to ? (
                <Link key={`${item.label}-${index}`} to={item.to} onClick={() => setOpen(false)} className={classes}><Icon size={14} />{item.label}</Link>
              ) : (
                <button key={`${item.label}-${index}`} type="button" onClick={() => handleAction(item)} className={classes}><Icon size={14} />{item.label}</button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================ */
/* Confirmation de suppression                  */
/* ============================================ */
export function ConfirmDialog({ title, message, fallbackError = "Une erreur est survenue.", onConfirm, onCancel }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    if (loading) return;
    setLoading(true); setError("");
    try { await onConfirm(); }
    catch (err) { setError(err.response?.data?.message || err.message || fallbackError); setLoading(false); }
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#102D43]/30 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm"
      onClick={loading ? undefined : onCancel}
    >
      <style>{`@keyframes tsConfirmIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.ts-confirm{animation:none!important}}`}</style>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="ts-confirm w-full max-w-sm overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95"
        style={{ animation: "tsConfirmIn .24s cubic-bezier(.2,.8,.2,1) both" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <Trash2 size={19} />
          </span>
          <h3 className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">{title}</h3>
          <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#102D43]/[.07] bg-[#F2F7FA]/70 px-5 py-3 dark:border-white/10 dark:bg-white/5">
          <Button variant="secondary" size="md" disabled={loading} onClick={onCancel}>Annuler</Button>
          <button
            type="button"
            disabled={loading}
            onClick={confirm}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-rose-600 px-3.5 text-[13px] font-bold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-700 disabled:opacity-60"
          >
            {loading ? <><Loader2 size={14} className="animate-spin" /> Suppression…</> : <><Trash2 size={14} /> Supprimer</>}
          </button>
        </div>
      </div>
    </div>, document.body
  );
}

/* ============================================ */
/* Toast global (haut à droite)                 */
/* Unique système de notification des publications.  */
/* ============================================ */
const TOAST_TYPES = {
  success: {
    icon: Check,
    box: "border-[#16B8B1]/30 bg-[#E3F8F6]/95 dark:border-[#16B8B1]/30 dark:bg-[#0B3B44]/95",
    chip: "bg-[#16B8B1] text-white",
    title: "text-[#0B5E5A] dark:text-[#8EF0EA]",
  },
  error: {
    icon: AlertCircle,
    box: "border-rose-200 bg-rose-50/95 dark:border-rose-400/30 dark:bg-[#3B1A27]/95",
    chip: "bg-rose-500 text-white",
    title: "text-rose-800 dark:text-rose-200",
  },
  warning: {
    icon: AlertTriangle,
    box: "border-amber-200 bg-amber-50/95 dark:border-amber-400/30 dark:bg-[#3B2E13]/95",
    chip: "bg-amber-500 text-white",
    title: "text-amber-800 dark:text-amber-200",
  },
  info: {
    icon: Info,
    box: "border-sky-200 bg-sky-50/95 dark:border-sky-400/30 dark:bg-[#10304A]/95",
    chip: "bg-sky-500 text-white",
    title: "text-sky-800 dark:text-sky-200",
  },
};

export function Toast({ type = "success", title, message, onClose, duration = 5000 }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!duration) return undefined;
    const t = setTimeout(() => closeRef.current && closeRef.current(), duration);
    return () => clearTimeout(t);
  }, [duration, title, message]);

  const cfg = TOAST_TYPES[type] || TOAST_TYPES.info;
  const Icon = cfg.icon;

  return createPortal(
    <div
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
      className={`ts-toast fixed right-4 top-4 z-[10001] flex w-[calc(100vw-2rem)] max-w-[380px] items-start gap-3 rounded-2xl border px-4 py-3 font-['Plus_Jakarta_Sans',sans-serif] shadow-[0_22px_50px_-22px_rgba(16,45,67,.45)] backdrop-blur-xl ${cfg.box}`}
      style={{ animation: "tsToastIn .3s cubic-bezier(.2,.8,.2,1) both" }}
    >
      <style>{`@keyframes tsToastIn{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.ts-toast{animation:none!important}}`}</style>
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${cfg.chip}`}>
        <Icon size={13} strokeWidth={2.6} />
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className={`text-[13px] font-extrabold leading-5 ${cfg.title}`}>{title}</p>}
        {message && <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{message}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer la notification"
        className="rounded-lg p-1 text-slate-400 transition hover:bg-white/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <X size={14} />
      </button>
    </div>,
    document.body
  );
}

/* Notification : conserve la signature d'origine (message, onClose).
   Par défaut un succès ; passer type="error" | "warning" | "info" si besoin. */
export function Notice({ message, onClose, type = "success" }) {
  if (!message) return null;
  return <Toast type={type} message={message} onClose={onClose} />;
}

/* ============================================ */
/* Chargement                                   */
/* ============================================ */
export function ListSkeleton({ label = "Chargement..." }) {
  return (
    <div className="space-y-2.5" role="status" aria-label={label}>
      {[1, 2, 3].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border border-white/90 bg-white/65 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-2"><div className="h-5 w-16 rounded-full bg-slate-200/60 dark:bg-white/5" /><div className="h-5 w-12 rounded-full bg-slate-200/60 dark:bg-white/5" /></div>
          <div className="mt-3 h-4 w-2/5 rounded bg-slate-200/60 dark:bg-white/5" />
          <div className="mt-2 h-3 w-3/5 rounded bg-slate-200/60 dark:bg-white/5" />
          <div className="mt-4 h-1 w-full max-w-md rounded bg-slate-200/60 dark:bg-white/5" />
        </div>
      ))}
    </div>
  );
}

/* État vide */
export function EmptyPanel({ icon: Icon = Inbox, title, text, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#16B8B1]/30 bg-white/60 px-5 py-12 text-center backdrop-blur-md dark:border-white/10 dark:bg-white/5">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0B7F7A] dark:text-[#5EE0DA]"><Icon size={19} strokeWidth={1.8} /></div>
      <h3 className="mt-4 text-sm font-extrabold text-[#102D43] dark:text-white">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-6 text-slate-500 dark:text-slate-400">{text}</p>
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}