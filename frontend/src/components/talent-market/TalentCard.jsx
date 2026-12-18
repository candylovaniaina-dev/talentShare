/* Emplacement : src/components/talent-market/TalentCard.jsx */
import React from "react";
import { CheckCircle2, ChevronRight, Heart, MapPin, Scale, LayoutGrid, List } from "lucide-react";
import {
  Avatar, StateBadge, SkillChips, MISSION_TYPES, LOCATIONS,
  fmtDate, workloadLabel, daysUntil, relDays,
} from "./ui";

const formatPrice = (amount, currency) => {
  if (amount == null) return null;
  const cur = currency || (amount > 1000 ? "MGA" : "EUR");
  return `${new Intl.NumberFormat("fr-FR").format(amount)} ${cur === "MGA" ? "Ar" : "€"}`;
};

/* Position d'aujourd'hui dans la période de l'offre (0 à 100) */
const progress = (start, end) => {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!(e > s)) return null;
  return Math.max(0, Math.min(100, ((Date.now() - s) / (e - s)) * 100));
};

export default function TalentCard({
  o, onOpen, followed, onFollow, compared, onCompare, compareLocked, view = "list", isWaiting,
}) {
  const grid = view === "grid";
  const split = grid ? "" : "xl:border-l xl:border-t-0";
  const free = o.state === "available";
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  const left = !free && o.available_from ? daysUntil(o.available_from) : null;
  const soon = left !== null && left <= 30;
  const pct = o.start_at && o.end_at ? progress(o.start_at, o.end_at) : null;

  // L'API ne renvoie ici que les propositions de VOS entreprises.
  const alreadyProposed = (o.proposed_company_ids?.length ?? 0) > 0;

  const facts = [
    MISSION_TYPES[o.mission_type],
    LOCATIONS[o.location_type],
    workloadLabel(o.workload_value, o.workload_unit),
  ].filter(Boolean);

  const action =
    "inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] disabled:cursor-not-allowed disabled:opacity-40";
  const idle = "text-[#16324F]/70 hover:bg-[#D9F5F3] hover:text-[#0F9691] dark:text-slate-300 dark:hover:bg-white/10";

  return (
    <article
      onClick={() => onOpen(o.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen(o.id);
        }
      }}
      className={`group relative flex h-full flex-col cursor-pointer overflow-hidden rounded-3xl border bg-white/[0.72] backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_24px_48px_-28px_rgba(22,50,79,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] motion-reduce:transform-none dark:bg-white/[0.05] dark:border-white/10 ${
        compared
          ? "border-[#16B8B1] ring-4 ring-[#16B8B1]/15"
          : "border-[#16324F]/[0.09] shadow-[0_14px_34px_-28px_rgba(22,50,79,0.35)]"
      }`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${free ? "bg-[#16B8B1]" : "bg-[#16324F]/30"}`} />

      <div className={grid ? "flex flex-1 flex-col" : "grid xl:grid-cols-[minmax(250px,1fr)_minmax(0,1.4fr)_minmax(210px,0.7fr)]"}>
        {/* Identité */}
        <div className="flex items-start gap-3.5 p-4 pl-5">
          <Avatar name={o.talent.name} src={o.talent.avatar_url} size={56} />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-[#0B2235] dark:text-white">
              {o.talent.name}
            </h3>
            {o.talent.headline && (
              <p className="mt-0.5 line-clamp-1 text-[12px] font-semibold text-[#0F9691]">{o.talent.headline}</p>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-[#16324F]/70 dark:text-slate-300">
              {/* Logo de l'entreprise à la place de l'icône Building2 */}
              <Avatar name={o.company.name} src={o.company.logo_url} size={20} square />
              <span className="truncate">{o.company.name}</span>
              {o.company.is_verified && <CheckCircle2 size={13} className="shrink-0 text-[#16B8B1]" aria-label="Entreprise vérifiée" />}
            </p>
            {o.location_city && (
              <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#16324F]/60 dark:text-slate-400">
                <MapPin size={13} className="shrink-0" />{o.location_city}
              </p>
            )}
          </div>
        </div>

        {/* Offre et compétences */}
        <div className={`min-w-0 flex-1 space-y-3 border-t border-[#16324F]/[0.09] p-4 ${split}`}>
          <p className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#16324F] dark:text-slate-100">{o.title}</p>
          <SkillChips skills={o.skills} max={6} />
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {facts.map((t) => (
              <li key={t} className="flex items-center gap-1.5 text-[12px] font-medium text-[#16324F]/70 dark:text-slate-300">
                <span className="h-1 w-1 rounded-full bg-[#16B8B1]" />{t}
              </li>
            ))}
          </ul>
        </div>

        {/* Disponibilité et tarif */}
        <div className={`space-y-3 border-t border-[#16324F]/[0.09] bg-[#D9F5F3]/40 p-4 dark:bg-white/[0.03] ${split}`}>
          <div className="flex flex-wrap items-center gap-2">
            <StateBadge state={o.state} availableFrom={o.available_from} indefinite={o.indefinite} />
            {soon && <span className="text-[11px] font-bold text-[#0F9691]">Libre {relDays(o.available_from)}</span>}
          </div>
          {pct !== null && (
            <div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white dark:bg-white/10" title="Avancement de la période de l'offre">
                <div className="h-full rounded-full bg-[#16B8B1] transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 flex justify-between gap-2 text-[11px] font-medium tabular-nums text-[#16324F]/65 dark:text-slate-400">
                <span>{fmtDate(o.start_at)}</span><span>{fmtDate(o.end_at)}</span>
              </p>
            </div>
          )}
          <p className="text-[#0B2235] dark:text-white">
            {o.daily_rate ? (
              <>
                <span className="text-[18px] font-extrabold tabular-nums">{formatPrice(o.daily_rate, o.currency)}</span>
                <span className="ml-1 text-[11px] text-[#16324F]/60 dark:text-slate-400">par jour</span>
              </>
            ) : <span className="text-[13px] font-bold">Tarif à discuter</span>}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[#16324F]/[0.09] py-2 pl-4 pr-3">
        <button type="button" onClick={stop(onFollow)} aria-pressed={followed} className={`${action} ${followed ? "bg-[#D9F5F3] text-[#0F9691]" : idle}`}>
          <Heart size={13} fill={followed ? "currentColor" : "none"} />{followed ? "Suivi" : "Suivre"}
        </button>
        <button type="button" onClick={stop(onCompare)} aria-pressed={compared} disabled={!compared && compareLocked} className={`${action} ${compared ? "bg-[#D9F5F3] text-[#0F9691]" : idle}`}>
          <Scale size={13} />{compared ? "Comparé" : "Comparer"}
        </button>
        {alreadyProposed && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F9691]">
            <CheckCircle2 size={13} />Déjà proposé
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          {o.waitlist_count > 0 && (
            <span className="text-[11px] font-bold text-[#16324F]/70 dark:text-slate-300">{o.waitlist_count} en attente</span>
          )}
          
          {/* CONDITIONNEL : Bouton "En attente" ou "Emprunter/Attendre" */}
          {isWaiting ? (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpen(o.id); }}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-100 px-4 text-[12px] font-bold text-violet-700 transition hover:bg-violet-200"
            >
              ✓ En attente
            </button>
          ) : (
            <span className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#16B8B1] px-4 text-[12px] font-extrabold text-[#0B2235] transition group-hover:bg-[#0F9691] group-hover:text-white">
              {free ? "Emprunter" : "Attendre"}<ChevronRight size={14} />
            </span>
          )}
        </span>
      </div>
    </article>
  );
}

/* Bouton de bascule Liste / Cartes */
export function ViewToggle({ value, onChange }) {
  return (
    <div className="inline-flex shrink-0 gap-1 rounded-xl border border-white bg-white/70 p-1" role="group" aria-label="Affichage">
      {[["list", "Liste", List], ["grid", "Cartes", LayoutGrid]].map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-bold transition ${
            value === id ? "bg-[#16B8B1] text-[#0B2235]" : "text-[#16324F]/70 hover:bg-[#D9F5F3]"
          }`}
        >
          <Icon size={14} />{label}
        </button>
      ))}
    </div>
  );
}