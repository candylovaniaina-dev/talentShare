import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Ban, Check, Loader2, Search, X } from "lucide-react";
import {
  Photo, cx, GLASS, INSET, PANEL, JAKARTA, INK, SUB, MUTED, FIELD, EYEBROW,
} from "./uniShared";

/* Emplacement : src/components/university/uniKit.jsx
 * Briques Aqua partagées (boutons, champs, modale, onglets, pipeline…).
 * Contient aussi Avatar, Badge, Card, Input, Select : compatibles avec ceux de pages/university/ui. */

export const inputCls = FIELD;

/* ---------- Boutons ---------- */
const BTN = {
  primary: "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B2235] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-95 active:scale-[.98]",
  dark: "bg-gradient-to-br from-[#16324F] to-[#0B2235] text-white shadow-[0_12px_24px_-14px_rgba(11,34,53,0.9)] hover:brightness-110 dark:from-[#35E0D6] dark:to-[#16B8B1] dark:text-[#0B2235]",
  ghost: "bg-white/80 text-[#0B2235] ring-1 ring-white/90 shadow-sm hover:bg-white hover:text-[#0F9691] active:scale-[.98] dark:bg-white/10 dark:text-white dark:ring-white/10 dark:hover:bg-white/20",
  soft: "bg-[#16B8B1]/10 text-[#0F9691] hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  danger: "text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10",
};

export function Btn({ variant = "primary", size = "md", loading, className, children, ...p }) {
  return (
    <button type="button" {...p} disabled={loading || p.disabled}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3.5 py-1.5 text-[13px]" : "px-4 py-2 text-[13px]", BTN[variant] || BTN.primary, className)}>
      {loading && <Loader2 size={14} className="animate-spin" />}{children}
    </button>
  );
}

/* ---------- Champs ---------- */
export const Input = React.forwardRef(function Input({ className, ...p }, ref) {
  return <input ref={ref} {...p} className={cx(FIELD, className)} />;
});

export const Select = React.forwardRef(function Select({ className, children, ...p }, ref) {
  return <select ref={ref} {...p} className={cx(FIELD, "appearance-none pr-9", className)}>{children}</select>;
});

export const Textarea = React.forwardRef(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} {...p} className={cx(FIELD, "resize-y leading-6", className)} />;
});

export function Field({ label, hint, className, children }) {
  return (
    <div className={className}>
      <span className={cx("mb-1.5 block text-[13px] font-bold", INK)}>{label}</span>
      {children}
      {hint && <p className={cx("mt-1.5 text-[12px] font-semibold", MUTED)}>{hint}</p>}
    </div>
  );
}

/* ---------- Carte, avatar ---------- */
export function Card({ className, children, ...p }) {
  return <section {...p} className={cx(GLASS, "rounded-[26px]", className)}>{children}</section>;
}

export function Avatar({ src, name, size = 40, round = "rounded-2xl", className }) {
  return <Photo src={src} name={name} size={size} round={round} className={className} />;
}

/* ---------- Information claire : icône + intitulé + valeur ---------- */
export function Info({ icon: Icon, label, children, wrap, className }) {
  return (
    <div className={cx("flex min-w-0 items-start gap-3", className)}>
      {Icon && (
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">
          <Icon size={15} strokeWidth={2} />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold leading-4 text-slate-400">{label}</span>
        <span className={cx("mt-0.5 block text-[13px] font-bold leading-5", INK, wrap ? "break-words" : "truncate")}>{children}</span>
      </span>
    </div>
  );
}

/* ---------- Ligne libellé / valeur (cartes) ---------- */
export function Row({ label, children, wrap }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-[13px]">
      <dt className="shrink-0 font-semibold text-slate-400">{label}</dt>
      <dd className={cx("min-w-0 text-right font-bold", INK, wrap ? "break-words" : "truncate")}>{children}</dd>
    </div>
  );
}

/* ---------- Tuile chiffrée ---------- */
export function Stat({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 ring-1 ring-[#DCEAF2] dark:bg-white/5 dark:ring-white/10">
      {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#D9F5F3] to-[#EAF5FC] text-[#0F9691] dark:from-[#16B8B1]/25 dark:to-transparent dark:text-[#5EE0DA]"><Icon size={18} /></span>}
      <span className="min-w-0">
        <span className={cx("block text-[20px] font-extrabold leading-6 tabular-nums", INK)}>{value}</span>
        <span className="block truncate text-[12px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </span>
    </div>
  );
}

/* ---------- Étiquettes ---------- */
const TONES = {
  blue: "bg-[#EAF5FC] text-[#235A8F] dark:bg-[#4A91D9]/25 dark:text-[#A9CFF5]",
  teal: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  emerald: "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300",
  violet: "bg-[#E4DCFF]/80 text-[#5B43C4] dark:bg-[#7860D2]/25 dark:text-[#C9BBFF]",
  slate: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300",
};
const TONE_ALIAS = {
  green: "emerald", success: "emerald", active: "emerald", verified: "emerald", approved: "emerald", accepted: "emerald",
  yellow: "amber", warning: "amber", pending: "amber", orange: "amber",
  red: "rose", danger: "rose", error: "rose", rejected: "rose", declined: "rose",
  sky: "blue", info: "blue", indigo: "blue", purple: "violet",
  gray: "slate", grey: "slate", neutral: "slate", default: "slate", ended: "slate", withdrawn: "slate",
};

export const Tag = ({ tone = "slate", dot, children }) => (
  <span className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", TONES[TONE_ALIAS[tone] || tone] || TONES.slate)}>
    {dot && <i className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
  </span>
);

/* Badge : accepte un nom de teinte OU directement une chaîne de classes Tailwind */
export function Badge({ tone = "slate", dot, children }) {
  const t = String(tone || "slate");
  const named = TONES[TONE_ALIAS[t] || t];
  const cls = named || (/\b(bg|text)-/.test(t) ? t : TONES.slate);
  return (
    <span className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", cls)}>
      {dot && <i className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

/* ---------- Onglets / bascule ---------- */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx("inline-flex flex-wrap gap-1 rounded-2xl bg-[#0B2235]/[0.04] p-1.5 dark:bg-white/5", className)}>
      {options.map(({ id, label, icon: Icon, count }) => (
        <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={value === id}
          className={cx("inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold transition",
            value === id
              ? "bg-white text-[#0B2235] shadow-[0_8px_18px_-10px_rgba(11,52,69,0.55)] dark:bg-white/15 dark:text-white"
              : "text-[#0B2235]/55 hover:bg-white/70 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white")}>
          {Icon && <Icon size={14} />}{label}
          {count !== undefined && <span className={cx("rounded-md px-1.5 text-[12px]", value === id ? "bg-[#16B8B1] text-white" : "bg-white dark:bg-white/10")}>{count}</span>}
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
            className={cx("inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold ring-1 transition",
              on ? "bg-[#D9F5F3] text-[#0F7F7A] ring-[#16B8B1]/40 dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]"
                : "bg-white/70 text-[#0B2235]/70 ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10")}>
            {o.dot && <span className={cx("h-2 w-2 rounded-full", o.dot)} />}{o.label}
            <span className={cx("rounded-md px-1.5 text-[12px]", on ? "bg-white/20" : "bg-[#0B2235]/5 dark:bg-white/10")}>{o.count}</span>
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
    <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[#0B2235]/[0.07] dark:bg-white/10">
      {total > 0 && segments.filter((s) => s.count > 0).map((s) => (
        <span key={s.id} className={cx("h-full rounded-full transition-all duration-500", s.dot)} style={{ width: `${(s.count / total) * 100}%` }} />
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
        {steps.map((s, i) => <span key={s} className={cx("h-1.5 rounded-full", i <= current ? "bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]" : "bg-[#0B2235]/10 dark:bg-white/10")} />)}
      </div>
      <div className="mt-2 grid gap-1.5 text-[12px]" style={grid}>
        {steps.map((s, i) => <span key={s} className={cx("truncate", i === current ? cx("font-bold", INK) : MUTED)}>{s}</span>)}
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
      <div className="h-1.5 overflow-hidden rounded-full bg-[#0B2235]/10 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]" style={{ width: `${s.pct}%` }} /></div>
      <div className={cx("mt-1.5 flex justify-between text-[12px] font-semibold", MUTED)}><span>{s.left > 0 ? `${s.left} j restants` : "Terminée"}</span><span>{s.pct}% écoulé</span></div>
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
            className={cx("flex w-[320px] shrink-0 flex-col rounded-[24px] bg-white/45 p-3 ring-2 backdrop-blur-xl transition dark:bg-white/[0.04]", over === col.id ? "ring-[#16B8B1]" : "ring-white/80 dark:ring-white/10")}>
            <header className="mb-3 flex items-center justify-between px-1.5">
              <h4 className={cx("flex items-center gap-2 text-[13.5px] font-bold", INK)}><span className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />{col.label}</h4>
              <span className={cx("rounded-lg bg-white/80 px-2 py-0.5 text-[12px] font-bold dark:bg-white/10", SUB)}>{its.length}</span>
            </header>
            <div className="flex flex-col gap-3">
              {its.map((it) => (
                <div key={it.id} draggable={!!onDropTo} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(it.id))} className={onDropTo ? "cursor-grab active:cursor-grabbing" : ""}>
                  {renderCard(it, col)}
                </div>
              ))}
              {its.length === 0 && <p className={cx("rounded-2xl border border-dashed border-[#16B8B1]/35 py-10 text-center text-[13px] font-bold", MUTED)}>Aucun élément</p>}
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
    <div className={cx(GLASS, "flex flex-wrap items-center gap-4 rounded-2xl p-3.5 transition hover:-translate-y-0.5")}>
      <Lead {...(href ? { to: href } : {})} className="flex min-w-0 flex-[1_1_16rem] items-center gap-3.5">
        {lead}
        <span className="min-w-0">
          <span className={cx("block truncate text-[14px] font-extrabold", INK)}>{title}</span>
          <span className={cx("block truncate text-[12.5px] font-semibold", MUTED)}>{sub}</span>
        </span>
      </Lead>
      <div className="flex flex-wrap items-center gap-1.5">{tags}</div>
      {meta && <span className={cx("hidden text-[12.5px] font-semibold lg:block", SUB)}>{meta}</span>}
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
            className={cx("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold ring-1 transition",
              on ? "bg-[#16B8B1]/10 text-[#0F9691] ring-2 ring-[#16B8B1] dark:text-[#5EE0DA]" : "bg-white/70 text-[#0B2235]/70 ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10")}>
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
        <input className={cx(FIELD, "pl-10")} placeholder="Rechercher…" value={term} onChange={(e) => (controlled ? setQ(e.target.value) : setOwn(e.target.value))} />
      </div>
      {loading ? (
        <div className={cx("flex items-center justify-center gap-2 py-10 text-[13px] font-semibold", MUTED)}><Loader2 size={15} className="animate-spin" />Chargement…</div>
      ) : (
        <>
          {all.length > 0 && (
            <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {all.map((i) => {
                const on = String(value ?? "") === String(i.id);
                return (
                  <button key={i.id === "" ? "none" : i.id} type="button" onClick={() => onChange(String(i.id))}
                    className={cx("flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition",
                      on ? "bg-[#16B8B1]/10 ring-2 ring-[#16B8B1]" : "bg-white/60 ring-white/90 hover:bg-white dark:bg-white/5 dark:ring-white/10 dark:hover:bg-white/10")}>
                    {i.none
                      ? <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B2235]/5 text-slate-400 dark:bg-white/10"><Ban size={16} /></span>
                      : <Photo src={i.img} name={i.title} size={40} round={round} />}
                    <span className="min-w-0 flex-1">
                      <span className={cx("block truncate text-[13px] font-bold", INK)}>{i.title}</span>
                      {i.sub && <span className={cx("block truncate text-[12px] font-semibold", MUTED)}>{i.sub}</span>}
                    </span>
                    {on && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B2235]"><Check size={12} strokeWidth={3} /></span>}
                  </button>
                );
              })}
            </div>
          )}
          {list.length === 0 && <p className={cx("mt-2 rounded-2xl border border-dashed border-[#16B8B1]/35 py-6 text-center text-[13px] font-bold", MUTED)}>{empty}</p>}
        </>
      )}
    </div>
  );
}

/* ---------- Blocs de modale ---------- */
export function Section({ icon: Icon, title, aside, children, className }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center gap-2.5">
        {Icon && <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]"><Icon size={14} /></span>}
        <h4 className={cx("text-[14px] font-extrabold", INK)}>{title}</h4>
        {aside && <span className="ml-auto text-[12px] font-semibold text-slate-400">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/* Étape numérotée d'un formulaire (la saisie est bien une suite d'étapes) */
export function Step({ n, title, hint, done, children }) {
  return (
    <section className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5">
      <span className={cx("grid h-7 w-7 place-items-center rounded-full text-[12px] font-extrabold tabular-nums transition",
        done ? "bg-[#16B8B1] text-white" : "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]")}>
        {done ? <Check size={14} strokeWidth={3.2} /> : n}
      </span>
      <div className="pb-4">
        <h4 className={cx("text-[14px] font-extrabold leading-7", INK)}>{title}</h4>
        {hint && <p className="-mt-0.5 mb-3 text-[12.5px] font-semibold text-slate-400">{hint}</p>}
      </div>
      <span className="mb-1 ml-[13px] w-0.5 rounded-full bg-[#DCEAF2] dark:bg-white/10" aria-hidden="true" />
      <div className="min-w-0 pb-2">{children}</div>
    </section>
  );
}

const CALLOUT = {
  amber: ["from-amber-50 to-[#FFF8E6] ring-amber-200/70 dark:from-amber-400/10 dark:to-transparent dark:ring-amber-400/20", "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"],
  teal: ["from-[#D9F5F3] to-[#EAF5FC] ring-[#16B8B1]/25 dark:from-[#16B8B1]/15 dark:to-transparent dark:ring-[#16B8B1]/25", "bg-white text-[#0F9691] dark:bg-white/10 dark:text-[#5EE0DA]"],
  rose: ["from-rose-50 to-[#FFF1F3] ring-rose-200/70 dark:from-rose-400/10 dark:to-transparent dark:ring-rose-400/20", "bg-rose-100 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300"],
  slate: ["from-slate-100 to-[#EAF5FC] ring-slate-200 dark:from-white/10 dark:to-transparent dark:ring-white/10", "bg-white text-slate-500 dark:bg-white/10 dark:text-slate-300"],
};

/* Encart d'information ou de prochaine étape */
export function Callout({ tone = "teal", icon: Icon, title, children, actions }) {
  const [box, tile] = CALLOUT[tone] || CALLOUT.teal;
  return (
    <div className={cx("flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-br p-4 ring-1", box)}>
      {Icon && <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl shadow-sm", tile)}><Icon size={20} /></span>}
      <div className="min-w-0 flex-1 basis-64">
        <p className={cx("text-[14px] font-extrabold", INK)}>{title}</p>
        {children && <p className="mt-0.5 text-[13px] font-semibold leading-5 text-slate-600 dark:text-slate-300">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* Onglets soulignés (intérieur d'une modale) */
export function TabsBar({ value, onChange, options }) {
  return (
    <div className="flex gap-6 border-b border-[#DCEAF2] dark:border-white/10" role="tablist">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button key={o.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.id)}
            className={cx("relative flex items-center gap-2 pb-2.5 text-[13px] font-extrabold transition", on ? "text-[#0F7F7A] dark:text-[#65E2CB]" : "text-slate-400 hover:text-[#0F9691]")}>
            {o.label}
            {o.count !== undefined && <span className={cx("grid h-5 min-w-[20px] place-items-center rounded-full px-1.5 text-[11.5px] font-bold tabular-nums", on ? "bg-[#16B8B1] text-white" : "bg-[#D9F5F3] text-[#0F9691] dark:bg-white/10 dark:text-slate-300")}>{o.count}</span>}
            {on && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#16B8B1]" />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Modale ---------- */
export function Modal({ open, onClose, title, subtitle, icon: Icon, children, footer, wide, hero }) {
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;

  const closeBtn = (cls) => (
    <button type="button" onClick={onClose} aria-label="Fermer" className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/85 text-[#0B2235] shadow-sm transition hover:bg-white dark:bg-white/10 dark:text-white", cls)}><X size={17} /></button>
  );

  return createPortal(
    <div className={cx("fixed inset-0 z-[10000] flex items-end justify-center sm:items-center sm:p-4", JAKARTA)}>
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default bg-[#0B2235]/40 backdrop-blur-md" />
      <div role="dialog" aria-modal="true" aria-label={title} className={cx(PANEL, "relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[30px] shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] sm:rounded-[30px]", wide === "xl" ? "max-w-4xl" : wide ? "max-w-3xl" : "max-w-xl")}>
        {hero ? (
          <div className="relative shrink-0">{hero}{closeBtn("absolute right-4 top-4")}</div>
        ) : (
          <div className="relative flex shrink-0 items-center gap-4 overflow-hidden border-b border-[#DCEAF2] bg-gradient-to-br from-[#D9F5F3] via-[#EAF5FC] to-white px-6 py-5 dark:border-white/10 dark:from-[#16B8B1]/20 dark:via-[#4678D2]/10 dark:to-transparent">
            <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-40 w-56 rounded-full bg-[#35E0D6]/25 blur-3xl" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-12 h-36 w-48 rounded-full bg-[#BBDFFF]/50 blur-3xl" />
            {Icon && <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B2235] shadow-[0_12px_22px_-10px_rgba(22,184,177,0.9)]"><Icon size={22} /></span>}
            <div className="relative min-w-0 flex-1">
              <h3 className={cx("truncate text-[18px] font-extrabold tracking-tight", INK)}>{title}</h3>
              {subtitle && <p className="mt-0.5 text-[13px] font-semibold leading-5 text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
            {closeBtn("relative")}
          </div>
        )}
        <div className="grid gap-6 overflow-y-auto px-6 pb-6 pt-5 text-[13px]">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#DCEAF2] bg-[#F1F8FC]/70 px-6 py-3.5 dark:border-white/10 dark:bg-white/[0.03]">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Empty({ icon: Icon, title, text }) {
  return (
    <div className={cx(INSET, "rounded-3xl border border-dashed border-[#16B8B1]/35 px-6 py-12 text-center")}>
      {Icon && <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B2235] ring-1 ring-white/90"><Icon size={26} /></span>}
      <p className={cx("text-[14px] font-extrabold", Icon && "mt-4", INK)}>{title}</p>
      {text && <p className={cx("mx-auto mt-1 max-w-sm text-[13px] font-semibold leading-5", MUTED)}>{text}</p>}
    </div>
  );
}

export { EYEBROW };