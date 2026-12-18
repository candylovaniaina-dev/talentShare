import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Search } from "lucide-react";
import { Btn as UiBtn, Card, Empty as UiEmpty, Modal as UiModal, SearchBox, cx, errMsg, fileUrl, fmtDate, initials, inputCls as uiInputCls } from "./ui";

/* Emplacement : src/pages/university/kit.jsx
 * Kit des pages « Collaborations » (partenaires, conventions, offres diffusées).
 * Il remplace components/university/uniKit.jsx et uniShared.jsx pour ces pages : mêmes noms, mêmes props,
 * design TalentShare. Les anciens fichiers restent intacts pour les autres modules qui les utilisent. */

export { cx };
export const Btn = UiBtn;
export const inputCls = uiInputCls;
export const errText = (e) => errMsg(e);
export const fmt = (d) => fmtDate(d);

/* Nombre de jours entre deux dates (null si une date manque) */
export const span = (start, end) => {
  if (!start || !end) return null;
  const d = Math.round((new Date(end) - new Date(start)) / 864e5);
  return Number.isFinite(d) ? d : null;
};

/* Photo / logo : image distante ou initiales */
export function Photo({ src, name = "?", size = 40, round = "rounded-xl" }) {
  const [err, setErr] = useState(false);
  const url = src ? (/^https?:|^data:|^blob:|^\//.test(src) ? src : fileUrl(src)) : null;
  return (
    <span style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      className={cx("flex shrink-0 items-center justify-center overflow-hidden bg-[#D9F5F3] font-bold text-[#0F9691] ring-1 ring-[#16B8B1]/20", round)}>
      {url && !err ? <img src={url} alt="" onError={() => setErr(true)} className="h-full w-full bg-white object-cover" /> : initials(name || "?")}
    </span>
  );
}

const TAG = {
  slate: "bg-[#16324F]/[0.06] text-[#36536B]",
  amber: "bg-[#F2AE45]/15 text-[#A86A0A]",
  emerald: "bg-[#16A085]/12 text-[#0F7A66]",
  teal: "bg-[#16B8B1]/12 text-[#0F9691]",
  rose: "bg-[#E36B73]/10 text-[#C8434C]",
  blue: "bg-[#4A91D9]/12 text-[#2F6FB5]",
};
export const Tag = ({ tone = "slate", children, className = "" }) => (
  <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none", TAG[tone] || TAG.slate, className)}>{children}</span>
);

/* Champ de formulaire (div, pas label : il peut contenir des boutons) */
export const Field = ({ label, hint, children, className = "" }) => (
  <div className={className}>
    <p className="mb-1.5 text-[12px] font-semibold text-[#16324F]">{label}</p>
    {children}
    {hint && <p className="mt-1.5 text-[11px] font-medium text-[#7890A5]">{hint}</p>}
  </div>
);

export const Empty = ({ icon, title, text, action }) => <Card><UiEmpty icon={icon} title={title} text={text} action={action} /></Card>;

/* Modal : en-tête et pied communs (ui.Modal), contenu espacé */
export function Modal({ children, wide, ...p }) {
  return <UiModal {...p} wide={wide} size={p.size}><div className="space-y-5">{children}</div></UiModal>;
}

/* Sélecteur à vignettes (étudiants, entreprises, offres…) — onChange reçoit l'id choisi ("" pour « aucun ») */
export function PickGrid({ items = [], value, onChange, q, setQ, loading, empty = "Aucun résultat.", noneLabel, round = "rounded-full" }) {
  const [local, setLocal] = useState("");
  const controlled = typeof setQ === "function";
  const term = (controlled ? q : local) || "";
  const shown = useMemo(() => (controlled ? items : items.filter((i) => `${i.title} ${i.sub || ""}`.toLowerCase().includes(local.trim().toLowerCase()))), [items, local, controlled]);
  const isOn = (id) => value !== "" && value !== null && value !== undefined && String(value) === String(id);
  const Item = ({ on, onClick, lead, title, sub }) => (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cx("flex items-center gap-3 rounded-xl p-2.5 text-left ring-1 transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]",
        on ? "bg-[#D9F5F3]/70 ring-[#16B8B1]" : "bg-white ring-[#DCEAF2] hover:bg-[#F4F9FD] hover:ring-[#16B8B1]/40")}>
      {lead}
      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-[#0B2235]">{title}</span>{sub && <span className="block truncate text-[11.5px] text-[#7890A5]">{sub}</span>}</span>
      {on && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16B8B1] text-white"><Check size={12} strokeWidth={3} /></span>}
    </button>
  );
  return (
    <div className="space-y-2.5">
      {(controlled || items.length > 5) && <SearchBox value={term} onChange={controlled ? setQ : setLocal} placeholder="Rechercher…" />}
      <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {noneLabel && <Item on={value === "" || value === null || value === undefined} onClick={() => onChange("")} lead={<span className={cx("flex h-9 w-9 shrink-0 items-center justify-center bg-[#16324F]/[0.06] text-[#7890A5]", round)}><Search size={14} /></span>} title={noneLabel} />}
        {loading ? [0, 1, 2, 3].map((i) => <div key={i} className="h-[58px] animate-pulse rounded-xl bg-[#16324F]/[0.06]" />)
          : shown.map((i) => <Item key={i.id} on={isOn(i.id)} onClick={() => onChange(i.id)} lead={<Photo src={i.img} name={i.title} size={36} round={round} />} title={i.title} sub={i.sub} />)}
      </div>
      {!loading && shown.length === 0 && <p className="rounded-xl border border-dashed border-[#DCEAF2] py-6 text-center text-[12.5px] text-[#7890A5]">{empty}</p>}
    </div>
  );
}

/* Choix rapide par pastilles */
export function Chips({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((o) => {
        const on = String(value ?? "") === String(o.value);
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={cx("rounded-xl px-3 py-1.5 text-[12.5px] font-semibold transition duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
              on ? "bg-[#D9F5F3] text-[#0F9691] ring-1 ring-[#16B8B1]" : "bg-white text-[#36536B] ring-1 ring-[#DCEAF2] hover:bg-[#F4F9FD]")}>{o.label}</button>
        );
      })}
    </div>
  );
}

/* Étapes d'un parcours */
export function Stepper({ steps, current = 0 }) {
  return (
    <ol className="flex items-center" aria-label="Progression">
      {steps.map((s, i) => (
        <li key={s} className={cx("flex items-center", i < steps.length - 1 && "flex-1")}>
          <span className="flex flex-col items-center gap-1">
            <span className={cx("flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition",
              i < current ? "bg-[#16B8B1] text-white" : i === current ? "bg-white text-[#0F9691] ring-2 ring-[#16B8B1]" : "bg-[#16324F]/[0.07] text-[#A8B8C7]")}>
              {i < current ? <Check size={11} strokeWidth={3} /> : i + 1}
            </span>
            <span className={cx("whitespace-nowrap text-[10.5px] font-semibold", i <= current ? "text-[#16324F]" : "text-[#A8B8C7]")}>{s}</span>
          </span>
          {i < steps.length - 1 && <span className={cx("mx-1.5 mb-4 h-0.5 flex-1 rounded-full", i < current ? "bg-[#16B8B1]" : "bg-[#16324F]/[0.08]")} />}
        </li>
      ))}
    </ol>
  );
}

/* Avancement dans le temps entre deux dates */
export function TimeBar({ start, end }) {
  const total = span(start, end);
  if (total === null || total <= 0) return null;
  const done = Math.round((Date.now() - new Date(start)) / 864e5);
  const pct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  const label = done < 0 ? "À venir" : done > total ? "Terminée" : `${pct} % écoulé`;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10.5px] font-semibold text-[#7890A5]"><span>Durée : {total} j</span><span>{label}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#16324F]/[0.08]"><div className="h-full rounded-full bg-[#16B8B1] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

/* Sélecteur segmenté */
export function Segmented({ value, onChange, options, className = "" }) {
  return (
    <div role="tablist" className={cx("inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#EAF5FC]/80 p-1 ring-1 ring-[#16324F]/[0.06] [scrollbar-width:none]", className)}>
      {options.map(({ id, label, count, icon: Icon }) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}
          className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
            value === id ? "bg-white text-[#0F9691] shadow-[0_4px_12px_-6px_rgba(22,50,79,0.4)] ring-1 ring-[#16B8B1]/25" : "text-[#36536B] hover:bg-white/70 hover:text-[#0F9691]")}>
          {Icon && <Icon size={14} />}{label}
          {count != null && <span className={cx("rounded-md px-1.5 text-[10.5px]", value === id ? "bg-[#D9F5F3] text-[#0F9691]" : "bg-[#16324F]/[0.06] text-[#7890A5]")}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

/* Pastilles de statut avec compteur */
export function FilterPills({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={cx("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold ring-1 transition duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
            value === o.id ? "bg-[#16324F] text-white ring-[#16324F]" : "bg-white text-[#36536B] ring-[#DCEAF2] hover:bg-[#F4F9FD]")}>
          {o.dot && <span className={cx("h-2 w-2 rounded-full", o.dot)} />}{o.label}
          <span className={cx("text-[11px]", value === o.id ? "text-white/70" : "text-[#7890A5]")}>{o.count}</span>
        </button>
      ))}
    </div>
  );
}

/* Barre de répartition par statut */
export function DistBar({ segments }) {
  const total = segments.reduce((a, s) => a + s.count, 0);
  if (!total) return null;
  return (
    <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
      {segments.filter((s) => s.count > 0).map((s) => <span key={s.id} className={cx("h-full transition-all duration-500", s.dot)} style={{ width: `${(s.count / total) * 100}%` }} />)}
    </div>
  );
}

/* Ligne de liste : visuel, titre (lien optionnel), étiquettes, méta, actions */
export function ListRow({ href, lead, title, sub, tags, meta, actions }) {
  const T = href ? Link : "span";
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition duration-150 hover:bg-[#F4F9FD]/80 sm:px-5">
      {lead}
      <div className="min-w-0 flex-1 basis-56">
        <T {...(href ? { to: href } : {})} className={cx("block truncate text-[13.5px] font-bold text-[#0B2235]", href && "hover:text-[#0F9691]")}>{title}</T>
        {sub && <p className="truncate text-[12px] text-[#7890A5]">{sub}</p>}
        {tags && <div className="mt-1.5 flex flex-wrap items-center gap-1.5">{tags}</div>}
      </div>
      {meta && <p className="text-[12px] font-medium text-[#7890A5]">{meta}</p>}
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}

/* Pipeline (colonnes, glisser-déposer si onDropTo) ou liste */
export function Board({ cols, items, status, filter = "all", view = "pipeline", renderCard, renderRow, empty, onDropTo }) {
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const list = filter === "all" ? items : items.filter((i) => status(i) === filter);
  if (!list.length) return empty || null;

  if (view === "list") {
    return <Card className="divide-y divide-[#DCEAF2] overflow-hidden">{list.map((i) => <div key={i.id}>{renderRow(i)}</div>)}</Card>;
  }
  const visible = filter === "all" ? cols : cols.filter((c) => c.id === filter);
  return (
    <div className="grid items-start gap-4" style={{ gridTemplateColumns: `repeat(auto-fit,minmax(min(100%,${visible.length > 2 ? 270 : 320}px),1fr))` }}>
      {visible.map((c) => {
        const col = list.filter((i) => status(i) === c.id);
        const canDrop = !!onDropTo && drag && status(drag) !== c.id;
        return (
          <section key={c.id} aria-label={c.label}
            onDragOver={onDropTo ? (e) => { e.preventDefault(); setOver(c.id); } : undefined}
            onDragLeave={onDropTo ? () => setOver((o) => (o === c.id ? null : o)) : undefined}
            onDrop={onDropTo ? (e) => { e.preventDefault(); setOver(null); if (canDrop) onDropTo(drag, c.id); setDrag(null); } : undefined}
            className={cx("rounded-2xl bg-[#EAF5FC]/60 p-2.5 ring-1 ring-[#DCEAF2] transition duration-150", over === c.id && canDrop && "bg-[#D9F5F3]/60 ring-2 ring-[#16B8B1]")}>
            <header className="mb-2.5 flex items-center gap-2 px-1.5 pt-1">
              <span className={cx("h-2 w-2 rounded-full", c.dot)} />
              <h3 className="text-[12.5px] font-bold text-[#16324F]">{c.label}</h3>
              <span className="rounded-md bg-white px-1.5 text-[11px] font-bold text-[#7890A5] ring-1 ring-[#DCEAF2]">{col.length}</span>
            </header>
            <div className="space-y-2.5">
              {col.map((i) => (
                <div key={i.id} draggable={!!onDropTo} onDragStart={() => setDrag(i)} onDragEnd={() => { setDrag(null); setOver(null); }} className={cx(drag?.id === i.id && "opacity-50")}>
                  {renderCard(i, c)}
                </div>
              ))}
              {col.length === 0 && <p className="rounded-xl border border-dashed border-[#DCEAF2] py-6 text-center text-[12px] text-[#A8B8C7]">Aucun élément</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* Enveloppe commune des cartes du pipeline */
export function PipeCard({ className = "", children }) {
  return <article className={cx("overflow-hidden rounded-2xl bg-white ring-1 ring-[#DCEAF2] shadow-[0_10px_28px_-22px_rgba(22,50,79,0.5)] transition duration-200 hover:-translate-y-0.5 hover:ring-[#16B8B1]/40 hover:shadow-[0_18px_38px_-20px_rgba(22,50,79,0.4)]", className)}>{children}</article>;
}
export const CardFoot = ({ children }) => <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DCEAF2] bg-[#F4F9FD]/70 px-3.5 py-2.5">{children}</div>;
export const MiniStat = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl bg-[#F4F9FD] px-3 py-2.5"><p className="flex items-center gap-1.5 text-[11px] font-medium text-[#7890A5]"><Icon size={12} />{label}</p><p className="mt-1 text-[19px] font-extrabold leading-none text-[#0B2235]">{value ?? "—"}</p></div>
);