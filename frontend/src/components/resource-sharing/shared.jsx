import React from "react";
import { Loader2, X } from "lucide-react";
import AppShell from "../layout/AppShell";
import PublicNavbar from "../layout/PublicNavbar";
import { useAuth } from "../../context/AuthContext";

/* ───────────── Police ───────────── */
export const FONT_FAMILY = "'Plus Jakarta Sans', sans-serif";
export const fontCls = "font-['Plus_Jakarta_Sans',sans-serif]";

/* ───────────── Libellés ───────────── */
export const MISSION_TYPES = {
  full_time: "Temps plein", part_time: "Temps partiel", freelance: "Freelance",
  mission: "Mission", loan: "Mise à disposition",
};
export const LOCATION_LABELS = { onsite: "Sur site", hybrid: "Hybride", remote: "Télétravail" };
export const UNIT_LABELS = { percentage: "%", hours_per_week: "h/sem", days_per_week: "j/sem" };
export const LEVEL_LABELS = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert" };
export const VISIBILITY = {
  public: { label: "Publique", hint: "Visible par tous, même sans compte." },
  companies: { label: "Entreprises", hint: "Visible uniquement par les entreprises inscrites." },
  private: { label: "Privée", hint: "Visible uniquement par votre entreprise." },
};

export const OFFER_STATUS = {
  draft:           { label: "Brouillon",          cls: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", bar: "bg-slate-300" },
  published:       { label: "Publiée",            cls: "bg-[#E8F8F7] text-[#0B6F6B] dark:bg-[#16B8B1]/15 dark:text-[#7CF0EA]", bar: "bg-[#16B8B1]" },
  closed:          { label: "Clôturée",           cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300", bar: "bg-rose-400" },
  expired:         { label: "Expirée",            cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", bar: "bg-amber-400" },
  mission_pending: { label: "Mission en attente", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", bar: "bg-amber-400" },
  mission_planned: { label: "Mission planifiée",  cls: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300", bar: "bg-sky-500" },
  mission_active:  { label: "Mission en cours",   cls: "bg-[#E8F8F7] text-[#0B6F6B] dark:bg-[#16B8B1]/15 dark:text-[#7CF0EA]", bar: "bg-[#0F9691]" },
};

export const PROPOSAL_STATUS = {
  draft:     { label: "Brouillon", cls: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", dot: "bg-slate-400" },
  sent:      { label: "Envoyée",   cls: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300", dot: "bg-sky-500" },
  viewed:    { label: "Consultée", cls: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300", dot: "bg-violet-500" },
  accepted:  { label: "Acceptée",  cls: "bg-[#E8F8F7] text-[#0B6F6B] dark:bg-[#16B8B1]/15 dark:text-[#7CF0EA]", dot: "bg-[#16B8B1]" },
  declined:  { label: "Refusée",   cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300", dot: "bg-rose-500" },
  expired:   { label: "Expirée",   cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", dot: "bg-amber-500" },
  cancelled: { label: "Annulée",   cls: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400", dot: "bg-slate-400" },
};

/* ───────────── Helpers ───────────── */
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");
export const toInputDate = (d) => (d ? String(d).slice(0, 10) : "");
export const storageUrl = (p) => (p ? `/storage/${p}` : null);
export const initials = (name) =>
  (name || "?").split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();

export function durationLabel(start, end) {
  if (!start || !end) return "";
  const days = Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
  if (!(days > 0)) return "";
  if (days < 14) return `${days} jour${days > 1 ? "s" : ""}`;
  if (days < 70) return `${Math.round(days / 7)} semaines`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `${months} mois`;
  const y = (months / 12).toFixed(1).replace(".0", "");
  return `${y} an${y === "1" ? "" : "s"}`;
}

export const workloadLabel = (v, u) => `${v ?? "—"} ${UNIT_LABELS[u] || "%"}`;

export const apiError = (err, fallback = "Une erreur est survenue") => {
  const d = err?.response?.data;
  if (d?.errors) {
    const first = Object.values(d.errors)[0];
    return Array.isArray(first) ? first[0] : String(first);
  }
  return d?.message || d?.error || fallback;
};

/* ───────────── Classes utilitaires ───────────── */
export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0B1F33] outline-none transition " +
  "placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 " +
  "dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#16B8B1] dark:focus:bg-white/[0.07]";

export const cardCls =
  "rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#0F2536]";

export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F33] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#123A50] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#36D0C8]";
export const btnAccent =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16B8B1] px-4 py-2.5 text-xs font-bold text-[#0B1F33] transition-colors hover:bg-[#0F9691] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] disabled:opacity-50 dark:border-white/10 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/5";
export const btnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10";

/* ───────────── Composants ───────────── */
export function PageLayout({ children }) {
  const { user } = useAuth();
  if (user) return <AppShell>{children}</AppShell>;
  return (
    <div className={`${fontCls} min-h-screen bg-slate-50 text-[#0B1F33]`}>
      <div className="mx-auto max-w-5xl px-6 pt-6"><PublicNavbar variant="light" /></div>
      {children}
    </div>
  );
}

export function Spinner({ label = "Chargement..." }) {
  return (
    <div className={`${fontCls} flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm font-semibold text-slate-500 dark:text-slate-400`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F8F7] dark:bg-[#16B8B1]/10">
        <Loader2 className="animate-spin text-[#16B8B1]" size={22} />
      </span>
      {label}
    </div>
  );
}

export function Badge({ cls = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ map, status }) {
  const cfg = map[status] || { label: status, cls: "bg-slate-100 text-slate-600", dot: "bg-slate-400" };
  return (
    <Badge cls={cfg.cls}>
      {cfg.dot && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />}
      {cfg.label}
    </Badge>
  );
}

export function Avatar({ name, path, size = 44 }) {
  const style = { width: size, height: size };
  return path ? (
    <img
      src={storageUrl(path)}
      alt={name}
      style={style}
      className="shrink-0 rounded-2xl border border-slate-100 object-cover dark:border-white/10"
    />
  ) : (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-[#E8F8F7] text-sm font-extrabold text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#7CF0EA]"
    >
      {initials(name)}
    </div>
  );
}

export function MetaChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
      {Icon && <Icon size={13} className="text-[#16B8B1]" />} {children}
    </span>
  );
}

export function SkillChips({ skills = [], max = 6 }) {
  if (!skills.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {skills.slice(0, max).map((s) => (
        <span
          key={s.id}
          className="rounded-full border border-[#16B8B1]/25 bg-[#E8F8F7] px-2.5 py-1 text-[11px] font-semibold text-[#0B6F6B] dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#7CF0EA]"
        >
          {s.name}
        </span>
      ))}
      {skills.length > max && (
        <span className="px-1 py-1 text-[11px] font-semibold text-slate-400">+{skills.length - max}</span>
      )}
    </div>
  );
}

export function Field({ label, hint, required, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold text-[#0B1F33] dark:text-slate-200">
        {label} {required && <span className="text-[#16B8B1]">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-white/10 dark:bg-white/[0.02]">
      <p className="text-sm font-extrabold text-[#0B1F33] dark:text-white">{title}</p>
      {text && <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Modale compacte : en-tête simple (pas de bandeau), séparateurs fins. */
export function Modal({ title, subtitle, icon: Icon, onClose, children, footer, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071522]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`${fontCls} flex max-h-[92vh] w-full ${wide ? "max-w-2xl" : "max-w-md"} flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-20px_rgba(7,21,34,0.5)] dark:border-white/10 dark:bg-[#0F2536]`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F8F7] text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
                <Icon size={17} />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{title}</h3>
              {subtitle && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}