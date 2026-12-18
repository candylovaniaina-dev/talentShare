import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  LayoutDashboard, UserRound, BriefcaseBusiness, MessageSquareText,
  Settings, ChevronDown, ChevronRight, LogOut, X, Menu,
  Home, Compass, Contact, Users, ShieldCheck, LifeBuoy,
  Target, ClipboardList, Package, CalendarClock,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "./NotificationBell";
import api from "../../services/api";
import ActivityHistory from "./ActivityHistory";
import { LogoMark, Slogan, BRAND_FONT } from "./Logo";

// Hook de branding université
import useUniversityBranding from "../university/useUniversityBranding";

const COLLAB_MATCH = ["/collaborations", "/missions", "/proposals", "/resource-proposals"];

/* Chaque entrée peut porter un `group` (sinon « Activités »). Routes inchangées. */
const navByRole = {
  company: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, group: "Espace" },
    { to: "/my-publications", label: "Espace recrutement", icon: BriefcaseBusiness, badge: "newProposals" },
    { to: "/resource-offers/browse", label: "Ressources disponibles", icon: Users },
    { to: "/collaborations", label: "Collaborations", icon: ClipboardList, badge: "newProposals", match: COLLAB_MATCH },
  ],

  employee: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, group: "Espace" },
    { to: "/profile", label: "Mon Portfolio", icon: Contact, group: "Espace" },
    { to: "/explorer", label: "Explorer", icon: Compass, badge: "newExplorer" },
  ],

  student: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, group: "Espace" },
    { to: "/profile", label: "Mon Portfolio", icon: Contact, group: "Espace" },
    { to: "/explorer", label: "Explorer", icon: Compass, badge: "newExplorer" },
    { to: "/my-selections", label: "Mes entretiens", icon: CalendarClock, group: "Espace" },
  ],

  university: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, group: "Pilotage" },
    { to: "/university/resources", label: "Ressources", icon: Package, group: "Talents", badge: "uniRequests" },
    { to: "/university/collaborations", label: "Collaborations", icon: ClipboardList, group: "Partenariats" },
  ],

  admin: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, group: "Espace" },
    { to: "/admin/users", label: "Utilisateurs", icon: Users, group: "Administration" },
    { to: "/admin/organizations", label: "Organisations", icon: Contact, group: "Administration" },
    { to: "/admin/verifications", label: "Vérifications", icon: ShieldCheck, badge: "adminPending", group: "Administration" },
    { to: "/admin/moderation", label: "Modération", icon: ClipboardList, group: "Administration" },
    { to: "/admin/skills", label: "Compétences", icon: Target, group: "Administration" },
    { to: "/admin/audit", label: "Journal d'audit", icon: LifeBuoy, group: "Administration" },
  ],
};

const HELP_ITEM = { to: "/help", label: "Aide et guide", icon: LifeBuoy };
const SETTINGS_ITEM = { to: "/account-settings", label: "Paramètres", icon: Settings };

/* Nombre max d'entrées dans la barre mobile (au-delà : bouton « Plus ») */
const MOBILE_MAX = 4;

/* Largeurs de la sidebar (px) et décalage du contenu */
const SIDE_COLLAPSED = 76;
const SIDE_EXPANDED = 268;
const SIDE_GAP = 12;
const PIN_KEY = "talentshare_sidebar_pinned";

const getTabs = (role) => {
  if (role === "admin") return [];
  const base =
    role === "company" ? "/company"
    : role === "university" ? "/university"
    : "/my-activity";
  return [
    { id: "home", label: "Accueil", icon: Home, to: `${base}?tab=home` },
    { id: "profile", label: "Profil", icon: UserRound, to: `${base}?tab=profile` },
  ];
};

const EXTRA_LABELS = [
  ["/messages", "Messagerie"],
  ["/account-settings", "Paramètres du compte"],
  ["/help", "Aide"],
  ["/guide", "Guide"],
  ["/history", "Historique"],
  ["/opportunites", "Mon radar"],
  ["/job-offers", "Recrutement"],
  ["/browse-requests", "Demandes de ressources"],
  ["/resource-requests", "Demandes de ressources"],
  ["/companies", "Entreprise"],
  ["/resource-proposals", "Propositions entreprises"],
  ["/collaborations", "Collaborations"],
  ["/missions", "Missions"],
  ["/proposals", "Propositions"],
  ["/university", "Espace Université"],
  ["/my-selections", "Mes entretiens"],
  ["/admin/users", "Utilisateurs"],
  ["/admin/organizations", "Organisations"],
  ["/admin/verifications", "Vérifications"],
  ["/admin/moderation", "Modération"],
  ["/admin/skills", "Compétences"],
  ["/admin/audit", "Journal d'audit"],
];

function roleLabel(role) {
  return {
    company: "Entreprise",
    employee: "Talent",
    student: "Étudiant",
    university: "Université",
    admin: "Administrateur",
  }[role] || "Membre";
}

function isRouteActive(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

function isItemActive(pathname, item) {
  return (item.match || [item.to]).some((p) => isRouteActive(pathname, p));
}

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

const fileUrl = (p) =>
  !p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`;

/* ------------------------------------------------------------------ */
/*  Petits composants                                                  */
/* ------------------------------------------------------------------ */

function UserAvatar({ user, size = 40 }) {
  const [err, setErr] = useState(false);

  const rawPath =
    (user?.role === "company" && (
      user?.company?.logo_url ||
      user?.company?.logo_path ||
      user?.companies?.[0]?.logo_url ||
      user?.companies?.[0]?.logo_path
    )) ||
    user?.professional_profile?.avatar_path ||
    user?.professionalProfile?.avatar_path ||
    user?.company?.logo_url ||
    user?.company?.logo_path ||
    user?.companies?.[0]?.logo_url ||
    user?.companies?.[0]?.logo_path ||
    user?.logo_url ||
    user?.logo_path ||
    user?.avatar_path;

  const src = fileUrl(rawPath);

  const displayName =
    (user?.role === "company" && (
      user?.company?.name || user?.companies?.[0]?.name
    )) ||
    user?.name ||
    "?";

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  useEffect(() => {
    setErr(false);
  }, [src]);

  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#65E2CB] to-[#16B8B1] text-xs font-extrabold text-[#0B2235]"
    >
      {src && !err ? (
        <img
          key={src}
          src={src}
          alt={displayName}
          onError={() => setErr(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}

function CountBadge({ count }) {
  if (!count || count <= 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-none text-white ring-2 ring-white dark:ring-[#0B2235]">
      {count > 99 ? "99+" : count}
    </span>
  );
}

const TILE_ACTIVE =
  "bg-gradient-to-br from-[#65E2CB] via-[#20C9C2] to-[#16B8B1] text-[#06303A] " +
  "shadow-[0_12px_26px_-6px_rgba(22,184,177,.75),inset_0_1px_0_rgba(255,255,255,.7)] scale-105";

/* Entrée de la sidebar flottante : icône à gauche, libellé à droite */
function NavItem({ item, active, count, expanded, onTip, iconNode }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      onMouseEnter={(e) => onTip && onTip(item.label, e.currentTarget)}
      onMouseLeave={() => onTip && onTip(null)}
      onFocus={(e) => onTip && onTip(item.label, e.currentTarget)}
      onBlur={() => onTip && onTip(null)}
      className={`group relative flex h-12 w-full items-center gap-3 rounded-2xl px-1.5 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
        active
          ? "bg-[#16B8B1]/[.13] ring-1 ring-[#16B8B1]/30 dark:bg-[#16B8B1]/[.18]"
          : "hover:bg-white/70 dark:hover:bg-white/[.07]"
      }`}
    >
      {/* Indicateur latéral lumineux */}
      <span
        aria-hidden="true"
        className={`absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#16B8B1] shadow-[0_0_14px_rgba(22,184,177,.95)] transition-all duration-300 ${
          active ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
        }`}
      />

      <span
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] transition-all duration-300 ${
          active
            ? TILE_ACTIVE
            : "text-[#0B3445] group-hover:-translate-y-px group-hover:text-[#0F9691] dark:text-slate-200 dark:group-hover:text-[#65E2CB]"
        }`}
      >
        {iconNode || (Icon && <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />)}
        {!expanded && <CountBadge count={count} />}
      </span>

      <span
        className={`min-w-0 flex-1 truncate text-[13px] transition-all duration-300 ${
          expanded ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-2 opacity-0"
        } ${
          active
            ? "font-bold text-[#0B6F6B] dark:text-[#65E2CB]"
            : "font-semibold text-[#0B3445]/80 group-hover:text-[#0B3445] dark:text-slate-300 dark:group-hover:text-white"
        }`}
      >
        {item.label}
      </span>

      {expanded && count > 0 && (
        <span className="mr-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

/* Entrée de la barre flottante mobile */
function BarItem({ item, active, count }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className="group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
    >
      <span
        className={`relative flex h-10 w-12 items-center justify-center rounded-[15px] transition-all duration-300 ${
          active ? TILE_ACTIVE : "text-[#0B3445] dark:text-slate-300"
        }`}
      >
        <Icon size={21} strokeWidth={active ? 2.3 : 1.8} />
        <CountBadge count={count} />
      </span>
      <span
        className={`w-full truncate px-0.5 text-center text-[10px] leading-none ${
          active
            ? "font-bold text-[#0B6F6B] dark:text-[#65E2CB]"
            : "font-semibold text-[#0B3445]/70 dark:text-slate-400"
        }`}
      >
        {item.label}
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  AppShell                                                           */
/* ------------------------------------------------------------------ */

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const nav = navByRole[user?.role] || navByRole.employee;

  const uniBrand = useUniversityBranding(user);
  const shellUser = useMemo(
    () => (user?.role === "university" && uniBrand ? { ...user, logo_path: uniBrand.logo_path, name: uniBrand.name || user.name } : user),
    [user, uniBrand]
  );

  const [unreadMessages, setUnreadMessages] = useState(0);
  const [newOffersCount, setNewOffersCount] = useState(0);
  const [newRequestsCount, setNewRequestsCount] = useState(0);
  const [newProposalsCount, setNewProposalsCount] = useState(0);
  const [newRadarCount, setNewRadarCount] = useState(0);
  const [adminPendingCount, setAdminPendingCount] = useState(0);
  const [uniRequests, setUniRequests] = useState(0);

  useEffect(() => {
    if (user?.role !== "university") return;
    api.get("/university/resources/requests", { params: { status: "pending" } })
      .then((r) => setUniRequests(r.data?.requests?.length || 0))
      .catch(() => {});
  }, [user?.id, user?.role, location.pathname]);

  const [moreOpen, setMoreOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  /* Sidebar : épinglée (cliquée) ou dépliée au survol (sans pousser le contenu) */
  const [pinned, setPinned] = useState(() => {
    try {
      return localStorage.getItem(PIN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [peek, setPeek] = useState(false);
  const [tip, setTip] = useState(null);
  const peekTimer = useRef(null);
  const expanded = pinned || peek;

  useEffect(() => () => clearTimeout(peekTimer.current), []);

  const togglePinned = () => {
    clearTimeout(peekTimer.current);
    setTip(null);
    setPinned((value) => {
      const next = !value;
      try {
        localStorage.setItem(PIN_KEY, next ? "1" : "0");
      } catch {
        // stockage indisponible : on ignore
      }
      return next;
    });
    setPeek(false);
  };

  const handleTip = (label, el) => {
    if (!label || !el) return setTip(null);
    const rect = el.getBoundingClientRect();
    setTip({ label, top: rect.top + rect.height / 2, left: rect.right + 14 });
  };

  const isOnMessagesPage = location.pathname.startsWith("/messages");

  const isMyActivity =
    location.pathname.startsWith("/my-activity") ||
    location.pathname.startsWith("/company") ||
    location.pathname === "/university";

  const currentTab = searchParams.get("tab") || "home";

  const displayName =
    (user?.role === "company" && (
      user?.company?.name || user?.companies?.[0]?.name
    )) ||
    user?.name ||
    "Mon espace";

  const activityTabs = getTabs(user?.role);

  /* Fermeture des menus : changement de page */
  useEffect(() => {
    setMoreOpen(false);
    setProfileMenuOpen(false);
    setTip(null);
  }, [location.pathname]);

  /* Menu profil : clic extérieur + Échap */
  useEffect(() => {
    if (!profileMenuOpen) return;

    const onDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setProfileMenuOpen(false);

    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileMenuOpen]);

  /* Tiroir mobile « Plus » : Échap */
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const currentLabel = useMemo(() => {
    if (isMyActivity) {
      const tabs = getTabs(user?.role);
      const tab = tabs.find((t) => t.id === currentTab);
      return tab ? `Mon activité · ${tab.label}` : "Mon activité";
    }

    const inMenu = nav.find((i) =>
      isItemActive(location.pathname, i)
    );

    if (inMenu) return inMenu.label;

    const extra = EXTRA_LABELS.find(([path]) =>
      isRouteActive(location.pathname, path)
    );

    return extra ? extra[1] : "Espace de travail";
  }, [nav, location.pathname, isMyActivity, currentTab, user?.role]);

  /* FETCH COUNTS */

  useEffect(() => {
    let cancelled = false;

    const fetchCounts = async () => {
      if (isOnMessagesPage) {
        setUnreadMessages(0);
        return;
      }

      try {
        const res = await api.get("/conversations/unread-count");
        if (!cancelled) {
          setUnreadMessages(res.data?.unread_count || 0);
        }
      } catch {
        // silencieux
      }
    };

    fetchCounts();

    const interval = setInterval(fetchCounts, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, isOnMessagesPage]);

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const fetchNewOffers = async () => {
      if (
        location.pathname.startsWith("/job-offers") ||
        location.pathname.startsWith("/explorer")
      ) {
        if (!cancelled) setNewOffersCount(0);
        return;
      }

      try {
        const res = await api.get("/job-offers/count-new");
        if (!cancelled) {
          setNewOffersCount(res.data?.count || 0);
        }
      } catch {
        // silencieux
      }
    };

    fetchNewOffers();

    const interval = setInterval(fetchNewOffers, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, location.pathname]);

  useEffect(() => {
    if (
      (!location.pathname.startsWith("/job-offers") &&
        !location.pathname.startsWith("/explorer")) ||
      !user?.id
    ) return;

    api.post("/job-offers/mark-seen")
      .then(() => setNewOffersCount(0))
      .catch(() => setNewOffersCount(0));
  }, [location.pathname, user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const fetchNewRequests = async () => {
      if (
        location.pathname.startsWith("/browse-requests") ||
        location.pathname.startsWith("/explorer")
      ) {
        if (!cancelled) setNewRequestsCount(0);
        return;
      }

      try {
        const res = await api.get("/resource-requests/count-new");
        if (!cancelled) {
          setNewRequestsCount(res.data?.count || 0);
        }
      } catch {
        // silencieux
      }
    };

    fetchNewRequests();

    const interval = setInterval(fetchNewRequests, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, location.pathname]);

  useEffect(() => {
    if (
      (!location.pathname.startsWith("/browse-requests") &&
        !location.pathname.startsWith("/explorer")) ||
      !user?.id
    ) return;

    api.post("/resource-requests/mark-seen")
      .then(() => setNewRequestsCount(0))
      .catch(() => setNewRequestsCount(0));
  }, [location.pathname, user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    if (
      location.pathname.startsWith("/my-activity") ||
      location.pathname.startsWith("/company") ||
      location.pathname.startsWith("/collaborations")
    ) {
      setNewProposalsCount(0);
      return;
    }

    let cancelled = false;

    const fetchNewProposals = async () => {
      try {
        const res = await api.get("/proposals/count-new");
        if (!cancelled) {
          setNewProposalsCount(res.data?.count || 0);
        }
      } catch {
        // silencieux
      }
    };

    fetchNewProposals();

    const interval = setInterval(fetchNewProposals, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, location.pathname]);

  useEffect(() => {
    if (
      (!location.pathname.startsWith("/my-activity") &&
        !location.pathname.startsWith("/company") &&
        !location.pathname.startsWith("/collaborations")) ||
      !user?.id
    ) return;

    api.post("/proposals/mark-seen")
      .then(() => setNewProposalsCount(0))
      .catch(() => setNewProposalsCount(0));
  }, [location.pathname, user?.id]);

  useEffect(() => {
    if (!user?.id || user?.role !== "admin") return;

    let cancelled = false;

    const fetchPending = async () => {
      try {
        const res = await api.get("/admin/verification-requests", { params: { status: "pending", per_page: 5 } });
        if (!cancelled) setAdminPendingCount(res.data?.counts?.pending || 0);
      } catch {
        // silencieux
      }
    };

    fetchPending();
    const interval = setInterval(fetchPending, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, user?.role, location.pathname]);

  useEffect(() => {
    if (!user?.id || !["student", "employee"].includes(user?.role)) return;

    if (location.pathname.startsWith("/opportunites")) {
      setNewRadarCount(0);
      return;
    }

    let cancelled = false;

    const fetchRadar = async () => {
      try {
        const since = localStorage.getItem(
          `talentshare_radar_seen_${user.id}`
        );

        const res = await api.get("/radar/count-new", {
          params: since ? { since } : {},
        });

        if (!cancelled) {
          setNewRadarCount(res.data?.count || 0);
        }
      } catch {
        // silencieux
      }
    };

    fetchRadar();

    const interval = setInterval(fetchRadar, 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user?.id, user?.role, location.pathname]);

  const countFor = (badge) =>
    badge === "uniRequests" ? uniRequests :
    badge === "newRadar" ? newRadarCount :
    badge === "newExplorer" ? newOffersCount + newRequestsCount :
    badge === "newOffers" ? newOffersCount :
    badge === "newRequests" ? newRequestsCount :
    badge === "newProposals" ? newProposalsCount :
    badge === "unreadMessages" ? unreadMessages :
    badge === "adminPending" ? adminPendingCount : 0;

  /* ------------------------------------------------------------------ */
  /*  Navigation : dérivés                                               */
  /* ------------------------------------------------------------------ */

  const overflow = nav.length > MOBILE_MAX;
  const barItems = overflow ? nav.slice(0, MOBILE_MAX - 1) : nav;
  const hiddenItems = overflow ? nav.slice(MOBILE_MAX - 1) : [];

  const hiddenPending = hiddenItems.reduce((sum, item) => {
    const active = isItemActive(location.pathname, item);
    return sum + (active ? 0 : countFor(item.badge));
  }, 0);
  const hiddenActive = hiddenItems.some((i) => isItemActive(location.pathname, i));

  const sheetItems = [...nav, HELP_ITEM, SETTINGS_ITEM];

  /* Groupes de la sidebar desktop */
  const sideGroups = useMemo(() => {
    const groups = [];
    nav.forEach((item) => {
      const label = item.group || "Activités";
      let entry = groups.find((g) => g.label === label);
      if (!entry) {
        entry = { label, items: [] };
        groups.push(entry);
      }
      entry.items.push(item);
    });
   
    groups.push({ label: "Assistance", items: [HELP_ITEM] });
    return groups;
  }, [nav]);

  const settingsActive = isRouteActive(location.pathname, "/account-settings");

  /* ------------------------------------------------------------------ */
  /*  Styles                                                             */
  /* ------------------------------------------------------------------ */

  const headerBtn =
    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white/60 text-[#0B3445] ring-1 ring-white/90 transition " +
    "hover:bg-white hover:text-[#0F9691] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] " +
    "dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-[#16B8B1]/20 dark:hover:text-[#65E2CB]";

  const menuLink =
    "flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#0B3445] transition hover:bg-[#16B8B1]/10 hover:text-[#0B6F6B] " +
    "dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white";

  const sideOffset = (pinned ? SIDE_EXPANDED : SIDE_COLLAPSED) + SIDE_GAP * 2;

  return (
    <div className="app-shell ts-app relative min-h-screen font-['Plus_Jakarta_Sans',sans-serif] text-[#0B3445] antialiased dark:text-slate-100">
      <style>{`
        .ts-side {
          background: linear-gradient(180deg, rgba(255,255,255,.80), rgba(255,255,255,.55));
          -webkit-backdrop-filter: blur(22px) saturate(1.5);
          backdrop-filter: blur(22px) saturate(1.5);
          border: 1px solid rgba(255,255,255,.9);
          box-shadow: 0 28px 70px -24px rgba(11,52,69,.38), 0 2px 8px rgba(11,52,69,.05), inset 0 1px 0 rgba(255,255,255,.95);
          transition: width .34s cubic-bezier(.4,0,.2,1), box-shadow .34s ease;
        }
        .ts-side[data-peek="true"] {
          box-shadow: 0 40px 90px -20px rgba(11,52,69,.5), 0 2px 8px rgba(11,52,69,.06), inset 0 1px 0 rgba(255,255,255,.95);
        }
        .dark .ts-side {
          background: linear-gradient(180deg, rgba(15,35,56,.86), rgba(11,34,53,.72));
          border-color: rgba(255,255,255,.08);
          box-shadow: 0 28px 70px -24px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.06);
        }
        .ts-side-main { transition: padding-left .34s cubic-bezier(.4,0,.2,1); }
        @media (min-width: 768px) {
          .ts-side-main { padding-left: var(--ts-side-offset); }
        }
        .ts-side-nav { scrollbar-width: none; }
        .ts-side-nav::-webkit-scrollbar { display: none; }
        @keyframes ts-tip-in { from { opacity: 0; transform: translate(-6px, -50%); } to { opacity: 1; transform: translate(0, -50%); } }
        @media (prefers-reduced-motion: reduce) {
          .ts-side, .ts-side-main { transition-duration: .01ms !important; }
        }
      `}</style>

      {/* ===== Fond d'écran Aqua ===== */}
      <div className="ts-backdrop" aria-hidden="true">
        <span className="ts-halo ts-halo-a" />
        <span className="ts-halo ts-halo-b" />
        <span className="ts-halo ts-halo-c" />
        <span className="ts-ribbon" />
        <span className="ts-grain" />
      </div>

      {/* ===== Sidebar flottante extensible (tablette + desktop) ===== */}
      <aside
        aria-label="Navigation latérale"
        data-peek={!pinned && peek ? "true" : "false"}
        style={{
          width: expanded ? SIDE_EXPANDED : SIDE_COLLAPSED,
          left: SIDE_GAP,
          top: SIDE_GAP,
          bottom: SIDE_GAP,
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse" || pinned) return;
          clearTimeout(peekTimer.current);
          peekTimer.current = setTimeout(() => setPeek(true), 450);
        }}
        onPointerLeave={() => {
          clearTimeout(peekTimer.current);
          setPeek(false);
          setTip(null);
        }}
        className="ts-side fixed z-40 hidden flex-col rounded-[30px] px-3 py-3 md:flex"
      >
        {/* Bouton d'extension */}
        <button
          type="button"
          onClick={togglePinned}
          aria-pressed={pinned}
          aria-label={pinned ? "Réduire le menu" : "Épingler le menu ouvert"}
          className="absolute -right-3 top-[30px] z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3445] text-white shadow-[0_6px_16px_-4px_rgba(11,52,69,.6)] ring-2 ring-white transition hover:bg-[#16B8B1] focus:outline-none focus-visible:ring-[#16B8B1] dark:ring-[#0B2235]"
        >
          <ChevronRight
            size={14}
            strokeWidth={2.6}
            className={`transition-transform duration-300 ${pinned ? "rotate-180" : ""}`}
          />
        </button>

        {/* Zone logo */}
        <Link
          to="/dashboard"
          aria-label="TalentShare, tableau de bord"
          className="flex h-14 items-center gap-3 overflow-hidden rounded-2xl px-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
        >
          <LogoMark size={44} />
          <span
            className={`min-w-0 leading-tight transition-all duration-300 ${
              expanded ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"
            }`}
          >
            <span
              style={{ fontFamily: BRAND_FONT }}
              className="block whitespace-nowrap text-[17px] font-bold tracking-[0.01em] text-[#0B3445] dark:text-white"
            >
              <span className="text-[#16B8B1]">T</span>alent<span className="text-[#16B8B1]">S</span>hare
            </span>
            <span className="block whitespace-nowrap text-[10px] font-semibold text-[#0F9691] dark:text-[#65E2CB]">
              Share · Connect · Grow
            </span>
          </span>
        </Link>

        <span aria-hidden="true" className="mx-1 my-2 h-px bg-gradient-to-r from-transparent via-[#0B3445]/15 to-transparent dark:via-white/15" />

        {/* Navigation par groupes */}
        <nav
          aria-label="Navigation principale"
          className="ts-side-nav flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain"
        >
          {sideGroups.map((group, index) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              {expanded ? (
                <p className={`px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B3445]/45 dark:text-slate-500 ${index === 0 ? "pt-1" : "pt-4"}`}>
                  {group.label}
                </p>
              ) : (
                index > 0 && (
                  <span aria-hidden="true" className="mx-3 my-2 h-px bg-[#0B3445]/10 dark:bg-white/10" />
                )
              )}
              {group.items.map((item) => {
                const active = isItemActive(location.pathname, item);
                return (
                  <NavItem
                    key={item.to}
                    item={item}
                    active={active}
                    count={active ? 0 : countFor(item.badge)}
                    expanded={expanded}
                    onTip={handleTip}
                  />
                );
              })}
            </div>
          ))}
        </nav>

        <span aria-hidden="true" className="mx-1 my-2 h-px bg-gradient-to-r from-transparent via-[#0B3445]/15 to-transparent dark:via-white/15" />

        {/* Zone profil */}
        <div className="flex items-center gap-1">
          <Link
            to="/account-settings"
            aria-label="Paramètres du compte"
            aria-current={settingsActive ? "page" : undefined}
            onMouseEnter={(e) => handleTip(displayName, e.currentTarget)}
            onMouseLeave={() => handleTip(null)}
            className={`flex h-14 min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-2xl px-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
              settingsActive
                ? "bg-[#16B8B1]/[.13] ring-1 ring-[#16B8B1]/30"
                : "hover:bg-white/70 dark:hover:bg-white/[.07]"
            }`}
          >
            <span className="relative shrink-0">
              <UserAvatar user={shellUser} size={40} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0B2235]" />
            </span>
            <span
              className={`min-w-0 leading-tight transition-all duration-300 ${
                expanded ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-2 opacity-0"
              }`}
            >
              <span className="block truncate text-[13px] font-bold text-[#0B3445] dark:text-white">
                {displayName}
              </span>
              <span className="block truncate text-[11px] font-semibold text-[#0F9691] dark:text-[#65E2CB]">
                {roleLabel(user?.role)}
              </span>
            </span>
          </Link>

          {expanded && (
            <button
              type="button"
              onClick={() => logout && logout()}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#0B3445]/60 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:text-slate-400 dark:hover:bg-rose-500/10"
            >
              <LogOut size={18} strokeWidth={1.9} />
            </button>
          )}
        </div>
      </aside>

      {/* Info-bulle du mode compact */}
      {tip && !expanded && (
        <span
          role="tooltip"
          style={{
            position: "fixed",
            top: tip.top,
            left: tip.left,
            animation: "ts-tip-in .16s ease-out both",
          }}
          className="pointer-events-none z-50 hidden whitespace-nowrap rounded-xl bg-[#0B2235] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(11,34,53,.6)] md:block"
        >
          {tip.label}
        </span>
      )}

      {/* ===== Zone principale : plein écran ===== */}
      <div
        className="ts-side-main min-h-screen"
        style={{ "--ts-side-offset": `${sideOffset}px` }}
      >
        {/* Header : titre posé sur le fond + capsule d'actions en verre */}
        <header className="ts-header-wrap sticky top-0 z-30 px-3 pb-2 pt-3 sm:px-5 md:pr-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/dashboard"
                aria-label="TalentShare, tableau de bord"
                className="shrink-0 md:hidden"
              >
                <LogoMark size={38} />
              </Link>

              <div className="min-w-0 leading-tight">
                <p className="ts-eyebrow truncate">
                  Espace {roleLabel(user?.role)}
                </p>
                <h1 className="mt-0.5 truncate text-[22px] font-extrabold tracking-tight text-[#0B3445] dark:text-white sm:text-[28px]">
                  {currentLabel}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {/* Onglets d'activité */}
              {activityTabs.length > 0 && (
                <div
                  role="group"
                  aria-label="Mon activité"
                  className="ts-glass flex items-center gap-0.5 rounded-[18px] p-1"
                >
                  {activityTabs
                    .filter((t) => !t.roles || t.roles.includes(user?.role))
                    .map((t) => {
                      const isActive = isMyActivity && currentTab === t.id;

                      return (
                        <Link
                          key={t.id}
                          to={t.to}
                          title={t.label}
                          aria-label={t.label}
                          aria-current={isActive ? "page" : undefined}
                          className={`flex h-9 items-center justify-center gap-1.5 rounded-[14px] px-3 text-[12px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
                            isActive
                              ? "bg-gradient-to-br from-[#65E2CB] to-[#16B8B1] text-[#06303A] shadow-[0_8px_18px_-8px_rgba(22,184,177,.8)]"
                              : "text-[#0B3445]/75 hover:bg-white/70 hover:text-[#0B3445] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                          }`}
                        >
                          <t.icon size={16} strokeWidth={2} />
                          <span>{t.label}</span>

                          {t.id === "home" &&
                            newProposalsCount > 0 &&
                            !isMyActivity && (
                              <span
                                className="h-2 w-2 rounded-full bg-rose-500"
                                aria-label="Nouvelles propositions"
                              />
                            )}
                        </Link>
                      );
                    })}
                </div>
              )}

              {/* Messagerie, historique, notifications, profil */}
              <div className="ts-glass flex items-center gap-1.5 rounded-[20px] p-1.5">
                <Link
                  to="/messages"
                  aria-label={
                    unreadMessages > 0
                      ? `Messagerie, ${unreadMessages} message(s) non lu(s)`
                      : "Messagerie"
                  }
                  title="Messagerie"
                  className={headerBtn}
                >
                  <MessageSquareText size={19} strokeWidth={2.1} />

                  {unreadMessages > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-[18px] text-white shadow-sm">
                      {unreadMessages > 99 ? "99+" : unreadMessages}
                    </span>
                  )}
                </Link>

                <ActivityHistory />
                <NotificationBell />

                <span aria-hidden="true" className="mx-0.5 hidden h-7 w-px bg-[#0B3445]/10 dark:bg-white/10 sm:block" />

                {/* Menu profil */}
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((open) => !open)}
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2.5 rounded-[15px] bg-white/60 p-1 pr-2.5 ring-1 ring-white/90 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:bg-white/10 dark:ring-white/10 dark:hover:bg-[#16B8B1]/20"
                  >
                    <UserAvatar user={shellUser} size={32} />

                    <span className="hidden min-w-0 text-left leading-tight xl:block">
                      <span className="block max-w-[140px] truncate text-[12px] font-bold text-[#0B3445] dark:text-white">
                        {displayName}
                      </span>
                      <span className="block text-[10px] font-semibold text-[#0F9691] dark:text-[#65E2CB]">
                        {roleLabel(user?.role)}
                      </span>
                    </span>

                    <ChevronDown
                      size={14}
                      className={`text-[#0B3445]/50 transition dark:text-slate-500 ${
                        profileMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      className="animate-modalContent absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-[22px] bg-white/90 py-2 shadow-[0_28px_70px_-18px_rgba(11,52,69,.45)] ring-1 ring-white backdrop-blur-xl dark:bg-[#0F2338]/95 dark:ring-white/10"
                    >
                      <div className="mb-1 flex items-center gap-3 border-b border-[#0B3445]/10 px-4 pb-3 pt-2 dark:border-white/10">
                        <UserAvatar user={shellUser} size={40} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0B3445] dark:text-white">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-[#0B3445]/60 dark:text-slate-400">
                            {user?.email}
                          </p>
                        </div>
                      </div>

                      <Link
                        role="menuitem"
                        to="/account-settings"
                        onClick={() => setProfileMenuOpen(false)}
                        className={menuLink}
                      >
                        <Settings size={16} strokeWidth={1.9} />
                        Paramètres du compte
                      </Link>

                      <Link
                        role="menuitem"
                        to="/help"
                        onClick={() => setProfileMenuOpen(false)}
                        className={menuLink}
                      >
                        <LifeBuoy size={16} strokeWidth={1.9} />
                        Aide et guide
                      </Link>

                      <div className="my-1 border-t border-[#0B3445]/10 dark:border-white/10" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          if (logout) logout();
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <LogOut size={16} strokeWidth={1.9} />
                        Se déconnecter
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Contenu : toute la largeur disponible, posé directement sur le fond */}
        <main className="app-content ts-page-enter w-full px-3 pb-28 pt-2 sm:px-5 md:pb-8 md:pr-5">
          <div className="w-full">{children}</div>
        </main>

        {/* Pied de page */}
        <footer className="flex flex-col items-center gap-1.5 px-4 pb-24 pt-1 md:pb-6">
          <Slogan onDark={false} className="text-[10px] dark:!text-slate-400" />
          <p className="text-center text-xs text-[#0B3445]/55 dark:text-slate-500">
            © {new Date().getFullYear()} TalentShare · Ensemble, créons des opportunités.
          </p>
        </footer>
      </div>

      {/* ===== Barre flottante mobile ===== */}
      <nav
        aria-label="Navigation principale"
        style={{ bottom: "calc(10px + env(safe-area-inset-bottom, 0px))" }}
        className="ts-rail fixed inset-x-3 z-40 flex items-stretch justify-around gap-1 rounded-[26px] p-1.5 md:hidden"
      >
        {barItems.map((item) => {
          const active = isItemActive(location.pathname, item);
          return (
            <BarItem
              key={item.to}
              item={item}
              active={active}
              count={active ? 0 : countFor(item.badge)}
            />
          );
        })}

        {overflow && (
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-label="Plus de sections"
            className="group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
          >
            <span
              className={`relative flex h-10 w-12 items-center justify-center rounded-[15px] transition-all duration-300 ${
                hiddenActive ? TILE_ACTIVE : "text-[#0B3445] dark:text-slate-300"
              }`}
            >
              <Menu size={21} strokeWidth={hiddenActive ? 2.3 : 1.8} />
              <CountBadge count={hiddenPending} />
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold leading-none text-[#0B3445]/70 dark:text-slate-400">
              Plus
            </span>
          </button>
        )}
      </nav>

      {/* ===== Tiroir mobile « Plus » ===== */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          <button
            type="button"
            aria-label="Fermer le menu"
            tabIndex={-1}
            onClick={() => setMoreOpen(false)}
            className="animate-modalOverlay absolute inset-0 bg-[#0B3445]/35 backdrop-blur-[4px]"
          />

          <div
            style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
            className="animate-modalContent ts-glass-strong absolute inset-x-2 bottom-2 rounded-[28px] p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="ts-eyebrow">Navigation</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/70 text-[#0B3445] ring-1 ring-white transition hover:bg-white dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {sheetItems.map((item) => {
                const active = isItemActive(location.pathname, item);
                const count = active ? 0 : countFor(item.badge);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition ${
                      active
                        ? "bg-[#16B8B1]/15 ring-1 ring-[#16B8B1]/40"
                        : "bg-white/60 ring-1 ring-white/80 hover:bg-white dark:bg-white/[0.05] dark:ring-white/10 dark:hover:bg-white/10"
                    }`}
                  >
                    <span
                      className={`relative flex h-11 w-11 items-center justify-center rounded-[15px] ${
                        active ? TILE_ACTIVE : "bg-white/80 text-[#0B3445] dark:bg-white/10 dark:text-slate-300"
                      }`}
                    >
                      <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
                      <CountBadge count={count} />
                    </span>
                    <span className="text-[11px] font-semibold leading-tight text-[#0B3445] dark:text-slate-200">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}