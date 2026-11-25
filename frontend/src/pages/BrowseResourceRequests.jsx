import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin, Banknote, Wifi, Clock3, Bookmark, Search, Users, Building2, UserRound, CalendarDays
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  ExplorerStyles, AnimatedNumber, Avatar, EmptyState, MatchRing,
  Pagination, ResultsGrid, SkeletonCards, Toast, asArray, daysSince,
  formatDate, formatRelativeDate, hasValue, useSavedIds, useToast
} from "../components/explorer/ExplorerKit";
import {
  JAKARTA, JakartaStyle, CardShell, CardHeader, CardAside, GlassButton, MetaPill,
  SkillRow, AuthorRow, ProgressBlock, FooterChip, OpenLabel, CardFooter
} from "../components/explorer/CardKit";

const ITEMS_PER_PAGE = 9;
const MISSION_LABELS = { mission: "Mission ponctuelle", staffing: "Mise à disposition", freelance: "Prestation freelance" };

const formatBudget = (min, max) => {
  const hasMin = hasValue(min);
  const hasMax = hasValue(max);
  if (!hasMin && !hasMax) return null;
  const fmt = (value) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(value));
  if (hasMin && hasMax) return `${fmt(min)} – ${fmt(max)} € / jour`;
  if (hasMin) return `Dès ${fmt(min)} € / jour`;
  return `Jusqu'à ${fmt(max)} € / jour`;
};

const getAuthorName = (r) => r.company?.name || r.author?.name || "Utilisateur";
const getAvatarPath = (r, isT) => isT ? r.author?.professional_profile?.avatar_path || r.author?.avatar_path : r.company?.logo_path;
const getAvatarUrl = (p) => (!p ? null : /^https?:\/\//i.test(p) ? p : `http://localhost:8001/storage/${p.replace(/^\/+/, "")}`);
const getSkillName = (s) => (typeof s === "string" ? s : s?.name || "");

export default function BrowseResourceRequests({
  embedded = false,
  sharedSearch = "",
  externalView = "grid",
  externalSort = "recent",
  refreshKey = 0,
  externalCitySearch = "",
  externalOnlyRemote = false,
  externalOnlyUrgent = false,
  externalShowSavedOnly = false,
  onCountChange
} = {}) {
  const Shell = embedded ? React.Fragment : AppShell;
  const ContentTag = embedded ? "div" : "main";
  const { user } = useAuth();

  const isTalent = user?.role === "employee" || user?.role === "student";

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, flash, closeToast] = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [savedRequests, toggleSaved] = useSavedIds(`talentshare_saved_requests_${user?.id || "guest"}`);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(isTalent ? "/resource-requests/matching-for-me" : "/resource-requests");
      setRequests(asArray(res.data));
    } catch (e) {
      setRequests([]);
      flash("Erreur de chargement.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [refreshKey]);

  const filteredRequests = useMemo(() => {
    const query = sharedSearch.trim().toLowerCase();
    const cityQuery = externalCitySearch.trim().toLowerCase();

    const result = requests.filter((request) => {
      if (request.display_status === "filled") return false;

      const searchableFields = [request.title, request.description, getAuthorName(request), request.city, request.country];
      const matchesSearch = !query || searchableFields.filter(Boolean).some((value) => String(value).toLowerCase().includes(query));
      const matchesCity = !cityQuery || [request.city, request.country].filter(Boolean).some((value) => String(value).toLowerCase().includes(cityQuery));
      const matchesUrgent = !externalOnlyUrgent || request.urgency === "urgent";
      const matchesRemote = !externalOnlyRemote || Boolean(request.remote);
      const matchesSaved = !externalShowSavedOnly || savedRequests.includes(request.id);

      return matchesSearch && matchesCity && matchesUrgent && matchesRemote && matchesSaved;
    });

    if (externalSort === "title") result.sort((a, b) => (a.title || "").localeCompare(b.title || "", "fr"));
    else result.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

    return result;
  }, [requests, sharedSearch, externalCitySearch, externalOnlyRemote, externalOnlyUrgent, externalShowSavedOnly, externalSort, savedRequests]);

  useEffect(() => { onCountChange?.(loading ? 0 : filteredRequests.length); }, [filteredRequests.length, loading, onCountChange]);
  useEffect(() => { setCurrentPage(1); }, [sharedSearch, externalCitySearch, externalOnlyRemote, externalOnlyUrgent, externalShowSavedOnly, externalSort]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRequests = useMemo(() => filteredRequests.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE), [filteredRequests, safePage]);

  const count = filteredRequests.length;

  return (
    <Shell>
      {!embedded && <ExplorerStyles />}
      <JakartaStyle />
      <ContentTag className={`${JAKARTA} bg-transparent text-[#131E47] dark:text-slate-200 ${embedded ? "" : "min-h-screen"}`}>
        <div className={`mx-auto w-full max-w-[1680px] ${embedded ? "" : "px-4 py-6 sm:px-7 lg:px-10"}`}>

          <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-1 ${embedded ? "mb-4" : "mt-4 mb-4"}`}>
            <p
              className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#526B83] shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              aria-live="polite"
            >
              {loading ? "Chargement…" : (
                <>
                  <span className="text-sm font-extrabold tracking-tight text-[#0B1F33] dark:text-white"><AnimatedNumber value={count} /></span>
                  demande{count > 1 ? "s" : ""} trouvée{count > 1 ? "s" : ""}
                </>
              )}
            </p>
          </div>

          {loading && <SkeletonCards view={externalView} />}
          {!loading && paginatedRequests.length === 0 && <EmptyState icon={Search} title="Aucun résultat" text="Essayez d'autres mots-clés." />}
          {!loading && paginatedRequests.length > 0 && (
            <ResultsGrid view={externalView}>
              {paginatedRequests.map((request, index) => (
                <RequestCard key={request.id} request={request} view={externalView} index={index} saved={savedRequests.includes(request.id)} onToggleSaved={() => toggleSaved(request.id)} />
              ))}
            </ResultsGrid>
          )}
          {!loading && <Pagination page={safePage} totalPages={totalPages} onChange={setCurrentPage} label="Pagination" />}
        </div>
        <Toast toast={toast} onClose={closeToast} />
      </ContentTag>
    </Shell>
  );
}

function RequestCard({ request, view, index, saved, onToggleSaved }) {
  const list = view === "list";
  const isTalent = request.author_type === "talent";
  const isUrgent = request.urgency === "urgent";
  const isRemote = Boolean(request.remote);
  const authorName = getAuthorName(request);
  const publishedDate = formatRelativeDate(request.created_at);
  const budget = formatBudget(request.budget_min, request.budget_max);
  const avatarUrl = getAvatarUrl(getAvatarPath(request, isTalent));
  const skills = asArray(request.skills).map(getSkillName).filter(Boolean);
  const matchScore = Math.min(100, Math.max(0, Number(request.match_score || 0)));
  const hasMatch = matchScore > 0;
  const location = [request.city, request.country].filter(Boolean).join(", ");
  const startDate = formatDate(request.start_at);
  const endDate = formatDate(request.end_at);
  const missionLabel = MISSION_LABELS[request.mission_type] || "Demande de talent";

  const total = Math.max(1, Number(request.positions_count || 1));
  const positionsLeft = request.remaining_positions !== undefined ? Number(request.remaining_positions) : total;
  const filled = Math.max(0, total - positionsLeft);
  const progress = Math.round((filled / total) * 100);

  const period = startDate && endDate ? `${startDate} → ${endDate}` : startDate ? `Dès le ${startDate}` : endDate ? `Jusqu'au ${endDate}` : null;

  const age = daysSince(request.created_at);
  const isNew = age !== null && age <= 3;

  const badge = isUrgent
    ? { label: "Urgent", tone: "rose" }
    : isNew
      ? { label: "Nouveau", tone: "indigo" }
      : { label: "Publiée", tone: "live" };

  const accent = isTalent ? "indigo" : "teal";
  const Icon = isTalent ? UserRound : Building2;

  const action = (
    <GlassButton onClick={onToggleSaved} active={saved} aria-pressed={saved} aria-label="Sauvegarder">
      <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
    </GlassButton>
  );

  const pills = (
    <div className="flex flex-wrap gap-2">
      <MetaPill icon={Users} tone="amber">{positionsLeft} poste{positionsLeft > 1 ? "s" : ""} disponible{positionsLeft > 1 ? "s" : ""}</MetaPill>
      {location && <MetaPill icon={MapPin}>{location}</MetaPill>}
      {isRemote && <MetaPill icon={Wifi} tone="teal">Télétravail</MetaPill>}
      {period && !list && <MetaPill icon={CalendarDays}>{period}</MetaPill>}
    </div>
  );

  const author = (
    <AuthorRow
      avatar={<Avatar url={avatarUrl} name={authorName} tone={isTalent ? "indigo" : "teal"} />}
      name={authorName}
      meta={<span className="inline-flex items-center gap-1"><Clock3 size={10} />{isTalent ? "Talent" : "Entreprise"}{publishedDate ? ` · ${publishedDate}` : ""}</span>}
      right={hasMatch ? <MatchRing score={matchScore} /> : null}
    />
  );

  const progressBlock = (
    <ProgressBlock
      label={`${filled}/${total} poste${total > 1 ? "s" : ""} pourvu${filled > 1 ? "s" : ""}`}
      hint={positionsLeft > 0 ? `${positionsLeft} restant${positionsLeft > 1 ? "s" : ""}` : "Complet"}
      value={progress}
      tone={isUrgent ? "rose" : "teal"}
    />
  );

  const footerLeft = <FooterChip icon={Banknote} muted={!budget}>{budget || "Budget à définir"}</FooterChip>;
  const openLink = (
    <Link to={`/resource-requests/${request.id}`} className="group/open shrink-0">
      <OpenLabel>Voir la demande</OpenLabel>
    </Link>
  );

  /* ------------------------------- VUE LISTE ------------------------------- */
  if (list) {
    return (
      <CardShell index={index} className="flex flex-col md:flex-row">
        <CardAside icon={Icon} kicker="Type de demande" title={missionLabel} badge={badge} action={action} accent={accent} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1 space-y-3">
            <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug tracking-tight text-[#0B1F33] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">{request.title || "Demande sans titre"}</h3>
            {pills}
            <SkillRow skills={skills} max={5} />
          </div>
          <div className="w-full space-y-3 lg:w-[300px]">
            {author}
            {progressBlock}
          </div>
          <div className="flex items-center justify-between gap-3 lg:w-[230px] lg:flex-col lg:items-end lg:justify-center">
            {footerLeft}
            {openLink}
          </div>
        </div>
      </CardShell>
    );
  }

  /* ------------------------------- VUE GRILLE ------------------------------ */
  return (
    <CardShell index={index} className="flex h-full flex-col">
      <CardHeader icon={Icon} kicker="Type de demande" title={missionLabel} badge={badge} action={action} accent={accent} />

      <div className="flex flex-1 flex-col gap-4 p-5">
        <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug tracking-tight text-[#0B1F33] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">{request.title || "Demande sans titre"}</h3>
        {pills}
        <SkillRow skills={skills} />
        {author}
        <div className="mt-auto">{progressBlock}</div>
      </div>

      <CardFooter left={footerLeft} right={openLink} />
    </CardShell>
  );
}