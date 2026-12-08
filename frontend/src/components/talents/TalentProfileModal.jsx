import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, MapPin, ExternalLink, User, Layers, GraduationCap, Zap, Link2, BadgeCheck,
  MessageCircle, Briefcase, Clock,
} from "lucide-react";
import api from "../../services/api";
import { useModalBehavior } from "../ui/Modal";

const FONT = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const link = document.createElement("link");
    link.id = "jakarta-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);
}

const LEVEL_LABEL = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", expert: "Expert" };
const LEVEL_STEP = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

const imgUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `/storage/${String(p).replace(/^\/?(storage\/)?/, "")}`);

const TILE = {
  navy: "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
  teal: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
  blue: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
  amber: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  violet: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
};

/* ---------- Utilitaires de données ---------- */

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthLabel(value) {
  const d = parseDate(value);
  return d ? d.toLocaleDateString("fr-FR", { month: "short", year: "numeric" }) : "—";
}

function monthsBetween(start, end) {
  const s = parseDate(start);
  if (!s) return 0;
  const e = parseDate(end) || new Date();
  return Math.max(0, (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()));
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
  const duration = formatDuration(monthsBetween(item.start_date, item.is_current ? null : item.end_date));
  return { label: `${from} → ${to}`, duration };
}

/* ---------- Petits composants ---------- */

function Section({ title, icon: Icon, tone, aside, children }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br shadow-[0_10px_18px_-10px_rgba(11,52,69,0.5)] ${TILE[tone]}`}>
            <Icon size={14} />
          </span>
          <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B3445]/55">{title}</h3>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function ToggleButton({ open, onClick, count }) {
  return (
    <button type="button" onClick={onClick} className="text-[11px] font-extrabold text-[#0F9691] transition hover:underline">
      {open ? "Voir moins" : `Voir tout (${count})`}
    </button>
  );
}

function Timeline({ items, dotClass, lineClass, getTitle, getSub }) {
  return (
    <ol className="space-y-3">
      {items.map((item) => {
        const { label, duration } = period(item);
        const sub = getSub(item);
        return (
          <li key={item.id} className={`relative rounded-2xl bg-white/65 p-3.5 pl-5 ring-1 ring-white`}>
            <span className={`absolute inset-y-3 left-0 w-1 rounded-full ${lineClass}`} />
            <span className={`absolute -left-[3px] top-5 h-2 w-2 rounded-full ring-4 ring-white ${dotClass}`} />
            <p className="text-sm font-extrabold text-[#0B3445]">{getTitle(item)}</p>
            {sub && <p className="mt-0.5 text-[13px] font-medium text-[#0B3445]/65">{sub}</p>}
            <p className="mt-1 text-xs font-semibold text-[#0B3445]/40">
              {label}
              {duration && <span> · </span>}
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
    <div className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={`h-1.5 w-4 rounded-full ${n <= step ? "bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1]" : "bg-[#0B3445]/10"}`} />
      ))}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse" role="status" aria-label="Chargement du profil">
      <div className="h-28 bg-[#A8EDE8]/40" />
      <div className="px-6 pb-8">
        <div className="relative z-10 -mt-12 h-24 w-24 rounded-3xl bg-white ring-4 ring-white" />
        <div className="mt-4 h-5 w-48 rounded-full bg-[#0B3445]/[0.07]" />
        <div className="mt-2 h-3.5 w-64 rounded-full bg-[#0B3445]/[0.07]" />
        <div className="mt-8 grid gap-6 md:grid-cols-5">
          <div className="space-y-3 md:col-span-3">
            <div className="h-3 w-full rounded-full bg-[#0B3445]/[0.07]" />
            <div className="h-3 w-11/12 rounded-full bg-[#0B3445]/[0.07]" />
            <div className="h-3 w-4/5 rounded-full bg-[#0B3445]/[0.07]" />
          </div>
          <div className="space-y-3 md:col-span-2">
            <div className="h-10 rounded-xl bg-[#0B3445]/[0.07]" />
            <div className="h-10 rounded-xl bg-[#0B3445]/[0.07]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatPill({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-white/75 px-3.5 py-2.5 ring-1 ring-white">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691]"><Icon size={14} /></span>
      <div className="leading-tight">
        <p className="text-sm font-extrabold tabular-nums text-[#0B3445]">{value}</p>
        <p className="text-[10px] font-bold text-[#0B3445]/45">{label}</p>
      </div>
    </div>
  );
}

/* ---------- Modale ---------- */

export default function TalentProfileModal({ profileId, onClose, onMessage }) {
  useJakartaFont();

  const panelRef = useRef(null);
  const downOnOverlay = useRef(false);
  useModalBehavior(panelRef, { onClose });

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [bioOpen, setBioOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  const [eduOpen, setEduOpen] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setProfile(null);
    setAvatarFailed(false);
    setBioOpen(false);
    setSkillsOpen(false);
    setExpOpen(false);
    setEduOpen(false);

    api
      .get(`/professional-profiles/${profileId}`)
      .then((res) => { if (active) setProfile(res.data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 403) setError("Ce profil est privé.");
        else if (err.response?.status === 404) setError("Profil introuvable.");
        else setError("Impossible de charger ce profil. Réessayez plus tard.");
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [profileId]);

  const handleMessage = () => {
    const userId = profile?.user?.id || profile?.user_id;
    if (userId) onMessage?.(userId);
  };

  const byStartDesc = (a, b) => (parseDate(b.start_date)?.getTime() || 0) - (parseDate(a.start_date)?.getTime() || 0);

  const experiences = useMemo(() => [...(profile?.experiences || [])].sort(byStartDesc), [profile]);
  const educations = useMemo(() => [...(profile?.educations || [])].sort(byStartDesc), [profile]);
  const skills = useMemo(
    () => [...(profile?.skills || [])].sort((a, b) => (LEVEL_STEP[b.pivot?.level] || 0) - (LEVEL_STEP[a.pivot?.level] || 0)),
    [profile]
  );

  const totalExperience = useMemo(() => {
    const months = experiences.reduce((sum, e) => sum + monthsBetween(e.start_date, e.is_current ? null : e.end_date), 0);
    return formatDuration(months);
  }, [experiences]);

  const name = profile?.user?.name || "Talent";
  const initials = name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const avatarSrc = imgUrl(profile?.avatar_path);
  const isStudent = profile?.profile_type === "student";

  const location = profile?.city
    ? `${profile.city}${profile.country ? `, ${profile.country}` : ""}`
    : profile?.country || null;

  const portfolioSlug = profile?.portfolio?.public_slug || profile?.portfolio?.slug;
  const portfolioHref = portfolioSlug ? `/portfolio/${portfolioSlug}` : profile?.portfolio_url || null;

  const externalLinks = [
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
    profile && !bio && skills.length === 0 && experiences.length === 0 && educations.length === 0 &&
    externalLinks.length === 0 && !portfolioHref;

  const hasLeft = bio || experiences.length > 0 || educations.length > 0;
  const hasRight = skills.length > 0 || externalLinks.length > 0 || portfolioHref;

  const modal = (
    <div
      style={{ fontFamily: FONT }}
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#0B3445]/35 backdrop-blur-md sm:items-center sm:p-5"
      onMouseDown={(e) => { downOnOverlay.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnOverlay.current) onClose(); }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Profil de ${name}`}
        tabIndex={-1}
        className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] bg-white/95 shadow-[0_40px_100px_-30px_rgba(11,52,69,0.65)] outline-none ring-1 ring-white sm:rounded-[32px]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#0B3445] shadow-sm transition hover:rotate-90 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
        >
          <X size={16} />
        </button>

        {loading ? (
          <Skeleton />
        ) : error ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFE9EE] to-[#FFC2CF] text-rose-600"><User size={24} /></span>
            <h3 className="mt-4 text-base font-extrabold text-[#0B3445]">Profil indisponible</h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#0B3445]/60">{error}</p>
            <button type="button" data-autofocus onClick={onClose} className="mt-6 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-2.5 text-[13px] font-extrabold text-[#06303A] shadow-[0_12px_22px_-10px_rgba(22,184,177,0.9)]">
              Fermer
            </button>
          </div>
        ) : profile ? (
          <>
            <div className="flex-1 overflow-y-auto">
              {/* Bandeau */}
              <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] sm:h-32">
                <span aria-hidden="true" className="absolute -left-10 -top-14 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
                <span aria-hidden="true" className="absolute right-16 top-0 h-32 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
                <span aria-hidden="true" className="absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-[#E4DCFF]/80 blur-2xl" />
              </div>

              {/* Identité */}
              <div className="px-5 pb-6 sm:px-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="relative z-10 -mt-12 flex items-end gap-4">
                    {avatarSrc && !avatarFailed ? (
                      <img
                        src={avatarSrc}
                        alt={name}
                        onError={() => setAvatarFailed(true)}
                        className="h-24 w-24 shrink-0 rounded-[28px] bg-white object-cover shadow-[0_18px_30px_-14px_rgba(11,52,69,0.6)] ring-4 ring-white"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[28px] bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-3xl font-extrabold text-[#06303A] shadow-[0_18px_30px_-14px_rgba(11,52,69,0.6)] ring-4 ring-white">
                        {initials}
                      </div>
                    )}
                  </div>

                  <div className="hidden gap-2 sm:flex">
                    {portfolioHref && (
                      <a
                        href={portfolioHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-4 py-2.5 text-[13px] font-bold text-[#0B3445]/75 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691]"
                      >
                        Portfolio <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      data-autofocus
                      onClick={handleMessage}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-2.5 text-[13px] font-extrabold text-[#06303A] shadow-[0_12px_22px_-10px_rgba(22,184,177,0.9)] transition hover:-translate-y-px hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2"
                    >
                      <MessageCircle size={15} /> Envoyer un message
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold tracking-tight text-[#0B3445] sm:text-2xl">{name}</h2>
                    {profile.is_verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B6F6B] ring-1 ring-[#16B8B1]/25">
                        <BadgeCheck size={12} /> Vérifié
                      </span>
                    )}
                  </div>

                  {profile.headline && (
                    <p className="mt-1 text-sm font-bold text-[#0F9691] sm:text-[15px]">{profile.headline}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#0B3445]/55">
                    <span className={`rounded-md px-2 py-0.5 font-bold ${isStudent ? "bg-[#4F9BF0]/12 text-[#1F5FB0]" : "bg-[#16B8B1]/12 text-[#0B6F6B]"}`}>
                      {isStudent ? "Jeune talent" : "Professionnel"}
                    </span>
                    {location && (
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <MapPin size={12} className="text-[#16B8B1]" /> {location}
                      </span>
                    )}
                  </div>

                  {/* Synthèse (valeurs calculées à partir des données du profil) */}
                  {(totalExperience || skills.length > 0 || educations.length > 0) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {totalExperience && <StatPill icon={Clock} value={totalExperience} label="d'expérience" />}
                      {skills.length > 0 && <StatPill icon={Zap} value={skills.length} label={`compétence${skills.length > 1 ? "s" : ""}`} />}
                      {experiences.length > 0 && <StatPill icon={Briefcase} value={experiences.length} label={`expérience${experiences.length > 1 ? "s" : ""}`} />}
                      {educations.length > 0 && <StatPill icon={GraduationCap} value={educations.length} label={`formation${educations.length > 1 ? "s" : ""}`} />}
                    </div>
                  )}
                </div>
              </div>

              {/* Contenu */}
              <div className="border-t border-[#0B3445]/8 bg-[#EAF8FF]/40 px-5 py-6 sm:px-8">
                {isEmpty ? (
                  <div className="rounded-[22px] border border-dashed border-[#0B3445]/15 bg-white/50 px-5 py-10 text-center">
                    <p className="text-sm font-extrabold text-[#0B3445]">Profil en cours de construction</p>
                    <p className="mt-1 text-xs text-[#0B3445]/50">Ce talent n’a pas encore ajouté de détails à son profil.</p>
                  </div>
                ) : (
                  <div className={`grid gap-8 ${hasLeft && hasRight ? "md:grid-cols-5" : ""}`}>
                    {hasLeft && (
                      <div className={`space-y-8 ${hasRight ? "md:col-span-3" : ""}`}>
                        {bio && (
                          <Section title="À propos" icon={User} tone="navy">
                            <div className="rounded-2xl bg-white/65 p-4 ring-1 ring-white">
                              <p className={`whitespace-pre-line text-sm leading-7 text-[#0B3445]/70 ${bioLong && !bioOpen ? "line-clamp-4" : ""}`}>{bio}</p>
                              {bioLong && (
                                <button type="button" onClick={() => setBioOpen((v) => !v)} className="mt-1.5 text-xs font-extrabold text-[#0F9691] hover:underline">
                                  {bioOpen ? "Voir moins" : "Voir plus"}
                                </button>
                              )}
                            </div>
                          </Section>
                        )}

                        {experiences.length > 0 && (
                          <Section
                            title="Expériences"
                            icon={Layers}
                            tone="teal"
                            aside={experiences.length > 3 && <ToggleButton open={expOpen} count={experiences.length} onClick={() => setExpOpen((v) => !v)} />}
                          >
                            <Timeline
                              items={visibleExp}
                              lineClass="bg-gradient-to-b from-[#7CF0E8] to-[#16B8B1]"
                              dotClass="bg-[#16B8B1]"
                              getTitle={(e) => e.title}
                              getSub={(e) => e.company}
                            />
                          </Section>
                        )}

                        {educations.length > 0 && (
                          <Section
                            title="Formations"
                            icon={GraduationCap}
                            tone="blue"
                            aside={educations.length > 3 && <ToggleButton open={eduOpen} count={educations.length} onClick={() => setEduOpen((v) => !v)} />}
                          >
                            <Timeline
                              items={visibleEdu}
                              lineClass="bg-gradient-to-b from-[#9CCBFF] to-[#4F9BF0]"
                              dotClass="bg-[#4F9BF0]"
                              getTitle={(e) => e.degree}
                              getSub={(e) => e.institution}
                            />
                          </Section>
                        )}
                      </div>
                    )}

                    {hasRight && (
                      <div className={`space-y-8 ${hasLeft ? "md:col-span-2" : ""}`}>
                        {skills.length > 0 && (
                          <Section
                            title="Compétences"
                            icon={Zap}
                            tone="amber"
                            aside={skills.length > 8 && <ToggleButton open={skillsOpen} count={skills.length} onClick={() => setSkillsOpen((v) => !v)} />}
                          >
                            <ul className="divide-y divide-[#0B3445]/[0.06] overflow-hidden rounded-2xl bg-white/65 ring-1 ring-white">
                              {visibleSkills.map((skill) => {
                                const level = skill.pivot?.level;
                                return (
                                  <li key={skill.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                                    <div className="min-w-0">
                                      <p className="truncate text-[13px] font-extrabold text-[#0B3445]">{skill.name}</p>
                                      <p className="text-[10px] font-semibold text-[#0B3445]/40">{LEVEL_LABEL[level] || "Non précisé"}</p>
                                    </div>
                                    <LevelBars step={LEVEL_STEP[level] || 2} />
                                  </li>
                                );
                              })}
                            </ul>
                          </Section>
                        )}

                        {(externalLinks.length > 0 || portfolioHref) && (
                          <Section title="Liens" icon={Link2} tone="violet">
                            <div className="flex flex-wrap gap-2">
                              {portfolioHref && (
                                <a href={portfolioHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-3.5 py-1.5 text-xs font-extrabold text-[#06303A] transition hover:-translate-y-px">
                                  Portfolio <ExternalLink size={11} />
                                </a>
                              )}
                              {externalLinks.map(([label, url]) => (
                                <a
                                  key={label}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#0B3445]/75 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691]"
                                >
                                  {label} <ExternalLink size={11} />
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
            <div className="flex shrink-0 gap-2 border-t border-[#0B3445]/8 bg-white/90 px-4 py-3 sm:hidden">
              <button type="button" onClick={onClose} className="flex-1 rounded-xl bg-white py-2.5 text-[13px] font-bold text-[#0B3445]/70 ring-1 ring-[#0B3445]/10">
                Fermer
              </button>
              <button type="button" onClick={handleMessage} className="flex-[2] rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] py-2.5 text-[13px] font-extrabold text-[#06303A]">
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