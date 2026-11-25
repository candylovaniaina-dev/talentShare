/* Emplacement : src/pages/ExploreDashboard.jsx
 * Refonte design uniquement : mêmes appels API (/job-offers, /resource-requests, /profile/me),
 * mêmes filtres, mêmes modales, même logique de candidature.
 * Police : Plus Jakarta Sans · Palette : #0B2235 / #163650 / #16B8B1 / #3478E8
 * Messages : succès en plein écran, erreurs en modale (plus de toast). */

import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search, MapPin, Clock, Building2,
  X, Check, ChevronDown, Calendar, Users, Zap,
  ShieldCheck, Loader2, Bookmark,
  Home, SlidersHorizontal, GraduationCap, ArrowRight, AlertCircle,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import { useAuth } from "../context/AuthContext";
import { FeedbackHost, notify as showToast } from "../components/ui/Feedback";
import CreateResourceRequestModal from "./CreateResourceRequest";
import useDebounce from "../hooks/useDebounce";
import api from "../services/api";

/* ============================================================
   CONFIG
============================================================ */
const TABS = [
  { id: "jobs",     label: "Offres d'emploi" },
  { id: "requests", label: "Demandes" },
];

const OFFER_TYPES = {
  internship: "Stage", apprenticeship: "Alternance",
  junior_mission: "Mission junior", first_job: "Premier emploi",
  full_time: "Temps plein", part_time: "Temps partiel",
  freelance: "Freelance", mission: "Mission",
};

const SORTS = [
  { id: "recent",   label: "Plus récents" },
  { id: "relevant", label: "Pertinence" },
];

const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
};

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.xd-root,.xd-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes xdRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes xdFade{from{opacity:0}to{opacity:1}}
@keyframes xdPop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
.xd-rise{animation:xdRise .4s cubic-bezier(.2,.7,.2,1) both}
.xd-fade{animation:xdFade .2s ease both}
.xd-pop{animation:xdPop .28s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.xd-rise,.xd-fade,.xd-pop{animation:none!important}}
`;

const card =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(11,34,53,0.04)] dark:border-white/10 dark:bg-[#131E47]";
const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-2 focus:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-[#0A1230] dark:text-white";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";
const btnSecondary =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[13px] font-semibold text-[#0B2235] transition hover:border-[#16B8B1]/60 hover:text-[#0F9691] active:scale-95 dark:border-white/10 dark:bg-transparent dark:text-slate-200";

/* ============================================================
   PAGE PRINCIPALE
============================================================ */
export default function ExploreDashboard() {
  const { user } = useAuth();
  const [showCreateRequest, setShowCreateRequest] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState(searchParams.get("tab") || "jobs");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);

  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [sort, setSort] = useState("recent");
  const [showFilters, setShowFilters] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  const [applyOffer, setApplyOffer] = useState(null);
  const [detailOffer, setDetailOffer] = useState(null);

  const activeFiltersCount = [country, city, remoteOnly, urgentOnly].filter(Boolean).length;

  useEffect(() => {
    setSearchParams({ tab }, { replace: true });
  }, [tab, setSearchParams]);

  useEffect(() => {
    api.get("/profile/me")
      .then((res) => setProfile(res.data))
      .catch(() => setProfile(null));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {
      search: debouncedSearch || undefined,
      country: country || undefined,
      city: city || undefined,
      remote: remoteOnly || undefined,
      urgency: urgentOnly ? "urgent" : undefined,
      per_page: 30,
    };

    const promises = [
      tab === "jobs"
        ? api.get("/job-offers", { params }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      tab === "requests"
        ? api.get("/resource-requests", { params }).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
    ];

    Promise.all(promises)
      .then(([jobsRes, reqRes]) => {
        setJobs(asArray(jobsRes.data));
        setRequests(asArray(reqRes.data));
      })
      .finally(() => setLoading(false));
  }, [tab, debouncedSearch, country, city, remoteOnly, urgentOnly]);

  const clearFilters = () => {
    setCountry(""); setCity(""); setRemoteOnly(false); setUrgentOnly(false);
  };

  const items = tab === "jobs" ? jobs : requests;
  const totalCount = tab === "jobs" ? jobs.length : requests.length;

  const initials = (user?.name || profile?.user?.name || "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const refreshJobs = () => {
    const params = { per_page: 30 };
    api.get("/job-offers", { params }).then((res) => setJobs(asArray(res.data)));
  };

  return (
    <AppShell>
      <style>{STYLES}</style>
      <FeedbackHost />

      <div className="xd-root min-h-screen bg-[#F3F6FC] px-3 pb-12 pt-5 text-[#0B2235] transition-colors duration-300 dark:bg-transparent dark:text-white sm:px-5 sm:pt-7 lg:px-7">
        <div className="mx-auto max-w-[1280px]">

          {/* Titre compact */}
          <div className="mb-5">
            <h1 className="text-xl font-bold tracking-tight text-[#0B2235] dark:text-white sm:text-2xl">Explorer</h1>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Découvrez les opportunités et les besoins qui correspondent à votre profil.
            </p>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">

            {/* COLONNE PRINCIPALE */}
            <div className="min-w-0 space-y-4">

              {/* Barre de recherche & Filtres */}
              <div className={`${card} p-2`}>
                <div className="flex flex-col items-center gap-2 sm:flex-row">
                  <div className="relative w-full flex-1">
                    <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rechercher une offre, une entreprise, une compétence..."
                      className="w-full rounded-xl bg-transparent py-3 pl-11 pr-10 text-sm font-medium text-[#0B2235] outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                    />
                    {search && (
                      <button onClick={() => setSearch("")} aria-label="Effacer la recherche" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-white/10">
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  <div className="h-px w-full bg-slate-100 dark:bg-white/10 sm:h-8 sm:w-px" />
                  <button
                    onClick={() => setShowFilters((s) => !s)}
                    aria-expanded={showFilters}
                    className={`flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-[13px] font-semibold transition active:scale-95 sm:w-auto ${
                      showFilters || activeFiltersCount > 0
                        ? "bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"
                        : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5"
                    }`}
                  >
                    <SlidersHorizontal size={15} />
                    Filtres
                    {activeFiltersCount > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#16B8B1] px-1 text-[10px] font-bold text-[#0B2235]">
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Panneau de filtres */}
                {showFilters && (
                  <div className="xd-fade mt-2 grid gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-[#0A1230] sm:grid-cols-2">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#16B8B1] dark:border-white/10 dark:bg-[#131E47]">
                      <MapPin size={14} className="text-slate-400" />
                      <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pays"
                        className="w-full bg-transparent text-sm font-medium text-[#0B2235] outline-none placeholder:text-slate-400 dark:text-white" />
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#16B8B1] dark:border-white/10 dark:bg-[#131E47]">
                      <MapPin size={14} className="text-slate-400" />
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ville"
                        className="w-full bg-transparent text-sm font-medium text-[#0B2235] outline-none placeholder:text-slate-400 dark:text-white" />
                    </div>

                    <button
                      onClick={() => setRemoteOnly(!remoteOnly)}
                      aria-pressed={remoteOnly}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition active:scale-[0.98] ${
                        remoteOnly ? "border-[#16B8B1] bg-[#16B8B1]/10" : "border-slate-200 bg-white dark:border-white/10 dark:bg-[#131E47]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Home size={14} className={remoteOnly ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-400"} />
                        <span className={remoteOnly ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-500 dark:text-slate-400"}>Télétravail</span>
                      </span>
                      {remoteOnly && <Check size={14} className="text-[#0F9691] dark:text-[#16B8B1]" />}
                    </button>

                    <button
                      onClick={() => setUrgentOnly(!urgentOnly)}
                      aria-pressed={urgentOnly}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition active:scale-[0.98] ${
                        urgentOnly ? "border-rose-400 bg-rose-500/10" : "border-slate-200 bg-white dark:border-white/10 dark:bg-[#131E47]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Zap size={14} className={urgentOnly ? "text-rose-500" : "text-slate-400"} />
                        <span className={urgentOnly ? "text-rose-500" : "text-slate-500 dark:text-slate-400"}>Urgent</span>
                      </span>
                      {urgentOnly && <Check size={14} className="text-rose-500" />}
                    </button>

                    {activeFiltersCount > 0 && (
                      <button
                        onClick={clearFilters}
                        className="flex justify-center rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-500 transition hover:bg-rose-50 dark:border-rose-500/20 dark:hover:bg-rose-500/10 sm:col-span-2"
                      >
                        Effacer les filtres
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Onglets */}
              <div className="flex items-center gap-1 border-b border-slate-200 dark:border-white/10">
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      aria-current={active ? "page" : undefined}
                      className={`relative px-4 py-3 text-[13px] font-semibold transition ${
                        active
                          ? "text-[#0B2235] dark:text-white"
                          : "text-slate-500 hover:text-[#0B2235] dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      {t.label}
                      {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#16B8B1]" />}
                    </button>
                  );
                })}
              </div>

              {/* Compteur et Tri */}
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
                  {loading ? (
                    <span className="flex items-center gap-2"><Loader2 size={14} className="animate-spin text-[#16B8B1]" /> Chargement...</span>
                  ) : (
                    <><b className="font-bold text-[#0B2235] dark:text-white">{totalCount}</b> résultat{totalCount > 1 ? "s" : ""}</>
                  )}
                </p>
                <div className="relative">
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Trier les résultats"
                    className="appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2 pr-9 text-xs font-semibold text-[#0B2235] outline-none transition hover:border-slate-300 focus:border-[#16B8B1] dark:border-white/10 dark:bg-[#131E47] dark:text-white"
                  >
                    {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {/* Liste des résultats */}
              {loading ? (
                <div className="space-y-3.5">
                  {[...Array(3)].map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-white dark:bg-white/5" />)}
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-white/15 dark:bg-[#131E47]/60">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 dark:bg-white/5">
                    <Search size={26} />
                  </span>
                  <p className="mt-4 text-base font-bold text-[#0B2235] dark:text-white">Aucun résultat</p>
                  <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                    Essayez de modifier vos critères de recherche.
                  </p>
                  {activeFiltersCount > 0 && (
                    <button onClick={clearFilters} className="mt-4 text-sm font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">
                      Réinitialiser les filtres
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {items.map((item, i) => (
                    <div key={item.id} className="xd-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                      {tab === "jobs" ? (
                        <JobCard
                          job={item}
                          onApply={(o) => setApplyOffer(o)}
                          onDetails={(o) => setDetailOffer(o)}
                        />
                      ) : <RequestCard request={item} />}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* COLONNE LATÉRALE */}
            <aside className="space-y-4 lg:sticky lg:top-5">

              {/* Carte Profil */}
              {profile && (
                <div className={`${card} p-6 text-center`}>
                  {profile?.avatar_path ? (
                    <img
                      src={`/storage/${profile.avatar_path}`}
                      alt={profile?.user?.name || user?.name}
                      className="mx-auto h-20 w-20 rounded-full border-4 border-[#F3F6FC] object-cover shadow-sm dark:border-[#0A1230]"
                    />
                  ) : (
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#F3F6FC] bg-[#16B8B1] text-2xl font-bold text-[#0B2235] shadow-sm dark:border-[#0A1230]">
                      {initials}
                    </div>
                  )}
                  <p className="mt-4 text-base font-bold text-[#0B2235] dark:text-white">
                    {profile?.user?.name || user?.name}
                  </p>
                  {profile?.headline && (
                    <p className="mt-1 text-sm font-semibold text-[#0F9691] dark:text-[#16B8B1]">
                      {profile.headline}
                    </p>
                  )}
                  {(profile?.city || profile?.university) && (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
                      {profile?.city && (
                        <p className="flex items-center justify-center gap-2">
                          <MapPin size={13} className="text-slate-400" />
                          {profile.city}
                        </p>
                      )}
                      {profile?.university && (
                        <p className="flex items-center justify-center gap-2">
                          <GraduationCap size={13} className="text-slate-400" />
                          {profile.university}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Carte Action (Publier) */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2235] to-[#163650] p-5 text-white shadow-[0_16px_40px_-18px_rgba(11,34,53,0.7)]">
                <span className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#16B8B1]/25 blur-2xl" />
                <div className="relative">
                  <p className="text-base font-bold">
                    {user?.role === "company" ? "Besoin d'un talent ?" : "Cherchez-vous un stage ?"}
                  </p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-slate-300">
                    {user?.role === "company"
                      ? "Publiez votre besoin en 2 minutes et laissez les talents venir à vous."
                      : "Publiez votre recherche et laissez les entreprises vous découvrir."}
                  </p>
                  <button
                    onClick={() => setShowCreateRequest(true)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-3 text-[13px] font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95"
                  >
                    Publier un besoin <ArrowRight size={15} />
                  </button>
                </div>
              </div>

            </aside>
          </div>
        </div>
      </div>

      {/* MODALES */}
      {applyOffer && (
        <ApplyModal
          offer={applyOffer}
          onClose={() => setApplyOffer(null)}
          onSuccess={() => {
            setApplyOffer(null);
            showToast("Candidature envoyée", "success");
            refreshJobs();
          }}
        />
      )}

      {detailOffer && (
        <OfferDetailModal
          offer={detailOffer}
          onClose={() => setDetailOffer(null)}
          onApply={() => {
            const o = detailOffer;
            setDetailOffer(null);
            setApplyOffer(o);
          }}
        />
      )}

      {showCreateRequest && (
        <CreateResourceRequestModal
          onClose={() => setShowCreateRequest(false)}
          onSuccess={() => {
            // Le message de succès est affiché en plein écran par la modale de création
            setShowCreateRequest(false);
          }}
        />
      )}
    </AppShell>
  );
}

/* ============================================================
   CARTE : OFFRE D'EMPLOI
============================================================ */
function Logo({ company }) {
  const initials = company?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2);

  return company?.logo_path ? (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10">
      <img src={`/storage/${company.logo_path}`} alt={company.name} className="h-full w-full object-contain p-1" />
    </div>
  ) : (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B2235] to-[#163650] text-base font-bold text-white">
      {initials || <Building2 size={20} />}
    </div>
  );
}

function JobCard({ job, onApply, onDetails }) {
  const [saved, setSaved] = useState(false);

  return (
    <div className={`${card} group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:shadow-[0_16px_32px_-16px_rgba(11,34,53,0.25)]`}>
      <span className="absolute inset-y-0 left-0 w-1 bg-[#3478E8]" />

      <div className="flex items-start gap-4 pl-1">
        <Logo company={job.company} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <button
              onClick={() => onDetails?.(job)}
              className="block truncate text-left text-base font-bold text-[#0B2235] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]"
            >
              {job.title}
            </button>
            <button
              onClick={(e) => { e.preventDefault(); setSaved(!saved); }}
              aria-label={saved ? "Retirer des favoris" : "Enregistrer l'offre"}
              className={`shrink-0 rounded-lg p-2 transition ${saved ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5"}`}
            >
              <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{job.company?.name}</span>
            {job.company?.is_verified && <ShieldCheck size={14} className="text-[#16B8B1]" />}
          </div>

          {/* Tags */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {job.city && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                <MapPin size={12} /> {job.city}{job.country && `, ${job.country}`}
              </span>
            )}
            {job.remote && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#3478E8] dark:bg-[#3478E8]/10 dark:text-blue-300">
                <Home size={12} /> Télétravail
              </span>
            )}
            {job.offer_type && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#16B8B1]/10 px-2.5 py-1 text-xs font-semibold text-[#0F9691] dark:text-[#16B8B1]">
                {OFFER_TYPES[job.offer_type] || job.offer_type}
              </span>
            )}
          </div>

          {job.description && (
            <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {job.description}
            </p>
          )}

          {/* Actions */}
          <div className="mt-4 flex items-center gap-2.5">
            <button onClick={() => onApply?.(job)} className={btnPrimary}>
              Postuler
            </button>
            <button onClick={() => onDetails?.(job)} className={btnSecondary}>
              Détails
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   CARTE : DEMANDE
============================================================ */
function RequestCard({ request }) {
  const isUrgent = request.urgency === "urgent";

  return (
    <div className={`${card} group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:shadow-[0_16px_32px_-16px_rgba(11,34,53,0.25)]`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${isUrgent ? "bg-rose-400" : "bg-[#16B8B1]"}`} />

      <div className="flex items-start gap-4 pl-1">
        <Logo company={request.company} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/resource-requests/${request.id}`} className="truncate text-base font-bold text-[#0B2235] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">
              {request.title}
            </Link>
            {isUrgent && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                <Zap size={10} /> Urgent
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{request.company?.name}</span>
            {request.company?.is_verified && <ShieldCheck size={14} className="text-[#16B8B1]" />}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {request.city && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                <MapPin size={12} /> {request.city}
              </span>
            )}
            {request.proposals_count > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                <Users size={12} /> {request.proposals_count} proposition{request.proposals_count > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {request.description && (
            <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {request.description}
            </p>
          )}

          <div className="mt-4 flex items-center gap-2.5">
            <Link to={`/resource-requests/${request.id}`} className={btnPrimary}>
              Proposer un profil
            </Link>
            <Link to={`/resource-requests/${request.id}`} className={btnSecondary}>
              Détails
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   COQUILLE DE MODALE
============================================================ */
function ModalFrame({ onClose, size = "max-w-2xl", header, children, footer }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="xd-root xd-fade fixed inset-0 z-50 flex items-center justify-center bg-[#0B2235]/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={`xd-pop flex max-h-[92vh] w-full ${size} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]`}
        onClick={(e) => e.stopPropagation()}
      >
        {header}
        {children}
        {footer}
      </div>
    </div>
  );
}

function ModalHeader({ eyebrow, title, subtitle, onClose, left }) {
  return (
    <div className="relative flex items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#0B2235] to-[#163650] px-6 py-5">
      <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-2xl" />
      {left}
      <div className="relative min-w-0 flex-1">
        {eyebrow && <p className="text-[11px] font-semibold text-[#16B8B1]">{eyebrow}</p>}
        <h2 className="mt-0.5 truncate text-lg font-bold tracking-tight text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 truncate text-[11px] font-medium text-white/70">{subtitle}</p>}
      </div>
      <button
        onClick={onClose}
        aria-label="Fermer"
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"
      >
        <X size={17} />
      </button>
    </div>
  );
}

/* ============================================================
   MODAL : DÉTAILS DE L'OFFRE
============================================================ */
function OfferDetailModal({ offer, onClose, onApply }) {
  const { user } = useAuth();
  const isOwner = user?.id === offer.company?.owner_user_id;

  const logo = offer.company?.logo_path ? (
    <img
      src={`/storage/${offer.company.logo_path}`}
      alt={offer.company.name}
      className="relative h-11 w-11 shrink-0 rounded-xl bg-white object-contain p-1"
    />
  ) : (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg font-bold text-[#16B8B1]">
      {offer.company?.name?.charAt(0)?.toUpperCase() || "?"}
    </div>
  );

  return (
    <ModalFrame
      onClose={onClose}
      header={
        <ModalHeader
          left={logo}
          eyebrow={OFFER_TYPES[offer.offer_type] || offer.offer_type}
          title={offer.company?.name || "Entreprise"}
          subtitle={`${offer.city || ""}${offer.remote ? " · Télétravail" : ""}`}
          onClose={onClose}
        />
      }
      footer={
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5 dark:border-white/5 dark:bg-white/5">
          <button onClick={onClose} className={btnSecondary}>
            Fermer
          </button>

          {!isOwner && user?.role !== "company" && (
            <button onClick={onApply} className={btnPrimary}>
              Postuler
            </button>
          )}

          {isOwner && (
            <span className="text-xs font-semibold text-slate-400">
              C'est votre publication
            </span>
          )}
        </div>
      }
    >
      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-7">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B2235] dark:text-white">
          {offer.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {offer.city && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 dark:bg-white/10"><MapPin size={13} /> {offer.city}{offer.country && `, ${offer.country}`}</span>
          )}
          {offer.remote && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[#3478E8] dark:bg-[#3478E8]/10 dark:text-blue-300">
              <Home size={13} /> Télétravail
            </span>
          )}
          {offer.application_deadline && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 dark:bg-white/10">
              <Calendar size={13} /> Avant le {new Date(offer.application_deadline).toLocaleDateString("fr-FR")}
            </span>
          )}
          {offer.created_at && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 dark:bg-white/10">
              <Clock size={13} /> Publié le {new Date(offer.created_at).toLocaleDateString("fr-FR")}
            </span>
          )}
        </div>

        <div className="mt-7 border-t border-slate-100 pt-6 dark:border-white/10">
          <h3 className="mb-3 text-sm font-bold text-[#0B2235] dark:text-white">
            Description du poste
          </h3>
          <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
            {offer.description || "Aucune description fournie."}
          </p>
        </div>
      </div>
    </ModalFrame>
  );
}

/* ============================================================
   MODAL : POSTULER
============================================================ */
function ApplyModal({ offer, onClose, onSuccess }) {
  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");

  const MIN_LENGTH = 20;

  useEffect(() => {
    Promise.all([
      api.get("/profile/me").then(r => r.data).catch(() => null),
      api.get("/portfolio/my").then(r => r.data).catch(() => null),
    ]).then(([p, pf]) => {
      setProfile(p);
      setPortfolio(pf);
      setLoading(false);
    });
  }, []);

  const tooShort = coverLetter.trim().length > 0 && coverLetter.trim().length < MIN_LENGTH;
  const canSubmit = profile && coverLetter.trim().length >= MIN_LENGTH;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!profile) {
      setError("Vous devez d'abord créer votre profil professionnel.");
      return;
    }
    if (coverLetter.trim().length < MIN_LENGTH) {
      setError(`La lettre de motivation doit contenir au moins ${MIN_LENGTH} caractères.`);
      return;
    }
    setSaving(true);
    try {
      await api.post("/applications", {
        job_offer_id: offer.id,
        cover_letter: coverLetter.trim(),
        portfolio_id: portfolio?.id || null,
        cv_path: profile?.cv_path || null,
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la candidature.");
    } finally {
      setSaving(false);
    }
  };

  const remaining = MIN_LENGTH - coverLetter.trim().length;

  return (
    <ModalFrame
      onClose={onClose}
      size="max-w-lg"
      header={<ModalHeader eyebrow="Postuler" title={offer.title} subtitle={`chez ${offer.company?.name}`} onClose={onClose} />}
    >
      <form onSubmit={submit} className="flex-1 space-y-5 overflow-y-auto p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-[#16B8B1]" size={28} />
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}
            {!profile && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-medium text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                Vous n'avez pas de profil. <Link to="/profile" className="font-bold underline">Créez-le d'abord</Link>.
              </div>
            )}

            <div>
              <label className="mb-2 flex items-center justify-between text-xs font-semibold text-[#0B2235] dark:text-white">
                <span>Lettre de motivation *</span>
                <span className={`tabular-nums ${tooShort ? "text-amber-500" : coverLetter.length >= MIN_LENGTH ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-400"}`}>
                  {coverLetter.length} / {MIN_LENGTH} car. min
                </span>
              </label>
              <textarea
                rows={5}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Expliquez pourquoi cette offre vous intéresse..."
                className={`w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm font-medium leading-6 text-[#0B2235] outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 dark:bg-[#0A1230] dark:text-white ${
                  tooShort
                    ? "border-amber-400 focus:border-amber-500 focus:ring-amber-400/20"
                    : coverLetter.length >= MIN_LENGTH
                    ? "border-[#16B8B1]/60 focus:border-[#16B8B1] focus:ring-[#16B8B1]/20"
                    : "border-slate-200 focus:border-[#16B8B1] focus:ring-[#16B8B1]/20 dark:border-white/10"
                }`}
              />
              {tooShort && (
                <p className="mt-1.5 text-xs font-semibold text-amber-500">
                  Encore {remaining} caractère{remaining > 1 ? "s" : ""} minimum
                </p>
              )}
            </div>

            {profile?.cv_path && (
              <div className="rounded-xl border border-teal-200/60 bg-teal-50/60 p-3.5 text-sm font-semibold text-teal-700 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
                Votre CV sera joint automatiquement.
              </div>
            )}

            <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-5 dark:border-white/10">
              <button type="button" onClick={onClose} className="rounded-xl px-5 py-2.5 text-[13px] font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5">
                Annuler
              </button>
              <button type="submit" disabled={saving || !canSubmit} className={btnPrimary}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : null}
                {saving ? "Envoi..." : "Envoyer ma candidature"}
              </button>
            </div>
          </>
        )}
      </form>
    </ModalFrame>
  );
}