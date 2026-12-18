import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Avatar, Badge, Btn, Card, Empty, LABELS, PageHead, Spinner, fmtDate, placeTone, useFetch, verifTone } from "./ui";
import ReportPanel from "./ReportPanel";

const FONT = "'Plus Jakarta Sans', sans-serif";

const PIE = { searching: "#94A3B8", internship: "#3478E8", employed: "#16B8B1", continuing: "#F5B942", unavailable: "#CBD5E1" };

const tipStyle = { borderRadius: 14, border: "none", boxShadow: "0 12px 32px rgba(11,31,51,.18)", fontSize: 12, fontFamily: FONT };
const axisTick = { fontSize: 11, fill: "#8A9BB0", fontFamily: FONT };

function Gauge({ value }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="currentColor" strokeWidth="9" className="text-[#0B2235]/10 dark:text-white/10" />
        <circle cx="65" cy="65" r={r} fill="none" stroke="#16B8B1" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[26px] font-extrabold tracking-tight text-[#0B2235] dark:text-white">{value}%</span>
        <span className="text-[11px] font-medium text-slate-400">placés</span>
      </div>
    </div>
  );
}

/* Titre de bloc : sobre, avec un repère coloré */
function BlockTitle({ title, sub, action }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-1 h-4 w-1 rounded-full bg-[#16B8B1]" />
        <div>
          <h3 className="text-[14.5px] font-bold leading-tight tracking-tight text-[#0B2235] dark:text-white">{title}</h3>
          {sub && <p className="mt-0.5 text-[12px] text-slate-400">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* Bandeau d'indicateurs compact : les cellules se répartissent automatiquement selon la largeur */
function KpiStrip({ items }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-px overflow-hidden rounded-3xl bg-[#0B2235]/10 ring-1 ring-white/90 dark:bg-white/10 dark:ring-white/10">
      {items.map((i) => (
        <div key={i.label} className="bg-white/75 px-5 py-4 dark:bg-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: i.color }} />
            <p className="truncate text-[12px] font-semibold text-[#0B2235]/60 dark:text-slate-300">{i.label}</p>
          </div>
          <p className="mt-1.5 text-[22px] font-extrabold leading-none tracking-tight text-[#0B2235] dark:text-white">{i.value}</p>
          <p className="mt-1.5 truncate text-[11.5px] text-slate-400">{i.hint}</p>
        </div>
      ))}
    </div>
  );
}

function PersonRow({ s, subtitle, right }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-white/90 dark:hover:bg-white/5">
      <Avatar name={s.full_name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[#0B2235] dark:text-white">{s.full_name}</p>
        <p className="truncate text-[11.5px] text-slate-400">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

export default function UniversityDashboard() {
  const nav = useNavigate();
  const { data, loading, error } = useFetch("/university/dashboard");

  if (loading) return <Spinner />;
  if (error || !data) return <Card><Empty title="Impossible de charger le tableau de bord" text={error} /></Card>;

  const k = data.kpis;
  const pie = (data.placement || []).map((p) => ({ name: LABELS.placement[p.status] || p.status, value: Number(p.value), key: p.status }));

  const kpis = [
    { label: "Étudiants référencés", value: k.students_total, hint: `${k.students_verified} vérifiés`, color: "#16B8B1" },
    { label: "Taux de placement", value: `${k.placement_rate}%`, hint: `${k.internships} en stage · ${k.employed} en emploi`, color: "#3478E8" },
    { label: "Entreprises partenaires", value: k.partners_active, hint: k.partners_pending ? `${k.partners_pending} invitation(s) en attente` : "Aucune invitation en attente", color: "#526B83" },
    { label: "Offres diffusées", value: k.opportunities, hint: `${k.conventions_open} convention(s) à finaliser`, color: "#F5B942" },
    { label: "Candidatures envoyées", value: k.applications_sent ?? 0, hint: "par vos étudiants vérifiés", color: "#3478E8" },
    { label: "Missions et stages en cours", value: k.missions_active ?? 0, hint: "planifiés, en essai ou actifs", color: "#16B8B1" },
    { label: "Missions terminées", value: k.missions_completed ?? 0, hint: "expériences achevées", color: "#526B83" },
  ];

  return (
    <div className="space-y-4" style={{ fontFamily: FONT }}>

      {k.students_pending > 0 && (
        <Link to="/university?tab=profile&section=students&verification_status=pending" className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-5 py-3.5 ring-1 ring-amber-200 transition hover:bg-amber-100/70 dark:bg-amber-400/10 dark:ring-amber-400/20">
          <span className="flex items-center gap-3 text-[13px] font-semibold text-amber-800 dark:text-amber-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
            {k.students_pending} demande{k.students_pending > 1 ? "s" : ""} de rattachement à vérifier
          </span>
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[12px] font-bold text-amber-700 dark:text-amber-300">Traiter</span>
        </Link>
      )}

      <KpiStrip items={kpis} />
      <ReportPanel />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <BlockTitle title="Évolution sur 12 mois" sub="Nouveaux étudiants et placements" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16B8B1" stopOpacity={0.35} /><stop offset="100%" stopColor="#16B8B1" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3478E8" stopOpacity={0.3} /><stop offset="100%" stopColor="#3478E8" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11,52,69,0.10)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={axisTick} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                <Tooltip contentStyle={tipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12, fontFamily: FONT }} />
                <Area type="monotone" name="Étudiants" dataKey="students" stroke="#16B8B1" strokeWidth={2.5} fill="url(#gS)" />
                <Area type="monotone" name="Placements" dataKey="placements" stroke="#3478E8" strokeWidth={2.5} fill="url(#gP)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <BlockTitle title="Insertion professionnelle" sub="Étudiants vérifiés" />
          {pie.length === 0 ? (
            <Empty title="Pas encore de données" text="Ajoutez des étudiants pour suivre leur insertion." />
          ) : (
            <div className="flex flex-1 flex-col items-center gap-4">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} dataKey="value" innerRadius={44} outerRadius={66} paddingAngle={3} cornerRadius={4} stroke="none">
                      {pie.map((p) => <Cell key={p.key} fill={PIE[p.key] || "#94A3B8"} />)}
                    </Pie>
                    <Tooltip contentStyle={tipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="grid w-full grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-x-4 gap-y-2 text-[12px]">
                {pie.map((p) => (
                  <li key={p.key} className="flex items-center gap-2 text-[#0B2235]/60 dark:text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE[p.key] || "#94A3B8" }} />
                    <span className="truncate">{p.name}</span><span className="ml-auto font-bold text-[#0B2235] dark:text-white">{p.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <BlockTitle title="Étudiants et placements par filière" />
          <div className="h-60">
            {data.by_program?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.by_program} margin={{ left: -20, right: 8 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(11,52,69,0.10)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axisTick} interval={0} tickFormatter={(v) => (v.length > 12 ? v.slice(0, 11) + "…" : v)} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                  <Tooltip contentStyle={tipStyle} cursor={{ fill: "rgba(22,184,177,.06)" }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, fontFamily: FONT }} />
                  <Bar name="Étudiants" dataKey="students" fill="#0B2235" radius={[8, 8, 0, 0]} maxBarSize={26} />
                  <Bar name="Placés" dataKey="placed" fill="#16B8B1" radius={[8, 8, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty title="Aucune filière renseignée" text="Créez vos filières pour analyser l'insertion par formation." action={<Btn size="sm" onClick={() => nav("/university?tab=profile&section=academic")}>Configurer l'offre académique</Btn>} />}
          </div>
        </Card>

        <Card className="flex flex-col items-center p-5 sm:p-6">
          <div className="w-full"><BlockTitle title="Taux de placement" /></div>
          <div className="mb-4"><Gauge value={k.placement_rate} /></div>
          <div className="w-full">
            <p className="mb-2 text-[12px] font-semibold text-[#0B2235]/60 dark:text-slate-400">Entreprises qui recrutent le plus</p>
            {data.top_companies?.length ? data.top_companies.map((c) => (
              <div key={c.name} className="flex items-center justify-between gap-3 border-t border-[#0B2235]/10 py-2.5 text-[12.5px] first:border-0 dark:border-white/10">
                <span className="truncate font-medium text-[#0B2235] dark:text-white">{c.name}</span>
                <Badge tone="teal">{c.value}</Badge>
              </div>
            )) : <p className="text-[12px] text-slate-400">Renseignez les placements pour voir le classement.</p>}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <BlockTitle title="À vérifier" action={<Link to="/university?tab=profile&section=students&verification_status=pending" className="rounded-full bg-[#16B8B1]/10 px-3 py-1 text-[12px] font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20">Tout voir</Link>} />
          {data.pending_students?.length ? data.pending_students.map((s) => (
            <PersonRow key={s.id} s={s} subtitle={s.program?.name || s.email} right={<span className="text-[11px] font-medium text-slate-400">{fmtDate(s.created_at)}</span>} />
          )) : <p className="py-8 text-center text-[12.5px] text-slate-400">Aucune demande en attente.</p>}
        </Card>

        <Card className="p-5 sm:p-6">
          <BlockTitle title="Derniers étudiants" action={<Link to="/university?tab=profile&section=students" className="rounded-full bg-[#16B8B1]/10 px-3 py-1 text-[12px] font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20">Tout voir</Link>} />
          {data.recent_students?.length ? data.recent_students.map((s) => (
            <PersonRow key={s.id} s={s} subtitle={s.program?.name || "Sans filière"} right={
              <div className="flex flex-wrap justify-end gap-1.5">
                <Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge>
                <Badge tone={placeTone[s.placement_status]}>{LABELS.placement[s.placement_status]}</Badge>
              </div>
            } />
          )) : <p className="py-8 text-center text-[12.5px] text-slate-400">Aucun étudiant référencé pour l'instant.</p>}
        </Card>
      </div>
    </div>
  );
}