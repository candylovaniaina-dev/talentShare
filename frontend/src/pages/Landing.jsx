import React from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Users,
  GraduationCap,
  School,
  Handshake,
  Check,
  Globe2,
  Network,
  Target,
  TrendingUp,
  ArrowRight,
  ArrowLeftRight,
  ShieldCheck,
  UserSearch,
  Search,
  MessagesSquare,
  BadgeCheck,
} from "lucide-react";

import PublicNavbar from "../components/layout/PublicNavbar";
import Logo, { Slogan, BRAND_FONT, useBrandFont } from "../components/layout/Logo";
import { useTheme } from "../context/ThemeContext";
import trust1 from "../assets/images/trust1.jpg";
import trust2 from "../assets/images/trust2.avif";

/* ------------------------------------------------------------------ */
/*  Jetons de style (palette officielle TalentShare)                   */
/*  Marine #0A2A45 · Pro #14456A · Turquoise #14B5C6 · Foncé #0E93A0   */
/*  Menthe #6AE6DE · Clair #D9F5F3 · Glacier #EAF5FC · Bleu-gris #7890A8 */
/* ------------------------------------------------------------------ */
const CONTAINER = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

const SECTION_LIGHT = "bg-[color:var(--ts-bg)]";
const SECTION_TINT = "bg-[color:var(--ts-tint)]";
const SURFACE = "border border-[color:var(--ts-border)] bg-[color:var(--ts-surface)]";

const INK = "text-[color:var(--ts-ink)]";
const MUTED = "text-[color:var(--ts-muted)]";
const ACCENT = "text-[color:var(--ts-accent)]";

const MINT_GRADIENT = "bg-gradient-to-br from-[#14B5C6] to-[#6AE6DE]";

const HEADING_STYLE = { fontFamily: BRAND_FONT };

const BTN_PRIMARY =
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full ${MINT_GRADIENT} px-6 text-sm font-bold text-[#0A2A45] ` +
  "shadow-[0_12px_32px_-10px_rgba(20,181,198,0.7)] transition hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#6AE6DE]/40";

const BTN_GHOST =
  "group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[color:var(--ts-border-strong)] bg-[color:var(--ts-glass)] px-6 text-sm font-semibold text-[color:var(--ts-ink)] backdrop-blur transition " +
  "hover:border-[color:var(--ts-accent)] hover:bg-[color:var(--ts-glass-hover)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#6AE6DE]/30";

const BTN_ON_DARK =
  "group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur transition hover:border-[#6AE6DE]/60 hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#6AE6DE]/30";

/* ------------------------------------------------------------------ */
/*  Contenu                                                           */
/* ------------------------------------------------------------------ */
const steps = [
  {
    icon: UserSearch,
    title: "Créez un profil qui vous ressemble",
    body: "Compétences, expériences, projets et disponibilités réunis dans un espace professionnel structuré.",
  },
  {
    icon: Search,
    title: "Explorez selon vos besoins réels",
    body: "Parcourez les profils, les opportunités et les organisations qui correspondent à votre activité.",
  },
  {
    icon: Target,
    title: "Comprenez chaque correspondance",
    body: "Repérez les points de rencontre entre compétences, disponibilité et besoin exprimé.",
  },
  {
    icon: MessagesSquare,
    title: "Échangez et suivez la collaboration",
    body: "Propositions, discussions et missions avancent à travers des étapes clairement identifiées.",
  },
];

const features = [
  {
    icon: Network,
    title: "Un réseau interconnecté",
    body: "Des relations entre entreprises, talents, établissements et jeunes professionnels.",
  },
  {
    icon: Target,
    title: "Une recherche pertinente",
    body: "Des compétences et des disponibilités qui aident à identifier les bons profils.",
  },
  {
    icon: TrendingUp,
    title: "Des opportunités concrètes",
    body: "Des besoins professionnels qui peuvent évoluer vers des missions et des expériences.",
  },
];

const relations = [
  {
    left: Building2,
    right: Building2,
    title: "Entreprise ↔ Entreprise",
    body: "Partager des compétences et renforcer les équipes.",
  },
  {
    left: Building2,
    right: Users,
    title: "Entreprise ↔ Talent",
    body: "Mobiliser une expertise pour une mission concrète.",
  },
  {
    left: Building2,
    right: School,
    title: "Entreprise ↔ Université",
    body: "Créer des passerelles vers les stages et les projets.",
  },
];

const trustPoints = [
  "Profils professionnels structurés",
  "Disponibilités mieux valorisées",
  "Correspondances compréhensibles",
  "Parcours de collaboration suivis",
];

/* ------------------------------------------------------------------ */
/*  Petits composants                                                 */
/* ------------------------------------------------------------------ */
function SectionTitle({ eyebrow, title, description, onDark = false }) {
  return (
    <div className="max-w-2xl">
      <p
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
          onDark
            ? "border-[#6AE6DE]/30 bg-[#6AE6DE]/10 text-[#6AE6DE]"
            : "border-[color:var(--ts-accent-border)] bg-[color:var(--ts-accent-soft)] text-[color:var(--ts-accent)]"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${onDark ? "bg-[#6AE6DE]" : "bg-[color:var(--ts-accent)]"}`} />
        {eyebrow}
      </p>
      <h2
        style={HEADING_STYLE}
        className={`mt-5 text-2xl font-bold leading-[1.2] tracking-[-0.01em] sm:text-3xl lg:text-[34px] ${
          onDark ? "text-white" : INK
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-5 max-w-xl text-[15px] leading-7 sm:text-base ${onDark ? "text-[#B5C8D8]" : MUTED}`}>
          {description}
        </p>
      )}
    </div>
  );
}

/* Carte-noeud de l'écosystème (hero) */
function EcoNode({ icon: Icon, title, subtitle, status, className, delay = "" }) {
  return (
    <div
      className={`absolute z-20 w-[47%] rounded-2xl border border-white/15 bg-[#14456A]/75 p-3 shadow-[0_20px_50px_-18px_rgba(0,0,0,.6)] backdrop-blur-md sm:w-[43%] sm:p-3.5 ${className} ${delay}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6AE6DE]/12 text-[#6AE6DE] sm:h-10 sm:w-10">
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-white sm:text-sm">{title}</p>
          <p className="truncate text-[10px] text-[#A9BCCD] sm:text-[11px]">{subtitle}</p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-white/[.06] px-2 py-1 text-[10px] font-semibold text-[#D9F5F3]">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6AE6DE] opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#6AE6DE]" />
        </span>
        {status}
      </div>
    </div>
  );
}

/* Hero : l'écosystème qui explique le fonctionnement */
function EcosystemMap() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]">
      <div className="absolute left-1/2 top-1/2 h-[55%] w-[55%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#27BFE6]/30 blur-[80px]" />

      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 500 500" fill="none" aria-hidden="true">
        <circle cx="250" cy="250" r="120" stroke="#6AE6DE" strokeOpacity=".25" strokeDasharray="3 7" />
        <circle cx="250" cy="250" r="205" stroke="#6AE6DE" strokeOpacity=".15" />
        {[
          "M250 250 L115 82",
          "M250 250 L395 222",
          "M250 250 L120 405",
          "M250 250 L375 410",
        ].map((d) => (
          <g key={d}>
            <path d={d} stroke="#6AE6DE" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="4 6" className="ts-dash" />
            <circle r="4" fill="#6AE6DE">
              <animateMotion dur="3.8s" repeatCount="indefinite" path={d} />
            </circle>
          </g>
        ))}
      </svg>

      {/* Noyau */}
      <div
        className={`absolute left-1/2 top-1/2 z-10 flex h-[26%] w-[26%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1.5 rounded-[32px] border border-white/40 ${MINT_GRADIENT} text-[#0A2A45] shadow-[0_20px_50px_-10px_rgba(20,181,198,0.6)]`}
      >
        <Network size={22} strokeWidth={1.8} />
        <span style={HEADING_STYLE} className="text-center text-[10px] font-bold leading-[1.35] tracking-[0.05em] sm:text-[11px]">
          Share
          <br />
          Connect
          <br />
          Grow
        </span>
      </div>

      <EcoNode
        icon={Users}
        title="Talents"
        subtitle="Compétences · disponibilité"
        status="Disponible"
        className="left-0 top-[4%] animate-float"
      />
      <EcoNode
        icon={Building2}
        title="Entreprises"
        subtitle="Besoins · missions"
        status="Mission ouverte"
        className="right-0 top-[36%] animate-float-slow"
      />
      <EcoNode
        icon={School}
        title="Universités"
        subtitle="Stages · projets"
        status="Partenaire actif"
        className="bottom-[5%] left-[1%] animate-float-delayed"
      />

      <div className="absolute bottom-[6%] right-[3%] z-20 flex animate-float items-center gap-2 rounded-full border border-[#6AE6DE]/40 bg-[#0A2A45]/80 px-3 py-2 text-[11px] font-bold text-[#6AE6DE] shadow-lg backdrop-blur-md">
        <Handshake size={14} />
        Collaboration
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function Landing() {
  const { theme } = useTheme();
  useBrandFont();

  return (
    <div
      className={`ts-landing relative min-h-screen overflow-x-clip ${SECTION_LIGHT} ${INK}`}
      style={{ fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        /* ---------- Palette claire ---------- */
        .ts-landing {
          --ts-bg: #FFFFFF;
          --ts-tint: #EAF5FC;
          --ts-surface: #FFFFFF;
          --ts-surface-alt: #F4FAFE;
          --ts-border: #D3E5EE;
          --ts-border-strong: #B9D3E0;
          --ts-ink: #0A2A45;
          --ts-muted: #50677D;
          --ts-accent: #0E93A0;
          --ts-accent-soft: rgba(20,181,198,.12);
          --ts-accent-border: rgba(14,147,160,.30);
          --ts-glass: rgba(255,255,255,.65);
          --ts-glass-hover: #FFFFFF;
        }
        /* ---------- Palette sombre ---------- */
        .dark .ts-landing {
          --ts-bg: #0A2A45;
          --ts-tint: #0C3150;
          --ts-surface: #14456A;
          --ts-surface-alt: #0D3050;
          --ts-border: rgba(255,255,255,.10);
          --ts-border-strong: rgba(255,255,255,.18);
          --ts-ink: #FFFFFF;
          --ts-muted: #A9BCCD;
          --ts-accent: #6AE6DE;
          --ts-accent-soft: rgba(106,230,222,.12);
          --ts-accent-border: rgba(106,230,222,.30);
          --ts-glass: rgba(255,255,255,.05);
          --ts-glass-hover: rgba(255,255,255,.10);
        }

        .ts-landing ::selection { background: #6AE6DE; color: #0A2A45; }
        .ts-landing html { scroll-behavior: smooth; }

        .ts-landing .ts-grid {
          background-image:
            linear-gradient(rgba(106,230,222,.07) 1px, transparent 1px),
            linear-gradient(90deg, rgba(106,230,222,.07) 1px, transparent 1px);
          background-size: 44px 44px;
          -webkit-mask-image: linear-gradient(to bottom, #000, transparent 85%);
          mask-image: linear-gradient(to bottom, #000, transparent 85%);
        }

        .ts-landing .ts-reveal { animation: ts-reveal .75s cubic-bezier(.2,.7,.2,1) both; }
        .ts-landing .ts-delay { animation-delay: 150ms; }

        .ts-landing .animate-float { animation: ts-float 4s ease-in-out infinite; }
        .ts-landing .animate-float-slow { animation: ts-float 5s ease-in-out infinite 1s; }
        .ts-landing .animate-float-delayed { animation: ts-float 4.5s ease-in-out infinite .5s; }
        .ts-landing .ts-dash { animation: ts-dash 1.6s linear infinite; }

        @keyframes ts-reveal { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes ts-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes ts-dash { to { stroke-dashoffset: -20; } }

        @media (prefers-reduced-motion: reduce) {
          .ts-landing *, .ts-landing *::before, .ts-landing *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      <PublicNavbar />

      {/* ============================ HERO ============================ */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-[#0A2A45] to-[#14456A]">
        <div className="ts-grid pointer-events-none absolute inset-0 -z-10 opacity-40" />
        <div className="pointer-events-none absolute -right-32 -top-40 -z-10 h-[520px] w-[520px] rounded-full bg-[#27BFE6]/25 blur-[120px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#6AE6DE]/10 blur-[110px]" />

        <div className={`${CONTAINER} grid items-center gap-14 pb-20 pt-32 sm:pt-36 lg:min-h-[740px] lg:grid-cols-[1.02fr_.98fr] lg:gap-10 lg:pb-24`}>
          <div className="ts-reveal max-w-[640px]">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-[#6AE6DE]/30 bg-[#6AE6DE]/10 px-3.5 py-1.5 text-xs font-semibold text-[#6AE6DE] backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6AE6DE] opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#6AE6DE]" />
              </span>
              Le réseau professionnel nouvelle génération
            </p>

            <h1
              style={HEADING_STYLE}
              className="mt-7 text-[32px] font-bold leading-[1.12] tracking-[-0.015em] text-white sm:text-5xl lg:text-[52px]"
            >
              Le talent existe.
              <br />
              <span className="bg-gradient-to-r from-[#14B5C6] to-[#6AE6DE] bg-clip-text text-transparent">
                Connectons-le aux bonnes opportunités.
              </span>
            </h1>

            <p className="mt-6 max-w-[540px] text-base leading-8 text-[#B5C8D8] sm:text-[17px]">
              La plateforme qui rapproche entreprises, professionnels, étudiants
              et universités pour transformer les compétences en collaborations
              concrètes.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={BTN_PRIMARY}>
                Rejoindre TalentShare
              </Link>
              <Link to="/explore" className={BTN_ON_DARK}>
                Explorer le réseau
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[#B5C8D8]">
              {["Entreprises", "Talents", "Jeunes diplômés", "Universités"].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <Check size={14} className="text-[#6AE6DE]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="ts-reveal ts-delay relative flex min-w-0 items-center justify-center">
            <EcosystemMap />
          </div>
        </div>
      </section>

      {/* ===================== COMMENT ÇA MARCHE ===================== */}
      <section id="comment-ca-marche" className={`${SECTION_LIGHT} py-20 sm:py-24`}>
        <div className={CONTAINER}>
          <div className="grid gap-8 lg:grid-cols-[1.05fr_.95fr] lg:items-end">
            <SectionTitle
              eyebrow="Comment fonctionne TalentShare"
              title="De la première connexion à la collaboration."
              description="Les informations essentielles restent lisibles à chaque étape pour que chacun sache quoi faire et où il en est."
            />
            <div className="lg:justify-self-end">
              <Link to="/explore" className={BTN_GHOST}>
                Découvrir l'exploration
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <ol className="relative mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <span className="pointer-events-none absolute left-[12%] right-[12%] top-[34px] hidden h-px bg-gradient-to-r from-[#14B5C6]/60 via-[#6AE6DE]/40 to-[#14B5C6]/60 lg:block" />
            {steps.map(({ icon: Icon, title, body }, index) => (
              <li
                key={title}
                className={`relative ${index % 2 === 1 ? "lg:mt-10" : ""}`}
              >
                <span
                  className={`relative z-10 flex h-[68px] w-[68px] items-center justify-center rounded-[22px] ${MINT_GRADIENT} text-[#0A2A45] shadow-[0_16px_36px_-14px_rgba(20,181,198,.8)]`}
                >
                  <Icon size={26} strokeWidth={1.8} />
                </span>
                <h3 className={`mt-5 text-base font-bold leading-snug tracking-tight ${INK}`}>{title}</h3>
                <p className={`mt-2 text-sm leading-6 ${MUTED}`}>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ============================ PUBLICS ============================ */}
      <section id="pour-qui" className={`${SECTION_TINT} border-y border-[color:var(--ts-border)] py-20 sm:py-24`}>
        <div className={CONTAINER}>
          <SectionTitle
            eyebrow="Un écosystème ouvert"
            title="Une plateforme. Plusieurs façons d'avancer."
            description="Que vous recherchiez une compétence, une mission ou une première expérience, TalentShare vous aide à développer les connexions adaptées à votre parcours."
          />

          <div className="mt-12 grid gap-5 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-2">
            {/* Entreprises : grande carte marine */}
            <article className="relative flex min-h-[340px] flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0A2A45] to-[#14456A] p-8 text-white shadow-[0_24px_60px_-24px_rgba(10,42,69,.8)] lg:row-span-2 lg:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#27BFE6]/30 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#6AE6DE]/10 blur-3xl" />
              <span className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${MINT_GRADIENT} text-[#0A2A45]`}>
                <Building2 size={26} strokeWidth={1.9} />
              </span>
              <p className="relative mt-8 text-sm font-semibold text-[#6AE6DE]">Pour les entreprises</p>
              <h3 style={HEADING_STYLE} className="relative mt-2 max-w-md text-2xl font-bold leading-[1.25] tracking-[-0.01em] lg:text-[28px]">
                Mobilisez les bonnes compétences.
              </h3>
              <p className="relative mt-4 max-w-md flex-1 text-sm leading-7 text-[#B5C8D8]">
                Identifiez des talents disponibles, publiez vos besoins et construisez des collaborations adaptées à votre activité.
              </p>
              <Link
                to="/explore"
                className={`relative mt-8 inline-flex w-fit items-center gap-2 rounded-full ${MINT_GRADIENT} px-5 py-3 text-sm font-bold text-[#0A2A45] transition hover:brightness-105`}
              >
                Explorer les talents
                <ArrowRight size={15} />
              </Link>
            </article>

            {/* Professionnels : menthe */}
            <article className="relative flex flex-col overflow-hidden rounded-[28px] border border-[#14B5C6]/30 bg-[#D9F5F3] p-7 text-[#0A2A45] transition-transform duration-300 hover:-translate-y-1 dark:border-[#6AE6DE]/20 dark:bg-[#6AE6DE]/[0.08] dark:text-white">
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0E93A0] shadow-sm dark:bg-white/10 dark:text-[#6AE6DE]">
                  <Users size={21} strokeWidth={1.9} />
                </span>
                <Link
                  to="/register?role=employee"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A2A45] px-4 py-2.5 text-xs font-bold text-[#6AE6DE] transition hover:bg-[#14456A]"
                >
                  Créer mon profil
                  <ArrowRight size={13} />
                </Link>
              </div>
              <p className="mt-6 text-sm font-semibold text-[#0E93A0] dark:text-[#6AE6DE]">Pour les professionnels</p>
              <h3 style={HEADING_STYLE} className="mt-2 text-lg font-bold leading-[1.3]">
                Faites circuler votre expertise.
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#2E4A5E] dark:text-[#A9BCCD]">
                Valorisez votre savoir-faire, maîtrisez vos disponibilités et accédez à des missions qui correspondent à votre profil.
              </p>
            </article>

            {/* Jeunes talents : surface */}
            <article className={`relative flex flex-col rounded-[28px] p-7 transition-transform duration-300 hover:-translate-y-1 ${SURFACE}`}>
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[color:var(--ts-accent-soft)] text-[color:var(--ts-accent)]">
                  <GraduationCap size={21} strokeWidth={1.9} />
                </span>
                <Link
                  to="/register?role=student"
                  className="inline-flex items-center gap-2 rounded-full bg-[color:var(--ts-accent-soft)] px-4 py-2.5 text-xs font-bold text-[color:var(--ts-accent)] transition hover:brightness-110"
                >
                  Démarrer mon parcours
                  <ArrowRight size={13} />
                </Link>
              </div>
              <p className={`mt-6 text-sm font-semibold ${ACCENT}`}>Pour les jeunes talents</p>
              <h3 style={HEADING_STYLE} className={`mt-2 text-lg font-bold leading-[1.3] ${INK}`}>
                Donnez une dimension concrète à votre potentiel.
              </h3>
              <p className={`mt-2 text-sm leading-6 ${MUTED}`}>
                Présentez vos projets, vos compétences et votre parcours pour accéder à des stages, missions et premières opportunités.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ========================= FONCTIONNALITÉS ========================= */}
      <section id="fonctionnalites" className={`${SECTION_LIGHT} py-20 sm:py-24`}>
        <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-[.95fr_1.05fr] lg:gap-16`}>
          <div>
            <SectionTitle
              eyebrow="Fonctionnalités principales"
              title="Les compétences sont plus fortes quand elles se rencontrent."
              description="TalentShare facilite la rencontre entre un besoin, une expertise et une disponibilité. Un même espace pour rechercher, proposer, échanger et suivre."
            />
            <ul className="mt-9 divide-y divide-[color:var(--ts-border)] border-y border-[color:var(--ts-border)]">
              {features.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4 py-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[color:var(--ts-accent-soft)] text-[color:var(--ts-accent)]">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className={`text-base font-bold tracking-tight ${INK}`}>{title}</h3>
                    <p className={`mt-1 text-sm leading-6 ${MUTED}`}>{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Aperçu illustratif d'un profil et de sa correspondance */}
          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 rounded-[40px] bg-gradient-to-br from-[#D9F5F3] to-[#EAF5FC] dark:from-[#14B5C6]/10 dark:to-transparent" />
            <div className={`relative rounded-[28px] p-6 shadow-[0_30px_70px_-30px_rgba(10,42,69,.35)] sm:p-7 ${SURFACE}`}>
              <div className="flex items-center gap-4">
                <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${MINT_GRADIENT} text-[#0A2A45]`}>
                  <Users size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-base font-bold ${INK}`}>Profil professionnel</p>
                  <p className={`text-xs ${MUTED}`}>Compétences · expériences · projets</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--ts-accent-soft)] px-3 py-1 text-[11px] font-bold text-[color:var(--ts-accent)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--ts-accent)]" />
                  Disponible
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                {["Gestion de projet", "Design", "Développement", "Analyse de données"].map((skill) => (
                  <span key={skill} className="rounded-full border border-[color:var(--ts-border)] bg-[color:var(--ts-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[color:var(--ts-ink)]">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#0A2A45] to-[#14456A] p-5 text-white">
                <p className="flex items-center gap-2 text-xs font-bold text-[#6AE6DE]">
                  <Target size={14} /> Pourquoi cette correspondance ?
                </p>
                <div className="mt-4 space-y-2.5">
                  {["Compétences recherchées présentes", "Disponibilité compatible avec la mission", "Besoin exprimé par l'organisation"].map((line) => (
                    <p key={line} className="flex items-center gap-2.5 text-sm text-[#D9F5F3]">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${MINT_GRADIENT} text-[#0A2A45]`}>
                        <Check size={12} strokeWidth={3} />
                      </span>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
              <p className={`mt-4 text-center text-[11px] ${MUTED}`}>Aperçu illustratif</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================== ÉCOSYSTÈME ========================== */}
      <section id="ecosysteme" className="relative isolate overflow-hidden bg-gradient-to-br from-[#0A2A45] to-[#14456A] py-20 text-white sm:py-24">
        <div className="ts-grid pointer-events-none absolute inset-0 -z-10 opacity-30" />
        <div className="pointer-events-none absolute -left-24 top-10 -z-10 h-[320px] w-[320px] rounded-full bg-[#27BFE6]/20 blur-[100px]" />
        <div className={CONTAINER}>
          <SectionTitle
            onDark
            eyebrow="L'écosystème de collaboration"
            title="Chaque relation ouvre une nouvelle voie."
            description="Entreprises, talents et établissements se rejoignent dans un même réseau, avec des connexions pensées pour chaque situation."
          />

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {relations.map(({ left: Left, right: Right, title, body }) => (
              <div
                key={title}
                className="group rounded-3xl border border-white/10 bg-white/[.05] p-6 backdrop-blur transition hover:border-[#6AE6DE]/40 hover:bg-white/[.08]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6AE6DE]/10 text-[#6AE6DE]">
                    <Left size={21} />
                  </span>
                  <ArrowLeftRight size={18} className="text-[#6AE6DE]/70 transition-transform group-hover:scale-110" />
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${MINT_GRADIENT} text-[#0A2A45]`}>
                    <Right size={21} />
                  </span>
                </div>
                <h3 className="mt-6 text-base font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B5C8D8]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ CONFIANCE ============================ */}
      <section id="confiance" className={`${SECTION_TINT} py-20 sm:py-24`}>
        <div className={CONTAINER}>
          <div className="grid items-end gap-8 lg:grid-cols-[1fr_.85fr]">
            <SectionTitle
              eyebrow="Confiance et vérification"
              title="Des relations professionnelles fondées sur la clarté."
              description="Un profil structuré, des informations utiles et des organisations que l'équipe TalentShare peut vérifier contribuent à des échanges plus sereins."
            />

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {trustPoints.map((point) => (
                <li key={point} className={`flex items-start gap-2.5 rounded-xl p-3.5 ${SURFACE}`}>
                  <BadgeCheck size={17} className={`mt-0.5 shrink-0 ${ACCENT}`} />
                  <span className={`text-xs font-semibold leading-5 ${INK}`}>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {[
              {
                img: trust1,
                tag: "Des compétences qui se rencontrent",
                title: "La bonne collaboration commence par la bonne connexion.",
              },
              {
                img: trust2,
                tag: "Un avenir à construire ensemble",
                title: "Chaque parcours peut ouvrir de nouvelles perspectives.",
              },
            ].map(({ img, tag, title }) => (
              <div
                key={tag}
                className="group relative flex min-h-[290px] flex-col justify-end overflow-hidden rounded-[28px] bg-[#0A2A45] bg-cover bg-center p-6 sm:p-8"
                style={{
                  backgroundImage: `linear-gradient(0deg, rgba(10,42,69,.95) 0%, rgba(10,42,69,.2) 100%), url(${img})`,
                }}
              >
                <div className="absolute inset-0 bg-[#14B5C6]/10 transition duration-500 group-hover:bg-transparent" />
                <div className="relative">
                  <p className="text-xs font-semibold text-[#6AE6DE]">{tag}</p>
                  <h3
                    style={HEADING_STYLE}
                    className="mt-3 max-w-md text-xl font-bold leading-snug tracking-[-0.005em] text-white sm:text-2xl"
                  >
                    {title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== CTA ============================== */}
      <section className={`${SECTION_LIGHT} px-5 py-20 sm:px-8 sm:py-24`}>
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[36px] bg-gradient-to-br from-[#0A2A45] via-[#0D3556] to-[#14456A] px-6 py-14 text-white shadow-[0_30px_80px_-30px_rgba(10,42,69,0.85)] sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-24 -top-32 h-[380px] w-[380px] rounded-full bg-[#27BFE6]/30 blur-[90px]" />
          <div className="pointer-events-none absolute -left-20 bottom-[-160px] h-[300px] w-[300px] rounded-full bg-[#6AE6DE]/15 blur-[80px]" />
          <svg className="pointer-events-none absolute right-6 top-6 hidden h-40 w-40 opacity-40 lg:block" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <circle cx="80" cy="80" r="30" stroke="#6AE6DE" strokeOpacity=".6" strokeDasharray="3 6" />
            <circle cx="80" cy="80" r="62" stroke="#6AE6DE" strokeOpacity=".3" />
            <circle cx="80" cy="18" r="4" fill="#6AE6DE" />
            <circle cx="142" cy="80" r="4" fill="#14B5C6" />
            <circle cx="30" cy="124" r="4" fill="#6AE6DE" />
          </svg>

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <Slogan onDark className="text-[12px]" />
              <h2
                style={HEADING_STYLE}
                className="mt-4 text-2xl font-bold leading-tight tracking-[-0.01em] sm:text-3xl lg:text-[36px]"
              >
                Les bonnes connexions changent les perspectives.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#B5C8D8] sm:text-base">
                Rejoignez un réseau où les compétences, les besoins et les
                opportunités peuvent enfin se rencontrer.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link to="/register" className={BTN_PRIMARY}>
                Créer mon compte
              </Link>
              <Link to="/explore" className={BTN_ON_DARK}>
                Explorer TalentShare
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================= FOOTER ============================= */}
      <footer className="border-t border-[color:var(--ts-border)] bg-[color:var(--ts-tint)] px-5 pb-8 pt-14 sm:px-8">
        <div className="mx-auto grid max-w-[1200px] gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo size={42} onDark={theme === "dark"} />
            <p className={`mt-4 max-w-xs text-sm leading-6 ${MUTED}`}>
              Le réseau professionnel nouvelle génération qui rapproche entreprises, talents et universités.
            </p>
            <p className={`mt-4 inline-flex items-center gap-2 text-xs font-medium ${MUTED}`}>
              <Globe2 size={15} className={ACCENT} />
              Les compétences rapprochent les opportunités.
            </p>
          </div>

          <nav aria-label="Plateforme">
            <p className={`text-sm font-bold ${INK}`}>Plateforme</p>
            <ul className={`mt-4 space-y-2.5 text-sm ${MUTED}`}>
              <li><Link to="/explore" className="transition hover:text-[color:var(--ts-accent)]">Explorer le réseau</Link></li>
              <li><Link to="/register" className="transition hover:text-[color:var(--ts-accent)]">Rejoindre</Link></li>
              <li><Link to="/login" className="transition hover:text-[color:var(--ts-accent)]">Connexion</Link></li>
            </ul>
          </nav>

          <nav aria-label="Pour qui">
            <p className={`text-sm font-bold ${INK}`}>Pour qui</p>
            <ul className={`mt-4 space-y-2.5 text-sm ${MUTED}`}>
              <li><Link to="/register?role=company" className="transition hover:text-[color:var(--ts-accent)]">Entreprises</Link></li>
              <li><Link to="/register?role=employee" className="transition hover:text-[color:var(--ts-accent)]">Professionnels</Link></li>
              <li><Link to="/register?role=student" className="transition hover:text-[color:var(--ts-accent)]">Étudiants et diplômés</Link></li>
              <li><Link to="/register?role=university" className="transition hover:text-[color:var(--ts-accent)]">Universités</Link></li>
            </ul>
          </nav>

          <nav aria-label="Découvrir">
            <p className={`text-sm font-bold ${INK}`}>Découvrir</p>
            <ul className={`mt-4 space-y-2.5 text-sm ${MUTED}`}>
              <li><a href="#comment-ca-marche" className="transition hover:text-[color:var(--ts-accent)]">Comment ça marche</a></li>
              <li><a href="#fonctionnalites" className="transition hover:text-[color:var(--ts-accent)]">Fonctionnalités</a></li>
              <li><a href="#ecosysteme" className="transition hover:text-[color:var(--ts-accent)]">Écosystème</a></li>
              <li><a href="#confiance" className="transition hover:text-[color:var(--ts-accent)]">Confiance</a></li>
            </ul>
          </nav>
        </div>

        <div className="mx-auto mt-12 flex max-w-[1200px] flex-col gap-3 border-t border-[color:var(--ts-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-xs ${MUTED}`}>© {new Date().getFullYear()} TalentShare · Madagascar</p>
          <p className={`inline-flex items-center gap-2 text-xs font-semibold ${ACCENT}`}>
            <ShieldCheck size={14} />
            Share · Connect · Grow
          </p>
        </div>
      </footer>
    </div>
  );
}