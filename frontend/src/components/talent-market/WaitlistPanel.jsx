import React from "react";
import { Avatar } from "./ui";

export default function WaitlistPanel({ waiters, myWaiting, companies, total, busy, onLeave }) {
  const rows = new Map();

  waiters.forEach((w, i) => {
    const id = Number(w.company_id ?? w.company?.id);
    rows.set(id, {
      id,
      name: w.name || w.company_name || w.company?.name,
      logo: w.logo_url || w.company?.logo_url,
      position: w.position ?? i + 1,
    });
  });

  const mine = new Set();
  myWaiting.forEach((w) => {
    const id = Number(w.company_id);
    const co = companies.find((c) => Number(c.id) === id);
    const row = rows.get(id);
    mine.add(id);
    rows.set(id, {
      id,
      name: row?.name || co?.name || "Votre entreprise",
      logo: row?.logo || co?.logo_url,
      position: w.position,
    });
  });

  const list = [...rows.values()].sort((a, b) => a.position - b.position);
  const hidden = Math.max(0, total - list.length);

  return (
    <div className="space-y-2">
      <p className="text-[12px] font-extrabold text-[#0B6F6B] dark:text-teal-200">
        Vous êtes sur la liste d'attente
      </p>

      {list.map((r) => (
        <div
          key={r.id}
          className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
            mine.has(r.id)
              ? "border-[#16B8B1]/50 bg-[#16B8B1]/10"
              : "border-white/80 bg-white/70 dark:border-white/10 dark:bg-white/[0.03]"
          }`}
        >
          <span className="w-6 text-[11px] font-bold text-slate-400">n°{r.position}</span>
          <Avatar name={r.name} src={r.logo} size={34} square />
          <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-[#0B1F33] dark:text-white">
            {r.name}
            {mine.has(r.id) && <span className="ml-1.5 text-[10px] text-[#0F9691]">(vous)</span>}
          </p>
          {mine.has(r.id) && (
            <button disabled={busy} onClick={() => onLeave(r.id)} className="text-[10px] font-bold text-rose-600 hover:underline">
              Quitter
            </button>
          )}
        </div>
      ))}

      {hidden > 0 && (
        <p className="text-[11px] text-[#0B3445]/55">+ {hidden} autre(s) entreprise(s) en attente</p>
      )}
    </div>
  );
}