import React, { useEffect, useState } from "react";
import { ArrowRight, Building2, CalendarClock, Check, Download, GraduationCap, Inbox, RefreshCw, UserPlus, Users } from "lucide-react";
import { Avatar, cx } from "./ui";
import { INK, MUTED } from "./ResourceFlow";
import { BTN, CARD, ICON_BTN, SUBTLE } from "./resourceTokens";

/* Nom d'un étudiant ou d'une entreprise, quelle que soit la forme renvoyée par l'API */
const nameOf = (x) =>
  x?.name || x?.full_name || [x?.first_name, x?.last_name].filter(Boolean).join(" ") || x?.user?.name || "";
const daysTo = (d) => Math.ceil((new Date(`${String(d).slice(0, 10)}T23:59:59`) - Date.now()) / 86400000);
const pct = (n, total) => (total ? Math.min(100, Math.round((n / total) * 100)) : 0);

/* Pile d'avatars d'une étape */
function People({ items }) {
  if (!items.length) return <span className={cx("text-[11.5px]", MUTED)}>Personne pour le moment</span>;
  return (
    <span className="flex items-center pl-0.5">
      {items.slice(0, 5).map((p, i) => (
        <span key={i} title={p.name} className="-mr-2 rounded-full ring-2 ring-white dark:ring-slate-900">
          <Avatar name={p.name} src={p.src} size={30} round="rounded-full" />
        </span>
      ))}
      {items.length > 5 && (
        <span className="ml-4 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-extrabold text-slate-600 dark:bg-white/10 dark:text-slate-300">+{items.length - 5}</span>
      )}
    </span>
  );
}

/* action : { label, run } ou undefined */
export default function PlacementHeader({
  students, takenIds, requests, openNeeds, dated, photos, action, syncedAt, onReload, onExport, onGo, onStudents,
}) {
  const pending = requests.filter((r) => r.status === "pending");
  const accepted = requests.filter((r) => r.status === "accepted");
  const student = (s) => ({ name: nameOf(s), src: photos[s.id] || s.avatar_url || s.user?.avatar_path });
  const company = (r) => ({ name: r.company?.name, src: r.company?.logo_url });
  const proposed = students.filter((s) => takenIds.has(s.id));
  const free = students.filter((s) => !takenIds.has(s.id));

  const steps = [
    {
      label: "Étudiants vérifiés", icon: Users, value: students.length, people: students.map(student),
      pct: students.length ? 100 : 0, hint: free.length ? `${free.length} à proposer` : "Tous sont proposés", run: onStudents,
      tone: "from-sky-50 to-white dark:from-sky-400/10 dark:to-transparent", bar: "bg-sky-500", tile: "bg-sky-100 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300",
    },
    {
      label: "Étudiants proposés", icon: GraduationCap, value: takenIds.size, people: proposed.map(student),
      pct: pct(takenIds.size, students.length), hint: `${pct(takenIds.size, students.length)}% des vérifiés`, run: () => onGo("mine"),
      tone: "from-violet-50 to-white dark:from-violet-400/10 dark:to-transparent", bar: "bg-violet-500", tile: "bg-violet-100 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300",
    },
    {
      label: "Demandes en attente", icon: Inbox, value: pending.length, people: pending.map(company),
      pct: pct(pending.length, requests.length), hint: pending[0]?.company?.name || "Aucune à traiter", run: () => onGo("requests"),
      tone: "from-amber-50 to-white dark:from-amber-400/10 dark:to-transparent", bar: "bg-amber-500", tile: "bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300",
    },
    {
      label: "Demandes acceptées", icon: Check, value: accepted.length, people: accepted.map(company),
      pct: pct(accepted.length, requests.length), hint: `${pct(accepted.length, requests.length)}% des demandes`, run: () => onGo("requests"),
      tone: "from-teal-50 to-white dark:from-teal-400/10 dark:to-transparent", bar: "bg-[#16B8B1]", tile: "bg-teal-100 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300",
    },
  ];

  /* Informations en direct : défilent seules, en pause au survol */
  const next = dated[0];
  const nextWho = next ? (next.students || []).map(nameOf).filter(Boolean).join(", ") || next.title : "";
  const firstFree = nameOf(free[0]);
  const infos = [
    next && { icon: CalendarClock, text: `Prochaine échéance dans ${daysTo(next.deadline)} j : ${nextWho}`, run: () => onGo("mine") },
    pending[0]?.company?.name && { icon: Inbox, text: `${pending[0].company.name} attend votre réponse`, run: () => onGo("requests") },
    openNeeds[0] && { icon: Building2, text: `${openNeeds[0].company?.name || "Une entreprise"} recherche : ${openNeeds[0].title}`, run: () => onGo("needs") },
    firstFree && { icon: UserPlus, text: `${firstFree} n'est pas encore proposé(e) aux entreprises`, run: onStudents },
  ].filter(Boolean);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || infos.length < 2) return undefined;
    const t = setInterval(() => setIndex((i) => i + 1), 5000);
    return () => clearInterval(t);
  }, [paused, infos.length]);
  const current = infos.length ? index % infos.length : 0;
  const info = infos[current];
  const InfoIcon = info?.icon;

  return (
    <section className={cx(CARD, "p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
        
          <p className={cx("mt-1 flex items-center gap-1.5 text-[11.5px]", MUTED)}>
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#16B8B1] motion-reduce:animate-none" />
            En direct, mis à jour à {syncedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onReload} title="Actualiser" aria-label="Actualiser" className={ICON_BTN}><RefreshCw size={16} /></button>
          <button type="button" onClick={onExport} title="Télécharger le rapport" aria-label="Télécharger le rapport" className={ICON_BTN}><Download size={16} /></button>
          {action && <button type="button" onClick={action.run} className={BTN}>{action.label}<ArrowRight size={14} /></button>}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.label} type="button" onClick={s.run}
              className={cx("group rounded-2xl border border-slate-100 bg-gradient-to-br p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-[0_14px_30px_-16px_rgba(15,150,145,0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16B8B1] motion-reduce:transform-none dark:border-white/5", s.tone)}>
              <span className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", s.tile)}><Icon size={17} strokeWidth={2.2} /></span>
                  <span className={cx("truncate text-[12px] font-bold", MUTED)}>{s.label}</span>
                </span>
                <span className={cx("text-[28px] font-extrabold leading-none tabular-nums", INK)}>{s.value}</span>
              </span>
              <span className="my-4 flex h-8 items-center"><People items={s.people} /></span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                <span className={cx("block h-full rounded-full transition-all duration-700 motion-reduce:transition-none", s.bar)} style={{ width: `${s.pct}%` }} />
              </span>
              <span className="mt-2.5 flex items-center justify-between gap-2 text-[11.5px]">
                <span className={cx("truncate font-semibold", MUTED)}>{s.hint}</span>
                <ArrowRight size={13} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0F9691] motion-reduce:transform-none" />
              </span>
            </button>
          );
        })}
      </div>

      {info && (
        <div className={cx(SUBTLE, "mt-3 flex items-center gap-3 px-3 py-2")} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <button type="button" onClick={info.run} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"><InfoIcon size={15} strokeWidth={2.2} /></span>
            <span className={cx("min-w-0 flex-1 truncate text-[12.5px] font-semibold", INK)} aria-live="polite">{info.text}</span>
            <ArrowRight size={14} className="shrink-0 text-[#0F9691]" />
          </button>
          {infos.length > 1 && (
            <span className="flex shrink-0 items-center gap-1" role="group" aria-label="Informations">
              {infos.map((_, i) => (
                <button key={i} type="button" onClick={() => setIndex(i)} aria-label={`Information ${i + 1}`} aria-current={i === current}
                  className={cx("h-1.5 rounded-full transition-all", i === current ? "w-4 bg-[#16B8B1]" : "w-1.5 bg-slate-300 dark:bg-white/20")} />
              ))}
            </span>
          )}
        </div>
      )}
    </section>
  );
}