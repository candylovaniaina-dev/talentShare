import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock, Eye, Check, X, Loader2, FileText, Building2, UserCheck, Video,
  Plus, RefreshCw, Search, CalendarDays, ArrowUpRight, Inbox, FolderOpen,
  MapPin, ChevronRight, Calendar, Send,
} from "lucide-react";

import AppShell from "../../components/layout/AppShell";
import api from "../../services/api";

/* ============================================
   Design tokens — Premium Floating Glass
============================================ */
const PANEL =
  "rounded-[28px] border border-white bg-gradient-to-b from-white/90 to-white/60 shadow-[0_1px_0_#fff_inset,0_28px_60px_-36px_rgba(16,45,67,.35)] backdrop-blur-2xl dark:border-white/10 dark:from-white/10 dark:to-white/5";
const BTN =
  "bg-[#2CC4BE] text-[#062B33] shadow-sm shadow-[#16B8B1]/30 transition hover:bg-[#22B3AD] active:scale-[0.98]";
const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-1";
const iconBtn =
  "inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-slate-500 ring-1 ring-[#102D43]/[.08] transition hover:bg-white hover:text-[#0F9691] hover:ring-[#16B8B1]/40 disabled:opacity-50 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";

const alpha = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

/* ============================================
   Configuration
============================================ */
const ORDER = ["sent", "viewed", "shortlisted", "interview", "accepted", "rejected"];
const STEPS = ["sent", "viewed", "shortlisted", "interview", "accepted"];

const STATUS = {
  sent: { label: "Envoyée", plural: "Envoyées", icon: Clock, step: 1, accent: "#8A9BB4", ink: "#4F6179" },
  viewed: { label: "Consultée", plural: "Consultées", icon: Eye, step: 2, accent: "#4DB3E6", ink: "#1B78AB" },
  shortlisted: { label: "Présélectionnée", plural: "Présélectionnées", icon: UserCheck, step: 3, accent: "#2CC4BE", ink: "#0B8680" },
  interview: { label: "Entretien", plural: "Entretiens", icon: Video, step: 4, accent: "#7C8CF0", ink: "#4856C9" },
  accepted: { label: "Acceptée", plural: "Acceptées", icon: Check, step: 5, accent: "#1FB58A", ink: "#0C7F5E" },
  rejected: { label: "Refusée", plural: "Refusées", icon: X, step: 0, accent: "#E58C9C", ink: "#B8475D" },
};

const FILTERS = [{ key: "all", label: "Toutes" }, ...ORDER.map((k) => ({ key: k, label: STATUS[k].plural }))];

const TONES = [
  "from-[#36CFC9] to-[#0F9691]",
  "from-[#3B8FB5] to-[#0E7180]",
  "from-[#5EE0DA] to-[#16B8B1]",
  "from-[#16B8B1] to-[#0E7180]",
  "from-[#0F9691] to-[#17405F]",
  "from-[#7FB6E8] to-[#3B8FB5]",
];
const toneOf = (s = "") => TONES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];

const CSS = `
@keyframes ma-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
.ma-rise { animation: ma-rise .45s cubic-bezier(.22,1,.36,1) both }
@media (prefers-reduced-motion: reduce) { .ma-rise { animation: none } }
`;

/* ============================================
   Utilitaires
============================================ */
const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (v) => {
  const d = toDate(v);
  if (!d) return "Date inconnue";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
};

const fmtInterview = (v) => {
  const d = toDate(v);
  if (!d) return "";
  const day = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${day} à ${time}`;
};

const getInitials = (name) =>
  (name || "?").trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

const getCompanyName = (a) => a?.job_offer?.company?.name || a?.job_offer?.company_name || "";
const getOfferTitle = (a) => a?.job_offer?.title || "Offre supprimée";
const getPortfolioSlug = (p) => p?.public_slug || p?.slug || p?.profile_data?.public_slug || "";

/*
 * Convertit un chemin de fichier en URL.
 * Les URL absolues sont conservées, les chemins relatifs sont résolus
 * à partir de la base de l'API.
 */
function getDocumentUrl(path) {
  if (!path || typeof path !== "string") return "";
  const value = path.trim();
  if (!value) return "";
  if (/^(https?:|blob:|data:)/i.test(value)) return value;

  const base = api.defaults?.baseURL || window.location.origin;
  const cleanBase = base.replace(/\/+$/, "").replace(/\/api\/?$/i, "");
  const cleanPath = value.replace(/^\/+/, "");

  return cleanPath.startsWith("storage/")
    ? `${cleanBase}/${cleanPath}`
    : `${cleanBase}/storage/${cleanPath}`;
}

/* ============================================
   Composants
============================================ */
function StatusPill({ status }) {
  const cfg = STATUS[status] || STATUS.sent;
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
      style={{ background: alpha(cfg.accent, 0.16), color: cfg.ink }}
    >
      <Icon size={12} strokeWidth={2.6} /> {cfg.label}
    </span>
  );
}

/* Indicateur du bandeau de synthèse */
function Kpi({ icon: Icon, accent, ink, label, value }) {
  return (
    <div className="flex items-center gap-3.5 px-5 py-4">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
        style={{ background: alpha(accent, 0.18), color: ink }}
      >
        <Icon size={17} strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-none tabular-nums text-[#102D43] dark:text-white">{value}</p>
        <p className="mt-1.5 truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

/* Suivi par étapes */
function Tracker({ status }) {
  const current = STATUS[status]?.step || 1;

  if (status === "rejected") {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20">
        <X size={15} className="shrink-0" />
        Cette entreprise n’a pas retenu votre candidature.
      </div>
    );
  }

  return (
    <ol className="flex" aria-label={`Étape actuelle : ${STATUS[status]?.label || "Envoyée"}`}>
      {STEPS.map((s, i) => {
        const st = STATUS[s];
        const done = st.step <= current;
        const isCurrent = s === status;
        const Icon = st.icon;

        return (
          <li key={s} className="min-w-0 flex-1">
            <div className="flex items-center">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition"
                style={
                  done
                    ? { background: st.accent, color: "#fff", boxShadow: isCurrent ? `0 0 0 4px ${alpha(st.accent, 0.25)}` : "none" }
                    : { background: "rgba(16,45,67,.06)", color: "#94A3B8" }
                }
              >
                <Icon size={13} strokeWidth={2.5} />
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className="mx-1 h-0.5 flex-1 rounded"
                  style={{ background: st.step < current ? STATUS[STEPS[i + 1]].accent : "rgba(16,45,67,.08)" }}
                />
              )}
            </div>
            <p
              className={`mt-1.5 hidden truncate pr-1 text-[11px] sm:block ${
                isCurrent ? "font-bold text-[#102D43] dark:text-white" : "font-medium text-slate-400"
              }`}
            >
              {st.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function DocLink({ href, icon: Icon, children, external = true }) {
  const cls = `inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-2.5 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-[#102D43]/[.08] transition hover:bg-[#16B8B1]/10 hover:text-[#0F9691] hover:ring-[#16B8B1]/30 dark:bg-white/5 dark:text-slate-300 ${focusRing}`;
  const content = (
    <>
      <Icon size={13} /> {children} <ArrowUpRight size={11} className="text-slate-400" />
    </>
  );

  if (!external) {
    return (
      <Link to={href} onClick={(e) => e.stopPropagation()} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={cls}>
      {content}
    </a>
  );
}

function ApplicationCard({ application, index }) {
  const company = getCompanyName(application);
  const title = getOfferTitle(application);
  const offer = application?.job_offer || {};
  const portfolio = application?.portfolio;
  const slug = getPortfolioSlug(portfolio);
  const cfg = STATUS[application.status] || STATUS.sent;
  const cvUrl = getDocumentUrl(
    application?.cv_url || application?.cv_path || application?.cv?.url || application?.cv?.path || ""
  );
  const interview = application.status === "interview" ? toDate(application.interview_at) : null;

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className="ma-rise group relative overflow-hidden rounded-[26px] border border-white bg-white/80 p-5 shadow-[0_1px_0_#fff_inset,0_18px_44px_-30px_rgba(16,45,67,.4)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_56px_-30px_rgba(16,45,67,.45)] dark:border-white/10 dark:bg-white/[.06] sm:p-6"
    >
      <span className="absolute inset-y-4 left-0 w-[3px] rounded-r-full" style={{ background: cfg.accent }} />

      <div className="flex items-start gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${toneOf(company || title)} text-sm font-extrabold text-white`}
          aria-hidden="true"
        >
          {getInitials(company || title)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <Link
                to={`/applications/${application.id}`}
                className={`break-words rounded text-base font-extrabold tracking-tight text-[#102D43] transition hover:text-[#0F9691] dark:text-white sm:text-[17px] ${focusRing}`}
              >
                {title}
              </Link>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                {company && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 size={13} className="text-slate-400" /> {company}
                  </span>
                )}
                {offer.city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400" /> {offer.city}
                  </span>
                )}
                {offer.employment_type && <span>{offer.employment_type}</span>}
              </p>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <StatusPill status={application.status} />
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-400">
                <CalendarDays size={12} /> {formatDate(application.created_at)}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <Tracker status={application.status} />
          </div>

          {interview && (
            <div
              className="mt-4 flex items-center gap-3 rounded-2xl px-4 py-3"
              style={{ background: alpha(STATUS.interview.accent, 0.12) }}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm" style={{ color: STATUS.interview.ink }}>
                <Calendar size={16} />
              </span>
              <p className="text-[13px] capitalize text-[#102D43] dark:text-slate-200">
                Entretien le <strong className="font-extrabold">{fmtInterview(application.interview_at)}</strong>
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#102D43]/[.06] pt-4 dark:border-white/10">
            {portfolio &&
              (slug ? (
                <DocLink href={`/portfolio/${encodeURIComponent(slug)}`} icon={FolderOpen} external={false}>
                  Portfolio
                </DocLink>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/60 px-2.5 py-1.5 text-xs text-slate-500">
                  <FolderOpen size={13} /> Portfolio joint
                </span>
              ))}

            {cvUrl ? (
              <DocLink href={cvUrl} icon={FileText}>
                CV
              </DocLink>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/60 px-2.5 py-1.5 text-xs text-slate-400">
                <FileText size={13} /> CV non disponible
              </span>
            )}

            <Link
              to={`/applications/${application.id}`}
              className={`ml-auto inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-bold ${BTN} ${focusRing}`}
            >
              Voir le détail <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

/* Prochain entretien (carte latérale) */
function NextInterviewCard({ application }) {
  if (!application) return null;
  const accent = STATUS.interview.accent;
  return (
    <Link
      to={`/applications/${application.id}`}
      className={`ma-rise group relative block overflow-hidden ${PANEL} p-5 transition hover:-translate-y-0.5 ${focusRing}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full blur-3xl" style={{ background: alpha(accent, 0.3) }} />
      <div className="relative flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: alpha(accent, 0.18), color: STATUS.interview.ink }}>
          <Video size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Prochain entretien</p>
          <p className="mt-1 text-sm font-extrabold capitalize leading-5 text-[#102D43] dark:text-white">{fmtInterview(application.interview_at)}</p>
          <p className="mt-1 truncate text-xs font-medium text-slate-500">
            {getOfferTitle(application)}
            {getCompanyName(application) ? ` · ${getCompanyName(application)}` : ""}
          </p>
        </div>
        <ChevronRight size={18} className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
      </div>
    </Link>
  );
}

/* Répartition par statut (carte latérale) */
function Breakdown({ counts, filter, onPick }) {
  const items = ORDER.filter((s) => (counts[s] || 0) > 0);
  if (!items.length) return null;
  return (
    <section className={`${PANEL} p-5`} aria-label="Répartition par statut">
      <p className="text-xs font-bold text-slate-500">Répartition</p>
      <ul className="mt-3.5 space-y-1.5">
        {items.map((s) => {
          const cfg = STATUS[s];
          const Icon = cfg.icon;
          const pct = counts.total ? Math.round((counts[s] / counts.total) * 100) : 0;
          const active = filter === s;
          return (
            <li key={s}>
              <button
                type="button"
                onClick={() => onPick(active ? "all" : s)}
                aria-pressed={active}
                className={`w-full rounded-2xl px-3 py-2.5 text-left transition ${focusRing} ${active ? "bg-white shadow-sm" : "hover:bg-white/60"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#102D43] dark:text-slate-100">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ background: alpha(cfg.accent, 0.2), color: cfg.ink }}>
                      <Icon size={12} strokeWidth={2.6} />
                    </span>
                    {cfg.plural}
                  </span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: cfg.ink }}>{counts[s]}</span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full" style={{ background: alpha(cfg.accent, 0.15) }}>
                  <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: cfg.accent }} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function EmptyState({ filter, search }) {
  const hasSearch = search.trim().length > 0;
  const byStatus = filter !== "all";

  let title = "Vous n’avez pas encore postulé";
  let text = "Parcourez les offres disponibles et envoyez votre première candidature.";
  if (hasSearch) {
    title = "Aucun résultat";
    text = "Essayez un autre mot-clé ou vérifiez l’orthographe.";
  } else if (byStatus) {
    title = "Aucune candidature dans cette catégorie";
    text = "Les candidatures qui ont ce statut apparaîtront ici.";
  }

  return (
    <div className={`${PANEL} flex flex-col items-center px-6 py-12 text-center`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0F9691]">
        {hasSearch ? <Search size={20} /> : <Inbox size={20} />}
      </span>
      <h3 className="mt-3.5 text-sm font-extrabold text-[#102D43] dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-5 text-slate-500 dark:text-slate-400">{text}</p>
      {!hasSearch && !byStatus && (
        <Link
          to="/opportunites"
          className={`mt-5 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13px] font-bold ${BTN} ${focusRing}`}
        >
          <Plus size={15} /> Explorer les offres
        </Link>
      )}
    </div>
  );
}

function Ambience() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 -z-10 h-[520px] overflow-hidden">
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
        <div className="h-24 animate-pulse rounded-[28px] bg-white/60" />
        <div className="h-20 animate-pulse rounded-[28px] bg-white/60" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-[26px] bg-white/60" />
            ))}
          </div>
          <div className="hidden h-64 animate-pulse rounded-[28px] bg-white/60 xl:block" />
        </div>
        <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-400">
          <Loader2 size={16} className="animate-spin text-[#16B8B1]" /> Chargement de vos candidatures…
        </div>
      </div>
    </AppShell>
  );
}

/* ============================================
   Page
============================================ */
export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [appsRes, statsRes] = await Promise.all([
        api.get("/applications"),
        api.get("/applications/stats"),
      ]);

      const appData = appsRes?.data;
      setApplications(Array.isArray(appData) ? appData : Array.isArray(appData?.data) ? appData.data : []);
      setStats(statsRes?.data || null);
    } catch (err) {
      console.error("Erreur lors du chargement des candidatures :", err);
      setError(
        err?.response?.data?.message ||
          "Impossible de charger les candidatures. Vérifiez votre connexion et réessayez."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Synchro : on recharge quand l'onglet reprend le focus
    const onFocus = () => load(true);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  // Les chiffres de l'API priment (la liste peut être paginée)
  const counts = useMemo(() => {
    const result = { total: stats?.total ?? applications.length };
    ORDER.forEach((s) => {
      result[s] = stats?.[s] ?? applications.filter((a) => a.status === s).length;
    });
    return result;
  }, [stats, applications]);

  const nextInterview = useMemo(() => {
    const now = Date.now();
    return applications
      .filter((a) => a.status === "interview" && toDate(a.interview_at) && toDate(a.interview_at).getTime() >= now)
      .sort((a, b) => toDate(a.interview_at) - toDate(b.interview_at))[0];
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const matchesStatus = filter === "all" || a.status === filter;
      const haystack = [getOfferTitle(a), getCompanyName(a), a?.job_offer?.city || "", a?.job_offer?.employment_type || ""]
        .join(" ")
        .toLowerCase();
      return matchesStatus && (!q || haystack.includes(q));
    });
  }, [applications, filter, search]);

  // Seuls les statuts qui ont au moins une candidature sont proposés (+ le filtre actif)
  const visibleFilters = useMemo(
    () => FILTERS.filter((f) => f.key === "all" || f.key === filter || (counts[f.key] || 0) > 0),
    [counts, filter]
  );

  if (loading) return <LoadingState />;

  const inProgress = counts.sent + counts.viewed + counts.shortlisted;

  return (
    <AppShell>
      <style>{CSS}</style>
      <div className="relative isolate w-full space-y-4 bg-transparent py-2 font-['Plus_Jakarta_Sans',sans-serif]">
        <Ambience />

        {/* ============ EN-TÊTE + SYNTHÈSE ============ */}
        <header className={`${PANEL} ma-rise overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="ts-eyebrow">Espace candidat</p>
              <h1 className="mt-0.5 text-[26px] font-extrabold leading-tight tracking-tight text-[#102D43] dark:text-white sm:text-[30px]">
                Mes candidatures
              </h1>
              <p className="mt-1 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                Suivez chaque candidature, de l’envoi à la décision de l’entreprise.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => load(true)}
                disabled={refreshing}
                title="Actualiser"
                aria-label="Actualiser les candidatures"
                className={`${iconBtn} ${focusRing}`}
              >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              </button>
              <Link
                to="/opportunites"
                className={`inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-[13px] font-bold ${BTN} ${focusRing}`}
              >
                <Plus size={15} /> Explorer les offres
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-[#102D43]/[.06] border-t border-[#102D43]/[.06] lg:grid-cols-4 lg:divide-y-0">
            <Kpi icon={Send} accent="#4DB3E6" ink="#1B78AB" label="Candidatures envoyées" value={counts.total} />
            <Kpi icon={Clock} accent="#2CC4BE" ink="#0B8680" label="En cours d’étude" value={inProgress} />
            <Kpi icon={Video} accent="#7C8CF0" ink="#4856C9" label="Entretiens" value={counts.interview} />
            <Kpi icon={Check} accent="#1FB58A" ink="#0C7F5E" label="Acceptées" value={counts.accepted} />
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl bg-rose-50/90 p-4 ring-1 ring-rose-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <X size={18} />
              </span>
              <div>
                <p className="text-sm font-extrabold text-rose-800">Le chargement a échoué</p>
                <p className="mt-0.5 text-sm text-rose-700">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100 disabled:opacity-60"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Réessayer
            </button>
          </div>
        )}

        {/* Prochain entretien (mobile / tablette) */}
        {nextInterview && (
          <div className="xl:hidden">
            <NextInterviewCard application={nextInterview} />
          </div>
        )}

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* ============ COLONNE PRINCIPALE ============ */}
          <div className="min-w-0 space-y-4">
            {/* Filtres + recherche */}
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-1 rounded-2xl bg-white/60 p-1 ring-1 ring-white/80 backdrop-blur-xl" role="tablist" aria-label="Filtrer par statut">
                {visibleFilters.map((item) => {
                  const count = item.key === "all" ? counts.total : counts[item.key] || 0;
                  const active = filter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(item.key)}
                      className={`inline-flex h-8 items-center gap-2 rounded-xl px-3 text-xs font-bold transition ${focusRing} ${
                        active ? "bg-white text-[#102D43] shadow-sm" : "text-slate-500 hover:text-[#102D43]"
                      }`}
                    >
                      {item.label}
                      <span
                        className={`rounded-full px-1.5 text-[10.5px] tabular-nums ${
                          active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-[#102D43]/[.06] text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="relative block w-full lg:w-72">
                <span className="sr-only">Rechercher une candidature</span>
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher une offre ou une entreprise"
                  className="h-10 w-full rounded-2xl border border-white bg-white/70 pl-10 pr-3 text-[13px] font-medium text-slate-800 outline-none backdrop-blur-xl transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15"
                />
              </label>
            </div>

            {(filter !== "all" || search) && (
              <div className="flex items-center justify-between gap-3 px-1">
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  <span className="font-extrabold text-[#102D43] dark:text-white">{filtered.length}</span> résultat
                  {filtered.length > 1 ? "s" : ""}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilter("all");
                    setSearch("");
                  }}
                  className="text-xs font-bold text-[#0F9691] transition hover:underline"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}

            {/* Liste */}
            {filtered.length === 0 ? (
              <EmptyState filter={filter} search={search} />
            ) : (
              <div className="space-y-3">
                {filtered.map((application, index) => (
                  <ApplicationCard key={application.id} application={application} index={index} />
                ))}
              </div>
            )}
          </div>

          {/* ============ COLONNE LATÉRALE ============ */}
          <aside className="hidden space-y-4 xl:sticky xl:top-24 xl:block">
            <NextInterviewCard application={nextInterview} />
            <Breakdown counts={counts} filter={filter} onPick={setFilter} />
          </aside>
        </div>
      </div>
    </AppShell>
  );
}