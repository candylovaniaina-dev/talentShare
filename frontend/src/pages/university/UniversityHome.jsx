import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle, Building2, CalendarClock, CheckCircle2, ChevronRight, Clock, FileSignature, FileText,
  GraduationCap, Handshake, Inbox, Layers, Plus, Rocket, Target, UsersRound,
} from "lucide-react";
import {
  Avatar, Badge, Btn, Card, Donut, Empty, LABELS, Sparkline, Spinner, cx, convTone, partnerTone, reqTone,
  resTone, timeAgo, useFetch,
} from "./ui";
import PublishResourceModal from "./PublishResourceModal";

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
    to: (a) => (a.offer_id ? `/university/resources?tab=mine&focus=${a.offer_id}` : "/university/resources?tab=requests"),
    cta: "Voir la demande",
  },
  partnership: {
    icon: () => Handshake,
    tone: "text-[#16324F] bg-[#BBDFFF]/60",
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
const RANGES = [[30, "30 derniers jours"], [90, "90 derniers jours"], [0, "Depuis le début"]];

const KPI_TONE = {
  navy: { tile: "from-[#16324F] to-[#0B2235] text-white", line: "#16324F" },
  teal: { tile: "from-[#35E0D6] to-[#16B8B1] text-[#0B2235]", line: "#16B8B1" },
  sky: { tile: "from-[#BBDFFF] to-[#7FB8F0] text-[#16324F]", line: "#3478E8" },
  mint: { tile: "from-[#D9F5F3] to-[#A8EDE8] text-[#0F9691]", line: "#0F9691" },
};

const BAR_COLORS = ["#16B8B1", "#5EE0DA", "#A8EDE8", "#BBDFFF"];
const DAY = 86400000;

/* Nombre d'événements par tranche de temps (données réelles du suivi d'activité) */
function series(list, kind, days, points) {
  const out = Array(points).fill(0);
  const span = days * DAY, step = span / points, now = Date.now();
  list.forEach((a) => {
    if (kind && a.kind !== kind) return;
    const age = now - new Date(a.at).getTime();
    if (age < 0 || age >= span) return;
    out[points - 1 - Math.floor(age / step)] += 1;
  });
  return out;
}
const within = (a, days) => days === 0 || Date.now() - new Date(a.at).getTime() <= days * DAY;
const sum = (arr) => arr.reduce((n, v) => n + v, 0);

/* Illustration de la bannière : toque, diplôme et livres (sans robot) */
function HeroArt() {
  return (
    <svg viewBox="0 0 190 130" className="h-[118px] w-[172px]" aria-hidden="true">
      <ellipse cx="95" cy="118" rx="70" ry="8" fill="#0B2235" opacity=".08" />
      {/* livres */}
      <rect x="28" y="92" width="104" height="14" rx="4" fill="#16324F" />
      <rect x="28" y="92" width="104" height="5" rx="2.5" fill="#1F4E8C" opacity=".55" />
      <rect x="38" y="78" width="88" height="14" rx="4" fill="#16B8B1" />
      <rect x="38" y="78" width="88" height="5" rx="2.5" fill="#5EE0DA" opacity=".7" />
      {/* diplôme */}
      <g transform="rotate(-8 140 80)">
        <rect x="108" y="66" width="62" height="20" rx="10" fill="#fff" stroke="#BBDFFF" strokeWidth="2" />
        <rect x="150" y="62" width="9" height="28" rx="3" fill="#16B8B1" />
        <path d="M154 88l-4 12 4-3 4 3-4-12z" fill="#0F9691" />
      </g>
      {/* toque */}
      <path d="M52 52v16c0 9 26 15 43 15s43-6 43-15V52l-43 16z" fill="#16324F" />
      <polygon points="95,18 156,40 95,62 34,40" fill="#0B2235" />
      <polygon points="95,18 156,40 95,46 34,40" fill="#fff" opacity=".12" />
      <path d="M150 42v26" stroke="#16B8B1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="150" cy="72" r="5" fill="#16B8B1" />
    </svg>
  );
}

/* Indicateur compact et cliquable */
function Kpi({ icon: Icon, tone = "teal", label, value, hint, spark, progress, onClick }) {
  const t = KPI_TONE[tone];
  return (
    <button type="button" onClick={onClick}
      className="ts-lift group rounded-3xl border border-white/90 bg-white/70 p-4 text-left shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_22px_48px_-30px_rgba(11,52,69,.34)] backdrop-blur-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:border-white/10 dark:bg-white/[0.06]">
      <div className="flex items-center gap-3">
        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-sm", t.tile)}><Icon size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[26px] font-bold leading-none tracking-tight text-[#0B2235] dark:text-white">{value}</p>
          <p className="mt-1.5 truncate text-[12px] font-semibold text-[#0B2235]/60 dark:text-slate-300">{label}</p>
        </div>
        <ChevronRight size={15} className="shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
      </div>
      <div className="mt-3.5 flex items-end justify-between gap-3">
        <p className="min-w-0 truncate text-[11.5px] font-medium text-slate-400">{hint}</p>
        {spark && sum(spark) > 0 && <Sparkline data={spark} color={t.line} width={84} height={30} />}
        {progress != null && (
          <span className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-[#0B2235]/10 dark:bg-white/10">
            <span className="block h-full rounded-full bg-gradient-to-r from-[#5EE0DA] to-[#16B8B1]" style={{ width: `${Math.min(progress, 100)}%` }} />
          </span>
        )}
      </div>
    </button>
  );
}

export default function UniversityHome({ me }) {
  const nav = useNavigate();
  const canWrite = ["owner", "admin", "internship_office"].includes(me.role);
  const { data, loading, reload } = useFetch("/university/overview");
  const students = useFetch("/university/students", { per_page: 100 });
  const partners = useFetch("/university/partnerships", { status: "active" });
  const [publish, setPublish] = useState(null); // null | preset
  const [filter, setFilter] = useState("all");
  const [range, setRange] = useState(30);
  const [more, setMore] = useState(false);

  const k = data?.kpis || {};
  const comp = data?.completeness;
  const activity = data?.activity || [];

  /* ---------- Données dérivées (toutes réelles) ---------- */
  const reqSpark = useMemo(() => series(activity, "request", 30, 10), [activity]);
  const resSpark = useMemo(() => series(activity, "resource", 30, 10), [activity]);
  const convSpark = useMemo(() => series(activity, "convention", 30, 10), [activity]);
  const requestsMonth = sum(reqSpark);

  const perf = useMemo(() => {
    const c = { accepted: 0, declined: 0, pending: 0 };
    activity.filter((a) => a.kind === "request" && within(a, range)).forEach((a) => { if (c[a.status] !== undefined) c[a.status] += 1; });
    const total = c.accepted + c.declined + c.pending;
    return { ...c, total, rate: total ? Math.round(((c.accepted + c.declined) / total) * 100) : null };
  }, [activity, range]);

  const filieres = useMemo(() => {
    const rows = students.data?.data || [];
    const m = {};
    rows.forEach((s) => { const key = s.program?.name || "Sans filière"; m[key] = (m[key] || 0) + 1; });
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 3);
    const rest = sorted.slice(3).reduce((n, [, v]) => n + v, 0);
    if (rest) top.push(["Autres", rest]);
    return top.map(([name, count]) => ({ name, count, pct: rows.length ? Math.round((count / rows.length) * 100) : 0 }));
  }, [students.data]);

  const pendingReqs = useMemo(() => activity.filter((a) => a.kind === "request" && a.status === "pending").slice(0, 3), [activity]);
  const myResources = useMemo(() => {
    const seen = new Set();
    return activity.filter((a) => a.kind === "resource" && !seen.has(a.id) && seen.add(a.id)).slice(0, 3);
  }, [activity]);
  const partnerList = (partners.data?.partnerships || []).filter((p) => p.status === "active");

  if (loading && !data) return <Spinner />;

  const alerts = [
    k.requests_pending > 0 && { dot: "bg-amber-400", text: `Répondre à ${k.requests_pending} demande${k.requests_pending > 1 ? "s" : ""} d'entreprise`, sub: "Une entreprise attend votre réponse", to: "/university/resources?tab=requests", cta: "Voir les demandes" },
    k.students_pending > 0 && { dot: "bg-[#3478E8]", text: `Vérifier ${k.students_pending} étudiant${k.students_pending > 1 ? "s" : ""}`, sub: "Certifiez leur statut pour les proposer", to: "/university?tab=profile&section=students", cta: "Vérifier" },
    comp && comp.percent < 100 && { dot: "bg-[#16B8B1]", text: `Compléter la fiche (${comp.percent} %)`, sub: "Un profil complet inspire confiance", to: "/university?tab=profile", cta: "Compléter" },
    (k.resources_published ?? 0) === 0 && { dot: "bg-slate-400", text: "Publier votre première ressource", sub: "Proposez vos étudiants aux entreprises", onClick: () => setPublish({}), cta: "Publier" },
  ].filter(Boolean);
  const nextAction = alerts[0];
  const otherAlerts = alerts.slice(1);

  const feed = activity.filter((a) => filter === "all" || a.kind === filter);
  const shown = more ? feed : feed.slice(0, 5);
  const maxPct = Math.max(1, ...filieres.map((f) => f.pct));

  /* Après publication : on recharge les chiffres puis, sauf si l'on reste ici, on ouvre la ressource */
  const handlePublished = (done) => {
    reload();
    if (done?.stay) return;
    nav(`/university/resources?tab=mine${done?.offerId ? `&focus=${done.offerId}` : ""}`);
  };

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="space-y-4">
        {/* ============ Bannière ============ */}
        <section className="relative overflow-hidden rounded-[28px] border border-white/90 bg-gradient-to-br from-[#EAF5FC] via-[#D9F5F3] to-[#BBDFFF]/80 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_26px_56px_-32px_rgba(11,52,69,.4)] dark:border-white/10 dark:from-[#0F2F44] dark:via-[#0B3445] dark:to-[#12294D]">
          <span aria-hidden="true" className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/70 blur-3xl dark:bg-[#16B8B1]/15" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-56 w-72 rounded-full bg-[#16B8B1]/20 blur-3xl" />
          <div className="relative grid items-center gap-5 p-5 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <div className="hidden sm:block"><HeroArt /></div>
            <div className="min-w-0">
              <h2 className="text-[22px] font-bold leading-tight tracking-tight text-[#0B2235] sm:text-[26px] dark:text-white">Connectez vos talents aux opportunités</h2>
              <p className="mt-1.5 max-w-xl text-[13.5px] font-medium leading-relaxed text-[#0B2235]/65 dark:text-slate-300">
                Publiez vos ressources et développez vos collaborations avec les entreprises partenaires.
              </p>
              
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-white/90 bg-white/65 px-4 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]">
              <div>
                <p className="text-[26px] font-bold leading-none tracking-tight text-[#0B2235] dark:text-white">{requestsMonth}</p>
                <p className="mt-1.5 text-[12px] font-medium text-[#0B2235]/60 dark:text-slate-300">demande{requestsMonth > 1 ? "s" : ""} reçue{requestsMonth > 1 ? "s" : ""}<br />ces 30 derniers jours</p>
              </div>
              {requestsMonth > 0 ? <Sparkline data={reqSpark} width={120} height={46} /> : <span className="h-px w-24 border-t-2 border-dashed border-[#16B8B1]/40" />}
            </div>
          </div>
        </section>

        {/* ============ Indicateurs ============ */}
        <div className="ts-stagger grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
          <Kpi icon={UsersRound} tone="navy" label="Étudiants référencés" value={k.students_total ?? 0}
            hint={`${k.students_verified ?? 0} vérifié${(k.students_verified ?? 0) > 1 ? "s" : ""}${k.students_pending ? ` · ${k.students_pending} en attente` : ""}`}
            progress={k.students_total ? Math.round(((k.students_verified ?? 0) / k.students_total) * 100) : 0}
            onClick={() => nav("/university?tab=profile&section=students")} />
          <Kpi icon={FileText} tone="teal" label="Ressources publiées" value={k.resources_published ?? 0}
            hint="Visibles des entreprises" spark={resSpark}
            onClick={() => nav("/university/resources?tab=mine")} />
          <Kpi icon={Inbox} tone="sky" label="Demandes à traiter" value={k.requests_pending ?? 0}
            hint={k.requests_pending ? "Une réponse est attendue" : "Aucune demande en attente"} spark={reqSpark}
            onClick={() => nav("/university/resources?tab=requests")} />
          <Kpi icon={Handshake} tone="mint" label="Partenaires actifs" value={k.partners_active ?? 0}
            hint={`${k.conventions_open ?? 0} convention${(k.conventions_open ?? 0) > 1 ? "s" : ""} en cours`} spark={convSpark}
            onClick={() => nav("/university/collaborations?tab=partners")} />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
          {/* ============ Colonne principale ============ */}
          <div className="min-w-0 space-y-4">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              {/* Activité récente */}
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
                  <h3 className="flex items-center gap-2 text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16B8B1] shadow-[0_0_0_4px_rgba(22,184,177,.18)]" />Activité récente
                  </h3>
                  {feed.length > 5 && (
                    <button type="button" onClick={() => setMore((v) => !v)} className="text-[12px] font-semibold text-[#0F9691] hover:underline">
                      {more ? "Voir moins" : "Voir tout"}
                    </button>
                  )}
                </div>
                <div role="tablist" className="mx-5 mb-2 flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/60 p-1 [scrollbar-width:none] dark:bg-white/5">
                  {FILTERS.map(([id, label]) => (
                    <button key={id} role="tab" aria-selected={filter === id} onClick={() => { setFilter(id); setMore(false); }}
                      className={cx("shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition", filter === id ? "bg-white text-[#0B2235] shadow-sm dark:bg-white/15 dark:text-white" : "text-[#0B2235]/55 hover:text-[#0B2235] dark:text-slate-400")}>{label}</button>
                  ))}
                </div>
                {shown.length === 0 ? (
                  <Empty compact title="Aucune activité pour l'instant" text="Publiez votre première ressource : les entreprises partenaires seront notifiées automatiquement."
                    action={canWrite && <Btn size="sm" onClick={() => setPublish({})}>Publier une ressource</Btn>} />
                ) : (
                  <ul className="ts-timeline relative px-2 pb-3">
                    {shown.map((a, i) => {
                      const K = KIND[a.kind] || KIND.resource;
                      const Icon = K.icon(a);
                      return (
                        <li key={`${a.kind}-${a.id ?? i}`}>
                          <Link to={K.to(a)} aria-label={`${K.cta} : ${a.title}`}
                            className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:hover:bg-white/5">
                            <span className={cx("relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white/80 dark:ring-[#0B2234]/60", K.tone)}><Icon size={17} /></span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-semibold text-[#0B2235] dark:text-white">{a.title}</p>
                              <p className="truncate text-[11.5px] text-slate-400">{a.label}{a.sub ? ` · ${a.sub}` : ""}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <Badge tone={K.tones[a.status] || "slate"}>{K.labels[a.status] || a.status}</Badge>
                              <p className="mt-1 text-[11px] text-slate-400">{timeAgo(a.at)}</p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              {/* Performance des demandes */}
              <Card className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">Réponses aux demandes</h3>
                  <select value={range} onChange={(e) => setRange(Number(e.target.value))} aria-label="Période"
                    className="rounded-full border border-[#DCEAF2] bg-white/80 px-3 py-1.5 text-[11.5px] font-semibold text-[#16324F] dark:border-white/10 dark:bg-white/10 dark:text-white">
                    {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                {perf.total === 0 ? (
                  <Empty compact icon={Inbox} title="Aucune demande sur la période" text="Les réponses acceptées, refusées et en attente apparaîtront ici." />
                ) : (
                  <>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-5">
                      <Donut size={150} stroke={18} segments={[
                        { value: perf.accepted, color: "#16B8B1" },
                        { value: perf.declined, color: "#F0828E" },
                        { value: perf.pending, color: "#F5B942" },
                      ]}>
                        <span className="text-[26px] font-bold leading-none tracking-tight text-[#0B2235] dark:text-white">{perf.rate}%</span>
                        <span className="mt-1 text-[11px] font-medium text-slate-400">Taux de réponse</span>
                      </Donut>
                      <ul className="space-y-2.5 text-[12.5px]">
                        {[["Acceptées", perf.accepted, "#16B8B1"], ["Refusées", perf.declined, "#F0828E"], ["En attente", perf.pending, "#F5B942"]].map(([l, v, c]) => (
                          <li key={l} className="flex items-center gap-2.5">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                            <span className="w-20 font-medium text-[#0B2235]/70 dark:text-slate-300">{l}</span>
                            <span className="font-bold text-[#0B2235] dark:text-white">{Math.round((v / perf.total) * 100)} %</span>
                            <span className="text-[11px] text-slate-400">({v})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="mt-4 rounded-2xl bg-[#16B8B1]/10 px-4 py-3 text-[12.5px] font-medium leading-relaxed text-[#0B2235]/70 dark:text-slate-300">
                      {perf.pending > 0
                        ? `${perf.pending} demande${perf.pending > 1 ? "s" : ""} sur ${perf.total} attend${perf.pending > 1 ? "ent" : ""} encore votre réponse.`
                        : `Vous avez répondu à toutes les demandes de la période (${perf.total}).`}
                    </p>
                  </>
                )}
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* Répartition par filière */}
              <Card className="p-5">
                <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">Répartition par filière</h3>
                <p className="text-[11.5px] text-slate-400">Parmi vos étudiants référencés</p>
                {filieres.length === 0 ? (
                  <Empty compact icon={GraduationCap} title="Aucun étudiant référencé" text="La répartition apparaîtra dès l'ajout de vos étudiants." />
                ) : (
                  <div className="mt-4 flex h-44 items-end justify-around gap-3">
                    {filieres.map((f, i) => (
                      <div key={f.name} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-[12px] font-bold text-[#0B2235] dark:text-white">{f.pct}%</span>
                        <span className="ts-bar w-full max-w-[56px] rounded-t-xl" style={{ height: `${Math.max((f.pct / maxPct) * 100, 8) * 0.72}%`, background: `linear-gradient(180deg, ${BAR_COLORS[i % 4]}, ${BAR_COLORS[i % 4]}99)`, animationDelay: `${i * 0.08}s` }} />
                        <span className="w-full truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400" title={f.name}>{f.name}</span>
                        <span className="text-[10.5px] text-slate-400">{f.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Demandes en attente */}
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
                  <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">Demandes en attente</h3>
                  <Link to="/university/resources?tab=requests" className="text-[12px] font-semibold text-[#0F9691] hover:underline">Voir tout</Link>
                </div>
                {pendingReqs.length === 0 ? (
                  <p className="flex items-center gap-2 px-5 pb-6 pt-2 text-[12.5px] text-[#7890A8]"><CheckCircle2 size={15} className="text-[#16B8B1]" />Aucune demande en attente.</p>
                ) : (
                  <ul className="divide-y divide-[#0B2235]/10 border-t border-[#0B2235]/10 dark:divide-white/10 dark:border-white/10">
                    {pendingReqs.map((a, i) => (
                      <li key={`${a.id ?? i}`}>
                        <Link to={KIND.request.to(a)} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-white/80 dark:hover:bg-white/5">
                          <Avatar name={a.sub || a.label || "Entreprise"} size={38} round="rounded-xl" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[#0B2235] dark:text-white">{a.title}</p>
                            <p className="truncate text-[11.5px] text-slate-400">{a.sub || a.label}</p>
                          </div>
                          <Badge tone="amber">En attente</Badge>
                          <ChevronRight size={15} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>

          {/* ============ Colonne latérale ============ */}
          <aside className="min-w-0 space-y-4">
            {/* Prochaine action */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16B8B1] to-[#0F9691] p-5 text-white shadow-[0_26px_50px_-28px_rgba(15,150,145,.9)]">
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
              <div className="relative flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">{nextAction ? <Clock size={17} /> : <CheckCircle2 size={17} />}</span>
                <p className="text-[13px] font-semibold text-white/90">Prochaine action</p>
              </div>
              {nextAction ? (
                <>
                  <p className="relative mt-3 text-[16px] font-bold leading-snug">{nextAction.text}</p>
                  <p className="relative mt-1 text-[12px] text-white/75">{nextAction.sub}</p>
                  {nextAction.to
                    ? <Link to={nextAction.to} className="relative mt-4 block"><Btn variant="light" className="w-full">{nextAction.cta}</Btn></Link>
                    : <Btn variant="light" className="relative mt-4 w-full" onClick={nextAction.onClick} disabled={!canWrite}>{nextAction.cta}</Btn>}
                  {otherAlerts.length > 0 && (
                    <ul className="relative mt-4 space-y-2 border-t border-white/20 pt-3">
                      {otherAlerts.map((a) => (
                        <li key={a.text} className="flex items-center gap-2 text-[12px] text-white/85">
                          <AlertCircle size={13} className="shrink-0" />
                          <span className="min-w-0 flex-1 truncate">{a.text}</span>
                          {a.to ? <Link to={a.to} className="shrink-0 font-semibold underline-offset-2 hover:underline">{a.cta}</Link>
                            : <button type="button" onClick={a.onClick} disabled={!canWrite} className="shrink-0 font-semibold underline-offset-2 hover:underline disabled:opacity-60">{a.cta}</button>}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  <p className="relative mt-3 text-[16px] font-bold leading-snug">Tout est à jour</p>
                  <p className="relative mt-1 text-[12px] text-white/75">Aucune action en attente. Proposez de nouveaux talents aux entreprises.</p>
                  <Btn variant="light" className="relative mt-4 w-full" onClick={() => setPublish({})} disabled={!canWrite}>Publier une ressource</Btn>
                </>
              )}
            </section>

            {/* Vos ressources */}
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
                <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">Vos ressources</h3>
                <Link to="/university/resources?tab=mine" className="text-[12px] font-semibold text-[#0F9691] hover:underline">Voir tout</Link>
              </div>
              {myResources.length === 0 ? (
                <p className="px-5 pb-5 text-[12.5px] text-[#7890A8]">Aucune ressource publiée pour l'instant.</p>
              ) : (
                <ul className="divide-y divide-[#0B2235]/10 border-t border-[#0B2235]/10 dark:divide-white/10 dark:border-white/10">
                  {myResources.map((a) => {
                    const Icon = KIND.resource.icon(a);
                    return (
                      <li key={a.id}>
                        <Link to={KIND.resource.to(a)} className="flex items-center gap-3 px-5 py-3 transition hover:bg-white/80 dark:hover:bg-white/5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691]"><Icon size={16} /></span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[#0B2235] dark:text-white">{a.title}</p>
                            {a.sub && <p className="truncate text-[11.5px] text-slate-400">{a.sub}</p>}
                          </div>
                          <Badge tone={resTone[a.status] || "slate"}>{LABELS.resStatus[a.status] || a.status}</Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Partenaires clés */}
            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[14.5px] font-bold tracking-tight text-[#0B2235] dark:text-white">Partenaires clés</h3>
                <Link to="/university/collaborations?tab=partners" className="text-[12px] font-semibold text-[#0F9691] hover:underline">Voir tout</Link>
              </div>
              {partnerList.length === 0 ? (
                <p className="mt-3 text-[12.5px] text-[#7890A8]">Aucun partenaire actif pour l'instant.</p>
              ) : (
                <div className="mt-4 flex items-center">
                  {partnerList.slice(0, 5).map((p, i) => (
                    <span key={p.company?.id ?? i} title={p.company?.name} className={cx("rounded-full ring-2 ring-white dark:ring-[#0B2234]", i > 0 && "-ml-2")}>
                      <Avatar name={p.company?.name || "?"} src={p.company?.logo_path} size={40} round="rounded-full" />
                    </span>
                  ))}
                  {partnerList.length > 5 && (
                    <span className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#D9F5F3] text-[12px] font-bold text-[#0F9691] ring-2 ring-white dark:bg-white/10 dark:ring-[#0B2234]">+{partnerList.length - 5}</span>
                  )}
                </div>
              )}
              {k.team != null && (
                <Link to="/university?tab=profile&section=team" className="mt-4 flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3 text-[12.5px] font-medium text-[#0B2235]/65 transition hover:bg-white/90 dark:bg-white/5 dark:text-slate-300">
                  <span>Membres de l'équipe</span>
                  <span className="text-[15px] font-bold text-[#0B2235] dark:text-white">{k.team}</span>
                </Link>
              )}
            </Card>
          </aside>
        </div>
      </div>

      <PublishResourceModal open={publish !== null} preset={publish || {}} onClose={() => setPublish(null)} onPublished={handlePublished} />
    </div>
  );
}