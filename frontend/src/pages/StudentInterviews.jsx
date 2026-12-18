
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, CalendarPlus,
  Check, ChevronLeft, ChevronRight, Clock, Copy, Loader2, MapPin, Phone,
  Video, BriefcaseBusiness, GraduationCap, RefreshCw
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { JAKARTA, Photo, cx, errText, useJakartaFont } from "../components/university/uniShared";
import { MODE_LABEL, toDate } from "../components/university/InterviewParts";
import { Btn, FullScreenSuccess, Modal } from "./university/ui";

/* =========================================================
   SOURCES
========================================================= */

const shortTitle = (t) =>
  String(t || "")
    .replace(/^\d+\s+étudiant(?:e)?s?\s+(?:en|de)\s+/i, "")
    .replace(/,\s*(?:stage|alternance|mission|CDD|CDI)\s+de\s+[\d,.]+\s+mois.*$/i, "")
    .replace(/\s+/g, " ")
    .trim() || "Entretien";

const SOURCES = [
  {
    id: "university",
    label: "Placement université",
    tone: "teal",
    load: async () => {
      const r = await api.get("/student/university-selections");

      return (r.data.selections || []).flatMap((s) =>
        (s.slots || []).map((x) => ({
          id: `uni-${s.id}-${x.id}`,
          status: x.status,
          starts_at: x.starts_at,
          duration_minutes: x.duration_minutes,
          mode: x.mode,
          location: x.location,
          meeting_url: x.meeting_url,
          org: s.company?.name,
          orgLogo: s.company?.logo_url,
          title: shortTitle(s.title),
          href: `/my-selections/${s.id}`,
          group: `uni-${s.id}`,
          book: x.status === "proposed"
            ? () => api.put(`/student/university-selections/${s.id}/slots/${x.id}`)
            : null,
        }))
      );
    },
  },
];

/* =========================================================
   DESIGN SYSTEM
========================================================= */

const C = {
  ink: "#142D43",
  muted: "#718397",
  line: "#E5ECF2",
  bg: "#F3F6FA",
  teal: "#0F9F9A",
  blue: "#4789DC",
  violet: "#8872D6",
  amber: "#D99735",
};

const TONES = {
  teal: {
    solid: "bg-[#D9F5F1] text-[#087F79] border-[#A8E6DC]",
    soft: "bg-[#EDF9F7] text-[#087F79]",
    dot: "bg-[#12A69E]",
    rail: "bg-[#12A69E]",
    badge: "bg-[#12A69E] text-white",
  },
  blue: {
    solid: "bg-[#E3EDFC] text-[#326BB5] border-[#B9D1F2]",
    soft: "bg-[#F0F5FD] text-[#326BB5]",
    dot: "bg-[#4D91E3]",
    rail: "bg-[#4D91E3]",
    badge: "bg-[#4D91E3] text-white",
  },
  violet: {
    solid: "bg-[#EEE9FC] text-[#715AC0] border-[#D2C6F2]",
    soft: "bg-[#F6F3FD] text-[#715AC0]",
    dot: "bg-[#8C76D8]",
    rail: "bg-[#8C76D8]",
    badge: "bg-[#8C76D8] text-white",
  },
  amber: {
    solid: "bg-[#FFF0D9] text-[#A66A12] border-[#F1D29D]",
    soft: "bg-[#FFF8EC] text-[#A66A12]",
    dot: "bg-[#E2A13C]",
    rail: "bg-[#E2A13C]",
    badge: "bg-[#E2A13C] text-white",
  },
};

const toneOf = (ev) => TONES[ev.origin?.tone] || TONES.teal;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.student-calendar {
  font-family: 'Plus Jakarta Sans', sans-serif;
}
.calendar-scroll::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.calendar-scroll::-webkit-scrollbar-thumb {
  background: #C8D6E2;
  border-radius: 20px;
}
.calendar-event {
  transition: transform .16s ease, box-shadow .16s ease;
}
.calendar-event:hover {
  transform: translateY(-1px);
  box-shadow: 0 5px 12px rgba(20,45,67,.09);
}
@media (prefers-reduced-motion: reduce) {
  .calendar-event { transition: none; }
}
`;

const MODE_ICON = {
  video: Video,
  onsite: MapPin,
  phone: Phone,
};

/* =========================================================
   DATE HELPERS
========================================================= */

const DAY_MS = 86400000;
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const mondayOf = (d) =>
  addDays(startOfDay(d), -((d.getDay() + 6) % 7));

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const dayKey = (d) =>
  `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

const pad = (n) => String(n).padStart(2, "0");

const hm = (d) =>
  `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const longDay = (d) =>
  cap(d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }));

function countdown(ev, now) {
  if (ev.live) return "En cours";

  const ms = ev.start.getTime() - now;
  const days = Math.round(
    (startOfDay(ev.start) - startOfDay(new Date(now))) / DAY_MS
  );

  if (days >= 2) return `Dans ${days} jours`;
  if (days === 1) return "Demain";

  const h = Math.floor(ms / 3600000);
  if (h >= 1) return `Dans ${h} h`;

  return `Dans ${Math.max(1, Math.ceil(ms / 60000))} min`;
}

/* =========================================================
   EVENT BUILDER
========================================================= */

function buildEvents(raw, now) {
  const out = [];

  raw.forEach((r) => {
    if (r.status !== "booked" && r.status !== "proposed") return;

    const start = toDate(r.starts_at);
    if (!start || Number.isNaN(start.getTime())) return;

    const end = new Date(
      start.getTime() + (r.duration_minutes || 30) * 60000
    );

    const past = end.getTime() < now;

    if (r.status === "proposed" && past) return;

    out.push({
      ...r,
      key: r.id,
      start,
      end,
      past,
      kind: r.status,
      live:
        r.status === "booked" &&
        start.getTime() <= now &&
        now <= end.getTime(),
    });
  });

  return out.sort((a, b) => a.start - b.start);
}

const kindLabel = (ev) =>
  ev.past
    ? "Terminé"
    : ev.live
      ? "En cours"
      : ev.kind === "booked"
        ? "Confirmé"
        : "À choisir";

const eventClass = (ev) => {
  if (ev.past) return "bg-[#EEF1F4] text-[#718397] border-[#DCE3E9]";
  if (ev.kind === "proposed") {
    return "bg-white text-[#4D91E3] border-[#4D91E3] border-dashed";
  }
  return toneOf(ev).solid;
};

function layoutDay(list) {
  const lanes = [];

  const placed = list.map((ev) => {
    let lane = lanes.findIndex((end) => end <= ev.start.getTime());

    if (lane === -1) {
      lane = lanes.length;
      lanes.push(0);
    }

    lanes[lane] = ev.end.getTime();

    return { ev, lane };
  });

  const total = Math.max(1, lanes.length);

  return placed.map((p) => ({ ...p, total }));
}

/* =========================================================
   MEETING HELPERS
========================================================= */

function extractRoom(url) {
  if (!url) return "";

  try {
    return decodeURIComponent(
      new URL(url).pathname.replace(/^\//, "")
    );
  } catch {
    return String(url).split("/").pop() || "";
  }
}

function joinUrl(ev, user) {
  const room = extractRoom(ev.meeting_url);
  if (!room) return "";

  const p = new URLSearchParams();

  if (user?.name) p.set("name", user.name);
  if (user?.email) p.set("email", user.email);

  const qs = p.toString();

  return `/interview/${encodeURIComponent(room)}${qs ? `?${qs}` : ""}`;
}

const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const esc = (t) =>
  String(t || "")
    .replace(/[\\,;]/g, (m) => `\\${m}`)
    .replace(/\n/g, "\\n");

function downloadIcs(ev) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TalentShare//FR",
    "BEGIN:VEVENT",
    `UID:ts-${ev.key}@talentshare.mg`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(ev.start)}`,
    `DTEND:${stamp(ev.end)}`,
    `SUMMARY:${esc(`Entretien ${ev.org || ""}`)}`,
    `DESCRIPTION:${esc(`${ev.title}${ev.meeting_url ? `\nLien : ${ev.meeting_url}` : ""}`)}`,
    `LOCATION:${esc(ev.mode === "video" ? ev.meeting_url || "Visio" : ev.location || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" })
  );

  const a = document.createElement("a");
  a.href = url;
  a.download = "entretien.ics";
  a.click();

  URL.revokeObjectURL(url);
}

const placeOf = (ev) =>
  ev.mode === "onsite"
    ? ev.location || "Lieu à préciser"
    : ev.mode === "phone"
      ? (ev.location ? `Appel au ${ev.location}` : "Numéro à préciser")
      : ev.kind === "booked"
        ? "Visioconférence"
        : "Lien généré après confirmation";

/* =========================================================
   REUSABLE UI
========================================================= */

function IconBox({ children, color = "teal", size = "h-10 w-10" }) {
  const colors = {
    teal: "bg-[#E0F5F2] text-[#0F9691]",
    blue: "bg-[#E8F0FC] text-[#4789DC]",
    violet: "bg-[#F0ECFC] text-[#8872D6]",
    amber: "bg-[#FFF2DF] text-[#D99735]",
  };

  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl ${size} ${colors[color]}`}>
      {children}
    </span>
  );
}

function DateBlock({ date, size = 76 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-[#E4EBF1] bg-white text-[#142D43]"
    >
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F9691]">
        {date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}
      </span>

      <b className="text-[30px] font-extrabold leading-none">
        {date.getDate()}
      </b>

      <span className="mt-1 text-[10px] font-bold uppercase text-[#718397]">
        {date.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}
      </span>
    </div>
  );
}

/* =========================================================
   NEXT INTERVIEW
========================================================= */

function NextHero({ next, firstProposed, toChoose, now, onFocus, onOpen, onJoin }) {
  const ev = next || firstProposed;

  if (!ev) {
    return (
      <section className="rounded-2xl border border-[#E2EAF0] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <IconBox size="h-14 w-14">
            <CalendarDays size={25} />
          </IconBox>

          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-extrabold text-[#142D43]">
              Aucun entretien planifié
            </h2>

            <p className="mt-1 text-[12px] font-medium text-[#718397]">
              Les entretiens proposés par les entreprises apparaîtront ici.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const Icon = MODE_ICON[ev.mode] || Video;
  const booked = ev.kind === "booked";
  const canJoin = booked && ev.mode === "video" && ev.meeting_url;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#DDE8EF] bg-white shadow-sm">
      <div className="grid items-center gap-5 bg-gradient-to-r from-[#E4F5F3] via-[#EFF6FC] to-[#F1F0FC] p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-6">
        <DateBlock date={ev.start} />

        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[.12em] text-[#718397]">
            {booked ? "PROCHAIN ENTRETIEN" : "CRÉNEAU DISPONIBLE"}
          </p>

          <h2 className="mt-1 text-[25px] font-extrabold tracking-tight text-[#142D43] sm:text-[29px]">
            {countdown(ev, now)}
          </h2>

          <p className="mt-1 truncate text-[12px] font-semibold text-[#536B80]">
            {hm(ev.start)} – {hm(ev.end)} · {ev.org || "Entreprise"}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${toneOf(ev).soft}`}>
              {ev.origin?.label}
            </span>

            <span className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-[#536B80]">
              <Icon size={11} className="mr-1 inline" />
              {MODE_LABEL[ev.mode] || "Visio"}
            </span>

            <span className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-[#536B80]">
              <Clock size={11} className="mr-1 inline" />
              {ev.duration_minutes || 30} min
            </span>

            {toChoose > 0 && (
              <span className="rounded-lg bg-[#FFF2DF] px-2.5 py-1 text-[10px] font-extrabold text-[#A66A12]">
                {toChoose} à planifier
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:justify-end">
          {canJoin && (
            <button
              type="button"
              onClick={() => onJoin(ev)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9691] px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#087F79]"
            >
              <Video size={14} />
              Rejoindre
            </button>
          )}

          <button
            type="button"
            onClick={() => booked ? onOpen(ev) : onFocus(ev)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6ED] bg-white px-4 py-2.5 text-[11px] font-extrabold text-[#142D43] transition hover:border-[#0F9691] hover:text-[#0F9691]"
          >
            {booked ? "Détails" : "Choisir"}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   MONTH CALENDAR
========================================================= */

function MonthGrid({ anchor, byDay, selected, today, onSelect, onOpen }) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);

  const offset = (first.getDay() + 6) % 7;
  const weeks = Math.ceil((offset + last.getDate()) / 7);
  const start = mondayOf(first);

  const cells = Array.from(
    { length: weeks * 7 },
    (_, i) => addDays(start, i)
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2EAF0] bg-white">
      <div className="grid grid-cols-7 border-b border-[#E2EAF0] bg-[#F6F8FB]">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-[#718397] sm:text-[11px]"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((d) => {
          const list = byDay.get(dayKey(d)) || [];
          const inMonth = d.getMonth() === anchor.getMonth();
          const isToday = sameDay(d, today);
          const isSel = sameDay(d, selected);

          return (
            <div
              key={d.toISOString()}
              onClick={() => onSelect(d)}
              className={cx(
                "group relative min-h-[82px] cursor-pointer border-b border-r border-[#E9EEF3] p-1.5 transition sm:min-h-[120px] sm:p-2",
                inMonth ? "bg-white" : "bg-[#F7F9FB]",
                isSel && "bg-[#F0FAF9] ring-2 ring-inset ring-[#0F9691]",
                "hover:bg-[#F5FAFC]"
              )}
            >
              <div className="mb-1.5 flex justify-between">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(d);
                  }}
                  className={cx(
                    "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold",
                    isToday
                      ? "bg-[#0F9691] text-white shadow-sm"
                      : inMonth
                        ? "text-[#263E53] hover:bg-[#EDF3F7]"
                        : "text-[#B6C2CC]"
                  )}
                >
                  {d.getDate()}
                </button>

                {list.length > 0 && (
                  <span className="hidden text-[9px] font-bold text-[#9AA9B7] sm:block">
                    {list.length}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1 sm:hidden">
                {list.slice(0, 5).map((ev) => (
                  <span
                    key={ev.key}
                    className={cx(
                      "h-2 w-2 rounded-full",
                      ev.past ? "bg-[#BCC7D0]" : toneOf(ev).dot
                    )}
                  />
                ))}
              </div>

              <div className="hidden space-y-1 sm:block">
                {list.slice(0, 3).map((ev) => (
                  <button
                    key={ev.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(ev);
                    }}
                    title={`${ev.org} · ${hm(ev.start)}`}
                    className={cx(
                      "calendar-event flex w-full min-w-0 items-center gap-1 rounded-md border-l-[3px] px-1.5 py-1 text-left text-[9px] font-extrabold sm:text-[10px]",
                      eventClass(ev),
                      ev.kind === "proposed" ? "border-l-[#4D91E3]" : ""
                    )}
                  >
                    <span className="shrink-0 tabular-nums">
                      {hm(ev.start)}
                    </span>
                    <span className="truncate">{ev.org || "Entreprise"}</span>
                  </button>
                ))}

                {list.length > 3 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(d);
                    }}
                    className="px-1 text-[9px] font-extrabold text-[#0F9691] hover:underline"
                  >
                    +{list.length - 3} autres
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================
   WEEK CALENDAR
========================================================= */

function WeekGrid({ weekStart, events, selected, today, now, onSelect, onOpen }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const weekEvents = events.filter(
    (e) => e.start >= weekStart && e.start < addDays(weekStart, 7)
  );

  let startH = 8;
  let endH = 19;

  weekEvents.forEach((e) => {
    startH = Math.min(startH, e.start.getHours());
    endH = Math.max(
      endH,
      e.end.getHours() + (e.end.getMinutes() ? 1 : 0)
    );
  });

  startH = Math.max(0, startH);
  endH = Math.min(24, endH + 1);

  const ROW = 64;
  const hours = Array.from(
    { length: endH - startH },
    (_, i) => startH + i
  );

  const height = hours.length * ROW;
  const nowDate = new Date(now);

  const nowTop =
    ((nowDate.getHours() * 60 + nowDate.getMinutes()) - startH * 60) *
    (ROW / 60);

  return (
    <div className="calendar-scroll overflow-x-auto rounded-xl border border-[#E2EAF0] bg-white">
      <div className="min-w-[740px]">
        <div className="grid grid-cols-[55px_repeat(7,minmax(0,1fr))] border-b border-[#E2EAF0] bg-[#F7F9FB]">
          <span />

          {days.map((d) => {
            const isToday = sameDay(d, today);
            const isSel = sameDay(d, selected);

            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => onSelect(d)}
                className={cx(
                  "flex flex-col items-center gap-1 border-l border-[#E7EDF2] py-3",
                  isSel && "bg-[#EDF8F7]"
                )}
              >
                <span className="text-[10px] font-extrabold uppercase text-[#8191A0]">
                  {WEEKDAYS[(d.getDay() + 6) % 7]}
                </span>

                <span
                  className={cx(
                    "flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-extrabold",
                    isToday
                      ? "bg-[#0F9691] text-white"
                      : "text-[#263E53]"
                  )}
                >
                  {d.getDate()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[55px_repeat(7,minmax(0,1fr))]">
          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <span
                key={h}
                style={{ top: i * ROW - 7 }}
                className="absolute right-2 text-[10px] font-bold tabular-nums text-[#94A3B1]"
              >
                {`${h}h`}
              </span>
            ))}
          </div>

          {days.map((d) => {
            const list = layoutDay(
              weekEvents.filter((e) => sameDay(e.start, d))
            );

            const isToday = sameDay(d, today);

            return (
              <div
                key={d.toISOString()}
                className={cx(
                  "relative border-l border-[#E7EDF2]",
                  sameDay(d, selected) && "bg-[#F5FAFA]"
                )}
                style={{ height }}
              >
                {hours.map((h, i) => (
                  <span
                    key={h}
                    style={{ top: i * ROW }}
                    className="absolute inset-x-0 h-px bg-[#E9EEF3]"
                  />
                ))}

                {isToday && nowTop >= 0 && nowTop <= height && (
                  <span
                    style={{ top: nowTop }}
                    className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                  >
                    <span className="-ml-1 h-2 w-2 rounded-full bg-[#E35D67]" />
                    <span className="h-[2px] flex-1 bg-[#E35D67]" />
                  </span>
                )}

                {list.map(({ ev, lane, total }) => {
                  const top =
                    ((ev.start.getHours() * 60 + ev.start.getMinutes()) -
                      startH * 60) * (ROW / 60);

                  const h = Math.max(
                    ((ev.end - ev.start) / 60000) * (ROW / 60),
                    32
                  );

                  return (
                    <button
                      key={ev.key}
                      type="button"
                      onClick={() => onOpen(ev)}
                      title={`${ev.org} · ${ev.title}`}
                      style={{
                        top: top + 2,
                        height: h - 4,
                        left: `${(lane / total) * 100}%`,
                        width: `${100 / total}%`,
                      }}
                      className="absolute z-[5] p-[2px] text-left"
                    >
                      <span
                        className={cx(
                          "flex h-full flex-col overflow-hidden rounded-lg border-l-[3px] px-2 py-1",
                          eventClass(ev)
                        )}
                      >
                        <span className="truncate text-[10px] font-extrabold">
                          {ev.org}
                        </span>
                        <span className="truncate text-[9px] font-semibold opacity-75">
                          {hm(ev.start)} · {kindLabel(ev)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   EVENT CARD
========================================================= */

function EventCard({ ev, busy, onPick, onOpen, onJoin }) {
  const [copied, setCopied] = useState(false);

  const Icon = MODE_ICON[ev.mode] || Video;

  const copy = async () => {
    try {
      const host =
        ev.meeting_url?.replace(/^https?:\/\//, "").split("/")[0] ||
        "meet.jit.si";

      const value = `https://${host}/${extractRoom(ev.meeting_url)}`;

      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <li className="relative overflow-hidden rounded-xl border border-[#E5ECF2] bg-white p-3.5">
      <span
        className={cx(
          "absolute inset-y-3 left-0 w-[3px] rounded-r",
          ev.past ? "bg-[#BCC7D0]" : toneOf(ev).rail
        )}
      />

      <div className="flex items-start gap-3 pl-1">
        <div className="shrink-0 text-center">
          <p className="text-[16px] font-extrabold leading-none tabular-nums text-[#142D43]">
            {hm(ev.start)}
          </p>
          <p className="mt-1 text-[10px] font-semibold text-[#94A3B1]">
            {hm(ev.end)}
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <Photo
              src={ev.orgLogo}
              name={ev.org}
              size={34}
              round="rounded-lg"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-extrabold text-[#142D43]">
                {ev.org || "Entreprise"}
              </p>
              <p className="truncate text-[10px] font-medium text-[#8191A0]">
                {ev.title}
              </p>
            </div>

            <span
              className={cx(
                "shrink-0 rounded-md px-2 py-1 text-[9px] font-extrabold",
                ev.past
                  ? "bg-[#EEF1F4] text-[#718397]"
                  : toneOf(ev).soft
              )}
            >
              {kindLabel(ev)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className={`rounded-md px-2 py-1 text-[9px] font-bold ${toneOf(ev).soft}`}>
              {ev.origin?.label}
            </span>

            <span className="rounded-md bg-[#F3F6F9] px-2 py-1 text-[9px] font-bold text-[#536B80]">
              <Icon size={11} className="mr-1 inline" />
              {MODE_LABEL[ev.mode] || "Visio"}
            </span>

            <span className="rounded-md bg-[#F3F6F9] px-2 py-1 text-[9px] font-bold text-[#536B80]">
              <Clock size={11} className="mr-1 inline" />
              {ev.duration_minutes || 30} min
            </span>
          </div>

          <p className="mt-2 text-[10px] font-medium text-[#8191A0]">
            {placeOf(ev)}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {ev.kind === "proposed" && ev.book && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onPick(ev)}
                className="rounded-lg bg-[#0F9691] px-3 py-2 text-[10px] font-extrabold text-white hover:bg-[#087F79] disabled:opacity-50"
              >
                Choisir ce créneau
              </button>
            )}

            {ev.kind === "booked" && !ev.past && ev.mode === "video" && ev.meeting_url && (
              <>
                <button
                  type="button"
                  onClick={() => onJoin(ev)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F9691] px-3 py-2 text-[10px] font-extrabold text-white hover:bg-[#087F79]"
                >
                  <Video size={12} />
                  Rejoindre
                </button>

                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2EAF0] bg-white px-3 py-2 text-[10px] font-bold text-[#536B80]"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? "Copié" : "Copier le lien"}
                </button>
              </>
            )}

            {ev.kind === "booked" && !ev.past && (
              <button
                type="button"
                onClick={() => downloadIcs(ev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2EAF0] bg-white px-3 py-2 text-[10px] font-bold text-[#536B80]"
              >
                <CalendarPlus size={12} />
                Agenda
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpen(ev)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2EAF0] bg-white px-3 py-2 text-[10px] font-bold text-[#536B80] hover:text-[#0F9691]"
            >
              Détails
              <ArrowUpRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function StudentInterviews() {
  useJakartaFont();

  const navigate = useNavigate();
  const { user } = useAuth();

  const [raw, setRaw] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState("month");

  const today = useMemo(() => startOfDay(new Date(now)), [now]);

  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [selected, setSelected] = useState(() => startOfDay(new Date()));

  const [hidden, setHidden] = useState(() => new Set());
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [failure, setFailure] = useState("");

  /* Chargement des différentes sources */

  const load = useCallback(async () => {
    const results = await Promise.allSettled(
      SOURCES.map(async (src) => {
        const items = await src.load();

        return items.map((it) => ({
          ...it,
          origin: {
            id: src.id,
            label: src.label,
            tone: src.tone,
          },
        }));
      })
    );

    const ok = results.filter((r) => r.status === "fulfilled");

    if (ok.length > 0) {
      setRaw(ok.flatMap((r) => r.value));
    } else {
      setRaw((prev) => prev || []);

      const err = results.find((r) => r.status === "rejected");
      if (err) setFailure(errText(err.reason));
    }
  }, []);

  useEffect(() => {
    load();

    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);

    const onFocus = () => load();

    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  /* Données */

  const allEvents = useMemo(
    () => (raw ? buildEvents(raw, now) : []),
    [raw, now]
  );

  const events = useMemo(
    () => allEvents.filter((e) => !hidden.has(e.origin?.id)),
    [allEvents, hidden]
  );

  const originStats = useMemo(
    () => SOURCES.map((s) => ({
      ...s,
      count: allEvents.filter(
        (e) => e.origin?.id === s.id && !e.past
      ).length,
    })),
    [allEvents]
  );

  const byDay = useMemo(() => {
    const m = new Map();

    events.forEach((e) => {
      const k = dayKey(e.start);
      m.set(k, [...(m.get(k) || []), e]);
    });

    return m;
  }, [events]);

  const next = useMemo(
    () => events.find((e) => e.kind === "booked" && !e.past) || null,
    [events]
  );

  const firstProposed = useMemo(
    () => events.find((e) => e.kind === "proposed") || null,
    [events]
  );

  const toChoose = useMemo(
    () => new Set(
      events
        .filter((e) => e.kind === "proposed")
        .map((e) => e.group ?? e.key)
    ).size,
    [events]
  );

  const upcoming = useMemo(
    () => events.filter((e) => !e.past).slice(0, 4),
    [events]
  );

  const weekStart = useMemo(
    () => mondayOf(anchor),
    [anchor]
  );

  const weekCount = useMemo(
    () => events.filter(
      (e) =>
        !e.past &&
        e.start >= mondayOf(today) &&
        e.start < addDays(mondayOf(today), 7)
    ).length,
    [events, today]
  );

  const doneCount = useMemo(
    () => events.filter((e) => e.kind === "booked" && e.past).length,
    [events]
  );

  const dayEvents = byDay.get(dayKey(selected)) || [];

  /* Initialisation */

  useEffect(() => {
    if (!raw) return;

    const first = allEvents.find((e) => !e.past);

    if (first) {
      const d = startOfDay(first.start);
      setSelected(d);
      setAnchor(d);
    }
  }, [raw]);

  /* Actions */

  const focusEvent = (ev) => {
    const d = startOfDay(ev.start);
    setSelected(d);
    setAnchor(d);
  };

  const openEvent = (ev) => {
    if (ev.href) navigate(ev.href);
  };

  const joinEvent = (ev) => {
    const href = joinUrl(ev, user);

    if (href) navigate(href);
    else if (ev.meeting_url) {
      window.open(ev.meeting_url, "_blank", "noopener");
    }
  };

  const selectDay = (d) => {
    setSelected(startOfDay(d));

    if (view === "month" && d.getMonth() !== anchor.getMonth()) {
      setAnchor(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  };

  const shift = (dir) => {
    if (view === "month") {
      setAnchor((a) => new Date(
        a.getFullYear(),
        a.getMonth() + dir,
        1
      ));
    } else {
      setAnchor((a) => addDays(a, dir * 7));
    }
  };

  const goToday = () => {
    setAnchor(today);
    setSelected(today);
  };

  const toggleOrigin = (id) => {
    setHidden((h) => {
      const n = new Set(h);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const title = useMemo(() => {
    if (view === "month") {
      return cap(anchor.toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric",
      }));
    }

    const end = addDays(weekStart, 6);

    const sameMonth = weekStart.getMonth() === end.getMonth();

    const a = weekStart.toLocaleDateString("fr-FR", {
      day: "numeric",
      ...(sameMonth ? {} : { month: "short" }),
    });

    const b = end.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    return `${a} – ${b}`;
  }, [view, anchor, weekStart]);

  /* Réservation */

  const book = async () => {
    if (!pick?.book) return;

    setBusy(true);

    try {
      const r = await pick.book();

      setSuccess({
        title: "Entretien confirmé",
        text: r?.data?.meeting_url
          ? "Votre créneau est réservé. Le lien de visioconférence est disponible dans votre calendrier."
          : "Votre créneau est réservé. L'entreprise a été prévenue.",
      });

      await load();
    } catch (e) {
      setFailure(errText(e));
    } finally {
      setBusy(false);
      setPick(null);
    }
  };

  /* UI */

  const navBtn =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2EAF0] bg-white text-[#536B80] transition hover:border-[#0F9691] hover:text-[#0F9691]";

  return (
    <AppShell>
      <style>{CSS}</style>

      <main className={cx(
        JAKARTA,
        "student-calendar mx-auto w-full max-w-[1600px] space-y-5 px-3 pb-10 pt-4 sm:px-5"
      )}>

        {/* TITRE DE PAGE */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              

              <div>
               
              </div>
            </div>
          </div>

        
        </div>

        {raw === null ? (
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-[#E2EAF0] bg-white">
            <Loader2 size={30} className="animate-spin text-[#0F9691]" />
          </div>
        ) : (
          <>
            {/* PROCHAIN ENTRETIEN */}

            <NextHero
              next={next}
              firstProposed={firstProposed}
              toChoose={toChoose}
              now={now}
              onFocus={focusEvent}
              onOpen={openEvent}
              onJoin={joinEvent}
            />

            {/* INDICATEURS */}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "À venir",
                  value: events.filter((e) => !e.past).length,
                  icon: <CalendarDays size={17} />,
                  color: "teal",
                },
                {
                  label: "Cette semaine",
                  value: weekCount,
                  icon: <CalendarCheck size={17} />,
                  color: "blue",
                },
                {
                  label: "À planifier",
                  value: toChoose,
                  icon: <Clock size={17} />,
                  color: "amber",
                },
                {
                  label: "Terminés",
                  value: doneCount,
                  icon: <Check size={17} />,
                  color: "violet",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-[#E2EAF0] bg-white p-3.5 shadow-sm"
                >
                  <IconBox color={item.color}>
                    {item.icon}
                  </IconBox>

                  <div>
                    <p className="text-[19px] font-extrabold leading-none text-[#142D43]">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[10px] font-bold text-[#8191A0]">
                      {item.label}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CALENDRIER + AGENDA */}

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">

              {/* CALENDRIER */}

              <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E2EAF0] bg-white shadow-sm">

                {/* BARRE DE NAVIGATION */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EDF2] p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => shift(-1)}
                      aria-label="Période précédente"
                      className={navBtn}
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => shift(1)}
                      aria-label="Période suivante"
                      className={navBtn}
                    >
                      <ChevronRight size={18} />
                    </button>

                    <h2 className="ml-2 min-w-[145px] text-[18px] font-extrabold text-[#142D43] sm:text-[21px]">
                      {title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goToday}
                      className="rounded-lg border border-[#E2EAF0] bg-white px-3 py-2 text-[10px] font-extrabold text-[#536B80] transition hover:border-[#0F9691] hover:text-[#0F9691]"
                    >
                      Aujourd'hui
                    </button>

                    <div className="flex rounded-lg bg-[#F1F4F7] p-1">
                      {[
                        ["month", "Mois"],
                        ["week", "Semaine"],
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={view === id}
                          onClick={() => setView(id)}
                          className={cx(
                            "rounded-md px-3 py-1.5 text-[10px] font-extrabold transition",
                            view === id
                              ? "bg-white text-[#0F9691] shadow-sm"
                              : "text-[#8191A0] hover:text-[#142D43]"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* FILTRES */}

                <div className="flex flex-wrap items-center gap-2 border-b border-[#E8EDF2] px-4 py-3 sm:px-5">
                  {originStats.map((o) => {
                    const off = hidden.has(o.id);

                    return (
                      <button
                        key={o.id}
                        type="button"
                        aria-pressed={!off}
                        onClick={() => toggleOrigin(o.id)}
                        className={cx(
                          "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold transition",
                          off
                            ? "border-[#E8EDF2] bg-white text-[#A4B1BD]"
                            : "border-[#DDE8EF] bg-[#F8FAFC] text-[#536B80]"
                        )}
                      >
                        <span
                          className={cx(
                            "h-2 w-2 rounded-full",
                            off ? "bg-[#C6D0D9]" : TONES[o.tone]?.dot
                          )}
                        />

                        {o.label}

                        <span className="rounded bg-[#EAF0F4] px-1.5 py-0.5 text-[9px]">
                          {o.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* LÉGENDE */}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#A0ACB8]">
                    Légende
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#536B80]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#12A69E]" />
                    Confirmé
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#536B80]">
                    <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#4D91E3] bg-white" />
                    À choisir
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#536B80]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#BCC7D0]" />
                    Terminé
                  </span>
                </div>

                {/* GRILLE */}

                <div className="px-3 pb-4 sm:px-5 sm:pb-5">
                  {view === "month" ? (
                    <MonthGrid
                      anchor={anchor}
                      byDay={byDay}
                      selected={selected}
                      today={today}
                      onSelect={selectDay}
                      onOpen={openEvent}
                    />
                  ) : (
                    <WeekGrid
                      weekStart={weekStart}
                      events={events}
                      selected={selected}
                      today={today}
                      now={now}
                      onSelect={selectDay}
                      onOpen={openEvent}
                    />
                  )}
                </div>
              </section>

              {/* COLONNE LATÉRALE */}

              <aside className="min-w-0 space-y-4 xl:sticky xl:top-[100px]">

                {/* AGENDA DU JOUR */}

                <section className="overflow-hidden rounded-2xl border border-[#E2EAF0] bg-white shadow-sm">
                  <div className="border-b border-[#E8EDF2] p-4">
                    <div className="flex items-center gap-3">
                      <IconBox>
                        <CalendarCheck size={18} />
                      </IconBox>

                      <div className="min-w-0">
                        <h3 className="truncate text-[13px] font-extrabold text-[#142D43]">
                          {longDay(selected)}
                        </h3>

                        <p className="mt-0.5 text-[10px] font-semibold text-[#8191A0]">
                          {dayEvents.length
                            ? `${dayEvents.length} entretien${dayEvents.length > 1 ? "s" : ""}`
                            : sameDay(selected, today)
                              ? "Rien de prévu aujourd'hui"
                              : "Aucun entretien ce jour"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5">
                    {dayEvents.length > 0 ? (
                      <ul className="space-y-3">
                        {dayEvents.map((ev) => (
                          <EventCard
                            key={ev.key}
                            ev={ev}
                            busy={busy}
                            onPick={setPick}
                            onOpen={openEvent}
                            onJoin={joinEvent}
                          />
                        ))}
                      </ul>
                    ) : (
                      <div className="rounded-xl border border-dashed border-[#DCE5EC] bg-[#F8FAFC] px-4 py-8 text-center">
                        <IconBox size="h-12 w-12">
                          <CalendarDays size={21} />
                        </IconBox>

                        <p className="mt-3 text-[12px] font-extrabold text-[#142D43]">
                          Journée libre
                        </p>

                        <p className="mx-auto mt-1 max-w-[220px] text-[10px] leading-5 text-[#8191A0]">
                          Sélectionnez un jour marqué dans le calendrier pour consulter ses entretiens.
                        </p>
                      </div>
                    )}
                  </div>
                </section>

                {/* PROCHAINS ENTRETIENS */}

                {upcoming.length > 0 && (
                  <section className="overflow-hidden rounded-2xl border border-[#E2EAF0] bg-white shadow-sm">
                    <div className="border-b border-[#E8EDF2] px-4 py-3.5">
                      <h3 className="text-[12px] font-extrabold text-[#142D43]">
                        Prochains entretiens
                      </h3>
                    </div>

                    <ul className="space-y-1 p-2">
                      {upcoming.map((ev) => (
                        <li key={ev.key}>
                          <button
                            type="button"
                            onClick={() => focusEvent(ev)}
                            className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#F5F8FA]"
                          >
                            <span
                              className={cx(
                                "flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg",
                                toneOf(ev).soft
                              )}
                            >
                              <b className="text-[15px] font-extrabold leading-none">
                                {ev.start.getDate()}
                              </b>

                              <span className="mt-0.5 text-[9px] font-bold uppercase">
                                {ev.start.toLocaleDateString("fr-FR", {
                                  month: "short",
                                }).replace(".", "")}
                              </span>
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-extrabold text-[#142D43]">
                                {ev.org || "Entreprise"}
                              </span>

                              <span className="mt-1 block truncate text-[10px] font-medium text-[#8191A0]">
                                {hm(ev.start)} · {ev.origin?.label}
                              </span>
                            </span>

                            <ChevronRight
                              size={15}
                              className="shrink-0 text-[#AAB7C2]"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

              </aside>
            </div>
          </>
        )}
      </main>

      {/* MODAL RÉSERVATION */}

      <Modal
        open={!!pick}
        onClose={() => !busy && setPick(null)}
        title="Confirmer ce créneau"
        subtitle={pick?.org}
        footer={
          <>
            <Btn
              variant="ghost"
              onClick={() => setPick(null)}
            >
              Annuler
            </Btn>

            <Btn
              loading={busy}
              onClick={book}
            >
              Confirmer le créneau
            </Btn>
          </>
        }
      >
        {pick && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-[#DCEBE8] bg-[#F1F9F8] p-4">
              <DateBlock date={pick.start} size={64} />

              <div>
                <p className="text-[13px] font-extrabold text-[#142D43]">
                  {longDay(pick.start)}
                </p>

                <p className="mt-1 text-[11px] font-semibold text-[#536B80]">
                  {hm(pick.start)} – {hm(pick.end)} · {pick.duration_minutes || 30} min
                </p>

                <p className="mt-1 text-[10px] text-[#8191A0]">
                  {MODE_LABEL[pick.mode] || "Visio"}
                </p>
              </div>
            </div>

            <p className="text-[11px] leading-6 text-[#536B80]">
              {pick.mode === "video"
                ? "Un lien de visioconférence sera généré après confirmation. "
                : ""}
              Les autres créneaux de cette démarche ne seront plus proposés.
            </p>
          </div>
        )}
      </Modal>

      {/* SUCCÈS */}

      <FullScreenSuccess
        open={!!success}
        title={success?.title}
        text={success?.text}
        primaryLabel="Continuer"
        onPrimary={() => setSuccess(null)}
      />

      {/* ERREUR */}

      <Modal
        open={!!failure}
        onClose={() => setFailure("")}
        title="Action impossible"
        footer={
          <Btn onClick={() => setFailure("")}>
            Fermer
          </Btn>
        }
      >
        <p className="text-[12px] leading-6 text-[#16324F]">
          {failure}
        </p>
      </Modal>
    </AppShell>
  );
}
