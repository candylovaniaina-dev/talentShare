import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, SlidersHorizontal, X, MapPin, GraduationCap, ShieldCheck, FolderOpen,
  Users, CalendarCheck, Clock, RefreshCw,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import TalentProfileModal from "../components/talents/TalentProfileModal";
import { PubStyle, IconTile, TONES } from "../components/publications/PublicationsKit";
import api from "../services/api";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";

const LEVEL_STEP = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
const LEVEL_LABEL = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert" };

const EDU_OPTIONS = [
  { v: 0, l: "Tous les niveaux" },
  { v: 1, l: "Baccalauréat et +" },
  { v: 2, l: "Bac+2 et +" },
  { v: 3, l: "Licence (Bac+3) et +" },
  { v: 4, l: "Master (Bac+5) et +" },
  { v: 5, l: "Doctorat" },
];

const SORTS = [
  { v: "relevance", l: "Pertinence" },
  { v: "recent", l: "Plus récents" },
  { v: "education", l: "Niveau d'études" },
  { v: "experience", l: "Expérience" },
  { v: "skills", l: "Nombre de compétences" },
  { v: "name", l: "Nom (A → Z)" },
];

const norm = (s) =>
  String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const imgUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `/storage/${String(p).replace(/^\/?(storage\/)?/, "")}`);

const fmtExp = (months) => {
  if (!months || months < 1) return "Débutant";
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} an${y > 1 ? "s" : ""}` : null, m ? `${m} mois` : null].filter(Boolean).join(" ");
};

const inputCls =
  "w-full rounded-xl border border-white/90 bg-white/80 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 hover:bg-white focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white";

const panel =
  "rounded-3xl border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

/* ------------------------------ Petits blocs ------------------------------ */

function StatItem({ label, value, icon: Icon, tone }) {
  const t = TONES[tone] || TONES.teal;
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${t.from}26`, color: t.to }}>
        <Icon size={16} />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="text-xl font-extrabold tabular-nums text-[#102D43] dark:text-white">{value}</p>
        <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }) {
  return (
    <div className="border-t border-[#102D43]/[.07] pt-4 first:border-0 first:pt-0 dark:border-white/10">
      <p className="mb-2.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">{title}</p>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-1.5 text-left text-[13px] font-semibold text-slate-600 dark:text-slate-300"
    >
      {label}
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-[#2CC4BE]" : "bg-slate-200 dark:bg-white/15"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function LevelBars({ step }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={`h-1 w-2.5 rounded-full ${n <= step ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10"}`} />
      ))}
    </span>
  );
}

/* --------------------------------- Carte --------------------------------- */

function TalentCard({ t, selectedKeys, onOpen }) {
  const [imgErr, setImgErr] = useState(false);
  const src = imgUrl(t.avatar_path);
  const isStudent = t.profile_type === "student";
  const initials = (t.name || "?").split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  const topSkills = [...t.skills]
    .sort(
      (a, b) =>
        (selectedKeys.includes(norm(b.name)) ? 1 : 0) - (selectedKeys.includes(norm(a.name)) ? 1 : 0) ||
        (LEVEL_STEP[b.level] || 0) - (LEVEL_STEP[a.level] || 0)
    )
    .slice(0, 5);

  return (
    <article className={`${panel} pub-rise group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-[#36CFC9]/60 hover:bg-white/90 hover:shadow-[0_26px_50px_-26px_rgba(15,150,145,.45)]`}>
      <div className="flex flex-1 flex-col bg-gradient-to-b from-[#DDF8F7]/60 to-transparent p-5">
        <div className="flex items-start gap-3.5">
          {src && !imgErr ? (
            <img src={src} alt={t.name} onError={() => setImgErr(true)} className="h-14 w-14 shrink-0 rounded-2xl bg-white object-cover shadow-md ring-2 ring-white" />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#36CFC9] to-[#0F9691] text-lg font-extrabold text-white shadow-md ring-2 ring-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-[15px] font-extrabold text-[#102D43] dark:text-white">{t.name}</h3>
              {t.is_verified && <ShieldCheck size={15} className="shrink-0 text-[#16B8B1]" />}
            </div>
            <p className="mt-0.5 line-clamp-1 text-[13px] font-semibold text-[#0F9691] dark:text-[#5EE0DA]">{t.headline || "Profil talent"}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${isStudent ? "bg-sky-100 text-sky-700" : "bg-[#16B8B1]/12 text-[#0B7F7A]"}`}>
                {isStudent ? "Jeune talent" : "Professionnel"}
              </span>
              {t.available && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <CalendarCheck size={10} /> Disponible
                </span>
              )}
            </div>
          </div>
        </div>

        {/* infos clés */}
        <dl className="mt-4 grid gap-2 text-xs">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
            <GraduationCap size={14} className="shrink-0 text-[#16B8B1]" />
            <span className="min-w-0 truncate font-semibold text-slate-700 dark:text-slate-200">
              {t.education_label || "Études non renseignées"}
              {t.latest_institution && <span className="font-medium text-slate-400"> · {t.latest_institution}</span>}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
              <Clock size={13} className="shrink-0 text-sky-500" />
              <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{fmtExp(t.experience_months)}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
              <MapPin size={13} className="shrink-0 text-amber-500" />
              <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{t.city || t.country || "—"}</span>
            </div>
          </div>
        </dl>

        {/* compétences */}
        {topSkills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {topSkills.map((s) => {
              const on = selectedKeys.includes(norm(s.name));
              return (
                <span
                  key={s.id}
                  title={LEVEL_LABEL[s.level] || ""}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                    on
                      ? "bg-[#16B8B1]/15 text-[#0B7F7A] ring-[#16B8B1]/40"
                      : "bg-white/70 text-slate-600 ring-white/90 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                  }`}
                >
                  {s.name}
                  {s.level && <LevelBars step={LEVEL_STEP[s.level] || 2} />}
                </span>
              );
            })}
            {t.skills.length > 5 && <span className="self-center text-[11px] font-semibold text-slate-400">+{t.skills.length - 5}</span>}
          </div>
        )}

        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={() => onOpen(t.id)}
            className="w-full rounded-xl bg-[#2CC4BE] px-4 py-2.5 text-[12px] font-bold text-[#062B33] shadow-[0_10px_20px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD] active:scale-[0.98]"
          >
            Voir le profil
          </button>
        </div>
      </div>
    </article>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function Talents() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [q, setQ] = useState("");
  const [skills, setSkills] = useState([]); // clés normalisées
  const [skillQuery, setSkillQuery] = useState("");
  const [minSkillLevel, setMinSkillLevel] = useState(0);
  const [edu, setEdu] = useState(0);
  const [minYears, setMinYears] = useState(0);
  const [type, setType] = useState("");
  const [city, setCity] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyPortfolio, setOnlyPortfolio] = useState(false);
  const [sort, setSort] = useState("relevance");
  const [limit, setLimit] = useState(12);
  const [openId, setOpenId] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get("/talents/directory")
      .then((res) => setItems(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch((err) => setError(err.response?.data?.message || "Impossible de charger les talents."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    setLimit(12);
  }, [q, skills, minSkillLevel, edu, minYears, type, city, onlyAvailable, onlyVerified, onlyPortfolio, sort]);

  /* facettes calculées automatiquement à partir des données */
  const skillFacets = useMemo(() => {
    const map = new Map();
    items.forEach((t) =>
      t.skills.forEach((s) => {
        const key = norm(s.name);
        const e = map.get(key) || { key, name: s.name, count: 0 };
        e.count += 1;
        map.set(key, e);
      })
    );
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [items]);

  const cities = useMemo(() => [...new Set(items.map((t) => t.city).filter(Boolean))].sort(), [items]);

  const visibleFacets = useMemo(() => {
    const nq = norm(skillQuery);
    const list = nq ? skillFacets.filter((f) => f.key.includes(nq)) : skillFacets;
    return list.slice(0, nq ? 30 : 14);
  }, [skillFacets, skillQuery]);

  const filtered = useMemo(() => {
    const nq = norm(q);

    const list = items.filter((t) => {
      if (nq) {
        const hay = norm([t.name, t.headline, t.city, t.latest_degree, t.latest_institution, ...t.skills.map((s) => s.name)].join(" "));
        if (!hay.includes(nq)) return false;
      }
      if (skills.length) {
        const ok = skills.every((k) => t.skills.some((s) => norm(s.name) === k && (LEVEL_STEP[s.level] || 2) >= minSkillLevel));
        if (!ok) return false;
      }
      if (edu && t.education_level < edu) return false;
      if (minYears && t.experience_months < minYears * 12) return false;
      if (type === "student" && t.profile_type !== "student") return false;
      if (type === "pro" && t.profile_type === "student") return false;
      if (city && t.city !== city) return false;
      if (onlyAvailable && !t.available) return false;
      if (onlyVerified && !t.is_verified) return false;
      if (onlyPortfolio && !(t.portfolio_slug || t.portfolio_url)) return false;
      return true;
    });

    const completeness = (t) =>
      (t.avatar_path ? 2 : 0) + (t.headline ? 2 : 0) + (t.bio ? 1 : 0) + (t.skills.length ? 1 : 0) +
      (t.is_verified ? 2 : 0) + (t.portfolio_slug || t.portfolio_url ? 2 : 0) + (t.available ? 1 : 0);

    const sorters = {
      relevance: (a, b) => completeness(b) - completeness(a),
      recent: (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0),
      education: (a, b) => b.education_level - a.education_level || b.experience_months - a.experience_months,
      experience: (a, b) => b.experience_months - a.experience_months,
      skills: (a, b) => b.skills.length - a.skills.length,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...list].sort(sorters[sort] || sorters.relevance);
  }, [items, q, skills, minSkillLevel, edu, minYears, type, city, onlyAvailable, onlyVerified, onlyPortfolio, sort]);

  const activeCount =
    skills.length + (edu ? 1 : 0) + (minYears ? 1 : 0) + (type ? 1 : 0) + (city ? 1 : 0) +
    (onlyAvailable ? 1 : 0) + (onlyVerified ? 1 : 0) + (onlyPortfolio ? 1 : 0) + (minSkillLevel ? 1 : 0);

  const resetAll = () => {
    setQ(""); setSkills([]); setSkillQuery(""); setMinSkillLevel(0); setEdu(0); setMinYears(0);
    setType(""); setCity(""); setOnlyAvailable(false); setOnlyVerified(false); setOnlyPortfolio(false);
  };

  const toggleSkill = (key) => setSkills((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  /* Rappel des filtres actifs, chacun supprimable d'un clic */
  const chips = [
    ...skills.map((k) => ({ key: `s-${k}`, label: skillFacets.find((f) => f.key === k)?.name || k, clear: () => toggleSkill(k) })),
    minSkillLevel && { key: "lvl", label: `Niveau ${["", "", "intermédiaire", "avancé", "expert"][minSkillLevel]}+`, clear: () => setMinSkillLevel(0) },
    edu && { key: "edu", label: EDU_OPTIONS.find((o) => o.v === edu)?.l, clear: () => setEdu(0) },
    minYears && { key: "yrs", label: `${minYears} an${minYears > 1 ? "s" : ""} d'expérience et +`, clear: () => setMinYears(0) },
    type && { key: "type", label: type === "student" ? "Jeunes talents" : "Professionnels", clear: () => setType("") },
    city && { key: "city", label: city, clear: () => setCity("") },
    onlyAvailable && { key: "av", label: "Disponibles", clear: () => setOnlyAvailable(false) },
    onlyVerified && { key: "ve", label: "Vérifiés", clear: () => setOnlyVerified(false) },
    onlyPortfolio && { key: "po", label: "Avec portfolio", clear: () => setOnlyPortfolio(false) },
  ].filter(Boolean);

  const stats = useMemo(
    () => ({
      total: items.length,
      available: items.filter((t) => t.available).length,
      portfolio: items.filter((t) => t.portfolio_slug || t.portfolio_url).length,
      verified: items.filter((t) => t.is_verified).length,
    }),
    [items]
  );

  const filtersPanel = (
    <div className="space-y-4">
      <FilterGroup title="Compétences">
        <input value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} placeholder="Chercher une compétence…" className={inputCls} />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {visibleFacets.map((f) => {
            const on = skills.includes(f.key);
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => toggleSkill(f.key)}
                aria-pressed={on}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ring-1 transition active:scale-95 ${
                  on
                    ? "bg-[#2CC4BE] text-[#062B33] ring-[#2CC4BE]"
                    : "bg-white/70 text-slate-600 ring-white/90 hover:ring-[#16B8B1]/50 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                }`}
              >
                {f.name} <span className="opacity-60">{f.count}</span>
              </button>
            );
          })}
          {visibleFacets.length === 0 && <p className="text-xs text-slate-400">Aucune compétence trouvée.</p>}
        </div>
        <select value={minSkillLevel} onChange={(e) => setMinSkillLevel(Number(e.target.value))} className={`${inputCls} mt-3`} aria-label="Niveau minimum en compétence">
          <option value={0}>Niveau de compétence : tous</option>
          <option value={2}>Intermédiaire et +</option>
          <option value={3}>Avancé et +</option>
          <option value={4}>Expert</option>
        </select>
      </FilterGroup>

      <FilterGroup title="Niveau d'études">
        <select value={edu} onChange={(e) => setEdu(Number(e.target.value))} className={inputCls}>
          {EDU_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
      </FilterGroup>

      <FilterGroup title="Expérience">
        <select value={minYears} onChange={(e) => setMinYears(Number(e.target.value))} className={inputCls}>
          <option value={0}>Toutes</option>
          <option value={1}>1 an et +</option>
          <option value={3}>3 ans et +</option>
          <option value={5}>5 ans et +</option>
        </select>
      </FilterGroup>

      <FilterGroup title="Profil">
        <div className="flex gap-1 rounded-xl bg-white/60 p-1 ring-1 ring-white/80 dark:bg-white/5">
          {[["", "Tous"], ["student", "Jeunes talents"], ["pro", "Pros"]].map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setType(v)}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${type === v ? "bg-white text-[#102D43] shadow-sm dark:bg-[#16B8B1]" : "text-slate-500 dark:text-slate-400"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <select value={city} onChange={(e) => setCity(e.target.value)} className={`${inputCls} mt-2.5`}>
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </FilterGroup>

      <FilterGroup title="Critères">
        <Toggle checked={onlyAvailable} onChange={() => setOnlyAvailable((v) => !v)} label="Disponibles" />
        <Toggle checked={onlyVerified} onChange={() => setOnlyVerified((v) => !v)} label="Profils vérifiés" />
        <Toggle checked={onlyPortfolio} onChange={() => setOnlyPortfolio((v) => !v)} label="Avec portfolio" />
      </FilterGroup>
    </div>
  );

  return (
    <AppShell>
      <PubStyle />
      <div className={`${FONT} w-full max-w-none space-y-4 bg-transparent px-3 py-4 sm:px-5 lg:px-7`}>
        <div className="grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
          {/* ---------- Filtres ---------- */}
          <aside className={`${panel} p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto ${filtersOpen ? "block" : "hidden lg:block"}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IconTile icon={SlidersHorizontal} accent={TONES.navy} size="sm" />
                <div>
                  <p className="text-sm font-extrabold text-[#102D43] dark:text-white">Filtres</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{activeCount} actif{activeCount > 1 ? "s" : ""}</p>
                </div>
              </div>
              {activeCount > 0 && (
                <button type="button" onClick={resetAll} className="text-xs font-bold text-[#0F9691] hover:underline">Réinitialiser</button>
              )}
            </div>
            {filtersPanel}
          </aside>

          {/* ---------- Résultats ---------- */}
          <section className="min-w-0 space-y-3">
            {/* indicateurs compacts */}
            <div className={`grid grid-cols-2 divide-x divide-y divide-[#102D43]/[.07] overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-y-0 ${panel}`}>
              <StatItem label="Talents" value={stats.total} icon={Users} tone="blue" />
              <StatItem label="Disponibles" value={stats.available} icon={CalendarCheck} tone="teal" />
              <StatItem label="Avec portfolio" value={stats.portfolio} icon={FolderOpen} tone="amber" />
              <StatItem label="Vérifiés" value={stats.verified} icon={ShieldCheck} tone="violet" />
            </div>

            {/* barre de contrôle flottante */}
            <div className={`${panel} rounded-2xl p-2.5 sm:p-3`}>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <label className="flex min-h-11 flex-1 items-center gap-3 rounded-xl border border-white/90 bg-white/80 px-4 transition focus-within:border-[#16B8B1] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5">
                  <Search size={16} className="shrink-0 text-[#16B8B1]" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Nom, métier, compétence, école, ville…"
                    className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400 dark:text-white"
                  />
                  {q && <button type="button" onClick={() => setQ("")} aria-label="Effacer" className="text-slate-400 hover:text-slate-700"><X size={14} /></button>}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((v) => !v)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/90 bg-white/75 px-4 text-[13px] font-semibold text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"
                  >
                    <SlidersHorizontal size={15} /> Filtres{activeCount > 0 && ` (${activeCount})`}
                  </button>
                  <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier par" className={`${inputCls} !w-auto min-h-11`}>
                    {SORTS.map((s) => <option key={s.v} value={s.v}>Trier : {s.l}</option>)}
                  </select>
                  <button type="button" onClick={load} aria-label="Actualiser" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/90 bg-white/75 text-slate-500 transition hover:bg-white hover:text-[#0F9691] dark:border-white/10">
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#102D43]/[.07] pt-2.5 dark:border-white/10">
                <p className="mr-1 text-[13px] font-medium text-slate-500 dark:text-slate-400" aria-live="polite">
                  <strong className="font-extrabold text-[#102D43] dark:text-white">{filtered.length}</strong> talent{filtered.length > 1 ? "s" : ""} trouvé{filtered.length > 1 ? "s" : ""}
                </p>
                {chips.map((c) => (
                  <button key={c.key} type="button" onClick={c.clear} className="group inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 px-3 py-1 text-[11px] font-bold text-[#0B7F7A] transition hover:bg-rose-50 hover:text-rose-600">
                    {c.label} <X size={11} className="opacity-60 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
                <button type="button" onClick={load} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm">Réessayer</button>
              </div>
            )}

            {loading && items.length === 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="pub-skel h-72 rounded-3xl" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className={`${panel} px-6 py-14 text-center`}>
                <div className="flex justify-center"><IconTile icon={Search} accent={TONES.teal} size="lg" /></div>
                <h3 className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">Aucun talent ne correspond</h3>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">Essayez d'élargir vos critères ou de retirer certains filtres.</p>
                {activeCount > 0 || q ? (
                  <button type="button" onClick={resetAll} className="mt-5 rounded-xl bg-[#2CC4BE] px-5 py-2.5 text-xs font-bold text-[#062B33]">Tout réinitialiser</button>
                ) : null}
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {filtered.slice(0, limit).map((t) => (
                    <TalentCard key={t.id} t={t} selectedKeys={skills} onOpen={setOpenId} />
                  ))}
                </div>
                {limit < filtered.length && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setLimit((l) => l + 12)}
                      className="rounded-xl border border-white/90 bg-white/80 px-6 py-3 text-[13px] font-bold text-[#102D43] shadow-sm transition hover:bg-white hover:text-[#0F9691] active:scale-95"
                    >
                      Voir plus ({filtered.length - limit} restants)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {openId && (
        <TalentProfileModal
          profileId={openId}
          onClose={() => setOpenId(null)}
          onMessage={(uid) => { setOpenId(null); navigate(`/messages?to=${uid}`); }}
        />
      )}
    </AppShell>
  );
}