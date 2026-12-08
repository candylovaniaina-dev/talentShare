import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2, CalendarClock, ChevronRight, FileSignature, GraduationCap, Handshake, Layers,
  Plus, Rocket, Target, Users,
} from "lucide-react";
import { Avatar, Badge, Btn, Card, Empty, LABELS, Ring, Spinner, cx, convTone, partnerTone, reqTone, resTone, useFetch } from "./ui";
import PublishResourceModal from "./PublishResourceModal";

const TYPE_TILES = [
  { type: "stage", label: "Stage", hint: "Durée déterminée", icon: GraduationCap, dark: true },
  { type: "alternance", label: "Alternance", hint: "Rythme école / entreprise", icon: CalendarClock },
  { type: "premier_emploi", label: "Premier emploi", hint: "Jeunes diplômés", icon: Rocket },
  { type: "mission", label: "Mission", hint: "Projet ponctuel", icon: Target },
];

/* Une ressource reprend l'icône de son type (stage, alternance…) */
const TYPE_ICON = { stage: GraduationCap, alternance: CalendarClock, premier_emploi: Rocket, mission: Target, autre: Layers };

/* Icône, couleur et destination de chaque type d'événement du suivi */
const KIND = {
  resource: {
    icon: (a) => TYPE_ICON[a.type] || Layers,
    tone: "text-[#0F9691] bg-[#16B8B1]/12",
    labels: LABELS.resStatus,
    tones: resTone,
    to: (a) => `/university/resources?tab=mine${a.id ? `&focus=${a.id}` : ""}`,
    cta: "Voir l'offre",
  },
  request: {
    icon: () => Building2,
    tone: "text-[#3478E8] bg-[#3478E8]/10",
    labels: LABELS.request,
    tones: reqTone,
    // une demande s'ouvre sur l'offre concernée, où elle peut être acceptée ou refusée
    to: (a) => (a.offer_id ? `/university/resources?tab=mine&focus=${a.offer_id}` : "/university/resources?tab=requests"),
    cta: "Voir la demande",
  },
  partnership: {
    icon: () => Handshake,
    tone: "text-amber-600 bg-amber-400/15",
    labels: LABELS.partnership,
    tones: partnerTone,
    to: () => "/university/collaborations?tab=partners",
    cta: "Voir le partenariat",
  },
  convention: {
    icon: () => FileSignature,
    tone: "text-slate-600 bg-slate-200/70 dark:text-slate-300 dark:bg-white/10",
    labels: LABELS.convention,
    tones: convTone,
    to: () => "/university/collaborations?tab=conventions",
    cta: "Voir la convention",
  },
};

const FILTERS = [["all", "Tout"], ["request", "Demandes"], ["resource", "Ressources"], ["partnership", "Partenariats"], ["convention", "Conventions"]];

function timeAgo(d) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 3600) return `il y a ${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  return `il y a ${Math.round(s / 86400)} j`;
}

/* Indicateur compact et cliquable */
function Kpi({ label, value, hint, color, onClick }) {
  return (
    <button type="button" onClick={onClick} className="group bg-white/75 px-5 py-4 text-left transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16B8B1] dark:bg-white/[0.06] dark:hover:bg-white/10">
      <span className="flex items-center gap-2">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
        <span className="truncate text-[12px] font-semibold text-[#0B3445]/60 dark:text-slate-300">{label}</span>
        <ChevronRight size={13} className="ml-auto shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
      </span>
      <span className="mt-1.5 block text-[22px] font-extrabold leading-none tracking-tight text-[#0B3445] dark:text-white">{value}</span>
      <span className="mt-1.5 block truncate text-[11.5px] text-slate-400">{hint}</span>
    </button>
  );
}

export default function UniversityHome({ me }) {
  const nav = useNavigate();
  const uni = me.university;
  const canWrite = ["owner", "admin", "internship_office"].includes(me.role);
  const { data, loading, reload } = useFetch("/university/overview");
  const [publish, setPublish] = useState(null); // null | preset
  const [filter, setFilter] = useState("all");

  if (loading && !data) return <Spinner />;
  const k = data?.kpis || {};
  const comp = data?.completeness;
  const feed = (data?.activity || []).filter((a) => filter === "all" || a.kind === filter);

  /* Après publication : on recharge les chiffres puis on ouvre la ressource dans « Besoins en ressources » */
  const handlePublished = (done) => {
    reload();
    nav(`/university/resources?tab=mine${done?.offerId ? `&focus=${done.offerId}` : ""}`);
  };

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {/* Composer */}
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3.5 p-4 sm:p-5">
              <Avatar name={uni.name} src={uni.logo_path} size={52} round="rounded-2xl" />
              <button type="button" disabled={!canWrite} onClick={() => setPublish({})}
                className="flex h-12 min-w-0 flex-1 items-center justify-between rounded-full bg-white/60 pl-5 pr-2 text-left text-[13.5px] font-medium text-slate-500 ring-1 ring-white/90 transition hover:bg-white hover:ring-[#16B8B1] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                <span className="truncate">Quelle ressource souhaitez-vous publier ?</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B3445] shadow-[0_6px_14px_-6px_rgba(22,184,177,.9)]"><Plus size={16} /></span>
              </button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-px border-t border-[#0B3445]/10 bg-[#0B3445]/10 dark:border-white/10 dark:bg-white/10">
              {TYPE_TILES.map((t) => (
                <button key={t.type} type="button" disabled={!canWrite} onClick={() => setPublish({ type: t.type })}
                  className="group flex items-center gap-3 bg-white/75 px-5 py-4 text-left transition hover:bg-white/90 disabled:opacity-60 dark:bg-white/[0.06] dark:hover:bg-white/10">
                  <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105", t.dark ? "bg-[#0B3445] text-white" : "bg-[#16B8B1]/12 text-[#0F9691]")}><t.icon size={18} /></span>
                  <span className="min-w-0"><span className="block text-[13px] font-bold tracking-tight text-[#0B3445] dark:text-white">{t.label}</span><span className="block truncate text-[11.5px] text-slate-400">{t.hint}</span></span>
                </button>
              ))}
            </div>
          </Card>

          {/* Indicateurs : bandeau compact */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-px overflow-hidden rounded-3xl bg-[#0B3445]/10 ring-1 ring-white/90 dark:bg-white/10 dark:ring-white/10">
            <Kpi label="Ressources publiées" value={k.resources_published ?? 0} hint="Visibles des entreprises" color="#16B8B1" onClick={() => nav("/university/resources?tab=mine")} />
            <Kpi label="Demandes à traiter" value={k.requests_pending ?? 0} hint="Entreprises intéressées" color="#F5B942" onClick={() => nav("/university/resources?tab=requests")} />
            <Kpi label="Étudiants vérifiés" value={k.students_verified ?? 0} hint={k.students_pending ? `${k.students_pending} en attente` : `${k.students_total ?? 0} référencés`} color="#3478E8" onClick={() => nav("/university?tab=profile&section=students")} />
            <Kpi label="Partenaires actifs" value={k.partners_active ?? 0} hint={`${k.conventions_open ?? 0} convention(s) en cours`} color="#526B83" onClick={() => nav("/university/collaborations?tab=partners")} />
          </div>

          {/* Suivi d'activité */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
              <div className="flex items-start gap-2.5">
                <span className="mt-1 h-4 w-1 rounded-full bg-[#16B8B1]" />
                <div>
                  <h3 className="text-[15px] font-bold tracking-tight text-[#0B3445] dark:text-white">Suivi de votre activité</h3>
                  <p className="text-[12px] text-slate-400">Cliquez sur une ligne pour ouvrir l'offre, la demande ou la convention.</p>
                </div>
              </div>
              <div role="tablist" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/60 p-1 [scrollbar-width:none] dark:bg-white/5">
                {FILTERS.map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}
                    className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition", filter === id ? "bg-white/75 text-[#0B3445] shadow-sm dark:bg-white/15 dark:text-white" : "text-[#0B3445]/60 hover:text-[#0B3445] dark:text-slate-400")}>{label}</button>
                ))}
              </div>
            </div>
            {feed.length === 0 ? (
              <Empty title="Aucune activité pour l'instant" text="Publiez votre première ressource : les entreprises partenaires seront notifiées automatiquement."
                action={canWrite && <Btn size="sm" onClick={() => setPublish({})}>Publier une ressource</Btn>} />
            ) : (
              <ul className="divide-y divide-[#0B3445]/10 border-t border-[#0B3445]/10 dark:divide-white/10 dark:border-white/10">
                {feed.map((a, i) => {
                  const K = KIND[a.kind] || KIND.resource;
                  const Icon = K.icon(a);
                  return (
                    <li key={`${a.kind}-${a.id ?? i}`}>
                      <Link to={K.to(a)} aria-label={`${K.cta} : ${a.title}`}
                        className="group flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-white/90 focus:outline-none focus-visible:bg-white/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16B8B1] sm:px-6 dark:hover:bg-white/5 dark:focus-visible:bg-white/5">
                        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105", K.tone)}><Icon size={18} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-bold text-[#0F9691]">{a.label}{a.sub && <span className="ml-1.5 font-medium text-slate-400">· {a.sub}</span>}</p>
                          <p className="truncate text-[13.5px] font-semibold text-[#0B3445] dark:text-white">{a.title}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Badge tone={K.tones[a.status] || "slate"}>{K.labels[a.status] || a.status}</Badge>
                          <p className="mt-1 text-[11px] text-slate-400">{timeAgo(a.at)}</p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-4">
          {comp && (
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <Ring value={comp.percent} size={72} />
                <div>
                  <p className="text-[14.5px] font-extrabold leading-snug tracking-tight text-[#0B3445] dark:text-white">{comp.percent === 100 ? "Fiche complète" : "Un profil qui inspire confiance"}</p>
                  <p className="text-[12px] text-slate-400">{comp.items.filter((i) => i.done).length} sur {comp.items.length} éléments</p>
                </div>
              </div>
              {comp.percent < 100 && (
                <ul className="mt-4 space-y-2 rounded-2xl bg-white/60 p-3.5 dark:bg-white/5">
                  {comp.items.filter((i) => !i.done).slice(0, 4).map((i) => <li key={i.key} className="flex items-center gap-2.5 text-[12.5px] font-medium text-[#0B3445]/60 dark:text-slate-300"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />{i.label}</li>)}
                </ul>
              )}
              <Link to="/university?tab=profile"><Btn variant="soft" className="mt-4 w-full">{comp.percent < 100 ? "Compléter mon profil" : "Voir mon profil"}</Btn></Link>
            </Card>
          )}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B3445] dark:text-white">Collaborateurs</h3>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691]"><Users size={16} /></span>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3.5 dark:bg-white/5">
              <span className="text-[13px] font-medium text-[#0B3445]/60 dark:text-slate-300">Membres de l'équipe</span>
              <span className="text-[18px] font-extrabold text-[#0B3445] dark:text-white">{k.team ?? 1}</span>
            </div>
            <Link to="/university?tab=profile&section=team"><Btn variant="ghost" className="mt-3 w-full">Gérer les accès</Btn></Link>
          </Card>
        </aside>
      </div>

      <PublishResourceModal open={publish !== null} preset={publish || {}} onClose={() => setPublish(null)} onPublished={handlePublished} />
    </div>
  );
}