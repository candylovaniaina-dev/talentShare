import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Loader2,
  Search,
  Newspaper,
  TrendingUp,
  Users,
  Building2,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";

export default function Accueil() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    offers: 0,
    talents: 0,
    companies: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([
      api
        .get("/job-offers?per_page=1")
        .then((r) => r.data.total || 0)
        .catch(() => 0),
      api
        .get("/professional-profiles?per_page=1")
        .then((r) => r.data.total || 0)
        .catch(() => 0),
      api
        .get("/companies?per_page=1")
        .then((r) => r.data.total || 0)
        .catch(() => 0),
    ]).then(([offers, talents, companies]) => {
      if (!active) return;

      setStats({ offers, talents, companies });
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.trim()?.split(" ")[0] || "Bienvenue";

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 pb-8 font-['Plus_Jakarta_Sans',sans-serif]">
        {/* Welcome banner */}
        <section className="relative overflow-hidden rounded-[28px] border border-[var(--border-app)] bg-[var(--bg-surface)] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

          <div className="relative max-w-2xl">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-[var(--text-app)] sm:text-[34px]">
              Bonjour, {firstName} !
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--text-muted)] sm:text-[15px]">
              Découvrez de nouvelles opportunités, développez votre réseau
              professionnel et connectez-vous avec les talents et les
              entreprises.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/actualite"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-[#0B1F33] shadow-[0_12px_28px_-12px_rgba(16,185,129,.8)] transition hover:-translate-y-0.5 hover:bg-emerald-400"
              >
                <Newspaper size={16} />
                Explorer les offres
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/explore-dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border-app)] bg-[var(--bg-surface-hover)] px-6 py-3 text-sm font-semibold text-[var(--text-app)] transition hover:border-emerald-500/40"
              >
                <Search size={16} />
                Explorer les talents
              </Link>
            </div>
          </div>
        </section>

        {/* Quick actions */}
        <section>
          <SectionTitle
            title="Accès rapides"
            text="Accédez directement aux fonctionnalités principales."
          />

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-3">
            <QuickAction
              to="/actualite"
              icon={Newspaper}
              title="Offres d'emploi"
              description="Trouvez votre prochaine opportunité."
              tone="emerald"
            />

            <QuickAction
              to="/explore-dashboard"
              icon={Users}
              title="Explorer les talents"
              description="Découvrez des profils professionnels."
              tone="blue"
            />

            <QuickAction
              to="/resource-requests"
              icon={ClipboardList}
              title="Demandes"
              description="Accédez à vos demandes de ressources."
              tone="violet"
            />
          </div>
        </section>

        {/* Platform statistics : bandeau compact */}
        <section>
          <SectionTitle
            title="TalentShare en chiffres"
            text="Quelques indicateurs de la plateforme."
          />

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-px overflow-hidden rounded-3xl bg-[var(--border-app)] ring-1 ring-[var(--border-app)]">
            <StatCell
              icon={Newspaper}
              label="Offres publiées"
              value={stats.offers}
              loading={loading}
              tone="emerald"
              link="/actualite"
            />

            <StatCell
              icon={Users}
              label="Profils professionnels"
              value={stats.talents}
              loading={loading}
              tone="blue"
              link="/explore-dashboard"
            />

            <StatCell
              icon={Building2}
              label="Entreprises"
              value={stats.companies}
              loading={loading}
              tone="violet"
            />
          </div>
        </section>

        {/* Community section */}
        <section className="relative overflow-hidden rounded-[28px] border border-[var(--border-app)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
              <TrendingUp size={26} className="text-emerald-400" />
            </div>

            <div className="flex-1">
              <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-app)]">
                Faites avancer votre carrière
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
                Parcourez les offres disponibles, découvrez les entreprises
                et identifiez les opportunités qui correspondent à vos
                objectifs professionnels.
              </p>
            </div>

            <Link
              to="/actualite"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--border-app)] bg-[var(--bg-surface-hover)] px-5 py-3 text-sm font-semibold text-[var(--text-app)] transition hover:border-emerald-500/40 hover:text-emerald-400"
            >
              Découvrir
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function SectionTitle({ title, text }) {
  return (
    <div className="mb-3 flex items-start gap-2.5">
      <span className="mt-1 h-4 w-1 rounded-full bg-emerald-500" />
      <div>
        <h2 className="text-base font-bold leading-tight tracking-tight text-[var(--text-app)]">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-[var(--text-muted)]">{text}</p>
      </div>
    </div>
  );
}

const TONES = {
  emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  blue: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  violet: "border-violet-500/20 bg-violet-500/10 text-violet-400",
};

function QuickAction({ to, icon: Icon, title, description, tone }) {
  return (
    <Link
      to={to}
      className="group rounded-3xl border border-[var(--border-app)] bg-[var(--bg-surface)] p-5 transition duration-200 hover:border-emerald-500/40 hover:shadow-[0_22px_44px_-24px_rgba(0,0,0,.35)]"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${TONES[tone]}`}
        >
          <Icon size={20} />
        </span>

        <ArrowUpRight
          size={17}
          className="text-[var(--text-faint)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-400"
        />
      </div>

      <h3 className="mt-4 text-[15px] font-bold tracking-tight text-[var(--text-app)]">
        {title}
      </h3>

      <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
        {description}
      </p>
    </Link>
  );
}

function StatCell({ icon: Icon, label, value, loading, tone, link }) {
  const Wrapper = link ? Link : "div";
  const wrapperProps = link ? { to: link } : {};

  return (
    <Wrapper
      {...wrapperProps}
      className={`group flex items-center gap-3.5 bg-[var(--bg-surface)] px-5 py-4 transition ${
        link ? "hover:bg-[var(--bg-surface-hover)]" : ""
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${TONES[tone]}`}
      >
        <Icon size={19} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-[var(--text-muted)]">
          {label}
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          {loading ? (
            <Loader2 size={18} className="animate-spin text-emerald-400" />
          ) : (
            <p className="text-[22px] font-extrabold leading-none tracking-tight text-[var(--text-app)]">
              {Number(value || 0).toLocaleString("fr-FR")}
            </p>
          )}
        </div>
      </div>

      {link && (
        <ArrowUpRight
          size={16}
          className="shrink-0 text-[var(--text-faint)] transition group-hover:text-emerald-400"
        />
      )}
    </Wrapper>
  );
}