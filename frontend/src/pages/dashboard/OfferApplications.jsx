import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Loader2, Mail, Phone, Calendar, CalendarDays, Check, X, Video,
  UserCheck, Eye, FileText, Download, Users, Send, RefreshCw, Search,
  StickyNote, Inbox, LayoutGrid, List as ListIcon, GripVertical, ChevronRight,
  FolderOpen, MapPin, ArrowRight, Paperclip,
} from "lucide-react";

import AppShell from "../../components/layout/AppShell";
import ScheduleInterviewModal from "../../components/ScheduleInterviewModal";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import Toast from "../../components/ui/Toast";

/* ============================================
   Design tokens — Premium Floating Glass
============================================ */
// Panneau flottant blanc nacré
const PANEL =
  "rounded-[28px] border border-white bg-gradient-to-b from-white/90 to-white/60 shadow-[0_1px_0_#fff_inset,0_28px_60px_-36px_rgba(16,45,67,.35)] backdrop-blur-2xl dark:border-white/10 dark:from-white/10 dark:to-white/5";
const BTN =
  "bg-[#2CC4BE] text-[#062B33] shadow-sm shadow-[#16B8B1]/30 transition hover:bg-[#22B3AD] active:scale-[0.98]";
const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-1";
const iconBtn =
  "inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 text-slate-500 ring-1 ring-[#102D43]/[.08] transition hover:bg-white hover:text-[#0F9691] hover:ring-[#16B8B1]/40 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";

const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

/* ============================================
   Configuration — chaque étape a sa teinte d'accent
============================================ */
const ORDER = ["sent", "viewed", "shortlisted", "interview", "accepted", "rejected"];
const STEPS = ["sent", "viewed", "shortlisted", "interview", "accepted"];
const CLOSED = ["accepted", "rejected"];

const STATUS = {
  sent: { label: "Envoyée", plural: "Envoyées", icon: Send, step: 1, accent: "#8A9BB4", ink: "#4F6179" },
  viewed: { label: "Consultée", plural: "Consultées", icon: Eye, step: 2, accent: "#4DB3E6", ink: "#1B78AB" },
  shortlisted: { label: "Présélectionnée", plural: "Présélectionnées", icon: UserCheck, step: 3, accent: "#2CC4BE", ink: "#0B8680" },
  interview: { label: "Entretien", plural: "Entretiens", icon: Video, step: 4, accent: "#7C8CF0", ink: "#4856C9" },
  accepted: { label: "Acceptée", plural: "Acceptées", icon: Check, step: 5, accent: "#1FB58A", ink: "#0C7F5E" },
  rejected: { label: "Refusée", plural: "Refusées", icon: X, step: 0, accent: "#E58C9C", ink: "#B8475D" },
};

const NEXT = {
  sent: { to: "viewed", label: "Marquer consultée" },
  viewed: { to: "shortlisted", label: "Présélectionner" },
  shortlisted: { to: "interview", label: "Planifier un entretien" },
  interview: { to: "accepted", label: "Accepter" },
};

const GROUPS = { todo: ["sent", "viewed"], progress: ["shortlisted", "interview"], done: ["accepted", "rejected"] };
const TABS = [
  { id: "all", label: "Toutes" },
  { id: "todo", label: "À traiter" },
  { id: "progress", label: "En cours" },
  { id: "done", label: "Terminées" },
];
const ACTIONS = [
  { key: "viewed", label: "Marquer consultée", icon: Eye },
  { key: "shortlisted", label: "Présélectionner", icon: UserCheck },
  { key: "accepted", label: "Accepter", icon: Check, tone: "ok" },
  { key: "rejected", label: "Refuser", icon: X, tone: "no" },
];

const CSS = `
@keyframes oa-slide { from { transform: translateX(32px); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes oa-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes oa-rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
.oa-slide { animation: oa-slide .26s cubic-bezier(.22,1,.36,1) both }
.oa-fade { animation: oa-fade .18s ease-out both }
.oa-rise { animation: oa-rise .4s ease-out both }
.oa-noscroll { scrollbar-width: thin; scrollbar-color: rgba(15,150,145,.3) transparent }
@media (prefers-reduced-motion: reduce) { .oa-slide, .oa-fade, .oa-rise { animation: none } }
`;

/* ============================================
   Utilitaires
============================================ */
const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const formatDate = (v, options = {}) => {
  const d = toDate(v);
  if (!d) return "Date inconnue";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", ...options });
};
const fmtLong = (v) => toDate(v)?.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) || "";
const fmtTime = (v) => toDate(v)?.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) || "";
const ago = (v) => {
  const d = toDate(v);
  if (!d) return "Date inconnue";
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "Aujourd’hui";
  if (days === 1) return "Hier";
  if (days < 7) return `Il y a ${days} j`;
  return formatDate(v, { year: undefined });
};
const getInitials = (name) =>
  (name || "?").trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

/* Avatars : dégradés turquoise / bleu pétrole / bleu ciel */
const TONES = [
  "from-[#36CFC9] to-[#0F9691]",
  "from-[#3B8FB5] to-[#0E7180]",
  "from-[#5EE0DA] to-[#16B8B1]",
  "from-[#16B8B1] to-[#0E7180]",
  "from-[#0F9691] to-[#17405F]",
  "from-[#7FB6E8] to-[#3B8FB5]",
];
const toneOf = (s = "") => TONES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];

const canDrop = (app, to) => {
  if (!app || CLOSED.includes(app.status) || to === app.status) return false;
  if (to === "rejected") return true;
  return STATUS[to].step > STATUS[app.status].step;
};

const headlineOf = (app, name) => {
  const h = app.profile?.headline;
  return h && h.toLowerCase() !== name.toLowerCase() ? h : "";
};

/* ============================================
   Petits composants
============================================ */
function Avatar({ name, user, profile, size = "md", accent }) {
  const [imageFailed, setImageFailed] = useState(false);
  const sizes = { sm: "h-10 w-10 text-xs", md: "h-10 w-10 text-xs", lg: "h-16 w-16 text-lg" };
  const rawPhoto =
    profile?.avatar_path || user?.avatar_path || user?.avatar_url || user?.profile_photo_url ||
    user?.profile_picture || user?.photo_url || user?.image_url || user?.avatar ||
    profile?.avatar_url || profile?.profile_photo_url || profile?.profile_picture || profile?.photo_url || null;
  const photoSrc = rawPhoto
    ? /^(https?:|data:|blob:)/i.test(rawPhoto)
      ? rawPhoto
      : rawPhoto.startsWith("/")
      ? rawPhoto
      : `/storage/${rawPhoto.replace(/^storage\//, "")}`
    : null;

  return (
    <span
      className={`${sizes[size]} relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${toneOf(name)} font-bold text-white`}
      style={{ boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${alpha(accent || "#36CFC9", 0.35)}` }}
    >
      {photoSrc && !imageFailed ? (
        <img src={photoSrc} alt={name} className="h-full w-full object-cover" onError={() => setImageFailed(true)} />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

function StatusPill({ status, small = false }) {
  const cfg = STATUS[status] || STATUS.sent;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold ${small ? "px-2 py-0.5 text-[10.5px]" : "px-2.5 py-1 text-xs"}`}
      style={{ background: alpha(cfg.accent, 0.16), color: cfg.ink }}
    >
      <Icon size={small ? 10 : 12} strokeWidth={2.6} /> {cfg.label}
    </span>
  );
}

/* Pièces jointes : icônes compactes */
function AttachIcons({ app }) {
  if (!app.cover_letter && !app.cv_path && !app.portfolio) return null;
  const chip = "flex h-6 w-6 items-center justify-center rounded-lg bg-[#102D43]/[.05] text-slate-500 dark:bg-white/10 dark:text-slate-400";
  return (
    <span className="inline-flex items-center gap-1">
      {app.cv_path && <span title="CV joint" className={chip}><FileText size={12} /></span>}
      {app.cover_letter && <span title="Lettre de motivation" className={chip}><Paperclip size={12} /></span>}
      {app.portfolio && <span title="Portfolio" className={`${chip} !bg-[#16B8B1]/12 !text-[#0F9691]`}><FolderOpen size={12} /></span>}
    </span>
  );
}

/* ============================================
   Parcours de recrutement (entonnoir horizontal)
============================================ */
function Journey({ funnel }) {
  return (
    <section className={`${PANEL} oa-rise overflow-hidden`} aria-label="Parcours de recrutement">
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Parcours de recrutement</p>
        <p className="text-[11px] font-medium text-slate-400">Part des candidatures ayant atteint chaque étape</p>
      </div>
      <div className="oa-noscroll overflow-x-auto">
        <ol className="grid min-w-[780px] grid-cols-5 px-2 pb-4 pt-3">
          {funnel.map((f, i) => {
            const cfg = STATUS[f.key];
            const Icon = cfg.icon;
            return (
              <li key={f.key} className="relative px-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{ background: alpha(cfg.accent, 0.18), color: cfg.ink }}
                  >
                    <Icon size={14} strokeWidth={2.4} />
                  </span>
                  <p className="truncate text-xs font-bold text-slate-600 dark:text-slate-300">{cfg.plural}</p>
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#102D43] dark:text-white">{f.value}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
                    style={{ background: alpha(cfg.accent, 0.14), color: cfg.ink }}
                  >
                    {f.pct} %
                  </span>
                </div>
                <div className="mt-3 h-1 overflow-hidden rounded-full" style={{ background: alpha(cfg.accent, 0.15) }}>
                  <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${f.pct}%`, background: cfg.accent }} />
                </div>
                {i < funnel.length - 1 && (
                  <ChevronRight
                    size={18}
                    aria-hidden="true"
                    className="absolute right-0 top-4 z-10 translate-x-1/2 rounded-full bg-white p-0.5 text-slate-300 ring-1 ring-[#102D43]/[.06]"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ============================================
   Pipeline Kanban
============================================ */
function Column({ status, items, dragApp, draggingId, isOver, onOver, onDropTo, onOpen, onDragStart, onDragEnd, onMove }) {
  const cfg = STATUS[status];
  const Icon = cfg.icon;
  const dragging = !!dragApp;
  const allowed = canDrop(dragApp, status);

  const style = {
    background: `linear-gradient(180deg, ${alpha(cfg.accent, isOver && allowed ? 0.2 : 0.1)} 0%, rgba(255,255,255,.4) 140px)`,
    ...(dragging && allowed ? { outline: `2px dashed ${alpha(cfg.accent, isOver ? 0.9 : 0.45)}`, outlineOffset: -2 } : {}),
    ...(dragging && !allowed ? { opacity: 0.4 } : {}),
  };

  return (
    <section
      aria-label={cfg.plural}
      style={style}
      onDragOver={(e) => {
        if (!allowed) return;
        e.preventDefault();
        onOver(status);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onOver(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDropTo(status);
      }}
      className="flex flex-col rounded-[26px] border border-white/80 p-2 backdrop-blur-xl transition-all duration-200"
    >
      <header className="flex items-center justify-between px-2 pb-2.5 pt-1.5">
        <h2 className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#102D43] dark:text-slate-100">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-full"
            style={{ background: alpha(cfg.accent, 0.2), color: cfg.ink }}
          >
            <Icon size={12} strokeWidth={2.6} />
          </span>
          {cfg.plural}
        </h2>
        <span
          className="min-w-[24px] rounded-full px-2 py-0.5 text-center text-[11px] font-bold tabular-nums"
          style={{ background: alpha(cfg.accent, 0.18), color: cfg.ink }}
        >
          {items.length}
        </span>
      </header>

      <div className="oa-noscroll flex max-h-[68vh] flex-col gap-2.5 overflow-y-auto p-0.5">
        {dragging && allowed && (
          <div
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 py-3 text-xs font-bold transition"
            style={{
              borderColor: alpha(cfg.accent, isOver ? 0.8 : 0.4),
              background: alpha(cfg.accent, isOver ? 0.16 : 0.06),
              color: cfg.ink,
            }}
          >
            <Icon size={13} /> Déposer ici
          </div>
        )}

        {items.map((app) => (
          <BoardCard
            key={app.id}
            app={app}
            onOpen={() => onOpen(app.id)}
            onDragStart={() => onDragStart(app)}
            onDragEnd={onDragEnd}
            isDragging={draggingId === app.id}
            onMove={onMove}
          />
        ))}

        {items.length === 0 && !(dragging && allowed) && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-[#102D43]/10 bg-white/40 px-3 py-3 dark:bg-white/5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-300 dark:bg-white/10">
              <Icon size={13} />
            </span>
            <p className="text-xs font-medium text-slate-400">Aucun candidat</p>
          </div>
        )}
      </div>
    </section>
  );
}

function BoardCard({ app, onOpen, onDragStart, onDragEnd, isDragging, onMove }) {
  const user = app.profile?.user;
  const name = user?.name || "Candidat";
  const closed = CLOSED.includes(app.status);
  const cfg = STATUS[app.status] || STATUS.sent;
  const headline = headlineOf(app, name);
  const next = NEXT[app.status];
  const nextCfg = next ? STATUS[next.to] : null;

  return (
    <article
      draggable={!closed}
      tabIndex={0}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(app.id));
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`oa-rise group relative overflow-hidden rounded-2xl border border-white bg-white/95 shadow-[0_10px_26px_-20px_rgba(16,45,67,.5)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-24px_rgba(16,45,67,.5)] dark:border-white/10 dark:bg-white/[.08] ${focusRing} ${
        closed ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
      } ${isDragging ? "rotate-[1.5deg] scale-[.97] opacity-50" : ""}`}
    >
      {/* Liseré d'étape */}
      <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full" style={{ background: cfg.accent }} />

      <div className="p-3.5 pl-4">
        {/* Identité */}
        <div className="flex items-start gap-3">
          <Avatar name={name} user={user} profile={app.profile} accent={cfg.accent} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[13.5px] font-extrabold leading-5 text-[#102D43] dark:text-slate-100">{name}</h3>
            {headline && <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{headline}</p>}
          </div>
          {!closed && (
            <GripVertical size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100" />
          )}
        </div>

        {/* Contact */}
        {user?.email && (
          <p className="mt-2.5 flex items-center gap-1.5 truncate text-[11.5px] text-slate-500 dark:text-slate-400">
            <Mail size={12} className="shrink-0 text-slate-300" />
            <span className="truncate">{user.email}</span>
          </p>
        )}

        {/* Entretien programmé */}
        {app.status === "interview" && toDate(app.interview_at) && (
          <div
            className="mt-2.5 flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold"
            style={{ background: alpha(cfg.accent, 0.14), color: cfg.ink }}
          >
            <Video size={12} className="shrink-0" />
            <span>{fmtLong(app.interview_at)} · {fmtTime(app.interview_at)}</span>
          </div>
        )}

        {/* Méta : date, documents */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span title={formatDate(app.created_at)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <CalendarDays size={11} /> {ago(app.created_at)}
          </span>
          <span className="inline-flex items-center gap-2">
            <AttachIcons app={app} />
          </span>
        </div>

        {/* Actions révélées au survol */}
        {!closed && (
          <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 group-focus-within:grid-rows-[1fr] group-hover:grid-rows-[1fr] max-md:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <div className="mt-3 flex items-center gap-1.5 border-t border-[#102D43]/[.06] pt-3">
                {next && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMove(app, next.to);
                    }}
                    className={`inline-flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11.5px] font-bold transition hover:brightness-95 ${focusRing}`}
                    style={{ background: alpha(nextCfg.accent, 0.18), color: nextCfg.ink }}
                  >
                    <span className="truncate">{next.label}</span> <ArrowRight size={12} className="shrink-0" />
                  </button>
                )}
                <button
                  type="button"
                  title="Refuser"
                  aria-label={`Refuser ${name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(app, "rejected");
                  }}
                  className={`${iconBtn} hover:!text-rose-600 hover:!ring-rose-200 ${focusRing}`}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

/* ============================================
   Vue liste (tableau moderne)
============================================ */
const LIST_COLS = "md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.8fr)_160px_120px_90px_128px]";

function ListHeader() {
  const th = "text-[11px] font-bold uppercase tracking-wider text-slate-400";
  return (
    <div className={`hidden items-center gap-4 border-b border-[#102D43]/[.06] bg-white/50 px-5 py-3 md:grid ${LIST_COLS}`}>
      <span className={th}>Candidat</span>
      <span className={th}>E-mail</span>
      <span className={th}>Statut</span>
      <span className={th}>Reçue</span>
      <span className={th}>Pièces</span>
      <span className={`${th} text-right`}>Actions</span>
    </div>
  );
}

function ListRow({ app, onOpen, onMove }) {
  const user = app.profile?.user;
  const name = user?.name || "Candidat";
  const closed = CLOSED.includes(app.status);
  const cfg = STATUS[app.status] || STATUS.sent;

  return (
    <li className={`group grid items-center gap-x-4 gap-y-2.5 px-5 py-3.5 transition hover:bg-[#16B8B1]/[.06] ${LIST_COLS}`}>
      <button type="button" onClick={onOpen} className={`flex min-w-0 items-center gap-3 rounded-xl text-left ${focusRing}`}>
        <Avatar name={name} user={user} profile={app.profile} accent={cfg.accent} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-[#102D43] dark:text-slate-100">{name}</span>
          {headlineOf(app, name) && (
            <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">{headlineOf(app, name)}</span>
          )}
        </span>
      </button>

      <span className="flex min-w-0 items-center gap-1.5 truncate text-[13px] text-slate-500 dark:text-slate-400">
        <Mail size={13} className="shrink-0 text-slate-300" />
        <span className="truncate">{user?.email || "—"}</span>
      </span>

      <div className="flex flex-col items-start gap-1">
        <StatusPill status={app.status} />
        {app.status === "interview" && toDate(app.interview_at) && (
          <span className="text-[11px] font-semibold" style={{ color: cfg.ink }}>
            {fmtLong(app.interview_at)}, {fmtTime(app.interview_at)}
          </span>
        )}
      </div>

      <span title={formatDate(app.created_at)} className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
        {ago(app.created_at)}
      </span>

      <div className="flex items-center">
        <AttachIcons app={app} />
      </div>

      <div className="flex items-center justify-end gap-1.5">
        {!closed && (
          <>
            <button
              type="button"
              title="Accepter"
              aria-label={`Accepter ${name}`}
              onClick={() => onMove(app, "accepted")}
              className={`${iconBtn} !text-[#0C7F5E] hover:!bg-[#1FB58A]/15 ${focusRing}`}
            >
              <Check size={14} />
            </button>
            <button
              type="button"
              title="Refuser"
              aria-label={`Refuser ${name}`}
              onClick={() => onMove(app, "rejected")}
              className={`${iconBtn} hover:!text-rose-600 hover:!ring-rose-200 ${focusRing}`}
            >
              <X size={14} />
            </button>
          </>
        )}
        <button
          type="button"
          title="Ouvrir le dossier"
          aria-label={`Ouvrir le dossier de ${name}`}
          onClick={onOpen}
          className={`${iconBtn} ${focusRing}`}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </li>
  );
}

/* ============================================
   Panneau de dossier (flottant)
============================================ */
function Section({ title, icon: Icon, children }) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102D43] dark:text-slate-100">
        {Icon && <Icon size={14} className="text-slate-400" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

function ContactLink({ href, icon: Icon, children }) {
  return (
    <a
      href={href}
      className="flex items-center gap-2.5 rounded-2xl border border-white/90 bg-white/75 px-3.5 py-3 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
    >
      <Icon size={14} className="shrink-0 text-[#16B8B1]" />
      <span className="break-all">{children}</span>
    </a>
  );
}

function DocLink({ href, icon: Icon, title, subtitle, action }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/75 p-3 transition hover:bg-white hover:shadow-[0_14px_28px_-22px_rgba(15,150,145,.5)] dark:border-white/10 dark:bg-white/5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/15 text-[#0F9691]">
          <Icon size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[#102D43] dark:text-slate-100">{title}</p>
          <p className="truncate text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      <span className="shrink-0 text-slate-300 transition group-hover:text-[#16B8B1]">{action || <ChevronRight size={15} />}</span>
    </a>
  );
}

function Drawer({ app, onClose, onMove, onNotesSaved, actionLoadingId }) {
  const user = app.profile?.user;
  const name = user?.name || "Candidat";
  const cfg = STATUS[app.status] || STATUS.sent;
  const rejected = app.status === "rejected";
  const interviewDate = toDate(app.interview_at);
  const letter = app.cover_letter || "";
  const longLetter = letter.length > 420;
  const headline = headlineOf(app, name);

  const [notes, setNotes] = useState(app.recruiter_notes || "");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [notesError, setNotesError] = useState("");
  const [fullLetter, setFullLetter] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  // Sauvegarde automatique des notes (débounce 1 s)
  useEffect(() => {
    if (notes === (app.recruiter_notes || "")) {
      setSaveStatus("idle");
      return undefined;
    }

    setSaveStatus("saving");
    setNotesError("");

    const timer = setTimeout(async () => {
      try {
        await api.patch(`/applications/${app.id}/status`, { status: app.status, recruiter_notes: notes });
        onNotesSaved(app.id, notes);
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } catch (err) {
        setNotesError(err.response?.data?.message || "Impossible d'enregistrer les notes.");
        setSaveStatus("idle");
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [notes, app.id, app.status, app.recruiter_notes, onNotesSaved]);

  const canSchedule = ["sent", "viewed", "shortlisted"].includes(app.status);

  return (
    <div className="fixed inset-0 z-50 font-['Plus_Jakarta_Sans',sans-serif]" role="dialog" aria-modal="true" aria-label={`Dossier de ${name}`}>
      <div className="oa-fade absolute inset-0 bg-[#102D43]/25 backdrop-blur-[3px]" onClick={onClose} />

      <aside className="oa-slide absolute inset-y-0 right-0 flex w-full max-w-lg flex-col overflow-hidden border-white/90 bg-[#F6FBFD]/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.5)] backdrop-blur-2xl dark:bg-[#0B2235]/95 sm:inset-y-3 sm:right-3 sm:rounded-[28px] sm:border">
        <span className="absolute inset-x-0 top-0 h-1" style={{ background: cfg.accent }} />

        {/* En-tête */}
        <div className="relative overflow-hidden border-b border-[#102D43]/[.06] p-6 dark:border-white/10">
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full blur-3xl" style={{ background: alpha(cfg.accent, 0.3) }} />
          <div className="relative flex items-start gap-4">
            <Avatar name={name} user={user} profile={app.profile} size="lg" accent={cfg.accent} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-extrabold tracking-tight text-[#102D43] dark:text-white">{name}</h2>
              {headline && <p className="mt-0.5 truncate text-sm font-medium text-slate-500 dark:text-slate-400">{headline}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusPill status={app.status} />
                <span className="text-xs font-medium text-slate-400">Reçue le {formatDate(app.created_at)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les détails"
              className={`rounded-xl bg-white/80 p-2 text-slate-500 shadow-sm transition hover:bg-white hover:text-[#102D43] ${focusRing}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="oa-noscroll flex-1 space-y-7 overflow-y-auto p-6">
          <Section title="Progression">
            {rejected ? (
              <p className="flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700 dark:bg-white/5 dark:text-slate-300">
                <X size={16} /> Cette candidature a été refusée.
              </p>
            ) : (
              <ol className="flex">
                {STEPS.map((s, i) => {
                  const st = STATUS[s];
                  const done = st.step <= cfg.step;
                  const current = s === app.status;
                  const Icon = st.icon;
                  return (
                    <li key={s} className="min-w-0 flex-1">
                      <div className="flex items-center">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition"
                          style={
                            done
                              ? { background: st.accent, color: "#fff", boxShadow: current ? `0 0 0 4px ${alpha(st.accent, 0.25)}` : "none" }
                              : { background: "rgba(255,255,255,.8)", color: "#94A3B8" }
                          }
                        >
                          <Icon size={14} strokeWidth={2.5} />
                        </span>
                        {i < STEPS.length - 1 && (
                          <span className="mx-1 h-0.5 flex-1 rounded" style={{ background: st.step < cfg.step ? STATUS[STEPS[i + 1]].accent : "rgba(16,45,67,.1)" }} />
                        )}
                      </div>
                      <p className={`mt-1.5 truncate pr-1 text-[11px] ${current ? "font-bold text-[#102D43] dark:text-white" : "font-medium text-slate-400"}`}>
                        {st.label}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>

          {app.status === "interview" && interviewDate && (
            <section className="flex items-start gap-3 rounded-2xl px-4 py-3.5" style={{ background: alpha(cfg.accent, 0.12) }}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm" style={{ color: cfg.ink }}>
                <Calendar size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold" style={{ color: cfg.ink }}>Entretien programmé</p>
                <p className="mt-0.5 text-sm font-extrabold capitalize text-[#102D43] dark:text-slate-100">
                  {interviewDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à {fmtTime(app.interview_at)}
                </p>
                {app.interview_link && (
                  <a
                    href={app.interview_link}
                    target="_blank"
                    rel="noreferrer"
                    className={`mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${BTN}`}
                  >
                    <Video size={13} /> Rejoindre
                  </a>
                )}
              </div>
            </section>
          )}

          <Section title="Contact">
            <div className="space-y-2">
              {user?.email && <ContactLink href={`mailto:${user.email}`} icon={Mail}>{user.email}</ContactLink>}
              {user?.phone && <ContactLink href={`tel:${user.phone}`} icon={Phone}>{user.phone}</ContactLink>}
              {!user?.email && !user?.phone && <p className="text-sm text-slate-400">Aucune information de contact disponible.</p>}
            </div>
          </Section>

          <Section title="Documents joints">
            <div className="space-y-2">
              {app.portfolio && (
                <DocLink href={`/portfolio/${app.portfolio.public_slug}`} icon={FolderOpen} title="Portfolio" subtitle={app.portfolio.title || "Voir le portfolio"} />
              )}
              {app.cv_path && (
                <DocLink href={`/storage/${app.cv_path}`} icon={FileText} title="CV" subtitle="Consulter le document" action={<Download size={14} />} />
              )}
              {!app.portfolio && !app.cv_path && <p className="text-sm text-slate-400">Aucun document joint.</p>}
            </div>
          </Section>

          {letter && (
            <Section title="Lettre de motivation">
              <p
                className={`whitespace-pre-line rounded-2xl border border-white/90 bg-white/75 p-4 text-sm leading-6 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 ${
                  longLetter && !fullLetter ? "max-h-40 overflow-hidden" : ""
                }`}
              >
                {letter}
              </p>
              {longLetter && (
                <button
                  type="button"
                  onClick={() => setFullLetter((v) => !v)}
                  className="mt-2 text-xs font-bold text-[#0F9691] hover:underline dark:text-[#5EE0DA]"
                >
                  {fullLetter ? "Réduire" : "Lire la suite"}
                </button>
              )}
            </Section>
          )}

          <Section title="Notes internes" icon={StickyNote}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs leading-5 text-slate-400">Visibles uniquement par votre équipe de recrutement.</p>
              {saveStatus === "saving" && (
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Loader2 size={12} className="animate-spin" /> Sauvegarde…
                </span>
              )}
              {saveStatus === "saved" && (
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-[#0F9691] dark:text-[#5EE0DA]">
                  <Check size={12} /> Enregistré
                </span>
              )}
            </div>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ajoutez vos observations sur ce candidat…"
              className="w-full resize-y rounded-2xl border border-[#102D43]/[.12] bg-white/85 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
            />
            {notesError && <p role="alert" className="mt-2 text-xs font-bold text-rose-600">{notesError}</p>}
          </Section>
        </div>

        {/* Actions */}
        <div className="space-y-2 border-t border-[#102D43]/[.06] bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          {canSchedule && (
            <button
              type="button"
              onClick={() => onMove(app, "interview")}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold ${BTN} ${focusRing}`}
            >
              <Video size={16} /> Proposer un entretien
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            {ACTIONS.map(({ key, label, icon: Icon, tone }) => {
              const hidden =
                (key === "viewed" && app.status !== "sent") ||
                (key === "shortlisted" && !["sent", "viewed"].includes(app.status));
              if (hidden) return null;

              const disabled = app.status === key;
              const isLoading = actionLoadingId === app.id && key === "accepted";

              const tones = {
                ok: "text-[#0C7F5E] hover:bg-[#1FB58A]/10 hover:ring-[#1FB58A]/50",
                no: "text-slate-600 hover:bg-slate-100 hover:ring-slate-300 dark:text-slate-300 dark:hover:bg-white/10",
                undefined: "text-slate-600 hover:ring-[#16B8B1]/50 dark:text-slate-300 dark:hover:bg-white/5",
              };

              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled || actionLoadingId === app.id}
                  onClick={() => onMove(app, key)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/85 px-3 py-2.5 text-[13px] font-bold ring-1 ring-slate-200/80 transition disabled:cursor-not-allowed disabled:opacity-40 dark:bg-transparent dark:ring-white/10 ${tones[tone]} ${focusRing}`}
                >
                  {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Icon size={15} />}
                  {isLoading ? "En cours..." : label}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}

/* ============================================
   Confirmation de refus
============================================ */
function RejectDialog({ name, busy, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div
      className="oa-fade fixed inset-0 z-[60] flex items-end justify-center bg-[#102D43]/25 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm sm:items-center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="reject-title"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
    >
      <div className="w-full max-w-sm rounded-[28px] border border-white/90 bg-white/95 p-6 shadow-[0_40px_90px_-30px_rgba(16,45,67,.5)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          <X size={20} />
        </span>
        <h2 id="reject-title" className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">
          Refuser cette candidature ?
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
          La candidature de {name} sera marquée comme refusée.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 ${focusRing}`}
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-700 disabled:opacity-60 ${focusRing}`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <X size={15} />} Refuser
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================
   États vide / chargement / décor
============================================ */
function Empty({ icon: Icon, title, text }) {
  return (
    <div className={`${PANEL} flex flex-col items-center px-6 py-12 text-center`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0F9691]">
        <Icon size={20} />
      </span>
      <h3 className="mt-3.5 text-sm font-extrabold text-[#102D43] dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-5 text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  );
}

/* Halo nacré / aqua / bleu pastel derrière la page */
function Ambience() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 -z-10 h-[560px] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(48% 60% at 12% 0%, rgba(255,255,255,.95), transparent 70%)," +
            "radial-gradient(42% 55% at 88% 8%, rgba(187,223,255,.55), transparent 70%)," +
            "radial-gradient(40% 50% at 50% 30%, rgba(168,237,232,.4), transparent 72%)",
        }}
      />
    </div>
  );
}

function LoadingState() {
  return (
    <AppShell>
      <div className="w-full space-y-4 py-2 font-['Plus_Jakarta_Sans',sans-serif]" aria-busy="true">
        <div className="h-28 animate-pulse rounded-[28px] bg-white/60" />
        <div className="h-32 animate-pulse rounded-[28px] bg-white/60" />
        <div className="h-14 animate-pulse rounded-[28px] bg-white/60" />
        <div className="grid auto-cols-[minmax(264px,1fr)] grid-flow-col gap-3 overflow-hidden">
          {[0, 1, 2, 3, 4].map((c) => (
            <div key={c} className="animate-pulse space-y-2.5 rounded-[26px] bg-white/45 p-2">
              <div className="h-6 w-28 rounded-full bg-white/80" />
              {[0, 1].map((r) => (
                <div key={r} className="h-28 rounded-2xl bg-white/80" />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-400">
          <Loader2 size={16} className="animate-spin text-[#16B8B1]" /> Chargement des candidatures…
        </div>
      </div>
    </AppShell>
  );
}

/* ============================================
   Page
============================================ */
export default function OfferApplications() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState("board");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [interviewModal, setInterviewModal] = useState(null);
  const [pendingReject, setPendingReject] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const [missionLink, setMissionLink] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const { toast, show: showToast, close: closeToast } = useToast();

  const load = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await api.get(`/job-offers/${id}/applications`);
        setData(res.data);
      } catch (err) {
        console.error("Erreur de chargement des candidatures :", err);
        showToast("Impossible de charger les candidatures", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, showToast]
  );

  useEffect(() => {
    load();
  }, [load]);

  const patchLocal = useCallback((applicationId, patch) => {
    setData((d) =>
      d ? { ...d, applications: (d.applications || []).map((a) => (a.id === applicationId ? { ...a, ...patch } : a)) } : d
    );
  }, []);

  const handleNotesSaved = useCallback(
    (applicationId, notes) => patchLocal(applicationId, { recruiter_notes: notes }),
    [patchLocal]
  );

  const applications = useMemo(() => (Array.isArray(data?.applications) ? data.applications : []), [data]);

  const counts = useMemo(() => {
    const total = applications.length;
    const result = { total, all: total };
    ORDER.forEach((s) => (result[s] = applications.filter((a) => a.status === s).length));
    result.todo = result.sent + result.viewed;
    result.progress = result.shortlisted + result.interview;
    result.done = result.accepted + result.rejected;
    return result;
  }, [applications]);

  // Entonnoir : nombre de candidats ayant atteint chaque étape
  const funnel = useMemo(
    () =>
      STEPS.map((s) => {
        const value =
          s === "sent"
            ? counts.total
            : applications.filter((a) => a.status !== "rejected" && STATUS[a.status].step >= STATUS[s].step).length;
        return { key: s, value, pct: counts.total ? Math.round((value / counts.total) * 100) : 0 };
      }),
    [applications, counts.total]
  );

  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter((a) =>
      [a.profile?.user?.name, a.profile?.user?.email, a.profile?.headline, a.profile?.company_name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [applications, query]);

  const visibleStatuses = filter === "all" ? ORDER : GROUPS[filter];
  const visible = useMemo(
    () => searched.filter((a) => visibleStatuses.includes(a.status)),
    [searched, visibleStatuses]
  );

  const dragApp = applications.find((a) => a.id === dragId);
  const selected = applications.find((a) => a.id === selectedId);

  const patchStatus = (applicationId, status) => api.patch(`/applications/${applicationId}/status`, { status });

  const updateStatus = async (applicationId, status) => {
    const previous = applications.find((a) => a.id === applicationId)?.status;

    setActionLoadingId(applicationId);

    if (status !== "accepted") patchLocal(applicationId, { status });

    try {
      const res = await patchStatus(applicationId, status);

      if (status === "accepted") {
        showToast("Candidature acceptée, mission créée", "success");
        setMissionLink(res.data?.mission_id ? `/missions/${res.data.mission_id}` : "/missions");
        load(true);
      } else if (status === "shortlisted") {
        showToast("Candidat présélectionné", "success");
        load(true);
      } else if (status === "viewed") {
        showToast("Candidature marquée comme consultée", "success");
        load(true);
      } else if (status === "interview") {
        showToast("Entretien programmé, invitation envoyée", "success");
        load(true);
      } else {
        showToast("Statut mis à jour", "success");
        load(true);
      }
    } catch (err) {
      if (previous) patchLocal(applicationId, { status: previous });
      showToast(err.response?.data?.message || "Le changement de statut a échoué", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  const moveTo = (app, status) => {
    if (status === "interview") {
      setSelectedId(null);
      return setInterviewModal(app);
    }
    if (status === "rejected") return setPendingReject(app);
    if (status === "accepted") setSelectedId(null);
    return updateStatus(app.id, status);
  };

  const confirmReject = async () => {
    setRejecting(true);
    try {
      await patchStatus(pendingReject.id, "rejected");
      setPendingReject(null);
      setSelectedId(null);
      showToast("Candidature refusée, le candidat est informé", "success");
      load(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Impossible de refuser cette candidature", "error");
    } finally {
      setRejecting(false);
    }
  };

  const handleDrop = (status) => {
    setOverCol(null);
    if (dragApp && canDrop(dragApp, status)) moveTo(dragApp, status);
    setDragId(null);
  };

  if (loading) return <LoadingState />;

  if (!data) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl py-10 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className={`${PANEL} p-10 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0F9691]">
              <Users size={26} />
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-[#102D43] dark:text-slate-100">
              Impossible de charger les candidatures
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Vérifiez votre connexion, puis réessayez de charger cette offre.
            </p>
            <button
              type="button"
              onClick={() => load()}
              className={`mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${BTN} ${focusRing}`}
            >
              <RefreshCw size={15} /> Réessayer
            </button>
          </div>
        </div>
        {toast && <Toast message={toast.message} type={toast.type} onClose={closeToast} />}
      </AppShell>
    );
  }

  const offer = data.job_offer || {};
  const offerPlace = [offer.city, offer.country].filter(Boolean).join(", ");
  const colsMin = visibleStatuses.length <= 3 ? "minmax(264px, 380px)" : "minmax(264px, 1fr)";

  return (
    <AppShell>
      <style>{CSS}</style>
      <div className="relative isolate w-full space-y-4 bg-transparent py-2 font-['Plus_Jakarta_Sans',sans-serif]">
        <Ambience />

        {/* ============ EN-TÊTE ============ */}
        <header className={`${PANEL} oa-rise flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6`}>
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/my-offers")}
              aria-label="Retour à mes offres"
              className={`${iconBtn} h-9 w-9 shrink-0 ${focusRing}`}
            >
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <p className="ts-eyebrow">Recrutement · Pipeline</p>
              <h1 className="mt-0.5 break-words text-[26px] font-extrabold leading-tight tracking-tight text-[#102D43] dark:text-white sm:text-[30px]">
                {offer.title || "Candidatures de l’offre"}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {offerPlace && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-slate-500 ring-1 ring-[#102D43]/[.06]">
                    <MapPin size={12} className="text-slate-400" /> {offerPlace}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-slate-500 ring-1 ring-[#102D43]/[.06]">
                  <Users size={12} className="text-slate-400" />
                  {counts.total} candidature{counts.total > 1 ? "s" : ""}
                </span>
                {counts.todo > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[11.5px] font-bold text-[#0B7F7A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" /> {counts.todo} à traiter
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-white/60 p-0.5 ring-1 ring-[#102D43]/[.06]" role="group" aria-label="Affichage">
              {[
                { id: "board", label: "Pipeline", icon: LayoutGrid },
                { id: "list", label: "Liste", icon: ListIcon },
              ].map(({ id: vid, label, icon: Icon }) => (
                <button
                  key={vid}
                  type="button"
                  onClick={() => setView(vid)}
                  aria-pressed={view === vid}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold transition ${focusRing} ${
                    view === vid ? "bg-white text-[#102D43] shadow-sm" : "text-slate-500 hover:text-[#102D43]"
                  }`}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              title="Actualiser"
              aria-label="Actualiser les candidatures"
              className={`${iconBtn} h-9 w-9 disabled:opacity-50 ${focusRing}`}
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        {/* ============ PARCOURS ============ */}
        <Journey funnel={funnel} />

        {/* ============ LIEN VERS LA MISSION CRÉÉE ============ */}
        {missionLink && (
          <div className="oa-rise flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E3F8F6]/90 px-4 py-2.5 ring-1 ring-[#16B8B1]/25 backdrop-blur-md">
            <p className="flex items-center gap-2 text-[13px] font-bold text-[#0B5E5A]">
              <Check size={15} /> La mission a été créée pour le candidat accepté.
            </p>
            <div className="flex items-center gap-1.5">
              <Link to={missionLink} className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${BTN} ${focusRing}`}>
                Voir la mission <ChevronRight size={13} />
              </Link>
              <button
                type="button"
                onClick={() => setMissionLink(null)}
                aria-label="Masquer ce message"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/80 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* ============ FILTRES + RECHERCHE ============ */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1 rounded-2xl bg-white/60 p-1 ring-1 ring-white/80 backdrop-blur-xl" role="tablist" aria-label="Filtrer par groupe">
            {TABS.map((t) => {
              const active = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(t.id)}
                  className={`inline-flex h-8 items-center gap-2 rounded-xl px-3 text-xs font-bold transition ${focusRing} ${
                    active ? "bg-white text-[#102D43] shadow-sm" : "text-slate-500 hover:text-[#102D43]"
                  }`}
                >
                  {t.label}
                  <span
                    className={`rounded-full px-1.5 text-[10.5px] tabular-nums ${
                      active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-[#102D43]/[.06] text-slate-500"
                    }`}
                  >
                    {counts[t.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Rechercher un candidat</span>
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un nom ou un e-mail"
              className="h-10 w-full rounded-2xl border border-white bg-white/70 pl-10 pr-3 text-[13px] font-medium text-slate-800 outline-none backdrop-blur-xl transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15"
            />
          </label>
        </div>

        {/* ============ CONTENU ============ */}
        {applications.length === 0 ? (
          <Empty icon={Users} title="Aucune candidature pour l’instant" text="Dès qu’un candidat postule, il apparaît ici et peut avancer dans le pipeline." />
        ) : searched.length === 0 ? (
          <Empty icon={Search} title="Aucun résultat" text="Aucun candidat ne correspond à votre recherche." />
        ) : view === "board" ? (
          <>
            <div
              className="oa-noscroll grid grid-flow-col items-start gap-3 overflow-x-auto pb-3"
              style={{ gridAutoColumns: colsMin }}
            >
              {visibleStatuses.map((status) => (
                <Column
                  key={status}
                  status={status}
                  items={searched.filter((a) => a.status === status)}
                  dragApp={dragApp}
                  draggingId={dragId}
                  isOver={overCol === status}
                  onOver={setOverCol}
                  onDropTo={handleDrop}
                  onOpen={setSelectedId}
                  onDragStart={(app) => setDragId(app.id)}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverCol(null);
                  }}
                  onMove={moveTo}
                />
              ))}
            </div>
            <p className="hidden text-center text-[11.5px] font-medium text-slate-400 md:block">
              Glissez une carte vers une colonne, ou survolez-la pour afficher les actions rapides.
            </p>
          </>
        ) : visible.length === 0 ? (
          <Empty icon={Inbox} title="Aucune candidature dans cette catégorie" text="Modifiez le filtre ou la recherche." />
        ) : (
          <div className={`${PANEL} overflow-hidden`}>
            <ListHeader />
            <ul className="divide-y divide-[#102D43]/[.05]">
              {visible.map((app) => (
                <ListRow key={app.id} app={app} onOpen={() => setSelectedId(app.id)} onMove={moveTo} />
              ))}
            </ul>
          </div>
        )}
      </div>

      {selected && (
        <Drawer
          key={selected.id}
          app={selected}
          onClose={() => setSelectedId(null)}
          onMove={moveTo}
          onNotesSaved={handleNotesSaved}
          actionLoadingId={actionLoadingId}
        />
      )}

      {interviewModal && (
        <ScheduleInterviewModal
          application={interviewModal}
          onClose={() => setInterviewModal(null)}
          onSuccess={() => {
            setInterviewModal(null);
            updateStatus(interviewModal.id, "interview");
            load(true);
          }}
        />
      )}

      {pendingReject && (
        <RejectDialog
          name={pendingReject.profile?.user?.name || "ce candidat"}
          busy={rejecting}
          onCancel={() => setPendingReject(null)}
          onConfirm={confirmReject}
        />
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={closeToast} />}
    </AppShell>
  );
}