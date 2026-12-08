import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import Modal, { ModalButton } from "../components/ui/Modal";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import {
  MapPin,
  Home,
  Loader2,
  Clock,
  Search,
  X,
  Heart,
  MessageCircle,
  Send,
  CheckCircle,
  AlertCircle,
  FileText,
  ArrowUpRight,
  Building2,
  Newspaper,
  Calendar,
  Banknote,
  ChevronDown,
  ChevronUp,
  Users,
  Briefcase,
  RefreshCw,
} from "lucide-react";

/* Types affichables (les 2 derniers existent à la création d'offres) */
const OFFER_TYPES = {
  internship: "Stage",
  apprenticeship: "Alternance",
  fixed_term: "CDD",
  permanent: "Recrutement permanent",
  junior_mission: "Mission junior",
  first_job: "Premier emploi",
};

const TYPE_TONE = {
  internship: "from-[#9CCBFF] to-[#4F9BF0]",
  apprenticeship: "from-[#CFC6FF] to-[#8B7CF0]",
  fixed_term: "from-[#FFD479] to-[#F5A524]",
  permanent: "from-[#7CF0E8] to-[#16B8B1]",
  junior_mission: "from-[#FFB3C2] to-[#F27A8F]",
  first_job: "from-[#7CF0E8] to-[#16B8B1]",
};

const TYPE_HEX = {
  internship: "#4F9BF0",
  apprenticeship: "#8B7CF0",
  fixed_term: "#F5A524",
  permanent: "#16B8B1",
  junior_mission: "#F27A8F",
  first_job: "#16B8B1",
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
@keyframes act-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
.act-rise { animation: act-rise .5s cubic-bezier(.22,1,.36,1) backwards }
@media (prefers-reduced-motion: reduce) { .act-rise { animation: none } }
`;

const glass =
  "rounded-[28px] border border-white/90 bg-white/70 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)]";

const formatMoney = (n) => new Intl.NumberFormat("fr-FR").format(Number(n));

export default function Actualite() {
  const { showToast } = useToast();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterRemote, setFilterRemote] = useState(false);
  const [applyOffer, setApplyOffer] = useState(null);
  const [commentOffer, setCommentOffer] = useState(null);

  const load = async (overrides = {}) => {
    setLoading(true);

    const currentSearch = overrides.search ?? search;
    const currentType = overrides.filterType ?? filterType;
    const currentRemote = overrides.filterRemote ?? filterRemote;

    try {
      const params = { per_page: 30 };

      if (currentType) params.offer_type = currentType;
      if (currentRemote) params.remote = 1;
      if (currentSearch.trim()) params.search = currentSearch.trim();

      const res = await api.get("/job-offers", { params });
      setOffers(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (err) {
      console.error(err);
      showToast("Erreur de chargement des offres.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterType, filterRemote]);

  const submitSearch = (e) => {
    e.preventDefault();
    load();
  };

  const clearSearch = () => {
    setSearch("");
    load({ search: "" });
  };

  const resetAll = () => {
    setSearch("");
    setFilterType("");
    setFilterRemote(false);
    load({ search: "", filterType: "", filterRemote: false });
  };

  /* Aperçu du marché : uniquement calculé à partir des offres chargées */
  const market = useMemo(() => {
    const companies = new Set(offers.map((o) => o.company?.id || o.company_id).filter(Boolean));
    const remote = offers.filter((o) => o.remote).length;
    const cities = {};
    const types = {};
    offers.forEach((o) => {
      if (o.city) cities[o.city] = (cities[o.city] || 0) + 1;
      if (o.offer_type) types[o.offer_type] = (types[o.offer_type] || 0) + 1;
    });
    return {
      companies: companies.size,
      remote,
      topCities: Object.entries(cities).sort((a, b) => b[1] - a[1]).slice(0, 4),
      types: Object.entries(types).sort((a, b) => b[1] - a[1]),
    };
  }, [offers]);

  const hasFilters = Boolean(search.trim() || filterType || filterRemote);

  const chipCls = (active) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
      active
        ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_22px_-12px_rgba(22,184,177,0.9)]"
        : "bg-white/70 text-[#0B3445]/65 ring-1 ring-white hover:bg-white hover:text-[#0B3445]"
    }`;

  return (
    <AppShell>
      <style>{CSS}</style>

      <div className="w-full space-y-5 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B3445]">
        {/* ========== Barre de recherche et filtres ========== */}
        <section className={`${glass} act-rise relative overflow-hidden p-5 sm:p-6`}>
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-[#A8EDE8]/60 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-64 rounded-full bg-[#E4DCFF]/70 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.9)]">
                <Newspaper size={21} />
              </span>
              <div>
                <h1 className="text-[22px] font-extrabold leading-tight tracking-tight sm:text-[26px]">Actualité des offres</h1>
                <p className="mt-0.5 text-xs font-medium text-[#0B3445]/55 sm:text-sm">
                  Stages, alternances et opportunités adaptés à votre parcours.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-bold text-[#0B3445]/60 ring-1 ring-white">
              <span className="text-base font-extrabold tabular-nums text-[#0B3445]">{loading ? "…" : offers.length}</span>
              offre{offers.length > 1 ? "s" : ""} affichée{offers.length > 1 ? "s" : ""}
            </span>
          </div>

          <form onSubmit={submitSearch} className="relative mt-5 flex flex-col gap-3 lg:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white/85 px-4 py-3 ring-1 ring-white transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1]/50">
              <Search size={17} className="shrink-0 text-[#0B3445]/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Poste, entreprise, compétence…"
                aria-label="Rechercher une offre"
                className="w-full !rounded-none !border-0 !bg-transparent !p-0 text-sm text-[#0B3445] !shadow-none placeholder:text-[#0B3445]/40 focus:!outline-none focus:!ring-0 focus:!shadow-none"
              />
              {search && (
                <button type="button" onClick={clearSearch} aria-label="Effacer la recherche" className="rounded-full p-1 text-[#0B3445]/40 transition hover:bg-rose-50 hover:text-rose-500">
                  <X size={15} />
                </button>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-white/80 px-4 py-3 text-sm font-bold text-[#0B3445]/75 ring-1 ring-white transition hover:bg-white">
              <input type="checkbox" checked={filterRemote} onChange={(e) => setFilterRemote(e.target.checked)} className="h-4 w-4 accent-[#16B8B1]" />
              <Home size={15} className="text-[#4F9BF0]" />
              Télétravail
            </label>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-6 py-3 text-sm font-extrabold text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.95)] transition hover:-translate-y-0.5 active:scale-95"
            >
              <Search size={15} />
              Rechercher
            </button>
          </form>

          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Type d'offre" className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button type="button" onClick={() => setFilterType("")} aria-pressed={!filterType} className={chipCls(!filterType)}>
                Tous les types
              </button>
              {Object.entries(OFFER_TYPES).map(([key, label]) => (
                <button key={key} type="button" onClick={() => setFilterType(filterType === key ? "" : key)} aria-pressed={filterType === key} className={chipCls(filterType === key)}>
                  {label}
                </button>
              ))}
            </div>

            {hasFilters && (
              <button type="button" onClick={resetAll} className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50">
                <X size={13} /> Réinitialiser
              </button>
            )}
          </div>
        </section>

        {/* ========== Fil d'offres + aperçu du marché ========== */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div className="min-w-0">
            {loading ? (
              <div className="grid gap-5 2xl:grid-cols-2" role="status" aria-label="Chargement des offres">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`${glass} h-72 animate-pulse bg-white/50`} />
                ))}
              </div>
            ) : offers.length === 0 ? (
              <div className={`${glass} px-6 py-16 text-center`}>
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-[#C9F3F5] to-[#E4DCFF] text-[#0F9691]">
                  <Newspaper size={26} />
                </span>
                <h2 className="mt-4 text-lg font-extrabold tracking-tight">Aucune offre trouvée</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#0B3445]/55">
                  Essayez d'autres mots-clés ou modifiez les filtres pour découvrir de nouvelles opportunités.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white/85 px-5 py-2.5 text-sm font-bold text-[#0B3445]/75 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691]"
                >
                  <RefreshCw size={14} /> Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid items-start gap-5 2xl:grid-cols-2">
                {offers.map((offer, i) => (
                  <div key={offer.id} className="act-rise" style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}>
                    <OfferCard offer={offer} onApply={() => setApplyOffer(offer)} onComment={() => setCommentOffer(offer)} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-5 xl:sticky xl:top-[104px]">
            <section className={`${glass} act-rise p-5`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55] shadow-[0_12px_22px_-12px_rgba(79,155,240,0.9)]">
                  <Briefcase size={17} />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold">Aperçu du marché</h2>
                  <p className="text-[11px] font-semibold text-[#0B3445]/45">D'après les offres affichées</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 divide-x divide-[#0B3445]/8 rounded-2xl bg-white/60 py-3 text-center ring-1 ring-white">
                {[
                  [offers.length, "Offres"],
                  [market.companies, "Entreprises"],
                  [market.remote, "Télétravail"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <p className="text-lg font-extrabold tabular-nums">{loading ? "…" : v}</p>
                    <p className="text-[10px] font-bold text-[#0B3445]/45">{l}</p>
                  </div>
                ))}
              </div>

              {market.types.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">Répartition par type</p>
                  <div className="space-y-2.5">
                    {market.types.map(([type, count]) => (
                      <div key={type}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0B3445]/65">{OFFER_TYPES[type] || type}</span>
                          <span className="font-extrabold tabular-nums">{count}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/[0.07]">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(count / offers.length) * 100}%`, background: TYPE_HEX[type] || "#16B8B1" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {market.topCities.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">Villes les plus actives</p>
                  <div className="flex flex-wrap gap-1.5">
                    {market.topCities.map(([city, count]) => (
                      <span key={city} className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-white">
                        <MapPin size={10} className="text-[#16B8B1]" /> {city}
                        <span className="text-[#0B3445]/40">· {count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="act-rise relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#16B8B1] via-[#4F9BF0] to-[#8B7CF0] p-5 text-white shadow-[0_24px_44px_-24px_rgba(22,184,177,0.75)]">
              <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/25 blur-2xl" />
              <h3 className="relative text-base font-extrabold">Boostez vos candidatures</h3>
              <p className="relative mt-2 text-xs font-medium leading-5 text-white/90">
                Un profil et un portfolio complets augmentent vos chances d'être retenu.
              </p>
              <Link to="/profile" className="group relative mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0B6F6B] shadow-lg transition hover:-translate-y-px active:scale-95">
                Compléter mon profil <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>

      {applyOffer && (
        <ApplyModal
          offer={applyOffer}
          onClose={() => setApplyOffer(null)}
          onSuccess={() => {
            setApplyOffer(null);
            showToast("Candidature envoyée : l'entreprise a bien reçu votre dossier.", "success");
          }}
        />
      )}

      {commentOffer && (
        <CommentModal
          offer={commentOffer}
          onClose={() => setCommentOffer(null)}
          onSuccess={() => {
            setCommentOffer(null);
            showToast("Commentaire publié.", "success");
          }}
        />
      )}
    </AppShell>
  );
}

/* ============================================
   CARTE : Offre
============================================ */

function OfferCard({ offer, onApply, onComment }) {
  const { showToast } = useToast();
  const { user } = useAuth();

  const [liked, setLiked] = useState(Boolean(offer.is_liked));
  const [likesCount, setLikesCount] = useState(offer.likes_count || 0);
  const [liking, setLiking] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const timeAgo = (dateStr) => {
    if (!dateStr) return "Date inconnue";

    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "Date inconnue";

    const diff = Math.max(0, Date.now() - date.getTime());
    const mins = Math.floor(diff / 60000);

    if (mins < 1) return "À l'instant";
    if (mins < 60) return `Il y a ${mins} min`;

    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Il y a ${hours} h`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `Il y a ${days} j`;

    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const handleLike = async () => {
    if (liking) return;

    setLiking(true);

    try {
      const res = await api.post(`/job-offers/${offer.id}/like`);
      setLiked(Boolean(res.data.liked));
      setLikesCount(Number(res.data.likes_count || 0));
    } catch (err) {
      showToast(
        err.response?.data?.message || "Impossible de mettre à jour le J'aime.",
        "error"
      );
    } finally {
      setLiking(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/actualite#offer-${offer.id}`;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Presse-papiers indisponible");
      }

      await navigator.clipboard.writeText(url);
      showToast("Lien copié dans le presse-papiers.", "success");

      api.post(`/job-offers/${offer.id}/share`).catch(() => {});
    } catch {
      showToast("Impossible de copier le lien.", "error");
    }
  };

  const company = offer.company;
  const isOwner = user?.id === company?.owner_user_id;
  const tone = TYPE_TONE[offer.offer_type] || "from-[#7CF0E8] to-[#16B8B1]";

  const duration = offer.duration_months ? `${offer.duration_months} mois` : offer.duration_text || null;
  const salary =
    offer.salary_min && offer.salary_max ? `${formatMoney(offer.salary_min)} – ${formatMoney(offer.salary_max)} Ar/mois`
    : offer.salary_min ? `Dès ${formatMoney(offer.salary_min)} Ar/mois`
    : offer.salary_max ? `Jusqu'à ${formatMoney(offer.salary_max)} Ar/mois`
    : null;
  const deadline = offer.application_deadline
    ? new Date(offer.application_deadline).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
    : null;

  const long = (offer.description || "").length > 220;

  return (
    <article
      id={`offer-${offer.id}`}
      className={`${glass} group relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_28px_50px_-26px_rgba(11,52,69,0.45)]`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${tone}`} />

      <div className="p-5 pl-6 sm:p-6 sm:pl-7">
        {/* Entreprise */}
        <div className="flex items-start gap-3.5">
          {company?.logo_path ? (
            <img
              src={`/storage/${company.logo_path}`}
              alt={company.name || "Logo de l'entreprise"}
              className="h-12 w-12 shrink-0 rounded-2xl border-2 border-white bg-white object-cover shadow-[0_10px_18px_-10px_rgba(11,52,69,0.5)]"
            />
          ) : (
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-lg font-extrabold text-[#06303A] shadow-[0_10px_18px_-10px_rgba(11,52,69,0.5)]`}>
              {company?.name?.charAt(0)?.toUpperCase() || <Building2 size={19} />}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold tracking-tight">{company?.name || "Entreprise"}</p>

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#0B3445]/45">
              <span className="inline-flex items-center gap-1"><Clock size={12} />{timeAgo(offer.created_at)}</span>
              {offer.city && <span className="inline-flex items-center gap-1"><MapPin size={12} />{offer.city}</span>}
              {offer.remote && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#4F9BF0]/12 px-2 py-0.5 text-[10px] font-bold text-[#1F5FB0]">
                  <Home size={10} /> Télétravail
                </span>
              )}
            </div>
          </div>

          <span className={`shrink-0 rounded-full bg-gradient-to-br ${tone} px-3 py-1 text-[11px] font-extrabold text-[#06303A]`}>
            {OFFER_TYPES[offer.offer_type] || offer.offer_type || "Opportunité"}
          </span>
        </div>

        {/* Contenu */}
        <div className="mt-4">
          <h2 className="text-lg font-extrabold leading-snug tracking-tight transition group-hover:text-[#0F9691]">{offer.title}</h2>

          {(duration || salary || deadline) && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {duration && <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-white"><Clock size={11} className="text-[#16B8B1]" />{duration}</span>}
              {salary && <span className="inline-flex items-center gap-1 rounded-lg bg-[#16B8B1]/12 px-2.5 py-1 text-[11px] font-extrabold text-[#0B6F6B]"><Banknote size={11} />{salary}</span>}
              {deadline && <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-white"><Calendar size={11} className="text-[#16B8B1]" />Limite {deadline}</span>}
            </div>
          )}

          <p className={`mt-3 whitespace-pre-line text-sm leading-7 text-[#0B3445]/70 ${expanded ? "" : "line-clamp-4"}`}>{offer.description}</p>
          {long && (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-[#0F9691] hover:underline">
              {expanded ? <>Voir moins <ChevronUp size={13} /></> : <>Voir plus <ChevronDown size={13} /></>}
            </button>
          )}
        </div>

        {likesCount > 0 && (
          <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#0B3445]/50">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-400 text-white"><Heart size={10} fill="currentColor" /></span>
            {likesCount} {likesCount > 1 ? "personnes aiment" : "personne aime"}
          </div>
        )}

        {/* Actions sociales */}
        <div className="mt-4 grid grid-cols-3 gap-1 border-t border-[#0B3445]/8 pt-3">
          <button
            type="button"
            onClick={handleLike}
            disabled={liking}
            aria-pressed={liked}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold transition active:scale-95 disabled:opacity-50 ${
              liked ? "bg-rose-50 text-rose-500" : "text-[#0B3445]/55 hover:bg-white/80 hover:text-rose-500"
            }`}
          >
            {liking ? <Loader2 size={15} className="animate-spin" /> : <Heart size={15} fill={liked ? "currentColor" : "none"} />}
            J'aime
          </button>

          <button type="button" onClick={onComment} className="inline-flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold text-[#0B3445]/55 transition hover:bg-white/80 hover:text-[#0F9691] active:scale-95">
            <MessageCircle size={15} /> Commenter
          </button>

          <button type="button" onClick={handleShare} className="inline-flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold text-[#0B3445]/55 transition hover:bg-white/80 hover:text-[#4F9BF0] active:scale-95">
            <Send size={15} /> Partager
          </button>
        </div>

        {!isOwner && (
          <button
            type="button"
            onClick={onApply}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-3 text-sm font-extrabold text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.95)] transition hover:-translate-y-0.5 active:scale-[0.99]"
          >
            Postuler à cette offre
            <ArrowUpRight size={16} />
          </button>
        )}
      </div>
    </article>
  );
}

/* ============================================
   MODAL : Postuler
============================================ */

function ApplyModal({ offer, onClose, onSuccess }) {
  const [form, setForm] = useState({
    cover_letter: "",
    portfolio_id: "",
    cv_path: "",
  });

  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get("/profile/me").then((r) => r.data).catch(() => null),
      api.get("/portfolio/my").then((r) => r.data).catch(() => null),
    ]).then(([p, pf]) => {
      if (!active) return;

      setProfile(p);
      setPortfolio(pf);

      setForm((prev) => ({
        ...prev,
        portfolio_id: pf?.id || "",
        cv_path: p?.cv_path || "",
      }));

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await api.post("/applications", {
        job_offer_id: offer.id,
        cover_letter: form.cover_letter.trim() || null,
        portfolio_id: form.portfolio_id || null,
        cv_path: form.cv_path || null,
      });

      onSuccess();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Erreur lors de l'envoi de votre candidature."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      icon={Send}
      size="md"
      busy={saving}
      onClose={onClose}
      title={offer.title}
      description={`Candidature · ${offer.company?.name || "Entreprise"}`}
      footer={
        <>
          <ModalButton onClick={onClose} disabled={saving}>Annuler</ModalButton>
          <ModalButton variant="primary" type="submit" form="apply-form" disabled={saving || loading || !profile}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {saving ? "Envoi en cours…" : "Envoyer ma candidature"}
          </ModalButton>
        </>
      }
    >
      {loading ? (
        <div className="flex flex-col items-center gap-3 py-10" role="status">
          <Loader2 className="animate-spin text-[#16B8B1]" size={30} />
          <p className="text-sm font-semibold text-[#0B3445]/55">Préparation du formulaire…</p>
        </div>
      ) : (
        <form id="apply-form" onSubmit={submit} className="space-y-5">
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-600">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!profile && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-semibold text-amber-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p>Vous n'avez pas encore de profil professionnel.</p>
                <Link to="/profile" className="mt-1 inline-block font-extrabold underline">Créer mon profil</Link>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="cover-letter" className="mb-2 block text-xs font-extrabold text-[#0B3445]/75">
              Lettre de motivation <span className="font-semibold text-[#0B3445]/40">(facultatif)</span>
            </label>
            <textarea
              id="cover-letter"
              rows={5}
              value={form.cover_letter}
              onChange={(e) => setForm({ ...form, cover_letter: e.target.value })}
              placeholder="Présentez votre motivation et expliquez pourquoi cette opportunité vous intéresse..."
              className="w-full resize-y rounded-2xl border border-[#0B3445]/12 bg-white/85 px-4 py-3 text-sm leading-6 text-[#0B3445] placeholder:text-[#0B3445]/40 transition focus:border-[#16B8B1] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#16B8B1]/15"
            />
          </div>

          {portfolio && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-3.5">
              <CheckCircle size={18} className="shrink-0 text-[#16B8B1]" />
              <div>
                <p className="text-sm font-extrabold text-[#0B6F6B]">Portfolio joint</p>
                <p className="mt-0.5 text-xs text-[#0B3445]/55">{portfolio.title || "Votre portfolio sera associé à la candidature."}</p>
              </div>
            </div>
          )}

          {profile?.cv_path && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 p-3.5">
              <FileText size={18} className="shrink-0 text-[#16B8B1]" />
              <div>
                <p className="text-sm font-extrabold text-[#0B6F6B]">CV disponible</p>
                <p className="mt-0.5 text-xs text-[#0B3445]/55">Votre CV sera joint à votre candidature.</p>
              </div>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}

/* ============================================
   MODAL : Commenter
============================================ */

function CommentModal({ offer, onClose, onSuccess }) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();

    if (!content.trim()) return;

    setError(null);
    setSaving(true);

    try {
      await api.post(`/job-offers/${offer.id}/comment`, {
        content: content.trim(),
      });

      onSuccess();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Erreur lors de l'envoi du commentaire."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      icon={MessageCircle}
      size="md"
      busy={saving}
      onClose={onClose}
      title="Commenter l'offre"
      description={offer.title}
      footer={
        <>
          <ModalButton onClick={onClose} disabled={saving}>Annuler</ModalButton>
          <ModalButton variant="primary" type="submit" form="comment-form" disabled={saving || !content.trim()}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {saving ? "Envoi en cours…" : "Envoyer le commentaire"}
          </ModalButton>
        </>
      }
    >
      <form id="comment-form" onSubmit={submit} className="space-y-4">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-600">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <label htmlFor="comment-content" className="block text-xs font-extrabold text-[#0B3445]/75">Votre commentaire</label>
        <textarea
          id="comment-content"
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Écrivez votre commentaire..."
          className="w-full resize-y rounded-2xl border border-[#0B3445]/12 bg-white/85 px-4 py-3 text-sm leading-6 text-[#0B3445] placeholder:text-[#0B3445]/40 transition focus:border-[#16B8B1] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#16B8B1]/15"
        />
      </form>
    </Modal>
  );
}