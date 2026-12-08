import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, X, RotateCcw, Building2, MapPin, CheckCircle, ArrowUpRight,
  Globe, Loader2, Layers, UserRound, ShieldCheck, TrendingUp, Home,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { card, asArray, fileUrl, OFFER_TYPES } from "./shared";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";
const sectorOf = (c) => c.sector || c.industry || "";

function Toggle({ active, onClick, icon: Icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
        active
          ? "bg-[#16B8B1]/15 text-[#0F9691] ring-1 ring-[#16B8B1]/40 dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]"
          : "bg-white/60 text-slate-600 ring-1 ring-white/80 hover:bg-white dark:bg-white/5 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/10"
      }`}
    >
      <Icon size={14} /> {children}
    </button>
  );
}

function CompanyCard({ company, index, onSelect }) {
  const [failed, setFailed] = useState(false);
  const logo = !failed ? company.logo_url || fileUrl(company.logo_path) : null;
  const location = [company.city, company.country].filter(Boolean).join(", ");
  const hiring = company.job_offers_count > 0 || company.is_hiring;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(company)}
      style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
      className={`${card} ts-fade group flex h-full min-h-[210px] w-full flex-col p-5 text-left transition hover:-translate-y-0.5 hover:ring-[#16B8B1]/40 hover:shadow-[0_14px_36px_-16px_rgba(16,42,67,0.2)]`}
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-50 p-1.5 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/10">
          {logo ? (
            <img src={logo} alt="" onError={() => setFailed(true)} className="h-full w-full object-contain" />
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-lg font-bold text-[#0B3445]">
              {(company.name || "?").charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">
            {company.name || "Entreprise"}
          </h4>
          {sectorOf(company) && <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{sectorOf(company)}</p>}
        </div>
        {company.is_verified && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#16B8B1]/10 px-2 py-1 text-[10px] font-semibold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
            <CheckCircle size={10} /> Vérifiée
          </span>
        )}
      </div>

      <p className="mt-4 line-clamp-3 min-h-[58px] text-[13px] leading-5 text-slate-500 dark:text-slate-400">
        {company.description || "Découvrez cette organisation et les opportunités qu'elle propose sur TalentShare."}
      </p>

      {(hiring || company.remote_friendly) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {hiring && <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-slate-600 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300"><TrendingUp size={10} />Recrute</span>}
          {company.remote_friendly && <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-slate-600 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300"><Home size={10} />Télétravail</span>}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#0B3445]/[0.07] pt-3.5 dark:border-white/5">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
          <MapPin size={12} className="shrink-0 text-[#16B8B1]" />{location || "Localisation non renseignée"}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0F9691] dark:text-[#16B8B1]">
          Voir le profil <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </button>
  );
}

export function CompaniesTab({ companies = [], onSelect }) {
  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyHiring, setOnlyHiring] = useState(false);
  const [onlyRemote, setOnlyRemote] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (onlyVerified && !c.is_verified) return false;
      if (onlyHiring && !(c.job_offers_count > 0 || c.is_hiring)) return false;
      if (onlyRemote && !c.remote_friendly) return false;
      if (!q) return true;
      return [c.name, sectorOf(c), c.city, c.country, c.description].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [companies, search, onlyVerified, onlyHiring, onlyRemote]);

  const hasFilters = Boolean(search.trim()) || onlyVerified || onlyHiring || onlyRemote;
  const reset = () => { setSearch(""); setOnlyVerified(false); setOnlyHiring(false); setOnlyRemote(false); };
  const verified = companies.filter((c) => c.is_verified).length;

  return (
    <div className={`${FONT} w-full space-y-4`}>
      <section className={`${card} p-4 sm:p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0B3445] dark:text-white">Le réseau des entreprises</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Explorez les organisations, leurs domaines d'activité et leurs opportunités.</p>
          </div>
          <div className="flex gap-2">
            {[[companies.length, "Entreprises"], [verified, "Vérifiées"]].map(([n, l]) => (
              <div key={l} className="flex items-baseline gap-2 rounded-xl bg-white/55 px-3.5 py-2 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
                <span className="text-base font-semibold tabular-nums text-[#0B3445] dark:text-white">{n}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{l}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block min-w-0 flex-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, secteur ou localisation… (appuyez sur /)"
              className="w-full rounded-xl border-0 bg-white/55 py-3 pl-11 pr-11 text-sm text-slate-700 outline-none ring-1 ring-white/80 transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10 dark:focus:ring-[#16B8B1]"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Effacer" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10">
                <X size={14} />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <Toggle active={onlyVerified} onClick={() => setOnlyVerified((v) => !v)} icon={ShieldCheck}>Vérifiées</Toggle>
            <Toggle active={onlyHiring} onClick={() => setOnlyHiring((v) => !v)} icon={TrendingUp}>Recrute</Toggle>
            <Toggle active={onlyRemote} onClick={() => setOnlyRemote((v) => !v)} icon={Home}>Télétravail</Toggle>
            {hasFilters && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/70 px-3.5 py-2.5 text-xs font-semibold text-slate-600 ring-1 ring-white/90 transition hover:bg-white dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
              >
                <RotateCcw size={13} /> Réinitialiser
              </button>
            )}
          </div>
        </div>
      </section>

      <p className="px-1 text-xs font-medium text-slate-500 dark:text-slate-400" aria-live="polite">
        {filtered.length} résultat{filtered.length > 1 ? "s" : ""}{hasFilters ? ` sur ${companies.length}` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className={`${card} px-6 py-16 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 dark:bg-white/5">
            <Building2 size={26} />
          </span>
          <p className="mt-4 text-sm font-semibold text-[#0B3445] dark:text-white">Aucune entreprise trouvée</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">Modifiez votre recherche ou retirez des filtres.</p>
          {hasFilters && (
            <button type="button" onClick={reset} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#16B8B1]/10 px-4 py-2 text-xs font-semibold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
              <RotateCcw size={13} /> Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((c, i) => <CompanyCard key={c.id} company={c} index={i} onSelect={onSelect} />)}
        </div>
      )}
    </div>
  );
}

export function CompanyModal({ company, onClose, showJobs = true, onSelectOffer }) {
  const { user } = useAuth();
  const [details, setDetails] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("about");
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.get(`/companies/${company.id}`).then((r) => r.data?.data || r.data).catch(() => company),
      showJobs ? api.get(`/job-offers?company_id=${company.id}`).then((r) => asArray(r.data)).catch(() => []) : Promise.resolve([]),
    ]).then(([c, j]) => { if (!cancelled) { setDetails(c); setJobs(j); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [company.id, showJobs]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const data = details || company;
  const isMember = user?.companies?.some((c) => Number(c.id) === Number(data.id));
  const location = [data.city, data.country].filter(Boolean).join(", ");
  const tabs = [["about", "À propos"], ...(showJobs ? [["jobs", `Offres (${jobs.length})`]] : [])];

  const description = data.description || "Aucune description n'a été renseignée pour le moment.";
  const isLongDesc = description.length > 250;
  const displayedDesc = showMore ? description : `${description.slice(0, 250)}${isLongDesc ? "..." : ""}`;

  return (
    <div className={`ts-root ${FONT} fixed inset-0 z-50 flex items-center justify-center bg-[#0B3445]/35 p-3 backdrop-blur-md sm:p-6`} onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        className="ts-pop flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[30px] bg-white/90 shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white backdrop-blur-2xl dark:bg-[#0E2038]/95 dark:ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <header className="relative shrink-0 border-b border-[#0B3445]/[0.07] bg-gradient-to-br from-[#A8EDE8]/45 via-white/40 to-[#BBDFFF]/45 px-6 py-5 dark:border-white/10 dark:from-white/5 dark:to-white/5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 ring-1 ring-white shadow-[0_10px_22px_-12px_rgba(11,52,69,0.45)]">
              <img
                src={fileUrl(data.logo_path)} alt="" className="h-full w-full rounded-xl object-contain"
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name || "?")}&background=16B8B1&color=fff&bold=true`; }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words text-base font-extrabold text-[#0B3445] dark:text-white">{data.name || "Entreprise"}</h2>
                {data.is_verified && <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-bold text-[#0F9691]"><CheckCircle size={11} /> Vérifiée</span>}
                {isMember && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3445] ring-1 ring-white/90"><UserRound size={12} /> Membre de l'équipe</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                {location && <span className="flex items-center gap-1.5"><MapPin size={13} className="text-[#16B8B1]" />{location}</span>}
                {(data.sector || data.industry) && <span className="flex items-center gap-1.5"><Building2 size={13} className="text-[#16B8B1]" />{data.sector || data.industry}</span>}
                {data.website && (
                  <a href={data.website.startsWith("http") ? data.website : `https://${data.website}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[#0F9691] hover:underline">
                    <Globe size={13} /> Site web <ArrowUpRight size={12} />
                  </a>
                )}
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3445]/5 text-[#0B3445] transition hover:bg-[#0B3445]/10 dark:bg-white/10 dark:text-white">
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Onglets */}
        <nav className="flex shrink-0 gap-1 border-b border-[#0B3445]/[0.07] px-5 dark:border-white/10">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`border-b-2 px-3 py-3.5 text-sm font-semibold transition ${tab === id ? "border-[#16B8B1] text-[#0F9691] dark:text-[#16B8B1]" : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400"}`}>
              {label}
            </button>
          ))}
        </nav>

        {/* Contenu */}
        <main className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex min-h-48 items-center justify-center"><Loader2 className="animate-spin text-[#16B8B1]" size={28} /></div>
          ) : tab === "about" ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="rounded-2xl bg-white/55 p-5 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
                <h4 className="mb-2 text-sm font-semibold text-[#0B3445] dark:text-white">
                  À propos de {data.name || "l'entreprise"}
                </h4>
                <p className="whitespace-pre-line break-words text-sm leading-7 text-slate-600 dark:text-slate-300">
                  {displayedDesc}
                </p>
                {isLongDesc && (
                  <button onClick={() => setShowMore(!showMore)} className="mt-3 text-xs font-semibold text-[#0F9691] hover:underline dark:text-[#16B8B1]">
                    {showMore ? "Voir moins" : "Voir plus"}
                  </button>
                )}
              </div>

              <div className="grid content-start gap-4">
                <div className="rounded-2xl bg-white/55 p-4 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><Building2 size={15} /></span>
                    <p className="text-sm font-semibold text-[#0B3445] dark:text-white">Secteur</p>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    {data.sector || data.industry || "Secteur d'activité non précisé"}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/55 p-4 ring-1 ring-white/80 dark:bg-white/5 dark:ring-white/5">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><MapPin size={15} /></span>
                    <p className="text-sm font-semibold text-[#0B3445] dark:text-white">Localisation</p>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    {location || "Localisation non renseignée"}
                  </p>
                </div>
              </div>
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl bg-white/55 px-5 py-14 text-center dark:bg-white/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm dark:bg-white/10"><Layers size={22} /></span>
              <p className="mt-3 text-sm text-slate-500">Cette entreprise n'a pas d'offre disponible actuellement.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSelectOffer?.(job.id); }}
                  className="group flex min-h-36 flex-col justify-between rounded-2xl bg-white/55 p-4 text-left ring-1 ring-white/80 transition hover:bg-white hover:shadow-md hover:ring-[#16B8B1]/40 dark:bg-white/5 dark:ring-white/5 dark:hover:bg-white/10"
                >
                  <div>
                    <span className="inline-flex rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[10px] font-semibold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
                      {OFFER_TYPES[job.offer_type] || "Emploi"}
                    </span>
                    <h4 className="mt-3 break-words text-sm font-semibold leading-6 text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white">
                      {job.title || "Offre sans titre"}
                    </h4>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin size={12} className="text-[#16B8B1]" />
                    <span className="truncate">{job.city || "Localisation non précisée"}</span>
                    <span className="ml-auto inline-flex items-center gap-0.5 font-semibold text-[#0F9691] dark:text-[#16B8B1]">Voir l'offre <ArrowUpRight size={12} /></span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>
      </section>
    </div>
  );
}