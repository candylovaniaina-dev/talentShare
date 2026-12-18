
import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, BadgeCheck, CalendarClock, CalendarDays, Check,
  CheckCircle2, ChevronRight, Clock, FileSearch, FileSignature,
  FileText, FolderOpen, Globe, GraduationCap, Handshake,
  Loader2, Mail, MapPin, MessageSquare, Phone, Rocket,
  User, UserCheck, Users, Video, TrendingUp, ClipboardList,
  CircleAlert, Eye, History, Send, Building2, Timer,
} from "lucide-react";

import api from "../../services/api";
import { useUniConfirm, UniDone } from "../../components/university/UniConfirm";
import {
  HistoryTimeline, MODE_LABEL, SectionTitle, dayLong, hour, toDate
} from "../../components/university/InterviewParts";

import {
  CONV_STATUS, GLASS, INK, JAKARTA, MUTED, Photo, SUB,
  TYPE_LABEL, TYPE_STYLE, cx, daysLeft, deadlineText,
  errText, fmt, plural, useJakartaFont,
} from "../../components/university/uniShared";

import {
  Btn, FullScreenSuccess, LABELS, Modal, Ring, Textarea, fileUrl
} from "./ui";

/* =========================================================
   UNIVERSITY REQUEST DETAIL
   Refonte visuelle TalentShare - Aqua Edition
   Fonctionnalités API et workflow conservées.
========================================================= */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.ts-request, .ts-request * {
  font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
}

.ts-request {
  color: #0B2235;
}

.ts-request-card {
  background: rgba(255,255,255,.78);
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 22px;
  box-shadow:
    0 1px 0 rgba(255,255,255,.9) inset,
    0 8px 28px -20px rgba(11,34,53,.24);
  backdrop-filter: blur(18px);
}

.ts-request-soft {
  background: linear-gradient(135deg,rgba(234,249,248,.95),rgba(234,245,252,.9));
  border: 1px solid rgba(22,184,177,.13);
}

.ts-request-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .11em;
  text-transform: uppercase;
  color: #668394;
}

.ts-request-title {
  font-weight: 800;
  letter-spacing: -.045em;
  color: #0B2235;
}

.ts-request-muted {
  color: #78909E;
}

.ts-request-accent {
  background: linear-gradient(110deg,#35E0D6,#16B8B1);
}

.ts-request-rise {
  animation: ts-request-rise .35s ease both;
}

@keyframes ts-request-rise {
  from { opacity: 0; transform: translateY(7px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes ts-request-pulse {
  0%,100% { box-shadow: 0 0 0 0 rgba(22,184,177,.35); }
  50% { box-shadow: 0 0 0 6px rgba(22,184,177,0); }
}

.ts-request-current {
  animation: ts-request-pulse 2s infinite;
}

.ts-request-scroll::-webkit-scrollbar { width: 5px; }
.ts-request-scroll::-webkit-scrollbar-thumb {
  background: #B9DEDE;
  border-radius: 20px;
}

@media(prefers-reduced-motion:reduce) {
  .ts-request-rise,.ts-request-current { animation:none; }
}
`;

const card = "ts-request-card";
const eyebrow = "ts-request-label";

const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE9EE] bg-white/90 px-3.5 py-2.5 text-[12px] font-bold text-[#16324F] transition hover:border-[#16B8B1] hover:bg-[#F0FBFA] hover:text-[#0F9691]";

const btnMain =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] px-4 py-2.5 text-[12px] font-extrabold text-[#0B2235] shadow-[0_5px_15px_-9px_rgba(22,184,177,.8)] transition hover:-translate-y-px hover:brightness-105";

const REQ_LABEL = {
  pending: "Sélection en cours",
  accepted: "Placement confirmé",
  declined: "Clôturée",
  withdrawn: "Retirée par l'entreprise",
};

const chipTone = (s) =>
  s === "pending"
    ? "bg-amber-50 text-amber-700 ring-amber-200"
    : s === "accepted"
      ? "bg-[#D9F5F3] text-[#0F9691] ring-[#16B8B1]/30"
      : "bg-slate-100 text-slate-600 ring-slate-200";

const STEPS = [
  ["Étude", FileSearch],
  ["Entretien", CalendarClock],
  ["Retenu", UserCheck],
  ["Confirmé", BadgeCheck],
  ["Convention", FileSignature],
  ["Démarrage", Rocket],
];

const SELECTION_LABEL = {
  pending: "En étude",
  retained: "Retenu",
  waitlisted: "Liste d'attente",
  refused: "Non retenu",
  info_requested: "Informations demandées",
  interview_requested: "Entretien demandé",
  confirmed: "Placement confirmé",
  unavailable: "Indisponible",
};

const MODE_ICON = {
  video: Video,
  onsite: MapPin,
  phone: Phone,
};

function stageOf(sel, conv) {
  if (["refused", "unavailable"].includes(sel.status)) return -1;
  if (sel.status === "confirmed")
    return conv?.started_at ? 6 : conv?.status === "signed" ? 5 : 4;
  if (sel.status === "retained") return 2;
  if (sel.status === "interview_requested") return 1;
  return 0;
}

const skillNames = (s) =>
  (s.skills || [])
    .map((k) => (typeof k === "string" ? k : k?.name))
    .filter(Boolean);

const endHour = (slot) =>
  new Date(
    toDate(slot.starts_at).getTime() +
    (slot.duration_minutes || 30) * 60000
  ).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

const countdown = (v) => {
  const d = Math.ceil((toDate(v) - Date.now()) / 86400000);
  return d < 0 ? "Passé"
    : d === 0 ? "Aujourd'hui"
      : d === 1 ? "Demain"
        : `Dans ${d} jours`;
};

/* =========================================================
   COMPOSANTS VISUELS
========================================================= */

function MiniStat({ icon: Icon, label, value, detail, color = "aqua" }) {
  const colors = {
    aqua: "bg-[#DDF7F4] text-[#0F9691]",
    blue: "bg-[#E5F0FC] text-[#3976A5]",
    purple: "bg-[#EEEAFE] text-[#7560C5]",
    amber: "bg-[#FFF4DB] text-[#B7791F]",
  };

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white bg-white/75 p-3.5 shadow-sm">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${colors[color]}`}>
        <Icon size={18} strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold text-[#78909E]">{label}</p>
        <p className="text-[21px] font-extrabold leading-tight tracking-tight text-[#0B2235]">
          {value}
        </p>
        {detail && <p className="truncate text-[10px] font-semibold text-[#0F9691]">{detail}</p>}
      </div>
    </div>
  );
}

function StepTrack({ stage, captions = [] }) {
  return (
    <ol className="flex items-start">
      {STEPS.map(([label, Icon], i) => {
        const stopped = stage < 0;
        const done = !stopped && stage > i;
        const current = !stopped && stage === i;

        return (
          <li key={label} className="relative flex-1 text-center">
            {i > 0 && (
              <span
                className={cx(
                  "absolute right-1/2 top-[17px] h-[3px] w-full -translate-y-1/2 rounded-full",
                  !stopped && stage >= i
                    ? "bg-[#16B8B1]"
                    : "bg-[#DFE9ED]"
                )}
              />
            )}

            <span
              className={cx(
                "relative mx-auto grid h-[35px] w-[35px] place-items-center rounded-full transition",
                done
                  ? "bg-[#16B8B1] text-white"
                  : current
                    ? "ts-request-current bg-white text-[#0F9691] ring-2 ring-[#16B8B1]"
                    : "bg-white text-[#9AADB8] ring-1 ring-[#DDE8ED]"
              )}
            >
              {done ? (
                <Check size={16} strokeWidth={3} />
              ) : (
                <Icon size={15} />
              )}
            </span>

            <span className={cx(
              "mt-2 block truncate text-[10.5px]",
              done || current
                ? "font-extrabold text-[#16324F]"
                : "font-semibold text-[#91A3AD]"
            )}>
              {label}
            </span>

            {captions[i] && (
              <span className="mt-1 block truncate text-[9.5px] font-bold text-[#0F9691]">
                {captions[i]}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E5EFF2] bg-white/75 p-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#DDF7F4] text-[#0F9691]">
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[10px] font-semibold text-[#8499A5]">
          {label}
        </p>
        <p className="truncate text-[12px] font-extrabold text-[#16324F]">
          {value}
        </p>
      </div>
    </div>
  );
}

function DateTile({ date, booked }) {
  const d = toDate(date);

  return (
    <div className={cx(
      "flex h-[55px] w-[55px] shrink-0 flex-col items-center justify-center rounded-xl",
      booked
        ? "bg-[#DDF7F4] text-[#0F9691]"
        : "bg-[#EDF4FA] text-[#16324F]"
    )}>
      <b className="text-[20px] font-extrabold leading-none">
        {d.getDate()}
      </b>
      <span className="mt-1 text-[9px] font-extrabold uppercase tracking-wide">
        {d.toLocaleDateString("fr-FR", { month: "short" })}
      </span>
    </div>
  );
}

function SlotTile({ x }) {
  const booked = x.status === "booked";
  const past = !booked && toDate(x.starts_at) < new Date();
  const Icon = MODE_ICON[x.mode] || Video;

  const place = x.mode === "onsite"
    ? (x.location || "Lieu à préciser")
    : x.mode === "phone"
      ? (x.location ? `Appel au ${x.location}` : "Numéro à préciser")
      : booked
        ? "Lien réservé aux participants"
        : "Lien généré au choix du créneau";

  return (
    <li className={cx(
      "flex items-center gap-3 rounded-xl border p-3 transition hover:border-[#16B8B1]/60",
      booked
        ? "border-[#A9E4DD] bg-[#F0FBF9]"
        : "border-[#E4EDF1] bg-white/90",
      past && "opacity-60"
    )}>
      <DateTile date={x.starts_at} booked={booked} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-extrabold capitalize text-[#16324F]">
          {dayLong(x.starts_at)}
        </p>
        <p className="mt-0.5 text-[11px] font-semibold text-[#78909E]">
          {hour(x.starts_at)} à {endHour(x)} · {x.duration_minutes || 30} min
        </p>
        <p className="mt-1 flex items-center gap-1.5 truncate text-[10.5px] font-medium text-[#0F9691]">
          <Icon size={12} />
          {MODE_LABEL[x.mode] || "Visio"} · {place}
        </p>
      </div>

      <span className={cx(
        "shrink-0 rounded-full px-2.5 py-1 text-[9.5px] font-extrabold",
        booked
          ? "bg-[#DDF7F4] text-[#0F9691]"
          : "bg-[#EDF2F5] text-[#718795]"
      )}>
        {booked ? "Réservé" : past ? "Passé" : "Proposé"}
      </span>
    </li>
  );
}

const ContactRow = ({ icon: Icon, children }) => (
  <li className="flex min-w-0 items-center gap-3 text-[11.5px] font-semibold text-[#36536B]">
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E3F7F5] text-[#0F9691]">
      <Icon size={14} />
    </span>
    <span className="min-w-0 truncate">{children}</span>
  </li>
);

function PanelTitle({ children, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-extrabold tracking-tight text-[#16324F]">
        {children}
      </h2>
      {action}
    </div>
  );
}
function getClearOpportunityTitle(offer) {
  const raw = String(offer?.title || "").trim();

  // Supprimer le nombre et le mot étudiant au début
  let title = raw.replace(
    /^\d+\s+(?:étudiant(?:s)?|personne(?:s)?|profil(?:s)?)\s+(?:en|pour)\s+/i,
    ""
  );

  // Supprimer le niveau : (L3), (L2), etc.
  title = title.replace(/\s*\(L\d+\)/gi, "");

  // Supprimer la durée intégrée au titre
  title = title.replace(/,\s*(?:stage|alternance|emploi)\s+de\s+.*$/i, "");

  title = title.trim().replace(/[,.]+$/, "");

  // Ajouter le type d'opportunité
  const type = TYPE_LABEL[offer?.type] || "";

  if (type && !title.toLowerCase().startsWith(type.toLowerCase())) {
    title = `${type} en ${title}`;
  }

  return title || "Opportunité de collaboration";
}
/* =========================================================
   PAGE PRINCIPALE
========================================================= */

export default function UniversityRequestDetail() {
  useJakartaFont();

  const { id } = useParams();
  const [confirmNode, ask] = useUniConfirm();

  const [req, setReq] = useState(null);
  const [live, setLive] = useState(null);
  const [canWrite, setCanWrite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [failure, setFailure] = useState(null);
  const [form, setForm] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [descOpen, setDescOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [r, me, sel] = await Promise.all([
        api.get(`/university/resources/requests/${id}`),
        api.get("/university/me").catch(() => ({ data: {} })),
        api.get(`/university/resources/requests/${id}/selection`)
          .catch(() => ({ data: null })),
      ]);

      setReq(r.data.request);
      setLive(sel.data);
      setCanWrite(
        ["owner", "admin", "internship_office"].includes(me.data?.role)
      );
    } catch {
      setMissing(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 20000);

    return () => clearInterval(t);
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="animate-spin text-[#16B8B1]" size={28} />
      </div>
    );
  }

  if (missing || !req) {
    return (
      <div className={cx(JAKARTA, "mx-auto max-w-md py-24 text-center")}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5FC] text-[#0F9691]">
          <Handshake size={26} />
        </span>
        <h1 className="mt-4 text-lg font-extrabold text-[#0B2235]">
          Demande introuvable
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Elle est supprimée ou ne concerne pas votre établissement.
        </p>
        <Link
          to="/university/resources?tab=requests"
          className={cx(btnMain, "mt-6")}
        >
          <ArrowLeft size={15} />
          Retour aux demandes
        </Link>
      </div>
    );
  }

  const offer = req.offer_full || {};
  const T = TYPE_STYLE[offer.type] || TYPE_STYLE.autre;
  const students = offer.students || [];
  const liveList = live?.students || [];
  const liveBy = Object.fromEntries(liveList.map((s) => [s.id, s]));
  const history = live?.history || [];
  const company = req.company || {};
  const pending = req.status === "pending";
  const untouched = liveList.every((s) => s.status === "pending");
  const confirmed = liveList.filter((s) => s.status === "confirmed").length;

  const studentName = (sid) =>
    students.find((s) => s.id === sid)?.name || "Étudiant";

  const events = [
    ...history,
    {
      kind: "status",
      to_status: null,
      comment: "Demande reçue",
      created_at: req.created_at,
    },
  ];

  const shownEvents = showAllHistory ? events : events.slice(0, 4);
  const dl = offer.deadline ? daysLeft(offer.deadline) : null;
  const ownerId = company.owner_user_id || company.user_id;
  const total = offer.students_count || students.length || 0;

  const stages = students.map((s) =>
    stageOf(
      liveBy[s.id] || { status: "pending" },
      (req.conventions || []).find((c) => c.student_id === s.id)
    )
  );

  const progress = stages.length
    ? Math.round(
        stages.reduce(
          (n, g) => n + (g < 0 ? 0 : Math.min(g, 6)),
          0
        ) / (stages.length * 6) * 100
      )
    : 0;

  const active = stages.filter((g) => g >= 0);
  const currentStep = active.length
    ? STEPS[Math.min(...active, 5)][0]
    : "Parcours arrêté";

  const allSlots = liveList.flatMap((s) =>
    (s.slots || []).map((x) => ({ ...x, student: s.name }))
  );

  const nextSlot =
    allSlots.find((x) => x.status === "booked") ||
    allSlots
      .filter(
        (x) =>
          x.status === "proposed" &&
          toDate(x.starts_at) > new Date()
      )
      .sort(
        (a, b) => toDate(a.starts_at) - toDate(b.starts_at)
      )[0];

  const proposedTotal = allSlots.filter(
    (x) =>
      x.status === "proposed" &&
      toDate(x.starts_at) > new Date()
  ).length;

  const interviewTotal = allSlots.filter(
    (x) => x.status === "booked"
  ).length;

  const todos = [];

  students.forEach((s) => {
    const st = liveBy[s.id];
    const conv = (req.conventions || []).find(
      (c) => c.student_id === s.id
    );

    if (canWrite && st?.status === "info_requested") {
      todos.push({
        key: `a${s.id}`,
        title: "Répondre à l'entreprise",
        hint: st.company_comment
          ? `« ${st.company_comment} »`
          : s.name,
        run: () => {
          setText("");
          setForm({ student: s, key: "answer" });
        },
      });
    }

    if (conv && conv.status === "draft") {
      todos.push({
        key: `c${s.id}`,
        title: "Compléter la convention",
        hint: s.name,
        to: `/conventions/${conv.id}`,
      });
    }

    if (conv && conv.status === "to_sign") {
      todos.push({
        key: `s${s.id}`,
        title: "Signer la convention",
        hint: s.name,
        to: `/conventions/${conv.id}`,
      });
    }
  });

  const exchanges = liveList
    .flatMap((s) => [
      s.company_comment && {
        who: "Entreprise",
        text: s.company_comment,
        student: s.name,
      },
      s.university_comment && {
        who: "Université",
        text: s.university_comment,
        student: s.name,
      },
    ])
    .filter(Boolean);

  const decline = () =>
    ask({
      title: "Clôturer cette demande ?",
      text: `${company.name} sera informée que votre établissement ne peut pas donner suite.`,
      danger: true,
      confirmLabel: "Clôturer la demande",
      onYes: () =>
        api
          .put(`/university/resources/requests/${req.id}`, {
            action: "decline",
          })
          .then(() => {
            load();
            setDeclined(true);
          })
          .catch((e) => setFailure(errText(e))),
    });

  const submit = async () => {
    setBusy(true);

    try {
      await api.put(
        `/university/resources/requests/${req.id}/students/${form.student.id}`,
        {
          action: form.key,
          comment: text.trim() || null,
        }
      );

      setResult(
        form.key === "answer"
          ? {
              title: "Réponse envoyée",
              text: `${company.name} a reçu vos précisions.`,
            }
          : {
              title: "Empêchement signalé",
              text: `${company.name} a été informée que ${form.student.name} ne peut plus participer.`,
            }
      );

      setForm(null);
      load();
    } catch (e) {
      setFailure(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const infos = [
    [GraduationCap, "Type", TYPE_LABEL[offer.type] || "Non précisé"],
    [Users, "Étudiants", plural(total, "étudiant", "étudiants")],
    [
      Clock,
      "Durée",
      offer.duration_months
        ? `${offer.duration_months} mois`
        : "Non précisée",
    ],
    [
      CalendarDays,
      "Début souhaité",
      req.start_date ? fmt(req.start_date) : "Non précisé",
    ],
    [FileText, "Demande reçue", fmt(req.created_at)],
  ];

  const contact = [
    [Mail, company.email],
    [Phone, company.phone],
    [Globe, company.website],
    [
      MapPin,
      company.city &&
        `${company.city}${company.address ? `, ${company.address}` : ""}`,
    ],
  ].filter(([, v]) => v);

  return (
    <div className={cx(JAKARTA, "ts-request min-h-screen p-3 sm:p-5 lg:p-6")}>
      <style>{CSS}</style>

      {/* FIL D'ARIANE */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav
          className="flex min-w-0 items-center gap-2 text-[11.5px] font-semibold text-[#78909E]"
          aria-label="Fil d'Ariane"
        >
          <Link
            to="/university/resources"
            className="transition hover:text-[#0F9691]"
          >
            Ressources
          </Link>
          <ChevronRight size={13} />
          <Link
            to="/university/resources?tab=requests"
            className="transition hover:text-[#0F9691]"
          >
            Demandes
          </Link>
          <ChevronRight size={13} />
          <span className="truncate font-extrabold text-[#16324F]">
            {company.name}
          </span>
        </nav>

        <span
          className={cx(
            "inline-flex rounded-full px-3 py-1.5 text-[10.5px] font-extrabold ring-1",
            chipTone(req.status)
          )}
        >
          {REQ_LABEL[req.status] || req.status}
        </span>
      </div>

      {/* SYNTHÈSE RAPIDE */}
      <section className="ts-request-rise mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MiniStat
          icon={Users}
          label="Étudiants concernés"
          value={total}
          detail="Profils proposés"
          color="aqua"
        />
        <MiniStat
          icon={UserCheck}
          label="Placements confirmés"
          value={confirmed}
          detail={`${total ? Math.round((confirmed / total) * 100) : 0}% des étudiants`}
          color="blue"
        />
        <MiniStat
          icon={CalendarClock}
          label="Entretiens réservés"
          value={interviewTotal}
          detail={`${proposedTotal} créneau(x) proposé(s)`}
          color="purple"
        />
        <MiniStat
          icon={TrendingUp}
          label="Progression globale"
          value={`${progress}%`}
          detail={currentStep}
          color="amber"
        />
      </section>

      {/* CONTENU */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">

        {/* COLONNE PRINCIPALE */}
        <main className="min-w-0 space-y-4">

          {/* RESSOURCE DEMANDÉE */}
          <section className={`${card} ts-request-rise overflow-hidden p-4 sm:p-5`}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <Photo
                  src={company.logo_url}
                  name={company.name}
                  size={48}
                  round="rounded-xl"
                />
                <div className="min-w-0">
                 <p className={eyebrow}>DEMANDE DE COLLABORATION</p>

<h1 className={cx(
  "mt-1.5 text-[21px] font-extrabold leading-snug tracking-tight sm:text-[23px]",
  INK
)}>
  {getClearOpportunityTitle(offer)}
</h1>

<p className={cx("mt-2 text-[13px] font-medium leading-relaxed", SUB)}>
  Une opportunité proposée par{" "}
  <span className={cx("font-extrabold", INK)}>{company.name}</span>
  {" "}pour {plural(total, "un étudiant", "plusieurs étudiants")}.
</p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#EAF9F8] px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-[#16B8B1]" />
                <span className="text-[10.5px] font-extrabold text-[#0F9691]">
                  {REQ_LABEL[req.status] || req.status}
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {infos.map(([Icon, label, value]) => (
                <InfoTile
                  key={label}
                  icon={Icon}
                  label={label}
                  value={value}
                />
              ))}
            </div>

            <div className="mt-4 border-t border-[#E6EFF2] pt-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className={eyebrow}>
                  Étudiant{students.length > 1 ? "s" : ""} concerné
                  {students.length > 1 ? "s" : ""}
                </p>
                <span className="rounded-full bg-[#EAF9F8] px-2.5 py-1 text-[10px] font-extrabold text-[#0F9691]">
                  {students.length} profil(s)
                </span>
              </div>

              <div className="space-y-2">
                {students.map((s) => {
                  const st = liveBy[s.id];
                  const skills = skillNames(s);
                  const cv = s.cv_url || s.cv_path;
                  const avail = LABELS.placement[s.placement_status];

                  return (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4EDF1] bg-white/75 p-3 transition hover:border-[#16B8B1]/50"
                    >
                      <Photo
                        src={s.avatar_url}
                        name={s.name}
                        size={46}
                        round="rounded-full"
                        className="ring-2 ring-[#DDF7F4]"
                      />

                      <div className="min-w-0 flex-1 basis-40">
                        <p className="truncate text-[12.5px] font-extrabold text-[#16324F]">
                          {s.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#8195A1]">
                          {[s.program, s.level].filter(Boolean).join(" · ") ||
                            "Filière non précisée"}
                        </p>

                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {st && (
                            <span className="rounded-full bg-[#DDF7F4] px-2 py-0.5 text-[9.5px] font-extrabold text-[#0F9691]">
                              {SELECTION_LABEL[st.status] || st.status}
                            </span>
                          )}
                          {avail && (
                            <span className="rounded-full bg-[#EDF2F5] px-2 py-0.5 text-[9.5px] font-bold text-[#718795]">
                              {avail}
                            </span>
                          )}
                          {skills.slice(0, 3).map((k) => (
                            <span
                              key={k}
                              className={cx(
                                "rounded-full px-2 py-0.5 text-[9px] font-bold",
                                T.chip
                              )}
                            >
                              {k}
                            </span>
                          ))}
                          {skills.length > 3 && (
                            <span className="rounded-full bg-[#EDF2F5] px-2 py-0.5 text-[9px] font-bold text-[#718795]">
                              +{skills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {s.user_id && (
                          <Link
                            to={`/talents/${s.user_id}`}
                            className={btnGhost}
                          >
                            <User size={13} />
                            Profil
                          </Link>
                        )}
                        {s.portfolio_slug && (
                          <a
                            href={`/portfolio/${s.portfolio_slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className={btnGhost}
                          >
                            <FolderOpen size={13} />
                            Portfolio
                          </a>
                        )}
                        {cv && (
                          <a
                            href={fileUrl(cv)}
                            target="_blank"
                            rel="noreferrer"
                            className={btnGhost}
                          >
                            <FileText size={13} />
                            CV
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SUIVI DE LA SÉLECTION */}
          <section className={`${card} ts-request-rise p-4 sm:p-5`}>
            <PanelTitle
              action={
                <span className="rounded-full bg-[#EAF9F8] px-2.5 py-1 text-[10px] font-extrabold text-[#0F9691]">
                  {progress}% terminé
                </span>
              }
            >
              Suivi de la sélection
            </PanelTitle>

            <p className="mb-5 text-[11.5px] font-medium leading-5 text-[#8296A2]">
              L'entreprise mène la sélection et les entretiens. L'université
              accompagne les étudiants jusqu'à la confirmation et la
              convention tripartite.
            </p>

            <div className="mb-5 rounded-xl border border-[#DDEFEF] bg-gradient-to-r from-[#F0FBFA] to-[#F2F7FD] p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#78909E]">
                  Avancement du parcours
                </span>
                <span className="text-[12px] font-extrabold text-[#0F9691]">
                  {progress}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#35E0D6] to-[#16B8B1] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="space-y-7">
              {students.map((s, idx) => {
                const st = liveBy[s.id] || {
                  status: "pending",
                  slots: [],
                };

                const conv = (req.conventions || []).find(
                  (c) => c.student_id === s.id
                );

                const stage = stageOf(st, conv);
                const booked = (st.slots || []).find(
                  (x) => x.status === "booked"
                );

                const proposed = (st.slots || []).filter(
                  (x) =>
                    x.status === "proposed" &&
                    toDate(x.starts_at) > new Date()
                );

                const open =
                  canWrite &&
                  !["confirmed", "unavailable", "refused"].includes(
                    st.status
                  );

                let banner;

                if (st.status === "info_requested") {
                  banner = [
                    "amber",
                    `L'entreprise demande des informations${
                      st.company_comment
                        ? ` : « ${st.company_comment} »`
                        : "."
                    }`,
                  ];
                } else if (booked) {
                  banner = [
                    "teal",
                    `Entretien prévu le ${dayLong(booked.starts_at)} · ${hour(
                      booked.starts_at
                    )} - ${endHour(booked)}`,
                  ];
                } else if (proposed.length) {
                  banner = [
                    "amber",
                    `${plural(
                      proposed.length,
                      "créneau",
                      "créneaux"
                    )} proposé(s) à l'étudiant, en attente de son choix.`,
                  ];
                } else if (st.status === "interview_requested") {
                  banner = [
                    "amber",
                    "L'entreprise prépare des créneaux d'entretien.",
                  ];
                } else if (st.status === "retained") {
                  banner = [
                    "amber",
                    "Étudiant retenu : en attente de la confirmation de sa disponibilité.",
                  ];
                } else if (st.status === "confirmed") {
                  banner = [
                    "teal",
                    conv
                      ? "Placement confirmé : la convention tripartite est créée."
                      : "Placement confirmé.",
                  ];
                } else if (st.status === "waitlisted") {
                  banner = [
                    "slate",
                    "L'entreprise a placé l'étudiant sur liste d'attente.",
                  ];
                } else if (st.status === "refused") {
                  banner = [
                    "slate",
                    "L'entreprise ne poursuit pas avec cet étudiant.",
                  ];
                } else if (st.status === "unavailable") {
                  banner = [
                    "slate",
                    "L'étudiant n'est plus disponible pour ce placement.",
                  ];
                } else {
                  banner = [
                    "slate",
                    "L'entreprise étudie le profil de l'étudiant.",
                  ];
                }

                const tone = {
                  amber:
                    "bg-[#FFF9E9] text-[#96621D] border-[#F5E5B9]",
                  teal:
                    "bg-[#EAF9F7] text-[#0F7775] border-[#C5EBE5]",
                  slate:
                    "bg-[#F2F5F7] text-[#687F8D] border-[#E3EAEE]",
                }[banner[0]];

                const captions = [];

                if (booked) {
                  captions[1] = `${toDate(
                    booked.starts_at
                  ).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "short",
                  })} · ${hour(booked.starts_at)}`;
                } else if (proposed.length) {
                  captions[1] = plural(
                    proposed.length,
                    "créneau",
                    "créneaux"
                  );
                }

                return (
                  <div
                    key={s.id}
                    className={cx(
                      idx > 0 &&
                        "border-t border-[#E5EDF0] pt-6"
                    )}
                  >
                    <div className="mb-4 flex items-center gap-2.5">
                      <Photo
                        src={s.avatar_url}
                        name={s.name}
                        size={34}
                        round="rounded-full"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-extrabold text-[#16324F]">
                          {s.name}
                        </p>
                        <p className="text-[10px] font-medium text-[#8A9DA7]">
                          Parcours de sélection
                        </p>
                      </div>
                      <span className="rounded-full bg-[#F0F6F8] px-2.5 py-1 text-[9px] font-extrabold text-[#708795]">
                        {SELECTION_LABEL[st.status] || st.status}
                      </span>
                    </div>

                    <StepTrack stage={stage} captions={captions} />

                    <div className={`mt-5 rounded-xl border px-3.5 py-3 text-[11px] font-bold leading-5 ${tone}`}>
                      {banner[1]}
                    </div>

                    {st.slots?.length > 0 && (
                      <div className="mt-3">
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#78909E]">
                          Créneaux d'entretien
                        </p>
                        <ul className="grid gap-2 md:grid-cols-2">
                          {st.slots.map((x) => (
                            <SlotTile key={x.id} x={x} />
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {conv && (
                        <Link
                          to={`/conventions/${conv.id}`}
                          className={btnMain}
                        >
                          <FileSignature size={13} />
                          {conv.status === "draft"
                            ? "Compléter la convention"
                            : "Ouvrir la convention"}
                          <span className="rounded-full bg-white/60 px-2 py-0.5 text-[9px] font-extrabold">
                            {conv.started_at
                              ? "En cours"
                              : (CONV_STATUS[conv.status] ||
                                  CONV_STATUS.draft)[0]}
                          </span>
                        </Link>
                      )}

                      {open && st.status === "info_requested" && (
                        <button
                          type="button"
                          className={btnMain}
                          onClick={() => {
                            setText("");
                            setForm({ student: s, key: "answer" });
                          }}
                        >
                          <MessageSquare size={13} />
                          Répondre
                        </button>
                      )}

                      {ownerId && (
                        <Link
                          to={`/messages?to=${ownerId}`}
                          className={btnGhost}
                        >
                          <Send size={13} />
                          Contacter l'entreprise
                        </Link>
                      )}

                      {open && (
                        <button
                          type="button"
                          onClick={() => {
                            setText("");
                            setForm({
                              student: s,
                              key: "unavailable",
                            });
                          }}
                          className="ml-auto text-[10.5px] font-bold text-[#94A4AD] transition hover:text-rose-500"
                        >
                          Signaler un empêchement
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* INFORMATIONS COMPLÉMENTAIRES */}
          {(offer.skills?.length > 0 ||
            offer.description ||
            offer.deadline ||
            offer.available_from) && (
            <section className={`${card} ts-request-rise p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-3">
                <PanelTitle
                  action={
                    offer.description ? (
                      <button
                        type="button"
                        onClick={() => setDescOpen((v) => !v)}
                        className="text-[10.5px] font-extrabold text-[#0F9691] hover:underline"
                      >
                        {descOpen ? "Réduire" : "Voir le détail"}
                        <ChevronRight
                          size={12}
                          className="ml-1 inline"
                        />
                      </button>
                    ) : null
                  }
                >
                  Informations complémentaires
                </PanelTitle>
              </div>

              {offer.skills?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {offer.skills.map((k) => (
                    <span
                      key={k}
                      className={cx(
                        "rounded-lg px-3 py-1.5 text-[10.5px] font-bold",
                        T.chip
                      )}
                    >
                      {k}
                    </span>
                  ))}
                </div>
              )}

              {(offer.deadline || offer.available_from) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {offer.deadline && (
                    <span
                      className={cx(
                        "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold",
                        dl !== null && dl <= 14
                          ? "bg-amber-50 text-amber-700"
                          : "bg-[#EDF3F6] text-[#627D8B]"
                      )}
                    >
                      <Clock size={12} />
                      Réponse avant le {fmt(offer.deadline)} ·{" "}
                      {deadlineText(dl)}
                    </span>
                  )}

                  {offer.available_from && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF9F8] px-3 py-2 text-[10px] font-bold text-[#0F9691]">
                      <CalendarDays size={12} />
                      Disponible dès le {fmt(offer.available_from)}
                    </span>
                  )}
                </div>
              )}

              {offer.description && (
                <p
                  className={cx(
                    "mt-4 whitespace-pre-line text-[12px] font-medium leading-6 text-[#607987]",
                    !descOpen && "line-clamp-3"
                  )}
                >
                  {offer.description}
                </p>
              )}
            </section>
          )}
        </main>

        {/* PANNEAU LATÉRAL */}
        <aside className="space-y-4 xl:sticky xl:top-4">

          {/* ACTIONS */}
          <section className={`${card} ts-request-rise p-4`}>
            <PanelTitle
              action={
                todos.length > 0 ? (
                  <span className="rounded-full bg-[#FFF3DB] px-2 py-1 text-[9.5px] font-extrabold text-[#A36B1B]">
                    {todos.length} à traiter
                  </span>
                ) : null
              }
            >
              Actions à mener
            </PanelTitle>

            {todos.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D8EFEB] bg-[#F0FAF8] p-3">
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-[#0F9691]"
                />
                <p className="text-[10.5px] font-semibold leading-5 text-[#426B6A]">
                  Aucune action requise. Vous suivez ce placement et serez
                  notifié à chaque étape.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {todos.map((t) => {
                  const inner = (
                    <>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FFF2D8] text-[#B47B22]">
                        <Clock size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-extrabold text-[#16324F]">
                          {t.title}
                        </span>
                        <span className="block truncate text-[10px] font-medium text-[#8A9DA7]">
                          {t.hint}
                        </span>
                      </span>
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-[#B47B22]"
                      />
                    </>
                  );

                  const cls =
                    "flex w-full items-center gap-2.5 rounded-xl border border-[#F0E4C8] bg-[#FFFBF2] p-2.5 text-left transition hover:border-[#E4C98F]";

                  return (
                    <li key={t.key}>
                      {t.to ? (
                        <Link to={t.to} className={cls}>
                          {inner}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={t.run}
                          className={cls}
                        >
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* DEMANDEUR */}
          <section className={`${card} ts-request-rise overflow-hidden`}>
            <div className="h-2 bg-gradient-to-r from-[#35E0D6] via-[#16B8B1] to-[#BFE8F7]" />

            <div className="p-4">
              <p className={eyebrow}>Demandeur</p>

              <div className="mt-3 flex items-center gap-3">
                <Photo
                  src={company.logo_url}
                  name={company.name}
                  size={48}
                  round="rounded-xl"
                />

                <div className="min-w-0">
                  <h2 className="truncate text-[13px] font-extrabold text-[#16324F]">
                    {company.name}
                  </h2>
                  <p className="mt-0.5 text-[10.5px] font-medium text-[#8498A4]">
                    {company.sector || "Entreprise"}
                  </p>
                  {company.city && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-[#0F9691]">
                      <MapPin size={11} />
                      {company.city}
                    </p>
                  )}
                </div>
              </div>

              {contact.length > 0 && (
                <ul className="mt-4 space-y-2 border-t border-[#E9EFF2] pt-3">
                  {contact.map(([Icon, v], i) => (
                    <ContactRow key={i} icon={Icon}>
                      {v}
                    </ContactRow>
                  ))}
                </ul>
              )}

              {company.id && (
                <Link
                  to={`/entreprises/${company.id}`}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE9ED] bg-white py-2.5 text-[11px] font-extrabold text-[#16324F] transition hover:border-[#16B8B1] hover:bg-[#F0FBFA]"
                >
                  <Eye size={14} />
                  Voir le profil public
                  <ChevronRight size={13} />
                </Link>
              )}
            </div>
          </section>

          {/* MESSAGE RÉCENT */}
          <section className={`${card} ts-request-rise p-4`}>
            <PanelTitle>Message récent</PanelTitle>

            {req.message ? (
              <div className="flex gap-2.5">
                <Photo
                  src={company.logo_url}
                  name={company.name}
                  size={32}
                  round="rounded-full"
                />

                <div className="min-w-0 flex-1">
                  <div className="rounded-xl rounded-tl-sm border border-[#DDEFEF] bg-[#F0FAF9] p-3 text-[11px] font-medium leading-[1.8] text-[#36536B]">
                    <p className="whitespace-pre-line">{req.message}</p>
                  </div>
                  <p className="mt-2 text-[9.5px] font-semibold text-[#93A4AE]">
                    {company.name} · {fmt(req.created_at)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[11px] font-medium text-[#8A9DA7]">
                L'entreprise n'a laissé aucun message.
              </p>
            )}

            {exchanges.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-[#E6EFF2] pt-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#78909E]">
                  Échanges complémentaires
                </p>

                {exchanges.map((x, i) => (
                  <div key={i} className="text-[10.5px] leading-5">
                    <p className="font-extrabold text-[#16324F]">
                      {x.who}
                      <span className="font-semibold text-[#91A1AA]">
                        {" "}· {x.student}
                      </span>
                    </p>
                    <p className="font-medium text-[#718794]">
                      {x.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {ownerId && (
              <Link
                to={`/messages?to=${ownerId}`}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAF9F8] py-2.5 text-[10.5px] font-extrabold text-[#0F9691] transition hover:bg-[#DDF5F2]"
              >
                <MessageSquare size={13} />
                Ouvrir la conversation
              </Link>
            )}
          </section>

          {/* HISTORIQUE */}
          <section className={`${card} ts-request-rise p-4`}>
            <PanelTitle
              action={
                events.length > 4 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllHistory((v) => !v)}
                    className="text-[10px] font-extrabold text-[#0F9691] hover:underline"
                  >
                    {showAllHistory ? "Réduire" : "Voir tout"}
                  </button>
                ) : null
              }
            >
              Historique ({events.length})
            </PanelTitle>

            <HistoryTimeline
              events={shownEvents}
              nameOf={studentName}
              showName={students.length > 1}
              className="ts-request-scroll max-h-[360px] overflow-y-auto pr-1"
            />
          </section>

          {/* SUIVRE LES DEMANDES */}
          <section className={`${card} ts-request-rise p-4`}>
            <PanelTitle>Suivre vos demandes</PanelTitle>

            <div className="rounded-xl bg-[#EFF9F8] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-[#66858A]">
                  Placements confirmés
                </span>
                <span className="text-[17px] font-extrabold text-[#0F9691]">
                  {confirmed}/{total}
                </span>
              </div>

              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#16B8B1]"
                  style={{
                    width: `${total ? (confirmed / total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <Link
              to="/university/resources?tab=requests"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE9ED] bg-white py-2.5 text-[10.5px] font-extrabold text-[#16324F] transition hover:border-[#16B8B1]"
            >
              <ClipboardList size={14} />
              Voir toutes les demandes
              <ChevronRight size={13} />
            </Link>

            {pending && canWrite && untouched && (
              <button
                type="button"
                onClick={decline}
                className="mt-3 w-full text-center text-[10.5px] font-bold text-[#9AA8AF] transition hover:text-rose-500"
              >
                Clôturer la demande
              </button>
            )}
          </section>

        </aside>
      </div>

      {/* MODALE RÉPONSE / EMPÊCHEMENT */}
      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={
          form?.key === "answer"
            ? "Répondre à l'entreprise"
            : "Signaler un empêchement"
        }
        subtitle={form?.student.name}
        tone={form?.key === "unavailable" ? "rose" : "teal"}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setForm(null)}>
              Annuler
            </Btn>
            <Btn
              loading={busy}
              variant={
                form?.key === "unavailable"
                  ? "solidDanger"
                  : "primary"
              }
              disabled={
                form?.key === "answer" && !text.trim()
              }
              onClick={submit}
            >
              {form?.key === "answer"
                ? "Envoyer la réponse"
                : "Signaler l'empêchement"}
            </Btn>
          </>
        }
      >
        {form && (
          <div className="space-y-3">
            <p className="text-[12px] font-medium leading-5 text-[#36536B]">
              {form.key === "answer"
                ? `Votre réponse sera transmise à ${company.name}.`
                : `${company.name} sera informée que l'étudiant ne peut plus participer à ce placement.`}
            </p>

            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                form.key === "answer"
                  ? "Votre message (obligatoire)"
                  : "Motif (facultatif)"
              }
            />
          </div>
        )}
      </Modal>

      {/* SUCCÈS */}
      <FullScreenSuccess
        open={!!result}
        title={result?.title}
        text={result?.text}
        primaryLabel="Continuer"
        onPrimary={() => setResult(null)}
      />

      {/* ERREUR */}
      <Modal
        open={!!failure}
        onClose={() => setFailure(null)}
        title="Action impossible"
        footer={
          <Btn onClick={() => setFailure(null)}>
            Fermer
          </Btn>
        }
      >
        <p className="text-[13px] font-medium text-[#16324F]">
          {failure}
        </p>
      </Modal>

      {confirmNode}

      <UniDone
        open={declined}
        title="Demande clôturée"
        text={`${company.name} a été informée de votre décision.`}
        onClose={() => setDeclined(false)}
        closeLabel="Fermer"
      />
    </div>
  );
}
