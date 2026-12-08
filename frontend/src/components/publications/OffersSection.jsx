import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Users, MapPin, CalendarDays, Laptop, Pencil, Trash2, FileText,
  Building2, Clock, Banknote, GraduationCap, RotateCcw, ShieldCheck, Timer,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import CreateResourceOfferModal from "./CreateResourceOfferModal";
import CreateJobOfferModal from "./CreateJobOfferModal";
import { asArray, fmtDate, timestamp, initials, ConfirmDialog } from "./PublicationsUI";
import {
  PubStyle, Btn, IconTile, StatusPill, TypeBadge, Chip, Toolbar,
  SearchBox, FilterPills, SortSelect, ViewSwitch, ResultCount, Lifecycle,
  Skeleton, Empty, SuccessOverlay, DetailModal, HeaderBadge, InfoTile,
  MetricStrip, PriceBlock, grad, TEAL, fmtAmount, daysLeft,
} from "./PublicationsKit";

const OFFER_TYPES = {
  internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD",
  permanent: "Recrutement permanent", first_job: "Recrutement permanent",
  junior_mission: "Mission junior", freelance: "Freelance", student_project: "Projet étudiant",
};

/* Couleur et icône propres à chaque type de contrat — nuances turquoise / bleu pétrole / navy */
const TYPE_STYLE = {
  internship: { icon: GraduationCap, from: "#36CFC9", to: "#0F9691" },
  apprenticeship: { icon: RotateCcw, from: "#16B8B1", to: "#0E7180" },
  fixed_term: { icon: CalendarDays, from: "#3B8FB5", to: "#0E7180" },
  permanent: { icon: ShieldCheck, from: "#17405F", to: "#102D43" },
  first_job: { icon: ShieldCheck, from: "#17405F", to: "#102D43" },
};
const typeStyle = (t) => TYPE_STYLE[t] || { icon: FileText, ...TEAL };

const MISSION_TYPES = {
  full_time: "Temps plein", part_time: "Temps partiel",
  freelance: "Freelance", mission: "Mission", loan: "Mise à disposition",
};

const JOB_STATUS = {
  draft: { label: "Brouillon", tone: "slate" },
  published: { label: "Publiée", tone: "teal" },
  closed: { label: "Clôturée", tone: "slate" },
  expired: { label: "Expirée", tone: "slate" },
};

const RESOURCE_STATUS = {
  ...JOB_STATUS,
  mission_pending: { label: "Mission en attente", tone: "navy" },
  mission_planned: { label: "Mission acceptée", tone: "navy" },
  mission_active: { label: "Mission en cours", tone: "teal" },
};

const LIFECYCLE = [
  { id: "draft", label: "Brouillon" }, { id: "published", label: "Publiée" },
  { id: "mission_pending", label: "En attente" }, { id: "mission_planned", label: "Acceptée" },
  { id: "mission_active", label: "En cours" },
];

const statusGroup = (o) => {
  const k = o.__type === "job" ? o.status : o.display_status || o.status;
  if (k === "published") return "published";
  if (k === "draft") return "draft";
  if (String(k).startsWith("mission_")) return "mission";
  return "closed";
};

const STATUS_FILTERS = [
  { id: "all", label: "Tous" }, { id: "published", label: "Publiées" },
  { id: "draft", label: "Brouillons" }, { id: "mission", label: "Missions" },
  { id: "closed", label: "Clôturées" },
];

const SORT_OPTIONS = [
  { id: "recent", label: "Plus récentes" }, { id: "title", label: "Titre (A–Z)" },
];

const salaryParts = (min, max) => {
  if (min && max) return { value: `${fmtAmount(min)} – ${fmtAmount(max)}`, unit: "Ar/mois" };
  if (min) return { value: `Dès ${fmtAmount(min)}`, unit: "Ar/mois" };
  if (max) return { value: `Jusqu'à ${fmtAmount(max)}`, unit: "Ar/mois" };
  return null;
};

const salaryRange = (min, max) => {
  const p = salaryParts(min, max);
  return p ? `${p.value} ${p.unit}` : null;
};

const logoUrl = (company) => {
  const raw = company?.logo_url || company?.logo_path;
  if (!raw) return null;
  return raw.startsWith("http") ? raw : `http://localhost:8001/storage/${raw.replace(/^storage\//, "")}`;
};

export default function OffersSection({ mode = "jobs", onStats }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCompany = user?.role === "company";
  const isJobs = mode === "jobs";

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("list");
  const [offers, setOffers] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editOfferId, setEditOfferId] = useState(null);
  const [pending, setPending] = useState(null);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!isCompany) { setCompany(null); return; }
    api.get("/companies/me").then((r) => setCompany(r.data)).catch(() => setCompany(null));
  }, [isCompany]);

  const load = useCallback(() => {
    setLoading(true);
    let request;
    if (isJobs) request = api.get(isCompany ? "/job-offers/my" : "/job-offers");
    else if (isCompany) request = api.get("/resource-offers/my");
    else request = Promise.resolve({ data: [] });

    request
      .then((r) => asArray(r.data))
      .catch(() => [])
      .then((list) => setOffers(list.map((o) => ({ ...o, __type: isJobs ? "job" : "resource" }))))
      .finally(() => setLoading(false));
  }, [isCompany, isJobs]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!onStats) return;
    onStats({
      total: offers.length,
      published: offers.filter((o) => statusGroup(o) === "published").length,
      drafts: offers.filter((o) => statusGroup(o) === "draft").length,
      applications: offers.reduce((s, o) => s + (Number(o.applications_count) || 0), 0),
      missions: offers.filter((o) => statusGroup(o) === "mission").length,
    });
  }, [offers, onStats]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = offers.filter((o) => {
      if (statusFilter !== "all" && statusGroup(o) !== statusFilter) return false;
      if (!q) return true;
      return [o.title, o.description, o.city, o.location_city, o.company?.name, o.profile?.user?.name]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
    return list.sort((a, b) =>
      sort === "title"
        ? String(a.title).localeCompare(String(b.title), "fr")
        : timestamp(b) - timestamp(a) || b.id - a.id
    );
  }, [offers, statusFilter, query, sort]);

  const counts = useMemo(() => {
    const c = { all: offers.length, published: 0, draft: 0, mission: 0, closed: 0 };
    offers.forEach((o) => { c[statusGroup(o)] += 1; });
    return c;
  }, [offers]);

  const confirmDelete = async () => {
    const { id } = pending;
    await api.delete(isJobs ? `/job-offers/${id}` : `/resource-offers/${id}`);
    setPending(null);
    load();
  };

  // Redirection vers le vivier pour les ressources
  const openCreate = () => {
    if (!isJobs) {
      navigate("/resource-offers/browse?tab=pool");
      return;
    }
    setEditOfferId(null);
    setShowModal(true);
  };

  const openEdit = (id) => { setEditOfferId(id); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditOfferId(null); };

  const handleSuccess = () => {
    const wasEdit = Boolean(editOfferId);
    closeModal();
    load();
    setSuccess(
      isJobs
        ? { title: "Offre publiée", text: "Votre offre de recrutement est en ligne : les talents peuvent désormais postuler." }
        : wasEdit
        ? { title: "Offre mise à jour", text: "Les modifications de votre ressource partagée ont bien été enregistrées." }
        : { title: "Offre enregistrée", text: "Votre ressource partagée a bien été enregistrée." }
    );
  };

  const hasActiveFilters = query || statusFilter !== "all";
  const resetFilters = () => { setQuery(""); setStatusFilter("all"); };
  const statusOptions = (isJobs ? STATUS_FILTERS.filter((s) => s.id !== "mission") : STATUS_FILTERS)
    .map((s) => ({ ...s, count: counts[s.id] }));

  const canCreate = false;
  const createLabel = isJobs ? "Publier une offre" : "Gérer mon vivier";

  return (
    <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <PubStyle />

      {/* Barre d'outils */}
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder={isJobs ? "Rechercher un recrutement…" : "Rechercher une ressource…"} />
        <div className="min-w-0 xl:flex-1">
          <FilterPills options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ResultCount shown={filtered.length} total={offers.length} />
          <SortSelect value={sort} onChange={setSort} options={SORT_OPTIONS} label="Trier" />
          <ViewSwitch value={view} onChange={setView} />
        </div>
      </Toolbar>

      {loading ? (
        <Skeleton count={3} />
      ) : filtered.length === 0 ? (
        hasActiveFilters ? (
          <Empty icon={FileText} title="Aucun résultat" text="Modifiez vos critères ou réinitialisez les filtres.">
            <Btn variant="secondary" size="md" onClick={resetFilters}>Réinitialiser les filtres</Btn>
          </Empty>
        ) : (
          <Empty
            icon={isJobs ? FileText : Users}
            title={isJobs ? "Aucune offre de recrutement" : "Aucune ressource partagée"}
            text={isJobs
              ? "Publiez un stage, une alternance ou un recrutement permanent : les talents pourront postuler."
              : "Proposez un de vos salariés disponibles aux autres entreprises du réseau."}
          >
            {canCreate && (
              <Btn variant="primary" size="md" icon={Plus} onClick={openCreate}>{createLabel}</Btn>
            )}
          </Empty>
        )
      ) : (
        <div className={view === "grid" ? "grid gap-4 md:grid-cols-2 2xl:grid-cols-3" : "space-y-3.5"}>
          {filtered.map((offer, i) =>
            isJobs ? (
              <JobOfferCard key={`job-${offer.id}`} index={i} offer={offer} grid={view === "grid"} isCompany={isCompany} onOpen={() => setSelectedOffer(offer)} onDelete={() => setPending({ id: offer.id, title: offer.title })} />
            ) : (
              <ResourceOfferCard key={`res-${offer.id}`} index={i} offer={offer} grid={view === "grid"} onOpen={() => setSelectedOffer(offer)} onDelete={() => setPending({ id: offer.id, title: offer.title })} onEdit={openEdit} />
            )
          )}
        </div>
      )}

      {showModal && isJobs && company && (
        <CreateJobOfferModal company={company} onClose={closeModal} onSuccess={handleSuccess} />
      )}
      {showModal && !isJobs && (
        <CreateResourceOfferModal offerId={editOfferId} onClose={closeModal} onSuccess={handleSuccess} />
      )}
      {pending && (
        <ConfirmDialog
          title="Supprimer cette publication ?"
          message={`« ${pending.title} » sera définitivement supprimée. Cette action est irréversible.`}
          fallbackError="Impossible de supprimer cette publication."
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      )}
      {selectedOffer && <OfferDetailModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />}
      {success && <SuccessOverlay title={success.title} text={success.text} onClose={() => setSuccess(null)} />}
    </div>
  );
}

/* ============================================
   Panneau de détail
============================================ */
function OfferDetailModal({ offer, onClose }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isJob = offer.__type === "job";
  const statusKeyValue = isJob ? offer.status : offer.display_status || offer.status;
  const statusCfg = (isJob ? JOB_STATUS : RESOURCE_STATUS)[statusKeyValue];
  const typeLabel = isJob ? OFFER_TYPES[offer.offer_type] || offer.offer_type : MISSION_TYPES[offer.mission_type] || offer.mission_type;
  const logo = logoUrl(offer.company);
  const accent = isJob ? typeStyle(offer.offer_type) : TEAL;
  const salary = salaryRange(offer.salary_min, offer.salary_max);
  const left = daysLeft(offer.application_deadline);

  const infoItems = [];

  if (isJob && offer.duration_text) {
    infoItems.push({ label: "Durée du contrat", value: offer.duration_text, icon: Clock, tone: "violet" });
  }
  if (offer.city || offer.location_city) {
    infoItems.push({ label: "Localisation", value: offer.city || offer.location_city, icon: MapPin, tone: "teal" });
  }
  if (isJob && salary) {
    infoItems.push({ label: "Rémunération", value: salary, icon: Banknote, tone: "teal" });
  } else if (!isJob && offer.daily_rate) {
    infoItems.push({ label: "Tarif", value: `${fmtAmount(offer.daily_rate)} € / jour`, icon: Banknote, tone: "teal" });
  }
  if (!isJob && offer.start_at && offer.end_at) {
    infoItems.push({ label: "Période", value: `${fmtDate(offer.start_at)} – ${fmtDate(offer.end_at)}`, icon: CalendarDays, tone: "blue" });
  }
  if (isJob && offer.application_deadline) {
    infoItems.push({
      label: "Date limite",
      value: left !== null && left >= 0 && left <= 7 ? `${fmtDate(offer.application_deadline)} · J-${left}` : fmtDate(offer.application_deadline),
      icon: CalendarDays,
      tone: left !== null && left <= 7 ? "amber" : "blue",
    });
  }
  if (offer.remote) {
    infoItems.push({ label: "Mode de travail", value: "Télétravail possible", icon: Laptop, tone: "navy" });
  }
  if (isJob && typeof offer.applications_count === "number") {
    infoItems.push({ label: "Candidatures", value: offer.applications_count, icon: Users, tone: "violet" });
  }

  return (
    <DetailModal
      onClose={onClose}
      accent={accent}
      logo={
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-md ring-1 ring-slate-200/60">
          {logo ? (
            <img src={logo} alt={offer.company?.name} className="h-full w-full object-contain" />
          ) : (
            <span className="text-xl font-extrabold text-[#102D43]">{offer.company?.name?.charAt(0) || "E"}</span>
          )}
        </div>
      }
      eyebrow={offer.company?.name || "Entreprise"}
      title={offer.title}
      badges={
        <>
          <HeaderBadge dot tone={statusKeyValue === "published" ? "live" : "plain"}>{statusCfg?.label || statusKeyValue}</HeaderBadge>
          {typeLabel && <HeaderBadge>{typeLabel}</HeaderBadge>}
        </>
      }
      footer={
        <>
          <span className="text-xs font-medium text-slate-400">{offer.created_at ? `Créée le ${fmtDate(offer.created_at)}` : ""}</span>
          <Btn variant="secondary" size="md" onClick={onClose}>Fermer</Btn>
        </>
      }
    >
      {infoItems.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {infoItems.map((item) => (
            <InfoTile key={item.label} icon={item.icon} label={item.label} tone={item.tone}>{item.value}</InfoTile>
          ))}
        </div>
      )}

      <h4 className="mb-2.5 text-sm font-extrabold text-[#102D43] dark:text-white">Description complète</h4>
      <div className="rounded-2xl border border-white/90 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5">
        <p className={`whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300 ${isExpanded ? "" : "line-clamp-4"}`}>
          {offer.description || "Aucune description fournie."}
        </p>

        {offer.description && offer.description.length > 150 && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-3 text-sm font-bold text-[#0F9691] hover:underline dark:text-[#5EE0DA]"
          >
            {isExpanded ? "Voir moins" : "Voir plus"}
          </button>
        )}
      </div>
    </DetailModal>
  );
}

/* ============================================
   Cartes
============================================ */
const stopClick = (e) => e.stopPropagation();
const openOnKey = (onOpen) => (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } };

const cardCls =
  "pub-card pub-rise group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25";

const delayStyle = (i) => ({ animationDelay: `${Math.min(i, 8) * 50}ms` });

const asideCls = (grid) =>
  `flex cursor-default flex-col justify-center gap-4 border-t border-[#102D43]/[.07] bg-white/45 p-5 dark:border-white/10 dark:bg-white/[.03] ${grid ? "" : "lg:border-l lg:border-t-0"}`;

/* Offre de recrutement :
   gauche = contrat, entreprise, description, lieu/durée ; droite = rémunération, échéance, candidatures */
function JobOfferCard({ offer, grid, isCompany, onDelete, onOpen, index }) {
  const count = offer.applications_count || 0;
  const salary = salaryParts(offer.salary_min, offer.salary_max);
  const ts = typeStyle(offer.offer_type);
  const left = daysLeft(offer.application_deadline);
  const status = JOB_STATUS[offer.status] || { label: offer.status, tone: "slate" };
  const logo = logoUrl(offer.company);

  const deadlineTone = left === null ? "text-[#102D43] dark:text-white" : left < 0 ? "text-rose-600" : left <= 7 ? "text-amber-600" : "text-[#102D43] dark:text-white";
  const deadlineText = left !== null && left < 0
    ? "Délai dépassé"
    : left === 0
    ? "Dernier jour"
    : left !== null && left <= 7
    ? `Plus que ${left} j`
    : fmtDate(offer.application_deadline);

  const hasAside = Boolean(salary || offer.application_deadline || isCompany);

  return (
    <article onClick={onOpen} role="button" tabIndex={0} onKeyDown={openOnKey(onOpen)} className={cardCls} style={delayStyle(index)}>
      <span className="absolute inset-y-0 left-0 w-1 opacity-70" style={{ background: grad(ts) }} />

      <div className={grid || !hasAside ? "flex flex-1 flex-col" : "grid flex-1 lg:grid-cols-[minmax(0,1fr)_300px]"}>
        <div className="flex min-w-0 items-start gap-4 p-5 pl-6">
          <IconTile icon={ts.icon} accent={ts} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={status.tone} label={status.label} live={offer.status === "published"} />
              <TypeBadge accent={ts} icon={ts.icon}>{OFFER_TYPES[offer.offer_type] || offer.offer_type}</TypeBadge>
            </div>

            <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#102D43] transition-colors group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#5EE0DA]">
              {offer.title}
            </h3>
            {offer.company && (
              <p className="mt-1.5 inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-slate-200/70">
                  {logo ? <img src={logo} alt="" className="h-full w-full object-contain" /> : <Building2 size={12} className="text-slate-400" />}
                </span>
                {offer.company.name}
              </p>
            )}
            {offer.description && <p className="mt-2.5 line-clamp-2 text-[13px] leading-6 text-slate-600 dark:text-slate-400">{offer.description}</p>}

            {(offer.city || offer.remote || offer.duration_text) && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {offer.city && <Chip icon={MapPin}>{offer.city}</Chip>}
                {offer.duration_text && <Chip icon={Clock}>{offer.duration_text}</Chip>}
                {offer.remote && <Chip icon={Laptop}>Télétravail</Chip>}
              </div>
            )}
          </div>
        </div>

        {hasAside && (
          <div className={asideCls(grid)} onClick={stopClick}>
            <PriceBlock label="Rémunération" value={salary?.value} unit={salary?.unit} />

            {offer.application_deadline && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Date limite</p>
                <p className={`mt-1 inline-flex items-center gap-1.5 text-sm font-bold ${deadlineTone}`}>
                  {left !== null && left <= 7 ? <Timer size={14} /> : <CalendarDays size={14} className="text-slate-400" />}
                  {left !== null && left >= 0 && left <= 7 ? `${deadlineText} · ${fmtDate(offer.application_deadline)}` : deadlineText}
                </p>
              </div>
            )}

            {isCompany && (
              <MetricStrip
                items={[{
                  label: `Candidature${count > 1 ? "s" : ""} reçue${count > 1 ? "s" : ""}`,
                  value: count,
                  accent: count > 0,
                  to: `/job-offers/${offer.id}/applications`,
                  ariaLabel: "Voir les candidatures",
                }]}
              />
            )}
          </div>
        )}
      </div>

      {isCompany && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#102D43]/[.07] bg-white/50 px-4 py-2.5 dark:border-white/10 dark:bg-white/5" onClick={stopClick}>
          <div className="flex items-center gap-3">
            <Btn to={`/job-offers/${offer.id}/applications`} variant={count > 0 ? "soft" : "ghost"} icon={Users}>
              Voir les candidatures
              {count > 0 && <span className="rounded-full bg-[#2CC4BE] px-1.5 py-px text-[10px] font-extrabold text-[#062B33]">{count}</span>}
            </Btn>
            {offer.created_at && <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">Créée le {fmtDate(offer.created_at)}</span>}
          </div>
          <Btn variant="danger" icon={Trash2} onClick={onDelete} aria-label="Supprimer cette offre">Supprimer</Btn>
        </div>
      )}
    </article>
  );
}

/* Ressource partagée :
   gauche = talent, mission, période, lieu ; droite = tarif ; pied = progression du cycle de vie */
function ResourceOfferCard({ offer, grid, onDelete, onEdit, onOpen, index }) {
  const displayKey = offer.display_status || offer.status;
  const step = LIFECYCLE.findIndex((s) => s.id === displayKey);
  const name = offer.profile?.user?.name;
  const status = RESOURCE_STATUS[displayKey] || { label: displayKey, tone: "slate" };
  const hasAside = Boolean(offer.daily_rate);

  return (
    <article onClick={onOpen} role="button" tabIndex={0} onKeyDown={openOnKey(onOpen)} className={cardCls} style={delayStyle(index)}>
      <div className={grid || !hasAside ? "flex flex-1 flex-col" : "grid flex-1 lg:grid-cols-[minmax(0,1fr)_240px]"}>
        <div className="flex min-w-0 items-start gap-4 p-5">
          {name ? (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#36CFC9] to-[#0E7180] text-sm font-extrabold text-white shadow-md shadow-[#0E7180]/25">
              {initials(name)}
            </span>
          ) : (
            <IconTile icon={Users} accent={{ from: "#36CFC9", to: "#0E7180" }} />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={status.tone} label={status.label} live={displayKey === "published" || displayKey === "mission_active"} />
              <TypeBadge accent={TEAL}>Ressource partagée</TypeBadge>
              {offer.mission_type && <span className="text-xs font-semibold text-slate-500">{MISSION_TYPES[offer.mission_type] || offer.mission_type}</span>}
            </div>

            <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#102D43] transition-colors group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#5EE0DA]">
              {offer.title}
            </h3>
            {name && (
              <p className="mt-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                {name}{offer.profile.headline && <span className="font-normal text-slate-400"> · {offer.profile.headline}</span>}
              </p>
            )}
            {offer.description && <p className="mt-2.5 line-clamp-2 text-[13px] leading-6 text-slate-600 dark:text-slate-400">{offer.description}</p>}

            {(offer.start_at || offer.location_city) && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {offer.start_at && offer.end_at && <Chip icon={CalendarDays}>{fmtDate(offer.start_at)} – {fmtDate(offer.end_at)}</Chip>}
                {offer.location_city && <Chip icon={MapPin}>{offer.location_city}</Chip>}
              </div>
            )}
          </div>
        </div>

        {hasAside && (
          <div className={asideCls(grid)} onClick={stopClick}>
            <PriceBlock label="Tarif" value={`${offer.daily_rate} €`} unit="par jour" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#102D43]/[.07] bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/5" onClick={stopClick}>
        <div className="min-w-[220px] flex-1" title="Progression">
          {step >= 0 ? <Lifecycle steps={LIFECYCLE} current={step} /> : null}
        </div>
        <div className="flex items-center gap-1.5">
          <Btn variant="ghost" icon={Pencil} onClick={() => onEdit(offer.id)}>Modifier</Btn>
          <Btn variant="danger" icon={Trash2} onClick={onDelete} aria-label="Supprimer cette ressource">Supprimer</Btn>
        </div>
      </div>
    </article>
  );
}