// frontend/src/pages/TalentProfile.jsx
import React, { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  MapPin, MessageSquare, Lock, Briefcase, GraduationCap,
  Award, Languages, ExternalLink, Calendar, Phone, Mail, ArrowLeft,
  Loader2, Globe, Clock, Wrench, Sparkles, Share2, Check, Pencil,
  Star, FolderOpen, X, Send,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PublicNavbar from "../components/layout/PublicNavbar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Toast } from "../components/publications/PublicationsUI";
import { PubStyle } from "../components/publications/PublicationsKit";
// ✅ IMPORT DU BADGE UNIVERSITÉ
import VerifiedBadge from "../components/university/VerifiedBadge";

const LEVEL_LABEL = {
  beginner: "Débutant", intermediate: "Intermédiaire",
  advanced: "Avancé", expert: "Expert",
};
const LEVEL_PCT = { beginner: 25, intermediate: 50, advanced: 75, expert: 100 };
const LANG_LEVEL = {
  basic: "Notions", conversational: "Intermédiaire",
  fluent: "Courant", native: "Langue maternelle",
};

const STATUS_CFG = {
  available: { label: "Disponible", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  partially_available: { label: "Partiel", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  on_mission: { label: "En mission", dot: "bg-sky-500", badge: "bg-sky-50 text-sky-700 ring-sky-200" },
  unavailable: { label: "Non disponible", dot: "bg-rose-500", badge: "bg-rose-50 text-rose-700 ring-rose-200" },
};
const TYPE_LABEL = {
  full_time: "Temps plein", part_time: "Temps partiel", freelance: "Freelance",
  internship: "Stage", mission: "Mission",
};
const LOC_LABEL = { onsite: "Sur site", remote: "Télétravail", hybrid: "Hybride" };
const UNIT_LABEL = { percentage: "%", hours_per_week: "h/sem", days_per_week: "j/sem" };

const TABS = [
  { id: "all", label: "Tout", sections: ["about", "skills", "availability", "experiences", "educations", "certifications", "projects"] },
  { id: "about", label: "À propos", sections: ["about"] },
  { id: "skills", label: "Compétences", sections: ["skills"] },
  { id: "journey", label: "Parcours", sections: ["experiences", "educations", "certifications"] },
  { id: "projects", label: "Projets", sections: ["projects"] },
  { id: "availability", label: "Disponibilités", sections: ["availability"] },
];

const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

const SUB = "rounded-xl bg-white/70 p-3.5 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10";

const Card = ({ icon: Icon, title, children }) => (
  <section className={`rounded-2xl p-5 ${GLASS}`}>
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0B7F7A] ring-1 ring-[#16B8B1]/20">
        <Icon size={17} />
      </span>
      <h2 className="text-base font-extrabold text-[#102D43] dark:text-white">{title}</h2>
    </div>
    {children}
  </section>
);

const Chip = ({ children, tone = "default" }) => (
  <span
    className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
      tone === "violet"
        ? "bg-violet-50 text-violet-700 ring-violet-200"
        : "bg-white/70 text-slate-600 ring-white/90 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
    }`}
  >
    {children}
  </span>
);

const IntroRow = ({ icon: Icon, children, green }) => (
  <li className="flex items-start gap-3 text-sm">
    <Icon size={16} className={`mt-0.5 shrink-0 ${green ? "text-emerald-500" : "text-slate-400"}`} />
    <span className={`min-w-0 break-words font-medium ${green ? "text-emerald-700" : "text-slate-600 dark:text-slate-300"}`}>{children}</span>
  </li>
);

const SideTitle = ({ icon: Icon, children }) => (
  <p className="mb-2 flex items-center gap-2 text-xs font-extrabold text-slate-500 dark:text-slate-400">
    <Icon size={14} /> {children}
  </p>
);

/* Page standalone (visiteur) : fond aqua propre ; connecté : fond du AppShell */
function ProfileFrame({ user, children }) {
  if (user) {
    return (
      <AppShell>
        <PubStyle />
        <div className="w-full max-w-none bg-transparent px-3 pb-10 pt-4 font-['Plus_Jakarta_Sans',sans-serif] text-[#102D43] sm:px-5 lg:px-7 dark:text-white">
          {children}
        </div>
      </AppShell>
    );
  }
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#EAF8FF] via-[#D7F2F7] to-[#D3E6FF] font-['Plus_Jakarta_Sans',sans-serif] text-[#102D43] dark:from-[#071826] dark:via-[#0B3445] dark:to-[#12294D] dark:text-white">
      <PubStyle />
      <PublicNavbar variant="light" />
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pb-10 pt-[88px]">{children}</div>
    </div>
  );
}

/* Modale d'écriture d'un message (remplace window.prompt) */
function ComposeModal({ name, body, setBody, sending, onSend, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !sending) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sending, onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102D43]/30 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm" onClick={() => !sending && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Envoyer un message"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); onSend(); }}
        className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95"
      >
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-[#102D43] dark:text-white">Proposer une connexion</h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Votre message sera envoyé à {name}.</p>
          </div>
          <button type="button" onClick={onClose} disabled={sending} aria-label="Fermer" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={16} /></button>
        </div>
        <div className="px-5 pb-4">
          <textarea
            autoFocus
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Présentez-vous et expliquez votre besoin…"
            className="w-full resize-y rounded-2xl border border-white/90 bg-white/80 px-4 py-3 text-sm font-medium leading-6 text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-[#102D43]/[.07] bg-[#F2F7FA]/70 px-5 py-3">
          <button type="button" onClick={onClose} disabled={sending} className="rounded-xl px-4 py-2.5 text-[13px] font-bold text-slate-600 hover:bg-white">Annuler</button>
          <button type="submit" disabled={sending || !body.trim()} className="inline-flex items-center gap-2 rounded-xl bg-[#2CC4BE] px-4 py-2.5 text-[13px] font-bold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD] disabled:opacity-50">
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Envoyer
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TalentProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("all");
  const [copied, setCopied] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [messageBody, setMessageBody] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const isOwner = Boolean(user && profile && profile.user_id === user.id);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setTab("all");
    api.get(`/professional-profiles/${id}`)
      .then((res) => setProfile(res.data))
      .catch((err) => {
        if (err.response?.status === 403) setError("private");
        else if (err.response?.status === 404) setError("not_found");
        else setError("error");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const startConversation = () => {
    if (!user) { navigate("/login"); return; }
    setComposeOpen(true);
  };

  const sendMessage = async () => {
    const body = messageBody.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.post("/conversations", { participant_ids: [profile.user_id], body });
      setComposeOpen(false);
      setMessageBody("");
      navigate("/messages");
    } catch {
      setToast({ type: "error", title: "Erreur", message: "Le message n'a pas pu être envoyé." });
    } finally {
      setSending(false);
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: profile?.user?.name || "Profil TalentShare", url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      if (err.name !== "AbortError") setToast({ type: "warning", title: "Partage impossible", message: `Copiez ce lien : ${url}` });
    }
  };

  if (loading) {
    return (
      <ProfileFrame user={user}>
        <div className="flex h-[60vh] items-center justify-center">
          <Loader2 className="animate-spin text-[#16B8B1]" size={40} />
        </div>
      </ProfileFrame>
    );
  }

  if (error === "private" || error === "not_found") {
    return (
      <ProfileFrame user={user}>
        <div className={`mx-auto mt-10 max-w-xl rounded-3xl px-6 py-14 text-center ${GLASS}`}>
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#0B7F7A]">
            <Lock size={26} />
          </div>
          <h1 className="text-xl font-extrabold text-[#102D43] dark:text-white">
            {error === "private" ? "Profil privé" : "Profil introuvable"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {error === "private"
              ? "Cet utilisateur a choisi de garder son profil privé. Vous pourrez le voir une fois une relation établie (mission, conversation)."
              : "Ce profil n'existe pas ou a été supprimé."}
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#2CC4BE] px-5 py-2.5 text-sm font-bold text-[#062B33] transition hover:bg-[#22B3AD]"
          >
            <ArrowLeft size={15} /> Retour
          </button>
        </div>
      </ProfileFrame>
    );
  }

  if (error || !profile) {
    return (
      <ProfileFrame user={user}>
        <p className="py-20 text-center text-slate-500 dark:text-slate-400">Erreur de chargement</p>
      </ProfileFrame>
    );
  }

  const groupedSkills = Object.values(
    (profile.skills || []).reduce((acc, s) => {
      const cat = s.category?.parent?.name || s.category?.name || "Autres";
      const icon = s.category?.parent?.icon || s.category?.icon || "";
      if (!acc[cat]) acc[cat] = { name: cat, icon, items: [] };
      acc[cat].items.push(s);
      return acc;
    }, {})
  );

  const nextAvail = (profile.availability_windows || [])
    .filter((a) => a.status === "available" && new Date(a.end_at) >= new Date())
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))[0];

  const canSeeFull = isOwner
    || profile.visibility === "public"
    || (profile.visibility === "network" && user);

  const projects = profile.portfolio?.projects || [];
  const location = profile.city
    ? `${profile.city}${profile.country ? `, ${profile.country}` : ""}`
    : null;
  const nextAvailLabel = nextAvail
    ? new Date(nextAvail.start_at).toLocaleDateString("fr-FR", { month: "short", day: "numeric" })
    : null;
  const initials = profile.user.name?.split(" ").map((n) => n[0]).join("").slice(0, 2);
  const isStudent = profile.profile_type === "student";
  const hasLinks =
    profile.portfolio_url || profile.linkedin_url || profile.github_url || profile.behance_url;
  const showContact = profile.can_view_contact && (profile.user?.phone || profile.user?.email);

  const sections = {
    about: profile.bio ? (
      <Card key="about" icon={Sparkles} title="À propos">
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">{profile.bio}</p>
      </Card>
    ) : null,

    skills: groupedSkills.length > 0 ? (
      <Card key="skills" icon={Wrench} title="Compétences">
        <div className="space-y-5">
          {groupedSkills.map((group) => (
            <div key={group.name}>
              <p className="mb-2.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">
                {group.icon} {group.name}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((s) => (
                  <div key={s.id} className={SUB}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#102D43] dark:text-white">{s.name}</p>
                      {s.pivot?.is_featured && <Star size={14} className="fill-amber-400 text-amber-400" />}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {LEVEL_LABEL[s.pivot?.level] || "Intermédiaire"}
                      {s.pivot?.years_experience
                        ? ` · ${s.pivot.years_experience} an${s.pivot.years_experience > 1 ? "s" : ""}`
                        : ""}
                    </p>
                    <div className="mt-2.5 h-1.5 rounded-full bg-[#102D43]/[.08] dark:bg-white/10">
                      <div className="h-1.5 rounded-full bg-gradient-to-r from-[#36CFC9] to-[#0F9691]" style={{ width: `${LEVEL_PCT[s.pivot?.level] || 50}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    ) : null,

    availability: profile.availability_windows?.length > 0 ? (
      <Card key="availability" icon={Clock} title="Disponibilités">
        <div className="grid gap-2.5 xl:grid-cols-2">
          {profile.availability_windows.map((a) => {
            const st = STATUS_CFG[a.status] || { label: a.status, dot: "bg-slate-400", badge: "bg-slate-50 text-slate-600 ring-slate-200" };
            const typeLabel = TYPE_LABEL[a.type] || a.type;
            const locLabel = LOC_LABEL[a.location_type] || "";
            const unit = UNIT_LABEL[a.workload_unit] || "";

            const today = new Date();
            const isActive = new Date(a.start_at) <= today && new Date(a.end_at) >= today;
            const daysLeft = Math.ceil((new Date(a.end_at) - today) / (1000 * 60 * 60 * 24));
            const isExpiringSoon = daysLeft > 0 && daysLeft <= 15;

            return (
              <div key={a.id} className={`${SUB} p-4`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102D43] dark:text-white">
                    <Calendar size={14} className="text-slate-400" />
                    {new Date(a.start_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    <span className="text-slate-400">→</span>
                    {new Date(a.end_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                  <div className="flex items-center gap-2">
                    {isExpiringSoon && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">Expire dans {daysLeft} j</span>
                    )}
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${st.badge}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} /> {st.label}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {typeLabel && <Chip>{typeLabel}</Chip>}
                  {a.workload_value > 0 && <Chip>{a.workload_value}{unit}</Chip>}
                  {locLabel && <Chip>{locLabel}{a.location_city && ` · ${a.location_city}`}</Chip>}
                  {a.is_recurring && <Chip tone="violet">Récurrent ({a.recurrence_pattern})</Chip>}
                </div>

                {a.notes && <p className="mt-3 text-xs italic text-slate-500 dark:text-slate-400">"{a.notes}"</p>}

                {isActive && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    Période en cours
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    ) : null,

    experiences: canSeeFull && profile.experiences?.length > 0 ? (
      <Card key="experiences" icon={Briefcase} title="Expériences">
        <div className="space-y-5">
          {profile.experiences.map((exp) => (
            <div key={exp.id} className="border-l-2 border-[#16B8B1]/40 pl-4">
              <p className="font-bold text-[#102D43] dark:text-white">{exp.title}</p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{exp.company}</p>
              <p className="mt-1 text-xs font-medium text-slate-400">
                {exp.start_date?.slice(0, 7)} → {exp.is_current ? "Aujourd'hui" : exp.end_date?.slice(0, 7)}
              </p>
              {exp.description && <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{exp.description}</p>}
            </div>
          ))}
        </div>
      </Card>
    ) : null,

    educations: canSeeFull && profile.educations?.length > 0 ? (
      <Card key="educations" icon={GraduationCap} title="Formations">
        <div className="space-y-5">
          {profile.educations.map((edu) => (
            <div key={edu.id} className="border-l-2 border-sky-400/50 pl-4">
              <p className="font-bold text-[#102D43] dark:text-white">{edu.degree}</p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{edu.institution}</p>
              {edu.field_of_study && <p className="text-xs text-slate-500 dark:text-slate-400">{edu.field_of_study}</p>}
              <p className="mt-1 text-xs font-medium text-slate-400">
                {edu.start_date?.slice(0, 7)} → {edu.is_current ? "Aujourd'hui" : edu.end_date?.slice(0, 7)}
              </p>
            </div>
          ))}
        </div>
      </Card>
    ) : null,

    certifications: canSeeFull && profile.certifications?.length > 0 ? (
      <Card key="certifications" icon={Award} title="Certifications">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {profile.certifications.map((c) => (
            <div key={c.id} className={SUB}>
              <p className="font-bold text-[#102D43] dark:text-white">{c.name}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{c.issuing_organization}</p>
              {c.credential_url && (
                <a href={c.credential_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0F9691] hover:underline">
                  Vérifier <ExternalLink size={11} />
                </a>
              )}
            </div>
          ))}
        </div>
      </Card>
    ) : null,

    projects: canSeeFull && projects.length > 0 ? (
      <Card key="projects" icon={FolderOpen} title="Projets & réalisations">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div key={p.id} className={`${SUB} p-4 transition hover:-translate-y-0.5 hover:bg-white`}>
              <p className="font-bold text-[#102D43] dark:text-white">{p.title}</p>
              {p.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{p.description}</p>}
              {p.technologies?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.technologies.map((t, i) => <Chip key={i}>{t}</Chip>)}
                </div>
              )}
              {p.project_url && (
                <a href={p.project_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0F9691] hover:underline">
                  Voir <ExternalLink size={11} />
                </a>
              )}
            </div>
          ))}
        </div>
      </Card>
    ) : null,
  };

  const activeTab = TABS.find((t) => t.id === tab);
  const keys = activeTab.sections.filter((k) => sections[k]);

  /* Expériences et formations côte à côte quand les deux existent */
  const feed = [];
  for (let i = 0; i < keys.length; i += 1) {
    if (keys[i] === "experiences" && keys[i + 1] === "educations") {
      feed.push(
        <div key="journey-pair" className="grid items-start gap-4 xl:grid-cols-2">
          {sections.experiences}
          {sections.educations}
        </div>
      );
      i += 1;
    } else {
      feed.push(sections[keys[i]]);
    }
  }

  return (
    <ProfileFrame user={user}>
      {/* ---------- Identité ---------- */}
      <div className={`overflow-hidden rounded-3xl ${GLASS}`}>
        <div className="relative bg-gradient-to-r from-[#DDF8F7]/70 via-white/30 to-transparent px-5 py-5 sm:px-7">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#102D43] shadow-sm ring-1 ring-white/90 transition hover:text-[#0F9691]"
          >
            <ArrowLeft size={13} /> Retour
          </button>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="shrink-0">
              {profile.avatar_path ? (
                <img src={`/storage/${profile.avatar_path}`} alt={profile.user.name} className="h-24 w-24 rounded-3xl border-4 border-white object-cover shadow-lg sm:h-28 sm:w-28" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-[#36CFC9] to-[#0F9691] text-4xl font-extrabold text-white shadow-lg sm:h-28 sm:w-28">
                  {initials}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-2xl font-extrabold leading-tight tracking-tight text-[#102D43] dark:text-white sm:text-3xl">
                  {profile.user.name}
                </h1>
                {profile.is_verified && (
                  <span className="rounded-full bg-[#16B8B1]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#0B7F7A]">Vérifié</span>
                )}
                {/* ✅ BADGE UNIVERSITÉ */}
                <VerifiedBadge userId={profile.user_id} />
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-white/90">
                  {isStudent ? "Jeune talent" : "Talent"}
                </span>
              </div>

              {profile.headline && <p className="mt-1 text-base font-semibold text-[#0F9691]">{profile.headline}</p>}

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                {location && <span className="flex items-center gap-1.5"><MapPin size={14} /> {location}</span>}
                {nextAvailLabel && (
                  <span className="flex items-center gap-1.5 text-emerald-600"><Calendar size={14} /> Disponible dès {nextAvailLabel}</span>
                )}
                <span>
                  {profile.skills?.length || 0} compétences
                  {canSeeFull && ` · ${profile.experiences?.length || 0} exp · ${projects.length} projets`}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {isOwner ? (
                <Link to="/profile" className="inline-flex items-center gap-2 rounded-xl bg-[#2CC4BE] px-5 py-2.5 text-sm font-bold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD]">
                  <Pencil size={15} /> Modifier mon profil
                </Link>
              ) : (
                <button onClick={startConversation} className="inline-flex items-center gap-2 rounded-xl bg-[#2CC4BE] px-5 py-2.5 text-sm font-bold text-[#062B33] shadow-[0_10px_22px_-12px_rgba(22,184,177,.9)] transition hover:bg-[#22B3AD]">
                  <MessageSquare size={16} /> Proposer une connexion
                </button>
              )}
              <button onClick={share} className="inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2.5 text-sm font-bold text-[#102D43] shadow-sm ring-1 ring-white/90 transition hover:bg-white hover:text-[#0F9691]">
                {copied ? <Check size={15} /> : <Share2 size={15} />}
                {copied ? "Lien copié !" : "Partager"}
              </button>
            </div>
          </div>

          {!user && (
            <p className="mt-3 text-xs font-medium text-slate-500">
              <Link to="/login" className="font-bold text-[#0F9691] hover:underline">Connectez-vous</Link> pour contacter ce profil.
            </p>
          )}
        </div>

        <nav className="flex gap-1 overflow-x-auto border-t border-[#102D43]/[.07] px-4 dark:border-white/10 sm:px-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative whitespace-nowrap px-3.5 py-3 text-sm font-bold transition ${
                tab === t.id ? "text-[#102D43] dark:text-white" : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
              }`}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-[#2CC4BE]" />}
            </button>
          ))}
        </nav>
      </div>

      {!canSeeFull && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-amber-50/90 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          <Lock size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Profil en accès réseau limité</p>
            <p className="mt-0.5 text-xs text-amber-700/80">
              Connectez-vous ou établissez une relation (mission, conversation) pour voir toutes les informations.
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className={`rounded-2xl p-5 ${GLASS}`}>
            <h2 className="text-base font-extrabold text-[#102D43] dark:text-white">Intro</h2>
            <ul className="mt-4 space-y-3">
              {location && <IntroRow icon={MapPin}>{location}</IntroRow>}
              {nextAvailLabel && <IntroRow icon={Calendar} green>Disponible dès {nextAvailLabel}</IntroRow>}
              {showContact && profile.user.phone && <IntroRow icon={Phone}>{profile.user.phone}</IntroRow>}
              {showContact && profile.user.email && <IntroRow icon={Mail}>{profile.user.email}</IntroRow>}
            </ul>

            {canSeeFull && profile.languages?.length > 0 && (
              <div className="mt-5 border-t border-[#102D43]/[.07] pt-4 dark:border-white/10">
                <SideTitle icon={Languages}>Langues</SideTitle>
                <div className="flex flex-wrap gap-2">
                  {profile.languages.map((l) => (
                    <Chip key={l.id}>
                      {l.name} <span className="text-slate-400">· {LANG_LEVEL[l.level] || l.level}</span>
                    </Chip>
                  ))}
                </div>
              </div>
            )}

            {canSeeFull && hasLinks && (
              <div className="mt-5 border-t border-[#102D43]/[.07] pt-4 dark:border-white/10">
                <SideTitle icon={Globe}>Liens externes</SideTitle>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["Portfolio", profile.portfolio_url],
                    ["LinkedIn", profile.linkedin_url],
                    ["GitHub", profile.github_url],
                    ["Behance", profile.behance_url],
                  ]
                    .filter(([, url]) => !!url)
                    .map(([name, url]) => (
                      <a
                        key={name}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-white/90 transition hover:text-[#0F9691] hover:ring-[#16B8B1]/40"
                      >
                        {name} <ExternalLink size={11} />
                      </a>
                    ))}
                </div>
              </div>
            )}
          </section>
        </aside>

        <div className="min-w-0 space-y-4">
          {feed.length > 0 ? (
            feed
          ) : (
            <div className={`rounded-2xl p-10 text-center text-sm font-medium text-slate-500 ${GLASS}`}>
              Rien à afficher pour le moment.
            </div>
          )}
        </div>
      </div>

      {composeOpen && (
        <ComposeModal
          name={profile.user.name}
          body={messageBody}
          setBody={setMessageBody}
          sending={sending}
          onSend={sendMessage}
          onClose={() => setComposeOpen(false)}
        />
      )}
      {toast && <Toast type={toast.type} title={toast.title} message={toast.message} onClose={closeToast} />}
    </ProfileFrame>
  );
}