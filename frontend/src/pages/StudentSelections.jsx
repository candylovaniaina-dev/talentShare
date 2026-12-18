import React, { useCallback, useEffect, useMemo, useState } from "react";
// ✅ MODIF : ajout de useParams
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BadgeCheck, CalendarClock, CalendarDays, CalendarPlus, Check,
  Clock, Copy, FileSearch, FileSignature,
  GraduationCap, Loader2, Mail, MapPin, Phone, Globe,
  University, UserCheck, Users, Video, ArrowUpRight,
  BriefcaseBusiness, History,
  CircleCheck, CalendarCheck, ArrowRight, ExternalLink,
  TrendingUp, RefreshCw, ChevronRight, Home, ArrowLeft
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import CompanyProfileModal from "../components/university/CompanyProfileModal";

import {
  JAKARTA, Photo,
  TYPE_LABEL, cx, errText, fmt, useJakartaFont
} from "../components/university/uniShared";

import {
  HistoryTimeline, MODE_LABEL, dayLong, hour, toDate
} from "../components/university/InterviewParts";

import {
  Avatar, Btn, FullScreenSuccess, Modal
} from "./university/ui";

/* =========================================================
   DESIGN SYSTEM
========================================================= */

const API_BASE = "http://localhost:8001";

const CSS = `
@keyframes ts-enter {
  from { opacity:0; transform:translateY(12px); }
  to { opacity:1; transform:translateY(0); }
}
@keyframes ts-pulse {
  0%,100% { box-shadow:0 0 0 0 rgba(22,184,177,.18); }
  50% { box-shadow:0 0 0 7px rgba(22,184,177,0); }
}
.ts-enter { animation:ts-enter .4s cubic-bezier(.2,.75,.25,1) both; }
.ts-current { animation:ts-pulse 2s infinite; }
.ts-scrollbar::-webkit-scrollbar { width:5px; }
.ts-scrollbar::-webkit-scrollbar-thumb { background:#B7D9DD; border-radius:10px; }
@media(prefers-reduced-motion:reduce) { .ts-enter,.ts-current { animation:none; } }
`;

const card = "rounded-[22px] border border-[#E3EEF2] bg-white shadow-[0_5px_24px_-18px_rgba(11,34,53,.24)]";
const eyebrow = "text-[10px] font-extrabold uppercase tracking-[.13em] text-[#0F9691]";
const btnMain = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-2.5 text-[12px] font-bold text-[#0B2235] shadow-[0_5px_15px_-7px_rgba(22,184,177,.65)] transition hover:bg-[#35D0C8] disabled:opacity-50";
const btnGhost = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDE9EE] bg-white px-4 py-2.5 text-[12px] font-bold text-[#16324F] transition hover:border-[#16B8B1] hover:bg-[#F1FBFA]";

/* =========================================================
   STATUTS ET ÉTAPES
========================================================= */

const STEPS = [
  ["Étude", FileSearch],
  ["Entretien", CalendarClock],
  ["Sélection", UserCheck],
  ["Confirmation", BadgeCheck],
];

const STAGE = { interview_requested: 1, retained: 2, confirmed: 4 };
const STATUS_CHIP = { interview_requested: "Entretien", retained: "Retenu", confirmed: "Confirmé" };
const MODE_ICON = { video: Video, onsite: MapPin, phone: Phone };

/* =========================================================
   PHOTOS DE COUVERTURE
========================================================= */

function mediaUrl(value) {
  if (!value) return null;
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("data:")) return value;
  return `${API_BASE}/storage/${String(value).replace(/^\/+/, "")}`;
}

function companyCover(c) {
  if (!c) return null;
  const auto = Object.entries(c).find(
    ([k, v]) => typeof v === "string" && v && /(cover|banner|photo|image)/i.test(k) && !/logo/i.test(k)
  );
  return mediaUrl(
    c.cover_url || c.cover_image_url || c.banner_url || c.photo_url ||
    c.image_url || c.cover_path || c.banner_path || c.photo_path ||
    (auto && auto[1])
  );
}

const MEDIA_KEY = /(logo|avatar|photo|image|picture|pdp)/i;

function scanMedia(obj, requireUniv) {
  if (!obj || typeof obj !== "object") return null;
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string" && v && MEDIA_KEY.test(k)) {
      if (!requireUniv || /univ|school|etablissement|établissement/i.test(k)) return v;
    }
  }
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v) && /univ|school/i.test(k)) {
      const found = scanMedia(v, false);
      if (found) return found;
    }
  }
  return null;
}

function universityLogo(s) {
  if (!s) return null;
  const direct =
    s.university_logo_path || s.university_logo_url ||
    (s.university && typeof s.university === "object" && (s.university.logo_path || s.university.logo_url));
  return direct || scanMedia(s, true) || null;
}

function CoverPhoto({ src, alt, height = 96, children }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;

  return (
    <div
      className="relative w-full overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]"
      style={{ height }}
    >
      {showImage ? (
        <img src={src} alt={alt || ""} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <>
          <span className="pointer-events-none absolute -left-8 -top-12 h-36 w-36 rounded-full bg-white/60 blur-3xl" />
          <span className="pointer-events-none absolute right-6 top-0 h-28 w-40 rounded-full bg-[#16B8B1]/30 blur-3xl" />
          <span className="pointer-events-none absolute bottom-0 left-1/3 h-16 w-40 rounded-full bg-[#E4DCFF]/80 blur-2xl" />
        </>
      )}
      {showImage && <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B3445]/25 to-transparent" />}
      {children}
    </div>
  );
}

/* =========================================================
   TITRE PROFESSIONNEL
========================================================= */

function formatPlacementTitle(s) {
  const raw = String(s?.title || "").trim();
  if (!raw) return "Opportunité de placement";

  let title = raw.replace(/^\d+\s+étudiant(?:e)?s?\s+(?:en|de)\s+/i, "");
  const type = TYPE_LABEL[s?.offer?.type] || "";

  title = title.replace(/,\s*(?:stage|alternance|mission|CDD|CDI)\s+de\s+[\d,.]+\s+mois.*$/i, "");
  title = title.replace(/\s+/g, " ").trim().replace(/[,.]\s*$/, "");

  if (/^opportunité/i.test(title)) return title;
  if (/^stage\b/i.test(title) || /^alternance\b/i.test(title)) return title;
  if (type) return `${type} en ${title}`;
  return `Opportunité en ${title}`;
}

/* =========================================================
   UTILITAIRES
========================================================= */

const endHour = (x) => new Date(toDate(x.starts_at).getTime() + (x.duration_minutes || 30) * 60000)
  .toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const countdown = (v) => {
  const ms = toDate(v) - Date.now();
  if (ms < 0) return "En cours ou passé";
  const d = Math.floor(ms / 86400000);
  const h = Math.floor(ms / 3600000);
  if (d >= 2) return `Dans ${d} jours`;
  if (d === 1) return "Demain";
  return h >= 1 ? `Dans ${h} h` : "Dans moins d'une heure";
};

const placeOf = (x, booked) =>
  x.mode === "onsite" ? (x.location || "Lieu à préciser")
    : x.mode === "phone" ? (x.location ? `Appel au ${x.location}` : "Numéro à préciser")
      : booked ? "Lien de visioconférence disponible" : "Lien généré après confirmation";

function extractRoom(meetingUrl) {
  if (!meetingUrl) return "";
  try {
    const url = new URL(meetingUrl);
    return decodeURIComponent(url.pathname.replace(/^\//, ""));
  } catch {
    return String(meetingUrl).split("/").pop() || "";
  }
}

function interviewAppUrl(slot, user) {
  const room = extractRoom(slot.meeting_url);
  if (!room) return "";
  const params = new URLSearchParams();
  if (user?.name) params.set("name", user.name);
  if (user?.email) params.set("email", user.email);
  const qs = params.toString();
  return `/interview/${encodeURIComponent(room)}${qs ? `?${qs}` : ""}`;
}

const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (t) => String(t || "").replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

function downloadIcs(s, x) {
  const start = toDate(x.starts_at);
  const end = new Date(start.getTime() + (x.duration_minutes || 30) * 60000);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TalentShare//FR", "BEGIN:VEVENT",
    `UID:ts-${s.id}-${x.id}@talentshare.mg`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`Entretien ${s.company?.name || ""}`)}`,
    `DESCRIPTION:${esc(`${s.title}${x.meeting_url ? `\nLien : ${x.meeting_url}` : ""}`)}`,
    `LOCATION:${esc(x.mode === "video" ? x.meeting_url || "Visio" : x.location || "")}`,
    "END:VEVENT", "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: "entretien.ics" }).click();
  URL.revokeObjectURL(url);
}

/* =========================================================
   COMPOSANTS VISUELS
========================================================= */

function SectionHeading({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E8F8F7] text-[#0F9691]">
            <Icon size={17} />
          </span>
        )}
        <div>
          <h3 className="text-[14px] font-extrabold text-[#0B2235]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#71869A]">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

function StepTrack({ stage, captions = [] }) {
  return (
    <div className="px-1 py-2">
      <ol className="flex">
        {STEPS.map(([label, Icon], i) => {
          const done = stage > i;
          const current = stage === i;
          return (
            <li key={label} className="relative flex-1 text-center">
              {i > 0 && (
                <span className={cx("absolute right-1/2 top-[17px] h-[3px] w-full -translate-y-1/2 rounded-full",
                  stage >= i ? "bg-[#16B8B1]" : "bg-[#E3EDF0]")} />
              )}
              <span className={cx("relative mx-auto grid h-[35px] w-[35px] place-items-center rounded-full transition",
                done ? "bg-[#16B8B1] text-[#0B2235]"
                  : current ? "ts-current border-2 border-[#16B8B1] bg-white text-[#0F9691]"
                    : "border border-[#DCE8EC] bg-white text-[#9AACB8]")}>
                {done ? <Check size={16} strokeWidth={3} /> : <Icon size={15} />}
              </span>
              <span className={cx("mt-2 block text-[10px] font-bold",
                done || current ? "text-[#16324F]" : "text-[#91A2AD]")}>{label}</span>
              {captions[i] && <span className="mt-1 block text-[9px] font-semibold text-[#0F9691]">{captions[i]}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, image }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E9F0F3] bg-[#FAFCFD] p-3">
      {image !== undefined ? (
        <Avatar src={image} name={value} size={36} round="rounded-xl" />
      ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E4F7F5] text-[#0F9691]">
          <Icon size={16} />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-wider text-[#8295A2]">{label}</p>
        <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#16324F]">{value}</p>
      </div>
    </div>
  );
}

function DateTile({ date, booked, size = 58 }) {
  const d = toDate(date);
  return (
    <div style={{ width: size, height: size }}
      className={cx("flex shrink-0 flex-col items-center justify-center rounded-2xl",
        booked ? "bg-[#16B8B1] text-[#0B2235]" : "border border-[#DDECEF] bg-[#F0F9FA] text-[#16324F]")}>
      <b className="text-[21px] font-extrabold leading-none">{d.getDate()}</b>
      <span className="mt-1 text-[9px] font-bold uppercase">{d.toLocaleDateString("fr-FR", { month: "short" })}</span>
    </div>
  );
}

/* =========================================================
   HEADER DYNAMIQUE + KPI
========================================================= */

function PageHeader({ current, syncedAt, onReload, busy, statusFilter, setStatusFilter, rows }) {
  const companyName = current?.company?.name || "Sélection";
  const statusLabel = STATUS_CHIP[current?.status] || "Suivi";

  const statuses = [
    ["all", "Tous", rows.length],
    ["interview_requested", "Entretien", rows.filter(r => r.status === "interview_requested").length],
    ["retained", "Retenu", rows.filter(r => r.status === "retained").length],
    ["confirmed", "Confirmé", rows.filter(r => r.status === "confirmed").length],
  ];

  return (
    <section className="space-y-4">
      {/* ✅ MODIF : Breadcrumb cliquable */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-[#71869A]">
        <Link to="/dashboard" className="inline-flex items-center gap-1 hover:text-[#0F9691]">
         Accueil
        </Link>
        <ChevronRight size={12} className="opacity-60" />
        <Link to="/my-selections" className="hover:text-[#0F9691]">
          Mes entretiens
        </Link>
        <ChevronRight size={12} className="opacity-60" />
        <span className="truncate text-[#0B2235]">{companyName}</span>
      </nav>

      {/* Titre + actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-extrabold tracking-tight text-[#0B2235] sm:text-[28px]">
            Mes entretiens
          </h1>
          <p className="mt-1 text-[12.5px] font-medium text-[#71869A]">
            Suivez vos placements et choisissez vos créneaux d'entretien.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCECEF] bg-white px-3 py-1.5 text-[10.5px] font-bold text-[#36536B]">
            <span className="h-2 w-2 rounded-full bg-[#16B8B1]" />
            {syncedAt ? `Mis à jour à ${syncedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "Chargement…"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F7F5] px-3 py-1.5 text-[10.5px] font-extrabold text-[#0F817A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" /> {statusLabel}
          </span>
        </div>
      </div>

      {/* Filtres statut */}
      {rows.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {statuses.map(([id, label, n]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              aria-pressed={statusFilter === id}
              className={cx(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition",
                statusFilter === id
                  ? "border-transparent bg-[#0F9691] text-white"
                  : "border-[#E1ECF0] bg-white text-[#36536B] hover:border-[#16B8B1]"
              )}
            >
              {label}
              <span className={cx(
                "rounded-full px-1.5 text-[10px] tabular-nums",
                statusFilter === id ? "bg-white/25 text-white" : "bg-[#F0F7F9] text-[#36536B]"
              )}>{n}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Overview({ rows, current }) {
  const toPlan = rows.filter((s) => s.status === "interview_requested" && !s.slots.some((x) => x.status === "booked")).length;
  const planned = rows.filter((s) => s.slots.some((x) => x.status === "booked")).length;
  const confirmed = rows.filter((s) => s.status === "confirmed").length;

  const stageCurrent = STAGE[current?.status] ?? 0;
  const stagePercent = current?.status === "confirmed" ? 100 : Math.round((stageCurrent / 3) * 100);

  const tiles = [
    [Users, "Placements proposés", rows.length, "Profils proposés", "text-[#0F9691] bg-[#E5F7F6]"],
    [CalendarCheck, "Entretiens réservés", planned, `${planned ? "1 créneau(x) réservé" : "Aucun entretien"}`, "text-[#36536B] bg-[#EAF2FC]"],
    [CalendarClock, "À planifier", toPlan, `${toPlan ? "En attente de choix" : "Rien à planifier"}`, "text-[#8A6A16] bg-[#FFF7E6]"],
    [TrendingUp, "Progression globale", `${stagePercent}%`, STATUS_CHIP[current?.status] || "Suivi", "text-[#5B3DBB] bg-[#F1ECFF]"],
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map(([Icon, label, value, sub, color]) => (
        <div key={label} className="flex items-center gap-3 rounded-2xl border border-[#E4EEF2] bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", color)}>
            <Icon size={19} />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8295A2]">{label}</p>
            <p className="text-[23px] font-extrabold leading-none text-[#0B2235]">{value}</p>
            <p className="mt-1 truncate text-[10px] font-semibold text-[#71869A]">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   SÉLECTEUR DE PLACEMENT
========================================================= */

function Selector({ rows, activeId, onSelect }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {rows.map((s) => {
        const active = s.id === activeId;
        return (
          <button key={s.id} type="button" onClick={() => onSelect(s.id)}
            className={cx("flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition",
              active ? "border-[#16B8B1] bg-[#EAF9F8]" : "border-[#E5EDF0] bg-white hover:border-[#16B8B1]")}>
            <Photo src={s.company?.logo_url} name={s.company?.name} size={34} round="rounded-lg" />
            <span>
              <span className="block max-w-[155px] truncate text-[11px] font-extrabold text-[#16324F]">{s.company?.name}</span>
              <span className="text-[10px] font-semibold text-[#0F9691]">{STATUS_CHIP[s.status] || s.status}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* =========================================================
   CRÉNEAUX D'ENTRETIEN
========================================================= */

function SlotCard({ x, busy, onPick }) {
  const Icon = MODE_ICON[x.mode] || Video;
  return (
    <li className="rounded-2xl border border-[#E4EDF1] bg-white p-3.5 transition hover:border-[#16B8B1] hover:shadow-[0_8px_22px_-15px_rgba(22,184,177,.5)]">
      <div className="flex items-center gap-3">
        <DateTile date={x.starts_at} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-extrabold capitalize text-[#16324F]">{dayLong(x.starts_at)}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#71869A]">{hour(x.starts_at)} à {endHour(x)}</p>
          <p className="mt-0.5 text-[10px] font-bold text-[#0F9691]">{countdown(x.starts_at)}</p>
        </div>
      </div>
      <div className="my-3 flex flex-wrap gap-2">
        <span className="flex items-center gap-1.5 rounded-lg bg-[#F0F7F9] px-2.5 py-1.5 text-[10px] font-semibold text-[#36536B]">
          <Icon size={12} className="text-[#0F9691]" />{MODE_LABEL[x.mode] || "Visio"}
        </span>
        <span className="flex items-center gap-1.5 rounded-lg bg-[#F0F7F9] px-2.5 py-1.5 text-[10px] font-semibold text-[#36536B]">
          <Clock size={12} className="text-[#0F9691]" />{x.duration_minutes || 30} min
        </span>
      </div>
      <p className="mb-3 text-[10.5px] text-[#71869A]">{placeOf(x, false)}</p>
      <button type="button" disabled={busy} onClick={() => onPick(x)} className={cx(btnMain, "w-full")}>
        Choisir ce créneau<ArrowRight size={13} />
      </button>
    </li>
  );
}

/* =========================================================
   ENTRETIEN RÉSERVÉ
========================================================= */

function BookedCard({ s, x, user }) {
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const joinHref = interviewAppUrl(x, user);

  const copy = () => {
    const rawRoom = extractRoom(x.meeting_url);
    const directUrl = `https://${x.meeting_url?.replace(/^https?:\/\//, "").split("/")[0] || "meet.jit.si"}/${rawRoom}`;
    navigator.clipboard?.writeText(directUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const join = (e) => {
    e.preventDefault();
    if (joinHref) navigate(joinHref);
  };

  const Icon = MODE_ICON[x.mode] || Video;

  return (
    <div className="rounded-2xl border border-[#B9E9E5] bg-[#F0FBFA] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <DateTile date={x.starts_at} booked size={62} />
        <div className="min-w-0 flex-1">
          <span className={eyebrow}>Entretien confirmé</span>
          <h4 className="mt-1 text-[14px] font-extrabold capitalize text-[#0B2235]">{dayLong(x.starts_at)}</h4>
          <p className="text-[11px] font-semibold text-[#36536B]">
            {hour(x.starts_at)} à {endHour(x)}{" · "}{x.duration_minutes || 30} min
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[10px] text-[#71869A]">
            <Icon size={12} />{MODE_LABEL[x.mode] || "Visio"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {x.mode === "video" && x.meeting_url && (
          <>
            <a href={joinHref} onClick={join} className={btnMain}>
              <Video size={14} />Rejoindre la visio
            </a>
            <button type="button" onClick={copy} className={btnGhost}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Lien copié" : "Copier le lien"}
            </button>
          </>
        )}
        <button type="button" onClick={() => downloadIcs(s, x)} className={btnGhost}>
          <CalendarPlus size={14} />Ajouter à mon agenda
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   CONTACT ENTREPRISE
========================================================= */

const ContactRow = ({ icon: Icon, children }) => (
  <li className="flex items-center gap-2.5 text-[11px] font-medium text-[#36536B]">
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EAF8F7] text-[#0F9691]">
      <Icon size={14} />
    </span>
    <span className="min-w-0 truncate">{children}</span>
  </li>
);

/* =========================================================
   ESPACE PRINCIPAL DU PLACEMENT
========================================================= */

function Workspace({ s, busy, onPick, onAvailability, user, onOpenCompany }) {
  const stage = STAGE[s.status] ?? 0;
  const booked = s.slots.find((x) => x.status === "booked");
  const proposed = s.slots.filter((x) => x.status === "proposed" && toDate(x.starts_at) > new Date());

  const company = s.company || {};
  const companyPhoto = companyCover(company);
  const universityPhoto = universityLogo(s);

  const contact = [
    [Mail, company.email],
    [Phone, company.phone],
    [Globe, company.website],
  ].filter(([, value]) => value);

  const title = formatPlacementTitle(s);

  const infos = [
    [GraduationCap, "Type", TYPE_LABEL[s.offer?.type]],
    [Clock, "Durée", s.offer?.duration_months ? `${s.offer.duration_months} mois` : null],
    [CalendarDays, "Début souhaité", s.start_date || s.offer?.available_from ? fmt(s.start_date || s.offer.available_from) : null],
  ].filter(([, , value]) => value);

  const captions = [];
  if (booked) {
    captions[1] = `${toDate(booked.starts_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${hour(booked.starts_at)}`;
  } else if (proposed.length) {
    captions[1] = `${proposed.length} créneau${proposed.length > 1 ? "x" : ""}`;
  }

  let next;
  if (s.status === "confirmed") {
    next = ["Placement confirmé", "Votre accueil est confirmé. Consultez votre convention et suivez les prochaines formalités."];
  } else if (s.status === "retained") {
    next = s.student_available
      ? ["Disponibilité confirmée", "Votre convention tripartite est en préparation. Vous serez informé de son évolution."]
      : ["Confirmez votre disponibilité", `${company.name} souhaite vous accueillir. Indiquez si vous êtes disponible pour poursuivre le placement.`];
  } else if (booked) {
    next = ["Préparez votre entretien", "Votre entretien est planifié. Consultez les informations pratiques et rejoignez la réunion à l'heure prévue."];
  } else if (proposed.length) {
    next = ["Choisissez votre créneau", `${company.name} vous propose ${proposed.length} créneau${proposed.length > 1 ? "x" : ""} pour votre entretien.`];
  } else {
    next = ["En attente de créneaux", "L'entreprise prépare de nouvelles disponibilités. Vous serez notifié dès qu'un créneau sera proposé."];
  }

  const statusClass =
    s.status === "confirmed" ? "bg-[#E7F7F5] text-[#0F817A]"
      : s.status === "retained" ? "bg-[#EAF2FC] text-[#345C8B]"
        : "bg-[#F0F5F7] text-[#567184]";

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">

      {/* COLONNE PRINCIPALE */}
      <div className="min-w-0 space-y-4">

        {/* CARTE DU PLACEMENT */}
        <section className={cx(card, "ts-enter overflow-hidden")}>
          <div className="border-b border-[#EAF0F3] p-5 sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <Photo src={company.logo_url} name={company.name} size={54} round="rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className={eyebrow}>OPPORTUNITÉ PROPOSÉE PAR VOTRE UNIVERSITÉ</p>
                <h2 className="mt-1.5 text-[19px] font-extrabold leading-snug tracking-tight text-[#0B2235]">{title}</h2>
                <p className="mt-1.5 text-[11.5px] font-medium text-[#71869A]">
                  {company.name}{company.sector ? ` · ${company.sector}` : ""}{company.city ? ` · ${company.city}` : ""}
                </p>
              </div>
              <span className={cx("shrink-0 rounded-lg px-3 py-1.5 text-[10px] font-bold", statusClass)}>
                {STATUS_CHIP[s.status] || s.status}
              </span>
            </div>

            {infos.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {infos.map(([Icon, label, value, image]) => (
                  <InfoTile key={label} icon={Icon} label={label} value={value} image={image} />
                ))}
              </div>
            )}
          </div>

          <div className="p-5 sm:px-6">
            <SectionHeading icon={History} title="Suivi de votre candidature" subtitle="Visualisez les différentes étapes de votre placement." />
            <div className="rounded-xl border border-[#EAF0F3] bg-[#FAFCFD] px-3 py-4 sm:px-5">
              <StepTrack stage={stage} captions={captions} />
            </div>
          </div>
        </section>

        {/* PROCHAINE ÉTAPE */}
        <section className={cx(card, "ts-enter p-5 sm:p-6")} style={{ animationDelay: ".06s" }}>
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E5F7F6] text-[#0F9691]">
              <ArrowRight size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={eyebrow}>PROCHAINE ÉTAPE</p>
              <h3 className="mt-1 text-[15px] font-extrabold text-[#0B2235]">{next[0]}</h3>
              <p className="mt-1 text-[11.5px] leading-5 text-[#71869A]">{next[1]}</p>
            </div>
          </div>

          <div className="mt-4">
            {s.status === "interview_requested" && booked && <BookedCard s={s} x={booked} user={user} />}

            {s.status === "interview_requested" && !booked && proposed.length > 0 && (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[11px] font-extrabold text-[#16324F]">CRÉNEAUX DISPONIBLES</p>
                  <span className="rounded-full bg-[#E8F8F7] px-2.5 py-1 text-[10px] font-bold text-[#0F9691]">
                    {proposed.length} proposé(s)
                  </span>
                </div>
                <ul className="grid gap-3 md:grid-cols-2">
                  {proposed.map((x) => (
                    <SlotCard key={x.id} x={x} busy={busy} onPick={(slot) => onPick(s, slot)} />
                  ))}
                </ul>
              </div>
            )}

            {s.status === "retained" && !s.student_available && (
              <div className="flex flex-wrap gap-2">
                <Btn loading={busy} onClick={() => onAvailability(s.id, true)}>
                  <Check size={14} />Je suis disponible
                </Btn>
                <Btn variant="ghost" disabled={busy} onClick={() => onAvailability(s.id, false)}>
                  Je ne suis plus disponible
                </Btn>
              </div>
            )}

            {s.status === "retained" && s.student_available && (
              <div className="flex items-center gap-2 rounded-xl border border-[#CDEBE6] bg-[#F0FAF8] p-3 text-[11px] font-semibold text-[#287C75]">
                <CircleCheck size={17} />Votre disponibilité a été communiquée.
              </div>
            )}

            {s.status === "confirmed" && s.convention_id && (
              <Link to={`/conventions/${s.convention_id}`} className={btnMain}>
                <FileSignature size={15} />Consulter ma convention<ArrowUpRight size={14} />
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* COLONNE LATÉRALE */}
      <aside className="space-y-4 xl:sticky xl:top-5">

        {/* ENTREPRISE */}
        <section className={cx(card, "ts-enter overflow-hidden")} style={{ animationDelay: ".08s" }}>
          <CoverPhoto src={companyPhoto} alt={`Photo de ${company.name || "l'entreprise"}`} height={112} />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <Photo src={company.logo_url} name={company.name} size={44} round="rounded-xl" />
              <div className="min-w-0">
                <p className={eyebrow}>ENTREPRISE</p>
                <h3 className="truncate text-[14px] font-extrabold text-[#0B2235]">{company.name}</h3>
                <p className="truncate text-[10.5px] text-[#71869A]">
                  {[company.sector, company.city].filter(Boolean).join(" · ") || "Entreprise partenaire"}
                </p>
              </div>
            </div>

            {contact.length > 0 && (
              <ul className="mt-4 space-y-2.5 border-t border-[#EAF0F3] pt-3">
                {contact.map(([Icon, value], i) => (
                  <ContactRow key={i} icon={Icon}>{value}</ContactRow>
                ))}
              </ul>
            )}

            {company.id && (
              <button
                type="button"
                onClick={() => onOpenCompany(company.id)}
                className={cx(btnGhost, "mt-4 w-full")}
              >
                Voir le profil de l'entreprise
                <ExternalLink size={13} />
              </button>
            )}
          </div>
        </section>

        {/* UNIVERSITÉ */}
        {s.university && (
          <section className={cx(card, "ts-enter overflow-hidden")} style={{ animationDelay: ".12s" }}>
            <div className="flex items-center gap-3 p-4">
              <Avatar src={universityPhoto} name={s.university} size={52} round="rounded-xl" />
              <div className="min-w-0">
                <p className={eyebrow}>VOTRE UNIVERSITÉ</p>
                <p className="mt-0.5 truncate text-[13px] font-extrabold text-[#16324F]">{s.university}</p>
                <p className="mt-0.5 text-[10px] text-[#71869A]">Suivi de votre placement</p>
              </div>
            </div>
          </section>
        )}

        {/* HISTORIQUE */}
        <section className={cx(card, "ts-enter p-4")} style={{ animationDelay: ".16s" }}>
          <SectionHeading icon={History} title="Historique" subtitle={`${s.history?.length || 0} événement(s)`} />
          <HistoryTimeline events={s.history || []} className="ts-scrollbar max-h-[360px] overflow-y-auto pr-1" />
        </section>
      </aside>
    </div>
  );
}

/* =========================================================
   PAGE PRINCIPALE
========================================================= */

export default function StudentSelections() {
  useJakartaFont();
  const { user } = useAuth();
  // ✅ MODIF : lecture du paramètre d'URL
  const { id } = useParams();

  const [rows, setRows] = useState(null);
  // ✅ MODIF : activeId initialisé depuis l'URL
  const [activeId, setActiveId] = useState(id ? Number(id) : null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [failure, setFailure] = useState("");
  const [pick, setPick] = useState(null);
  const [companyModal, setCompanyModal] = useState(null);
  const [syncedAt, setSyncedAt] = useState(new Date());

  // ✅ MODIF : synchro si l'URL change
  useEffect(() => {
    if (id) setActiveId(Number(id));
  }, [id]);

  const load = useCallback(() =>
    api.get("/student/university-selections")
      .then((r) => { setRows(r.data.selections || []); setSyncedAt(new Date()); })
      .catch((e) => { setRows((p) => p || []); setFailure(errText(e)); }),
    []
  );

  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [load]);

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      const r = await fn();
      setSuccess(typeof ok === "function" ? ok(r) : ok);
      await load();
    } catch (e) {
      setFailure(errText(e));
    } finally {
      setBusy(false);
      setPick(null);
    }
  };

  const book = () => run(
    () => api.put(`/student/university-selections/${pick.s.id}/slots/${pick.slot.id}`),
    (r) => ({
      title: "Entretien confirmé",
      text: r.data?.meeting_url
        ? "Votre créneau est réservé. Le lien de visioconférence est disponible sur cette page. L'entreprise et votre université ont été prévenues."
        : "Votre créneau est réservé. L'entreprise et votre université ont été prévenues.",
    })
  );

  const availability = (id, available) => run(
    () => api.put(`/student/university-selections/${id}/availability`, { available }),
    available
      ? { title: "Disponibilité confirmée", text: "Votre convention tripartite est en préparation." }
      : { title: "Réponse transmise", text: "Votre indisponibilité a été communiquée à l'entreprise et à votre université." }
  );

  const filteredRows = useMemo(() => {
    if (!rows) return [];
    return statusFilter === "all" ? rows : rows.filter((r) => r.status === statusFilter);
  }, [rows, statusFilter]);

  // ✅ MODIF : priorité à l'id de l'URL si présent
  const current = useMemo(() => {
    if (!rows) return null;
    if (id) {
      const fromUrl = rows.find((r) => String(r.id) === String(id));
      if (fromUrl) return fromUrl;
    }
    return filteredRows.find((r) => r.id === activeId) || filteredRows[0] || rows?.[0];
  }, [filteredRows, activeId, rows, id]);

  return (
    <AppShell>
      <style>{CSS}</style>

      <main className={cx(JAKARTA, "mx-auto w-full max-w-[1600px] space-y-5 px-2 pb-10 pt-4 sm:px-4")}>
        {rows === null ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <Loader2 size={30} className="animate-spin text-[#16B8B1]" />
          </div>
        ) : rows.length === 0 ? (
          <>
            <PageHeader
              current={null}
              syncedAt={syncedAt}
              onReload={load}
              busy={busy}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              rows={[]}
            />
            <div className={cx(card, "mx-auto max-w-xl p-10 text-center")}>
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#E5F7F6] text-[#0F9691]">
                <CalendarClock size={25} />
              </span>
              <h2 className="mt-4 text-[17px] font-extrabold text-[#0B2235]">Aucun entretien pour le moment</h2>
              <p className="mx-auto mt-2 max-w-sm text-[12px] leading-6 text-[#71869A]">
                Aucune entreprise n'a encore donné suite à votre profil.
                Vous serez notifié dès qu'une proposition sera disponible.
              </p>
            </div>
          </>
        ) : (
          <>
            <PageHeader
              current={current}
              syncedAt={syncedAt}
              onReload={load}
              busy={busy}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              rows={rows}
            />

            <Overview rows={rows} current={current} />

            {filteredRows.length > 1 && (
              <div>
                <SectionHeading
                  icon={BriefcaseBusiness}
                  title="Mes propositions"
                  subtitle="Sélectionnez une entreprise pour consulter son suivi."
                />
                <Selector rows={filteredRows} activeId={current?.id} onSelect={setActiveId} />
              </div>
            )}

            {current && (
              <Workspace
                key={current.id}
                s={current}
                busy={busy}
                user={user}
                onPick={(sel, slot) => setPick({ s: sel, slot })}
                onAvailability={availability}
                onOpenCompany={(id) => setCompanyModal(id)}
              />
            )}
          </>
        )}
      </main>

      {/* MODAL CONFIRMATION CRÉNEAU */}
      <Modal
        open={!!pick}
        onClose={() => setPick(null)}
        title="Confirmer ce créneau"
        subtitle={pick?.s.company?.name}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setPick(null)}>Annuler</Btn>
            <Btn loading={busy} onClick={book}>Confirmer le créneau</Btn>
          </>
        }
      >
        {pick && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-[#CDEBE6] bg-[#F0FAF9] p-4">
              <DateTile date={pick.slot.starts_at} booked />
              <div>
                <p className="text-[14px] font-extrabold capitalize text-[#0B2235]">{dayLong(pick.slot.starts_at)}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#36536B]">
                  {hour(pick.slot.starts_at)}{" à "}{endHour(pick.slot)}{" · "}{pick.slot.duration_minutes || 30} min
                </p>
                <p className="mt-1 text-[10px] text-[#71869A]">{MODE_LABEL[pick.slot.mode] || "Visio"}</p>
              </div>
            </div>
            <p className="text-[11.5px] leading-6 text-[#36536B]">
              {pick.slot.mode === "video" ? "Un lien de visioconférence sera généré après confirmation. " : ""}
              Les autres créneaux ne seront plus proposés.
              L'entreprise et votre université seront informées de votre choix.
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
        footer={<Btn onClick={() => setFailure("")}>Fermer</Btn>}
      >
        <p className="text-[12px] leading-6 text-[#16324F]">{failure}</p>
      </Modal>

      {/* MODAL PROFIL ENTREPRISE */}
      {companyModal && (
        <CompanyProfileModal
          companyId={companyModal}
          fallback={current?.company || null}
          onClose={() => setCompanyModal(null)}
        />
      )}
    </AppShell>
  );
}