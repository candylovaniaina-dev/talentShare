import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, MapPin, Video, CalendarDays, Clock } from "lucide-react";
import { card, Empty } from "./shared";
import {
  EVENT_META, eventsOnDay, upcomingEvents, canJoin, joinInterview, countdown, sameDay, startOfDay, MIN,
} from "./insights";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

function monthGrid(cursor) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(1 - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

const timeLabel = (e) =>
  e.allDay ? "Journée" : e.start.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const longDate = (d) =>
  d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/* ---------- Bouton « Rejoindre » ---------- */
export function JoinButton({ ev, now }) {
  const navigate = useNavigate();
  if (ev.type !== "interview" || ev.mode !== "visio" || !ev.link) return null;
  if (now.getTime() > ev.start.getTime() + 3 * 3600000) return null;
  const open = canJoin(ev, now);
  return (
    <button
      type="button"
      disabled={!open}
      onClick={() => joinInterview(ev.link, navigate)}
      className={`${FONT} inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition active:scale-[.98] ${
        open
          ? "bg-[#16B8B1] text-[#0B1F33] shadow-sm shadow-[#16B8B1]/30 hover:bg-[#0F9691] hover:text-white"
          : "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-white/10 dark:text-slate-500"
      }`}
    >
      <Video size={13} /> {open ? "Rejoindre" : `Dans ${countdown(ev.start - now)}`}
    </button>
  );
}

function EventRow({ ev, now }) {
  const meta = EVENT_META[ev.type];
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-white/55 p-3.5 ring-1 ring-white/80 transition hover:bg-slate-50 dark:bg-white/5 dark:ring-white/5">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.chip}`}>{meta.label}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Clock size={11} />{timeLabel(ev)}</span>
        </div>
        <Link to={ev.to} className="mt-1 block truncate text-[13px] font-semibold text-[#0B3445] hover:text-[#0F9691] dark:text-white dark:hover:text-[#16B8B1]">
          {ev.title}
        </Link>
        {ev.subtitle && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{ev.subtitle}</p>}
        {ev.location && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><MapPin size={11} />{ev.location}</p>
        )}
      </div>
      <JoinButton ev={ev} now={now} />
    </li>
  );
}

/* ---------- Bandeau de rappel (24 h avant) ---------- */
export function ReminderBanner({ ev, now }) {
  if (!ev) return null;
  const diff = ev.start.getTime() - now.getTime();
  if (diff > 24 * 3600000) return null;
  const live = canJoin(ev, now);
  const started = diff <= 0;
  return (
    <div className={`${FONT} flex w-full flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#A8EDE8]/60 via-white/70 to-[#BBDFFF]/40 p-4 ring-1 ring-[#16B8B1]/25 dark:from-[#16B8B1]/10 dark:via-transparent dark:to-transparent dark:ring-[#16B8B1]/20 sm:flex-row sm:items-center sm:justify-between`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]"><Video size={18} /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0B3445] dark:text-white">
            {started ? "Votre entretien est en cours" : live ? "Votre entretien commence bientôt" : `Entretien dans ${countdown(diff)}`}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
            {ev.title}{ev.subtitle ? ` · ${ev.subtitle}` : ""} · {longDate(ev.start)}
          </p>
        </div>
      </div>
      <JoinButton ev={ev} now={now} />
    </div>
  );
}

/* ---------- Carte « prochain entretien » ---------- */
export function NextEvent({ ev, now }) {
  if (!ev) return null;
  const diff = ev.start.getTime() - now.getTime();
  return (
    <section className={`${card} ${FONT} flex w-full flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between`}>
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
          <CalendarDays size={21} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">
            Prochain entretien · {diff > 0 ? `dans ${countdown(diff)}` : "en cours"}
          </p>
          <Link to={ev.to} className="block truncate text-sm font-semibold text-[#0B3445] hover:text-[#0F9691] dark:text-white dark:hover:text-[#16B8B1]">{ev.title}</Link>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {ev.subtitle}{ev.subtitle ? " · " : ""}{longDate(ev.start)}
          </p>
        </div>
      </div>
      <JoinButton ev={ev} now={now} />
    </section>
  );
}

/* ---------- Mini agenda (colonne droite de l'accueil) ---------- */
export function AgendaMini({ events, now, onSeeAll }) {
  const items = useMemo(() => upcomingEvents(events, now, 30).slice(0, 3), [events, now]);
  return (
    <section className={`${card} ${FONT} flex w-full flex-col p-4`}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#0B3445] dark:text-white">Prochains rendez-vous</h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">30 jours</span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white/55 py-6 text-center text-xs text-slate-500 dark:bg-white/5 dark:text-slate-400">Rien de prévu dans les 30 prochains jours.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white/55 p-2.5 dark:bg-white/5">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-center shadow-sm dark:bg-white/10">
                <span className="text-[9px] font-semibold text-slate-400">{e.start.toLocaleDateString("fr-FR", { month: "short" })}</span>
                <span className="text-sm font-semibold leading-none text-[#0B3445] dark:text-white">{e.start.getDate()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{e.title}</p>
                <p className="text-[10px] text-slate-400">{EVENT_META[e.type].label} · {timeLabel(e)}</p>
              </div>
              <JoinButton ev={e} now={now} />
            </li>
          ))}
        </ul>
      )}
      <button onClick={onSeeAll} className="mt-3 w-full rounded-xl bg-[#16B8B1]/10 py-2.5 text-xs font-semibold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
        Ouvrir l'agenda
      </button>
    </section>
  );
}

/* ---------- Agenda complet ---------- */
export default function AgendaPanel({ events, now }) {
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(() => startOfDay(now));

  const days = useMemo(() => monthGrid(cursor), [cursor]);
  const dayEvents = useMemo(() => eventsOnDay(events, selected), [events, selected]);
  const soon = useMemo(() => upcomingEvents(events, now, 30), [events, now]);
  const monthCount = useMemo(
    () => (events || []).filter((e) => e.type !== "availability" && e.start.getMonth() === cursor.getMonth() && e.start.getFullYear() === cursor.getFullYear()).length,
    [events, cursor],
  );

  const monthLabel = cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const move = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const today = () => { setCursor(new Date(now.getFullYear(), now.getMonth(), 1)); setSelected(startOfDay(now)); };

  return (
    <div className={`${FONT} grid w-full items-stretch gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]`}>
      {/* ----- Calendrier ----- */}
      <section className={`${card} flex min-h-[560px] flex-col p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold capitalize text-[#0B3445] dark:text-white">{monthLabel}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{monthCount} rendez-vous ce mois-ci</p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-white/60 p-1 ring-1 ring-white/80 dark:bg-white/5">
            <button onClick={() => move(-1)} aria-label="Mois précédent" className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:shadow-sm dark:hover:bg-white/10"><ChevronLeft size={16} /></button>
            <button onClick={today} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:shadow-sm dark:text-slate-300 dark:hover:bg-white/10">Aujourd'hui</button>
            <button onClick={() => move(1)} aria-label="Mois suivant" className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:shadow-sm dark:hover:bg-white/10"><ChevronRight size={16} /></button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 pb-1.5 text-center">
          {WEEKDAYS.map((w, i) => <span key={i} className="text-[11px] font-semibold text-slate-400">{w}</span>)}
        </div>

        <div className="grid flex-1 auto-rows-[minmax(62px,1fr)] grid-cols-7 gap-1.5">
          {days.map((d) => {
            const inMonth = d.getMonth() === cursor.getMonth();
            const evs = eventsOnDay(events, d);
            const points = evs.filter((e) => e.type !== "availability");
            const avail = evs.some((e) => e.type === "availability");
            const isToday = sameDay(d, now);
            const isSel = sameDay(d, selected);
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => setSelected(startOfDay(d))}
                className={`flex min-w-0 flex-col items-start gap-1 rounded-xl p-1.5 text-xs transition ${
                  isSel
                    ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_12px_22px_-12px_rgba(22,184,177,0.9)]"
                    : `${inMonth ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-600"} ${avail ? "bg-[#BBDFFF]/40 dark:bg-sky-500/5" : "bg-white/40 dark:bg-white/[0.02]"} hover:bg-white/60 dark:hover:bg-white/5`
                }`}
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${isToday && !isSel ? "bg-[#16B8B1]/20 text-[#0F9691] dark:bg-[#16B8B1]/30 dark:text-[#16B8B1]" : ""}`}>
                  {d.getDate()}
                </span>
                <span className="mt-auto flex w-full min-w-0 flex-col gap-0.5">
                  {points.slice(0, 2).map((e) => (
                    <span
                      key={e.id}
                      className={`hidden w-full min-w-0 items-center gap-1 rounded-md px-1 py-0.5 text-left text-[10px] font-medium md:flex ${isSel ? "bg-white/40 text-[#0B1F33]" : "bg-white text-slate-600 dark:bg-white/5 dark:text-slate-300"}`}
                    >
                      <i className={`h-1.5 w-1.5 shrink-0 rounded-full ${EVENT_META[e.type].dot}`} />
                      <span className="truncate">{e.title}</span>
                    </span>
                  ))}
                  {points.length > 2 && <span className={`hidden px-1 text-[10px] md:block ${isSel ? "opacity-80" : "text-slate-400"}`}>+{points.length - 2}</span>}
                  <span className="flex gap-0.5 md:hidden">
                    {points.slice(0, 3).map((e) => (
                      <i key={e.id} className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-[#0B1F33]/70" : EVENT_META[e.type].dot}`} />
                    ))}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[#0B3445]/[0.07] pt-3 text-[11px] text-slate-500 dark:border-white/5 dark:text-slate-400">
          {Object.entries(EVENT_META).map(([k, m]) => (
            <li key={k} className="inline-flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${m.dot}`} />{m.label}</li>
          ))}
        </ul>
      </section>

      {/* ----- Colonne droite ----- */}
      <div className="flex min-w-0 flex-col gap-4">
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold capitalize text-[#0B3445] dark:text-white">
              {selected.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </h3>
            <span className="rounded-full bg-[#16B8B1]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">{dayEvents.length}</span>
          </div>
          {dayEvents.length === 0 ? (
            <Empty compact icon={CalendarDays} text="Rien de prévu ce jour-là." />
          ) : (
            <ul className="space-y-2.5">{dayEvents.map((e) => <EventRow key={e.id} ev={e} now={now} />)}</ul>
          )}
        </section>

        <section className={`${card} flex-1 p-5`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0B3445] dark:text-white">À venir · 30 jours</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">{soon.length}</span>
          </div>
          {soon.length === 0 ? (
            <Empty compact text="Aucun entretien ni début de mission prochainement." />
          ) : (
            <ul className="space-y-3">
              {soon.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <p className="mb-1 text-[11px] font-semibold capitalize text-slate-400">
                    {e.start.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                  <ul><EventRow ev={e} now={now} /></ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}