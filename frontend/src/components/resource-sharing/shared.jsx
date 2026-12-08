import React from "react";
import { Loader2 } from "lucide-react";
import AppShell from "../layout/AppShell";
import PublicNavbar from "../layout/PublicNavbar";
import { useAuth } from "../../context/AuthContext";
import { BACKDROP, CloseButton, PANEL, useDialog } from "../requests/RequestKit";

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
  draft:           { label: "Brouillon",          cls: "bg-white/75 text-[#0B3445]/70 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300", bar: "bg-slate-300" },
  published:       { label: "Publiée",            cls: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]", bar: "bg-[#16B8B1]" },
  closed:          { label: "Clôturée",           cls: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300", bar: "bg-rose-400" },
  expired:         { label: "Expirée",            cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", bar: "bg-amber-400" },
  mission_pending: { label: "Mission en attente", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", bar: "bg-amber-400" },
  mission_planned: { label: "Mission planifiée",  cls: "bg-[#BBDFFF]/45 text-[#2457B5] dark:bg-[#4678D2]/20 dark:text-[#9CC0FF]", bar: "bg-sky-500" },
  mission_active:  { label: "Mission en cours",   cls: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]", bar: "bg-[#0F9691]" },
};

export const PROPOSAL_STATUS = {
  draft:     { label: "Brouillon", cls: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", dot: "bg-slate-400" },
  sent:      { label: "Envoyée",   cls: "bg-[#BBDFFF]/45 text-[#2457B5] dark:bg-[#4678D2]/20 dark:text-[#9CC0FF]", dot: "bg-sky-500" },
  viewed:    { label: "Consultée", cls: "bg-[#E4DCFF]/70 text-[#5B43C4] dark:bg-[#7860D2]/20 dark:text-[#C9BBFF]", dot: "bg-violet-500" },
  accepted:  { label: "Acceptée",  cls: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]", dot: "bg-[#16B8B1]" },
  declined:  { label: "Refusée",   cls: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300", dot: "bg-rose-500" },
  expired:   { label: "Expirée",   cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", dot: "bg-amber-500" },
  cancelled: { label: "Annulée",   cls: "bg-white/75 text-[#0B3445]/55 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-400", dot: "bg-slate-400" },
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
  "w-full rounded-2xl border-0 bg-white/80 px-4 py-2.5 text-sm font-medium text-[#0B3445] ring-1 ring-[#0B3445]/10 outline-none transition " +
  "placeholder:font-normal placeholder:text-slate-400 hover:ring-[#0B3445]/20 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] " +
  "dark:bg-white/5 dark:text-white dark:ring-white/10 dark:placeholder:text-slate-500 dark:focus:bg-white/10";

export const cardCls =
  "rounded-[24px] bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_18px_40px_-28px_rgba(11,52,69,0.3)] backdrop-blur-xl dark:bg-white/[0.05] dark:ring-white/10";

const btnBase = "inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[.98] ";
export const btnPrimary = btnBase + "bg-[#0B3445] text-white hover:bg-[#0B1F33] dark:bg-[#16B8B1] dark:text-[#0B1F33]";
export const btnAccent = btnBase + "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] hover:-translate-y-0.5 hover:brightness-95";
export const btnGhost = btnBase + "bg-white/80 text-[#0B3445] ring-1 ring-white/90 shadow-sm hover:bg-white hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-white/20";
export const btnDanger = btnBase + "bg-rose-50 text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20";

/* ───────────── Composants ───────────── */
export function PageLayout({ children }) {
  const { user } = useAuth();
  if (user) return <AppShell>{children}</AppShell>;
  return (
    <div className={`${fontCls} min-h-screen bg-gradient-to-br from-[#EAF8FF] via-[#D7F2F7] to-[#D3E6FF] text-[#0B3445]`}>
      <div className="mx-auto max-w-5xl px-6 pt-6"><PublicNavbar variant="light" /></div>
      {children}
    </div>
  );
}

export function Spinner({ label = "Chargement..." }) {
  return (
    <div className={`${fontCls} flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm font-bold text-[#0B3445]/60 dark:text-slate-400`} role="status">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] ring-1 ring-white/90">
        <Loader2 className="animate-spin text-[#0F9691]" size={22} />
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
  const cfg = map[status] || { label: status, cls: "bg-white/75 text-[#0B3445]/70 ring-1 ring-white/90", dot: "bg-slate-400" };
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
      className="shrink-0 rounded-2xl bg-white object-cover ring-2 ring-white dark:ring-white/10"
    />
  ) : (
    <div
      style={{ ...style, fontSize: Math.max(11, size * 0.34) }}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] font-extrabold text-[#0B1F33] ring-2 ring-white dark:ring-white/10"
    >
      {initials(name)}
    </div>
  );
}

export function MetaChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3445]/60 dark:text-slate-400">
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
          className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]"
        >
          {s.name}
        </span>
      ))}
      {skills.length > max && (
        <span className="px-1 py-1 text-[11px] font-bold text-[#0B3445]/45">+{skills.length - max}</span>
      )}
    </div>
  );
}

export function Field({ label, hint, required, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold text-[#0B3445]/80 dark:text-slate-200">
        {label} {required && <span className="text-[#16B8B1]">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[11px] font-medium text-[#0B3445]/45 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-[26px] border border-dashed border-[#16B8B1]/35 bg-white/50 px-6 py-12 text-center dark:bg-white/[0.03]">
      <p className="text-sm font-extrabold text-[#0B3445] dark:text-white">{title}</p>
      {text && <p className="mx-auto mt-1.5 max-w-md text-xs font-medium leading-5 text-[#0B3445]/60 dark:text-slate-400">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Modale Aqua : verre flottant, en-tête avec halo, pied fixe.
 *  Focus clavier, Échap et blocage du scroll gérés (useDialog). Taille : normale (max-w-lg) ou large (max-w-3xl). */
export function Modal({ title, subtitle, icon: Icon, onClose, children, footer, wide = false }) {
  const ref = useDialog({ onClose });
  return (
    <div className={`${fontCls} fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5`}>
      <button type="button" aria-label="Fermer" onClick={onClose} className={`absolute inset-0 h-full w-full cursor-default ${BACKDROP}`} />
      <div
        ref={ref}
        tabIndex={-1}
        className={`relative z-10 flex max-h-[94dvh] w-full ${wide ? "max-w-3xl" : "max-w-lg"} flex-col overflow-hidden rounded-t-[30px] outline-none sm:rounded-[30px] ${PANEL}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
      >
        <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-[#0B3445]/[0.07] px-5 py-4 dark:border-white/10 sm:px-6">
          <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-14 h-32 w-60 rounded-full bg-gradient-to-r from-[#A8EDE8]/70 to-[#BBDFFF]/50 blur-3xl dark:from-[#16B8B1]/20 dark:to-[#4678D2]/15" />
          <div className="relative flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
                <Icon size={18} />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">{title}</h3>
              {subtitle && <p className="truncate text-xs font-medium text-[#0B3445]/60 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <CloseButton onClick={onClose} className="relative" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#0B3445]/[0.07] bg-white/60 px-5 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
