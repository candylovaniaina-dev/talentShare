import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell, MessageSquare, Eye, Sparkles, Handshake, CheckCircle, Target, XCircle,
  Clock, UserPlus, AlertCircle, FileText, Video, UserCheck, Heart, MessageCircle,
  CheckCheck, Inbox, LoaderCircle, RefreshCw, GraduationCap,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

/* -------------------------------------------------------------------------- */
/*   Icônes : tuiles dégradées aux couleurs du thème Aqua                      */
/* -------------------------------------------------------------------------- */
const TONES = {
  teal: "bg-gradient-to-br from-[#5EE0DA] to-[#16B8B1] text-[#06303A]",
  navy: "bg-gradient-to-br from-[#2B6B88] to-[#0B3445] text-white",
  mint: "bg-gradient-to-br from-[#C9F3F5] to-[#A8EDE8] text-[#0B3445]",
  sky: "bg-gradient-to-br from-[#BBDFFF] to-[#7FB8F5] text-[#0B3445]",
  lavender: "bg-gradient-to-br from-[#E4DCFF] to-[#B9A8F5] text-[#33266B]",
  slate: "bg-gradient-to-br from-[#C5D3DC] to-[#93A8B6] text-white",
};
const t = (icon, tone) => ({ icon, tone });

const ICONS = {
  new_message: t(MessageSquare, "sky"),
  resource_offer_published: t(Handshake, "teal"),
  offer_viewed: t(Eye, "slate"),
  offer_contacted: t(Handshake, "teal"),
  proposal_accepted: t(CheckCircle, "teal"),
  proposal_declined: t(XCircle, "slate"),
  talent_available: t(Handshake, "teal"),
  mission_pending_approval: t(Target, "lavender"),
  mission_created_pending: t(Target, "lavender"),
  mission_accepted: t(CheckCircle, "teal"),
  mission_declined: t(XCircle, "slate"),
  availability_expiring: t(Clock, "slate"),
  saved_search_match: t(Sparkles, "mint"),
  resource_request_published: t(Target, "teal"),
  resource_request_matched: t(UserPlus, "sky"),
  resource_request_expiring: t(AlertCircle, "slate"),
  resource_request_closed: t(FileText, "slate"),
  proposal_received: t(FileText, "lavender"),
  proposal_expired: t(AlertCircle, "slate"),
  new_application: t(FileText, "teal"),
  application_viewed: t(Eye, "mint"),
  application_shortlisted: t(UserCheck, "lavender"),
  application_interview: t(Video, "sky"),
  application_accepted: t(CheckCircle, "teal"),
  application_rejected: t(XCircle, "slate"),
  offer_liked: t(Heart, "lavender"),
  offer_commented: t(MessageCircle, "sky"),
  request_liked: t(Heart, "lavender"),
  request_commented: t(MessageCircle, "sky"),
  talent_waitlist_joined: t(Clock, "navy"),
  talent_unavailable: t(AlertCircle, "slate"),

  university_partnership_invite: t(GraduationCap, "navy"),
  company_partnership_accepted: t(CheckCircle, "teal"),
  company_partnership_declined: t(XCircle, "slate"),
  company_partnership_ended: t(Clock, "slate"),
  university_opportunity_published: t(Sparkles, "mint"),
  university_partnership_request: t(Handshake, "navy"),
  university_partnership_accepted: t(CheckCircle, "teal"),
  university_partnership_declined: t(XCircle, "slate"),
  university_partnership_ended: t(Clock, "slate"),
  university_opportunity_applied: t(UserPlus, "teal"),
  university_candidate_update: t(CheckCircle, "teal"),
  university_application_update: t(FileText, "sky"),
  university_candidate_forwarded: t(UserCheck, "mint"),
  university_opportunity: t(GraduationCap, "teal"),

  // ✅ NOUVELLES ICÔNES — WORKFLOW UNIVERSITÉ / SÉLECTIONS / ENTRETIENS / CONVENTIONS
  university_resource_interest: t(Handshake, "teal"),
  university_selection_response: t(UserCheck, "lavender"),
  university_selection_updated: t(UserCheck, "lavender"),
  university_student_retained: t(CheckCircle, "teal"),
  university_student_placed: t(CheckCircle, "teal"),
  university_student_response: t(UserCheck, "mint"),
  university_interview_slots: t(Video, "sky"),
  university_interview_booked: t(Video, "teal"),
  university_convention_to_sign: t(FileText, "lavender"),
  university_convention_signature: t(FileText, "sky"),
  university_convention_signed: t(CheckCircle, "teal"),
  university_collaboration_started: t(Handshake, "teal"),
  university_resource_published: t(GraduationCap, "teal"),
  university_resource_status: t(GraduationCap, "slate"),
  university_resource_declined: t(XCircle, "slate"),
  university_resource_accepted: t(CheckCircle, "teal"),

  default: t(Handshake, "teal"),
};

const API_BASE = "http://localhost:8001";
const FONT = "font-['Plus_Jakarta_Sans',sans-serif]";

/* -------------------------------------------------------------------------- */
/*   Utilitaires                                                              */
/* -------------------------------------------------------------------------- */
const clean = (s) =>
  String(s ?? "")
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();

function formatRelativeTime(dateStr) {
  if (!dateStr) return "";
  const then = new Date(dateStr).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diff < 60) return "À l'instant";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function groupLabel(dateStr) {
  const then = new Date(dateStr);
  if (Number.isNaN(then.getTime())) return "Plus ancien";
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const days = Math.floor((startToday.getTime() - new Date(then).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return "Aujourd’hui";
  if (days === 1) return "Hier";
  if (days < 7) return "Cette semaine";
  return "Plus ancien";
}

function getNotificationData(payload) {
  const data = Array.isArray(payload) ? payload : Array.isArray(payload?.notifications) ? payload.notifications : [];
  const unread =
    !Array.isArray(payload) && payload?.unread_count != null
      ? payload.unread_count
      : data.filter((n) => !n.read_at).length;
  return { data, unread };
}

function renderBody(text) {
  return String(text)
    .split(/(«[^»]*»)/g)
    .map((part, i) =>
      part.startsWith("«") ? (
        <span key={i} className="font-semibold text-[#0B3445] dark:text-slate-200">{part}</span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
}

const OWN_POST_TYPES = new Set([
  "offer_liked", "offer_commented", "offer_viewed", "offer_contacted",
  "new_application", "request_liked", "request_commented",
]);

function getPostTarget(notification) {
  const type = notification.type || "";
  const d = notification.data || {};
  const subjectId = notification.subject_id;
  let kind = null;
  let id = null;

  if (type.startsWith("offer_")) {
    kind = "offer";
    id = d.job_offer_id ?? d.offer_id ?? subjectId;
  } else if (type === "new_application" || type.startsWith("application_")) {
    kind = "offer";
    id = d.job_offer_id ?? d.offer_id ?? null;
  } else if (type.startsWith("request_") || type.startsWith("resource_request_")) {
    kind = "request";
    id = d.resource_request_id ?? d.request_id ?? subjectId;
  }

  if (!kind || id == null || id === "") return null;
  return { kind, id: String(id), own: OWN_POST_TYPES.has(type) };
}

/* -------------------------------------------------------------------------- */
/*   Avatar (affiche toujours la photo de l'acteur si elle existe)            */
/* -------------------------------------------------------------------------- */
function resolveImage(actor) {
  if (!actor) return null;
  const path =
    actor.avatar_path ||
    actor.logo_path ||
    actor.professional_profile?.avatar_path ||
    actor.professionalProfile?.avatar_path ||
    actor.company?.logo_path ||
    actor.company?.logo_url;

  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${API_BASE}${path.startsWith("/") ? "" : "/"}${path.startsWith("/storage") ? "" : "storage/"}${path.replace(/^\/?(storage\/)?/, "")}`;
}

function NotifAvatar({ actor, config }) {
  const [failed, setFailed] = useState(false);
  const Icon = config.icon;
  const url = resolveImage(actor);
  const initials = actor?.name
    ? actor.name.trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase()
    : null;

  if (!actor) {
    return (
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-[0_8px_16px_-8px_rgba(11,52,69,.45)] ${TONES[config.tone]}`}>
        <Icon size={18} strokeWidth={2} />
      </span>
    );
  }

  return (
    <span className="relative h-11 w-11 shrink-0">
      {url && !failed ? (
        <img
          src={url}
          alt={actor.name || "Photo"}
          onError={() => setFailed(true)}
          className="h-full w-full rounded-2xl object-cover ring-2 ring-white shadow-[0_8px_16px_-8px_rgba(11,52,69,.45)]"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-[#5EE0DA] to-[#16B8B1] text-xs font-bold text-[#06303A] ring-2 ring-white shadow-[0_8px_16px_-8px_rgba(11,52,69,.45)]">
          {initials || <Icon size={16} />}
        </span>
      )}
      <span className={`absolute -bottom-1 -right-1 flex h-[20px] w-[20px] items-center justify-center rounded-full ring-2 ring-white ${TONES[config.tone]}`}>
        <Icon size={10} strokeWidth={2.6} />
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*   Composant principal                                                      */
/* -------------------------------------------------------------------------- */
export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");

  const ref = useRef(null);
  const successTimer = useRef(null);

  const role = user?.role?.toLowerCase();
  const isCompany = role === "company" || role === "entreprise";

  const load = async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
      setRefreshing(true);
    }
    try {
      const response = await api.get("/notifications");
      const { data, unread } = getNotificationData(response.data);
      setItems(data);
      setUnreadCount(unread);
      setError("");
    } catch {
      setError("Impossible de charger les notifications.");
    } finally {
      if (showLoader) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    load(true);
    const interval = setInterval(() => load(), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => () => window.clearTimeout(successTimer.current), []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEscape = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  const flashSuccess = (message) => {
    setSuccess(message);
    window.clearTimeout(successTimer.current);
    successTimer.current = window.setTimeout(() => setSuccess(""), 2800);
  };

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setItems((cur) => cur.map((i) => (i.id === id ? { ...i, read_at: i.read_at || new Date().toISOString() } : i)));
      setUnreadCount((c) => Math.max(0, c - 1));
      return true;
    } catch {
      return false;
    }
  };

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await api.post("/notifications/read-all");
      const now = new Date().toISOString();
      setItems((cur) => cur.map((i) => ({ ...i, read_at: i.read_at || now })));
      setUnreadCount(0);
      setError("");
      flashSuccess("Tout est marqué comme lu.");
    } catch {
      setError("Impossible de tout marquer comme lu.");
    } finally {
      setMarkingAll(false);
    }
  };

  const redirectToTarget = (notification) => {
    const type = notification.type || "";
    const d = notification.data || {};
    const target = getPostTarget(notification);

    if (isCompany && type === "new_application") {
      const offerId = d.job_offer_id ?? d.offer_id ?? target?.id;
      if (offerId) {
        navigate(`/job-offers/${offerId}/applications`);
        return true;
      }
    }

    if (target) {
      if (isCompany) {
        navigate(`/company?highlight=${target.id}&kind=${target.kind}`);
        return true;
      }
      if (target.kind === "request") {
        if (target.own) {
          navigate("/my-activity?tab=profile", { state: { scrollToRequestId: target.id, nonce: Date.now() } });
        } else {
          navigate(`/resource-requests/${target.id}`);
        }
        return true;
      }
      if (target.kind === "offer") {
        navigate(`/job-offers/${target.id}`);
        return true;
      }
    }

    // ✅ Redirection dédiée à tout le workflow université
    if (type.startsWith("university_")) {
      if (d.convention_id) {
        navigate(`/conventions/${d.convention_id}`);
        return true;
      }
      if (role === "student") {
        navigate("/my-selections");
        return true;
      }
      if (role === "university" && d.interest_id) {
        navigate(`/university/resources/requests/${d.interest_id}`);
        return true;
      }
      if (isCompany && d.offer_id) {
        navigate(`/resource-offers/browse?tab=universities&uoffer=${d.offer_id}`);
        return true;
      }
    }

    if (notification.action_url) {
      navigate(notification.action_url);
      return true;
    }

    if (type.startsWith("talent_")) {
      navigate(d.url || "/resource-offers/browse");
      return true;
    }

    const subjectId = notification.subject_id || d.proposal_id || d.mission_id;
    if (type.startsWith("proposal_") && subjectId) { navigate(`/proposals/${subjectId}`); return true; }
    if (type.startsWith("mission_") && subjectId) { navigate(`/missions/${subjectId}`); return true; }
    if (type === "new_message") { navigate("/messages"); return true; }

    return false;
  };

  const handleClick = async (notification) => {
    if (!notification.read_at) await markRead(notification.id);
    setOpen(false);
    redirectToTarget(notification);
  };

  const isClickable = (n) => {
    const type = n.type || "";
    return (
      Boolean(n.action_url) ||
      Boolean(getPostTarget(n)) ||
      (type.startsWith("proposal_") && Boolean(n.subject_id)) ||
      (type.startsWith("mission_") && Boolean(n.subject_id)) ||
      type === "new_message" ||
      type.startsWith("talent_") ||
      type.startsWith("university_") // ✅ toutes les notifs université sont cliquables
    );
  };

  const grouped = useMemo(() => {
    const list = (filter === "unread" ? items.filter((i) => !i.read_at) : items)
      .slice()
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    const order = ["Aujourd’hui", "Hier", "Cette semaine", "Plus ancien"];
    const map = new Map(order.map((k) => [k, []]));
    list.forEach((n) => map.get(groupLabel(n.created_at)).push(n));
    return order.map((k) => ({ label: k, rows: map.get(k) })).filter((g) => g.rows.length > 0);
  }, [items, filter]);

  const tabs = [
    { id: "all", label: "Toutes", count: items.length },
    { id: "unread", label: "Non lues", count: unreadCount },
  ];

  return (
    <div className={`relative ${FONT}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((c) => !c)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} non lues` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Notifications"
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ring-1 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
          open
            ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] ring-white/60 shadow-[0_8px_18px_-8px_rgba(22,184,177,.8)]"
            : "bg-white/70 text-[#0B3445] ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-[#16B8B1]/20 dark:hover:text-[#5EE0DA]"
        }`}
      >
        <Bell size={19} strokeWidth={1.9} className={unreadCount > 0 && !open ? "origin-top animate-[wiggle_2.4s_ease-in-out_infinite]" : ""} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#0B2A3F]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <style>{`
        @keyframes wiggle { 0%, 88%, 100% { transform: rotate(0) } 91% { transform: rotate(14deg) } 94% { transform: rotate(-12deg) } 97% { transform: rotate(8deg) } }
        @keyframes notifIn { from { opacity: 0; transform: translateY(-8px) scale(.98) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { .notif-in { animation: none !important } }
      `}</style>

      {open && (
        <section
          aria-label="Centre de notifications"
          className="notif-in fixed inset-x-3 top-[92px] z-50 flex max-h-[calc(100dvh-112px)] flex-col overflow-hidden rounded-[28px] bg-white/90 shadow-[0_40px_90px_-24px_rgba(11,52,69,.5)] ring-1 ring-white backdrop-blur-2xl [animation:notifIn_.22s_cubic-bezier(.2,.8,.2,1)] dark:bg-[#0F2338]/95 dark:ring-white/10 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[430px] sm:max-h-[min(660px,calc(100dvh-120px))]"
        >
          {/* En-tête dégradé */}
          <div className="relative shrink-0 overflow-hidden px-5 pb-0 pt-5">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-[#A8EDE8]/70 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#E4DCFF]/80 blur-3xl" />

            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_10px_20px_-10px_rgba(22,184,177,.9)]">
                  <Bell size={18} strokeWidth={2.2} />
                </span>
                <div className="leading-tight">
                  <h2 className="text-[16px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Notifications</h2>
                  <p className="text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
                    {unreadCount > 0 ? `${unreadCount} nouvelle${unreadCount > 1 ? "s" : ""} à consulter` : "Vous êtes à jour"}
                  </p>
                </div>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={markingAll}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-[11px] font-bold text-[#0F9691] ring-1 ring-white transition hover:bg-white disabled:opacity-50 dark:bg-white/10 dark:text-[#5EE0DA] dark:ring-white/10"
                >
                  {markingAll ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCheck size={14} />}
                  Tout lire
                </button>
              )}
            </div>

            {/* Onglets en pastille */}
            <div role="tablist" aria-label="Filtrer les notifications" className="relative mt-4 inline-flex rounded-2xl bg-[#0B3445]/[0.06] p-1 dark:bg-white/5">
              {tabs.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-[12px] font-bold transition ${
                      active
                        ? "bg-white text-[#0B3445] shadow-sm dark:bg-[#16B8B1]/25 dark:text-white"
                        : "text-[#0B3445]/60 hover:text-[#0B3445] dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                    <span className={`rounded-full px-1.5 text-[10.5px] tabular-nums ${active ? "bg-[#16B8B1]/20 text-[#0B6F6B] dark:text-[#5EE0DA]" : "bg-[#0B3445]/10 text-[#0B3445]/55 dark:bg-white/10"}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {success && (
            <div role="status" className="mx-4 mt-3 flex items-center gap-2 rounded-xl bg-[#16B8B1]/12 px-4 py-2 text-xs font-semibold text-[#0B6F6B] dark:text-[#8DF0DC]">
              <CheckCircle size={14} className="shrink-0" />
              {success}
            </div>
          )}

          <div className="mt-2 min-h-0 flex-1 overflow-y-auto pb-2">
            {error && (
              <div className="mx-4 mt-3 rounded-2xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                <p>{error}</p>
                <button type="button" onClick={() => load(true)} className="mt-1.5 font-bold underline underline-offset-2 hover:no-underline">
                  Réessayer
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-5 p-5">
                {[1, 2, 3, 4].map((k) => (
                  <div key={k} className="flex animate-pulse gap-3">
                    <div className="h-11 w-11 shrink-0 rounded-2xl bg-[#0B3445]/[0.07] dark:bg-white/10" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-3 w-2/3 rounded bg-[#0B3445]/[0.07] dark:bg-white/10" />
                      <div className="h-3 w-full rounded bg-[#0B3445]/[0.07] dark:bg-white/10" />
                    </div>
                  </div>
                ))}
              </div>
            ) : grouped.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-[#C9F3F5] to-[#E4DCFF] text-[#0F9691] shadow-[0_16px_30px_-16px_rgba(22,184,177,.6)]">
                  <Inbox size={26} strokeWidth={1.6} />
                </span>
                <h3 className="mt-5 text-sm font-extrabold text-[#0B3445] dark:text-slate-100">
                  {filter === "unread" ? "Tout est lu" : "Rien de nouveau"}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[240px] text-xs leading-5 text-[#0B3445]/55 dark:text-slate-400">
                  {filter === "unread" ? "Aucune notification non lue pour le moment." : "Vos nouvelles activités apparaîtront ici."}
                </p>
              </div>
            ) : (
              grouped.map((group) => (
                <div key={group.label}>
                  <p className="sticky top-0 z-10 bg-white/85 px-5 py-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#0F9691] backdrop-blur dark:bg-[#0F2338]/90 dark:text-[#5EE0DA]">
                    {group.label}
                  </p>
                  <ul className="space-y-1 px-2.5 pb-1">
                    {group.rows.map((n) => {
                      const config = ICONS[n.type] || ICONS.default;
                      const unread = !n.read_at;
                      const clickable = isClickable(n);

                      const actor = n.actor;
                      const isRequestPublished = n.type === "resource_request_published";

                      const label = isRequestPublished
                        ? "a publié une demande"
                        : clean(n.title);

                      const lead = actor?.name || (isRequestPublished ? "Un talent" : "");
                      const body = isRequestPublished ? `« ${clean(n.body)} »` : clean(n.body);

                      return (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => handleClick(n)}
                            disabled={!clickable}
                            className={`group relative flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition ${
                              clickable ? "cursor-pointer" : "cursor-default"
                            } ${
                              unread
                                ? "bg-gradient-to-r from-[#A8EDE8]/35 to-[#BBDFFF]/25 ring-1 ring-[#16B8B1]/20 hover:from-[#A8EDE8]/55 hover:to-[#BBDFFF]/40"
                                : "hover:bg-[#0B3445]/[0.04] dark:hover:bg-white/[0.04]"
                            }`}
                          >
                            <NotifAvatar actor={actor} config={config} />

                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] leading-5 text-[#0B3445]/85 dark:text-slate-200">
                                {lead && <span className="font-extrabold text-[#0B3445] dark:text-white">{lead} </span>}
                                <span className={unread ? "font-semibold text-[#0B3445] dark:text-slate-100" : "text-[#0B3445]/65 dark:text-slate-400"}>
                                  {label}
                                </span>
                              </p>
                              {body && (
                                <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-[#0B3445]/55 dark:text-slate-400">
                                  {renderBody(body)}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                              <span className="text-[11px] font-medium text-[#0B3445]/45">{formatRelativeTime(n.created_at)}</span>
                              {unread && <span className="h-2.5 w-2.5 rounded-full bg-[#16B8B1] shadow-[0_0_10px_rgba(22,184,177,.9)]" aria-label="Non lue" />}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#0B3445]/10 bg-white/60 px-5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0B3445]/50">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16B8B1]" />
              Actualisation automatique
            </span>
            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/10 disabled:opacity-50 dark:text-[#5EE0DA]"
            >
              <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
              Actualiser
            </button>
          </div>
        </section>
      )}
    </div>
  );
}