import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Heart, MapPin, Building2, Wifi, GraduationCap, Trash2, Clock3, Banknote, Timer, CalendarDays, SearchX
} from "lucide-react";
import JobOfferDetail from "./JobOfferDetail";
import {
  ExplorerStyles, LABEL, AnimatedNumber, Avatar, EmptyState, MatchRing, Pagination,
  ResultsGrid, SkeletonCards, Toast, daysSince, daysUntil, formatDate, formatRelativeDate,
  hasValue, useSavedIds, useToast
} from "../components/explorer/ExplorerKit";
import {
  JAKARTA, JakartaStyle, CardShell, CardHeader, CardAside, GlassButton, MetaPill,
  SkillRow, AuthorRow, ProgressBlock, FooterChip, OpenLabel, CardFooter
} from "../components/explorer/CardKit";

const OFFER_TYPES = {
  internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD",
  permanent: "Recrutement permanent", first_job: "Recrutement permanent",
  junior_mission: "Mission junior", freelance: "Freelance", student_project: "Projet étudiant",
};
const ITEMS_PER_PAGE = 9;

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
const isInternship = (offer) => ["internship", "apprenticeship"].includes(offer.offer_type);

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

const CSS = `
@keyframes jo-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes jo-pop { 0% { transform: scale(.92); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
@keyframes jo-draw { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
@keyframes jo-bar { from { transform: scaleX(1) } to { transform: scaleX(0) } }
@keyframes jo-marquee { 0%, 15% { transform: translateX(0) } 85%, 100% { transform: translateX(var(--jo-shift)) } }
.jo-fade { animation: jo-fade .2s ease-out both }
.jo-pop { animation: jo-pop .26s cubic-bezier(.22,1,.36,1) both }
.jo-draw { stroke-dasharray: 30; animation: jo-draw .45s .15s ease-out both }
.jo-bar { transform-origin: left; animation: jo-bar 2.6s linear forwards }
.jo-marquee { animation: jo-marquee var(--jo-dur, 8s) ease-in-out infinite alternate; will-change: transform }
.jo-marquee-box:hover .jo-marquee { animation-play-state: paused }
@media (prefers-reduced-motion: reduce) {
  .jo-fade, .jo-pop, .jo-draw, .jo-bar { animation: none }
  .jo-draw { stroke-dasharray: none }
  .jo-marquee-box { white-space: normal !important }
  .jo-marquee { animation: none; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
}
`;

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
  const [toast, flashToast, closeToast] = useToast();
  const [success, setSuccess] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [savedOffers, toggleSaved] = useSavedIds(`talentshare_saved_offers_${user?.id || "guest"}`);

  // Succès → modal ; erreur → toast
  const flash = (msg, type = "success") => {
    if (type === "error") flashToast(msg, "error");
    else setSuccess(msg);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/job-offers");
      setOffers(Array.isArray(res.data?.data ?? res.data) ? (res.data?.data ?? res.data) : []);
    } catch {
      setOffers([]);
      flash("Erreur de chargement.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [refreshKey]);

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

  const deleteOffer = async (id) => {
    if (!window.confirm("Supprimer cette offre ?")) return;
    try { await api.delete(`/job-offers/${id}`); flash("Offre supprimée."); await load(); } catch (err) { flash("Erreur.", "error"); }
  };

  const count = filteredOffers.length;

  return (
    <Shell>
      {!embedded && <ExplorerStyles />}
      <JakartaStyle />
      <style>{CSS}</style>
      <ContentTag className={`${JAKARTA} bg-transparent text-[#131E47] dark:text-slate-200 ${embedded ? "" : "min-h-screen"}`}>
        <div className={`mx-auto w-full max-w-[1680px] ${embedded ? "" : "px-4 py-6 sm:px-7 lg:px-10"}`}>

          <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-1 ${embedded ? "mb-5" : "mt-4"}`}>
            <p className={`${LABEL} inline-flex items-center gap-2`} aria-live="polite">
              {loading ? "Chargement…" : (
                <>
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#0F2340] px-2.5 text-xs font-extrabold normal-case tracking-normal text-white dark:bg-[#16B8B1] dark:text-[#0F2340]">
                    <AnimatedNumber value={count} />
                  </span>
                  <span className="text-[13px] font-bold normal-case tracking-normal text-slate-500 dark:text-slate-400">
                    offre{count > 1 ? "s" : ""} trouvée{count > 1 ? "s" : ""}
                  </span>
                </>
              )}
            </p>
          </div>

          {loading && <SkeletonCards view={externalView} />}
          {!loading && paginatedOffers.length === 0 && <EmptyState icon={SearchX} title="Aucun résultat" text="Essayez d'autres mots-clés ou retirez certains filtres." />}
          {!loading && paginatedOffers.length > 0 && (
            <ResultsGrid view={externalView}>
              {paginatedOffers.map((offer, index) => (
                <OfferCard key={offer.id} offer={offer} view={externalView} index={index} isCompany={isCompany} saved={savedOffers.includes(offer.id)} onToggleSaved={() => toggleSaved(offer.id)} onDelete={() => deleteOffer(offer.id)} onOpen={() => setSelectedOfferId(offer.id)} />
              ))}
            </ResultsGrid>
          )}
          {!loading && <Pagination page={safePage} totalPages={totalPages} onChange={setCurrentPage} label="Pagination" />}
        </div>

        <Toast toast={toast} onClose={closeToast} />
        {success && <SuccessModal message={success} onClose={() => setSuccess(null)} />}
        {selectedOfferId && <JobOfferDetail offerId={selectedOfferId} onClose={() => setSelectedOfferId(null)} />}
      </ContentTag>
    </Shell>
  );
}

/* ============================================
   Modal de succès
============================================ */
function SuccessModal({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 2600);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className={`${JAKARTA} fixed inset-0 z-[90] flex items-center justify-center p-4`} role="alertdialog" aria-modal="true" aria-label="Action réussie">
      <div className="jo-fade absolute inset-0 bg-[#0F2340]/50 backdrop-blur-sm" onClick={onClose} />
      <div className="jo-pop relative w-full max-w-sm overflow-hidden rounded-[28px] bg-white text-center shadow-[0_30px_80px_rgba(15,35,64,0.3)] dark:bg-[#131E47]">
        <div className="px-8 pb-7 pt-9">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#16B8B1]/10 ring-8 ring-[#16B8B1]/5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#16B8B1]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0F2340" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="jo-draw" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </span>
          <h2 className="mt-6 text-xl font-extrabold tracking-tight text-[#0F2340] dark:text-white">Succès</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">{message}</p>
          <button type="button" onClick={onClose} className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-2xl bg-[#0F2340] text-sm font-bold text-white transition hover:bg-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 dark:bg-[#16B8B1] dark:text-[#0F2340] dark:hover:bg-[#0F9691] dark:hover:text-white">
            Continuer
          </button>
        </div>
        <div className="h-1 w-full bg-[#16B8B1]/15"><div className="jo-bar h-full w-full bg-[#16B8B1]" /></div>
      </div>
    </div>
  );
}

/* ============================================
   Titre défilant (marquee) : ne défile que si le texte dépasse
============================================ */
function TitleMarquee({ text, className = "" }) {
  const boxRef = useRef(null);
  const textRef = useRef(null);
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      const box = boxRef.current;
      const el = textRef.current;
      if (!box || !el) return;
      const over = el.offsetWidth - box.clientWidth;
      setShift(over > 2 ? over : 0);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [text]);

  return (
    <div ref={boxRef} className="jo-marquee-box overflow-hidden whitespace-nowrap" title={text}>
      <h3
        ref={textRef}
        className={`${className} inline-block ${shift ? "jo-marquee" : ""}`}
        style={shift ? { "--jo-shift": `-${shift}px`, "--jo-dur": `${Math.max(6, shift / 30 + 4)}s` } : undefined}
      >
        {text}
      </h3>
    </div>
  );
}

function OfferCard({ offer, view, index, isCompany, saved, onToggleSaved, onDelete, onOpen }) {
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

  const matchScore = Math.min(100, Math.max(0, Number(offer.match_score || 0)));
  const hasMatch = matchScore > 0 && !isCompany;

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

  const Icon = isInternship(offer) ? GraduationCap : Building2;

  const progress = deadlineProgress(offer.created_at, offer.application_deadline);
  const progressHint = daysLeft === null ? "" : expired ? "Terminée" : daysLeft === 0 ? "Aujourd'hui" : `Dans ${daysLeft} j`;
  const progressTone = expired ? "rose" : closingSoon ? "amber" : "teal";

  const action = isCompany ? (
    <GlassButton onClick={onDelete} aria-label="Supprimer"><Trash2 size={15} /></GlassButton>
  ) : (
    <GlassButton onClick={onToggleSaved} active={saved} aria-pressed={saved} aria-label="Enregistrer">
      <Heart size={15} fill={saved ? "currentColor" : "none"} />
    </GlassButton>
  );

  const pills = (
    <div className="flex flex-wrap gap-2">
      {location && <MetaPill icon={MapPin}>{location}</MetaPill>}
      {duration && <MetaPill icon={Timer}>{duration}</MetaPill>}
      {offer.remote && <MetaPill icon={Wifi} tone="teal">Télétravail</MetaPill>}
      {deadline && !list && <MetaPill icon={CalendarDays}>{deadline}</MetaPill>}
    </div>
  );

  const company = (
    <AuthorRow
      avatar={<Avatar url={logoUrl} name={companyName} />}
      name={companyName}
      meta={publishedDate ? <span className="inline-flex items-center gap-1"><Clock3 size={10} />{publishedDate}</span> : null}
      right={hasMatch ? <MatchRing score={matchScore} /> : null}
    />
  );

  const footerLeft = <FooterChip icon={Banknote} muted={!salary}>{salary || "Rémunération non précisée"}</FooterChip>;
  const openLabel = <OpenLabel>{isCompany ? "Détails" : "Voir l'offre"}</OpenLabel>;

  // Pas de line-clamp : le titre long défile au lieu d'être coupé
  const titleTextClass = "text-[17px] font-extrabold leading-snug tracking-tight text-[#0B1F33] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]";

  /* ------------------------------- VUE LISTE ------------------------------- */
  if (list) {
    return (
      <CardShell index={index} className="flex flex-col md:flex-row">
        <CardAside icon={Icon} kicker="Type de recrutement" title={offerType} badge={badge} action={action} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1 space-y-3">
            <TitleMarquee text={offer.title} className={titleTextClass} />
            {pills}
            <SkillRow skills={techs} max={5} />
          </div>
          <div className="w-full space-y-3 lg:w-[300px]">
            {company}
            {progress !== null && <ProgressBlock label={`Réponse avant le ${deadline}`} hint={progressHint} value={progress} tone={progressTone} />}
          </div>
          <div className="flex items-center justify-between gap-3 lg:w-[230px] lg:flex-col lg:items-end lg:justify-center">
            {footerLeft}
            <button type="button" onClick={onOpen} className="group/open">{openLabel}</button>
          </div>
        </div>
      </CardShell>
    );
  }

  /* ------------------------------- VUE GRILLE ------------------------------ */
  return (
    <CardShell index={index} className="flex h-full flex-col">
      <CardHeader icon={Icon} kicker="Type de recrutement" title={offerType} badge={badge} action={action} />

      <div className="flex flex-1 flex-col gap-4 p-5">
        <TitleMarquee text={offer.title} className={titleTextClass} />
        {pills}
        <SkillRow skills={techs} />
        {company}
        <div className="mt-auto">
          {progress !== null
            ? <ProgressBlock label={`Réponse avant le ${deadline}`} hint={progressHint} value={progress} tone={progressTone} />
            : <p className="text-xs font-medium text-slate-400">Pas de date limite</p>}
        </div>
      </div>

      <CardFooter
        left={footerLeft}
        right={<button type="button" onClick={onOpen} className="group/open shrink-0">{openLabel}</button>}
      />
    </CardShell>
  );
}