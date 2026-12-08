import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import {
  X, Search, ChevronLeft, ChevronRight, ChevronDown, Inbox, AlertTriangle, RotateCcw, Loader2, AlertCircle, CheckCircle2,
} from "lucide-react";
import api from "../../services/api";
// ⚠️ Système de toasts global existant (ToastProvider / useToast). Si le fichier se trouve ailleurs, ajustez UNIQUEMENT cette ligne.
import { useToast } from "../../context/ToastContext";

/* ============================================================
   Emplacement : src/pages/admin/adminUi.jsx
   Design system de l'espace administrateur — « Premium Floating Glass SaaS »

   - Les surfaces utilisent les classes globales du shell (.ts-glass-strong…)
   - Mode clair (par défaut) + mode sombre via les variantes `dark:`
   - Succès / erreurs : toasts globaux (plus de modales plein écran)
   - Confirmations, motifs, modales, tiroirs : un seul système, accessible
   Les exports historiques sont conservés (mêmes noms, mêmes signatures).
============================================================ */

export const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";
export const cx = (...c) => c.filter(Boolean).join(" ");

/* ---------- Jetons de style partagés ---------- */
export const INK = "text-[#0B3445] dark:text-white";
export const MUTED = "text-[#4F6B7A] dark:text-[#A6B2D1]";
export const FAINT = "text-[#7B93A1] dark:text-[#7F8CAD]";
export const SOFT = "bg-[#0B3445]/[0.045] dark:bg-white/[0.06]";
export const HAIR = "border-[#0B3445]/10 dark:border-white/10";

/* ---------- Formatage ---------- */

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

export const fmtNumber = (n) => new Intl.NumberFormat("fr-FR").format(Number(n || 0));

export function timeAgo(d) {
  if (!d) return "—";
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `il y a ${Math.floor(s / 86400)} j`;
  return fmtDate(d);
}

export const ROLE_LABELS = {
  admin: "Administrateur",
  company: "Entreprise",
  employee: "Talent",
  student: "Étudiant",
  university: "Université",
};

export const STATUS_LABELS = {
  active: "Actif",
  inactive: "Inactif",
  suspended: "Suspendu",
};

export const CONTENT_STATUS_LABELS = {
  draft: "Brouillon",
  published: "Publié",
  paused: "En pause",
  closed: "Fermé",
  filled: "Pourvu",
  expired: "Expiré",
  pending_employee: "En attente du talent",
  planned: "Planifiée",
  active: "Active",
  completed: "Terminée",
  cancelled: "Annulée",
  trial: "Période d'essai",
  pending: "En attente",
  approved: "Approuvée",
  rejected: "Refusée",
  signed: "Signée",
  to_sign: "À signer",
  archived: "Archivée",
  final: "Finale",
};

/** Libellés des actions du journal d'audit (les actions inconnues sont affichées proprement telles quelles). */
export const ACTION_LABELS = {
  "user.status": "Statut utilisateur",
  "user.create_admin": "Création d'un administrateur",
  "user.delete": "Suppression de compte",
  "user.restore": "Restauration de compte",
  "user.revoke_sessions": "Sessions révoquées",
  "user.verify_email": "Email vérifié",
  "user.export": "Export CSV",
  "company.verify": "Entreprise vérifiée",
  "company.unverify": "Vérification retirée",
  "university.verify": "Université vérifiée",
  "university.unverify": "Vérification retirée",
  "verification.approved": "Vérification validée",
  "verification.rejected": "Vérification refusée",
};

export const actionLabel = (a) => ACTION_LABELS[a] || String(a || "—").replace(/[._]/g, " · ");
export const actionTone = (a) =>
  /delete|reject|unverify|suspend|closed/.test(a || "") ? "rose" : /verify|approved|restore|create/.test(a || "") ? "green" : "slate";

/** Extrait un message lisible d'une erreur axios (y compris erreurs de validation Laravel). */
export function apiError(err, fallback = "Une erreur est survenue. Réessayez.") {
  const data = err?.response?.data;
  if (data?.errors) {
    const first = Object.values(data.errors).flat()[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

/** Erreurs de validation Laravel → { champ: message } pour les afficher sous les champs concernés. */
export function fieldErrors(err) {
  const e = err?.response?.data?.errors;
  if (!e) return {};
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
}

/* ---------- Hook media query ---------- */

export function useMediaQuery(query) {
  const get = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [query]);

  return matches;
}

/* ---------- Badge ---------- */

const TONES = {
  slate: "bg-[#0B3445]/[0.06] text-[#35566A] ring-[#0B3445]/10 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
  teal: "bg-[#16B8B1]/12 text-[#0B7F7A] ring-[#16B8B1]/25 dark:text-[#5EE0DA]",
  blue: "bg-[#4F9BF0]/12 text-[#1F5FB0] ring-[#4F9BF0]/25 dark:text-[#8DBCF7]",
  amber: "bg-amber-400/15 text-amber-800 ring-amber-400/30 dark:text-amber-300",
  rose: "bg-rose-400/12 text-rose-700 ring-rose-400/25 dark:text-rose-300",
  green: "bg-emerald-400/14 text-emerald-700 ring-emerald-400/25 dark:text-emerald-300",
  violet: "bg-violet-400/14 text-violet-700 ring-violet-400/25 dark:text-violet-300",
  navy: "bg-[#0B3445] text-white ring-[#0B3445] dark:bg-white/15 dark:ring-white/10",
};

const DOTS = {
  slate: "bg-slate-400", teal: "bg-[#16B8B1]", blue: "bg-[#4F9BF0]", amber: "bg-amber-500",
  rose: "bg-rose-500", green: "bg-emerald-500", violet: "bg-violet-500", navy: "bg-white",
};

export function Badge({ tone = "slate", children, className, dot = true }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset", TONES[tone] || TONES.slate, className)}>
      {dot && <span className={cx("h-1.5 w-1.5 rounded-full", DOTS[tone] || DOTS.slate)} />}
      {children}
    </span>
  );
}

export const roleTone = (r) => ({ admin: "navy", company: "blue", employee: "teal", student: "teal", university: "amber" }[r] || "slate");
export const statusTone = (s) =>
  ({
    active: "green", published: "green", approved: "green", completed: "green", signed: "green",
    inactive: "slate", draft: "slate", closed: "slate", expired: "slate", cancelled: "slate", archived: "slate",
    suspended: "rose", rejected: "rose",
    pending: "amber", paused: "amber", pending_employee: "amber", to_sign: "amber", planned: "blue", trial: "violet", filled: "teal",
  }[s] || "slate");

/* ---------- Cartes ---------- */

/** Panneau flottant en verre (surface très lisible : opacité renforcée). */
export function Card({ className, children, ...rest }) {
  return (
    <div {...rest} className={cx("ts-glass-strong rounded-[26px] text-[#0B3445] dark:text-slate-100", className)}>
      {children}
    </div>
  );
}

/** En-tête de carte : titre + indication + action à droite. */
export function CardHeader({ title, hint, action, icon: Icon }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5EE0DA]">
            <Icon size={17} strokeWidth={2} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className={cx("truncate text-[15px] font-extrabold tracking-tight", INK)}>{title}</h3>
          {hint && <p className={cx("mt-0.5 text-[12px]", FAINT)}>{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const TINT_CHIP = {
  teal: "bg-[#16B8B1]/14 text-[#0F9691] dark:text-[#5EE0DA]",
  blue: "bg-[#4F9BF0]/14 text-[#1F5FB0] dark:text-[#8DBCF7]",
  navy: "bg-[#0B3445]/10 text-[#0B3445] dark:bg-white/10 dark:text-slate-200",
  amber: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  rose: "bg-rose-400/15 text-rose-600 dark:text-rose-300",
  violet: "bg-violet-400/15 text-violet-600 dark:text-violet-300",
};
export const tintChip = (tint) => TINT_CHIP[tint] || TINT_CHIP.teal;

/** Tuile de statistique compacte (conservée pour compatibilité). */
export function StatCard({ label, value, sub, icon: Icon, tint = "teal", alert = false, className }) {
  return (
    <Card className={cx("group relative overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cx("text-[12px] font-bold", FAINT)}>{label}</p>
          <p className={cx("mt-1.5 text-[26px] font-extrabold leading-none tracking-tight tabular-nums", alert ? "text-amber-600 dark:text-amber-300" : INK)}>{value}</p>
          {sub && <p className={cx("mt-2 truncate text-[12px]", MUTED)}>{sub}</p>}
        </div>
        {Icon && (
          <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", tintChip(tint))}>
            <Icon size={19} strokeWidth={2} />
          </span>
        )}
      </div>
    </Card>
  );
}

/* ---------- Boutons ---------- */

export function Button({ variant = "primary", size = "md", loading = false, className, children, disabled, ...props }) {
  const v = {
    primary: "bg-gradient-to-br from-[#6BE7E0] to-[#16B8B1] text-[#05303A] shadow-[0_10px_22px_-10px_rgba(22,184,177,.9),inset_0_1px_0_rgba(255,255,255,.55)] hover:brightness-105",
    dark: "bg-[#0B3445] text-white hover:bg-[#12485F] dark:bg-white/12 dark:hover:bg-white/20",
    ghost: "bg-white/70 text-[#0B3445] ring-1 ring-inset ring-[#0B3445]/12 hover:bg-white dark:bg-white/[0.06] dark:text-slate-100 dark:ring-white/12 dark:hover:bg-white/10",
    danger: "bg-rose-600 text-white shadow-[0_10px_22px_-12px_rgba(225,29,72,.9)] hover:bg-rose-500",
    dangerSoft: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25 dark:hover:bg-rose-500/20",
    soft: "bg-[#16B8B1]/12 text-[#0B7F7A] hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  }[variant] || "";
  const s = { xs: "px-2.5 py-1 text-[11px]", sm: "px-3.5 py-1.5 text-[12px]", md: "px-5 py-2.5 text-[13px]" }[size] || "px-5 py-2.5 text-[13px]";
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50", v, s, className)}
    >
      {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/* ---------- Champs ---------- */

export const inputCls =
  "w-full rounded-2xl border border-[#0B3445]/12 bg-white/85 px-3.5 py-2.5 text-[13px] text-[#0B3445] outline-none transition placeholder:text-[#7B93A1] focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/20 disabled:opacity-60 dark:border-white/12 dark:bg-white/[0.07] dark:text-white dark:placeholder:text-[#7F8CAD] dark:focus:bg-white/10";

export const inputErrCls = "!border-rose-400 focus:!border-rose-400 focus:!ring-rose-400/20";

export function Field({ label, hint, error, required, children, className }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 flex items-center gap-1 text-[12px] font-bold text-[#27495C] dark:text-slate-300">
        {label}
        {required && (
          <>
            <span className="text-rose-500" aria-hidden="true">*</span>
            <span className="sr-only">(obligatoire)</span>
          </>
        )}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-300">
          <AlertTriangle size={12} aria-hidden="true" />
          {error}
        </span>
      ) : (
        hint && <span className={cx("mt-1.5 block text-[11.5px]", FAINT)}>{hint}</span>
      )}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder = "Rechercher…", className }) {
  return (
    <div className={cx("relative min-w-[220px] flex-1", className)}>
      <Search size={15} className={cx("pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2", FAINT)} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cx(inputCls, "pl-10", value && "pr-9")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Effacer la recherche"
          className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#7B93A1] transition hover:bg-[#0B3445]/10 hover:text-[#0B3445] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

export function Select({ value, onChange, options, className, ariaLabel }) {
  return (
    <div className={cx("relative", className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel || options.find(([v]) => v === "")?.[1] || "Filtrer"}
        className={cx(inputCls, "min-w-[150px] cursor-pointer appearance-none pr-9")}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <ChevronDown size={15} className={cx("pointer-events-none absolute right-3 top-1/2 -translate-y-1/2", FAINT)} aria-hidden="true" />
    </div>
  );
}

/** Interrupteur (remplace les cases « Corbeille »). */
export function Toggle({ checked, onChange, label }) {
  return (
    <label className={cx("flex cursor-pointer select-none items-center gap-2.5 rounded-full px-2 py-1 text-[12.5px] font-semibold", MUTED)}>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-5 w-9 rounded-full bg-[#0B3445]/15 transition peer-checked:bg-[#16B8B1] peer-focus-visible:ring-4 peer-focus-visible:ring-[#16B8B1]/25 dark:bg-white/15 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4"
      />
      {label}
    </label>
  );
}

/** Barre d'outils des listes (recherche + filtres + actions). */
export function Toolbar({ children, className }) {
  return <Card className={cx("flex flex-wrap items-center gap-2.5 p-2.5", className)}>{children}</Card>;
}

export function ResetFilters({ show, onClick }) {
  if (!show) return null;
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <RotateCcw size={13} aria-hidden="true" />
      Réinitialiser
    </Button>
  );
}

/* ---------- Onglets / segments ---------- */

/** tabs : [id, label, count?, Icon?] */
export function Tabs({ tabs, value, onChange, size = "md", className }) {
  const pad = size === "sm" ? "px-3 py-1.5 text-[12px]" : "px-4 py-2 text-[13px]";
  return (
    <div role="tablist" className={cx("inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-[#0B3445]/[0.06] p-1 dark:bg-white/[0.06]", className)}>
      {tabs.map(([id, label, count, Icon]) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={cx(
              "flex items-center gap-2 rounded-xl font-bold transition duration-200",
              pad,
              active
                ? "bg-white text-[#0B3445] shadow-[0_6px_16px_-8px_rgba(11,52,69,.45)] dark:bg-[#16B8B1] dark:text-[#06303A]"
                : "text-[#4F6B7A] hover:bg-white/50 hover:text-[#0B3445] dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
            )}
          >
            {Icon && <Icon size={size === "sm" ? 13 : 15} strokeWidth={2} aria-hidden="true" />}
            {label}
            {count !== undefined && count !== null && (
              <span className={cx("rounded-full px-1.5 py-0.5 text-[10px] font-extrabold", active ? "bg-[#16B8B1]/15 text-[#0F9691] dark:bg-[#06303A]/15 dark:text-[#06303A]" : "bg-[#0B3445]/10 text-[#4F6B7A] dark:bg-white/10 dark:text-slate-300")}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const Segmented = (props) => <Tabs size="sm" {...props} />;

/* ---------- États vides / chargement ---------- */

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-[#DDF8F7] to-[#EAF4FF] text-[#0F9691] ring-1 ring-white dark:from-[#16B8B1]/20 dark:to-white/5 dark:text-[#5EE0DA] dark:ring-white/10">
        <Icon size={28} strokeWidth={1.7} />
      </span>
      <p className={cx("text-[14px] font-extrabold", INK)}>{title}</p>
      {text && <p className={cx("mt-1 max-w-sm text-[12.5px] leading-relaxed", MUTED)}>{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-2xl bg-[#0B3445]/[0.07] dark:bg-white/10", className)} />;
}

export function ProgressBar({ value = 0, tone = "teal", className }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const bar = { teal: "from-[#5EE0DA] to-[#16B8B1]", blue: "from-[#8DBCF7] to-[#4F9BF0]", amber: "from-amber-300 to-amber-500", rose: "from-rose-300 to-rose-500", green: "from-emerald-300 to-emerald-500", violet: "from-violet-300 to-violet-500" }[tone] || "from-[#5EE0DA] to-[#16B8B1]";
  return (
    <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full bg-gradient-to-r transition-all duration-500", bar)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------- Tableau ---------- */

/**
 * columns : [{ key, label, render?, className?, cellClassName? }]
 * - 1re colonne = identité de la ligne (titre de la carte en mobile)
 * - colonne sans label = actions
 * Sur mobile (< md), chaque ligne devient une carte.
 */
export function DataTable({ columns, rows, loading, empty = "Aucun résultat.", emptyText, emptyIcon, onRowClick, rowKey = (r) => r.id, activeKey }) {
  const main = columns[0];
  const rest = columns.slice(1);
  const dataCols = rest.filter((c) => c.label);
  const actionCols = rest.filter((c) => !c.label);
  const clickable = !!onRowClick;
  const onKey = (r) => (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick(r);
    }
  };

  return (
    <Card className="overflow-hidden">
      {/* Desktop / tablette */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-[#0B3445]/[0.04] text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#6C8696] dark:bg-white/[0.04] dark:text-[#8995B8]">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cx("whitespace-nowrap px-5 py-3.5", c.className)}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-4">
                      <Skeleton className="h-3 w-3/4 !rounded-full" />
                    </td>
                  ))}
                </tr>
              ))}

            {!loading &&
              rows.map((r) => {
                const key = rowKey(r);
                const active = activeKey !== undefined && activeKey === key;
                return (
                  <tr
                    key={key}
                    onClick={clickable ? () => onRowClick(r) : undefined}
                    onKeyDown={clickable ? onKey(r) : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    className={cx(
                      "group border-t border-[#0B3445]/[0.07] text-[#27495C] dark:border-white/[0.07] dark:text-slate-200",
                      clickable && "cursor-pointer transition-colors duration-150 hover:bg-[#16B8B1]/[0.07] focus-visible:bg-[#16B8B1]/[0.07] focus-visible:outline-none",
                      active && "bg-[#16B8B1]/[0.10]"
                    )}
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={cx("px-5 py-3.5", c.cellClassName)}>
                        {c.render ? c.render(r) : r[c.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Mobile : cartes */}
      <ul className="md:hidden">
        {loading &&
          Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="space-y-2.5 border-t border-[#0B3445]/[0.07] p-4 first:border-0 dark:border-white/[0.07]">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
            </li>
          ))}
        {!loading &&
          rows.map((r) => (
            <li
              key={rowKey(r)}
              onClick={clickable ? () => onRowClick(r) : undefined}
              onKeyDown={clickable ? onKey(r) : undefined}
              tabIndex={clickable ? 0 : undefined}
              className={cx(
                "space-y-3 border-t border-[#0B3445]/[0.07] p-4 first:border-0 dark:border-white/[0.07]",
                clickable && "cursor-pointer active:bg-[#16B8B1]/[0.08]"
              )}
            >
              <div className="min-w-0">{main.render ? main.render(r) : r[main.key] ?? "—"}</div>
              {dataCols.length > 0 && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {dataCols.map((c) => (
                    <div key={c.key} className="min-w-0">
                      <dt className={cx("text-[10px] font-extrabold uppercase tracking-[0.1em]", FAINT)}>{c.label}</dt>
                      <dd className="mt-0.5 text-[12.5px] font-semibold">{c.render ? c.render(r) : r[c.key] ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {actionCols.length > 0 && (
                <div className="flex items-center justify-end gap-2">{actionCols.map((c) => <span key={c.key}>{c.render ? c.render(r) : null}</span>)}</div>
              )}
            </li>
          ))}
      </ul>

      {!loading && rows.length === 0 && (
        <EmptyState icon={emptyIcon} title={empty} text={emptyText} />
      )}
    </Card>
  );
}

/* ---------- Pagination (format paginate() Laravel) ---------- */

function pageWindow(current, last) {
  const set = new Set([1, last, current - 1, current, current + 1]);
  const pages = [...set].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export function Pagination({ meta, onPage }) {
  if (!meta) return null;
  if (meta.last_page <= 1) {
    return <p className={cx("px-2 text-[12px] font-semibold", FAINT)}>{fmtNumber(meta.total)} résultat(s)</p>;
  }
  return (
    <nav aria-label="Pagination" className={cx("flex flex-wrap items-center justify-between gap-3 px-2 text-[12px] font-semibold", MUTED)}>
      <span>{fmtNumber(meta.total)} résultat(s) · page {meta.current_page}/{meta.last_page}</span>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)} aria-label="Page précédente">
          <ChevronLeft size={15} />
        </Button>
        {pageWindow(meta.current_page, meta.last_page).map((p, i) =>
          p === "…" ? (
            <span key={`gap${i}`} className="px-1.5">…</span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPage(p)}
              aria-current={p === meta.current_page ? "page" : undefined}
              className={cx(
                "h-8 min-w-[2rem] rounded-full px-2 text-[12px] font-bold transition",
                p === meta.current_page
                  ? "bg-gradient-to-br from-[#6BE7E0] to-[#16B8B1] text-[#05303A] shadow-[0_8px_16px_-8px_rgba(22,184,177,.9)]"
                  : "text-[#4F6B7A] hover:bg-white/80 dark:text-slate-300 dark:hover:bg-white/10"
              )}
            >
              {p}
            </button>
          )
        )}
        <Button variant="ghost" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)} aria-label="Page suivante">
          <ChevronRight size={15} />
        </Button>
      </div>
    </nav>
  );
}

/* ============================================================
   Overlays : pile, Échap sur le plus haut seulement, scroll bloqué,
   piège à focus, retour du focus à l'élément déclencheur.
============================================================ */

const overlayStack = [];
let scrollLocks = 0;
let savedOverflow = "";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function useOverlay({ open, onClose, busy, containerRef }) {
  const idRef = useRef({});
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    if (!open) return undefined;
    const id = idRef.current;
    const previous = document.activeElement;

    overlayStack.push(id);
    if (scrollLocks++ === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const focusTimer = setTimeout(() => {
      const root = containerRef.current;
      if (!root || root.contains(document.activeElement)) return;
      const target = root.querySelector("[data-autofocus]") || root.querySelector(FOCUSABLE) || root;
      target.focus?.({ preventScroll: true });
    }, 30);

    const onKey = (e) => {
      if (overlayStack[overlayStack.length - 1] !== id) return;
      if (e.key === "Escape") {
        if (!busyRef.current) {
          e.stopPropagation();
          closeRef.current?.();
        }
        return;
      }
      if (e.key !== "Tab") return;
      const root = containerRef.current;
      if (!root) return;
      const nodes = [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
      if (nodes.length === 0) {
        e.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      const idx = overlayStack.indexOf(id);
      if (idx >= 0) overlayStack.splice(idx, 1);
      if (--scrollLocks === 0) document.body.style.overflow = savedOverflow;
      if (previous && previous.isConnected && typeof previous.focus === "function") previous.focus({ preventScroll: true });
    };
  }, [open, containerRef]);
}

const MODAL_SIZES = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  full: "max-w-none sm:h-[calc(100vh-2rem)]",
};
const LAYERS = { base: "z-[10030]", top: "z-[10040]" };

const HEAD_TONE = {
  teal: "bg-[#16B8B1]/14 text-[#0F9691] dark:text-[#5EE0DA]",
  rose: "bg-rose-400/15 text-rose-600 dark:text-rose-300",
  amber: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  blue: "bg-[#4F9BF0]/14 text-[#1F5FB0] dark:text-[#8DBCF7]",
  green: "bg-emerald-400/15 text-emerald-600 dark:text-emerald-300",
};

const SURFACE =
  "bg-white/[0.96] ring-1 ring-white/80 shadow-[0_40px_90px_-30px_rgba(11,52,69,.55)] backdrop-blur-2xl dark:bg-[#0F2338]/[0.97] dark:ring-white/10";

const closeBtn =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B3445]/[0.06] text-[#4F6B7A] transition hover:bg-[#0B3445]/10 hover:text-[#0B3445] disabled:opacity-40 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white";

/**
 * Modale premium. size : sm (confirmation) · md · lg · xl · full. `width` (classe max-w-*) reste accepté.
 * busy : empêche la fermeture pendant une opération. bare : sans en-tête ni pied (le contenu gère tout).
 */
export function Modal({ open, onClose, title, subtitle, icon: Icon, children, footer, size = "md", width, busy = false, role = "dialog", bare = false, layer = "base", tone = "teal" }) {
  const ref = useRef(null);
  const titleId = useId();
  useOverlay({ open, onClose, busy, containerRef: ref });

  if (!open) return null;

  return createPortal(
    <div className={cx("fixed inset-0 flex items-end justify-center sm:items-center sm:p-4", LAYERS[layer], FONT)}>
      <div aria-hidden="true" className="animate-modalOverlay absolute inset-0 bg-[#0B3445]/35 backdrop-blur-[6px]" onMouseDown={() => !busy && onClose()} />
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={bare ? undefined : titleId}
        aria-label={bare ? title : undefined}
        tabIndex={-1}
        className={cx("animate-modalContent relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] outline-none sm:rounded-[28px]", SURFACE, width || MODAL_SIZES[size] || MODAL_SIZES.md)}
      >
        {bare ? (
          children
        ) : (
          <>
            <div className="flex shrink-0 items-start gap-3.5 border-b border-[#0B3445]/[0.08] px-6 py-4 dark:border-white/10">
              {Icon && (
                <span className={cx("mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", HEAD_TONE[tone] || HEAD_TONE.teal)}>
                  <Icon size={19} strokeWidth={2} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h3 id={titleId} className={cx("truncate text-[16px] font-extrabold tracking-tight", INK)}>{title}</h3>
                {subtitle && <p className={cx("mt-0.5 text-[12.5px] leading-snug", MUTED)}>{subtitle}</p>}
              </div>
              <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className={closeBtn}>
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#0B3445]/[0.08] bg-[#0B3445]/[0.025] px-6 py-4 dark:border-white/10 dark:bg-white/[0.03]">
                {footer}
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

const DRAWER_SIZES = { md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-3xl" };

/** Panneau latéral flottant (fiches détaillées). */
export function Drawer({ open, onClose, title, subtitle, icon: Icon, children, footer, size = "md", width, busy = false }) {
  const ref = useRef(null);
  const titleId = useId();
  useOverlay({ open, onClose, busy, containerRef: ref });

  if (!open) return null;

  return createPortal(
    <div className={cx("fixed inset-0 z-[10020]", FONT)}>
      <div aria-hidden="true" className="animate-modalOverlay absolute inset-0 bg-[#0B3445]/30 backdrop-blur-[5px]" onMouseDown={() => !busy && onClose()} />
      <aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          "absolute inset-y-0 right-0 flex w-full animate-[slideIn_.28s_cubic-bezier(.16,1,.3,1)] flex-col overflow-hidden outline-none sm:inset-y-3 sm:right-3 sm:rounded-[28px]",
          SURFACE,
          width || DRAWER_SIZES[size] || DRAWER_SIZES.md
        )}
      >
        <div className="flex shrink-0 items-center gap-3.5 border-b border-[#0B3445]/[0.08] px-6 py-4 dark:border-white/10">
          {Icon && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#16B8B1]/14 text-[#0F9691] dark:text-[#5EE0DA]">
              <Icon size={19} strokeWidth={2} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="ts-eyebrow truncate">{subtitle}</p>
            <h3 id={titleId} className={cx("truncate text-[16px] font-extrabold tracking-tight", INK)}>{title}</h3>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className={closeBtn}>
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#0B3445]/[0.08] bg-[#0B3445]/[0.025] px-6 py-4 dark:border-white/10 dark:bg-white/[0.03]">{footer}</div>}
      </aside>
    </div>,
    document.body
  );
}

/* ---------- Briques de fiches (tiroirs) ---------- */

/** Bandeau d'identité en tête de fiche. */
export function DrawerHero({ avatar, title, subtitle, badges, children }) {
  return (
    <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#DDF8F7] via-[#EAF4FF] to-white p-4 ring-1 ring-[#16B8B1]/15 dark:from-[#16B8B1]/15 dark:via-white/5 dark:to-transparent dark:ring-white/10">
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#16B8B1]/20 blur-3xl" />
      <div className="relative flex items-start gap-3.5">
        {avatar}
        <div className="min-w-0 flex-1">
          <h4 className={cx("truncate text-[17px] font-extrabold tracking-tight", INK)}>{title}</h4>
          {subtitle && <p className={cx("mt-0.5 truncate text-[12.5px]", MUTED)}>{subtitle}</p>}
          {badges && <div className="mt-2.5 flex flex-wrap gap-1.5">{badges}</div>}
        </div>
      </div>
      {children && <div className="relative mt-3.5">{children}</div>}
    </div>
  );
}

/** Section titrée d'une fiche. */
export function Section({ title, hint, action, children, className }) {
  return (
    <section className={className}>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className={cx("text-[11px] font-extrabold uppercase tracking-[0.14em]", FAINT)}>{title}</h4>
          {hint && <p className={cx("mt-0.5 text-[12px]", MUTED)}>{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function StatTile({ label, value, tone }) {
  return (
    <div className={cx("rounded-2xl px-2 py-3 text-center", SOFT)}>
      <p className={cx("text-[19px] font-extrabold leading-none tabular-nums", tone === "alert" ? "text-amber-600 dark:text-amber-300" : INK)}>{value}</p>
      <p className={cx("mt-1.5 text-[10.5px] font-bold", FAINT)}>{label}</p>
    </div>
  );
}

const DOT_BORDER = {
  teal: "border-[#16B8B1]", rose: "border-rose-400", green: "border-emerald-400", amber: "border-amber-400", slate: "border-slate-300", blue: "border-[#4F9BF0]",
};

/** Chronologie verticale. items : [{ id, title, text?, meta?, tone? }] */
export function Timeline({ items }) {
  return (
    <ol className="relative space-y-4 before:absolute before:bottom-1 before:left-[5px] before:top-1 before:w-px before:bg-[#0B3445]/12 dark:before:bg-white/10">
      {items.map((it) => (
        <li key={it.id} className="relative pl-6">
          <span className={cx("absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 bg-white dark:bg-[#0F2338]", DOT_BORDER[it.tone || "teal"])} />
          <div className="flex items-start justify-between gap-3">
            <p className={cx("text-[13px] font-bold leading-snug", INK)}>{it.title}</p>
            {it.meta && <span className={cx("shrink-0 text-[11.5px]", FAINT)}>{it.meta}</span>}
          </div>
          {it.text && <p className={cx("mt-0.5 text-[12.5px] leading-relaxed", MUTED)}>{it.text}</p>}
        </li>
      ))}
    </ol>
  );
}

/* ---------- Mini composants ---------- */

/** Construit l'URL publique d'un fichier du storage Laravel (même logique que AppShell). */
export function fileUrl(path) {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const base = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  return `${base}/storage/${String(path).replace(/^\/+/, "")}`;
}

/** Photo si disponible (avatar / logo), sinon initiales. `src` = chemin ou URL. */
export function Avatar({ name, src, size = 34, square = true }) {
  const [failed, setFailed] = useState(false);
  const url = fileUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const initials = (name || "?").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const radius = square ? (size >= 48 ? "rounded-[18px]" : "rounded-[14px]") : "rounded-full";

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name || ""}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className={cx("shrink-0 object-cover ring-1 ring-white/80 dark:ring-white/10", radius)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.32)) }}
      className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] font-extrabold text-[#06303A]", radius)}
    >
      {initials}
    </span>
  );
}

export function KeyValue({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#0B3445]/[0.07] py-2.5 text-[13px] last:border-0 dark:border-white/[0.07]">
      <span className={cx("shrink-0 font-semibold", FAINT)}>{label}</span>
      <span className={cx("min-w-0 break-words text-right font-bold", INK)}>{children || children === 0 ? children : "—"}</span>
    </div>
  );
}

/* ============================================================
   Hook : liste paginée avec filtres + recherche « debounced »
   seed : valeurs initiales issues de l'URL (le « reset » revient à `initial`)
============================================================ */

export function useAdminList(path, initial = {}, seed = {}) {
  const [params, setParams] = useState({ page: 1, ...initial, ...seed });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const [extra, setExtra] = useState(null);
  const firstRun = useRef(true);
  const initialRef = useRef(initial);

  const setFilter = useCallback((key, value) => {
    setParams((p) => ({ ...p, [key]: value, page: 1 }));
  }, []);

  const setPage = useCallback((page) => setParams((p) => ({ ...p, page })), []);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const reset = useCallback(() => setParams({ page: 1, ...initialRef.current }), []);

  const isFiltered = Object.keys(initialRef.current).some((k) => (params[k] ?? "") !== (initialRef.current[k] ?? ""));

  useEffect(() => {
    let cancelled = false;
    // petite attente uniquement quand la recherche change (pas au 1er chargement)
    const delay = firstRun.current ? 0 : 250;
    firstRun.current = false;

    const t = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false));
        const res = await api.get(path, { params: clean });
        if (cancelled) return;
        const body = res.data;
        // paginate() Laravel => { data, current_page, last_page, total } ; format maison => { data, meta }
        const list = Array.isArray(body) ? body : body.data || [];
        setRows(list);
        setMeta(body.meta || (body.last_page ? { current_page: body.current_page, last_page: body.last_page, total: body.total } : null));
        setExtra(body); // corps complet (ex. body.counts pour les vérifications)
      } catch (e) {
        if (!cancelled) setError(apiError(e, "Impossible de charger les données."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, JSON.stringify(params), tick]);

  return { rows, meta, loading, error, params, setFilter, setPage, reload, reset, isFiltered, extra };
}

/* ============================================================
   Hook : feedback — confirmation & motif en modales, succès/erreur en TOASTS globaux
   Usage inchangé :
     const fb = useAdminFeedback();
     if (await fb.confirm({ title, description, variant: "danger" })) { … fb.done("Titre", "texte"); }
     const reason = await fb.askReason({ … });   // texte, ou null si annulé
     fb.fail(err);
     return (<> … {fb.ui} </>);
============================================================ */

const DIALOG_ICON = { primary: AlertCircle, danger: AlertTriangle, success: CheckCircle2 };

function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmText = "Confirmer", cancelText = "Annuler", variant = "primary" }) {
  const Icon = DIALOG_ICON[variant] || AlertCircle;
  const tone = variant === "danger" ? "rose" : variant === "success" ? "green" : "teal";
  const btn = variant === "danger" ? "danger" : "primary";
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" role="alertdialog" bare layer="top">
      <div className="px-6 pb-2 pt-6">
        <span className={cx("mb-4 flex h-12 w-12 items-center justify-center rounded-2xl", HEAD_TONE[tone])}>
          <Icon size={22} strokeWidth={2} />
        </span>
        <h3 className={cx("text-[17px] font-extrabold leading-snug tracking-tight", INK)}>{title}</h3>
        {description && <p className={cx("mt-2 text-[13.5px] leading-relaxed", MUTED)}>{description}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 px-6 pb-6 pt-5">
        <Button variant="ghost" onClick={onClose}>{cancelText}</Button>
        <Button variant={btn} onClick={onConfirm} data-autofocus>{confirmText}</Button>
      </div>
    </Modal>
  );
}

function ReasonDialog({ state, onChange, onClose, onSubmit }) {
  const open = !!state;
  const required = !!state?.required;
  const value = state?.value || "";
  const danger = state?.variant === "danger";
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={state?.title}
      subtitle={state?.description}
      icon={danger ? AlertTriangle : AlertCircle}
      tone={danger ? "rose" : "teal"}
      size="md"
      layer="top"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant={danger ? "danger" : "primary"} disabled={required && !value.trim()} onClick={onSubmit}>
            {state?.confirmText || "Valider"}
          </Button>
        </>
      }
    >
      <Field
        label={state?.label || "Motif"}
        required={required}
        hint={required ? "Obligatoire — visible par l'utilisateur concerné. Ctrl + Entrée pour valider." : "Optionnel"}
      >
        <textarea
          data-autofocus
          rows={4}
          maxLength={500}
          value={value}
          placeholder="Expliquez brièvement votre décision…"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && (!required || value.trim())) onSubmit();
          }}
          className={cx(inputCls, "resize-none")}
        />
      </Field>
      <p className={cx("mt-1.5 text-right text-[11px] tabular-nums", FAINT)}>{value.length}/500</p>
    </Modal>
  );
}

export function useAdminFeedback() {
  const { showToast } = useToast();
  const [confirmState, setConfirmState] = useState(null);
  const [reasonState, setReasonState] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setConfirmState({ ...opts, resolve });
      }),
    []
  );

  /** Demande un motif (texte) dans une modale. Résout avec le texte, ou null si annulé. */
  const askReason = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setReasonState({ ...opts, value: "", resolve });
      }),
    []
  );

  const fail = useCallback(
    (errOrText, title = "Action impossible") => {
      const text = typeof errOrText === "string" ? errOrText : apiError(errOrText);
      showToast(title && title !== text ? `${title} — ${text}` : text, "error");
    },
    [showToast]
  );

  const done = useCallback((title, text) => showToast(text ? `${title} — ${text}` : title, "success"), [showToast]);

  const closeConfirm = (value) => {
    confirmState?.resolve(value);
    setConfirmState(null);
  };

  const closeReason = (value) => {
    reasonState?.resolve(value);
    setReasonState(null);
  };

  const ui = (
    <>
      <ConfirmDialog
        open={!!confirmState}
        onClose={() => closeConfirm(false)}
        onConfirm={() => closeConfirm(true)}
        title={confirmState?.title}
        description={confirmState?.description}
        confirmText={confirmState?.confirmText || "Confirmer"}
        cancelText={confirmState?.cancelText || "Annuler"}
        variant={confirmState?.variant || "primary"}
      />
      <ReasonDialog
        state={reasonState}
        onChange={(v) => setReasonState((s) => (s ? { ...s, value: v } : s))}
        onClose={() => closeReason(null)}
        onSubmit={() => reasonState && closeReason((reasonState.value || "").trim())}
      />
    </>
  );

  return { confirm, askReason, fail, done, ui, busy, setBusy };
}

/* ---------- Enveloppe de page ---------- */

const PAGE_SUBTITLES = {
  "/dashboard": "L'activité de la plateforme en un coup d'œil.",
  "/admin/users": "Gérez les comptes, les rôles et les accès.",
  "/admin/organizations": "Entreprises et universités inscrites sur TalentShare.",
  "/admin/verifications": "Examinez et validez les demandes de confiance.",
  "/admin/moderation": "Contrôlez les contenus publiés et suivez l'activité.",
  "/admin/skills": "Catalogue des compétences et catégories.",
  "/admin/audit": "Historique de toutes les actions administrateur.",
};

/**
 * Enveloppe de chaque page admin. Le titre de page est déjà affiché par le header du shell :
 * on ajoute seulement une ligne de contexte légère (description + actions), jamais un bandeau géant.
 * `subtitle` personnalise la description, `actions` ajoute des boutons à droite, `hero={false}` masque la ligne.
 */
export function AdminPage({ children, subtitle, actions, hero = true }) {
  const { pathname } = useLocation();
  const key = PAGE_SUBTITLES[pathname] ? pathname : Object.keys(PAGE_SUBTITLES).find((p) => p !== "/dashboard" && pathname.startsWith(p));
  const text = subtitle ?? PAGE_SUBTITLES[key];

  return (
    <div className={cx("w-full space-y-4 pb-8", FONT)}>
      {hero && (text || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          {text ? <p className={cx("min-w-0 text-[13.5px] font-medium", MUTED)}>{text}</p> : <span />}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-[#FFEAEF]/90 px-5 py-3.5 text-[13px] font-semibold text-[#A32142] ring-1 ring-[#F9C6D2] dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
      <span className="flex items-center gap-2.5">
        <AlertCircle size={17} aria-hidden="true" />
        {message}
      </span>
      {onRetry && <Button variant="ghost" size="sm" onClick={onRetry}>Réessayer</Button>}
    </div>
  );
}