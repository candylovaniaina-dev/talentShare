import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  ClipboardList,
  Compass,
  FileText,
  Handshake,
  Inbox,
  Layers,
  MessageCircle,
  Percent,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

import AppShell from "../../components/layout/AppShell";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

/* ============================================================
   HELPERS
============================================================ */

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const hasValue = (value) => value !== undefined && value !== null && value !== "";

const getRole = (user) => {
  const role = String(user?.role || "").toLowerCase();
  if (role.includes("admin")) return "admin";
  if (role.includes("univers")) return "university";
  if (role.includes("company") || role.includes("entreprise")) return "company";
  if (role.includes("student") || role.includes("étudiant") || role.includes("etudiant")) return "student";
  return "employee";
};

const toList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["data", "items", "results"]) {
    const inner = toList(payload[key]);
    if (inner.length) return inner;
  }
  return Object.values(payload).find(Array.isArray) || [];
};

const totalOf = (payload, list) =>
  number(payload?.total ?? payload?.meta?.total ?? payload?.data?.total ?? list.length);

const dateOf = (item) => {
  const raw = item?.created_at ?? item?.createdAt ?? item?.published_at ?? item?.updated_at;
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const timeAgo = (date) => {
  if (!date) return "";
  const diff = (date.getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (abs < 60) return "à l'instant";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 2592000) return rtf.format(Math.round(diff / 86400), "day");
  return date.toLocaleDateString("fr-FR");
};

const bucketOf = (status) => {
  const s = String(status || "").toLowerCase();
  if (/accept|approv|hired|retenu|valid/.test(s)) return "accepted";
  if (/reject|refus|declin|cancel|withdraw|annul/.test(s)) return "rejected";
  return "pending";
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Compteur animé 0 -> valeur (désactivé si l'utilisateur réduit les animations) */
function useCountUp(target, duration = 800) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  const previous = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      previous.current = target;
      return undefined;
    }

    const from = previous.current;
    const start = performance.now();
    let frame;

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
      else previous.current = target;
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/* ============================================================
   PALETTES AQUA
============================================================ */

const ACCENTS = {
  navy: {
    hex: "#0B3445",
    tile: "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
    glow: "shadow-[0_14px_26px_-10px_rgba(11,52,69,0.7)]",
    soft: "from-[#0B3445]/10 to-[#0B3445]/0",
  },
  teal: {
    hex: "#16B8B1",
    tile: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
    glow: "shadow-[0_14px_26px_-10px_rgba(22,184,177,0.85)]",
    soft: "from-[#16B8B1]/14 to-[#16B8B1]/0",
  },
  amber: {
    hex: "#F5A524",
    tile: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
    glow: "shadow-[0_14px_26px_-10px_rgba(245,165,36,0.8)]",
    soft: "from-[#F5A524]/14 to-[#F5A524]/0",
  },
  blue: {
    hex: "#4F9BF0",
    tile: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
    glow: "shadow-[0_14px_26px_-10px_rgba(79,155,240,0.8)]",
    soft: "from-[#4F9BF0]/14 to-[#4F9BF0]/0",
  },
  violet: {
    hex: "#8B7CF0",
    tile: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
    glow: "shadow-[0_14px_26px_-10px_rgba(139,124,240,0.8)]",
    soft: "from-[#8B7CF0]/14 to-[#8B7CF0]/0",
  },
};

const TILE_CYCLE = ["teal", "blue", "violet", "amber", "navy", "teal"];

const TONES = {
  teal: "bg-gradient-to-br from-[#C9F3F5] to-[#A8EDE8] text-[#0B6F6B]",
  navy: "bg-gradient-to-br from-[#D6E6EE] to-[#B7CEDB] text-[#0B3445]",
  blue: "bg-gradient-to-br from-[#E3F0FF] to-[#BBDFFF] text-[#1F5FB0]",
  amber: "bg-gradient-to-br from-[#FFF0CF] to-[#FFD98A] text-[#8A5A00]",
  violet: "bg-gradient-to-br from-[#EEE9FF] to-[#E4DCFF] text-[#5B49C9]",
  slate: "bg-gradient-to-br from-[#EEF3F6] to-[#DCE6EC] text-[#5B7585]",
};

const STATUS_META = {
  accepted: { label: "Acceptée", cls: "bg-[#16B8B1]/15 text-[#0B6F6B] ring-1 ring-[#16B8B1]/30", hex: "#16B8B1" },
  pending: { label: "En cours", cls: "bg-[#4F9BF0]/12 text-[#1F5FB0] ring-1 ring-[#4F9BF0]/25", hex: "#7FB8F5" },
  rejected: { label: "Refusée", cls: "bg-rose-50 text-rose-600 ring-1 ring-rose-100", hex: "#F27A8F" },
};

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
@keyframes db-rise { from { opacity: 0; transform: translateY(16px) scale(.985) } to { opacity: 1; transform: none } }
@keyframes db-draw { from { stroke-dashoffset: var(--len) } to { stroke-dashoffset: 0 } }
@keyframes db-pop { 0% { opacity: 0; transform: scale(.92) translateY(12px) } 60% { transform: scale(1.015) } 100% { opacity: 1; transform: none } }
@keyframes db-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes db-check { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
@keyframes db-ring { 0% { transform: scale(.6); opacity: .7 } 100% { transform: scale(1.8); opacity: 0 } }
@keyframes db-timer { from { transform: scaleX(1) } to { transform: scaleX(0) } }
@keyframes db-float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes db-shimmer { from { background-position: 200% 0 } to { background-position: -200% 0 } }

.db-rise { animation: db-rise .65s cubic-bezier(.22,1,.36,1) backwards }
.db-draw { stroke-dasharray: var(--len); animation: db-draw 1.1s .15s cubic-bezier(.22,1,.36,1) both }
.db-pop { animation: db-pop .38s cubic-bezier(.2,.8,.2,1) both }
.db-fade { animation: db-fade .2s ease both }
.db-check { stroke-dasharray: 30; animation: db-check .5s .2s ease-out both }
.db-ring { animation: db-ring 1.6s ease-out infinite }
.db-timer { transform-origin: left; animation: db-timer linear forwards }
.db-float { animation: db-float 4.6s ease-in-out infinite }
.db-shimmer {
  background-image: linear-gradient(90deg, rgba(255,255,255,.35) 25%, rgba(255,255,255,.85) 50%, rgba(255,255,255,.35) 75%);
  background-size: 200% 100%;
  animation: db-shimmer 1.6s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .db-rise, .db-draw, .db-pop, .db-fade, .db-check, .db-ring, .db-timer, .db-float, .db-shimmer { animation: none }
  .db-draw { stroke-dasharray: none }
}
`;

const companyOf = (item) =>
  item?.company?.name || item?.company?.company_name || item?.company_name || item?.author?.name || "";

const typeOf = (item) => item?.contract_type || item?.job_type || item?.type || "";

const applicationTitle = (a) =>
  a?.job_offer?.title || a?.jobOffer?.title || a?.offer?.title || a?.title || "Offre d'emploi";

const proposalTitle = (p) =>
  p?.resource_request?.title || p?.resourceRequest?.title || p?.title || "Proposition";

const conversationName = (c, myId) =>
  c?.title ||
  c?.name ||
  c?.other_user?.name ||
  c?.participants?.find((p) => p?.id !== myId)?.name ||
  "Conversation";

const conversationPreview = (c) => {
  const last = c?.last_message ?? c?.lastMessage;
  if (typeof last === "string") return last;
  return last?.body || last?.content || last?.text || "";
};

/* ============================================================
   CHARGEMENT DES DONNÉES
============================================================ */

function useEndpoint(path, enabled, reloadKey) {
  const [state, setState] = useState({ data: null, loading: enabled, error: false });

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: false });
      return undefined;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true }));

    api
      .get(path)
      .then((res) => {
        if (!cancelled) setState({ data: res.data ?? {}, loading: false, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ data: null, loading: false, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [path, enabled, reloadKey]);

  return { ...state, loading: state.loading && state.data === null };
}

/* ============================================================
   INDICATEURS PAR RÔLE
============================================================ */

function buildStats(role, s, x) {
  let list;

  if (role === "company") {
    list = [
      { key: "jobs", title: "Offres actives", hint: "Publiées en ce moment", value: s.job_offers_open, icon: FileText, to: "/my-publications", accent: "navy" },
      { key: "recv", title: "Candidatures reçues", hint: "Sur toutes vos offres", value: x.applicationsReceived, icon: Inbox, to: "/my-publications", accent: "teal" },
      { key: "req", title: "Demandes ouvertes", hint: "Besoins en ressources", value: s.resource_requests_open, icon: ClipboardList, to: "/my-publications", accent: "amber" },
      { key: "prop", title: "Propositions reçues", hint: "À examiner", value: s.proposals_received, icon: Handshake, to: "/my-activity", accent: "violet" },
      { key: "mis", title: "Missions actives", hint: "En cours de réalisation", value: s.active_missions, icon: Target, to: "/my-activity", accent: "blue" },
    ];
  } else if (role === "university") {
    list = [
      { key: "uni", title: "Universités", hint: "Sur la plateforme", value: s.universities_count, icon: Building2, accent: "navy" },
      { key: "unread", title: "Messages non lus", hint: "Dans votre messagerie", value: x.unread, icon: MessageCircle, to: "/messages", accent: "teal" },
    ];
  } else if (role === "admin") {
    list = [
      { key: "usr", title: "Utilisateurs", hint: "Comptes inscrits", value: s.users_count, icon: Users, accent: "blue" },
      { key: "cmp", title: "Entreprises", hint: "Organisations actives", value: s.companies_count, icon: Building2, accent: "teal" },
      { key: "uni", title: "Universités", hint: "Établissements partenaires", value: s.universities_count, icon: Building2, accent: "amber" },
      { key: "mis", title: "Missions", hint: "Créées sur la plateforme", value: s.missions_count, icon: Target, accent: "navy" },
    ];
  } else {
    list = [
      { key: "app", title: "Candidatures envoyées", hint: "Depuis votre inscription", value: x.applicationsTotal ?? s.applications_count, icon: Send, to: "/my-activity", accent: "navy" },
      { key: "accp", title: "Candidatures acceptées", hint: "Bravo pour ces réussites", value: x.applicationsAccepted, icon: CheckCircle2, to: "/my-activity", accent: "teal" },
      { key: "rate", title: "Taux d'acceptation", hint: "Acceptées / envoyées", value: x.acceptanceRate, suffix: " %", icon: Percent, accent: "violet" },
      { key: "mis", title: "Missions actives", hint: "En cours", value: s.active_missions, icon: Target, to: "/my-activity", accent: "amber" },
      { key: "opp", title: "Opportunités disponibles", hint: "Offres à explorer", value: x.opportunities, icon: Layers, to: "/job-offers", accent: "blue" },
    ];
  }

  return list.filter((item) => hasValue(item.value));
}

function buildAlerts(role, s) {
  const alerts = [];
  if (role === "company" && number(s.pending_missions) > 0) {
    alerts.push({ key: "pm", label: "Missions en attente d'action", count: number(s.pending_missions), to: "/my-activity" });
  }
  if (role === "admin" && number(s.pending_verifications) > 0) {
    alerts.push({ key: "pv", label: "Vérifications en attente", count: number(s.pending_verifications), to: "/admin/verifications" });
  }
  return alerts;
}

function buildQuickLinks(role) {
  if (role === "company") {
    return [
      { to: "/my-publications", icon: FileText, title: "Mes publications" },
      { to: "/my-activity", icon: Target, title: "Mon activité" },
      { to: "/company", icon: Building2, title: "Mon entreprise" },
      { to: "/resource-offers/browse", icon: Compass, title: "Ressources disponibles" },
      { to: "/messages", icon: MessageCircle, title: "Messagerie" },
    ];
  }
  if (role === "university") {
    return [{ to: "/messages", icon: MessageCircle, title: "Messagerie" }];
  }
  if (role === "admin") {
    return [{ to: "/admin/verifications", icon: CheckCircle2, title: "Vérifications" }];
  }
  return [
    { to: "/job-offers", icon: Layers, title: "Offres d'emploi" },
    { to: "/browse-requests", icon: Handshake, title: "Demandes de ressources" },
    { to: "/resource-offers/browse", icon: Compass, title: "Ressources disponibles" },
    { to: "/my-activity", icon: Target, title: "Mon activité" },
    { to: "/messages", icon: MessageCircle, title: "Messagerie" },
    { to: "/profile", icon: CircleUserRound, title: "Mon profil" },
  ];
}

function buildFeed({ appList, myJobList, notifList, role }) {
  const events = [];
  const isCompany = role === "company";

  appList.forEach((a, i) => {
    const bucket = bucketOf(a.status);
    events.push({
      key: `app-${a.id ?? i}`,
      icon: Send,
      tone: bucket === "accepted" ? "teal" : bucket === "rejected" ? "slate" : "blue",
      text: isCompany ? "Candidature reçue" : "Candidature envoyée",
      detail: applicationTitle(a),
      date: dateOf(a),
      to: "/my-activity",
    });
  });

  myJobList.forEach((o, i) => {
    events.push({
      key: `job-${o.id ?? i}`,
      icon: FileText,
      tone: "navy",
      text: "Offre publiée",
      detail: o.title || "",
      date: dateOf(o),
      to: "/my-publications",
    });
  });

  notifList.forEach((n, i) => {
    const link = n?.url || n?.link || n?.data?.url || n?.data?.link;
    events.push({
      key: `notif-${n.id ?? i}`,
      icon: Bell,
      tone: "violet",
      text: n?.title || n?.message || "Notification",
      detail: "",
      date: dateOf(n),
      to: typeof link === "string" && link.startsWith("/") ? link : null,
    });
  });

  return events.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0)).slice(0, 8);
}

const ROLE_LABEL = {
  company: "Espace entreprise",
  student: "Espace étudiant",
  employee: "Espace talent",
  university: "Espace université",
  admin: "Espace administration",
};

/* ============================================================
   DASHBOARD
============================================================ */

function Dashboard() {
  const { user: authUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Le tableau de bord s'ouvre toujours en mode clair
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
    localStorage.setItem("theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
  }, []);

  const [dashboard, setDashboard] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [successOpen, setSuccessOpen] = useState(false);

  const loadDashboard = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
      setReloadKey((k) => k + 1);
    } else {
      setLoading(true);
    }
    setError("");

    try {
      const [dashboardResult, profileResult] = await Promise.allSettled([
        api.get("/dashboard"),
        api.get("/profile/me"),
      ]);

      if (dashboardResult.status === "fulfilled") {
        setDashboard(dashboardResult.value?.data ?? {});
      } else {
        throw dashboardResult.reason;
      }

      if (profileResult.status === "fulfilled") {
        const response = profileResult.value?.data;
        setProfile(response?.profile ?? response?.data ?? response ?? null);
      }

      if (showRefresh) setSuccessOpen(true);
    } catch (err) {
      console.error("Erreur de chargement du dashboard :", err);
      setError("Impossible de charger le tableau de bord. Réessayez dans un instant.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const user = profile?.user || profile || authUser || {};
  const role = getRole(authUser?.role ? authUser : user);
  const stats = dashboard?.stats || dashboard?.statistics || dashboard || {};

  const isTalent = role === "student" || role === "employee";
  const isCompany = role === "company";
  const hasMessages = isTalent || isCompany || role === "university";

  const apps = useEndpoint("/applications", isTalent || isCompany, reloadKey);
  const jobs = useEndpoint("/job-offers", isTalent, reloadKey);
  const myJobs = useEndpoint("/job-offers/my", isCompany, reloadKey);
  const myRequests = useEndpoint("/resource-requests/my", isCompany, reloadKey);
  const proposals = useEndpoint("/proposals/received", isTalent || isCompany, reloadKey);
  const convs = useEndpoint("/conversations", hasMessages, reloadKey);
  const unread = useEndpoint("/conversations/unread-count", hasMessages, reloadKey);
  const notifs = useEndpoint("/notifications", true, reloadKey);

  const appList = useMemo(() => toList(apps.data), [apps.data]);
  const jobList = useMemo(() => toList(jobs.data), [jobs.data]);
  const myJobList = useMemo(() => toList(myJobs.data), [myJobs.data]);
  const myRequestList = useMemo(() => toList(myRequests.data), [myRequests.data]);
  const proposalList = useMemo(() => toList(proposals.data), [proposals.data]);
  const convList = useMemo(() => toList(convs.data), [convs.data]);
  const notifList = useMemo(() => toList(notifs.data), [notifs.data]);

  const extra = useMemo(() => {
    const count = (list, bucket) => list.filter((i) => bucketOf(i.status) === bucket).length;
    const appsOk = apps.data !== null;
    const appsAccepted = count(appList, "accepted");
    const appsTotal = totalOf(apps.data, appList);
    const applicationsReceived = myJobList.some((o) => hasValue(o.applications_count))
      ? myJobList.reduce((sum, o) => sum + number(o.applications_count), 0)
      : undefined;

    return {
      unread: unread.data ? number(unread.data.unread_count) : undefined,
      applicationsTotal: appsOk ? appsTotal : undefined,
      applicationsPending: appsOk ? count(appList, "pending") : undefined,
      applicationsAccepted: appsOk ? appsAccepted : undefined,
      acceptanceRate: appsOk && appList.length > 0 ? Math.round((appsAccepted / appList.length) * 100) : undefined,
      opportunities: jobs.data ? totalOf(jobs.data, jobList) : undefined,
      jobsPublished: myJobs.data ? totalOf(myJobs.data, myJobList) : undefined,
      applicationsReceived,
      proposalsAccepted: proposals.data ? count(proposalList, "accepted") : undefined,
    };
  }, [apps.data, appList, jobs.data, jobList, myJobs.data, myJobList, proposals.data, proposalList, unread.data]);

  const statCards = useMemo(() => buildStats(role, stats, extra), [role, stats, extra]);
  const alerts = useMemo(() => buildAlerts(role, stats), [role, stats]);
  const quickLinks = useMemo(() => buildQuickLinks(role), [role]);
  const feed = useMemo(
    () => buildFeed({ appList, myJobList, notifList, role }),
    [appList, myJobList, notifList, role]
  );

  const completion = Math.min(100, Math.max(0, number(stats.completion)));
  const firstName = String(user?.name || authUser?.name || "").trim().split(/\s+/)[0];

  const series = useMemo(() => {
    if (isTalent) {
      return [
        apps.data && { key: "apps", label: "Candidatures", hex: "#16B8B1", dates: appList.map(dateOf) },
        proposals.data && { key: "prop", label: "Propositions reçues", hex: "#8B7CF0", dates: proposalList.map(dateOf) },
      ].filter(Boolean);
    }
    if (isCompany) {
      return [
        myJobs.data && { key: "jobs", label: "Offres publiées", hex: "#16B8B1", dates: myJobList.map(dateOf) },
        myRequests.data && { key: "req", label: "Demandes publiées", hex: "#F5A524", dates: myRequestList.map(dateOf) },
        proposals.data && { key: "prop", label: "Propositions reçues", hex: "#8B7CF0", dates: proposalList.map(dateOf) },
      ].filter(Boolean);
    }
    return [];
  }, [isTalent, isCompany, apps.data, appList, proposals.data, proposalList, myJobs.data, myJobList, myRequests.data, myRequestList]);

  const donut = useMemo(() => {
    const byStatus = (list) =>
      ["accepted", "pending", "rejected"].map((b) => ({
        key: b,
        title: STATUS_META[b].label,
        value: list.filter((i) => bucketOf(i.status) === b).length,
        hex: STATUS_META[b].hex,
      }));

    if (isTalent) {
      return { title: "Candidatures par statut", description: "Où en sont vos candidatures.", items: byStatus(appList) };
    }
    if (isCompany) {
      return { title: "Propositions par statut", description: "Suivi des propositions reçues.", items: byStatus(proposalList) };
    }
    return {
      title: "Part de chaque indicateur",
      description: "Poids dans l'activité totale.",
      items: statCards.map((c) => ({
        key: c.key,
        title: c.title,
        value: number(c.value),
        hex: (ACCENTS[c.accent] || ACCENTS.navy).hex,
      })),
    };
  }, [isTalent, isCompany, appList, proposalList, statCards]);

  const messagesPanel = {
    key: "messages",
    title: "Messages récents",
    description: "Vos dernières conversations.",
    to: "/messages",
    linkLabel: "Messagerie",
    state: convs,
    items: convList.slice(0, 5),
    emptyIcon: MessageCircle,
    emptyText: "Aucune conversation pour le moment.",
    row: (c) => {
      const count = number(c.unread_count);
      return {
        icon: MessageCircle,
        tone: "blue",
        title: conversationName(c, authUser?.id),
        subtitle: conversationPreview(c),
        meta: timeAgo(dateOf(c.last_message ?? c) || dateOf(c)),
        badge: count > 0 ? { label: String(count), cls: "bg-[#16B8B1]/15 text-[#0B6F6B] ring-1 ring-[#16B8B1]/30" } : null,
        to: "/messages",
      };
    },
  };

  let panels = [];
  if (isTalent) {
    panels = [
      {
        key: "apps",
        title: "Mes candidatures",
        description: "Vos dernières démarches.",
        to: "/my-activity",
        linkLabel: "Tout voir",
        state: apps,
        items: appList.slice(0, 5),
        emptyIcon: FileText,
        emptyText: "Vous n'avez pas encore candidaté à une offre.",
        row: (a) => ({
          icon: FileText,
          tone: "teal",
          title: applicationTitle(a),
          subtitle: companyOf(a.job_offer || a.jobOffer) || companyOf(a),
          meta: timeAgo(dateOf(a)),
          badge: STATUS_META[bucketOf(a.status)],
          to: "/my-activity",
        }),
      },
      {
        key: "jobs",
        title: "Opportunités récentes",
        description: "Dernières offres publiées.",
        to: "/job-offers",
        linkLabel: "Toutes les offres",
        state: jobs,
        items: jobList.slice(0, 5),
        emptyIcon: Layers,
        emptyText: "Aucune offre disponible actuellement.",
        row: (o) => ({
          icon: Layers,
          tone: "violet",
          title: o.title || "Offre d'emploi",
          subtitle: [companyOf(o), typeOf(o)].filter(Boolean).join(" · "),
          meta: timeAgo(dateOf(o)),
          to: "/job-offers",
        }),
      },
      messagesPanel,
    ];
  } else if (isCompany) {
    panels = [
      {
        key: "myjobs",
        title: "Mes offres récentes",
        description: "Vos dernières publications.",
        to: "/my-publications",
        linkLabel: "Tout voir",
        state: myJobs,
        items: myJobList.slice(0, 5),
        emptyIcon: FileText,
        emptyText: "Vous n'avez pas encore publié d'offre.",
        row: (o) => ({
          icon: FileText,
          tone: "teal",
          title: o.title || "Offre d'emploi",
          subtitle: hasValue(o.applications_count) ? `${number(o.applications_count)} candidature(s)` : typeOf(o),
          meta: timeAgo(dateOf(o)),
          to: "/my-publications",
        }),
      },
      {
        key: "proposals",
        title: "Propositions reçues",
        description: "Les dernières propositions.",
        to: "/my-activity",
        linkLabel: "Tout voir",
        state: proposals,
        items: proposalList.slice(0, 5),
        emptyIcon: Handshake,
        emptyText: "Aucune proposition reçue pour le moment.",
        row: (p) => ({
          icon: Handshake,
          tone: "violet",
          title: proposalTitle(p),
          subtitle: p?.sender?.name || p?.talent?.name || "",
          meta: timeAgo(dateOf(p)),
          badge: STATUS_META[bucketOf(p.status)],
          to: "/my-activity",
        }),
      },
      messagesPanel,
    ];
  } else if (role === "university") {
    panels = [messagesPanel];
  }

  /* Colonne principale : les listes métier ; colonne latérale : les messages */
  const mainPanels = panels.filter((p) => p.key !== "messages");
  const sidePanel = panels.find((p) => p.key === "messages");

  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const unreadNow = extra.unread;

  /* Phrase de synthèse du hero */
  const summary = (() => {
    const parts = [];
    if (isTalent) {
      if (hasValue(extra.applicationsPending)) parts.push(`${extra.applicationsPending} candidature${extra.applicationsPending > 1 ? "s" : ""} en cours`);
      if (hasValue(stats.active_missions)) parts.push(`${number(stats.active_missions)} mission${number(stats.active_missions) > 1 ? "s" : ""} active${number(stats.active_missions) > 1 ? "s" : ""}`);
      if (hasValue(extra.opportunities)) parts.push(`${extra.opportunities} opportunité${extra.opportunities > 1 ? "s" : ""} à explorer`);
    } else if (isCompany) {
      if (hasValue(stats.job_offers_open)) parts.push(`${number(stats.job_offers_open)} offre${number(stats.job_offers_open) > 1 ? "s" : ""} active${number(stats.job_offers_open) > 1 ? "s" : ""}`);
      if (hasValue(stats.proposals_received)) parts.push(`${number(stats.proposals_received)} proposition${number(stats.proposals_received) > 1 ? "s" : ""} reçue${number(stats.proposals_received) > 1 ? "s" : ""}`);
      if (hasValue(stats.active_missions)) parts.push(`${number(stats.active_missions)} mission${number(stats.active_missions) > 1 ? "s" : ""} en cours`);
    }
    return parts.length ? parts.join(" · ") : "Voici l'essentiel de votre activité sur TalentShare.";
  })();

  return (
    <AppShell>
      <style>{CSS}</style>

      <div className="w-full space-y-5 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B3445] lg:space-y-6">
        {/* ---------- HERO : accueil + indicateurs intégrés ---------- */}
        <section
          aria-label="Synthèse"
          className="db-rise ts-glass-strong relative overflow-hidden rounded-[34px]"
        >
          {/* Halos décoratifs internes */}
          <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-[#A8EDE8]/70 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#E4DCFF]/80 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-72 rounded-full bg-[#BBDFFF]/60 blur-3xl" />

          <div className="relative flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                  <span className="db-ring absolute inline-flex h-full w-full rounded-full bg-[#16B8B1]" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#16B8B1]" />
                </span>
                <span className="text-xs font-semibold capitalize text-[#0B3445]/55">{today}</span>
                <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-bold text-[#0B6F6B] ring-1 ring-white">
                  {ROLE_LABEL[role]}
                </span>
              </div>

              <h2 className="mt-3 text-[28px] font-extrabold leading-[1.1] tracking-tight text-[#0B3445] sm:text-[38px]">
                {firstName ? (
                  <>
                    Bonjour, <span className="bg-gradient-to-r from-[#0F9691] via-[#16B8B1] to-[#4F9BF0] bg-clip-text text-transparent">{firstName}</span>
                  </>
                ) : (
                  "Bonjour"
                )}
              </h2>
              <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[#0B3445]/65 sm:text-[15px]">{summary}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {hasValue(unreadNow) && (
                <Link
                  to="/messages"
                  className={`inline-flex items-center gap-2 rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-bold text-[#0B3445] ring-1 ring-white transition hover:-translate-y-0.5 hover:bg-white ${focusRing}`}
                >
                  <MessageCircle size={15} className="text-[#16B8B1]" />
                  {unreadNow > 0 ? `${unreadNow} message${unreadNow > 1 ? "s" : ""} non lu${unreadNow > 1 ? "s" : ""}` : "Messagerie à jour"}
                </Link>
              )}
              <button
                type="button"
                onClick={() => loadDashboard(true)}
                disabled={refreshing}
                className={`inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-2.5 text-xs font-extrabold text-[#06303A] shadow-[0_14px_26px_-12px_rgba(22,184,177,0.95)] transition hover:-translate-y-0.5 disabled:opacity-60 ${focusRing}`}
              >
                <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
                Actualiser
              </button>
            </div>
          </div>

          {/* Indicateurs : une seule bande, séparée par des filets */}
          {loading ? (
            <div className="relative grid grid-cols-2 gap-px border-t border-white/70 bg-white/40 lg:grid-cols-5" role="status" aria-label="Chargement des indicateurs">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="db-shimmer h-[104px]" />
              ))}
            </div>
          ) : (
            statCards.length > 0 && (
              <div
                className="relative grid grid-cols-1 border-t border-white/70 sm:grid-cols-2"
                style={{ gridTemplateColumns: undefined }}
              >
                <div className={`col-span-full grid divide-y divide-[#0B3445]/[0.07] sm:divide-y-0 ${
                  statCards.length >= 5 ? "sm:grid-cols-2 lg:grid-cols-5" : statCards.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : statCards.length === 3 ? "sm:grid-cols-3" : statCards.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-1"
                }`}>
                  {statCards.map((c, i) => (
                    <KpiCell key={c.key} card={c} index={i} />
                  ))}
                </div>
              </div>
            )
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-[24px] border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <Activity size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 font-bold transition hover:bg-rose-100 disabled:opacity-60"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              Réessayer
            </button>
          </div>
        )}

        {alerts.map((alert) => (
          <AlertBanner key={alert.key} {...alert} />
        ))}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="grid items-start gap-5 xl:grid-cols-12">
            {/* ===== Colonne principale ===== */}
            <div className="min-w-0 space-y-5 xl:col-span-8">
              {series.length > 0 ? (
                <EvolutionChart series={series} isDark={isDark} delay={120} />
              ) : (
                <QuickLinksPanel links={quickLinks} delay={120} wide />
              )}

              <RecentActivity events={feed} loading={notifs.loading} delay={200} />

              {mainPanels.length > 0 && (
                <div className={`grid gap-5 ${mainPanels.length > 1 ? "lg:grid-cols-2" : ""}`}>
                  {mainPanels.map(({ key, ...panel }, i) => (
                    <ListPanel key={key} {...panel} delay={260 + i * 70} />
                  ))}
                </div>
              )}
            </div>

            {/* ===== Colonne latérale ===== */}
            <aside className="min-w-0 space-y-5 xl:sticky xl:top-[104px] xl:col-span-4">
              {isTalent && (
                <ProfilePanel
                  completion={completion}
                  nextStep={stats.completion_next_step}
                  breakdown={stats.completion_breakdown}
                  delay={160}
                />
              )}

              <StatusDonut {...donut} isDark={isDark} delay={220} />

              {sidePanel && (() => {
                const { key, ...panel } = sidePanel;
                return <ListPanel key={key} {...panel} delay={280} />;
              })()}

              {series.length > 0 && <QuickLinksPanel links={quickLinks} delay={340} />}
            </aside>
          </div>
        )}
      </div>

      <SuccessModal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title="Tableau de bord à jour"
        message="Vos indicateurs, graphiques et listes viennent d'être actualisés."
      />
    </AppShell>
  );
}

/* ============================================================
   MODAL DE SUCCÈS
============================================================ */

function SuccessModal({ open, onClose, title, message, autoClose = 3000 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(onClose, autoClose);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose, autoClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="db-fade absolute inset-0 bg-[#0B3445]/40 backdrop-blur-sm" onClick={onClose} />

      <div className="db-pop relative w-full max-w-[400px] overflow-hidden rounded-[32px] bg-white text-center shadow-[0_30px_80px_-20px_rgba(11,52,69,0.55)]">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] px-6 pb-10 pt-9">
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/60 blur-3xl" />
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
            <span className="db-ring absolute inset-0 rounded-full bg-[#16B8B1]/40" />
            <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-xl">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#16B8B1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="db-check" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </div>
        </div>

        <div className="-mt-4 rounded-t-[28px] bg-white px-6 pb-6 pt-6">
          <h2 className="text-lg font-extrabold text-[#0B3445]">{title}</h2>
          {message && <p className="mx-auto mt-2 max-w-[300px] text-sm leading-6 text-[#0B3445]/60">{message}</p>}
          <button
            type="button"
            onClick={onClose}
            className="mt-6 h-12 w-full rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-sm font-extrabold text-[#06303A] shadow-[0_14px_26px_-12px_rgba(22,184,177,0.95)] transition hover:brightness-105"
          >
            Continuer
          </button>
        </div>

        <div className="h-1 w-full bg-[#E8F8F7]">
          <div className="db-timer h-full bg-[#16B8B1]" style={{ animationDuration: `${autoClose}ms` }} />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SKELETON
============================================================ */

function DashboardSkeleton() {
  const pulse = "db-shimmer rounded-[30px]";
  return (
    <div className="grid gap-5 xl:grid-cols-12" role="status" aria-label="Chargement du tableau de bord">
      <div className="space-y-5 xl:col-span-8">
        <div className={`h-[380px] ${pulse}`} />
        <div className={`h-72 ${pulse}`} />
      </div>
      <div className="space-y-5 xl:col-span-4">
        <div className={`h-64 ${pulse}`} />
        <div className={`h-80 ${pulse}`} />
      </div>
    </div>
  );
}

/* ============================================================
   COMPOSANTS DE BASE
============================================================ */

function Panel({ title, description, action, children, className = "", delay = 0 }) {
  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className={`db-rise ts-glass flex min-w-0 flex-col rounded-[30px] p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-[#0B3445]">
            <span className="h-4 w-1 rounded-full bg-gradient-to-b from-[#5EE0DA] to-[#16B8B1]" aria-hidden="true" />
            {title}
          </h2>
          {description && <p className="mt-1 pl-3 text-xs text-[#0B3445]/50">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

function AlertBanner({ label, count, to }) {
  return (
    <Link
      to={to}
      className={`db-rise group flex items-center justify-between gap-3 rounded-[26px] bg-gradient-to-r from-[#FFF4D6]/90 to-white/80 p-4 ring-1 ring-amber-200/80 transition duration-300 hover:-translate-y-0.5 ${focusRing}`}
    >
      <div className="flex items-center gap-3">
        <span className="db-float flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD479] to-[#F5A524] text-[#5A3500] shadow-[0_14px_26px_-10px_rgba(245,165,36,0.8)]">
          <Target size={20} strokeWidth={2} />
        </span>
        <div>
          <p className="text-sm font-bold text-amber-900">{label}</p>
          <p className="text-xs text-amber-700/80">{count} élément(s) nécessitent votre attention.</p>
        </div>
      </div>
      <ArrowRight size={16} className="shrink-0 text-amber-500 transition group-hover:translate-x-1" />
    </Link>
  );
}

function EmptyState({ icon: Icon, title, text, compact = false }) {
  return (
    <div
      className={`flex flex-1 flex-col items-center justify-center rounded-[22px] border border-dashed border-[#0B3445]/15 bg-white/40 px-4 text-center ${
        compact ? "py-8" : "py-12"
      }`}
    >
      <div className="db-float flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C9F3F5] to-[#E4DCFF] text-[#0F9691] shadow-sm">
        <Icon size={20} />
      </div>
      {title && <p className="mt-3 text-sm font-bold text-[#0B3445]">{title}</p>}
      <p className={`max-w-xs text-xs leading-5 text-[#0B3445]/50 ${title ? "mt-1" : "mt-3"}`}>{text}</p>
    </div>
  );
}

/* ============================================================
   INDICATEUR : cellule de la bande de synthèse
============================================================ */

function KpiCell({ card, index }) {
  const { title, value, hint, suffix = "", icon: Icon, accent = "navy", to } = card;
  const p = ACCENTS[accent] || ACCENTS.navy;
  const shown = useCountUp(number(value));

  const body = (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition duration-500 group-hover:opacity-100 ${p.soft}`} />

      <span
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:scale-110 group-hover:-rotate-3 ${p.tile} ${p.glow}`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/40 via-white/0 to-transparent" />
        <Icon size={21} strokeWidth={1.9} className="relative" />
      </span>

      <div className="relative min-w-0">
        <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[#0B3445]/50">{title}</p>
        <p className="mt-0.5 text-[30px] font-extrabold leading-none tracking-tight tabular-nums text-[#0B3445]">
          {shown.toLocaleString("fr-FR")}
          {suffix && <span className="ml-0.5 text-base font-bold text-[#0B3445]/45">{suffix}</span>}
        </p>
        {hint && <p className="mt-1.5 truncate text-[11px] text-[#0B3445]/50">{hint}</p>}
      </div>

      {to && (
        <ArrowUpRight
          size={15}
          className="absolute right-4 top-4 translate-y-1 text-[#0B3445]/25 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:text-[#16B8B1] group-hover:opacity-100"
        />
      )}
    </>
  );

  const cls = `db-rise group relative flex items-center gap-4 overflow-hidden px-5 py-5 transition sm:border-l sm:border-[#0B3445]/[0.07] first:sm:border-l-0 ${focusRing}`;
  const style = { animationDelay: `${index * 70 + 80}ms` };

  return to ? (
    <Link to={to} className={cls} style={style}>
      {body}
    </Link>
  ) : (
    <article className={cls} style={style}>
      {body}
    </article>
  );
}

/* ============================================================
   GRAPHIQUE D'ÉVOLUTION
============================================================ */

function smoothPath(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

function EvolutionChart({ series, className = "", isDark, delay = 0 }) {
  const [weeks, setWeeks] = useState(8);

  const { buckets, lines } = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (weeks - 1) * 7);

    const starts = Array.from({ length: weeks }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i * 7);
      return d;
    });

    const computed = series.map((s) => ({
      ...s,
      values: starts.map((from, i) => {
        const a = from.getTime();
        const b = i < weeks - 1 ? starts[i + 1].getTime() : Infinity;
        return s.dates.filter((d) => d && d.getTime() >= a && d.getTime() < b).length;
      }),
    }));

    return { buckets: starts, lines: computed };
  }, [series, weeks]);

  const max = Math.max(...lines.flatMap((l) => l.values), 0);
  const maxY = Math.max(4, Math.ceil(max / 4) * 4);

  const W = 900;
  const H = 300;
  const pl = 36;
  const pr = 16;
  const pt = 16;
  const pb = 30;
  const x = (i) => pl + (i * (W - pl - pr)) / Math.max(1, weeks - 1);
  const y = (v) => pt + (H - pt - pb) * (1 - v / maxY);
  const labelStep = weeks > 8 ? 2 : 1;

  const axisColor = isDark ? "#64748B" : "#7C95A3";
  const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(11,52,69,0.08)";

  return (
    <Panel
      title="Évolution de l'activité"
      description="Éléments créés par semaine."
      className={className}
      delay={delay}
      action={
        <div role="group" aria-label="Période" className="inline-flex shrink-0 rounded-2xl bg-[#0B3445]/[0.06] p-1">
          {[4, 8, 12].map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={weeks === w}
              onClick={() => setWeeks(w)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${focusRing} ${
                weeks === w
                  ? "bg-white text-[#0B3445] shadow-sm"
                  : "text-[#0B3445]/55 hover:text-[#0B3445]"
              }`}
            >
              {w} sem.
            </button>
          ))}
        </div>
      }
    >
      <ul className="mb-4 flex flex-wrap gap-2">
        {lines.map((l) => (
          <li key={l.key} className="flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-xs font-medium text-[#0B3445]/70 ring-1 ring-white transition hover:-translate-y-0.5 hover:bg-white">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.hex }} />
            {l.label}
            <span className="font-extrabold tabular-nums text-[#0B3445]">{l.values.reduce((a, b) => a + b, 0)}</span>
          </li>
        ))}
      </ul>

      {max === 0 ? (
        <EmptyState icon={TrendingUp} title="Aucune activité sur cette période" text="Les courbes apparaîtront dès que vous aurez de l'activité." />
      ) : (
        <div className="flex flex-1 items-center">
          <svg
            key={weeks}
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Évolution sur ${weeks} semaines : ${lines.map((l) => `${l.label} ${l.values.join(", ")}`).join(" ; ")}`}
          >
            <defs>
              {lines.map((l) => (
                <linearGradient key={l.key} id={`evo-${l.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={l.hex} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={l.hex} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>

            {[0, 1, 2, 3, 4].map((i) => {
              const v = (maxY * i) / 4;
              return (
                <g key={i}>
                  <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke={gridColor} strokeWidth="1" strokeDasharray={i === 0 ? "0" : "4 5"} />
                  <text x={pl - 8} y={y(v) + 3} textAnchor="end" fontSize="11" fill={axisColor}>
                    {v}
                  </text>
                </g>
              );
            })}

            {buckets.map((b, i) =>
              i % labelStep === 0 ? (
                <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={axisColor}>
                  {b.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}
                </text>
              ) : null
            )}

            {lines.map((l) => {
              const pts = l.values.map((v, i) => [x(i), y(v)]);
              const line = smoothPath(pts);
              const area = `${line} L${x(weeks - 1)},${y(0)} L${x(0)},${y(0)} Z`;
              return (
                <g key={l.key}>
                  <path d={area} fill={`url(#evo-${l.key})`} />
                  <path d={line} fill="none" stroke={l.hex} strokeWidth="3" strokeLinecap="round" className="db-draw" style={{ "--len": 2000 }} />
                  {l.values.map((v, i) => (
                    <circle key={i} cx={x(i)} cy={y(v)} r="4.5" fill="#fff" stroke={l.hex} strokeWidth="2.5">
                      <title>{`${l.label} · semaine du ${buckets[i].toLocaleDateString("fr-FR")} : ${v}`}</title>
                    </circle>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </Panel>
  );
}

/* ============================================================
   DONUT
============================================================ */

function StatusDonut({ title, description, items, className = "", delay = 0 }) {
  const visible = items.filter((i) => i.value > 0);
  const total = visible.reduce((sum, i) => sum + i.value, 0);
  const shownTotal = useCountUp(total);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const gap = visible.length > 1 ? 3 : 0;
  let acc = 0;

  return (
    <Panel title={title} description={description} className={className} delay={delay}>
      {total === 0 ? (
        <EmptyState icon={Activity} title="Rien à répartir" text="Le graphique apparaîtra avec votre première activité." />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center">
          <div
            className="db-float relative h-44 w-44"
            role="img"
            aria-label={`Répartition : ${visible.map((i) => `${i.title} ${i.value}`).join(", ")}`}
          >
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 drop-shadow-[0_12px_20px_rgba(11,52,69,0.16)]">
              <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(11,52,69,0.07)" strokeWidth="10" />
              {visible.map((item) => {
                const len = (item.value / total) * circumference;
                const dash = Math.max(len - gap, 0.5);
                const circle = (
                  <circle
                    key={item.key}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke={item.hex}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-acc}
                  />
                );
                acc += len;
                return circle;
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold tabular-nums text-[#0B3445]">{shownTotal.toLocaleString("fr-FR")}</span>
              <span className="text-[11px] font-semibold text-[#0B3445]/50">au total</span>
            </div>
          </div>

          <ul className="mt-6 w-full space-y-2">
            {visible.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2 rounded-2xl bg-white/60 px-3.5 py-2.5 text-xs ring-1 ring-white transition hover:translate-x-1 hover:bg-white/90">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-[#0B3445]/75">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.hex }} />
                  <span className="truncate">{item.title}</span>
                </span>
                <span className="shrink-0 font-extrabold tabular-nums text-[#0B3445]">
                  {item.value}
                  <span className="ml-1 font-medium text-[#0B3445]/45">· {Math.round((item.value / total) * 100)} %</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

/* ============================================================
   ACTIVITÉ RÉCENTE & LISTES
============================================================ */

function SkeletonRows() {
  return (
    <div className="space-y-3" role="status" aria-label="Chargement">
      {[1, 2, 3].map((i) => (
        <div key={i} className="db-shimmer h-14 rounded-2xl" />
      ))}
    </div>
  );
}

function Row({ icon: Icon, tone = "slate", title, subtitle, meta, badge, to }) {
  const body = (
    <div className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition duration-200 hover:translate-x-1 hover:bg-white/70">
      <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] shadow-[0_8px_16px_-10px_rgba(11,52,69,.4)] transition duration-200 group-hover:scale-105 ${TONES[tone] || TONES.slate}`}>
        <Icon size={16} strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#0B3445]">{title}</p>
        {subtitle && <p className="truncate text-xs text-[#0B3445]/55">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {badge && <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>{badge.label}</span>}
        {meta && <span className="text-[10px] text-[#0B3445]/40">{meta}</span>}
      </div>
    </div>
  );

  return to ? (
    <Link to={to} className={`block rounded-2xl ${focusRing}`}>
      {body}
    </Link>
  ) : (
    body
  );
}

function RecentActivity({ events, loading, className = "", delay = 0 }) {
  return (
    <Panel title="Activité récente" description="Vos dernières actions sur TalentShare." className={className} delay={delay}>
      {loading ? (
        <SkeletonRows />
      ) : events.length === 0 ? (
        <EmptyState icon={Activity} title="Aucune activité récente" text="Vos candidatures, publications et notifications apparaîtront ici." />
      ) : (
        <ul className="relative">
          <span className="absolute bottom-6 left-[30px] top-6 w-px bg-gradient-to-b from-[#16B8B1]/30 via-[#4F9BF0]/20 to-transparent" aria-hidden="true" />
          {events.map((e) => (
            <li key={e.key}>
              <Row icon={e.icon} tone={e.tone} title={e.text} subtitle={e.detail} meta={timeAgo(e.date)} to={e.to} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ListPanel({ title, description, to, linkLabel, state, items, emptyIcon, emptyText, row, delay = 0 }) {
  return (
    <Panel
      title={title}
      description={description}
      delay={delay}
      action={
        <Link
          to={to}
          className={`group inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/70 px-3 py-1.5 text-xs font-bold text-[#0B3445]/70 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691] ${focusRing}`}
        >
          {linkLabel} <ChevronRight size={12} className="transition group-hover:translate-x-0.5" />
        </Link>
      }
    >
      {state.loading ? (
        <SkeletonRows />
      ) : state.error ? (
        <EmptyState compact icon={Activity} text="Ces données sont momentanément indisponibles." />
      ) : items.length === 0 ? (
        <EmptyState compact icon={emptyIcon} text={emptyText} />
      ) : (
        <ul className="space-y-0.5">
          {items.map((item, index) => (
            <li key={item.id ?? index}>
              <Row {...row(item)} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ============================================================
   PROFIL & RACCOURCIS
============================================================ */

function ProfilePanel({ completion, nextStep, breakdown, className = "", delay = 0 }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const [mounted, setMounted] = useState(prefersReducedMotion());
  const shown = useCountUp(completion, 1000);
  const offset = circumference * (1 - (mounted ? completion : 0) / 100);
  const missing = Array.isArray(breakdown) ? breakdown.filter((item) => !item.done).slice(0, 4) : [];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Panel title="Complétion du profil" description="Calculée à partir de votre profil." className={className} delay={delay}>
      <div className="flex items-center gap-4">
        <div
          className="relative h-24 w-24 shrink-0"
          role="progressbar"
          aria-valuenow={completion}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Complétion du profil"
        >
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 drop-shadow-[0_8px_14px_rgba(22,184,177,0.35)]">
            <defs>
              <linearGradient id="profile-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7CF0E8" />
                <stop offset="100%" stopColor="#16B8B1" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="8" stroke="rgba(11,52,69,0.08)" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="url(#profile-grad)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold tabular-nums text-[#0B3445]">
            {shown} %
          </span>
        </div>

        <p className="text-xs leading-5 text-[#0B3445]/60">
          {nextStep || "Un profil complet met en valeur vos compétences."}
        </p>
      </div>

      {missing.length > 0 && (
        <ul className="mt-5 space-y-2">
          {missing.map((item) => (
            <li key={item.key} className="flex items-center gap-2.5 rounded-2xl bg-white/60 px-3 py-2.5 text-xs font-medium text-[#0B3445]/75 ring-1 ring-white transition hover:translate-x-1 hover:bg-white/90">
              <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#0B3445]/25" />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/profile"
        className={`group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-3 text-xs font-extrabold text-[#06303A] shadow-[0_14px_26px_-12px_rgba(22,184,177,0.95)] transition hover:-translate-y-0.5 ${focusRing}`}
      >
        <Sparkles size={14} />
        Compléter mon profil
        <ChevronRight size={14} className="transition group-hover:translate-x-1" />
      </Link>
    </Panel>
  );
}

function QuickLinksPanel({ links, wide = false, className = "", delay = 0 }) {
  return (
    <Panel title="Actions rapides" description="Accédez directement à l'essentiel." className={className} delay={delay}>
      <ul className={`grid gap-3 ${wide ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" : "grid-cols-2"}`}>
        {links.map(({ to, icon: Icon, title }, i) => {
          const p = ACCENTS[TILE_CYCLE[i % TILE_CYCLE.length]];
          return (
            <li key={to}>
              <Link
                to={to}
                className={`group flex h-full flex-col items-start gap-3 rounded-[22px] bg-white/60 p-4 ring-1 ring-white transition duration-300 hover:-translate-y-1 hover:bg-white/90 hover:shadow-[0_18px_30px_-18px_rgba(11,52,69,0.35)] ${focusRing}`}
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center rounded-[15px] bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:scale-110 group-hover:-rotate-3 ${p.tile} ${p.glow}`}
                >
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/40 via-white/0 to-transparent" />
                  <Icon size={19} strokeWidth={1.9} className="relative" />
                </span>
                <span className="flex w-full items-center justify-between gap-2 text-xs font-bold leading-tight text-[#0B3445]/80">
                  {title}
                  <ArrowUpRight size={13} className="shrink-0 text-[#0B3445]/25 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export default Dashboard;