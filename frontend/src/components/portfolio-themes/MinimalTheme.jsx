import React from "react";
import {
  AquaBackdrop, Avatar, Cover, Card, SectionTitle, ContactMeta, LinksRow, Stats, Footer,
  SkillsSection, ExperienceSection, EducationSection, ProjectsSection, LanguagesSection,
  CertificationsSection, AvailabilitySection, getTokens, getData, DEFAULT_ACCENT,
} from "./PortfolioContent";

/* MINIMAL — « Glacier » : une colonne aérée, verre clair, titres posés. */
export default function MinimalTheme({ portfolio, profile, accent = DEFAULT_ACCENT, variant = "light" }) {
  if (!profile) return null;
  const isDark = variant === "dark";
  const t = getTokens(isDark);
  const d = getData(profile);

  const Block = ({ title, count, children, className = "" }) => (
    <Card t={t} className={className}>
      <SectionTitle t={t} accent={accent} count={count}>{title}</SectionTitle>
      {children}
    </Card>
  );

  return (
    <div className="relative isolate min-h-screen font-sans">
      <AquaBackdrop isDark={isDark} />
      <main className="mx-auto max-w-3xl space-y-5 px-3 py-6 sm:px-6 sm:py-10">
        {/* EN-TÊTE */}
        <header className={`${t.card} overflow-hidden rounded-[30px]`}>
          <Cover profile={profile} isDark={isDark} />
          <div className="px-5 pb-6 sm:px-8">
            <div className="-mt-12 sm:-mt-14">
              <Avatar profile={profile} name={d.name} accent={accent} className="h-24 w-24 rounded-[26px] sm:h-28 sm:w-28" ring={isDark ? "border-[4px] border-[#0E2A3D]" : "border-[4px] border-white"} />
            </div>
            <h1 className={`mt-4 text-2xl font-extrabold tracking-tight sm:text-[30px] ${t.ink}`}>{d.name}</h1>
            {profile.headline && <p className="mt-1 text-sm font-bold" style={{ color: isDark ? "#5EE0DA" : "#0F9691" }}>{profile.headline}</p>}
            <ContactMeta profile={profile} t={t} accent={accent} className="mt-4" />
            {profile.bio && <p className={`mt-4 whitespace-pre-line text-sm font-medium leading-7 ${t.body}`}>{profile.bio}</p>}
            <div className="mt-5"><LinksRow profile={profile} t={t} accent={accent} /></div>
          </div>
        </header>

        <Stats profile={profile} t={t} accent={accent} />

        {d.skills.length > 0 && <Block title="Compétences" count={d.skills.length}><SkillsSection skills={d.skills} t={t} accent={accent} /></Block>}

        {(d.experiences.length > 0 || d.educations.length > 0) && (
          <div className="grid gap-5 md:grid-cols-2">
            {d.experiences.length > 0 && <Block title="Expériences" count={d.experiences.length}><ExperienceSection items={d.experiences} t={t} accent={accent} /></Block>}
            {d.educations.length > 0 && <Block title="Formations" count={d.educations.length}><EducationSection items={d.educations} t={t} accent={accent} /></Block>}
          </div>
        )}

        {d.projects.length > 0 && <Block title="Projets & réalisations" count={d.projects.length}><ProjectsSection projects={d.projects} t={t} accent={accent} /></Block>}

        {(d.languages.length > 0 || d.certifications.length > 0) && (
          <div className="grid gap-5 md:grid-cols-2">
            {d.languages.length > 0 && <Block title="Langues" count={d.languages.length}><LanguagesSection items={d.languages} t={t} accent={accent} /></Block>}
            {d.certifications.length > 0 && <Block title="Certifications" count={d.certifications.length}><CertificationsSection items={d.certifications} t={t} accent={accent} /></Block>}
          </div>
        )}

        {d.availability.length > 0 && <Block title="Disponibilités"><AvailabilitySection items={d.availability} t={t} accent={accent} /></Block>}

        <Footer t={t} />
      </main>
    </div>
  );
}
