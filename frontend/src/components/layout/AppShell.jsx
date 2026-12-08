import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  LayoutDashboard, UserRound, BriefcaseBusiness, MessageSquareText,
  Settings, ChevronDown, LogOut, X, Menu,
  Home, Compass, Contact, Users, ShieldCheck, LifeBuoy,
  Target, ClipboardList,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "./NotificationBell";
import api from "../../services/api";
import ActivityHistory from "./ActivityHistory";
import { LogoMark, Slogan } from "./Logo";

// Hook de branding université
import useUniversityBranding from "../university/useUniversityBranding";

const COLLAB_MATCH = ["/collaborations", "/missions", "/proposals", "/resource-proposals"];

const navByRole = {
  company: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/my-publications", label: "Espace recrutement", icon: BriefcaseBusiness, badge: "newProposals" },
    { to: "/resource-offers/browse", label: "Ressources disponibles", icon: Users },
    { to: "/collaborations", label: "Collaborations", icon: ClipboardList, badge: "newProposals", match: COLLAB_MATCH },
  ],

  employee: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/profile", label: "Mon Portfolio", icon: Contact },
    { to: "/explorer", label: "Explorer", icon: Compass, badge: "newExplorer" },
  ],

  student: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/profile", label: "Mon Portfolio", icon: Contact },
    { to: "/explorer", label: "Explorer", icon: Compass, badge: "newExplorer" },
  ],

  university: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/university/resources", label: "Besoins en ressources", icon: Target },
    { to: "/university/collaborations", label: "Collaborations", icon: ClipboardList },
  ],

  admin: [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/admin/users", label: "Utilisateurs", icon: Users },
    { to: "/admin/organizations", label: "Organisations", icon: Contact },
    { to: "/admin/verifications", label: "Vérifications", icon: ShieldCheck, badge: "adminPending" },
    { to: "/admin/moderation", label: "Modération", icon: ClipboardList },
    { to: "/admin/skills", label: "Compétences", icon: Target },
    { to: "/admin/audit", label: "Journal d'audit", icon: LifeBuoy },
  ],
};

const HELP_ITEM = { to: "/help", label: "Aide et guide", icon: LifeBuoy };
const SETTINGS_ITEM = { to: "/account-settings", label: "Paramètres", icon: Settings };

/* Nombre max d'entrées dans la barre mobile (au-delà : bouton « Plus ») */
const MOBILE_MAX = 4;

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
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#5EE0DA] to-[#16B8B1] text-xs font-extrabold text-[#0B3445]"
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
    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-none text-white ring-2 ring-white dark:ring-[#0B3445]">
      {count > 99 ? "99+" : count}
    </span>
  );
}

const TILE_ACTIVE =
  "bg-gradient-to-br from-[#7CF0E8] via-[#20C9C2] to-[#16B8B1] text-[#06303A] " +
  "shadow-[0_12px_26px_-6px_rgba(22,184,177,.75),inset_0_1px_0_rgba(255,255,255,.7)] scale-105";

const TILE_IDLE =
  "bg-white/60 text-[#0B3445] ring-1 ring-white/90 shadow-[0_6px_16px_-10px_rgba(11,52,69,.35)] " +
  "group-hover:-translate-y-0.5 group-hover:bg-white group-hover:text-[#0F9691] " +
  "dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:shadow-none " +
  "dark:group-hover:bg-[#16B8B1]/20 dark:group-hover:text-[#5EE0DA]";

/* Entrée du rail latéral (tablette : icône seule ; desktop : icône + libellé) */
function RailItem({ item, active, count, iconNode }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      title={item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className="group relative flex w-full flex-col items-center gap-1.5 rounded-2xl py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
    >
      <span
        aria-hidden="true"
        className={`absolute -left-[9px] top-[24px] h-7 w-1 -translate-y-1/2 rounded-full bg-[#16B8B1] shadow-[0_0_12px_rgba(22,184,177,.9)] transition-all duration-300 ${
          active ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
        }`}
      />

      <span
        className={`relative flex h-11 w-11 items-center justify-center rounded-[16px] transition-all duration-300 lg:h-12 lg:w-12 lg:rounded-[19px] ${
          active ? TILE_ACTIVE : TILE_IDLE
        }`}
      >
        {iconNode || (Icon && <Icon size={21} strokeWidth={active ? 2.3 : 1.8} />)}
        <CountBadge count={count} />
      </span>

      <span
        className={`hidden w-full break-words text-center text-[10px] leading-[1.15] lg:block ${
          active
            ? "font-bold text-[#0B6F6B] dark:text-[#5EE0DA]"
            : "font-semibold text-[#0B3445]/70 dark:text-slate-400"
        }`}
      >
        {item.label}
      </span>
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
            ? "font-bold text-[#0B6F6B] dark:text-[#5EE0DA]"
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

  const [moreOpen, setMoreOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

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
    badge === "newRadar" ? newRadarCount :
    badge === "newExplorer" ? newOffersCount + newRequestsCount :
    badge === "newOffers" ? newOffersCount :
    badge === "newRequests" ? newRequestsCount :
    badge === "newProposals" ? newProposalsCount :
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

  /* ------------------------------------------------------------------ */
  /*  Styles                                                             */
  /* ------------------------------------------------------------------ */

  const headerBtn =
    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white/60 text-[#0B3445] ring-1 ring-white/90 transition " +
    "hover:bg-white hover:text-[#0F9691] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] " +
    "dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-[#16B8B1]/20 dark:hover:text-[#5EE0DA]";

  const menuLink =
    "flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#0B3445] transition hover:bg-[#16B8B1]/10 hover:text-[#0B6F6B] " +
    "dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white";

  return (
    <div className="app-shell ts-app relative min-h-screen font-['Plus_Jakarta_Sans',sans-serif] text-[#0B3445] antialiased dark:text-slate-100">
      {/* ===== Fond d'écran Aqua ===== */}
      <div className="ts-backdrop" aria-hidden="true">
        <span className="ts-halo ts-halo-a" />
        <span className="ts-halo ts-halo-b" />
        <span className="ts-halo ts-halo-c" />
        <span className="ts-ribbon" />
        <span className="ts-grain" />
      </div>

      {/* ===== Rail de navigation flottant (tablette + desktop) ===== */}
      <aside
        aria-label="Navigation latérale"
        className="ts-rail fixed bottom-3 left-3 top-3 z-40 hidden w-[72px] flex-col rounded-[30px] py-3 md:flex lg:w-[92px]"
      >
        <div className="flex justify-center">
          <Link
            to="/dashboard"
            aria-label="TalentShare, tableau de bord"
            className="rounded-2xl transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
          >
            <LogoMark size={44} />
          </Link>
        </div>

        <span aria-hidden="true" className="mx-auto my-3 h-px w-8 bg-[#0B3445]/10 dark:bg-white/10" />

        <nav
          aria-label="Navigation principale"
          className="flex min-h-0 w-full flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-2 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {nav.map((item) => {
            const active = isItemActive(location.pathname, item);
            return (
              <RailItem
                key={item.to}
                item={item}
                active={active}
                count={active ? 0 : countFor(item.badge)}
              />
            );
          })}
        </nav>

        <span aria-hidden="true" className="mx-auto my-3 h-px w-8 bg-[#0B3445]/10 dark:bg-white/10" />

        <div className="flex flex-col gap-1 px-2">
          <RailItem
            item={HELP_ITEM}
            active={isRouteActive(location.pathname, HELP_ITEM.to)}
          />
          <RailItem
            item={{ to: "/account-settings", label: "Compte" }}
            active={isRouteActive(location.pathname, "/account-settings")}
            iconNode={<UserAvatar user={shellUser} size={30} />}
          />
        </div>
      </aside>

      {/* ===== Zone principale : plein écran ===== */}
      <div className="min-h-screen md:pl-[92px] lg:pl-[112px]">
        {/* Header : titre posé sur le fond + capsule d'actions en verre */}
        <header className="ts-header-wrap sticky top-0 z-40 px-3 pb-2 pt-3 sm:px-5 md:pr-5">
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
                              ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_8px_18px_-8px_rgba(22,184,177,.8)]"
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
                      <span className="block text-[10px] font-semibold text-[#0F9691] dark:text-[#5EE0DA]">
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