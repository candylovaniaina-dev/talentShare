import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { card, SectionHeader, StatTile,} from "./shared";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
const fmt = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

function Delta({ delta }) {
  if (!delta) {
    return <span className="inline-flex items-center gap-1 text-[11px] text-slate-400"><Minus size={11} /> stable</span>;
  }
  const up = delta > 0;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${up ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-amber-600 dark:text-amber-500"}`}>
      {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {up ? "+" : ""}{delta} vs sem. dernière
    </span>
  );
}

function Goals({ goals }) {
  return (
    <ul className="space-y-4">
      {goals.map((g) => {
        const pct = Math.min(100, Math.round((g.value / g.target) * 100));
        const done = pct >= 100;
        return (
          <li key={g.key}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className={`font-semibold ${done ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-700 dark:text-slate-200"}`}>{g.label}</span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400">{g.value}{g.unit || ""} / {g.target}{g.unit || ""}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
              <div className={`h-full rounded-full transition-all duration-700 ${done ? "bg-[#16B8B1]" : "bg-[#3478E8]/70 dark:bg-[#16B8B1]/50"}`} style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Funnel({ funnel }) {
  const max = Math.max(funnel[0].value, 1);
  return (
    <ul className="space-y-4">
      {funnel.map((f, i) => {
        const pct = Math.round((f.value / max) * 100);
        return (
          <li key={f.key}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">{f.label}</span>
              <span className="tabular-nums font-semibold text-[#0B3445] dark:text-white">{f.value}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#16B8B1] to-[#0F9691]"
                style={{ width: `${f.value ? Math.max(pct, 4) : 0}%`, opacity: 1 - i * 0.12 }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function WeekBars({ series }) {
  const { labels, applications, interviews } = series;
  const max = Math.max(4, ...applications, ...interviews);
  const W = 900, H = 200, pad = 12, base = 170;
  const slot = (W - pad * 2) / labels.length;
  const bw = Math.min(24, slot / 3);
  const h = (v) => (v / max) * (base - 16);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Activité sur 8 semaines">
      {[0.33, 0.66].map((r) => (
        <line key={r} x1={pad} x2={W - pad} y1={base - (base - 16) * r} y2={base - (base - 16) * r} stroke="currentColor" strokeDasharray="4 6" className="text-[#0B3445]/10 dark:text-white/5" />
      ))}
      <line x1={pad} x2={W - pad} y1={base} y2={base} stroke="currentColor" className="text-[#0B3445]/15 dark:text-white/10" />
      {labels.map((d, i) => {
        const cx = pad + slot * i + slot / 2;
        return (
          <g key={i}>
            <rect x={cx - bw - 2} y={base - h(applications[i])} width={bw} height={h(applications[i])} rx="5" fill="#16B8B1" opacity="0.9">
              <title>{`Candidatures : ${applications[i]}`}</title>
            </rect>
            <rect x={cx + 2} y={base - h(interviews[i])} width={bw} height={h(interviews[i])} rx="5" fill="#5B9BFF" opacity="0.9">
              <title>{`Entretiens : ${interviews[i]}`}</title>
            </rect>
            <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" className="fill-slate-400">
              {d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function WeeklyReport({ report, compact = false }) {
  const { metrics, goals, summary, funnel, series, responseRate } = report;

  return (
    <div className={`${FONT} w-full space-y-4`}>
      <section className={`${card} p-5 sm:p-6`}>
       <SectionHeader
  eyebrow="Rapport hebdomadaire"
  title={`Semaine du ${fmt(report.weekStart)} au ${fmt(report.weekEnd)}`}
  subtitle="Mis à jour automatiquement"
/>
<p className="max-w-3xl text-sm font-medium leading-7 text-slate-700 dark:text-white">{summary}</p>

        <div className="mt-5 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
          {metrics.map((m) => (
            <div key={m.key} className="rounded-2xl bg-white/55 p-4 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
              <p className="text-xl font-semibold tabular-nums text-[#0B3445] dark:text-white">{m.value}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{m.label}</p>
              <div className="mt-1.5"><Delta delta={m.delta} /></div>
            </div>
          ))}
        </div>
      </section>

      <div className={`grid gap-4 ${compact ? "" : "lg:grid-cols-2"}`}>
        <section className={`${card} p-5 sm:p-6`}>
          <h3 className="text-sm font-semibold text-[#0B3445] dark:text-white">Objectifs de la semaine</h3>
          <p className="mb-4 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Ils se mettent à jour automatiquement.</p>
          <Goals goals={goals} />
        </section>

        {!compact && (
          <section className={`${card} p-5 sm:p-6`}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#0B3445] dark:text-white">Parcours de vos candidatures</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">De l'envoi à l'acceptation.</p>
              </div>
              {responseRate !== null && (
                <span className="rounded-full bg-[#16B8B1]/10 px-3 py-1 text-[11px] font-semibold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
                  {responseRate} % de réponse
                </span>
              )}
            </div>
            {funnel[0].value === 0 ? (
              <p className="rounded-2xl bg-white/55 p-6 text-center text-xs text-slate-500 dark:bg-white/5 dark:text-slate-400">
                Envoyez votre première candidature pour voir votre parcours.
              </p>
            ) : (
              <Funnel funnel={funnel} />
            )}
          </section>
        )}
      </div>

      {!compact && (
        <section className={`${card} p-5 sm:p-6`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#0B3445] dark:text-white">Activité sur 8 semaines</h3>
            <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#16B8B1]" /> Candidatures</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#3478E8] dark:bg-slate-400" /> Entretiens</span>
            </div>
          </div>
          <WeekBars series={series} />
        </section>
      )}
    </div>
  );
}

export function GoalsMini({ goals }) {
  return <div className={FONT}><Goals goals={goals} /></div>;
}