import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  X, SlidersHorizontal, RotateCcw, Plus, MapPin, Search, Award, Users,
  Laptop, Banknote, Zap, Heart, Bookmark,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import JobOffers from "./JobOffers";
import BrowseResourceRequests from "./BrowseResourceRequests";
import {
  ExplorerStyles,
  SelectBox,
  FilterDrawer,
  DrawerSection,
  OptionPill,
  SearchField
} from "../components/explorer/ExplorerKit";
import { useAuth } from "../context/AuthContext";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { PubStyle, ViewSwitch } from "../components/publications/PublicationsKit";

const TABS = [
  {
    id: "offers", label: "Recrutement", icon:Award,
    hint: "Stages, alternances et emplois",
    placeholder: "Rechercher une offre, une entreprise, une ville…",
  },
  {
    id: "requests", label: "Demandes de talents", icon: Users,
    hint: "Missions et besoins en compétences",
    placeholder: "Rechercher une demande, un talent, une compétence…",
  },
];

const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

/* Filtre rapide : mêmes états que le tiroir, accessible en un clic */
function Toggle({ active, onClick, icon: Icon, children, tone = "teal" }) {
  const on = tone === "rose"
    ? "border-rose-200 bg-rose-50 text-rose-600"
    : "border-[#16B8B1]/50 bg-[#16B8B1]/12 text-[#0B7F7A] dark:text-[#5EE0DA]";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
        active ? on : "border-white/90 bg-white/60 text-slate-600 hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
      }`}
    >
      <Icon size={13} fill={active && tone === "rose" ? "currentColor" : "none"} />
      {children}
    </button>
  );
}

export default function Explorer() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") === "requests" ? "requests" : "offers";
  const currentTab = TABS.find((t) => t.id === activeTab);

  const [searchQuery, setSearchQuery] = useState("");
  const deferredQuery = useDeferredValue(searchQuery);

  const inputRef = useRef(null);
  const [view, setView] = useState("grid");
  const [sortBy, setSortBy] = useState("recent");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // ÉTATS DES FILTRES GLOBAUX (pour le Drawer)
  const [citySearch, setCitySearch] = useState("");
  const [onlyRemote, setOnlyRemote] = useState(false);
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [onlyPaid, setOnlyPaid] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Nombre de résultats par onglet
  const [counts, setCounts] = useState({ offers: 0, requests: 0 });
  const setOffersCount = useCallback((n) => setCounts((p) => (p.offers === n ? p : { ...p, offers: n })), []);
  const setRequestsCount = useCallback((n) => setCounts((p) => (p.requests === n ? p : { ...p, requests: n })), []);
  const totalResults = counts[activeTab];

  useEffect(() => {
    const handleShortcut = (event) => {
      const tag = document.activeElement?.tagName || "";
      if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag) && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const handleTabChange = (id) => {
    if (id === activeTab) return;
    // Le tri par date limite n'existe que pour les offres
    if (id === "requests" && sortBy === "deadline") setSortBy("recent");
    setSearchParams({ tab: id });
  };

  const triggerRefresh = () => {
    setRefreshing(true);
    setRefreshKey(prev => prev + 1);
    setTimeout(() => setRefreshing(false), 800);
  };

  const resetFilters = () => {
    setCitySearch("");
    setOnlyRemote(false);
    setOnlyUrgent(false);
    setOnlyPaid(false);
    setShowSavedOnly(false);
  };

  const isCompany = user?.role === "company";

  // Compte le nombre de filtres actifs pour le badge
  const activeFiltersCount = [
    citySearch.trim() ? 1 : 0,
    onlyRemote ? 1 : 0,
    onlyUrgent ? 1 : 0,
    onlyPaid ? 1 : 0,
    showSavedOnly ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const savedLabel = activeTab === "offers" ? "Mes favoris" : "Mes sauvegardes";
  const SavedIcon = activeTab === "offers" ? Heart : Bookmark;

  const toolBtn =
    "flex h-[46px] shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white/75 text-slate-600 shadow-sm transition-all duration-200 hover:bg-white hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-white/5 dark:text-slate-300";

  return (
    <AppShell>
      <ExplorerStyles />
      <JakartaStyle />
      <PubStyle />
      <main className={`${JAKARTA} w-full bg-transparent text-[#102D43] dark:text-slate-200`}>
        <div className="w-full max-w-none px-4 pb-14 pt-4 sm:px-6 lg:px-8">

          {/* ============ SECTIONS ============ */}
          <div role="tablist" aria-label="Section" className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-[820px]">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab.id)}
                  className={`group flex items-center gap-3 rounded-2xl border p-3 pr-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25 ${
                    active
                      ? "border-[#36CFC9]/60 bg-white shadow-[0_16px_32px_-22px_rgba(15,150,145,.6)]"
                      : "border-white/80 bg-white/45 hover:bg-white/80"
                  }`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-[#16B8B1]/10 text-[#0B7F7A]"}`}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-[#102D43]">{tab.label}</span>
                    <span className="block truncate text-[11px] font-medium text-slate-500">{tab.hint}</span>
                  </span>
                  <span className={`flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-extrabold tabular-nums ${active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-slate-200/70 text-slate-500"}`}>
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* ============ BARRE D'OUTILS (reste sous l'en-tête de l'application) ============ */}
          <div className={`sticky top-[92px] z-20 rounded-2xl p-3 sm:p-3.5 ${GLASS}`}>
            <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">

              {/* Recherche */}
              <div className="group relative w-full lg:max-w-[520px] lg:flex-1">
                <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#16B8B1]" />
                <input
                  ref={inputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={currentTab.placeholder}
                  aria-label="Rechercher"
                  className="h-[46px] w-full rounded-xl border border-white/90 bg-white/80 pl-11 pr-12 text-[14px] font-medium text-[#102D43] outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500 [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchQuery ? (
                  <button type="button" onClick={() => setSearchQuery("")} aria-label="Effacer la recherche" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 dark:hover:bg-white/10">
                    <X size={15} />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/90 bg-white px-1.5 py-0.5 text-[11px] font-bold text-slate-400 sm:block dark:border-white/10 dark:bg-white/5">/</kbd>
                )}
              </div>

              <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 lg:flex-nowrap">
                {/* FILTRES */}
                <button
                  onClick={() => setDrawerOpen(true)}
                  className={`flex h-[46px] shrink-0 items-center gap-2 rounded-xl border px-4 text-[13px] font-bold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
                    activeFiltersCount > 0
                      ? "border-[#16B8B1]/50 bg-[#16B8B1]/12 text-[#0B7F7A] dark:text-[#16B8B1]"
                      : "border-white/90 bg-white/75 text-slate-600 hover:bg-white hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                  }`}
                >
                  <SlidersHorizontal size={15} />
                  Filtres
                  {activeFiltersCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2CC4BE] px-1.5 text-[11px] font-extrabold text-[#062B33]">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                {/* TRI */}
                <div className="shrink-0">
                  <SelectBox value={sortBy} onChange={setSortBy} label="Trier par">
                    <option value="recent">Plus récentes</option>
                    {activeTab === "offers" && <option value="deadline">Date limite proche</option>}
                    <option value="title">Ordre alphabétique</option>
                  </SelectBox>
                </div>

                {/* VUE */}
                <ViewSwitch value={view} onChange={setView} />

                {/* ACTUALISER */}
                <button onClick={triggerRefresh} aria-label="Actualiser" className={`${toolBtn} w-[46px]`}>
                  <RotateCcw size={16} className={refreshing ? "animate-spin" : ""} />
                </button>

                {/* PUBLIER (Uniquement pour les entreprises sur l'onglet Offres) */}
                {isCompany && activeTab === "offers" && (
                  <button className="inline-flex h-[46px] shrink-0 items-center justify-center rounded-xl bg-[#2CC4BE] px-5 text-[13px] font-extrabold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#22B3AD] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30">
                    <Plus size={15} className="mr-1.5" strokeWidth={3} /> Publier
                  </button>
                )}
              </div>
            </div>

            {/* Filtres rapides + ville active */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#102D43]/[.07] pt-3 dark:border-white/10">
              <Toggle active={onlyRemote} onClick={() => setOnlyRemote((v) => !v)} icon={Laptop}>Télétravail</Toggle>
              {activeTab === "offers" ? (
                <Toggle active={onlyPaid} onClick={() => setOnlyPaid((v) => !v)} icon={Banknote}>Rémunération indiquée</Toggle>
              ) : (
                <Toggle active={onlyUrgent} onClick={() => setOnlyUrgent((v) => !v)} icon={Zap} tone="rose">Urgent</Toggle>
              )}
              <Toggle active={showSavedOnly} onClick={() => setShowSavedOnly((v) => !v)} icon={SavedIcon} tone="rose">{savedLabel}</Toggle>

              {citySearch.trim() && (
                <button
                  type="button"
                  onClick={() => setCitySearch("")}
                  className="group inline-flex h-8 items-center gap-1.5 rounded-full bg-[#16B8B1]/12 pl-3 pr-2 text-xs font-bold text-[#0B7F7A] transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <MapPin size={12} /> {citySearch.trim()}
                  <X size={13} className="opacity-60 group-hover:opacity-100" />
                </button>
              )}

              {activeFiltersCount > 0 && (
                <button type="button" onClick={resetFilters} className="ml-1 text-xs font-bold text-slate-400 underline-offset-4 hover:text-slate-700 hover:underline dark:hover:text-white">
                  Tout effacer
                </button>
              )}
            </div>
          </div>

          {/* ============ CONTENU ============ */}
          <div className="mt-6 w-full">
            <section role="tabpanel" hidden={activeTab !== "offers"}>
              <JobOffers
                embedded
                sharedSearch={deferredQuery}
                externalView={view}
                externalSort={sortBy}
                refreshKey={refreshKey}
                externalCitySearch={citySearch}
                externalOnlyRemote={onlyRemote}
                externalOnlyPaid={onlyPaid}
                externalShowSavedOnly={showSavedOnly}
                onCountChange={setOffersCount}
              />
            </section>

            <section role="tabpanel" hidden={activeTab !== "requests"}>
              <BrowseResourceRequests
                embedded
                sharedSearch={deferredQuery}
                externalView={view}
                externalSort={sortBy}
                refreshKey={refreshKey}
                externalCitySearch={citySearch}
                externalOnlyRemote={onlyRemote}
                externalOnlyUrgent={onlyUrgent}
                externalShowSavedOnly={showSavedOnly}
                onCountChange={setRequestsCount}
              />
            </section>
          </div>
        </div>

        {/* TIROIR DE FILTRES */}
        <FilterDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          activeCount={activeFiltersCount}
          onReset={resetFilters}
          resultCount={totalResults}
        >
          <DrawerSection title="Critères">
            <div className="flex flex-wrap gap-2">
              <OptionPill active={onlyRemote} onClick={() => setOnlyRemote(v => !v)}>Télétravail</OptionPill>

              {activeTab === "offers" ? (
                <OptionPill active={onlyPaid} onClick={() => setOnlyPaid(v => !v)}>Rémunération indiquée</OptionPill>
              ) : (
                <OptionPill active={onlyUrgent} onClick={() => setOnlyUrgent(v => !v)}>Urgent</OptionPill>
              )}

              <OptionPill active={showSavedOnly} onClick={() => setShowSavedOnly(v => !v)}>
                {savedLabel}
              </OptionPill>
            </div>
          </DrawerSection>

          <DrawerSection title="Localisation">
            <SearchField value={citySearch} onChange={setCitySearch} placeholder="Ville ou pays" icon={MapPin} />
          </DrawerSection>
        </FilterDrawer>
      </main>
    </AppShell>
  );
}