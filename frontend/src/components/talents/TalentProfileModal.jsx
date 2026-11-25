import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, MapPin, ExternalLink } from "lucide-react";
import api from "../../services/api";

const FONT = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const link = document.createElement("link");
    link.id = "jakarta-font";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);
}

const LEVEL_LABEL = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
  expert: "Expert",
};

const LEVEL_STEP = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
};

/* ---------- Utilitaires de données (tout est calculé automatiquement) ---------- */

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthLabel(value) {
  const d = parseDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

function monthsBetween(start, end) {
  const s = parseDate(start);
  if (!s) return 0;
  const e = parseDate(end) || new Date();
  return Math.max(
    0,
    (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth())
  );
}

function formatDuration(months) {
  if (!months || months < 1) return null;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} an${years > 1 ? "s" : ""}`);
  if (rest > 0) parts.push(`${rest} mois`);
  return parts.join(" ");
}

function period(item) {
  const from = monthLabel(item.start_date);
  const to = item.is_current ? "Aujourd’hui" : monthLabel(item.end_date);
  const duration = formatDuration(
    monthsBetween(
      item.start_date,
      item.is_current ? null : item.end_date
    )
  );
  return { label: `${from} → ${to}`, duration };
}

/* ---------- Petits composants ---------- */

function Section({ title, aside, children }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function ToggleButton({ open, onClick, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-[11px] font-medium text-teal-700 transition hover:text-teal-900 dark:text-teal-300"
    >
      {open ? "Voir moins" : `Voir tout (${count})`}
    </button>
  );
}

function Timeline({ items, accent, getTitle, getSub }) {
  return (
    <ol className="space-y-5">
      {items.map((item) => {
        const { label, duration } = period(item);
        const sub = getSub(item);

        return (
          <li
            key={item.id}
            className={`relative border-l-2 pl-5 ${accent.line}`}
          >
            <span
              className={`absolute -left-[5px] top-1.5 h-2 w-2 rounded-full ring-4 ring-white dark:ring-[#0F2A40] ${accent.dot}`}
            />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {getTitle(item)}
            </p>
            {sub && (
              <p className="mt-0.5 text-[13px] text-slate-600 dark:text-slate-300">
                {sub}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-400">
              {label}
              {duration && <span className="text-slate-300"> · </span>}
              {duration}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function LevelBars({ step }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`h-1 w-4 rounded-full ${
            n <= step
              ? "bg-gradient-to-r from-[#16B8B1] to-[#0e8f98]"
              : "bg-slate-200 dark:bg-white/10"
          }`}
        />
      ))}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-24 bg-slate-100 dark:bg-white/5" />
      <div className="px-6 pb-8">
        <div className="-mt-10 h-20 w-20 rounded-2xl bg-slate-200 ring-4 ring-white dark:bg-white/10 dark:ring-[#0F2A40]" />
        <div className="mt-4 h-5 w-48 rounded-full bg-slate-100 dark:bg-white/10" />
        <div className="mt-2 h-3.5 w-64 rounded-full bg-slate-100 dark:bg-white/10" />
        <div className="mt-8 grid gap-6 md:grid-cols-5">
          <div className="space-y-3 md:col-span-3">
            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-white/10" />
            <div className="h-3 w-11/12 rounded-full bg-slate-100 dark:bg-white/10" />
            <div className="h-3 w-4/5 rounded-full bg-slate-100 dark:bg-white/10" />
          </div>
          <div className="space-y-3 md:col-span-2">
            <div className="h-10 rounded-xl bg-slate-100 dark:bg-white/10" />
            <div className="h-10 rounded-xl bg-slate-100 dark:bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Modale ---------- */

export default function TalentProfileModal({ profileId, onClose, onMessage }) {
  useJakartaFont();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [bioOpen, setBioOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  const [eduOpen, setEduOpen] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setProfile(null);
    setBioOpen(false);
    setSkillsOpen(false);
    setExpOpen(false);
    setEduOpen(false);

    api
      .get(`/professional-profiles/${profileId}`)
      .then((res) => {
        if (active) setProfile(res.data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 403) setError("Ce profil est privé.");
        else if (err.response?.status === 404) setError("Profil introuvable.");
        else setError("Impossible de charger ce profil. Réessayez plus tard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profileId]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const handleMessage = () => {
    const userId = profile?.user?.id || profile?.user_id;
    if (userId) onMessage?.(userId);
  };

  const experiences = useMemo(
    () =>
      [...(profile?.experiences || [])].sort(
        (a, b) =>
          (parseDate(b.start_date)?.getTime() || 0) -
          (parseDate(a.start_date)?.getTime() || 0)
      ),
    [profile]
  );

  const educations = useMemo(
    () =>
      [...(profile?.educations || [])].sort(
        (a, b) =>
          (parseDate(b.start_date)?.getTime() || 0) -
          (parseDate(a.start_date)?.getTime() || 0)
      ),
    [profile]
  );

  const skills = useMemo(
    () =>
      [...(profile?.skills || [])].sort(
        (a, b) =>
          (LEVEL_STEP[b.pivot?.level] || 0) - (LEVEL_STEP[a.pivot?.level] || 0)
      ),
    [profile]
  );

  const totalExperience = useMemo(() => {
    const months = experiences.reduce(
      (sum, e) =>
        sum +
        monthsBetween(e.start_date, e.is_current ? null : e.end_date),
      0
    );
    return formatDuration(months);
  }, [experiences]);

  const name = profile?.user?.name || "Talent";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isStudent = profile?.profile_type === "student";

  const location = profile?.city
    ? `${profile.city}${profile.country ? `, ${profile.country}` : ""}`
    : profile?.country || null;

  const externalLinks = [
    ["Portfolio", profile?.portfolio_url],
    ["LinkedIn", profile?.linkedin_url],
    ["GitHub", profile?.github_url],
    ["Behance", profile?.behance_url],
  ].filter(([, url]) => Boolean(url));

  const bio = profile?.bio || "";
  const bioLong = bio.length > 260;

  const visibleSkills = skillsOpen ? skills : skills.slice(0, 8);
  const visibleExp = expOpen ? experiences : experiences.slice(0, 3);
  const visibleEdu = eduOpen ? educations : educations.slice(0, 3);

  const isEmpty =
    profile &&
    !bio &&
    skills.length === 0 &&
    experiences.length === 0 &&
    educations.length === 0 &&
    externalLinks.length === 0;

  const hasLeft = bio || experiences.length > 0 || educations.length > 0;
  const hasRight = skills.length > 0 || externalLinks.length > 0;

  const modal = (
    <div
      style={{ fontFamily: FONT }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0B2235]/70 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Profil du talent"
        className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/70 bg-white shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#0F2A40]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
        >
          <X size={16} />
        </button>

        {loading ? (
          <Skeleton />
        ) : error ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Profil indisponible
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {error}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-[#0B2235] px-5 py-2 text-[13px] font-medium text-white transition hover:bg-[#163650]"
            >
              Fermer
            </button>
          </div>
        ) : profile ? (
          <>
            <div className="flex-1 overflow-y-auto">
              {/* Bandeau fin */}
              <div className="relative h-24 overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#163650] to-[#0e5560]">
                <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#16B8B1]/25 blur-3xl" />
                <div className="absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-[#3478E8]/20 blur-3xl" />
              </div>

              {/* Identité */}
              <div className="px-5 pb-6 sm:px-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="-mt-10 flex items-end gap-4">
                    {profile.avatar_path ? (
                      <img
                        src={`/storage/${profile.avatar_path}`}
                        alt={name}
                        className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-md ring-4 ring-white dark:ring-[#0F2A40]"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16B8B1] to-[#0e8f98] text-2xl font-semibold text-white shadow-md ring-4 ring-white dark:ring-[#0F2A40]">
                        {initials}
                      </div>
                    )}
                  </div>

                  <div className="hidden gap-2 sm:flex">
                    {profile.portfolio_url && (
                      <a
                        href={profile.portfolio_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-[13px] font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
                      >
                        Portfolio
                        <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleMessage}
                      className="rounded-full bg-[#16B8B1] px-5 py-2 text-[13px] font-semibold text-[#0B2235] transition hover:bg-[#12a09a] focus:outline-none focus:ring-4 focus:ring-teal-200/60"
                    >
                      Envoyer un message
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                      {name}
                    </h2>
                    {profile.is_verified && (
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                        Vérifié
                      </span>
                    )}
                  </div>

                  {profile.headline && (
                    <p className="mt-1 text-sm font-medium text-teal-700 sm:text-[15px] dark:text-teal-300">
                      {profile.headline}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        isStudent
                          ? "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/15 dark:text-blue-300"
                          : "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300"
                      }`}
                    >
                      {isStudent ? "Jeune talent" : "Professionnel"}
                    </span>

                    {location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-slate-400" />
                        {location}
                      </span>
                    )}

                    {totalExperience && (
                      <span>{totalExperience} d’expérience</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contenu */}
              <div className="border-t border-slate-100 px-5 py-6 sm:px-8 dark:border-white/10">
                {isEmpty ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center dark:border-white/10 dark:bg-white/5">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Profil en cours de construction
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ce talent n’a pas encore ajouté de détails à son profil.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`grid gap-8 ${
                      hasLeft && hasRight ? "md:grid-cols-5" : ""
                    }`}
                  >
                    {hasLeft && (
                      <div
                        className={`space-y-8 ${
                          hasRight ? "md:col-span-3" : ""
                        }`}
                      >
                        {bio && (
                          <Section title="À propos">
                            <p
                              className={`whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300 ${
                                bioLong && !bioOpen ? "line-clamp-4" : ""
                              }`}
                            >
                              {bio}
                            </p>
                            {bioLong && (
                              <button
                                type="button"
                                onClick={() => setBioOpen((v) => !v)}
                                className="mt-1.5 text-xs font-medium text-teal-700 transition hover:text-teal-900 dark:text-teal-300"
                              >
                                {bioOpen ? "Voir moins" : "Voir plus"}
                              </button>
                            )}
                          </Section>
                        )}

                        {experiences.length > 0 && (
                          <Section
                            title="Expériences"
                            aside={
                              experiences.length > 3 && (
                                <ToggleButton
                                  open={expOpen}
                                  count={experiences.length}
                                  onClick={() => setExpOpen((v) => !v)}
                                />
                              )
                            }
                          >
                            <Timeline
                              items={visibleExp}
                              accent={{
                                line: "border-teal-200 dark:border-teal-400/20",
                                dot: "bg-[#16B8B1]",
                              }}
                              getTitle={(e) => e.title}
                              getSub={(e) => e.company}
                            />
                          </Section>
                        )}

                        {educations.length > 0 && (
                          <Section
                            title="Formations"
                            aside={
                              educations.length > 3 && (
                                <ToggleButton
                                  open={eduOpen}
                                  count={educations.length}
                                  onClick={() => setEduOpen((v) => !v)}
                                />
                              )
                            }
                          >
                            <Timeline
                              items={visibleEdu}
                              accent={{
                                line: "border-blue-200 dark:border-blue-400/20",
                                dot: "bg-[#3478E8]",
                              }}
                              getTitle={(e) => e.degree}
                              getSub={(e) => e.institution}
                            />
                          </Section>
                        )}
                      </div>
                    )}

                    {hasRight && (
                      <div
                        className={`space-y-8 ${
                          hasLeft ? "md:col-span-2" : ""
                        }`}
                      >
                        {skills.length > 0 && (
                          <Section
                            title="Compétences"
                            aside={
                              skills.length > 8 && (
                                <ToggleButton
                                  open={skillsOpen}
                                  count={skills.length}
                                  onClick={() => setSkillsOpen((v) => !v)}
                                />
                              )
                            }
                          >
                            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/50 dark:divide-white/5 dark:border-white/10 dark:bg-white/[0.03]">
                              {visibleSkills.map((skill) => {
                                const level = skill.pivot?.level;
                                return (
                                  <li
                                    key={skill.id}
                                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">
                                        {skill.name}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        {LEVEL_LABEL[level] || "Non précisé"}
                                      </p>
                                    </div>
                                    <LevelBars step={LEVEL_STEP[level] || 2} />
                                  </li>
                                );
                              })}
                            </ul>
                          </Section>
                        )}

                        {externalLinks.length > 0 && (
                          <Section title="Liens">
                            <div className="flex flex-wrap gap-2">
                              {externalLinks.map(([label, url]) => (
                                <a
                                  key={label}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
                                >
                                  {label}
                                  <ExternalLink size={11} />
                                </a>
                              ))}
                            </div>
                          </Section>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Barre d'action mobile */}
            <div className="flex shrink-0 gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:hidden dark:border-white/10 dark:bg-[#0F2A40]">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-slate-200 py-2.5 text-[13px] font-medium text-slate-600 dark:border-white/15 dark:text-slate-300"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={handleMessage}
                className="flex-[2] rounded-full bg-[#16B8B1] py-2.5 text-[13px] font-semibold text-[#0B2235]"
              >
                Envoyer un message
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}