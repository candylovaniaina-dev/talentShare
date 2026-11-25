import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Ban, Check, Loader2, Search, X } from "lucide-react";
import { Photo, cx } from "./uniShared";

/* Emplacement : src/components/university/uniKit.jsx (NOUVEAU fichier)
 * Briques partagées par la page Collaborations (même style que l'espace entreprise). */

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white";

/* ---------- Boutons ---------- */
const BTN = {
  primary: "bg-[#16B8B1] text-[#0B1F33] hover:bg-[#0F9691] hover:text-white",
  dark: "bg-[#0B1F33] text-white hover:bg-[#16324F] dark:bg-[#16B8B1] dark:text-[#0B1F33]",
  ghost: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/5",
  soft: "bg-slate-100 text-[#0B1F33] hover:bg-slate-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20",
  danger: "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10",
};

export function Btn({ variant = "primary", size = "md", loading, className, children, ...p }) {
  return (
    <button type="button" {...p} disabled={loading || p.disabled}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-2 text-[12px]" : "px-4 py-2.5 text-[13px]", BTN[variant], className)}>
      {loading && <Loader2 size={14} className="animate-spin" />}{children}
    </button>
  );
}

export function Field({ label, hint, className, children }) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[12.5px] font-semibold text-slate-700 dark:text-slate-200">{label}</span>
      {children}
      {hint && <p className="mt-1.5 text-[11.5px] text-slate-400">{hint}</p>}
    </div>
  );
}

/* ---------- Étiquettes ---------- */
const TONES = {
  blue: "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300",
  slate: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300",
};
export const Tag = ({ tone = "slate", children }) => (
  <span className={cx("inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-semibold", TONES[tone])}>{children}</span>
);

/* ---------- Onglets / bascule (pastille foncée = actif) ---------- */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx("inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100/70 p-1.5 dark:bg-white/5", className)}>
      {options.map(({ id, label, icon: Icon, count }) => (
        <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={value === id}
          className={cx("inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition",
            value === id ? "bg-[#0B1F33] text-white shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 hover:text-[#0B1F33] dark:text-slate-400 dark:hover:text-white")}>
          {Icon && <Icon size={14} />}{label}
          {count !== undefined && <span className={cx("rounded-md px-1.5 text-[11px]", value === id ? "bg-white/20" : "bg-white dark:bg-white/10")}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Pastilles de statut avec point coloré + compteur ---------- */
export function FilterPills({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={on}
            className={cx("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition",
              on ? "border-[#0B1F33] bg-[#0B1F33] text-white dark:border-[#16B8B1] dark:bg-[#16B8B1] dark:text-[#0B1F33]"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300")}>
            {o.dot && <span className={cx("h-2 w-2 rounded-full", o.dot)} />}{o.label}
            <span className={cx("rounded-md px-1.5 text-[11px]", on ? "bg-white/20" : "bg-slate-100 dark:bg-white/10")}>{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Barre de répartition multicolore ---------- */
export function DistBar({ segments }) {
  const total = segments.reduce((n, s) => n + s.count, 0);
  return (
    <div className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
      {total > 0 && segments.filter((s) => s.count > 0).map((s) => (
        <span key={s.id} className={cx("h-full transition-all", s.dot)} style={{ width: `${(s.count / total) * 100}%` }} />
      ))}
    </div>
  );
}

/* ---------- Progression par étapes ---------- */
export function Stepper({ steps, current }) {
  const grid = { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` };
  return (
    <div>
      <div className="grid gap-1.5" style={grid}>
        {steps.map((s, i) => <span key={s} className={cx("h-1.5 rounded-full", i <= current ? "bg-[#16B8B1]" : "bg-slate-200/80 dark:bg-white/10")} />)}
      </div>
      <div className="mt-2 grid gap-1.5 text-[11px]" style={grid}>
        {steps.map((s, i) => <span key={s} className={cx("truncate", i === current ? "font-bold text-[#0B1F33] dark:text-white" : "text-slate-400")}>{s}</span>)}
      </div>
    </div>
  );
}

export const span = (s, e) => {
  if (!s || !e) return null;
  const a = new Date(s), b = new Date(e), n = new Date();
  const total = Math.max(1, (b - a) / 864e5);
  const done = Math.min(total, Math.max(0, (n - a) / 864e5));
  return { left: Math.max(0, Math.ceil((b - n) / 864e5)), pct: Math.round((done / total) * 100) };
};

export function TimeBar({ start, end }) {
  const s = span(start, end);
  if (!s) return null;
  return (
    <div>
      <div className="h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10"><div className="h-full rounded-full bg-[#16B8B1]" style={{ width: `${s.pct}%` }} /></div>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-400"><span>{s.left > 0 ? `${s.left} j restants` : "Terminée"}</span><span>{s.pct}% écoulé</span></div>
    </div>
  );
}

/* ---------- Pipeline (colonnes, glisser-déposer) ou Liste ---------- */
export function Board({ cols, items, status, filter, view, renderCard, renderRow, onDropTo, empty }) {
  const [over, setOver] = useState(null);

  if (view === "list") {
    const list = items.filter((i) => filter === "all" || status(i) === filter);
    if (!list.length) return empty;
    return <ul className="grid gap-3">{list.map((i) => <li key={i.id}>{renderRow(i)}</li>)}</ul>;
  }

  const visible = filter === "all" ? cols : cols.filter((c) => c.id === filter);
  return (
    <div className="-mx-1 flex items-start gap-4 overflow-x-auto px-1 pb-3 [scrollbar-width:thin]">
      {visible.map((col) => {
        const its = items.filter((i) => status(i) === col.id);
        return (
          <section key={col.id}
            onDragOver={(e) => { if (onDropTo) { e.preventDefault(); setOver(col.id); } }}
            onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
            onDrop={(e) => {
              e.preventDefault(); setOver(null);
              const it = items.find((x) => String(x.id) === e.dataTransfer.getData("text/plain"));
              if (it && onDropTo && status(it) !== col.id) onDropTo(it, col.id);
            }}
            className={cx("flex w-[320px] shrink-0 flex-col rounded-[22px] bg-slate-100/60 p-3 ring-2 transition dark:bg-white/[0.03]", over === col.id ? "ring-[#16B8B1]" : "ring-transparent")}>
            <header className="mb-3 flex items-center justify-between px-1.5">
              <h4 className="flex items-center gap-2 text-[13.5px] font-bold text-[#0B1F33] dark:text-white"><span className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />{col.label}</h4>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/10">{its.length}</span>
            </header>
            <div className="flex flex-col gap-3">
              {its.map((it) => (
                <div key={it.id} draggable={!!onDropTo} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(it.id))} className={onDropTo ? "cursor-grab active:cursor-grabbing" : ""}>
                  {renderCard(it, col)}
                </div>
              ))}
              {its.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300/80 py-10 text-center text-[12.5px] text-slate-400 dark:border-white/10">Aucun élément</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function ListRow({ href, lead, title, sub, tags, meta, actions }) {
  const Lead = href ? Link : "div";
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 transition hover:shadow-md dark:border-white/10 dark:bg-[#131E47]">
      <Lead {...(href ? { to: href } : {})} className="flex min-w-0 flex-[1_1_16rem] items-center gap-3.5">
        {lead}
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-bold text-[#0B1F33] dark:text-white">{title}</span>
          <span className="block truncate text-[12px] text-slate-400">{sub}</span>
        </span>
      </Lead>
      <div className="flex flex-wrap items-center gap-1.5">{tags}</div>
      {meta && <span className="hidden text-[12px] text-slate-500 lg:block">{meta}</span>}
      {actions && <div className="flex items-center gap-1.5">{actions}</div>}
    </div>
  );
}

/* ---------- Pastilles de choix (types, filières) ---------- */
export function Chips({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = String(value ?? "") === String(o.value);
        return (
          <button key={o.value} type="button" onClick={() => onChange(o.value)}
            className={cx("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold ring-1 transition",
              on ? "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]" : "text-slate-600 ring-slate-200 hover:bg-slate-50 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/5")}>
            {on && <Check size={13} />}{o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Grille de cartes sélectionnables avec recherche ---------- */
export function PickGrid({ items, value, onChange, loading, noneLabel, q, setQ, empty = "Aucun résultat.", round = "rounded-full" }) {
  const [own, setOwn] = useState("");
  const controlled = typeof setQ === "function";
  const term = controlled ? q || "" : own;
  const list = useMemo(() => {
    if (controlled || !term.trim()) return items;
    const t = term.toLowerCase();
    return items.filter((i) => `${i.title} ${i.sub || ""}`.toLowerCase().includes(t));
  }, [items, term, controlled]);
  const all = noneLabel ? [{ id: "", title: noneLabel, none: true }, ...list] : list;

  return (
    <div>
      <div className="relative mb-2.5">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className={cx(inputCls, "pl-10")} placeholder="Rechercher…" value={term} onChange={(e) => (controlled ? setQ(e.target.value) : setOwn(e.target.value))} />
      </div>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-[12.5px] text-slate-400"><Loader2 size={15} className="animate-spin" />Chargement…</div>
      ) : (
        <>
          {all.length > 0 && (
            <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {all.map((i) => {
                const on = String(value ?? "") === String(i.id);
                return (
                  <button key={i.id === "" ? "none" : i.id} type="button" onClick={() => onChange(String(i.id))}
                    className={cx("flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition",
                      on ? "bg-[#16B8B1]/10 ring-2 ring-[#16B8B1]" : "ring-slate-200 hover:bg-slate-50 dark:ring-white/10 dark:hover:bg-white/5")}>
                    {i.none
                      ? <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-white/10"><Ban size={16} /></span>
                      : <Photo src={i.img} name={i.title} size={40} round={round} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-[#0B1F33] dark:text-white">{i.title}</span>
                      {i.sub && <span className="block truncate text-[11.5px] text-slate-400">{i.sub}</span>}
                    </span>
                    {on && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B1F33]"><Check size={12} strokeWidth={3} /></span>}
                  </button>
                );
              })}
            </div>
          )}
          {list.length === 0 && <p className="mt-2 rounded-2xl border border-dashed border-slate-200 py-6 text-center text-[12.5px] text-slate-400 dark:border-white/10">{empty}</p>}
        </>
      )}
    </div>
  );
}

/* ---------- Modale ---------- */
export function Modal({ open, onClose, title, subtitle, icon: Icon, children, footer, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-end justify-center font-['Plus_Jakarta_Sans',sans-serif] sm:items-center sm:p-4">
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default bg-[#06141F]/65 backdrop-blur-sm" />
      <div role="dialog" aria-modal="true" className={cx("relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px] dark:bg-[#0E1738]", wide ? "max-w-3xl" : "max-w-xl")}>
        <div className="relative flex items-center gap-3.5 bg-gradient-to-br from-[#0B1F33] via-[#0F3A4A] to-[#0E6B6B] px-6 py-5 text-white">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-3xl" />
          {Icon && <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#5EEAD4] ring-1 ring-white/15"><Icon size={20} /></span>}
          <div className="relative min-w-0 flex-1">
            <h3 className="truncate text-[16.5px] font-bold">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[12px] text-white/65">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"><X size={16} /></button>
        </div>
        <div className="grid gap-5 overflow-y-auto p-6">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-white/10 dark:bg-white/5">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Empty({ icon: Icon, title, text }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-white/[0.03]">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/10"><Icon size={26} /></span>
      <p className="mt-4 text-[14.5px] font-bold text-[#0B1F33] dark:text-white">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-slate-400">{text}</p>}
    </div>
  );
}