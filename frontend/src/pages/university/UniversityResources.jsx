import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight, Briefcase, Building2, CalendarClock, ChevronRight, Check, Clock, FileText, GraduationCap, Inbox,
  Laptop, Layers, LayoutGrid, Lightbulb, List as ListIcon, MapPin, Minus, Repeat, Search, Send, TrendingUp, Users,
} from "lucide-react";
import api from "../../services/api";
import { Avatar, LABELS, Spinner, cx, errMsg, fmtDate, useFetch, useToast } from "./ui";
import { useUniConfirm } from "../../components/university/UniConfirm";
import OfferDrawer from "../../components/university/OfferDrawer";
import { INK, MUTED, MatchModal, Ring, Track } from "./ResourceFlow";
import PlacementHeader from "./PlacementHeader";
import { BTN, CARD, CARD_LINK, CHIP, FIELD, LINK, PILL, SUBTLE, TINTS } from "./resourceTokens";

/* ───────────── Helpers ───────────── */
const daysLeft = (d) => (d ? Math.ceil((new Date(`${String(d).slice(0, 10)}T23:59:59`) - Date.now()) / 86400000) : null);
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const statusOf = (o) => LABELS.resStatus[o.status] || o.status;
const ago = (d) => {
  const h = Math.max(0, Math.floor((Date.now() - new Date(d)) / 3600000));
  return h < 1 ? "à l'instant" : h < 24 ? `il y a ${h} h` : `il y a ${Math.floor(h / 24)} j`;
};

/* Type de proposition */
const KINDS = {
  stage: { label: "Stage", icon: GraduationCap, tint: TINTS.blue },
  alternance: { label: "Alternance", icon: Repeat, tint: TINTS.violet },
  freelance: { label: "Freelance", icon: Laptop, tint: TINTS.amber },
  emploi: { label: "Emploi", icon: Briefcase, tint: TINTS.teal },
  projet: { label: "Projet", icon: Lightbulb, tint: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300" },
  autre: { label: "Opportunité", icon: Building2, tint: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
};
const KIND_RULES = [
  ["alternance", /alternan|apprenti/], ["stage", /stage|stagiaire|intern/], ["freelance", /freelance|free-lance|ind[ée]pendant|mission/],
  ["emploi", /\bcdi\b|\bcdd\b|emploi|recrut|embauche|\bjob\b|\bposte\b/], ["projet", /projet|hackathon|b[ée]n[ée]vol|project/],
];
const kindOf = (o) => {
  const sources = [[o.type, o.contract_type, o.kind, o.offer_type, o.contract].filter(Boolean).join(" "), o.title, o.description];
  for (const src of sources) {
    const t = String(src || "").toLowerCase();
    const hit = KIND_RULES.find(([, re]) => re.test(t));
    if (hit) return { id: hit[0], ...KINDS[hit[0]] };
  }
  return { id: "autre", ...KINDS.autre };
};

/* Couleur par statut */
const TONES = {
  published: { dot: "bg-[#16B8B1]", chip: "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300" },
  draft: { dot: "bg-amber-400", chip: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300" },
  closed: { dot: "bg-slate-400", chip: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
  expired: { dot: "bg-rose-400", chip: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300" },
};
const toneOf = (s) => TONES[s] || { dot: "bg-sky-400", chip: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300" };

/* ───────────── Briques visuelles ───────────── */
function Tile({ icon: Icon, tint, size = 40 }) {
  return (
    <span style={{ height: size, width: size }} className={cx("grid shrink-0 place-items-center rounded-xl", TINTS[tint])}>
      <Icon size={size * 0.45} strokeWidth={2} />
    </span>
  );
}

function KindTile({ kind, small = false }) {
  const Icon = kind.icon;
  return (
    <span title={kind.label} className={cx("grid shrink-0 place-items-center", kind.tint,
      small ? "h-6 w-6 rounded-lg ring-2 ring-white dark:ring-slate-900" : "h-10 w-10 rounded-xl")}>
      <Icon size={small ? 13 : 18} strokeWidth={2.2} />
    </span>
  );
}

/* Courbe cumulée sur 6 mois */
function Spark({ dates, id }) {
  const W = 96, H = 36;
  const pts = [5, 4, 3, 2, 1, 0].map((m) => { const end = new Date(); end.setMonth(end.getMonth() - m); return dates.filter((d) => new Date(d) <= end).length; });
  const max = Math.max(...pts, 1);
  const xy = pts.map((v, i) => [(i * W) / 5, H - 4 - (v / max) * (H - 10)]);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-10 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#16B8B1" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#16B8B1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon fill={`url(#spark-${id})`} points={`0,${H} ${line} ${W},${H}`} />
      <polyline fill="none" stroke="#16B8B1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={line} />
      <circle cx={lx} cy={ly} r="3" fill="#fff" stroke="#16B8B1" strokeWidth="2" />
    </svg>
  );
}

function Box({ title, onMore, className, children }) {
  return (
    <section className={cx(CARD, "flex min-w-0 flex-col p-5", className)}>
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className={cx("text-[14.5px] font-extrabold tracking-tight", INK)}>{title}</h2>
        {onMore && <button type="button" onClick={onMore} className={LINK}>Voir tout<ChevronRight size={14} /></button>}
      </header>
      {children}
    </section>
  );
}

const Nothing = ({ text }) => <p className={cx("col-span-full m-auto py-10 text-center text-[12.5px]", MUTED)}>{text}</p>;

/* Pile d'avatars */
function Stack({ items, photos, size = 32, max = 4, src }) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <span className="flex items-center">
      {shown.map((s, i) => (
        <span key={s.id ?? i} title={s.name} className="-mr-2 rounded-full ring-2 ring-white dark:ring-slate-900">
          <Avatar name={s.name} src={src ? src(s) : photos?.[s.id]} size={size} round="rounded-full" />
        </span>
      ))}
      {rest > 0 && <span style={{ height: size, width: size }} className="grid place-items-center rounded-full bg-slate-100 text-[10.5px] font-extrabold text-slate-600 ring-2 ring-white dark:bg-white/10 dark:text-slate-300 dark:ring-slate-900">+{rest}</span>}
    </span>
  );
}

const Bar = ({ show, pct, color }) => (
  <span className="block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
    {show && <span className={cx("block h-full rounded-full", color)} style={{ width: `${pct}%` }} />}
  </span>
);

function metaOf(o, requests, programOf) {
  const mine = requests.filter((r) => r.offer?.id === o.id);
  const students = o.students || [];
  const d = daysLeft(o.deadline);
  const start = o.created_at ? new Date(o.created_at).getTime() : null;
  const end = o.deadline ? new Date(`${String(o.deadline).slice(0, 10)}T23:59:59`).getTime() : null;
  const pct = start && end && end > start ? Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100)) : 0;
  const late = d !== null && d < 0;
  const soon = d !== null && d >= 0 && d <= 14;
  return {
    kind: kindOf(o), tone: toneOf(o.status), mine, students, d, late, soon,
    pct: late ? 100 : pct,
    pending: mine.filter((r) => r.status === "pending").length,
    accepted: mine.filter((r) => r.status === "accepted").length,
    companies: [...new Map(mine.filter((r) => r.company).map((r) => [r.company.id, r.company])).values()],
    count: o.students_count ?? students.length,
    barColor: late ? "bg-rose-400" : soon ? "bg-amber-400" : "bg-[#16B8B1]",
    dayColor: late ? "text-rose-500" : soon ? "text-amber-600" : INK,
    programOf,
  };
}

const StatusChip = ({ o, tone }) => (
  <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold", tone.chip)}>
    <span className={cx("h-1.5 w-1.5 rounded-full", tone.dot)} />{statusOf(o)}
  </span>
);

/* ───────────── Carte d'une ressource ───────────── */
function OfferCard({ o, requests, photos, programOf, onOpen }) {
  const m = metaOf(o, requests, programOf);
  const first = m.students[0];
  const program = first && programOf(first);

  const text = `${o.title || ""} ${o.description || ""}`;
  const months = text.match(/(\d+)\s*mois/i)?.[1];
  const duration = o.duration || (months && `${months} mois`);
  const from = o.available_from
    ? fmtDate(o.available_from)
    : text.match(/à partir du (\d{1,2}(?:er)?\s+\S+\s+\d{4})/i)?.[1];
  const level = text.match(/\b([LM][1-3])\b/)?.[1];

  const formation = [program, level].filter(Boolean).join(", ");
  const countLabel = m.count > 1 ? `${m.count} étudiants` : "Étudiant";
  const title = formation ? `${countLabel} en ${formation}` : o.title;

  return (
    <button type="button" onClick={() => onOpen(o)} className={cx(CARD, CARD_LINK, "group flex flex-col gap-4 p-4 text-left")}>
      <span className="flex items-start gap-3">
        <KindTile kind={m.kind} />
        <span className="min-w-0 flex-1">
          <span title={o.title} className={cx("line-clamp-2 block text-[14px] font-extrabold leading-snug", INK)}>{title}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <StatusChip o={o} tone={m.tone} />
            <span className={cx("text-[11px]", MUTED)}>
              {m.kind.label}{duration ? ` de ${duration}` : ""}{o.created_at && `, ${ago(o.created_at)}`}
            </span>
          </span>
        </span>
        <ArrowRight size={16} className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0F9691] motion-reduce:transform-none" />
      </span>

      <span className={cx(SUBTLE, "flex items-center gap-3 p-3")}>
        {m.students.length ? <Stack items={m.students} photos={photos} size={36} max={3} /> : <Users size={18} className="text-[#0F9691]" />}
        <span className="ml-1.5 min-w-0 flex-1">
          <span className={cx("block text-[12.5px] font-bold leading-snug", INK)}>{first ? first.name : "Aucun étudiant"}</span>
          <span className={cx("mt-0.5 block text-[11px] leading-snug", MUTED)}>{[program, level].filter(Boolean).join(", ")}</span>
        </span>
      </span>

      {(duration || from) && (
        <span className="grid grid-cols-2 gap-2">
          {[["Durée", duration], ["Disponible dès", from]].map(([label, value]) => (
            <span key={label} className={cx(SUBTLE, "block px-3 py-2")}>
              <span className={cx("block text-[11px]", MUTED)}>{label}</span>
              <b className={cx("block text-[12.5px]", INK)}>{value || "Non précisé"}</b>
            </span>
          ))}
        </span>
      )}

      <span className="flex flex-wrap items-center gap-1.5">
        <span className={cx(PILL, INK)}><Inbox size={12} className="text-amber-500" />{plural(m.mine.length, "demande")}{m.pending > 0 && <span className="text-amber-600">({m.pending})</span>}</span>
        {/* ✅ Vocabulaire : « confirmés » au lieu de « acceptées » */}
        <span className={cx(PILL, INK)}><Check size={12} className="text-[#16B8B1]" />{m.accepted} confirmé{m.accepted > 1 ? "s" : ""}</span>
      </span>

      <span className="mt-auto block border-t border-slate-100 pt-3 dark:border-white/10">
        <span className="mb-2 flex items-center justify-between text-[11px]">
          <span className={cx("flex items-center gap-1.5 font-semibold", MUTED)}><CalendarClock size={12} />{o.deadline ? `Réponse avant le ${fmtDate(o.deadline)}` : "Sans échéance"}</span>
          {m.d !== null && <b className={m.dayColor}>{m.late ? "Dépassée" : m.d === 0 ? "Aujourd'hui" : `J-${m.d}`}</b>}
        </span>
        <Bar show={!!o.deadline} pct={m.pct} color={m.barColor} />
      </span>
    </button>
  );
}

/* ───────────── Ligne de la vue "Liste" ───────────── */
function OfferRow({ o, requests, photos, programOf, onOpen }) {
  const m = metaOf(o, requests, programOf);
  const program = m.students[0] ? m.programOf(m.students[0]) : null;
  return (
    <button type="button" onClick={() => onOpen(o)} className={cx(CARD, CARD_LINK, "group flex w-full items-center gap-4 p-3 text-left")}>
      <KindTile kind={m.kind} />
      <span className="min-w-0 flex-1">
        <span title={o.title} className={cx("block truncate text-[13px] font-extrabold", INK)}>{o.title}</span>
        <span className={cx("block truncate text-[11px]", MUTED)}>{m.kind.label}{o.created_at && `, ${ago(o.created_at)}`}{program ? `, ${program}` : ""}</span>
      </span>
      <span className="hidden sm:block">{m.students.length ? <Stack items={m.students} photos={photos} size={28} max={3} /> : null}</span>
      <span className={cx("hidden w-20 text-[11.5px] md:block", MUTED)}><b className={cx("block text-[13px]", INK)}>{m.mine.length}</b>demande{m.mine.length > 1 ? "s" : ""}</span>
      <span className="hidden w-32 md:block">
        <span className="mb-1.5 flex justify-between text-[11px]"><span className={MUTED}>Échéance</span><b className={m.dayColor}>{m.d === null ? "-" : m.late ? "Dépassée" : `J-${m.d}`}</b></span>
        <Bar show={!!o.deadline} pct={m.pct} color={m.barColor} />
      </span>
      <StatusChip o={o} tone={m.tone} />
      <ArrowRight size={15} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0F9691] motion-reduce:transform-none" />
    </button>
  );
}

/* ───────────── Besoin d'entreprise ───────────── */
function NeedCard({ n, photos, sent, canWrite, onPropose }) {
  const [top, setTop] = useState(null);
  useEffect(() => {
    api.get(`/university/resources/needs/${n.id}/matches`).then((r) => setTop((r.data.matches || []).slice(0, 3))).catch(() => setTop([]));
  }, [n.id]);
  const best = top?.[0];
  const kind = kindOf(n);
  const d = daysLeft(n.deadline);
  const skills = n.skills || [];

  return (
    <article className={cx(CARD, "flex flex-col gap-4 p-4")}>
      <div className="flex items-start gap-3">
        <span className="relative shrink-0">
          <Avatar name={n.company?.name} src={n.company?.logo_url} size={44} />
          <span className="absolute -bottom-1.5 -right-1.5"><KindTile kind={kind} small /></span>
        </span>
        <div className="min-w-0 flex-1">
          <p className={cx("truncate text-[11.5px] font-semibold", MUTED)}>{n.company?.name}</p>
          <h3 className={cx("line-clamp-2 text-[14px] font-extrabold leading-snug", INK)} title={n.title}>{n.title}</h3>
        </div>
        <Ring value={best?.total || 0} size={52} label="Meilleur profil" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className={cx(PILL, "text-[#0F7F7A]")}><kind.icon size={12} />{kind.label}</span>
        {n.duration && <span className={cx(PILL, INK)}><Clock size={12} className="text-[#0F9691]" />{n.duration}</span>}
        {(n.location || n.city) && <span className={cx(PILL, INK)}><MapPin size={12} className="text-rose-400" />{n.location || n.city}</span>}
        {n.deadline && <span className={cx(PILL, d !== null && d >= 0 && d <= 14 ? "text-amber-600" : INK)}><CalendarClock size={12} />{d !== null && d >= 0 ? `J-${d}` : "Clôturé"}</span>}
        {skills.slice(0, 3).map((s, i) => <span key={i} className={CHIP}>{s.name || s}</span>)}
        {skills.length > 3 && <span className={CHIP}>+{skills.length - 3}</span>}
      </div>

      <div className={cx(SUBTLE, "mt-auto space-y-3 p-3")}>
        <p className={cx("flex items-center justify-between text-[11.5px] font-bold", INK)}>
          <span className="flex items-center gap-1.5"><GraduationCap size={13} className="text-[#0F9691]" />Meilleurs profils</span>
          {top !== null && <span className={cx("font-semibold", MUTED)}>{plural(top.length, "profil")}</span>}
        </p>
        {top === null && <p className={cx("text-[11.5px]", MUTED)}>Analyse des profils…</p>}
        {top !== null && !top.length && <p className={cx("text-[11.5px]", MUTED)}>Aucun profil correspondant</p>}
        {(top || []).slice(0, 2).map((m, i) => (
          <div key={m.student_id} className="flex items-center gap-2.5">
            <span className="rounded-full ring-2 ring-white dark:ring-slate-900"><Avatar name={m.name} src={photos[m.student_id]} size={26} round="rounded-full" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className={cx("truncate", i === 0 ? "font-extrabold" : "font-semibold", INK)}>{m.name}</span>
                <b className={i === 0 ? "text-[#0F7F7A]" : MUTED}>{Math.round(m.total || 0)}%</b>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10">
                <div className={cx("h-full rounded-full", i === 0 ? "bg-[#16B8B1]" : "bg-slate-300 dark:bg-slate-500")} style={{ width: `${Math.min(100, m.total || 0)}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {sent ? (
        <p className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 py-2.5 text-[12px] font-extrabold text-teal-700 dark:bg-teal-400/10 dark:text-teal-300"><Check size={14} />Proposition envoyée</p>
      ) : canWrite && n.company && <button type="button" onClick={() => onPropose(n)} className={cx(BTN, "w-full")}>Proposer des étudiants</button>}
    </article>
  );
}

/* ───────────── Page ───────────── */
export default function UniversityResources() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const { data: me } = useFetch("/university/me");
  const canWrite = ["owner", "admin", "internship_office"].includes(me?.role);
  const offersQ = useFetch("/university/resources");
  const reqsQ = useFetch("/university/resources/requests");
  const needsQ = useFetch("/university/resources/needs");
  const studentsQ = useFetch("/university/students", { verification_status: "verified", per_page: 100 });

  const [q, setQ] = useState("");
  const [status, setStatusFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [view, setView] = useState("cards");
  const [byStage, setByStage] = useState(false);
  const [reqFilter, setReqFilter] = useState("all");
  const [need, setNeed] = useState(null);
  const [syncedAt, setSyncedAt] = useState(new Date());
  const [toast, notify] = useToast();
  const [confirmNode, ask] = useUniConfirm();

  /* Synchronisation : toutes les 30 s et au retour sur l'onglet */
  const reloadRef = useRef(null);
  const reload = () => { offersQ.reload(); reqsQ.reload(); needsQ.reload(); studentsQ.reload?.(); setSyncedAt(new Date()); };
  reloadRef.current = reload;
  useEffect(() => {
    const run = () => !document.hidden && reloadRef.current();
    const t = setInterval(run, 30000);
    window.addEventListener("focus", run);
    return () => { clearInterval(t); window.removeEventListener("focus", run); };
  }, []);

  const offers = offersQ.data?.offers || [];
  const requests = reqsQ.data?.requests || [];
  const needs = needsQ.data?.needs || [];
  const students = studentsQ.data?.data || [];
  const focused = offers.find((o) => o.id === Number(sp.get("focus"))) || null;

  const photos = {};
  students.forEach((s) => { photos[s.id] = s.avatar_url || s.user?.avatar_path; });
  offers.forEach((o) => (o.students || []).forEach((s) => { photos[s.id] = s.avatar_url || photos[s.id]; }));

  const studentById = Object.fromEntries(students.map((s) => [s.id, s]));
  const programOf = (s) => s.program?.name || s.program_name || studentById[s.id]?.program?.name || null;

  const active = offers.filter((o) => !["closed", "expired"].includes(o.status));
  const taken = new Set(active.flatMap((o) => (o.students || []).map((s) => s.id)));
  const published = offers.filter((o) => o.status === "published");
  const pending = requests.filter((r) => r.status === "pending");
  const accepted = requests.filter((r) => r.status === "accepted");
  const declined = requests.filter((r) => r.status === "declined");
  const live = requests.filter((r) => ["pending", "accepted"].includes(r.status));
  const companies = new Set(requests.map((r) => r.company?.id)).size;
  const sentFor = (n) => offers.some((o) => o.target_company?.id === n.company?.id && o.title === `Réponse : ${n.title}`.slice(0, 200));
  const openNeeds = needs.filter((n) => !sentFor(n));
  const dated = published.filter((o) => o.deadline && daysLeft(o.deadline) >= 0).sort((x, y) => daysLeft(x.deadline) - daysLeft(y.deadline));
  const urgent = dated.filter((o) => daysLeft(o.deadline) <= 14);
  const coverage = students.length ? Math.min(100, (taken.size / students.length) * 100) : 0;

  const tab = sp.get("tab") || "overview";
  const go = (t) => setSp({ tab: t });
  const open = (o) => setSp({ tab, focus: String(o.id) });
  const close = () => setSp({ tab });
  const openRequest = (r) => navigate(`/university/resources/requests/${r.id ?? r}`);
  const fail = (e) => notify(errMsg(e), "err");
  const decline = (r) => ask({
    title: "Refuser cette demande ?", text: `${r.company?.name} sera informée.`, danger: true, confirmLabel: "Refuser",
    onYes: () => api.put(`/university/resources/requests/${r.id}`, { action: "decline" }).then(reload).catch(fail),
  });
  const setStatus = (o, s) => api.put(`/university/resources/${o.id}`, { status: s }).then(reload).catch(fail);
  const del = (o) => ask({
    title: "Supprimer cette ressource ?", text: "Les demandes associées seront aussi supprimées.", danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/university/resources/${o.id}`).then(() => { close(); reload(); }).catch(fail),
  });
  const exportCsv = () => {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [["Titre", "Type", "Statut", "Nombre d'étudiants", "Étudiants", "Demandes", "Date limite", "Créée le"],
      ...offers.map((o) => [o.title, kindOf(o).label, statusOf(o), o.students_count, (o.students || []).map((s) => s.name).join(", "), requests.filter((r) => r.offer?.id === o.id).length, o.deadline, o.created_at && fmtDate(o.created_at)])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.map(cell).join(";")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "ressources.csv" }).click();
    URL.revokeObjectURL(url);
  };

  if (offersQ.loading && !offersQ.data) return <Spinner />;

  const stats = [
    [Users, "blue", "Étudiants vérifiés", students.length, students],
    [FileText, "violet", "Ressources publiées", published.length, published],
    [Inbox, "amber", "Demandes reçues", requests.length, requests],
    [Send, "teal", "Entreprises intéressées", companies, requests],
  ];
  const newThisMonth = (list) => list.filter((x) => Date.now() - new Date(x.created_at) < 30 * 86400000).length;

  /* ✅ Vocabulaire : "Demandes traitées" retirée (l'université n'accepte plus) */
  const checks = [
    ["Étudiants vérifiés", students.length > 0],
    ["Ressource publiée", published.length > 0],
    ["Besoins couverts", openNeeds.length === 0],
    ["Échéances sous contrôle", urgent.length === 0],
  ];
  const score = (checks.filter((c) => c[1]).length / checks.length) * 100;

  /* ✅ Vocabulaire : "Traiter" → "Suivre" */
  const actions = [
    pending.length && { icon: Inbox, label: `Suivre ${plural(pending.length, "demande")} d'entreprise en cours`, run: () => go("requests") },
    openNeeds.length && { icon: Building2, label: `Répondre à ${plural(openNeeds.length, "besoin")} d'entreprise`, run: () => go("needs") },
    urgent.length && { icon: CalendarClock, label: `Vérifier ${plural(urgent.length, "échéance")} sous 14 jours`, run: () => go("mine") },
  ].filter(Boolean);

  /* ✅ Vocabulaire : "À traiter" → "En cours", "Traitée" → "Confirmée" */
  const activity = [
    ...requests.map((r) => ({ id: `r${r.id}`, at: r.created_at, who: r.company, title: `Demande de ${r.company?.name}`, sub: r.offer?.title, tag: r.status === "pending" ? "En cours" : "Confirmée", run: () => go("requests") })),
    ...offers.map((o) => ({ id: `o${o.id}`, at: o.created_at, title: "Ressource créée", sub: o.title, tag: statusOf(o), run: () => open(o) })),
  ].sort((x, y) => new Date(y.at) - new Date(x.at)).slice(0, 5);

  const programs = Object.entries(students.reduce((m, x) => { const k = x.program?.name || "Sans filière"; m[k] = (m[k] || 0) + 1; return m; }, {}))
    .sort((x, y) => y[1] - x[1]).slice(0, 5);

  /* ✅ Onglet : "Demandes reçues" → "Demandes d'entreprises" */
  const tabs = [["overview", "Vue d'ensemble"], ["mine", "Mes ressources", offers.length], ["needs", "Besoins des entreprises", openNeeds.length], ["requests", "Demandes d'entreprises", pending.length]];
  const statuses = [...new Set(offers.map((o) => o.status))];
  const statusLabel = (s) => LABELS.resStatus[s] || s;
  const countOf = (s) => offers.filter((o) => s === "all" || o.status === s).length;
  const kindIds = [...new Set(offers.map((o) => kindOf(o).id))];
  const rows = offers.filter((o) => (status === "all" || o.status === status) && (kindFilter === "all" || kindOf(o).id === kindFilter) &&
    `${o.title} ${(o.students || []).map((s) => s.name).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const shownRequests = live.filter((r) => reqFilter === "all" || r.status === reqFilter);

  const pill = (on) => cx("rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition active:scale-[0.97] motion-reduce:transition-none",
    on ? "border-transparent bg-gradient-to-b from-[#1CC7C0] to-[#0F9691] text-white shadow-[0_6px_14px_-6px_rgba(15,150,145,0.8)]"
      : "border-slate-200 bg-white text-slate-600 hover:border-[#16B8B1]/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200");
  const statusPill = (on) => cx("flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition motion-reduce:transition-none",
    on ? "border-[#16B8B1]/60 bg-teal-50 text-[#0B2235] dark:bg-white/10 dark:text-white" : "border-transparent text-slate-500 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10");

  /* ✅ Vocabulaire : "Demandes en attente" → "Demandes en cours" ; hint "acceptée" → "confirmé" */
  const summary = [
    [FileText, "violet", "Ressources partagées", offers.length, `${published.length} publiée${published.length > 1 ? "s" : ""}`],
    [Users, "blue", "Étudiants proposés", taken.size, `${Math.round(coverage)}% des vérifiés`],
    [Inbox, "amber", "Demandes en cours", pending.length, `${accepted.length} confirmé${accepted.length > 1 ? "s" : ""}`],
    [CalendarClock, "teal", "Échéances sous 14 j", urgent.length, urgent.length ? "À surveiller" : "Rien d'urgent"],
  ];

  const renderItems = (list) => view === "list" ? (
    <div className="space-y-2">{list.map((o) => <OfferRow key={o.id} o={o} requests={requests} photos={photos} programOf={programOf} onOpen={open} />)}</div>
  ) : (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
      {list.map((o) => <OfferCard key={o.id} o={o} requests={requests} photos={photos} programOf={programOf} onOpen={open} />)}
    </div>
  );

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      <PlacementHeader
        students={students} takenIds={taken} requests={requests} openNeeds={openNeeds} dated={dated} photos={photos}
        action={null} syncedAt={syncedAt} onReload={reload} onExport={exportCsv} onGo={go}
        onStudents={() => navigate("/university/students")}
      />

      {/* Bannière d'alerte unifiée */}
      {actions.length > 0 && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-amber-50/90 to-orange-50/70 p-4 shadow-[0_8px_20px_-12px_rgba(245,158,11,0.5)] dark:border-amber-400/30 dark:from-amber-400/10 dark:via-amber-400/5 dark:to-orange-400/10 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 sm:items-center">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600 shadow-sm ring-1 ring-amber-200 dark:bg-amber-400/20 dark:text-amber-300 dark:ring-amber-400/30">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 9v4" /><path d="M12 17h.01" />
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold text-amber-900 dark:text-amber-100">
                {actions.length} point{actions.length > 1 ? "s" : ""} nécessite{actions.length > 1 ? "nt" : ""} votre attention
              </p>
              <p className="text-[11.5px] font-medium text-amber-700/80 dark:text-amber-200/70">
                Traitez ces éléments pour garder le circuit de placement à jour.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {actions.map((a) => (
              <button key={a.label} type="button" onClick={a.run}
                className="group inline-flex items-center gap-2 rounded-xl border border-amber-300/70 bg-white/90 px-3 py-2 text-[12px] font-extrabold text-amber-800 shadow-sm transition hover:border-amber-400 hover:bg-amber-100 active:scale-[0.98] dark:border-amber-400/30 dark:bg-white/10 dark:text-amber-200 dark:hover:bg-amber-400/20">
                <a.icon size={14} className="text-amber-600 dark:text-amber-300" />
                {a.label}
                <ChevronRight size={14} className="text-amber-500 transition group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Onglets */}
      <nav className={cx(CARD, "flex max-w-full gap-1 overflow-x-auto p-1.5")} aria-label="Sections">
        {tabs.map(([id, label, n]) => (
          <button key={id} type="button" onClick={() => go(id)} aria-current={tab === id ? "page" : undefined}
            className={cx("flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] font-bold transition active:scale-[0.98] motion-reduce:transition-none",
              tab === id ? "bg-gradient-to-b from-[#1CC7C0] to-[#0F9691] text-white shadow-[0_6px_14px_-6px_rgba(15,150,145,0.8)]" : cx("hover:bg-slate-50 dark:hover:bg-white/5", MUTED))}>
            {label}
            {n > 0 && <span className={cx("rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums", tab === id ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500 dark:bg-white/10")}>{n}</span>}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {stats.map(([icon, tint, label, value, list], i) => {
                const delta = newThisMonth(list);
                return (
                  <div key={label} className={cx(CARD, "p-4")}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3"><Tile icon={icon} tint={tint} size={38} /><span className={cx("truncate text-[12.5px] font-bold", MUTED)}>{label}</span></div>
                      <span className={cx("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-extrabold",
                        delta > 0 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-white/10")}>
                        {delta > 0 ? <TrendingUp size={11} /> : <Minus size={11} />}{delta > 0 ? `+${delta}` : "Stable"}<span className="font-bold opacity-70">30 j</span>
                      </span>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <p className={cx("text-[32px] font-extrabold leading-none tracking-tight tabular-nums", INK)}>{value}</p>
                      <Spark dates={list.map((x) => x.created_at)} id={i} />
                    </div>
                  </div>
                );
              })}
            </div>

            <Box title="Activité récente">
              {!activity.length && <Nothing text="Aucune activité. Publiez une ressource pour commencer." />}
              <div className="-mx-2 divide-y divide-slate-100 dark:divide-white/10">
                {activity.map((x) => (
                  <button key={x.id} type="button" onClick={x.run} className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/5">
                    {x.who ? <Avatar name={x.who.name} src={x.who.logo_url} size={38} /> : <Tile icon={FileText} tint="teal" size={38} />}
                    <span className="min-w-0 flex-1">
                      <span className={cx("block truncate text-[12.5px] font-bold", INK)}>{x.title}</span>
                      <span className={cx("block truncate text-[11.5px]", MUTED)}>{x.sub}, {ago(x.at)}</span>
                    </span>
                    <span className={CHIP}>{x.tag}</span>
                  </button>
                ))}
              </div>
            </Box>

            <Box title="Répartition par filière">
              {!programs.length && <Nothing text="Aucun étudiant vérifié." />}
              <div className="space-y-3.5">
                {programs.map(([name, n]) => (
                  <div key={name}>
                    <div className={cx("mb-1.5 flex justify-between gap-2 text-[12px] font-semibold", INK)}><span className="truncate">{name}</span><span className={MUTED}>{plural(n, "étudiant")}</span></div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#7CEDE5] to-[#0F9691]" style={{ width: `${(n / students.length) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </Box>
          </div>

          <aside className="space-y-5">
            <Box title="Santé du placement">
              <div className="flex items-center gap-4">
                <Ring value={score} size={84} label="Santé du placement" />
                <p className={cx("text-[12px]", MUTED)}>{checks.filter((c) => c[1]).length} critères sur {checks.length} remplis</p>
              </div>
              <ul className="mt-4 space-y-2.5">
                {checks.map(([label, ok]) => (
                  <li key={label} className={cx("flex items-center gap-2.5 text-[12px] font-semibold", ok ? "text-[#0F7F7A]" : MUTED)}>
                    <span className={cx("grid h-5 w-5 place-items-center rounded-full", ok ? "bg-[#16B8B1] text-white" : "border-2 border-dashed border-slate-300")}>{ok && <Check size={11} strokeWidth={3} />}</span>{label}
                  </li>
                ))}
              </ul>
            </Box>

            <Box title="Prochaines échéances" onMore={() => go("mine")}>
              {!dated.length && <Nothing text="Aucune échéance." />}
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {dated.slice(0, 4).map((o) => (
                  <button key={o.id} type="button" onClick={() => open(o)} className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0">
                    <span className={cx(SUBTLE, "w-12 shrink-0 py-1.5 text-center", INK)}>
                      <b className="block text-[16px] leading-none">{new Date(o.deadline).getDate()}</b>
                      <span className={cx("text-[10.5px]", MUTED)}>{new Date(o.deadline).toLocaleDateString("fr-FR", { month: "short" })}</span>
                    </span>
                    <span className="min-w-0">
                      <span className={cx("block truncate text-[12.5px] font-bold", INK)}>{o.title}</span>
                      <span className={cx("text-[11.5px] font-semibold", daysLeft(o.deadline) <= 14 ? "text-amber-600" : MUTED)}>Dans {daysLeft(o.deadline)} j</span>
                    </span>
                  </button>
                ))}
              </div>
            </Box>
          </aside>
        </div>
      )}

      {tab === "mine" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {summary.map(([icon, tint, label, value, hint]) => (
              <div key={label} className={cx(CARD, "flex items-center gap-3 p-4")}>
                <Tile icon={icon} tint={tint} size={42} />
                <div className="min-w-0">
                  <p className={cx("truncate text-[12px] font-semibold", MUTED)}>{label}</p>
                  <p className={cx("text-[22px] font-extrabold leading-tight tabular-nums", INK)}>{value}</p>
                  <p className="truncate text-[11.5px] font-bold text-[#0F9691]">{hint}</p>
                </div>
              </div>
            ))}
          </div>

          <section className={cx(CARD, "space-y-3 p-3")}>
            <div className="flex flex-wrap items-center gap-2">
              <label className={cx(FIELD, "flex min-w-[220px] flex-1 items-center gap-2")}>
                <Search size={15} className="text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une ressource ou un étudiant…" className={cx("w-full bg-transparent outline-none", INK)} />
              </label>
              <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filtrer par type" className={cx(FIELD, "font-semibold", INK)}>
                <option value="all">Tous les types</option>
                {kindIds.map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}
              </select>
              <button type="button" onClick={() => setByStage((v) => !v)} aria-pressed={byStage}
                className={cx("flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-bold transition active:scale-[0.98] motion-reduce:transition-none",
                  byStage ? "border-[#16B8B1]/60 bg-teal-50 text-[#0F7F7A]" : "border-slate-200 bg-white text-slate-600 hover:border-[#16B8B1]/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200")}>
                <Layers size={14} />Par étape
              </button>
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-white/5" role="group" aria-label="Affichage">
                {[["cards", "Cartes", LayoutGrid], ["list", "Liste", ListIcon]].map(([id, label, Icon]) => (
                  <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id}
                    className={cx("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold transition motion-reduce:transition-none", view === id ? "bg-white text-[#0B2235] shadow-sm dark:bg-white/20 dark:text-white" : MUTED)}>
                    <Icon size={14} />{label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {["all", ...statuses].map((s) => (
                <button key={s} type="button" onClick={() => setStatusFilter(s)} aria-pressed={status === s} className={statusPill(status === s)}>
                  {s !== "all" && <span className={cx("h-2 w-2 rounded-full", toneOf(s).dot)} />}
                  <span>{s === "all" ? "Toutes" : statusLabel(s)}</span>
                  <span className={cx("text-[11px] tabular-nums", status === s ? "text-[#0F9691]" : MUTED)}>{countOf(s)}</span>
                </button>
              ))}
            </div>

            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10" aria-hidden="true">
              {statuses.map((s) => countOf(s) > 0 && <span key={s} title={`${statusLabel(s)} : ${countOf(s)}`} className={cx("h-full rounded-full", toneOf(s).dot)} style={{ flex: countOf(s) }} />)}
            </div>
          </section>

          {!rows.length && <Nothing text="Aucune ressource ne correspond." />}
          {rows.length > 0 && !byStage && renderItems(rows)}
          {rows.length > 0 && byStage && statuses.map((s) => {
            const list = rows.filter((o) => o.status === s);
            return list.length ? (
              <section key={s} className="space-y-3">
                <h3 className={cx("flex items-center gap-2 px-1 text-[13px] font-extrabold", INK)}>
                  <span className={cx("h-2 w-2 rounded-full", toneOf(s).dot)} />{statusLabel(s)}<span className={cx("text-[12px] font-semibold", MUTED)}>{list.length}</span>
                </h3>
                {renderItems(list)}
              </section>
            ) : null;
          })}
        </>
      )}

      {tab === "needs" && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">
          {needs.map((n) => <NeedCard key={n.id} n={n} photos={photos} sent={sentFor(n)} canWrite={canWrite} onPropose={setNeed} />)}
          {!needs.length && <Nothing text="Aucun besoin publié." />}
        </div>
      )}

      {tab === "requests" && (
        <>
          {/* ✅ Vocabulaire : "En attente" → "En cours" ; "Acceptées" → "Placements confirmés" */}
          <div className="flex flex-wrap gap-2">
            {[["all", "Toutes", live.length], ["pending", "En cours", pending.length], ["accepted", "Placements confirmés", accepted.length]].map(([id, label, n]) => (
              <button key={id} type="button" onClick={() => setReqFilter(id)} aria-pressed={reqFilter === id} className={pill(reqFilter === id)}>{label} ({n})</button>
            ))}
            {declined.length > 0 && <span className={cx("ml-auto self-center text-[11.5px]", MUTED)}>{plural(declined.length, "demande")} refusée{declined.length > 1 ? "s" : ""}</span>}
          </div>
          <div className={cx("grid items-start gap-4", shownRequests.length > 1 && "2xl:grid-cols-2")}>
            {shownRequests.map((r) => <Track key={r.id} request={r} photos={photos} canWrite={canWrite} onDecline={decline} onOpen={openRequest} notify={notify} onChanged={reload} />)}
            {!shownRequests.length && <Nothing text="Aucune demande en cours." />}
          </div>
        </>
      )}

      {need && <MatchModal need={need} photos={photos} taken={taken} notify={notify} onClose={() => setNeed(null)}
        onSent={() => { setNeed(null); reload(); notify("Proposition envoyée à l'entreprise"); }} />}
      <OfferDrawer offer={focused} requests={focused ? requests.filter((r) => r.offer?.id === focused.id) : []} canWrite={canWrite}
        onClose={close} onStatus={setStatus} onDelete={del} onAccept={openRequest} onDecline={decline} onOpenRequest={openRequest} />
      {confirmNode}{toast}
    </div>
  );
}