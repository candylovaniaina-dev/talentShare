import React, { useState } from "react";

const CARD =
  "rounded-2xl border border-white/90 bg-white/75 p-4 backdrop-blur-xl dark:border-white/10 dark:bg-white/5";
const TITLE = "text-[13px] font-extrabold text-[#0B3445] dark:text-white";
const MUTED = "text-[11px] font-semibold text-slate-500 dark:text-slate-400";

const LEVELS = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert" };
const DAY = 86400000;

const date = (d) =>
  d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "Non précisée";
const daysBetween = (a, b) =>
  Math.round((new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0)) / DAY);
const money = (n) => Number(n).toLocaleString("fr-FR");

function duration(start, end) {
  if (!start) return "Non précisée";
  if (!end) return "Sans date de fin";
  const days = daysBetween(start, end) + 1;
  return days < 60 ? `${days} jours` : `${Math.round(days / 30.4)} mois`;
}

function startsIn(start) {
  if (!start) return "Non précisé";
  const days = daysBetween(new Date(), start);
  if (days > 1) return `Dans ${days} jours`;
  if (days === 1) return "Demain";
  if (days === 0) return "Aujourd'hui";
  return "Déjà commencée";
}

function budget(min, max) {
  if (min && max) return `${money(min)} – ${money(max)} Ar/jour`;
  if (min) return `Dès ${money(min)} Ar/jour`;
  if (max) return `Jusqu'à ${money(max)} Ar/jour`;
  return "Non précisé";
}

export default function RequestInsights({ request, proposals, onOpenProposal, onFindTalent }) {
  const [open, setOpen] = useState(false);

  const statusOf = (p) => p.display_status || p.status;
  const accepted = proposals.filter((p) => statusOf(p) === "accepted");
  const total = Number(request.positions_count) || 1;
  const free = Math.max(0, total - accepted.length);
  const views = Number(request.views_count) || 0;

  const facts = [
    ["Période", `${date(request.start_at)} → ${request.end_at ? date(request.end_at) : "indéterminée"}`],
    ["Durée", duration(request.start_at, request.end_at)],
    ["Démarrage", startsIn(request.start_at)],
    ["Charge", request.workload_percent ? `${request.workload_percent} %` : "Non précisée"],
    ["Budget", budget(request.budget_min, request.budget_max)],
    ["Lieu", [request.city, request.country].filter(Boolean).join(", ") || "Non précisé"],
    ["Télétravail", request.remote ? "Possible" : "Non"],
    ["Publiée le", date(request.created_at)],
    ["Date limite", date(request.expires_at)],
    ["Vues", views],
  ];

  const steps = [
    ["Reçues", proposals.length],
    ["Consultées", proposals.filter((p) => p.viewed_at || p.status !== "sent").length],
    ["Avec entretien", proposals.filter((p) => p.interview_at || p.interview_status === "validated").length],
    ["Acceptées", accepted.length],
  ];

  const skills = request.skills || [];
  const hasProfileSkills = proposals.some((p) => p.profile?.skills?.length);
  const holders = (skill) =>
    proposals.filter((p) =>
      p.profile?.skills?.some((s) => (s.name || s).toLowerCase() === skill.name.toLowerCase())
    ).length;

  return (
    <div className="space-y-3">
      <section className={CARD}>
        <h2 className={TITLE}>La mission</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 xl:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className={MUTED}>{label}</dt>
              <dd className="mt-0.5 text-[13px] font-bold text-[#0B3445] dark:text-slate-100">{value}</dd>
            </div>
          ))}
        </dl>

        {request.description && (
          <div className="mt-3 border-t border-[#0B3445]/[.07] pt-3">
            <p className={`whitespace-pre-line text-[13px] leading-6 text-slate-600 dark:text-slate-300 ${open ? "" : "line-clamp-2"}`}>
              {request.description}
            </p>
            {request.description.length > 160 && (
              <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-xs font-bold text-[#0F9691]">
                {open ? "Voir moins" : "Voir plus"}
              </button>
            )}
          </div>
        )}
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        <section className={CARD}>
          <div className="flex items-baseline justify-between">
            <h2 className={TITLE}>Équipe</h2>
            <span className={MUTED}>{free} poste{free > 1 ? "s" : ""} libre{free > 1 ? "s" : ""} sur {total}</span>
          </div>
          <ul className="mt-3 space-y-2">
            {accepted.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onOpenProposal(p)}
                  className="w-full truncate rounded-xl bg-[#16B8B1]/10 px-3 py-2 text-left text-xs font-bold text-[#0B6F6B] hover:bg-[#16B8B1]/20 dark:text-[#65E2CB]">
                  {p.profile?.user?.name || "Talent"}
                </button>
              </li>
            ))}
            {Array.from({ length: free }).map((_, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-dashed border-[#16B8B1]/50 px-3 py-2">
                <span className={MUTED}>Poste libre</span>
                <button type="button" onClick={onFindTalent} className="text-xs font-extrabold text-[#0F9691] hover:underline">
                  Trouver un talent
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className={CARD}>
          <h2 className={TITLE}>Suivi des candidatures</h2>
          <ul className="mt-3 space-y-2.5">
            {steps.map(([label, count]) => (
              <li key={label}>
                <div className="flex justify-between text-xs font-bold text-[#0B3445] dark:text-slate-200">
                  <span>{label}</span><span>{count}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                  <div className="h-full rounded-full bg-[#16B8B1]"
                    style={{ width: `${proposals.length ? (count / proposals.length) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {views > 0 && (
            <p className={`mt-3 ${MUTED}`}>{proposals.length} candidature(s) pour {views} vue(s)</p>
          )}
        </section>

        <section className={CARD}>
          <h2 className={TITLE}>Compétences demandées</h2>
          {skills.length === 0 && <p className={`mt-3 ${MUTED}`}>Aucune compétence précisée.</p>}
          <ul className="mt-3 divide-y divide-[#0B3445]/[.07]">
            {skills.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-xs font-bold text-[#0B3445] dark:text-slate-200">{s.name}</span>
                <span className={`shrink-0 ${MUTED}`}>
                  {LEVELS[s.pivot?.min_level] || "Intermédiaire"}
                  {hasProfileSkills && ` · ${holders(s)} candidat(s)`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}