import React from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, ChevronRight, GraduationCap, Layers, Megaphone, Rocket, Target } from "lucide-react";
import { Badge, Btn, Empty, ErrorState, LABELS, Panel, Spinner, cx, fmtDate, resTone, useFetch } from "./ui";

const TYPE_ICON = { stage: GraduationCap, alternance: CalendarClock, premier_emploi: Rocket, mission: Target, autre: Layers };

/** Espace « Offres publiées » du profil : les 5 dernières ressources, cliquables vers leur détail. */
export default function UniversityPublishedOffers() {
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch("/university/resources");
  const offers = data?.offers || [];
  const open = (id) => nav(`/university/resources?tab=mine&focus=${id}`);

  const published = offers.filter((o) => o.status === "published").length;
  const filled = offers.filter((o) => o.status === "filled").length;
  const pending = offers.reduce((n, o) => n + (o.pending_interests || 0), 0);

  return (
    <Panel icon={Megaphone} title="Offres publiées" count={offers.length || undefined}
      action={offers.length > 0 && <Btn size="sm" variant="soft" onClick={() => nav("/university/resources?tab=mine")}>Voir tout</Btn>}>
      <div className="font-['Plus_Jakarta_Sans',sans-serif]">
        {loading && !data ? <Spinner small />
          : error && !data ? <ErrorState compact message={error} onRetry={reload} />
          : offers.length === 0 ? (
            <Empty compact icon={Megaphone} title="Aucune offre publiée"
              text="Publiez une ressource depuis l'Accueil : elle apparaîtra ici avec ses demandes."
              action={<Btn size="sm" onClick={() => nav("/university?tab=home")}>Aller à l'Accueil</Btn>} />
          ) : (
            <>
              {/* Compteurs discrets en une seule ligne */}
              <div className="mx-5 mb-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-slate-400">
                {[["Publiées", published, "bg-emerald-400"], ["Pourvues", filled, "bg-sky-400"], ["Demandes", pending, "bg-amber-400"]].map(([label, value, dot]) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <span className={cx("h-1.5 w-1.5 rounded-full", dot)} />
                    <span className={cx("font-bold", label === "Demandes" && value > 0 ? "text-amber-600" : "text-[#0B2235] dark:text-white")}>{value}</span>{label.toLowerCase()}
                  </span>
                ))}
              </div>
              <ul className="divide-y divide-[#0B2235]/10 px-2 pb-2 dark:divide-white/10">
                {offers.slice(0, 5).map((o) => {
                  const Icon = TYPE_ICON[o.type] || Layers;
                  return (
                    <li key={o.id}>
                      <button type="button" onClick={() => open(o.id)}
                        className="group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:hover:bg-white/5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] transition group-hover:scale-105"><Icon size={16} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#0B2235] dark:text-white">{o.title}</p>
                          <p className="truncate text-[11.5px] text-slate-400">
                            {LABELS.resType[o.type]} · {o.students_count} étudiant{o.students_count > 1 ? "s" : ""} · {fmtDate(o.created_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge tone={resTone[o.status]}>{LABELS.resStatus[o.status]}</Badge>
                          {o.pending_interests > 0 && <span className="text-[10.5px] font-bold text-amber-600">{o.pending_interests} demande{o.pending_interests > 1 ? "s" : ""}</span>}
                        </div>
                        <ChevronRight size={15} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
      </div>
    </Panel>
  );
}