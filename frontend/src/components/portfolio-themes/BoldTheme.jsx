import React from "react";
import {
  AquaBackdrop, Avatar, Card, SectionTitle, ContactMeta, LinksRow, Stats, Footer,
  SkillsSection, ExperienceSection, EducationSection, ProjectsSection, LanguagesSection,
  CertificationsSection, AvailabilitySection, getTokens, getData, DEFAULT_ACCENT,
} from "./PortfolioContent";

/* BOLD — « Nocturne » : toujours sombre, grand titre en dégradé, halo turquoise. */
export default function BoldTheme({ portfolio, profile, accent = DEFAULT_ACCENT }) {
  if (!profile) return null;
  const t = getTokens(true);
  const d = getData(profile);

  const Block = ({ title, count, children }) => (
    <Card t={t}>
      <SectionTitle t={t} accent={accent} count={count}>{title}</SectionTitle>
      {children}
    </Card>
  );

  return (
    <div className="relative isolate min-h-screen font-sans text-white">
      <AquaBackdrop isDark deep />
      <main className="mx-auto max-w-5xl px-3 py-8 sm:px-6 sm:py-12">
        {/* HERO */}
        <header className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <span aria-hidden="true" className="absolute -inset-3 rounded-[34px] opacity-70 blur-2xl" style={{ background: `${accent}66` }} />
            <Avatar profile={profile} name={d.name} accent={accent} className="relative h-28 w-28 rounded-[30px] sm:h-36 sm:w-36" textClass="text-4xl" ring="border-[4px] border-white/90" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#5EE0DA]">Portfolio</p>
            <h1 className="mt-1 bg-gradient-to-r from-white via-white to-[#5EE0DA] bg-clip-text text-3xl font-extrabold leading-tight tracking-tight text-transparent sm:text-5xl">
              {d.name}
            </h1>
            {profile.headline && <p className="mt-2 text-base font-bold sm:text-lg" style={{ color: accent }}>{profile.headline}</p>}
            <ContactMeta profile={profile} t={t} accent={accent} className="mt-4" />
          </div>
        </header>

        {profile.bio && <p className="mt-7 max-w-3xl whitespace-pre-line text-sm font-medium leading-7 text-slate-300 sm:text-[15px]">{profile.bio}</p>}

        <div className="mt-6"><LinksRow profile={profile} t={t} accent={accent} /></div>
        <Stats profile={profile} t={t} accent={accent} className="mt-7" />

        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            {d.experiences.length > 0 && <Block title="Expériences" count={d.experiences.length}><ExperienceSection items={d.experiences} t={t} accent={accent} /></Block>}
            {d.educations.length > 0 && <Block title="Formations" count={d.educations.length}><EducationSection items={d.educations} t={t} accent={accent} /></Block>}
            {d.projects.length > 0 && <Block title="Projets & réalisations" count={d.projects.length}><ProjectsSection projects={d.projects} t={t} accent={accent} /></Block>}
          </div>
          <aside className="space-y-5 lg:sticky lg:top-6">
            {d.skills.length > 0 && <Block title="Compétences" count={d.skills.length}><SkillsSection skills={d.skills} t={t} accent={accent} /></Block>}
            {d.languages.length > 0 && <Block title="Langues" count={d.languages.length}><LanguagesSection items={d.languages} t={t} accent={accent} /></Block>}
            {d.certifications.length > 0 && <Block title="Certifications" count={d.certifications.length}><CertificationsSection items={d.certifications} t={t} accent={accent} /></Block>}
            {d.availability.length > 0 && <Block title="Disponibilités"><AvailabilitySection items={d.availability} t={t} accent={accent} /></Block>}
          </aside>
        </div>

        <Footer t={t} />
      </main>
    </div>
  );
}
