import React, { useState } from "react";
import { Loader2, Plus, GraduationCap } from "lucide-react";
import { card, Empty, SectionHeader } from "./shared";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
const LEVELS = [
  ["beginner", "Débutant"], ["intermediate", "Intermédiaire"], ["advanced", "Avancé"], ["expert", "Expert"],
];

function GapRow({ gap, onAdd, adding }) {
  const [level, setLevel] = useState(gap.level);
  return (
    <li className="rounded-2xl bg-white/55 p-4 ring-1 ring-white/80 transition hover:bg-white/80 hover:shadow-sm dark:bg-white/5 dark:ring-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E4DCFF] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
            <GraduationCap size={17} />
          </span>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-[#0B3445] dark:text-white">{gap.name}</h4>
            <p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-300">
              Demandée dans <b className="font-semibold">{gap.offers}</b> offre{gap.offers > 1 ? "s" : ""} compatible{gap.offers > 1 ? "s" : ""}
              {gap.unlocks > 0 && (
                <> · vous rend pleinement compatible (compétences) avec <b className="font-semibold text-[#0F9691] dark:text-[#16B8B1]">{gap.unlocks}</b></>
              )}
            </p>
            {gap.samples.length > 0 && (
              <p className="mt-1 truncate text-[11px] text-slate-400">Ex. : {gap.samples.join(" · ")}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label={`Niveau pour ${gap.name}`}
            className="rounded-xl border-0 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 outline-none ring-1 ring-[#0B3445]/10 focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-slate-200 dark:ring-white/10"
          >
            {LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button
            type="button"
            disabled={adding}
            onClick={() => onAdd(gap, level)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] hover:brightness-95 px-4 py-2.5 text-xs font-semibold transition active:scale-[.98] disabled:opacity-60 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691]"
          >
            {adding ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Ajouter
          </button>
        </div>
      </div>
    </li>
  );
}

export default function SkillGaps({ gaps = [], onAdd, addingId, limit = 10, title = true }) {
  const shown = gaps.slice(0, limit);
  return (
    <section className={`${card} ${FONT} w-full p-5 sm:p-6`}>
      {title && (
  <SectionHeader
    icon={GraduationCap}
    eyebrow="Progression"
    title="Compétences à développer"
    subtitle="Très demandées pour les postes qui vous correspondent"
    badge={shown.length ? `${shown.length} à travailler` : null}
  />
)}
      {shown.length === 0 ? (
        <Empty compact icon={GraduationCap} text="Aucune compétence manquante repérée : votre profil couvre bien les offres actuelles." />
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {shown.map((g) => <GapRow key={g.id} gap={g} onAdd={onAdd} adding={addingId === g.id} />)}
        </ul>
      )}
    </section>
  );
}

export function SkillGapMini({ gaps = [], onSeeAll }) {
  const top = gaps.slice(0, 2);
  return (
    <section className={`${card} ${FONT} flex w-full flex-col p-4`}>
      <h3 className="mb-3 text-sm font-semibold text-[#0B3445] dark:text-white">À développer</h3>
      {top.length === 0 ? (
        <p className="rounded-2xl bg-white/55 py-6 text-center text-xs text-slate-500 dark:bg-white/5 dark:text-slate-400">Votre profil couvre bien les offres actuelles.</p>
      ) : (
        <ul className="space-y-2">
          {top.map((g) => (
            <li key={g.id} className="flex items-center gap-3 rounded-xl bg-white/55 px-3 py-2.5 dark:bg-white/5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><GraduationCap size={14} /></span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{g.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">+{g.offers} offre{g.offers > 1 ? "s" : ""} compatible{g.offers > 1 ? "s" : ""}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button onClick={onSeeAll} className="mt-3 w-full rounded-xl bg-[#16B8B1]/10 py-2.5 text-xs font-semibold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
        Voir et ajouter
      </button>
    </section>
  );
}