import React, { useEffect, useMemo, useState } from "react";
import {
  MapPin, Wifi, Bookmark, Search, Users, Building2, UserRound, CalendarDays,
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  ExplorerStyles, Pagination, Toast, asArray, daysSince,
  formatDate, formatRelativeDate, hasValue, useSavedIds, useToast,
} from "../components/explorer/ExplorerKit";
import { fileUrl } from "../components/activity/shared";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import {
  PostingCard, IconAction, ResultsWrap, ResultsHeader, CardSkeleton,
} from "../components/explorer/ExplorerCards";
import { PubStyle, Empty, TEAL, TONES } from "../components/publications/PublicationsKit";

// 12 = divisible par 2, 3 et 4 colonnes
const ITEMS_PER_PAGE = 12;
const MISSION_LABELS = { mission: "Mission ponctuelle", staffing: "Mise à disposition", freelance: "Prestation freelance" };

const VIOLET = { from: "#A78BFA", to: "#6D4AE6" };

// Statuts de proposition qui déclenchent le badge sur la carte
const PROPOSAL_FLAGS = {
  accepted: { label: "Proposition acceptée", tone: "success" },
  declined: { label: "Proposition refusée", tone: "danger" },
  rejected: { label: "Proposition refusée", tone: "danger" },
};
const DEFAULT_FLAG = { label: "Proposition envoyée", tone: "success" };
const IGNORED_STATUSES = ["draft", "cancelled", "expired"];

const formatBudget = (min, max) => {
  const hasMin = hasValue(min);
  const hasMax = hasValue(max);
  if (!hasMin && !hasMax) return null;
  const fmt = (value) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(value));
  if (hasMin && hasMax) return `${fmt(min)} – ${fmt(max)} Ar / jour`;
  if (hasMin) return `Dès ${fmt(min)} Ar / jour`;
  return `Jusqu'à ${fmt(max)} Ar / jour`;
};

const getAuthorName = (r) => r.company?.name || r.author?.name || "Utilisateur";
const getAvatarPath = (r, isT) =>
  isT
    ? r.author?.professional_profile?.avatar_path || r.author?.professionalProfile?.avatar_path || r.author?.avatar_path
    : r.company?.logo_path;
const getSkillName = (s) => (typeof s === "string" ? s : s?.name || "");

// ID de la demande ciblée par une proposition envoyée
const proposalRequestId = (p) =>
  p.resource_request_id ?? p.resourceRequest?.id ?? p.resource_request?.id ?? p.request_id ?? p.subject_id ?? p.proposalable_id ?? null;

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
  onCountChange,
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

  // Propositions déjà envoyées : Map(id de la demande -> proposition)
  const [proposalsByRequest, setProposalsByRequest] = useState(() => new Map());

  const loadSentProposals = async () => {
    if (!isTalent) return;
    try {
      const res = await api.get("/proposals/sent");
      const map = new Map();
      asArray(res.data).forEach((p) => {
        const status = String(p.status || "").toLowerCase();
        if (IGNORED_STATUSES.includes(status)) return;
        const rid = proposalRequestId(p);
        if (rid != null) map.set(String(rid), p);
      });
      setProposalsByRequest(map);
    } catch {
      setProposalsByRequest(new Map());
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [res] = await Promise.all([
        api.get(isTalent ? "/resource-requests/matching-for-me" : "/resource-requests"),
        loadSentProposals(),
      ]);
      setRequests(asArray(res.data));
    } catch (e) {
      setRequests([]);
      flash("Erreur de chargement.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [refreshKey, isTalent]);

  // Au retour sur l'onglet du navigateur, on rafraîchit l'état des propositions
  useEffect(() => {
    const onFocus = () => loadSentProposals();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isTalent]);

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
  const paginatedRequests = useMemo(
    () => filteredRequests.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    [filteredRequests, safePage]
  );

  const count = filteredRequests.length;

  return (
    <Shell>
      {!embedded && <ExplorerStyles />}
      <JakartaStyle />
      <PubStyle />
      <ContentTag className={`${JAKARTA} bg-transparent text-[#102D43] dark:text-slate-200`}>
        <div className={`w-full max-w-none ${embedded ? "" : "px-4 py-6 sm:px-6 lg:px-8"}`}>

          <ResultsHeader loading={loading} count={count} noun="demande" />

          {loading && <CardSkeleton view={externalView} />}
          {!loading && paginatedRequests.length === 0 && (
            <Empty icon={Search} title="Aucun résultat" text="Essayez d'autres mots-clés ou retirez certains filtres." />
          )}
          {!loading && paginatedRequests.length > 0 && (
            <ResultsWrap view={externalView}>
              {paginatedRequests.map((request, index) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  view={externalView}
                  index={index}
                  saved={savedRequests.includes(request.id)}
                  onToggleSaved={() => toggleSaved(request.id)}
                  proposal={proposalsByRequest.get(String(request.id)) || null}
                />
              ))}
            </ResultsWrap>
          )}
          {!loading && <div className="mt-8"><Pagination page={safePage} totalPages={totalPages} onChange={setCurrentPage} label="Pagination" /></div>}
        </div>
        <Toast toast={toast} onClose={closeToast} />
      </ContentTag>
    </Shell>
  );
}

function RequestCard({ request, view, index, saved, onToggleSaved, proposal }) {
  const list = view === "list";
  const isTalent = request.author_type === "talent";
  const isUrgent = request.urgency === "urgent";
  const isRemote = Boolean(request.remote);
  const authorName = getAuthorName(request);
  const publishedDate = formatRelativeDate(request.created_at);
  const budget = formatBudget(request.budget_min, request.budget_max);
  const avatarUrl = fileUrl(getAvatarPath(request, isTalent));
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

  // Proposition déjà envoyée : badge + bouton « Voir ma proposition »
  const flag = proposal
    ? PROPOSAL_FLAGS[String(proposal.status || "").toLowerCase()] || DEFAULT_FLAG
    : null;

  // Thème : rose si urgent ou refusée, violet pour un talent, teal pour une entreprise
  const accent = flag?.tone === "danger" || isUrgent ? TONES.rose : isTalent ? VIOLET : TEAL;
  const Icon = isTalent ? UserRound : Building2;

  const chips = [
    { icon: Users, label: `${positionsLeft} poste${positionsLeft > 1 ? "s" : ""} disponible${positionsLeft > 1 ? "s" : ""}`, tone: "warn" },
    location && { icon: MapPin, label: location },
    isRemote && { icon: Wifi, label: "Télétravail", tone: "teal" },
    period && !list && { icon: CalendarDays, label: period },
  ].filter(Boolean);

  const action = (
    <IconAction
      icon={Bookmark}
      label={saved ? "Retirer des demandes enregistrées" : "Enregistrer la demande"}
      active={saved}
      activeTone="teal"
      fill
      onClick={onToggleSaved}
    />
  );

  return (
    <PostingCard
      view={view}
      index={index}
      accent={accent}
      icon={Icon}
      kind={missionLabel}
      badge={badge}
      flag={flag}
      title={request.title || "Demande sans titre"}
      org={{
        logo: avatarUrl,
        name: authorName,
        round: isTalent,
        meta: `${isTalent ? "Talent" : "Entreprise"}${publishedDate ? ` · ${publishedDate}` : ""}`,
      }}
      chips={chips}
      skills={skills}
      progress={{
        label: `${filled}/${total} poste${total > 1 ? "s" : ""} pourvu${filled > 1 ? "s" : ""}`,
        hint: positionsLeft > 0 ? `${positionsLeft} restant${positionsLeft > 1 ? "s" : ""}` : "Complet",
        value: progress,
        tone: isUrgent ? "rose" : "teal",
      }}
      foot={{ label: "Budget", value: budget, empty: "À définir" }}
      cta={proposal ? "Voir ma proposition" : "Voir la demande"}
      to={proposal ? `/proposals/${proposal.id}` : `/resource-requests/${request.id}`}
      action={action}
      match={hasMatch ? matchScore : null}
    />
  );
}