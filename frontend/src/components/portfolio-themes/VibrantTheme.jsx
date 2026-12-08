import React from "react";
import {
  AquaBackdrop, Avatar, Card, SectionTitle, ContactMeta, LinksRow, Stats, Footer,
  SkillsSection, ExperienceSection, EducationSection, ProjectsSection, LanguagesSection,
  CertificationsSection, AvailabilitySection, getTokens, getData, DEFAULT_ACCENT,
} from "./PortfolioContent";

/* VIBRANT — « Aurora » : grand hero dégradé turquoise → ciel → lavande, blocs teintés. */
export default function VibrantTheme({ portfolio, profile, accent = DEFAULT_ACCENT, variant = "light" }) {
  if (!profile) return null;
  const isDark = variant === "dark";
  const t = getTokens(isDark);
  const d = getData(profile);

  const heroBg = isDark
    ? "linear-gradient(125deg,#0B3445 0%,#12294D 55%,#2B2466 100%)"
    : "linear-gradient(125deg,#A8EDE8 0%,#BBDFFF 52%,#E4DCFF 100%)";

  const Block = ({ title, count, children }) => (
    <Card t={t}>
      <SectionTitle t={t} accent={accent} count={count}>{title}</SectionTitle>
      {children}
    </Card>
  );

  return (
    <div className="relative isolate min-h-screen font-sans">
      <AquaBackdrop isDark={isDark} />
      <main className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-10">
        {/* HERO */}
        <header className="relative overflow-hidden rounded-[34px] px-6 pb-14 pt-8 shadow-[0_30px_70px_-34px_rgba(11,52,69,0.55)] ring-1 ring-white/70 sm:px-10 sm:pt-10" style={{ background: heroBg }}>
          <span aria-hidden="true" className="absolute -left-16 -top-20 h-64 w-64 rounded-full bg-white/50 blur-3xl" style={isDark ? { background: "rgba(22,184,177,.35)" } : undefined} />
          <span aria-hidden="true" className="absolute -bottom-24 right-0 h-72 w-96 rounded-full blur-3xl" style={{ background: isDark ? "rgba(120,96,210,.45)" : "rgba(22,184,177,.30)" }} />
          <span aria-hidden="true" className="absolute right-10 top-8 h-24 w-24 rounded-full border-[16px] border-white/30" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar profile={profile} name={d.name} accent={accent} className="h-24 w-24 rounded-[28px] sm:h-28 sm:w-28" ring="border-[4px] border-white" />
            <div className="min-w-0 flex-1">
              <h1 className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${isDark ? "text-white" : "text-[#0B3445]"}`}>{d.name}</h1>
              {profile.headline && <p className={`mt-1.5 text-base font-bold ${isDark ? "text-[#5EE0DA]" : "text-[#0F9691]"}`}>{profile.headline}</p>}
              <ContactMeta profile={profile} t={getTokens(false)} accent={accent} className="mt-4" />
            </div>
          </div>
          {profile.bio && <p className={`relative mt-6 max-w-2xl whitespace-pre-line text-sm font-medium leading-7 ${isDark ? "text-slate-200" : "text-[#0B3445]/80"}`}>{profile.bio}</p>}
        </header>

        {/* CONTENU, remonté sous le hero */}
        <div className="relative -mt-8 space-y-5 px-1 sm:px-4">
          <Card t={t} pad="p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <LinksRow profile={profile} t={t} accent={accent} />
            </div>
            <Stats profile={profile} t={t} accent={accent} className="mt-4" />
          </Card>

          {d.skills.length > 0 && <Block title="Compétences" count={d.skills.length}><SkillsSection skills={d.skills} t={t} accent={accent} mode="tinted" /></Block>}

          {d.projects.length > 0 && <Block title="Projets & réalisations" count={d.projects.length}><ProjectsSection projects={d.projects} t={t} accent={accent} /></Block>}

          {(d.experiences.length > 0 || d.educations.length > 0) && (
            <div className="grid gap-5 md:grid-cols-2">
              {d.experiences.length > 0 && <Block title="Expériences" count={d.experiences.length}><ExperienceSection items={d.experiences} t={t} accent={accent} /></Block>}
              {d.educations.length > 0 && <Block title="Formations" count={d.educations.length}><EducationSection items={d.educations} t={t} accent={accent} /></Block>}
            </div>
          )}

          {(d.languages.length > 0 || d.certifications.length > 0 || d.availability.length > 0) && (
            <div className="grid gap-5 md:grid-cols-3">
              {d.languages.length > 0 && <Block title="Langues"><LanguagesSection items={d.languages} t={t} accent={accent} /></Block>}
              {d.certifications.length > 0 && <Block title="Certifications"><CertificationsSection items={d.certifications} t={t} accent={accent} /></Block>}
              {d.availability.length > 0 && <Block title="Disponibilités"><AvailabilitySection items={d.availability} t={t} accent={accent} /></Block>}
            </div>
          )}
        </div>

        <Footer t={t}>Créé avec TalentShare</Footer>
      </main>
    </div>
  );
}
