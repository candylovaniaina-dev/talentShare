import React, { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Heart, MapPin, Trash2, Banknote, Timer, CalendarDays, SearchX, Laptop, CheckCircle2,
} from "lucide-react";
import JobOfferDetail from "./JobOfferDetail";
import {
  ExplorerStyles, Pagination, Toast, daysSince, daysUntil, formatDate,
  formatRelativeDate, hasValue, useToast,
} from "../components/explorer/ExplorerKit";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import {
  PostingCard, IconAction, ResultsWrap, ResultsHeader, CardSkeleton, ConfirmModal, typeStyle,
} from "../components/explorer/ExplorerCards";
import { PubStyle, Empty } from "../components/publications/PublicationsKit";
import { useSavedOffersSync } from "../hooks/useSavedOffersSync";

const OFFER_TYPES = {
  internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD",
  permanent: "Recrutement permanent", first_job: "Recrutement permanent",
  junior_mission: "Mission junior", freelance: "Freelance", student_project: "Projet étudiant",
};
// 12 = divisible par 2, 3 et 4 colonnes : plus de dernière ligne orpheline
const ITEMS_PER_PAGE = 12;

// Libellés du statut de candidature (identiques au pipeline recruteur)
const APPLICATION_LABELS = {
  sent: "Candidature envoyée",
  viewed: "Candidature consultée",
  shortlisted: "Présélectionné(e)",
  interview: "Entretien prévu",
  accepted: "Candidature acceptée",
  rejected: "Candidature refusée",
};

const asList = (res) => {
  const raw = res?.data?.data ?? res?.data;
  return Array.isArray(raw) ? raw : [];
};

const formatSalary = (min, max, rawCurrency = "Ar") => {
  const currency = rawCurrency === "MGA" ? "Ar" : rawCurrency;
  const hasMin = hasValue(min);
  const hasMax = hasValue(max);
  if (!hasMin && !hasMax) return null;
  const fmt = (value) => new Intl.NumberFormat("fr-FR").format(value);
  if (hasMin && hasMax) return `${fmt(min)} – ${fmt(max)} ${currency} / mois`;
  if (hasMin) return `Dès ${fmt(min)} ${currency} / mois`;
  return `Jusqu'à ${fmt(max)} ${currency} / mois`;
};
const getCompanyName = (offer) => offer.company?.name || offer.company_name || "Entreprise partenaire";
const parseCriteria = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { const p = JSON.parse(value || "[]"); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};
const skillLabel = (s) => (typeof s === "string" ? s : s?.name || s?.label || "");

const formatDuration = (offer) => {
  if (offer?.duration_text) {
    const text = String(offer.duration_text).trim();
    return /^\d+$/.test(text) ? `${text} mois` : text;
  }
  if (offer?.duration_value && offer?.duration_unit) {
    const v = Number(offer.duration_value);
    const u = String(offer.duration_unit).toLowerCase();
    if (["day", "days", "jour", "jours"].includes(u)) return `${v} jour${v > 1 ? "s" : ""}`;
    if (["month", "months", "mois"].includes(u)) return `${v} mois`;
    if (["year", "years", "an", "ans"].includes(u)) return `${v} an${v > 1 ? "s" : ""}`;
  }
  return null;
};

const deadlineProgress = (created, deadline) => {
  if (!created || !deadline) return null;
  const s = new Date(created).getTime();
  const e = new Date(deadline).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  if (e <= s) return 100;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - s) / (e - s))) * 100);
};

export default function JobOffers({
  embedded = false,
  sharedSearch = "",
  externalView = "grid",
  externalSort = "recent",
  refreshKey = 0,
  externalCitySearch = "",
  externalOnlyRemote = false,
  externalOnlyPaid = false,
  externalShowSavedOnly = false,
  onCountChange
}) {
  const Shell = embedded ? React.Fragment : AppShell;
  const ContentTag = embedded ? "div" : "main";
  const { user } = useAuth();
  const isCompany = user?.role === "company";

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [toast, flash, closeToast] = useToast();
  const [pendingDelete, setPendingDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [savedOffers, toggleSaved] = useSavedOffersSync(user?.id);
  // { [job_offer_id]: statut de ma candidature }
  const [appliedMap, setAppliedMap] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/job-offers");
      setOffers(asList(res));
    } catch {
      setOffers([]);
      flash("Erreur de chargement.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [refreshKey]);

  // Mes candidatures : permet d'afficher « Candidature envoyée » directement sur la carte
  const loadApplied = useCallback(async () => {
    if (!user || isCompany) { setAppliedMap({}); return; }
    try {
      const res = await api.get("/applications");
      const map = {};
      asList(res).forEach((a) => {
        if (a.job_offer_id) map[String(a.job_offer_id)] = a.status || "sent";
      });
      setAppliedMap(map);
    } catch {
      /* silencieux : la carte reste simplement sans badge */
    }
  }, [user?.id, isCompany]);

  useEffect(() => {
    loadApplied();
    const onFocus = () => loadApplied();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadApplied, refreshKey]);

  const myOffers = useMemo(() => offers, [offers]);

  const filteredOffers = useMemo(() => {
    const query = sharedSearch.trim().toLowerCase();
    const cityQuery = externalCitySearch.trim().toLowerCase();

    const result = myOffers.filter((offer) => {
      const companyName = getCompanyName(offer);
      const matchesSearch = !query || [offer.title, offer.description, companyName, offer.city, offer.country].filter(Boolean).some((v) => String(v).toLowerCase().includes(query));
      const matchesCity = !cityQuery || [offer.city, offer.country].filter(Boolean).some((v) => String(v).toLowerCase().includes(cityQuery));
      const matchesRemote = !externalOnlyRemote || Boolean(offer.remote);
      const matchesPaid = !externalOnlyPaid || hasValue(offer.salary_min) || hasValue(offer.salary_max);
      const matchesSaved = !externalShowSavedOnly || savedOffers.includes(offer.id);
      return matchesSearch && matchesCity && matchesRemote && matchesPaid && matchesSaved;
    });

    if (externalSort === "title") result.sort((a, b) => (a.title || "").localeCompare(b.title || "", "fr"));
    else if (externalSort === "deadline") result.sort((a, b) => (!a.application_deadline ? 1 : !b.application_deadline ? -1 : new Date(a.application_deadline) - new Date(b.application_deadline)));
    else result.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

    return result;
  }, [myOffers, sharedSearch, externalCitySearch, externalOnlyRemote, externalOnlyPaid, externalShowSavedOnly, externalSort, savedOffers]);

  useEffect(() => { onCountChange?.(loading ? 0 : filteredOffers.length); }, [filteredOffers.length, loading, onCountChange]);
  useEffect(() => { setCurrentPage(1); }, [sharedSearch, externalCitySearch, externalOnlyRemote, externalOnlyPaid, externalShowSavedOnly, externalSort]);

  const totalPages = Math.max(1, Math.ceil(filteredOffers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOffers = useMemo(() => filteredOffers.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE), [filteredOffers, safePage]);

  const confirmDelete = async () => {
    const id = pendingDelete.id;
    try {
      await api.delete(`/job-offers/${id}`);
      setPendingDelete(null);
      flash("Offre supprimée.");
      await load();
    } catch (err) {
      setPendingDelete(null);
      flash("Suppression impossible.", "error");
    }
  };

  // Synchro : à la fermeture du détail (une candidature a pu être envoyée), on rafraîchit
  const closeDetail = () => {
    setSelectedOfferId(null);
    loadApplied();
  };

  const count = filteredOffers.length;

  return (
    <Shell>
      {!embedded && <ExplorerStyles />}
      <JakartaStyle />
      <PubStyle />
      <ContentTag className={`${JAKARTA} bg-transparent text-[#102D43] dark:text-slate-200`}>
        <div className={`w-full max-w-none ${embedded ? "" : "px-4 py-6 sm:px-6 lg:px-8"}`}>

          <ResultsHeader loading={loading} count={count} noun="offre" />

          {loading && <CardSkeleton view={externalView} />}
          {!loading && paginatedOffers.length === 0 && (
            <Empty icon={SearchX} title="Aucun résultat" text="Essayez d'autres mots-clés ou retirez certains filtres." />
          )}
          {!loading && paginatedOffers.length > 0 && (
            <ResultsWrap view={externalView}>
              {paginatedOffers.map((offer, index) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  view={externalView}
                  index={index}
                  isCompany={isCompany}
                  applicationStatus={appliedMap[String(offer.id)] || null}
                  saved={savedOffers.includes(offer.id)}
                  onToggleSaved={() => toggleSaved(offer.id)}
                  onDelete={() => setPendingDelete({ id: offer.id, title: offer.title })}
                  onOpen={() => setSelectedOfferId(offer.id)}
                />
              ))}
            </ResultsWrap>
          )}
          {!loading && <div className="mt-8"><Pagination page={safePage} totalPages={totalPages} onChange={setCurrentPage} label="Pagination" /></div>}
        </div>

        {/* Notifications : toast global, en haut à droite (succès comme erreurs) */}
        <Toast toast={toast} onClose={closeToast} />
        {pendingDelete && (
          <ConfirmModal
            title="Supprimer cette offre ?"
            message={`« ${pendingDelete.title} » sera définitivement supprimée. Cette action est irréversible.`}
            onConfirm={confirmDelete}
            onCancel={() => setPendingDelete(null)}
          />
        )}
        {selectedOfferId && <JobOfferDetail offerId={selectedOfferId} onClose={closeDetail} />}
      </ContentTag>
    </Shell>
  );
}

function OfferCard({ offer, view, index, isCompany, applicationStatus, saved, onToggleSaved, onDelete, onOpen }) {
  const list = view === "list";
  const companyName = getCompanyName(offer);
  const publishedDate = formatRelativeDate(offer.created_at);
  const deadline = formatDate(offer.application_deadline);
  const salary = formatSalary(offer.salary_min, offer.salary_max, offer.currency || offer.salary_currency);
  const techs = parseCriteria(offer.criteria || offer.technologies).map(skillLabel).filter(Boolean);
  const offerType = OFFER_TYPES[offer.offer_type] || offer.contract_type || "Opportunité";
  const location = [offer.city, offer.country].filter(Boolean).join(", ");
  const logoUrl = offer.company?.logo_url || offer.company?.logo;
  const duration = formatDuration(offer);
  const ts = typeStyle(offer.offer_type);

  const matchScore = Math.min(100, Math.max(0, Number(offer.match_score || 0)));
  const hasMatch = matchScore > 0 && !isCompany;

  const applied = !isCompany && !!applicationStatus;
  const applicationLabel = applied ? APPLICATION_LABELS[applicationStatus] || APPLICATION_LABELS.sent : null;

  const age = daysSince(offer.created_at);
  const isNew = age !== null && age <= 3;
  const daysLeft = daysUntil(offer.application_deadline);
  const closingSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
  const expired = daysLeft !== null && daysLeft < 0;

  const badge = expired
    ? { label: "Clôturée", tone: "rose" }
    : closingSoon
      ? { label: daysLeft === 0 ? "Dernier jour" : `Plus que ${daysLeft} j`, tone: "amber" }
      : isNew
        ? { label: "Nouveau", tone: "indigo" }
        : { label: "Publiée", tone: "live" };

  const progress = deadlineProgress(offer.created_at, offer.application_deadline);
  const progressHint = daysLeft === null ? "" : expired ? "Terminée" : daysLeft === 0 ? "Aujourd'hui" : `Dans ${daysLeft} j`;
  const progressTone = expired ? "rose" : closingSoon ? "amber" : "teal";

  const chips = [
    applied && { icon: CheckCircle2, label: applicationLabel, tone: applicationStatus === "rejected" ? undefined : "teal" },
    location && { icon: MapPin, label: location },
    duration && { icon: Timer, label: duration },
    offer.remote && { icon: Laptop, label: "Télétravail", tone: "teal" },
    deadline && !list && { icon: CalendarDays, label: deadline },
  ].filter(Boolean);

  const action = isCompany ? (
    <IconAction icon={Trash2} label="Supprimer" danger onClick={onDelete} />
  ) : (
    <IconAction icon={Heart} label="Enregistrer" active={saved} fill onClick={onToggleSaved} />
  );

  return (
    <PostingCard
      view={view}
      index={index}
      accent={ts}
      icon={ts.icon}
      kind={offerType}
      badge={badge}
      title={offer.title}
      org={{ logo: logoUrl, name: companyName, meta: publishedDate }}
      chips={chips}
      skills={techs}
      progress={progress !== null ? { label: `Réponse avant le ${deadline}`, hint: progressHint, value: progress, tone: progressTone } : null}
      progressEmpty="Pas de date limite"
      foot={{ label: "Rémunération", value: salary, empty: "Non précisée", icon: Banknote }}
      cta={isCompany ? "Détails" : applied ? "Voir ma candidature" : "Voir l'offre"}
      onOpen={onOpen}
      action={action}
      match={hasMatch ? matchScore : null}
    />
  );
}