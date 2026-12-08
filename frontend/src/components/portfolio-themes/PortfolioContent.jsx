import React from "react";
import { MapPin, Mail, Phone, Globe, Palette, ArrowUpRight, Calendar } from "lucide-react";

/* Icônes de marque en SVG (lucide-react ne les fournit plus selon la version) */
const LinkedinIcon = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
    <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
  </svg>
);
const GithubIcon = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
);

/* ============================================================
   KIT AQUA PARTAGÉ PAR LES 4 THÈMES DE PORTFOLIO
   (helpers, tokens clair/sombre, sections réutilisables)
============================================================ */

export const STORAGE_URL = "/storage";
export const DEFAULT_ACCENT = "#16B8B1";

const LEVEL_LABEL = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert" };
const LEVEL_RANK = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
const LANG_LEVEL = { basic: "Notions", conversational: "Intermédiaire", fluent: "Courant", native: "Langue maternelle" };
const STATUS = {
  available: { label: "Disponible", dot: "bg-[#16B8B1]" },
  partially_available: { label: "Partiel", dot: "bg-amber-400" },
  unavailable: { label: "Indisponible", dot: "bg-rose-400" },
  on_mission: { label: "En mission", dot: "bg-sky-400" },
};
const TYPE_LABEL = { full_time: "Temps plein", part_time: "Temps partiel", freelance: "Freelance", internship: "Stage", mission: "Mission" };
const UNIT_LABEL = { percentage: "%", hours_per_week: "h/sem", days_per_week: "j/sem" };
const LOCATION_LABEL = { onsite: "Sur site", remote: "Télétravail", hybrid: "Hybride" };
const PROJECT_TYPE = {
  academic: { label: "Universitaire", grad: "from-[#A8EDE8] to-[#C9F3F5]" },
  personal: { label: "Personnel", grad: "from-[#E4DCFF] to-[#BBDFFF]" },
  professional: { label: "Professionnel", grad: "from-[#BBDFFF] to-[#C9F3F5]" },
};

/* ---------- Helpers ---------- */

export const getName = (p) => {
  if (!p) return "Mon portfolio";
  const direct = (p.name || p.user?.name || "").trim();
  if (direct) return direct;
  const first = (p.first_name || p.user?.first_name || "").trim();
  const last = (p.last_name || p.user?.last_name || "").trim();
  if (first || last) return `${first} ${last}`.trim();
  const email = p.user?.email || p.email;
  if (email) {
    const local = email.split("@")[0];
    return local.charAt(0).toUpperCase() + local.slice(1);
  }
  return "Mon portfolio";
};

export const getInitials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const fmtMonth = (v) =>
  v ? new Date(v).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }) : "";

export const fmtRange = (item) => {
  const start = fmtMonth(item.start_date);
  const end = item.is_current ? "Aujourd'hui" : fmtMonth(item.end_date);
  return [start, end].filter(Boolean).join(" – ");
};

export const getData = (profile) => ({
  name: getName(profile),
  email: profile?.user?.email || profile?.email || "",
  phone: profile?.user?.phone || profile?.phone || "",
  skills: profile?.skills || [],
  experiences: profile?.experiences || [],
  educations: profile?.educations || [],
  certifications: profile?.certifications || [],
  languages: profile?.languages || [],
  availability: profile?.availability_windows || [],
  projects: profile?.projects || [],
});

export const groupSkills = (skills) => {
  const map = new Map();
  skills.forEach((s) => {
    const cat = s.category || s.skill_category || s.skillCategory || s.skill_category_data;
    const parent = cat?.parent?.name || cat?.parent_category?.name;
    const key = cat?.name || parent || "Autres";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(s);
  });
  return [...map.entries()].map(([category, list]) => ({ category, skills: list }));
};

export const getLinks = (profile) =>
  [
    { key: "linkedin_url", label: "LinkedIn", icon: LinkedinIcon },
    { key: "github_url", label: "GitHub", icon: GithubIcon },
    { key: "portfolio_url", label: "Portfolio", icon: Globe },
    { key: "behance_url", label: "Behance", icon: Palette },
  ].filter((l) => profile?.[l.key]);

export const prettyUrl = (url = "") => {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return `${u.host}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return url;
  }
};

const hrefOf = (url = "") => (url.startsWith("http") ? url : `https://${url}`);

/* ---------- Tokens Aqua (clair / sombre) ---------- */

export const getTokens = (isDark) =>
  isDark
    ? {
        isDark,
        ink: "text-white",
        body: "text-slate-300",
        muted: "text-slate-400",
        eyebrow: "text-[#5EE0DA]",
        card: "bg-white/[0.06] ring-1 ring-white/10 shadow-[0_22px_48px_-28px_rgba(0,0,0,0.65)] backdrop-blur-xl",
        inset: "bg-white/[0.05] ring-1 ring-white/10",
        chip: "bg-white/10 text-white ring-1 ring-white/10",
        badge: "bg-[#16B8B1]/20 text-[#5EE0DA]",
        pill: "bg-white/10 text-slate-200 ring-1 ring-white/10",
        pillHover: "hover:bg-white/20",
        line: "border-white/10",
        dotRing: "ring-[#0E2A3D]",
        dotOff: "bg-white/15",
        tints: ["bg-[#16B8B1]/20", "bg-[#4678D2]/25", "bg-[#7860D2]/25", "bg-[#5EE0DA]/15"],
      }
    : {
        isDark,
        ink: "text-[#0B3445]",
        body: "text-[#0B3445]/70",
        muted: "text-[#0B3445]/50",
        eyebrow: "text-[#0F9691]",
        card: "bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_22px_48px_-28px_rgba(11,52,69,0.34)] backdrop-blur-xl",
        inset: "bg-white/60 ring-1 ring-white/90",
        chip: "bg-white/85 text-[#0B3445] ring-1 ring-white/90 shadow-sm",
        badge: "bg-[#16B8B1]/10 text-[#0F9691]",
        pill: "bg-white/75 text-[#0B3445]/70 ring-1 ring-white/90",
        pillHover: "hover:bg-white",
        line: "border-[#0B3445]/10",
        dotRing: "ring-white",
        dotOff: "bg-[#0B3445]/10",
        tints: ["bg-[#A8EDE8]/60", "bg-[#BBDFFF]/60", "bg-[#E4DCFF]/70", "bg-[#C9F3F5]/80"],
      };

/* ---------- Fond Aqua (dégradé + halos) ---------- */

export function AquaBackdrop({ isDark, deep = false }) {
  const light =
    "radial-gradient(62vmax 52vmax at 6% -4%, rgba(168,237,232,.95), transparent 62%)," +
    "radial-gradient(58vmax 56vmax at 104% 6%, rgba(187,223,255,.95), transparent 60%)," +
    "radial-gradient(52vmax 52vmax at 96% 104%, rgba(228,220,255,.95), transparent 62%)," +
    "radial-gradient(50vmax 42vmax at -4% 104%, rgba(201,243,245,.95), transparent 64%)," +
    "linear-gradient(135deg,#EAF8FF 0%,#D7F2F7 42%,#D3E6FF 100%)";
  const dark =
    "radial-gradient(62vmax 52vmax at 6% -4%, rgba(22,184,177,.34), transparent 62%)," +
    "radial-gradient(58vmax 56vmax at 104% 6%, rgba(70,120,210,.30), transparent 60%)," +
    "radial-gradient(52vmax 52vmax at 96% 104%, rgba(120,96,210,.30), transparent 62%)," +
    (deep
      ? "linear-gradient(135deg,#050F18 0%,#08202E 48%,#0C1B3A 100%)"
      : "linear-gradient(135deg,#071826 0%,#0B3445 48%,#12294D 100%)");
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: isDark ? dark : light }}>
      <span
        className="absolute -right-24 top-1/3 h-[34rem] w-[34rem] rounded-full blur-3xl"
        style={{ background: isDark ? "rgba(22,184,177,.14)" : "rgba(255,255,255,.55)" }}
      />
    </div>
  );
}

/* ---------- Briques d'interface ---------- */

export function Avatar({ profile, name, accent = DEFAULT_ACCENT, className = "h-24 w-24 rounded-[26px]", textClass = "text-3xl", ring = "border-[4px] border-white" }) {
  const base = `${className} ${ring} shrink-0 shadow-[0_18px_34px_-16px_rgba(11,52,69,0.55)]`;
  if (profile?.avatar_path) {
    return <img src={`${STORAGE_URL}/${profile.avatar_path}`} alt={name} className={`${base} object-cover`} />;
  }
  return (
    <div
      className={`${base} flex items-center justify-center bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] font-extrabold text-[#0B1F33] ${textClass}`}
      style={accent !== DEFAULT_ACCENT ? { background: accent } : undefined}
    >
      {getInitials(name)}
    </div>
  );
}

export function Cover({ profile, isDark, className = "h-28 sm:h-36" }) {
  return (
    <div
      className={`relative overflow-hidden ${className} ${
        isDark
          ? "bg-gradient-to-r from-[#16B8B1]/40 via-[#4678D2]/30 to-[#7860D2]/40"
          : "bg-gradient-to-r from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]"
      }`}
    >
      {profile?.cover_path ? (
        <img src={`${STORAGE_URL}/${profile.cover_path}`} alt="" className="h-full w-full object-cover" />
      ) : (
        <>
          <span aria-hidden="true" className="absolute -left-10 -top-16 h-52 w-52 rounded-full bg-white/50 blur-2xl" />
          <span aria-hidden="true" className="absolute -right-6 -bottom-16 h-52 w-72 rounded-full bg-[#16B8B1]/25 blur-2xl" />
        </>
      )}
    </div>
  );
}

export function Card({ t, className = "", pad = "p-5 sm:p-6", radius = "rounded-[26px]", children, id }) {
  return (
    <section id={id} className={`${t.card} ${radius} ${pad} ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({ t, accent = DEFAULT_ACCENT, count, children }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span className="h-4 w-1 rounded-full" style={{ background: accent }} />
      <h2 className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.eyebrow}`}>{children}</h2>
      {count > 0 && <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${t.badge}`}>{count}</span>}
    </div>
  );
}

export function LevelDots({ level, t, accent = DEFAULT_ACCENT }) {
  const rank = LEVEL_RANK[level] || 2;
  return (
    <span className="flex items-center gap-0.5" aria-label={LEVEL_LABEL[level] || "Intermédiaire"}>
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={`h-1.5 w-3 rounded-full ${n <= rank ? "" : t.dotOff}`} style={n <= rank ? { background: accent } : undefined} />
      ))}
    </span>
  );
}

export function ContactMeta({ profile, t, accent = DEFAULT_ACCENT, showContacts = true, className = "" }) {
  const { email, phone } = getData(profile);
  const place = [profile?.city, profile?.country].filter(Boolean).join(", ");
  const pill = `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${t.pill}`;
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {place && <span className={pill}><MapPin size={13} style={{ color: accent }} />{place}</span>}
      {showContacts && email && <span className={pill}><Mail size={13} style={{ color: accent }} />{email}</span>}
      {showContacts && phone && <span className={pill}><Phone size={12} style={{ color: accent }} />{phone}</span>}
    </div>
  );
}

export function LinksRow({ profile, t, accent = DEFAULT_ACCENT, mode = "pills" }) {
  const links = getLinks(profile);
  if (!links.length) return null;

  if (mode === "list") {
    return (
      <ul className="space-y-2">
        {links.map(({ key, label, icon: Icon }) => (
          <li key={key}>
            <a
              href={hrefOf(profile[key])}
              target="_blank"
              rel="noreferrer"
              className={`group flex items-center gap-3 rounded-2xl p-2.5 transition ${t.inset} ${t.pillHover}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${accent}22`, color: accent }}>
                <Icon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-xs font-extrabold ${t.ink}`}>{label}</span>
                <span className={`block truncate text-[11px] font-medium ${t.muted}`}>{prettyUrl(profile[key])}</span>
              </span>
              <ArrowUpRight size={14} className={`${t.muted} transition group-hover:text-[#16B8B1]`} />
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {links.map(({ key, label, icon: Icon }) => (
        <a
          key={key}
          href={hrefOf(profile[key])}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${t.chip} ${t.pillHover}`}
        >
          <Icon size={14} style={{ color: accent }} /> {label}
        </a>
      ))}
    </div>
  );
}

export function Stats({ profile, t, accent = DEFAULT_ACCENT, className = "" }) {
  const d = getData(profile);
  const items = [
    ["Compétences", d.skills.length],
    ["Expériences", d.experiences.length],
    ["Formations", d.educations.length],
    ["Projets", d.projects.length],
  ];
  return (
    <div className={`grid grid-cols-2 gap-2.5 sm:grid-cols-4 ${className}`}>
      {items.map(([label, value]) => (
        <div key={label} className={`flex items-baseline justify-between gap-2 rounded-2xl px-4 py-3 ${t.inset}`}>
          <span className={`text-xs font-semibold ${t.muted}`}>{label}</span>
          <span className={`text-xl font-extrabold tabular-nums ${t.ink}`}>{value}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Sections de contenu ---------- */

export function SkillsSection({ skills = [], t, accent = DEFAULT_ACCENT, mode = "chips" }) {
  const groups = groupSkills(skills);
  if (!groups.length) return null;
  return (
    <div className="space-y-4">
      {groups.map((g, gi) => (
        <div key={g.category}>
          <p className={`mb-2 text-[10px] font-bold uppercase tracking-[0.16em] ${t.muted}`}>{g.category}</p>
          {mode === "rows" ? (
            <ul className="space-y-2.5">
              {g.skills.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3">
                  <span className={`text-[13px] font-bold ${t.ink}`}>{s.name}</span>
                  <span className="flex items-center gap-2">
                    <span className={`text-[10px] font-semibold ${t.muted}`}>{LEVEL_LABEL[s.pivot?.level] || "Intermédiaire"}</span>
                    <LevelDots level={s.pivot?.level} t={t} accent={accent} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {g.skills.map((s) => (
                <li
                  key={s.id}
                  title={LEVEL_LABEL[s.pivot?.level] || "Intermédiaire"}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-[12px] font-bold ${
                    mode === "tinted" ? `${t.tints[gi % t.tints.length]} ${t.ink}` : t.chip
                  }`}
                >
                  {s.name}
                  {s.pivot?.is_featured && <span className="text-amber-400">★</span>}
                  <LevelDots level={s.pivot?.level} t={t} accent={accent} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

export function Timeline({ items = [], t, accent = DEFAULT_ACCENT, render }) {
  if (!items.length) return null;
  return (
    <ol className="relative ml-1.5 space-y-5 border-l-2 pl-6" style={{ borderColor: `${accent}40` }}>
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span className={`absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ${t.dotRing}`} style={{ background: accent }} />
          {render(item)}
        </li>
      ))}
    </ol>
  );
}

const RangePill = ({ text, t, accent }) =>
  text ? (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${t.badge}`}>
      <Calendar size={11} style={{ color: accent }} />
      {text}
    </span>
  ) : null;

export function ExperienceSection({ items = [], t, accent }) {
  return (
    <Timeline
      items={items}
      t={t}
      accent={accent}
      render={(e) => (
        <>
          <p className={`text-sm font-extrabold ${t.ink}`}>{e.title}</p>
          <p className={`mt-0.5 text-xs font-semibold ${t.body}`}>{[e.company, e.location].filter(Boolean).join(" · ")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <RangePill text={fmtRange(e)} t={t} accent={accent} />
            {e.is_current && <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold text-[#0B1F33]" style={{ background: accent }}>En cours</span>}
          </div>
          {e.description && <p className={`mt-2 line-clamp-4 whitespace-pre-line text-xs font-medium leading-5 ${t.body}`}>{e.description}</p>}
        </>
      )}
    />
  );
}

export function EducationSection({ items = [], t, accent }) {
  return (
    <Timeline
      items={items}
      t={t}
      accent={accent}
      render={(e) => (
        <>
          <p className={`text-sm font-extrabold ${t.ink}`}>
            {e.degree}
            {e.study_level && <span className="font-bold" style={{ color: accent }}> · {e.study_level}</span>}
          </p>
          <p className={`mt-0.5 text-xs font-semibold ${t.body}`}>{[e.institution, e.field_of_study].filter(Boolean).join(" · ")}</p>
          <div className="mt-2"><RangePill text={fmtRange(e)} t={t} accent={accent} /></div>
        </>
      )}
    />
  );
}

export function ProjectCard({ project: p, t, accent }) {
  const type = PROJECT_TYPE[p.project_type] || PROJECT_TYPE.professional;
  const techs = Array.isArray(p.technologies) ? p.technologies : [];
  const image = p.image_url || p.thumbnail_url || p.cover_image || (p.image_path ? `${STORAGE_URL}/${p.image_path}` : null);
  return (
    <li className={`group flex flex-col overflow-hidden rounded-[22px] transition duration-200 hover:-translate-y-0.5 ${t.inset}`}>
      <div className="relative h-32 w-full overflow-hidden">
        {image ? (
          <img src={image} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${type.grad}`}>
            <span className="select-none text-5xl font-extrabold text-[#0B3445]/20">{(p.title || "?").charAt(0).toUpperCase()}</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#0B3445] shadow-sm">{type.label}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className={`line-clamp-1 text-sm font-extrabold ${t.ink}`}>{p.title}</h3>
        {p.description && <p className={`mt-1.5 line-clamp-3 text-xs font-medium leading-5 ${t.body}`}>{p.description}</p>}
        {techs.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {techs.slice(0, 5).map((tech, i) => (
              <span key={i} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${t.badge}`}>{tech}</span>
            ))}
            {techs.length > 5 && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${t.pill}`}>+{techs.length - 5}</span>}
          </div>
        )}
        {p.project_url && (
          <a href={hrefOf(p.project_url)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 self-start text-xs font-extrabold hover:underline" style={{ color: accent }}>
            Voir le projet <ArrowUpRight size={13} />
          </a>
        )}
      </div>
    </li>
  );
}

export function ProjectsSection({ projects = [], t, accent, limit = 6, cols = "sm:grid-cols-2" }) {
  if (!projects.length) return null;
  const shown = projects.slice(0, limit);
  return (
    <>
      <ul className={`grid gap-4 ${cols}`}>
        {shown.map((p) => <ProjectCard key={p.id} project={p} t={t} accent={accent} />)}
      </ul>
      {projects.length > limit && <p className={`mt-3 text-[11px] font-semibold ${t.muted}`}>+{projects.length - limit} autres projets</p>}
    </>
  );
}

export function LanguagesSection({ items = [], t, accent }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-2">
      {items.map((l) => (
        <li key={l.id} className="flex items-center justify-between gap-3">
          <span className={`text-[13px] font-bold ${t.ink}`}>{l.name}</span>
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${t.badge}`}>{LANG_LEVEL[l.level] || l.level}</span>
        </li>
      ))}
    </ul>
  );
}

export function CertificationsSection({ items = [], t, accent }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.id} className="flex gap-3">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: accent }} />
          <div className="min-w-0">
            <p className={`text-[13px] font-extrabold ${t.ink}`}>{c.name}</p>
            <p className={`text-[11px] font-medium ${t.body}`}>{[c.issuing_organization, fmtMonth(c.issue_date)].filter(Boolean).join(" · ")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AvailabilitySection({ items = [], t, accent }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-2">
      {items.slice(0, 3).map((w) => {
        const st = STATUS[w.status] || { label: w.status, dot: "bg-slate-400" };
        return (
          <li key={w.id} className={`rounded-2xl px-3.5 py-3 ${t.inset}`}>
            <p className={`flex items-center gap-2 text-[12px] font-extrabold ${t.ink}`}>
              <span className={`h-2 w-2 rounded-full ${st.dot}`} />
              {st.label}{w.type && ` · ${TYPE_LABEL[w.type] || w.type}`}
            </p>
            <p className={`mt-1 text-[11px] font-medium ${t.muted}`}>
              {fmtMonth(w.start_at)} → {fmtMonth(w.end_at)}
              {w.workload_value != null && ` · ${w.workload_value}${UNIT_LABEL[w.workload_unit] || ""}`}
            </p>
            {w.location_type && (
              <p className={`mt-0.5 text-[11px] font-medium ${t.body}`}>
                {LOCATION_LABEL[w.location_type] || w.location_type}{w.location_city && ` · ${w.location_city}`}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Footer({ t, children = "Portfolio présenté sur TalentShare" }) {
  return <footer className={`py-6 text-center text-[10px] font-semibold ${t.muted}`}>{children}</footer>;
}

/* Conserve la compatibilité : ancienne mise en page 2 colonnes */
export default function PortfolioContent({ profile, accent = DEFAULT_ACCENT, variant = "light" }) {
  if (!profile) return null;
  const t = getTokens(variant === "dark");
  const d = getData(profile);
  const block = (title, count, node) =>
    node && (
      <div>
        <SectionTitle t={t} accent={accent} count={count}>{title}</SectionTitle>
        {node}
      </div>
    );
  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="space-y-7 lg:col-span-2">
        {block("Compétences", d.skills.length, d.skills.length ? <SkillsSection skills={d.skills} t={t} accent={accent} /> : null)}
        {block("Langues", d.languages.length, d.languages.length ? <LanguagesSection items={d.languages} t={t} accent={accent} /> : null)}
        {block("Certifications", d.certifications.length, d.certifications.length ? <CertificationsSection items={d.certifications} t={t} accent={accent} /> : null)}
        {block("Disponibilités", d.availability.length, d.availability.length ? <AvailabilitySection items={d.availability} t={t} accent={accent} /> : null)}
      </div>
      <div className="space-y-7 lg:col-span-3">
        {block("Expériences", d.experiences.length, d.experiences.length ? <ExperienceSection items={d.experiences} t={t} accent={accent} /> : null)}
        {block("Formations", d.educations.length, d.educations.length ? <EducationSection items={d.educations} t={t} accent={accent} /> : null)}
        {block("Projets", d.projects.length, d.projects.length ? <ProjectsSection projects={d.projects} t={t} accent={accent} /> : null)}
      </div>
    </div>
  );
}