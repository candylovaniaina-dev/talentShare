import React from "react";
import { Link } from "react-router-dom";
import { Target, ArrowUpRight, MapPin, Home } from "lucide-react";
import { MatchRing, Logo, TYPE_LABELS } from "../radar/radarUi";
import { card, fileUrl, timeAgo, btnPrimary } from "./shared";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";

export default function RadarStrip({ items = [], loading, profileFound = true, completeness, tip, onOpen }) {
  return (
    <section className={`${card} ${FONT} w-full p-5`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
            <Target size={18} />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#0B3445] dark:text-white">Mon radar</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Les opportunités les plus compatibles avec votre profil</p>
          </div>
        </div>
        <Link to="/opportunites" className={btnPrimary}>
          Ouvrir le radar <ArrowUpRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div className="flex gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="ts-skel h-36 min-w-[260px] flex-1 rounded-2xl" />)}</div>
      ) : !profileFound ? (
        <p className="rounded-2xl bg-white/55 p-5 text-center text-sm text-slate-500 dark:bg-white/5 dark:text-slate-400">
          Créez votre profil pour activer le radar.{" "}
          <Link to="/profile" className="font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">Compléter mon profil</Link>
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-white/55 p-5 text-center text-sm text-slate-500 dark:bg-white/5 dark:text-slate-400">
          {tip || "Aucune opportunité compatible pour le moment."}{" "}
          <Link to="/opportunites" className="font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">Élargir ma recherche</Link>
        </p>
      ) : (
        <div className="ts-noscroll flex gap-3 overflow-x-auto pb-1">
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              onClick={() => onOpen?.(it)}
              className="group flex min-w-[260px] flex-1 basis-[260px] flex-col justify-between rounded-2xl bg-white/55 p-4 text-left ring-1 ring-white/80 transition hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_20px_36px_-22px_rgba(11,52,69,0.4)] hover:ring-[#16B8B1]/40 dark:bg-white/5 dark:ring-white/5 dark:hover:bg-white/10"
            >
              <div className="flex items-start gap-3">
                <Logo src={fileUrl(it.company?.logo_path)} name={it.company?.name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{it.company?.name || "Entreprise"}</p>
                  <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">{it.title}</h3>
                </div>
                <MatchRing score={it.score} size={44} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#0B3445]/[0.07] pt-3 text-[10px] text-slate-500 dark:border-white/5 dark:text-slate-400">
                <span className="rounded-full bg-[#16B8B1]/10 px-2 py-0.5 font-semibold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
                  {TYPE_LABELS[it.type_key] || "Offre"}
                </span>
                {it.city && <span className="inline-flex items-center gap-1"><MapPin size={10} />{it.city}</span>}
                {it.remote && <span className="inline-flex items-center gap-1"><Home size={10} />Télétravail</span>}
                <span className="ml-auto">{timeAgo(it.created_at)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {typeof completeness === "number" && completeness < 70 && items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50/70 px-4 py-2.5 ring-1 ring-amber-200/60 dark:bg-amber-500/5 dark:ring-amber-500/20">
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-amber-100 dark:bg-white/10">
            <div className="h-full rounded-full bg-amber-400" style={{ width: `${completeness}%` }} />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Profil complété à {completeness} %.{" "}
            <Link to="/profile" className="font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">Le compléter</Link> pour améliorer vos correspondances.
          </p>
        </div>
      )}
    </section>
  );
}