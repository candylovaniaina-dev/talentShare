import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, Globe, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import Logo from "./Logo";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";

/* Ancres de la landing (les ids existent dans Landing.jsx) */
const NAV_ITEMS = [
  { label: "Comment ça marche", anchor: "#comment-ca-marche" },
  { label: "Pour qui ?", anchor: "#pour-qui" },
  { label: "Fonctionnalités", anchor: "#fonctionnalites" },
  { label: "Confiance", anchor: "#confiance" },
];

const LANGUAGES = [
  { code: "FR", label: "Français" },
  { code: "EN", label: "English" },
  { code: "MG", label: "Malagasy" },
];

const MINT_GRADIENT = "bg-gradient-to-br from-[#16B8B1] to-[#65E2CB]";

export default function PublicNavbar({ variant } = {}) {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const { user, loading } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  const [activeAnchor, setActiveAnchor] = useState(
    typeof window !== "undefined" ? window.location.hash : ""
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const langRef = useRef(null);

  /* Hash : suivi des changements */
  useEffect(() => {
    const updateHash = () => setActiveAnchor(window.location.hash);
    window.addEventListener("hashchange", updateHash);
    window.addEventListener("popstate", updateHash);
    return () => {
      window.removeEventListener("hashchange", updateHash);
      window.removeEventListener("popstate", updateHash);
    };
  }, []);

  /* Ombre renforcée après un peu de défilement */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Section visible : met à jour le lien actif pendant le défilement */
  useEffect(() => {
    if (currentPath !== "/" || typeof IntersectionObserver === "undefined") return undefined;

    const elements = NAV_ITEMS.map((item) => document.querySelector(item.anchor)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveAnchor(`#${visible.target.id}`);
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.2, 0.5] }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [currentPath]);

  useEffect(() => {
    setMobileOpen(false);
    setLangOpen(false);
  }, [location.pathname, location.search]);

  /* Échap : ferme menu mobile et sélecteur de langue */
  useEffect(() => {
    if (!mobileOpen && !langOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setLangOpen(false);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileOpen, langOpen]);

  /* Clic extérieur : sélecteur de langue */
  useEffect(() => {
    if (!langOpen) return undefined;
    const handleDown = (event) => {
      if (langRef.current && !langRef.current.contains(event.target)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handleDown);
    document.addEventListener("touchstart", handleDown);
    return () => {
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("touchstart", handleDown);
    };
  }, [langOpen]);

  const isActive = (path, anchor = null) => {
    if (anchor) return currentPath === "/" && activeAnchor === anchor;
    if (path === "/") return currentPath === "/" && !activeAnchor;
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  const scrollToAnchor = (event, anchor) => {
    event.preventDefault();
    setMobileOpen(false);

    if (currentPath !== "/") {
      window.location.href = `/${anchor}`;
      return;
    }

    const element = document.querySelector(anchor);
    if (element) {
      const offset = 100;
      const top = element.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
      window.history.pushState(null, "", anchor);
      setActiveAnchor(anchor);
    }
  };

  /* ---------- Styles ---------- */

  const shell =
    `border-white/80 text-[#0B2235] backdrop-blur-xl dark:border-white/10 dark:text-white ${
      scrolled
        ? "bg-white/85 shadow-[0_18px_50px_-16px_rgba(11,34,53,0.28)] dark:bg-[#0B2235]/90 dark:shadow-[0_18px_50px_-14px_rgba(0,0,0,0.7)]"
        : "bg-white/65 shadow-[0_10px_34px_-16px_rgba(11,34,53,0.18)] dark:bg-[#0B2235]/70 dark:shadow-[0_10px_34px_-14px_rgba(0,0,0,0.5)]"
    }`;

  const linkClass = (active) =>
    `group relative inline-flex items-center rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
      active
        ? "bg-[#16B8B1]/[.13] text-[#0E8E9C] dark:bg-[#65E2CB]/[.12] dark:text-[#65E2CB]"
        : "text-[#40586E] hover:bg-[#0B2235]/[.05] hover:text-[#0B2235] dark:text-slate-300 dark:hover:bg-white/[.07] dark:hover:text-white"
    }`;

  const iconButton =
    "flex h-9 w-9 items-center justify-center rounded-full text-[#40586E] transition-colors hover:bg-[#0B2235]/[.06] hover:text-[#0B2235] " +
    "dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]/60";

  const ghostLink =
    "rounded-full px-3.5 py-2 text-[13px] font-semibold text-[#40586E] transition-colors hover:bg-[#0B2235]/[.06] hover:text-[#0B2235] " +
    "dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]/60";

  const primaryLink =
    `group inline-flex items-center gap-1.5 rounded-full ${MINT_GRADIENT} px-4 py-2 text-[13px] font-bold text-[#0B2235] ` +
    "shadow-[0_10px_24px_-10px_rgba(22,184,177,0.8)] transition hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2235]/40";

  const themeLabel =
    theme === "dark" ? "Activer le thème clair" : "Activer le thème sombre";

  const ThemeToggle = () => (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleTheme();
      }}
      aria-label={themeLabel}
      title={themeLabel}
      className={iconButton}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );

  /* Sélecteur de langue : menu déroulant (desktop) */
  const LangMenu = () => (
    <div className="relative" ref={langRef}>
      <button
        type="button"
        onClick={() => setLangOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={langOpen}
        aria-label="Choisir la langue"
        className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold text-[#40586E] transition-colors hover:bg-[#0B2235]/[.06] hover:text-[#0B2235] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]/60 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <Globe size={16} />
        {lang}
        <ChevronDown size={13} className={`transition-transform ${langOpen ? "rotate-180" : ""}`} />
      </button>

      {langOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-3 w-44 overflow-hidden rounded-2xl border border-white/80 bg-white/95 p-1.5 shadow-[0_24px_60px_-18px_rgba(11,34,53,0.4)] backdrop-blur-xl dark:border-white/10 dark:bg-[#112B41]/95"
        >
          {LANGUAGES.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              role="menuitemradio"
              aria-checked={lang === code}
              onClick={() => {
                setLang(code);
                setLangOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                lang === code
                  ? "bg-[#16B8B1]/[.13] text-[#0E8E9C] dark:bg-[#65E2CB]/[.12] dark:text-[#65E2CB]"
                  : "text-[#40586E] hover:bg-[#0B2235]/[.05] dark:text-slate-300 dark:hover:bg-white/[.07]"
              }`}
            >
              <span>
                <span className="mr-2 text-[11px] font-bold opacity-60">{code}</span>
                {label}
              </span>
              {lang === code && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  /* Sélecteur de langue : segmenté (mobile) */
  const LangSwitchMobile = () => (
    <div
      role="group"
      aria-label="Choisir la langue"
      className="flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100/70 p-1 dark:border-white/10 dark:bg-white/[0.04]"
    >
      {LANGUAGES.map(({ code }) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            lang === code
              ? `${MINT_GRADIENT} text-[#0B2235]`
              : "text-slate-500 hover:text-[#0B2235] dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );

  const renderNavItems = (mobile = false) => (
    <>
      {!user &&
        !loading &&
        NAV_ITEMS.map((item) => {
          const active = isActive("/", item.anchor);
          return (
            <a
              key={item.anchor}
              href={item.anchor}
              onClick={(event) => scrollToAnchor(event, item.anchor)}
              aria-current={active ? "location" : undefined}
              className={`${linkClass(active)} ${mobile ? "w-full rounded-xl py-3" : ""}`}
            >
              {active && !mobile && (
                <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#16B8B1] dark:bg-[#65E2CB]" />
              )}
              {item.label}
            </a>
          );
        })}

      <Link
        to="/explore"
        onClick={() => setMobileOpen(false)}
        aria-current={isActive("/explore") ? "page" : undefined}
        className={`${linkClass(isActive("/explore"))} ${mobile ? "w-full rounded-xl py-3" : ""}`}
      >
        {isActive("/explore") && !mobile && (
          <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#16B8B1] dark:bg-[#65E2CB]" />
        )}
        Explorer
      </Link>

      {user && (
        <Link
          to="/browse-requests"
          onClick={() => setMobileOpen(false)}
          aria-current={isActive("/browse-requests") ? "page" : undefined}
          className={`${linkClass(isActive("/browse-requests"))} ${mobile ? "w-full rounded-xl py-3" : ""}`}
        >
          {isActive("/browse-requests") && !mobile && (
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#16B8B1] dark:bg-[#65E2CB]" />
          )}
          Demandes
        </Link>
      )}
    </>
  );

  return (
    <header className={`${FONT} fixed left-0 right-0 top-2 z-[9999] px-3 sm:top-3 sm:px-5`}>
      {/* Barre flottante : largeur contenue, coins arrondis, verre léger */}
      <div
        className={`mx-auto w-full max-w-[1200px] rounded-[22px] border transition-all duration-300 ${shell}`}
      >
        <div className="flex min-h-[58px] w-full items-center justify-between gap-3 px-3 sm:px-4">
          {/* Marque */}
          <Link
            to="/"
            onClick={() => {
              setMobileOpen(false);
              setActiveAnchor("");
            }}
            aria-label="TalentShare, accueil"
            className="group shrink-0 rounded-2xl transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]/60"
          >
            <Logo size={38} onDark={theme === "dark"} />
          </Link>

          {/* Navigation centrale */}
          <nav
            aria-label="Navigation principale"
            className="hidden flex-1 items-center justify-center gap-0.5 lg:flex"
          >
            {renderNavItems()}
          </nav>

          {/* Actions desktop */}
          <div className="hidden shrink-0 items-center gap-1 sm:flex">
            <ThemeToggle />
            <LangMenu />
            <span className="mx-1.5 h-6 w-px bg-slate-200 dark:bg-white/10" />

            {loading ? (
              <span className="h-9 w-28 animate-pulse rounded-full bg-slate-500/15 dark:bg-white/10" />
            ) : user ? (
              <div className="flex items-center gap-2">
                <Link to="/dashboard" className={primaryLink}>
                  Mon espace
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <span
                  title={user.name || "Utilisateur"}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${MINT_GRADIENT} text-sm font-extrabold text-[#0B2235] ring-2 ring-white/80 dark:ring-white/10`}
                >
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link to="/login" className={ghostLink}>
                  Connexion
                </Link>
                <Link to="/register" className={primaryLink}>
                  Rejoindre
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Actions mobiles */}
          <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((current) => !current)}
              aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-[#0B2235] transition-colors hover:bg-slate-900/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {mobileOpen && (
          <div className="border-t border-slate-200/80 px-4 pb-4 pt-3 dark:border-white/10 sm:hidden">
            <nav className="flex flex-col gap-1" aria-label="Navigation mobile">
              {renderNavItems(true)}
            </nav>

            <div className="my-3 h-px bg-slate-200/80 dark:bg-white/10" />

            <div className="flex items-center justify-between px-1 py-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Langue
              </span>
              <LangSwitchMobile />
            </div>

            {loading ? (
              <div className="mt-3 h-11 animate-pulse rounded-full bg-slate-500/15 dark:bg-white/10" />
            ) : user ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={`mt-3 flex justify-center rounded-full ${MINT_GRADIENT} px-4 py-3 text-sm font-bold text-[#0B2235]`}
              >
                Accéder à mon espace
              </Link>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex justify-center rounded-full border border-slate-200 px-3 py-3 text-sm font-semibold text-[#0B2235] dark:border-white/15 dark:text-white"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={`flex justify-center rounded-full ${MINT_GRADIENT} px-3 py-3 text-sm font-bold text-[#0B2235]`}
                >
                  Rejoindre
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}