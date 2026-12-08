import React from "react";
import {
  AquaBackdrop, Avatar, Card, SectionTitle, ContactMeta, LinksRow, Footer,
  SkillsSection, ExperienceSection, EducationSection, ProjectsSection, LanguagesSection,
  CertificationsSection, AvailabilitySection, getTokens, getData, DEFAULT_ACCENT,
} from "./PortfolioContent";

/* CORPORATE — « Studio » : sidebar en verre, contenu structuré, niveaux en barres. */
export default function CorporateTheme({ portfolio, profile, accent = DEFAULT_ACCENT, variant = "light" }) {
  if (!profile) return null;
  const isDark = variant === "dark";
  const t = getTokens(isDark);
  const d = getData(profile);

  const Block = ({ title, count, children }) => (
    <Card t={t}>
      <SectionTitle t={t} accent={accent} count={count}>{title}</SectionTitle>
      {children}
    </Card>
  );

  return (
    <div className="relative isolate min-h-screen font-sans">
      <AquaBackdrop isDark={isDark} />
      <main className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
        <div className="grid items-start gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
          {/* SIDEBAR */}
          <aside className={`${t.card} overflow-hidden rounded-[28px] lg:sticky lg:top-6`}>
            <div className="px-6 pb-5 pt-7 text-center">
              <div className="flex justify-center">
                <Avatar profile={profile} name={d.name} accent={accent} className="h-24 w-24 rounded-[26px]" ring={isDark ? "border-[4px] border-[#0E2A3D]" : "border-[4px] border-white"} />
              </div>
              <h1 className={`mt-4 text-lg font-extrabold tracking-tight ${t.ink}`}>{d.name}</h1>
              {profile.headline && <p className="mt-1 text-xs font-bold leading-5" style={{ color: isDark ? "#5EE0DA" : "#0F9691" }}>{profile.headline}</p>}
            </div>

            <div className={`space-y-5 border-t px-5 py-5 ${t.line}`}>
              <ContactMeta profile={profile} t={t} accent={accent} className="[&>span]:w-full [&>span]:break-all [&>span]:rounded-2xl" />
              <LinksRow profile={profile} t={t} accent={accent} mode="list" />
            </div>

            {d.languages.length > 0 && (
              <div className={`border-t px-5 py-5 ${t.line}`}>
                <SectionTitle t={t} accent={accent}>Langues</SectionTitle>
                <LanguagesSection items={d.languages} t={t} accent={accent} />
              </div>
            )}
          </aside>

          {/* CONTENU */}
          <div className="min-w-0 space-y-5">
            {profile.bio && (
              <Card t={t}>
                <SectionTitle t={t} accent={accent}>À propos</SectionTitle>
                <p className={`whitespace-pre-line text-sm font-medium leading-7 ${t.body}`}>{profile.bio}</p>
              </Card>
            )}
            {d.experiences.length > 0 && <Block title="Expériences professionnelles" count={d.experiences.length}><ExperienceSection items={d.experiences} t={t} accent={accent} /></Block>}
            {d.educations.length > 0 && <Block title="Formations" count={d.educations.length}><EducationSection items={d.educations} t={t} accent={accent} /></Block>}
            {d.skills.length > 0 && <Block title="Compétences" count={d.skills.length}><SkillsSection skills={d.skills} t={t} accent={accent} mode="rows" /></Block>}
            {d.projects.length > 0 && <Block title="Projets & réalisations" count={d.projects.length}><ProjectsSection projects={d.projects} t={t} accent={accent} cols="sm:grid-cols-2 2xl:grid-cols-3" /></Block>}
            {(d.certifications.length > 0 || d.availability.length > 0) && (
              <div className="grid gap-5 md:grid-cols-2">
                {d.certifications.length > 0 && <Block title="Certifications" count={d.certifications.length}><CertificationsSection items={d.certifications} t={t} accent={accent} /></Block>}
                {d.availability.length > 0 && <Block title="Disponibilités"><AvailabilitySection items={d.availability} t={t} accent={accent} /></Block>}
              </div>
            )}
          </div>
        </div>
        <Footer t={t} />
      </main>
    </div>
  );
}
