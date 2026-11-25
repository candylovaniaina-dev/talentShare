import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { X, ChevronDown, SlidersHorizontal, LayoutGrid, List, RotateCcw, Plus, MapPin, Search } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import JobOffers from "./JobOffers";
import BrowseResourceRequests from "./BrowseResourceRequests";
import {
  ExplorerStyles,
  FONT,
  SelectBox,
  FilterDrawer,
  DrawerSection,
  OptionPill,
  SearchField
} from "../components/explorer/ExplorerKit";
import { useAuth } from "../context/AuthContext";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";

const TABS = [
  { id: "offers", label: "Recrutement" },
  { id: "requests", label: "Demandes de talents" },
];

export default function Explorer() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") === "requests" ? "requests" : "offers";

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

  // Nombre de résultats pour le bouton "Voir résultat"
  const [totalResults, setTotalResults] = useState(0);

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

  const handleTabChange = (e) => {
    setSearchParams({ tab: e.target.value });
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

  // Puces de filtres actifs (affichage uniquement, mêmes setters que le tiroir)
  const chips = [
    citySearch.trim() && { key: "city", label: citySearch.trim(), clear: () => setCitySearch("") },
    onlyRemote && { key: "remote", label: "Télétravail", clear: () => setOnlyRemote(false) },
    onlyPaid && { key: "paid", label: "Rémunération indiquée", clear: () => setOnlyPaid(false) },
    onlyUrgent && { key: "urgent", label: "Urgent", clear: () => setOnlyUrgent(false) },
    showSavedOnly && { key: "saved", label: activeTab === "offers" ? "Mes favoris" : "Mes sauvegardes", clear: () => setShowSavedOnly(false) },
  ].filter(Boolean);

  const iconBtn =
    "flex h-[44px] shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-[#16B8B1] hover:text-[#0F9691] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-[#0B1F33] dark:text-slate-300 dark:hover:border-[#16B8B1]/50 dark:hover:text-[#16B8B1]";

  return (
    <AppShell>
      <ExplorerStyles />
      <JakartaStyle />
      <main className={`${JAKARTA} min-h-screen bg-[#F3F6FC] text-[#10243A] dark:bg-[#0A1230] dark:text-slate-200`}>
        <div className="mx-auto w-full max-w-[1680px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">

          {/* ============ BARRE D'OUTILS ============ */}
          <div className="sticky top-2 z-30 rounded-[26px] border border-white/60 bg-white/85 p-3 shadow-[0_10px_40px_rgba(15,35,60,0.07)] backdrop-blur-xl dark:border-white/10 dark:bg-[#131E47]/85 sm:p-3.5">
            <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">

              {/* Recherche */}
              <div className="relative w-full lg:w-[320px] lg:shrink-0">
                <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Rechercher…  ( / )"
                  className="h-[44px] w-full rounded-2xl border border-transparent bg-[#F3F6FC] pl-11 pr-10 text-[14px] font-medium text-[#18314D] outline-none transition placeholder:text-slate-400 hover:border-[#D8E2EE] focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/10 dark:bg-[#0A1230] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#0A1230] [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")} aria-label="Effacer la recherche" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 dark:hover:bg-white/10">
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Onglets : sélecteur mobile */}
              <div className="relative w-full sm:hidden">
                <select
                  value={activeTab}
                  onChange={handleTabChange}
                  className="h-[44px] w-full appearance-none rounded-2xl border border-slate-200 bg-white pl-4 pr-10 text-[14px] font-bold text-[#102B43] outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/10 dark:border-white/10 dark:bg-[#0B1F33] dark:text-white"
                >
                  {TABS.map((tab) => (
                    <option key={tab.id} value={tab.id}>{tab.label}</option>
                  ))}
                </select>
                <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Onglets : segmenté desktop */}
              <div role="tablist" aria-label="Section" className="hidden rounded-2xl bg-[#F3F6FC] p-1 dark:bg-[#0A1230] sm:inline-flex">
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSearchParams({ tab: tab.id })}
                      className={`h-[36px] whitespace-nowrap rounded-xl px-4 text-[13px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
                        active
                          ? "bg-white text-[#0F2340] shadow-sm dark:bg-[#16B8B1] dark:text-[#0F2340]"
                          : "text-slate-500 hover:text-[#0F2340] dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-1 items-center justify-end gap-2 overflow-x-auto pb-0.5 lg:pb-0">
                {/* FILTRES */}
                <button
                  onClick={() => setDrawerOpen(true)}
                  className={`flex h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-4 text-[13px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
                    activeFiltersCount > 0
                      ? "border-[#16B8B1]/40 bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"
                      : "border-slate-200 bg-white text-slate-600 hover:border-[#16B8B1] dark:border-white/10 dark:bg-[#0B1F33] dark:text-slate-300"
                  }`}
                >
                  <SlidersHorizontal size={15} />
                  Filtres
                  {activeFiltersCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#16B8B1] px-1.5 text-[11px] font-extrabold text-[#0F2340]">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                {/* TRI */}
                <div className="shrink-0">
                  <SelectBox value={sortBy} onChange={setSortBy} label="Trier par">
                    <option value="recent">Plus récentes</option>
                    <option value="title">Ordre alphabétique</option>
                  </SelectBox>
                </div>

                {/* VUE */}
                <div className="flex h-[44px] shrink-0 items-center rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0B1F33]">
                  <button onClick={() => setView("grid")} aria-label="Vue grille" aria-pressed={view === "grid"} className={`flex h-full w-9 items-center justify-center rounded-xl transition ${view === "grid" ? "bg-[#0F2340] text-white dark:bg-[#16B8B1] dark:text-[#0F2340]" : "text-slate-400 hover:text-slate-700 dark:hover:text-white"}`}><LayoutGrid size={15} /></button>
                  <button onClick={() => setView("list")} aria-label="Vue liste" aria-pressed={view === "list"} className={`flex h-full w-9 items-center justify-center rounded-xl transition ${view === "list" ? "bg-[#0F2340] text-white dark:bg-[#16B8B1] dark:text-[#0F2340]" : "text-slate-400 hover:text-slate-700 dark:hover:text-white"}`}><List size={15} /></button>
                </div>

                {/* ACTUALISER */}
                <button onClick={triggerRefresh} aria-label="Actualiser" className={`${iconBtn} w-[44px]`}>
                  <RotateCcw size={16} className={refreshing ? "animate-spin" : ""} />
                </button>

                {/* PUBLIER (Uniquement pour les entreprises sur l'onglet Offres) */}
                {isCompany && activeTab === "offers" && (
                  <button className="inline-flex h-[44px] shrink-0 items-center justify-center rounded-2xl bg-[#16B8B1] px-5 text-[13px] font-extrabold text-[#0F2340] shadow-[0_8px_20px_rgba(22,184,177,0.28)] transition hover:-translate-y-0.5 hover:bg-[#0F9691] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30">
                    <Plus size={15} className="mr-1.5" strokeWidth={3} /> Publier
                  </button>
                )}
              </div>
            </div>

            {/* Filtres actifs */}
            {chips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.clear}
                    className="group inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/10 py-1 pl-3 pr-2 text-xs font-bold text-[#0F9691] transition hover:bg-rose-50 hover:text-rose-600 dark:text-[#16B8B1] dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                  >
                    {chip.label}
                    <X size={13} className="opacity-60 group-hover:opacity-100" />
                  </button>
                ))}
                <button type="button" onClick={resetFilters} className="ml-1 text-xs font-bold text-slate-400 underline-offset-4 hover:text-slate-700 hover:underline dark:hover:text-white">
                  Tout effacer
                </button>
              </div>
            )}
          </div>

          {/* ============ CONTENU ============ */}
          <div className="mt-6">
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
                onCountChange={setTotalResults}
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
                onCountChange={setTotalResults}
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
                {activeTab === "offers" ? "Mes favoris" : "Mes sauvegardes"}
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