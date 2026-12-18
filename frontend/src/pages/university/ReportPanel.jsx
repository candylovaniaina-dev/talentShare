import React from "react";
import { Card, LABELS, useFetch } from "./ui";

const SELECTION = { retained: "Retenus", waitlisted: "Liste d'attente", refused: "Non retenus", info_requested: "Infos demandées", interview_requested: "Entretiens", pending: "En attente", confirmed: "Confirmés", unavailable: "Indisponibles" };

function Bars({ title, data, labels }) {
  const rows = Object.entries(data || {});
  const max = Math.max(1, ...rows.map(([, v]) => Number(v)));
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-[13px] font-bold text-[#0B2235] dark:text-white">{title}</h3>
      {rows.length === 0 ? <p className="text-[12px] text-[#7890A8]">Pas encore de données.</p> : rows.map(([k, v]) => (
        <div key={k} className="mb-2.5 last:mb-0">
          <div className="flex justify-between text-[12px] text-[#16324F] dark:text-slate-300"><span>{labels?.[k] || k}</span><b>{v}</b></div>
          <div className="mt-1 h-1.5 rounded-full bg-[#EAF5FC] dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#65E2CB] to-[#0F9691]" style={{ width: `${(Number(v) / max) * 100}%` }} /></div>
        </div>
      ))}
    </Card>
  );
}

export default function ReportPanel() {
  const { data } = useFetch("/university/reports");
  if (!data) return null;
  const scores = data.average_scores || {};
  return (
    <section className="space-y-2">
      <div className="grid gap-4 lg:grid-cols-3">
        <Bars title="Insertion des étudiants" data={data.placements} labels={LABELS.placement} />
        <Bars title="Ressources par statut" data={data.resources} labels={LABELS.resStatus} />
        <Bars title="Pipeline de sélection" data={data.selections} labels={SELECTION} />
      </div>
      <p className="text-[12px] text-[#7890A8]">
        {data.views} consultation(s) d'entreprises
        {scores.company && ` · note moyenne des entreprises : ${scores.company}/5`}
        {scores.university && ` · note moyenne de l'université : ${scores.university}/5`}
      </p>
    </section>
  );
}
