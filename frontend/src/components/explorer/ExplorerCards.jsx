import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Clock3, ArrowRight, Trash2, GraduationCap, RotateCcw, CalendarDays,
  ShieldCheck, Building2, Zap, Laptop, CheckCircle2,
} from "lucide-react";
import {
  StatusPill, TypeBadge, Chip, Btn, TONES, TEAL, grad, useCountUp,
} from "../publications/PublicationsKit";

/* ============================================ */
/* Couleur et icône par type de contrat         */
/* ============================================ */
export const TYPE_STYLE = {
  internship: { icon: GraduationCap, from: "#2DD4CC", to: "#0FA9A3" },
  apprenticeship: { icon: RotateCcw, from: "#A78BFA", to: "#6D4AE6" },
  fixed_term: { icon: CalendarDays, from: "#FBBF24", to: "#F08A0C" },
  permanent: { icon: ShieldCheck, from: "#60A5FA", to: "#2563EB" },
  first_job: { icon: ShieldCheck, from: "#60A5FA", to: "#2563EB" },
  junior_mission: { icon: Zap, from: "#2DD4CC", to: "#0FA9A3" },
  freelance: { icon: Laptop, from: "#60A5FA", to: "#2563EB" },
  student_project: { icon: GraduationCap, from: "#A78BFA", to: "#6D4AE6" },
};
export const typeStyle = (t) => TYPE_STYLE[t] || { icon: Building2, ...TEAL };

const BADGE_TONE = { live: "teal", indigo: "violet", rose: "rose", amber: "amber" };

/* Surface verre partagée (Tailwind uniquement) */
const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

/* ============================================ */
/* Briques                                      */
/* ============================================ */
export function Logo({ url, name, accent = TEAL, round = false, size = 48 }) {
  const [err, setErr] = useState(false);
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  const radius = round ? "rounded-full" : "rounded-2xl";
  if (url && !err) {
    return (
      <img
        src={url}
        alt={name}
        onError={() => setErr(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 bg-white shadow-sm ring-1 ring-white/90 dark:ring-white/10 ${radius} ${round ? "object-cover" : "object-contain p-1.5"}`}
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size, background: grad(accent) }}
      className={`flex shrink-0 items-center justify-center text-base font-extrabold text-white shadow-sm ${radius}`}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}

export function Match({ score }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  const id = `m-${score}`;
  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center" title={`Compatibilité : ${score} %`}>
      <svg viewBox="0 0 40 40" className="h-11 w-11 -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#36CFC9" />
            <stop offset="100%" stopColor="#0F9691" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" stroke="currentColor" className="text-[#102D43]/10 dark:text-white/10" />
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" strokeLinecap="round" stroke={`url(#${id})`} strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} />
      </svg>
      <span className="absolute text-[10px] font-extrabold text-[#102D43] dark:text-white">{score}%</span>
    </span>
  );
}

export function IconAction({ icon: Icon, label, active, activeTone = "rose", danger, fill, onClick }) {
  const activeCls = activeTone === "teal"
    ? "border-[#16B8B1]/40 bg-[#16B8B1]/12 text-[#0F9691]"
    : "border-rose-200 bg-rose-50 text-rose-500";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 ${
        active
          ? activeCls
          : danger
          ? "border-white/90 bg-white/75 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500 dark:border-white/10 dark:bg-white/5"
          : "border-white/90 bg-white/75 text-slate-400 hover:border-[#16B8B1]/50 hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <Icon size={15} fill={active && fill ? "currentColor" : "none"} />
    </button>
  );
}

export function Progress({ label, hint, value, tone = "teal" }) {
  const t = TONES[tone] || TONES.teal;
  const w = Math.max(value > 0 ? 4 : 0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <span className="shrink-0 font-extrabold" style={{ color: t.to }}>{hint}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#102D43]/[.08] dark:bg-white/10">
        <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${w}%`, background: grad(t) }} />
      </div>
    </div>
  );
}

/* ============================================ */
/* Carte unique (offres et demandes)            */
/* ============================================ */
export function PostingCard({
  view = "grid", index = 0, accent = TEAL, icon: KindIcon, kind, badge, title,
  org, chips = [], skills = [], progress, progressEmpty, foot, cta, to, onOpen,
  action, match, flag,
}) {
  const navigate = useNavigate();
  const list = view === "list";
  const open = () => (to ? navigate(to) : onOpen?.());
  const onKey = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
  const stop = (e) => e.stopPropagation();

  const shown = skills.slice(0, list ? 6 : 4);
  const extra = skills.length - shown.length;

  /* ---- Auteur : logo + nom + date de publication ---- */
  const orgRow = (
    <div className="flex min-w-0 items-center gap-3">
      <Logo url={org.logo} name={org.name} accent={accent} round={org.round} />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-bold text-[#102D43] dark:text-white">{org.name}</p>
        {org.meta && (
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Clock3 size={10} />{org.meta}
          </p>
        )}
      </div>
    </div>
  );

  const flagCls = flag?.tone === "danger"
    ? "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20"
    : "bg-[#16B8B1]/12 text-[#0B7F7A] ring-[#16B8B1]/30 dark:text-[#5EE0DA] dark:ring-[#16B8B1]/30";

  /* ---- Nature + statut ---- */
  const badges = (
    <div className="flex flex-wrap items-center gap-2">
      <TypeBadge accent={accent} icon={KindIcon}>{kind}</TypeBadge>
      {badge && <StatusPill tone={BADGE_TONE[badge.tone] || "slate"} label={badge.label} live={badge.tone === "live"} />}
      {flag && (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${flagCls}`}>
          <CheckCircle2 size={11} /> {flag.label}
        </span>
      )}
    </div>
  );

  const titleEl = (
    <h3 title={title} className="line-clamp-2 text-[17px] font-extrabold leading-snug tracking-tight text-[#102D43] transition-colors group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#5EE0DA]">
      {title}
    </h3>
  );

  const chipsEl = chips.length > 0 && (
    <div className="flex flex-wrap gap-2">
      {chips.map((c, i) => <Chip key={i} icon={c.icon} tone={c.tone}>{c.label}</Chip>)}
    </div>
  );

  const skillsEl = shown.length > 0 && (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((s) => (
        <span key={s} className="rounded-lg bg-[#DDF8F7]/80 px-2 py-0.5 text-[11px] font-semibold text-[#0B7F7A] ring-1 ring-[#16B8B1]/15 dark:bg-white/5 dark:text-[#5EE0DA]">{s}</span>
      ))}
      {extra > 0 && <span className="text-[11px] font-bold text-slate-400">+{extra}</span>}
    </div>
  );

  const progressEl = progress
    ? <Progress {...progress} />
    : progressEmpty ? <p className="text-xs font-medium text-slate-400">{progressEmpty}</p> : null;

  /* ---- Rémunération / budget mis en avant ---- */
  const FootIcon = foot?.icon;
  const footValue = foot && (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{foot.label}</p>
      <p className={`mt-0.5 flex items-center gap-1.5 truncate text-[13px] ${foot.value ? "font-extrabold text-[#0B7F7A] dark:text-[#5EE0DA]" : "font-semibold text-slate-400"}`}>
        {FootIcon && foot.value && <FootIcon size={14} className="shrink-0" />}
        <span className="truncate">{foot.value || foot.empty}</span>
      </p>
    </div>
  );

  const ctaEl = (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2CC4BE] px-3.5 py-2 text-xs font-extrabold text-[#062B33] shadow-[0_10px_20px_-12px_rgba(22,184,177,.9)] transition-all duration-300 group-hover:bg-[#22B3AD]">
      {cta}
      <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
    </span>
  );

  const rootCls =
    `pub-rise group relative cursor-pointer overflow-hidden rounded-[26px] ${GLASS} transition-all duration-300 ` +
    "hover:-translate-y-1 hover:border-[#36CFC9]/60 hover:bg-white/90 hover:shadow-[0_26px_50px_-26px_var(--ac)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25";
  const rootStyle = { "--ac": accent.to, animationDelay: `${Math.min(index, 8) * 60}ms` };

  /* ------------------------------ LISTE ------------------------------ */
  if (list) {
    return (
      <article onClick={open} onKeyDown={onKey} role="button" tabIndex={0} className={rootCls} style={rootStyle}>
        <span className="absolute inset-y-4 left-0 w-1 rounded-r-full" style={{ background: grad(accent) }} />
        <div className="relative grid gap-5 p-5 pl-6 lg:grid-cols-[minmax(0,1fr)_240px_220px] lg:items-center lg:gap-6">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {orgRow}
              {badges}
            </div>
            {titleEl}
            {chipsEl}
            {skillsEl}
          </div>

          <div className="space-y-3 lg:border-l lg:border-[#102D43]/[.07] lg:pl-6">
            {match != null && (
              <div className="flex items-center gap-3 rounded-2xl bg-white/60 p-2.5 ring-1 ring-white/80 dark:bg-white/5">
                <Match score={match} />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Compatibilité avec votre profil</p>
              </div>
            )}
            {progressEl}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#102D43]/[.07] pt-4 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="min-w-0 lg:text-right">{footValue}</div>
            <div className="flex items-center gap-2" onClick={stop}>
              {action}
              <span onClick={open}>{ctaEl}</span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  /* ------------------------------ GRILLE ----------------------------- */
  return (
    <article onClick={open} onKeyDown={onKey} role="button" tabIndex={0} className={`${rootCls} flex h-full flex-col`} style={rootStyle}>
      <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full opacity-80" style={{ background: grad(accent) }} />

      <div className="relative flex flex-1 flex-col gap-4 p-5 pt-6">
        <div className="flex items-start justify-between gap-3">
          {orgRow}
          <div className="flex shrink-0 items-center gap-2" onClick={stop}>
            {match != null && <Match score={match} />}
            {action}
          </div>
        </div>

        <div className="space-y-3">
          {badges}
          {titleEl}
        </div>

        {chipsEl}
        {skillsEl}

        <div className="mt-auto pt-1">{progressEl}</div>
      </div>

      <div className="relative flex items-center justify-between gap-3 border-t border-[#102D43]/[.07] bg-white/50 px-5 py-3.5 dark:border-white/10 dark:bg-white/5">
        {footValue}
        {ctaEl}
      </div>
    </article>
  );
}

/* ============================================ */
/* Liste de résultats, en-tête, squelettes      */
/* ============================================ */
export function ResultsWrap({ view, children }) {
  return (
    <div className={view === "list" ? "space-y-3" : "grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"}>
      {children}
    </div>
  );
}

export function ResultsHeader({ loading, count, noun }) {
  const n = useCountUp(count);
  return (
    <p className={`mb-5 inline-flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 ${GLASS}`} aria-live="polite">
      {loading ? (
        <span className="pl-2.5 text-[13px] font-semibold text-slate-400">Chargement…</span>
      ) : (
        <>
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#2CC4BE] px-2.5 text-xs font-extrabold tabular-nums text-[#062B33]">{n}</span>
          <span className="text-[13px] font-bold text-slate-600 dark:text-slate-400">
            {noun}{count > 1 ? "s" : ""} trouvée{count > 1 ? "s" : ""}
          </span>
        </>
      )}
    </p>
  );
}

export function CardSkeleton({ view = "grid", count = 8 }) {
  const list = view === "list";
  return (
    <div className={list ? "space-y-3" : "grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"} role="status" aria-label="Chargement">
      {Array.from({ length: list ? Math.min(count, 4) : count }).map((_, i) => (
        <div key={i} className={`overflow-hidden rounded-[26px] ${GLASS}`}>
          <div className="space-y-4 p-5 pt-6">
            <div className="flex items-center gap-3">
              <div className="pub-skel h-12 w-12 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="pub-skel h-3.5 w-1/2 rounded-md" />
                <div className="pub-skel h-3 w-1/4 rounded-md" />
              </div>
            </div>
            <div className="pub-skel h-5 w-4/5 rounded-md" />
            <div className="flex gap-2">
              <div className="pub-skel h-6 w-24 rounded-lg" />
              <div className="pub-skel h-6 w-20 rounded-lg" />
            </div>
            <div className="pub-skel h-2 w-full rounded-full" />
          </div>
          <div className="pub-skel h-14 w-full" />
        </div>
      ))}
    </div>
  );
}

/* ============================================ */
/* Confirmation de suppression                  */
/* ============================================ */
export function ConfirmModal({ title, message, confirmLabel = "Supprimer", onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !busy) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, busy]);

  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#102D43]/30 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm"
      onClick={() => !busy && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="pub-modal w-full max-w-sm overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95"
      >
        <div className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <Trash2 size={19} />
          </span>
          <h2 className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">{title}</h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#102D43]/[.07] bg-[#F2F7FA]/70 px-5 py-3 dark:border-white/10 dark:bg-white/5">
          <Btn variant="secondary" size="md" onClick={onCancel} disabled={busy}>Annuler</Btn>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-[13px] font-bold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300/50 disabled:opacity-60"
          >
            {busy ? "Suppression…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}