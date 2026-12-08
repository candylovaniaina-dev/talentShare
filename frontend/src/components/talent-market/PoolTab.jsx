import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Loader2, Building2, MapPin, Globe, Users, ArrowUpRight,
  Search, SlidersHorizontal, CheckCircle2, Clock3, AlertCircle,
  CalendarDays, TrendingUp, X, ChevronRight, PackageCheck,
  Handshake, BriefcaseBusiness, Eye, Pencil, ArrowUpDown,
} from "lucide-react";
import api from "../../services/api";
import PublishModal from "./PublishModal";
import OfferDetailModal from "./OfferDetailModal";
import CreateResourceOfferModal from "../publications/CreateResourceOfferModal";
import {
  Avatar, StateBadge, SkillChips, Empty, Skeleton, TempBadge,
  WaiterRow, ConfirmDialog, Tabs, Meter, Ring, StackBar, fmtDate, apiError,
  daysUntil, toDate, relDays, btnPrimary, btnGhost, btnAccent, inputCls,
  ModalFrame, glass,
} from "./ui";

/* ========================================================================== */
/* CONFIGURATION                                                              */
/* ========================================================================== */

const CONTRACT = {
  permanent: "CDI",
  fixed_term: "CDD",
  internship: "Stage",
  apprenticeship: "Alternance",
};

const FILTERS = [
  { id: "all", label: "Tous", test: () => true },
  { id: "listed", label: "Sur le marché", test: (e) => e.listing === "published" },
  { id: "unlisted", label: "Non publiés", test: (e) => e.listing !== "published" },
  {
    id: "available",
    label: "Disponibles",
    test: (e) => e.state === "available" && e.lendable && !e.inactive,
  },
  { id: "busy", label: "En mission", test: (e) => e.state !== "available" },
];

const LISTING = {
  published: {
    label: "Sur le marché",
    cls: "bg-[#16B8B1]/12 text-[#0B6F6B] ring-1 ring-[#16B8B1]/25 dark:bg-[#16B8B1]/10 dark:text-[#7CF0EA]",
  },
  draft: {
    label: "Brouillon",
    cls: "bg-[#0B3445]/[0.06] text-[#0B3445]/70 ring-1 ring-[#0B3445]/10 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
  },
  expired: {
    label: "Offre expirée",
    cls: "bg-rose-500/10 text-rose-700 ring-1 ring-rose-300/40 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
  },
  none: {
    label: "Non publié",
    cls: "bg-[#0B3445]/[0.05] text-[#0B3445]/55 ring-1 ring-[#0B3445]/10 dark:bg-white/5 dark:text-slate-400 dark:ring-white/10",
  },
};

const SORTS = {
  smart: "Priorité intelligente",
  name: "Nom",
  free: "Libres en premier",
};

const progress = (m) => {
  const s = toDate(m?.start_at);
  const en = toDate(m?.end_at);
  if (!s || !en || en <= s) return null;
  return Math.min(
    100,
    Math.max(0, Math.round(((Date.now() - s) / (en - s)) * 100))
  );
};

/** Complétude du profil, calculée uniquement à partir des données reçues */
const completeness = (e) => {
  const checks = [
    !!e.photo_url,
    !!e.position,
    (e.skills || []).length > 0,
    !!e.has_account,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

const act =
  "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 disabled:cursor-not-allowed disabled:opacity-50";

const actDark =
  `${act} bg-gradient-to-b from-[#12354F] to-[#0B1F33] text-white shadow-[0_8px_18px_-10px_rgba(11,31,51,.7)] hover:from-[#164563] hover:to-[#0F2B45] dark:from-[#2BD0C9] dark:to-[#16B8B1] dark:text-[#0B1F33]`;

const actLine =
  `${act} border border-white/90 bg-white/70 text-[#0B3445]/80 hover:border-[#16B8B1]/50 hover:bg-white hover:text-[#0B6F6B] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-[#16B8B1]/10 dark:hover:text-[#7CF0EA]`;

const actSoft =
  `${act} bg-[#16B8B1]/12 text-[#0B6F6B] hover:bg-[#16B8B1]/22 dark:bg-[#16B8B1]/10 dark:text-[#7CF0EA] dark:hover:bg-[#16B8B1]/20`;

const sectionTitle =
  "text-[15px] font-extrabold tracking-tight text-[#0B1F33] dark:text-white";

const surface = `rounded-3xl ${glass}`;

/* ========================================================================== */
/* PROFIL ENTREPRISE                                                          */
/* ========================================================================== */

function CompanyProfileModal({ id, onClose }) {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/companies/${id}`)
      .then((r) => setCompany(r.data))
      .catch(() => setCompany(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <ModalFrame icon={Building2} title="Chargement..." onClose={onClose}>
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-[#16B8B1]" size={26} />
        </div>
      </ModalFrame>
    );
  }

  if (!company) {
    return (
      <ModalFrame icon={Building2} title="Erreur" onClose={onClose}>
        <div className="p-10 text-center text-sm text-slate-500">
          Entreprise introuvable.
        </div>
      </ModalFrame>
    );
  }

  const logo = company.logo_url || company.logo_path;
  const location = [company.city, company.country].filter(Boolean).join(", ");

  const infoTile =
    "flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 p-3.5 dark:border-white/10 dark:bg-white/[0.03]";
  const infoIcon =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]";

  return (
    <ModalFrame
      icon={Building2}
      title={company.name}
      subtitle={company.industry || "Entreprise"}
      size="max-w-xl"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button onClick={onClose} className={btnGhost}>
            Fermer
          </button>
        </div>
      }
    >
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-[#C9F3F5]/70 to-white p-4 dark:from-[#16B8B1]/10 dark:to-white/[0.02]">
          <Avatar name={company.name} src={logo} size={68} square />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
              {company.name}
            </h2>
            <p className="mt-1 text-xs text-[#0B3445]/60 dark:text-slate-400">
              {company.description
                ? "Présentation de l'entreprise"
                : "Aucune description disponible"}
            </p>
          </div>
        </div>

        {company.description && (
          <div>
            <p className="mb-2 text-[13px] font-extrabold text-[#0B1F33] dark:text-white">
              À propos
            </p>
            <p className="whitespace-pre-line text-sm leading-7 text-[#0B3445]/75 dark:text-slate-300">
              {company.description}
            </p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {location && (
            <div className={infoTile}>
              <span className={infoIcon}>
                <MapPin size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
                  Localisation
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-[#0B1F33] dark:text-slate-100">
                  {location}
                </p>
              </div>
            </div>
          )}

          {company.website && (
            <a
              href={
                company.website.startsWith("http")
                  ? company.website
                  : `https://${company.website}`
              }
              target="_blank"
              rel="noreferrer"
              className={`${infoTile} transition hover:border-[#16B8B1]/50 hover:bg-white`}
            >
              <span className={infoIcon}>
                <Globe size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
                  Site web
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-[#0F9691] dark:text-[#7CF0EA]">
                  {company.website}
                </p>
              </div>
              <ArrowUpRight size={14} className="ml-auto shrink-0 text-slate-400" />
            </a>
          )}

          {company.size && (
            <div className={infoTile}>
              <span className={infoIcon}>
                <Users size={17} />
              </span>
              <div>
                <p className="text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
                  Taille
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#0B1F33] dark:text-slate-100">
                  {company.size} employés
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}

/* ========================================================================== */
/* COMPOSANT PRINCIPAL                                                        */
/* ========================================================================== */

export default function PoolTab({ companies = [], show, celebrate }) {
  const [companyId, setCompanyId] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("smart");
  const [selected, setSelected] = useState(new Set());
  const [publishing, setPublishing] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [open, setOpen] = useState(null);
  const [waiters, setWaiters] = useState({});
  const [companyProfileId, setCompanyProfileId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);

    api.get("/talent-market/pool", {
      params: companyId ? { company_id: companyId } : {},
    })
      .then((r) => setData(r.data))
      .catch((e) => {
        setData({ has_company: true, employees: [], summary: {} });
        show?.(apiError(e), "error");
      })
      .finally(() => setLoading(false));
  }, [companyId, show]);

  useEffect(() => {
    load();
    setSelected(new Set());
    setWaiters({});
    setOpen(null);
  }, [load]);

  const employees = data?.employees || [];

  const counts = useMemo(
    () => Object.fromEntries(
      FILTERS.map((f) => [f.id, employees.filter(f.test).length])
    ),
    [employees]
  );

  const insights = useMemo(() => {
    const ready = employees.filter(
      (e) =>
        e.publishable &&
        e.listing !== "published" &&
        e.state === "available"
    );

    const soon = employees.filter((e) => {
      if (e.state === "available" || !e.available_from) return false;
      const n = daysUntil(e.available_from);
      return n !== null && n >= 0 && n <= 30;
    });

    const pending = employees.reduce(
      (a, e) => a + (e.pending_proposals || 0),
      0
    );

    const waiting = employees.reduce(
      (a, e) => a + (e.waitlist_count || 0),
      0
    );

    const noSkills = employees.filter(
      (e) => e.publishable && !(e.skills || []).length
    );

    return { ready, soon, pending, waiting, noSkills };
  }, [employees]);

  const rows = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter) || FILTERS[0];
    const s = q.trim().toLowerCase();

    const list = employees.filter((e) =>
      f.test(e) &&
      (
        !s ||
        `${e.name} ${e.position || ""} ${e.email || ""} ${
          (e.skills || [])
            .map((k) => (typeof k === "string" ? k : k.name))
            .join(" ")
        }`
          .toLowerCase()
          .includes(s)
      )
    );

    const score = (e) =>
      (e.pending_proposals ? 100 : 0) +
      (e.waitlist_count ? 50 : 0) +
      (
        e.state === "available" &&
        e.listing !== "published" &&
        e.publishable
          ? 30
          : 0
      ) +
      (e.listing === "published" ? 10 : 0);

    return [...list].sort((a, b) => {
      if (sort === "name") {
        return (a.name || "").localeCompare(b.name || "", "fr");
      }

      if (sort === "free") {
        return (
          (a.state === "available" ? 0 : 1) -
          (b.state === "available" ? 0 : 1)
        );
      }

      return score(b) - score(a);
    });
  }, [employees, q, filter, sort]);

  const selectable = rows.filter((e) => e.publishable);
  const selectedEmployees = employees.filter(
    (e) => selected.has(e.employee_id)
  );

  const allChecked =
    selectable.length > 0 &&
    selectable.every((e) => selected.has(e.employee_id));

  const toggle = (id) => {
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleAll = () => {
    setSelected(
      allChecked
        ? new Set()
        : new Set(selectable.map((e) => e.employee_id))
    );
  };

  const unpublishIds = selectedEmployees
    .filter((e) => e.offer && e.listing !== "none")
    .map((e) => e.offer.id);

  const askUnpublish = () => {
    if (!unpublishIds.length) {
      return show?.(
        "Aucun des talents sélectionnés n'est sur le marché.",
        "error"
      );
    }

    setConfirm(true);
  };

  const unpublish = async () => {
    setBusy(true);

    try {
      await api.post("/talent-market/unpublish", {
        offer_ids: unpublishIds,
      });

      setConfirm(false);
      setSelected(new Set());
      load();

      celebrate?.(
        "Talents retirés du marché",
        `${unpublishIds.length} talent(s) ne sont plus visibles. Les entreprises en attente ont été prévenues.`
      );
    } catch (e) {
      setConfirm(false);
      show?.(apiError(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const onPublished = (res) => {
    setPublishing(null);
    setSelected(new Set());
    load();

    if (res.skipped?.length) {
      celebrate?.(
        "Certains talents n'ont pas été publiés",
        `${res.created + res.updated} talent(s) traité(s), ${res.skipped.length} ignoré(s) :`,
        {
          tone: "warning",
          details: res.skipped.map(
            (s) => `${s.name} : ${s.reason}`
          ),
        }
      );
    }
  };

  const toggleWaiters = async (e) => {
    if (open === e.employee_id) {
      return setOpen(null);
    }

    setOpen(e.employee_id);

    if (
      waiters[e.employee_id] &&
      waiters[e.employee_id] !== "loading"
    ) {
      return;
    }

    if (e.waiting_companies) {
      return setWaiters((w) => ({
        ...w,
        [e.employee_id]: e.waiting_companies,
      }));
    }

    if (!e.offer) return;

    setWaiters((w) => ({
      ...w,
      [e.employee_id]: "loading",
    }));

    try {
      const r = await api.get(`/talent-market/${e.offer.id}`);

      setWaiters((w) => ({
        ...w,
        [e.employee_id]:
          r.data.waiting_companies ||
          r.data.offer?.waiting_companies ||
          [],
      }));
    } catch {
      setWaiters((w) => ({
        ...w,
        [e.employee_id]: [],
      }));
    }
  };

  if (loading && !data) return <Skeleton />;

  if (data && !data.has_company) {
    return (
      <div className="font-['Plus_Jakarta_Sans',sans-serif]">
        <Empty
          title="Créez d'abord votre entreprise"
          text="Pour mettre vos salariés sur le marché, votre entreprise doit exister sur la plateforme."
        >
          <Link to="/company" className={btnPrimary}>
            Créer mon entreprise
          </Link>
        </Empty>
      </div>
    );
  }

  const s = data?.summary || {};
  const company = data?.company;
  const borrowed = data?.borrowed || [];

  const publishableTotal = employees.filter(
    (e) => e.publishable
  ).length;

  const valuation = publishableTotal
    ? Math.round(((s.listed || 0) / publishableTotal) * 100)
    : 0;

  /* ------------------------------------------------------------------------ */
  /* STATISTIQUES : répartition réelle de l'effectif                          */
  /* ------------------------------------------------------------------------ */

  const total = s.total || employees.length || 0;
  const share = (n) => (total ? Math.round(((n || 0) / total) * 100) : 0);

  const distribution = [
    {
      label: "Sur le marché",
      value: employees.filter((e) => e.listing === "published").length,
      cls: "bg-[#16B8B1]",
    },
    {
      label: "En mission",
      value: employees.filter(
        (e) => e.listing !== "published" && e.state !== "available"
      ).length,
      cls: "bg-amber-400",
    },
    {
      label: "Hors marché",
      value: employees.filter(
        (e) => e.listing !== "published" && e.state === "available"
      ).length,
      cls: "bg-[#0B3445]/25 dark:bg-white/30",
    },
  ];

  /* ------------------------------------------------------------------------ */
  /* ALERTES ET ACTIONS À FAIRE                                               */
  /* ------------------------------------------------------------------------ */

  const insightCards = [
    insights.ready.length > 0 && {
      key: "ready",
      tone: "teal",
      icon: PackageCheck,
      value: insights.ready.length,
      title:
        insights.ready.length > 1
          ? "talents prêts à être publiés"
          : "talent prêt à être publié",
      text:
        "Libres et sans offre active. L'annonce, la durée et le tarif sont préremplis avec vos réglages habituels.",
      action: (
        <button
          className={actDark}
          onClick={() =>
            setPublishing({
              list: insights.ready,
              startStep: 2,
            })
          }
        >
          Publication express
          <ArrowUpRight size={13} />
        </button>
      ),
    },

    insights.soon.length > 0 && {
      key: "soon",
      tone: "amber",
      icon: CalendarDays,
      value: insights.soon.length,
      title:
        insights.soon.length > 1
          ? "se libèrent d'ici 30 jours"
          : "se libère d'ici 30 jours",
      text:
        "Publiez à l'avance pour que les entreprises les réservent avant la fin de leur mission.",
      action: (
        <button
          className={actLine}
          onClick={() => setFilter("busy")}
        >
          Voir les talents
          <ChevronRight size={13} />
        </button>
      ),
    },

    insights.pending > 0 && {
      key: "pending",
      tone: "rose",
      icon: AlertCircle,
      value: insights.pending,
      title:
        insights.pending > 1
          ? "propositions à traiter"
          : "proposition à traiter",
      text:
        "Des entreprises attendent votre réponse. Répondre vite améliore votre réputation sur le marché.",
      action: (() => {
        const target = employees.find(
          (e) => e.pending_proposals > 0 && e.offer
        );

        return target ? (
          <Link
            to={`/resource-offers/${target.offer.id}?tab=proposals`}
            className={`${actLine} inline-flex`}
          >
            Ouvrir
            <ArrowUpRight size={13} />
          </Link>
        ) : null;
      })(),
    },

    insights.waiting > 0 && {
      key: "waiting",
      tone: "blue",
      icon: Users,
      value: insights.waiting,
      title:
        insights.waiting > 1
          ? "entreprises en attente"
          : "entreprise en attente",
      text:
        "Elles seront prévenues automatiquement dès qu'un de vos talents se libère.",
      action: null,
    },

    insights.noSkills.length > 0 && {
      key: "skills",
      tone: "slate",
      icon: AlertCircle,
      value: insights.noSkills.length,
      title:
        insights.noSkills.length > 1
          ? "talents sans compétences"
          : "talent sans compétences",
      text:
        "Les profils avec compétences reçoivent davantage de visites. Elles se renseignent à l'étape 2 de la publication.",
      action: null,
    },
  ].filter(Boolean);

  const toneCls = {
    teal: {
      icon: "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
      number: "text-[#0F9691] dark:text-[#7CF0EA]",
      bar: "bg-[#16B8B1]",
    },
    amber: {
      icon: "bg-amber-400/20 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
      number: "text-amber-700 dark:text-amber-300",
      bar: "bg-amber-400",
    },
    rose: {
      icon: "bg-rose-500/12 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
      number: "text-rose-700 dark:text-rose-300",
      bar: "bg-rose-400",
    },
    blue: {
      icon: "bg-sky-400/20 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
      number: "text-sky-700 dark:text-sky-300",
      bar: "bg-sky-500",
    },
    slate: {
      icon: "bg-[#0B3445]/[0.07] text-[#0B3445]/70 dark:bg-white/10 dark:text-slate-300",
      number: "text-[#0B3445] dark:text-slate-200",
      bar: "bg-slate-400",
    },
  };

  /* ======================================================================== */
  /* AFFICHAGE                                                                */
  /* ======================================================================== */

  const hasRail = insightCards.length > 0;

  return (
    <div
      className={`space-y-4 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B1F33] ${
        selected.size > 0 ? "pb-28" : "pb-6"
      }`}
    >
      {/* ===================== INDICATEURS ===================== */}
      <section
        aria-label="Indicateurs"
        className={`${surface} grid grid-cols-2 divide-[#0B3445]/[0.07] overflow-hidden lg:grid-cols-[1.35fr_1fr_1fr_1fr] lg:divide-x dark:divide-white/10`}
      >
        {/* Salariés + répartition */}
        <div className="col-span-2 space-y-3 p-4 sm:p-5 lg:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B3445]/[0.07] text-[#0B3445]/75 dark:bg-white/10 dark:text-slate-300">
                <Users size={18} strokeWidth={2} />
              </span>
              <div>
                <p className="text-[12px] font-bold text-[#0B3445]/70 dark:text-slate-300">
                  Salariés
                </p>
                <p className="text-[11px] text-[#0B3445]/50 dark:text-slate-400">
                  Effectif de l'entreprise
                </p>
              </div>
            </div>
            <p className="text-4xl font-extrabold leading-none tabular-nums tracking-tight text-[#0B1F33] dark:text-white">
              {s.total ?? "–"}
            </p>
          </div>

          <StackBar segments={distribution} />

          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {distribution.map((d) => (
              <li
                key={d.label}
                className="flex items-center gap-1.5 text-[11px] font-medium text-[#0B3445]/65 dark:text-slate-400"
              >
                <span className={`h-2 w-2 rounded-full ${d.cls}`} />
                {d.label}
                <strong className="tabular-nums text-[#0B1F33] dark:text-white">
                  {d.value}
                </strong>
              </li>
            ))}
          </ul>
        </div>

        {/* Sur le marché + anneau */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
          <div className="min-w-0">
            <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]">
              <TrendingUp size={17} strokeWidth={2.1} />
            </span>
            <p className="text-3xl font-extrabold leading-none tabular-nums tracking-tight text-[#0B1F33] dark:text-white">
              {s.listed ?? "–"}
            </p>
            <p className="mt-1.5 text-[12px] font-bold text-[#0B3445]/70 dark:text-slate-300">
              Sur le marché
            </p>
            <p className="text-[11px] text-[#0B3445]/50 dark:text-slate-400">
              CDI valorisés
            </p>
          </div>
          <Ring value={valuation} size={64} stroke={6} tone="teal">
            <span className="text-[13px] font-extrabold tabular-nums text-[#0B1F33] dark:text-white">
              {valuation}%
            </span>
          </Ring>
        </div>

        {/* Disponibles */}
        <div className="border-t border-[#0B3445]/[0.07] p-4 sm:p-5 lg:border-t-0 dark:border-white/10">
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={17} strokeWidth={2.1} />
            </span>
            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {share(s.available)}% de l'effectif
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold leading-none tabular-nums tracking-tight text-[#0B1F33] dark:text-white">
            {s.available ?? "–"}
          </p>
          <p className="mt-1.5 text-[12px] font-bold text-[#0B3445]/70 dark:text-slate-300">
            Disponibles à prêter
          </p>
          <Meter value={share(s.available)} tone="emerald" className="mt-2" />
        </div>

        {/* Prêtés */}
        <div className="border-t border-[#0B3445]/[0.07] p-4 sm:p-5 lg:border-t-0 dark:border-white/10">
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-700 dark:text-sky-300">
              <Handshake size={17} strokeWidth={2.1} />
            </span>
            <span className="rounded-full bg-sky-500/12 px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-sky-700 dark:text-sky-300">
              {share(s.lent)}% de l'effectif
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold leading-none tabular-nums tracking-tight text-[#0B1F33] dark:text-white">
            {s.lent ?? "–"}
          </p>
          <p className="mt-1.5 text-[12px] font-bold text-[#0B3445]/70 dark:text-slate-300">
            Prêtés en ce moment
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B3445]/[0.08] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-sky-300 transition-all duration-700"
              style={{ width: `${share(s.lent)}%` }}
            />
          </div>
        </div>
      </section>

      {/* ===================== CONTENU PRINCIPAL ===================== */}
      <div
        className={`grid items-start gap-4 ${
          hasRail ? "xl:grid-cols-[minmax(0,1fr)_340px]" : ""
        }`}
      >
        <div className="min-w-0 space-y-3">
          {/* BARRE D'OUTILS */}
          <section className={`${surface} space-y-3 p-3 sm:p-4`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]">
                <SlidersHorizontal size={15} />
              </span>

              <div>
                <h3 className="text-[14px] font-extrabold leading-none text-[#0B1F33] dark:text-white">
                  Gérer les talents
                </h3>
                <p className="mt-1 text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
                  {rows.length} résultat{rows.length > 1 ? "s" : ""}
                </p>
              </div>

              {/* Sélecteur d'entreprise */}
              {companies.length > 1 && (
                <label className="ml-auto flex w-full items-center gap-2 rounded-xl border border-white/90 bg-white/70 px-3 py-1.5 transition hover:border-[#16B8B1]/50 sm:w-auto dark:border-white/10 dark:bg-white/5">
                  <Building2 size={15} className="shrink-0 text-[#16B8B1]" />
                  <span className="sr-only">Changer d'entreprise</span>
                  <select
                    className="min-w-0 flex-1 bg-transparent text-xs font-bold text-[#0B1F33] outline-none sm:w-48 dark:text-slate-200 !border-0 !bg-transparent !p-0 focus:!shadow-none"
                    value={companyId || company?.id || ""}
                    onChange={(e) => setCompanyId(Number(e.target.value))}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
              <div className="min-w-0 xl:flex-1">
                <Tabs
                  value={filter}
                  onChange={setFilter}
                  tabs={FILTERS.map((f) => ({
                    id: f.id,
                    label: f.label,
                    count: counts[f.id],
                  }))}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row xl:shrink-0">
                <div className="group/search relative flex min-w-0 items-center rounded-xl border border-[#0B3445]/10 bg-white/80 transition focus-within:border-[#16B8B1] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#16B8B1]/15 sm:w-64 dark:border-white/10 dark:bg-white/5">
                  <Search
                    size={15}
                    className="pointer-events-none ml-3.5 shrink-0 text-slate-400"
                  />

                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Rechercher un talent..."
                    aria-label="Rechercher un talent"
                    className="min-w-0 flex-1 bg-transparent px-2.5 py-2.5 text-[13px] font-medium text-[#0B1F33] outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-white !border-0 !bg-transparent !shadow-none !rounded-none focus:!border-0 focus:!bg-transparent focus:!shadow-none"
                  />

                  {q && (
                    <button
                      type="button"
                      onClick={() => setQ("")}
                      className="mr-3 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
                      aria-label="Effacer la recherche"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="relative sm:w-52">
                  <ArrowUpDown
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    className={`${inputCls} pl-9`}
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Trier les talents"
                  >
                    {Object.entries(SORTS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* LISTE DES SALARIÉS */}
          {rows.length === 0 ? (
            <Empty
              title={
                employees.length
                  ? "Aucun résultat"
                  : "Aucun salarié dans votre entreprise"
              }
              text={
                employees.length
                  ? "Aucun talent ne correspond à votre recherche. Essayez de modifier vos filtres."
                  : "Ajoutez vos salariés depuis « Mon entreprise » pour pouvoir les proposer."
              }
            >
              {!employees.length && (
                <Link to="/company" className={btnGhost}>
                  Mon entreprise
                </Link>
              )}
            </Empty>
          ) : (
            <div className="space-y-3">
              {/* SÉLECTION GLOBALE */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-[#0B3445]/75 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded accent-[#16B8B1]"
                  />
                  Tout sélectionner
                  <span className="rounded-full bg-[#0B3445]/[0.07] px-2 py-0.5 text-[10px] font-bold text-[#0B3445]/60 dark:bg-white/10 dark:text-slate-300">
                    {selectable.length}
                  </span>
                </label>

                <span className="text-[11px] font-medium text-[#0B3445]/50 dark:text-slate-400">
                  {selectable.length} talent{selectable.length > 1 ? "s" : ""} publiable{selectable.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="ts-stagger grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {rows.map((e) => {
                  const lst = LISTING[e.listing] || LISTING.none;
                  const checked = selected.has(e.employee_id);
                  const noSkills =
                    e.publishable && !(e.skills || []).length;
                  const pct = completeness(e);
                  const freeIn =
                    e.state !== "available" && e.available_from
                      ? relDays(e.available_from)
                      : "";

                  const accent =
                    e.listing === "published"
                      ? "from-[#16B8B1] to-[#5EE0DA]"
                      : e.state === "available"
                        ? "from-[#5EE0DA] to-[#BDF4ED]"
                        : "from-amber-400 to-amber-200";

                  return (
                    <div key={e.employee_id} className="flex min-w-0 flex-col">
                      <article
                        className={`group relative flex flex-1 flex-col overflow-hidden rounded-[24px] border p-4 backdrop-blur-xl transition duration-200 ${
                          checked
                            ? "border-[#16B8B1] bg-white/90 shadow-[0_22px_48px_-26px_rgba(22,184,177,.7)] ring-4 ring-[#16B8B1]/15 dark:bg-[#12304A]/80"
                            : "border-white/80 bg-white/65 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_16px_38px_-28px_rgba(11,52,69,.4)] hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:bg-white/85 hover:shadow-[0_26px_50px_-26px_rgba(11,52,69,.45)] dark:border-white/10 dark:bg-[#0F2338]/60 dark:hover:bg-[#12304A]/70"
                        } ${e.inactive ? "opacity-60" : ""}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`}
                        />

                        {/* Case de sélection */}
                        <input
                          type="checkbox"
                          disabled={!e.publishable}
                          checked={checked}
                          onChange={() => toggle(e.employee_id)}
                          aria-label={`Sélectionner ${e.name}`}
                          title={
                            e.publishable
                              ? ""
                              : e.inactive
                                ? "Salarié inactif"
                                : "Seuls les salariés en CDI peuvent être mis sur le marché"
                          }
                          className={`absolute right-3.5 top-4 h-[18px] w-[18px] rounded accent-[#16B8B1] transition-opacity duration-150 focus:opacity-100 disabled:cursor-not-allowed ${
                            checked
                              ? "opacity-100"
                              : "opacity-100 md:opacity-0 md:group-hover:opacity-100"
                          }`}
                        />

                        {/* Identité */}
                        <div className="flex items-start gap-3 pr-7">
                          <div
                            className="relative shrink-0"
                            title={`Profil complété à ${pct} %`}
                          >
                            <Ring
                              value={pct}
                              size={62}
                              stroke={3}
                              tone={pct >= 75 ? "teal" : pct >= 50 ? "amber" : "rose"}
                            >
                              <Avatar
                                name={e.name}
                                src={e.photo_url}
                                size={50}
                              />
                            </Ring>

                            {e.state === "available" && e.has_account && (
                              <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#0F2338]" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-[15px] font-extrabold leading-tight text-[#0B1F33] dark:text-white">
                                {e.name}
                              </p>

                              {e.contract_type && (
                                <span className="rounded-md bg-[#0B3445]/[0.07] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B3445]/65 dark:bg-white/10 dark:text-slate-400">
                                  {CONTRACT[e.contract_type] || e.contract_type}
                                </span>
                              )}
                            </div>

                            <p className="mt-1 flex items-center gap-1.5 truncate text-xs font-medium text-[#0B3445]/70 dark:text-slate-300">
                              <BriefcaseBusiness size={12} className="shrink-0 text-[#0F9691]" />
                              <span className="truncate">
                                {e.position || "Poste non défini"}
                              </span>
                            </p>

                            {company?.name && (
                              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[#0B3445]/50 dark:text-slate-400">
                                <Building2 size={11} className="shrink-0" />
                                <span className="truncate">{company.name}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Compétences */}
                        <div className="mt-3.5 min-h-[28px]">
                          {noSkills ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                              <AlertCircle size={11} />
                              Aucune compétence renseignée
                            </span>
                          ) : (
                            <SkillChips skills={e.skills} max={3} />
                          )}
                        </div>

                        {/* Statuts */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${lst.cls}`}>
                            {lst.label}
                          </span>

                          {e.has_account ? (
                            e.state === "reserved" && e.reserved_by ? (
                              <button
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  if (e.reserved_by_id) {
                                    setCompanyProfileId(e.reserved_by_id);
                                  }
                                }}
                                className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full bg-sky-400/15 px-2.5 py-1 text-[11px] font-semibold text-sky-800 transition hover:bg-sky-400/25 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
                                title={`Voir le profil de ${e.reserved_by}`}
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                                <span className="truncate">
                                  Réservé par {e.reserved_by}
                                </span>
                                <ArrowUpRight size={11} className="shrink-0" />
                              </button>
                            ) : (
                              <StateBadge
                                state={e.state}
                                availableFrom={e.available_from}
                                indefinite={e.indefinite}
                                compact
                              />
                            )
                          ) : (
                            <span className="rounded-full bg-[#0B3445]/[0.06] px-2.5 py-1 text-[11px] font-semibold text-[#0B3445]/55 dark:bg-white/10 dark:text-slate-400">
                              Sans compte
                            </span>
                          )}

                          {e.waitlist_count > 0 && (
                            <button
                              onClick={(ev) => {
                                ev.stopPropagation();
                                toggleWaiters(e);
                              }}
                              aria-expanded={open === e.employee_id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-violet-400/15 px-2.5 py-1 text-[11px] font-semibold text-violet-700 transition hover:bg-violet-400/25 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20"
                            >
                              <Users size={11} />
                              {e.waitlist_count} en attente
                            </button>
                          )}

                          {e.pending_proposals > 0 && e.offer && (
                            <Link
                              to={`/resource-offers/${e.offer.id}?tab=proposals`}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-800 transition hover:bg-amber-400/30 dark:bg-amber-500/10 dark:text-amber-300"
                            >
                              <AlertCircle size={11} />
                              {e.pending_proposals} proposition{e.pending_proposals > 1 ? "s" : ""} à traiter
                            </Link>
                          )}
                        </div>

                        {/* Disponibilité / mobilité */}
                        {(freeIn || e.indefinite) && e.state !== "available" && (
                          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#0B3445]/60 dark:text-slate-400">
                            <CalendarDays size={12} className="shrink-0 text-amber-600" />
                            {e.indefinite
                              ? "Mission de durée indéterminée"
                              : `Libre ${freeIn}, le ${fmtDate(e.available_from)}`}
                          </p>
                        )}

                        {/* Pied : complétude + actions */}
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#0B3445]/[0.07] pt-3 dark:border-white/10" style={{ marginTop: "auto" }}>
                          <div className="mt-3 w-full sm:mt-0 sm:w-24">
                            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[#0B3445]/50 dark:text-slate-400">
                              <span>Profil</span>
                              <span className="tabular-nums">{pct}%</span>
                            </div>
                            <Meter
                              value={pct}
                              tone={pct >= 75 ? "teal" : pct >= 50 ? "amber" : "amber"}
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 transition duration-200 focus-within:translate-y-0 focus-within:opacity-100 lg:translate-y-1 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                            {e.offer && (
                              <button
                                onClick={() => setViewer(e.offer.id)}
                                className={actDark}
                              >
                                <Eye size={13} />
                                Voir l'offre
                              </button>
                            )}

                            {e.offer && (
                              <button
                                onClick={() => setEditor({ offerId: e.offer.id })}
                                className={actLine}
                              >
                                <Pencil size={12} />
                                Personnaliser
                              </button>
                            )}

                            {e.publishable && e.listing !== "published" && (
                              <button
                                onClick={() =>
                                  setPublishing({ list: [e], startStep: 0 })
                                }
                                className={actSoft}
                              >
                                <PackageCheck size={13} />
                                Publier
                              </button>
                            )}
                          </div>
                        </div>
                      </article>

                      {/* ENTREPRISES EN ATTENTE */}
                      {open === e.employee_id && (
                        <div className="animate-modalContent mx-3 -mt-1 rounded-b-3xl border border-t-0 border-violet-300/40 bg-violet-400/[0.08] p-4 backdrop-blur dark:border-violet-500/20 dark:bg-violet-500/[0.05]">
                          <div className="mb-3 flex items-center gap-2">
                            <Users size={14} className="text-violet-600 dark:text-violet-300" />
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                              Entreprises qui attendent {e.name}
                            </p>
                          </div>

                          {waiters[e.employee_id] === "loading" ||
                          waiters[e.employee_id] === undefined ? (
                            <p className="flex items-center gap-2 text-xs text-slate-500">
                              <Loader2 size={13} className="animate-spin" />
                              Chargement…
                            </p>
                          ) : waiters[e.employee_id].length ? (
                            <div className="grid gap-2">
                              {waiters[e.employee_id].map((w, i) => (
                                <WaiterRow
                                  key={w.company_id || i}
                                  w={w}
                                  index={i}
                                />
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Aucun détail disponible.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ===================== À FAIRE MAINTENANT ===================== */}
        {hasRail && (
          <aside
            aria-label="À faire maintenant"
            className="order-first space-y-3 xl:sticky xl:top-[104px] xl:order-none"
          >
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <h3 className={sectionTitle}>À faire maintenant</h3>
                <p className="mt-0.5 text-[12px] text-[#0B3445]/55 dark:text-slate-400">
                  Les actions qui méritent votre attention
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-[#16B8B1]/15 px-3 py-1 text-[11px] font-bold text-[#0B6F6B] dark:text-[#7CF0EA]">
                {insightCards.length} signal{insightCards.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="ts-stagger grid gap-2.5 md:grid-cols-2 xl:grid-cols-1">
              {insightCards.map((c) => {
                const Icon = c.icon;
                const tone = toneCls[c.tone];

                return (
                  <article
                    key={c.key}
                    className={`${surface} group relative flex gap-3 overflow-hidden p-3.5 pl-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white/85`}
                  >
                    <span className={`absolute inset-y-0 left-0 w-1 ${tone.bar}`} />

                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tone.icon}`}>
                      <Icon size={17} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold leading-5 text-[#0B1F33] dark:text-white">
                        <span className={`mr-1.5 text-xl tabular-nums ${tone.number}`}>
                          {c.value}
                        </span>
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-[1.55] text-[#0B3445]/60 dark:text-slate-400">
                        {c.text}
                      </p>
                      {c.action && <div className="mt-2.5">{c.action}</div>}
                    </div>
                  </article>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* ===================== TALENTS EMPRUNTÉS ===================== */}
      {borrowed.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-400/20 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
              <Handshake size={18} />
            </div>

            <div>
              <h3 className={sectionTitle}>
                Talents que vous empruntez
              </h3>
              <p className="text-[12px] text-[#0B3445]/55 dark:text-slate-400">
                Des collaborateurs accueillis temporairement dans votre entreprise
              </p>
            </div>
          </div>

          <div className="ts-stagger grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {borrowed.map((b) => {
              const p = progress(b);

              return (
                <article
                  key={b.id}
                  className={`${surface} p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white/85`}
                >
                  <div className="flex items-center gap-3.5">
                    <Avatar
                      name={b.talent?.name}
                      src={b.talent?.avatar_url}
                      size={48}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">
                          {b.talent?.name}
                        </p>
                        <TempBadge />
                      </div>

                      <p className="mt-0.5 truncate text-xs text-[#0B3445]/60 dark:text-slate-400">
                        {b.talent?.headline || b.title}
                      </p>
                    </div>
                  </div>

                  {p != null && (
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#0B3445]/50">
                          Progression de la mission
                        </span>
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
                          {p}%
                        </span>
                      </div>
                      <Meter value={p} tone="violet" />
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B3445]/[0.07] pt-3 text-[11px] text-[#0B3445]/55 dark:border-white/[0.07] dark:text-slate-400">
                    <span>
                      {b.lender ? `Venant de ${b.lender}` : "Talent partagé"}
                    </span>

                    {b.end_at && (
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock3 size={11} />
                        Retour {relDays(b.end_at) || fmtDate(b.end_at)}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================== BARRE D'ACTIONS GROUPÉES (flottante) ===================== */}
      {selected.size > 0 && (
        <div
          role="toolbar"
          aria-label="Actions groupées"
          className="animate-modalContent fixed bottom-[92px] left-1/2 z-30 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-[22px] border border-white/80 bg-white/85 px-3 py-2.5 shadow-[0_30px_70px_-20px_rgba(11,52,69,.5),inset_0_1px_0_rgba(255,255,255,.95)] backdrop-blur-2xl sm:gap-3 md:bottom-6 md:left-[calc(50%+46px)] lg:left-[calc(50%+56px)] dark:border-white/10 dark:bg-[#0F2338]/90"
        >
          <div className="flex items-center gap-2.5 pl-1">
            <div className="flex -space-x-2">
              {selectedEmployees.slice(0, 3).map((e) => (
                <Avatar
                  key={e.employee_id}
                  name={e.name}
                  src={e.photo_url}
                  size={26}
                />
              ))}
            </div>

            <span className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F33] dark:text-white">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-1.5 text-[11px] font-extrabold text-[#06303A]">
                {selected.size}
              </span>
              sélectionné{selected.size > 1 ? "s" : ""}
            </span>
          </div>

          <span className="hidden h-6 w-px bg-[#0B3445]/10 sm:block dark:bg-white/10" />

          <button
            onClick={() => setSelected(new Set())}
            className="rounded-xl px-2.5 py-2 text-xs font-bold text-[#0B3445]/60 transition hover:bg-[#0B3445]/[0.06] hover:text-[#0B1F33] dark:hover:bg-white/10 dark:hover:text-white"
          >
            Annuler
          </button>

          <button
            disabled={busy}
            onClick={askUnpublish}
            className={`${actLine} !px-3.5 !py-2 !text-xs`}
          >
            Retirer du marché
          </button>

          <button
            onClick={() =>
              setPublishing({
                list: selectedEmployees,
                startStep: 0,
              })
            }
            className={`${btnAccent} !rounded-xl !px-4 !py-2 !text-xs`}
          >
            <PackageCheck size={14} />
            Mettre sur le marché
          </button>
        </div>
      )}

      {/* MODALE DE PUBLICATION */}
      {publishing && company && (
        <PublishModal
          company={company}
          employees={publishing.list}
          startStep={publishing.startStep}
          onClose={() => setPublishing(null)}
          onDone={onPublished}
        />
      )}

      {/* DÉTAIL DE L'OFFRE */}
      {viewer && (
        <OfferDetailModal
          offerId={viewer}
          onClose={() => setViewer(null)}
          onEdit={() => {
            setEditor({ offerId: viewer });
            setViewer(null);
          }}
        />
      )}

      {/* MODIFICATION DE L'OFFRE */}
      {editor && (
        <CreateResourceOfferModal
          offerId={editor.offerId}
          onClose={() => setEditor(null)}
          onSuccess={() => {
            setEditor(null);
            load();
            celebrate?.(
              "Offre enregistrée",
              "Vos modifications sont en ligne sur le marché des talents."
            );
          }}
        />
      )}

      {/* CONFIRMATION DE RETRAIT */}
      {confirm && (
        <ConfirmDialog
          danger
          busy={busy}
          title="Retirer du marché ?"
          text={`${unpublishIds.length} talent(s) seront retirés. Les entreprises en attente seront prévenues.`}
          confirmLabel="Retirer"
          onConfirm={unpublish}
          onCancel={() => setConfirm(false)}
        />
      )}

      {/* PROFIL DE L'ENTREPRISE RÉSERVATAIRE */}
      {companyProfileId && (
        <CompanyProfileModal
          id={companyProfileId}
          onClose={() => setCompanyProfileId(null)}
        />
      )}
    </div>
  );
}