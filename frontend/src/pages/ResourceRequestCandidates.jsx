import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, Check, CheckCircle2, Clock3, ExternalLink, FileText, FolderOpen,
  Inbox, Laptop, Mail, MapPin, Send, Target, UserRound, Users, XCircle, Video, Zap, X,
} from "lucide-react";

import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import { Avatar, fileUrl, timeAgo } from "../components/activity/shared";
import { Toast } from "../components/publications/PublicationsUI";
import {
  PubStyle, Btn, Chip, StatusPill, SearchBox, FilterPills, SortSelect,
  Skeleton, Empty, useCountUp,
} from "../components/publications/PublicationsKit";

/* ============================================================
   CONFIG
============================================================ */
const GLASS =
  "border border-white/90 bg-white/75 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_14px_34px_-26px_rgba(16,45,67,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#10224A]/60";

const STATUS = {
  sent: { label: "Nouvelle", tone: "amber" },
  viewed: { label: "Consultée", tone: "blue" },
  accepted: { label: "Acceptée", tone: "teal" },
  declined: { label: "Refusée", tone: "rose" },
  expired: { label: "Expirée", tone: "slate" },
  cancelled: { label: "Annulée", tone: "slate" },
};
const INTERVIEW = { scheduled: "Entretien planifié", validated: "Entretien validé", failed: "Entretien non concluant" };
const ROLE_LABEL = { student: "Étudiant", employee: "Salarié" };
const MISSION_LABELS = { mission: "Mission ponctuelle", staffing: "Mise à disposition", freelance: "Prestation freelance" };
const BREAKDOWN_LABELS = {
  skills: "Compétences", skill: "Compétences", location: "Localisation", city: "Localisation",
  availability: "Disponibilité", level: "Niveau", experience: "Expérience", remote: "Télétravail",
};
const TOAST_TITLES = { success: "Succès", error: "Erreur", warning: "Attention", info: "Information" };

const asArray = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.data) ? d.data : []);
const statusOf = (p) => p.display_status || p.status;
const isPending = (st) => ["sent", "viewed"].includes(st);
const cfgOf = (st) => STATUS[st] || { label: st || "—", tone: "slate" };
const nameOf = (s) => (typeof s === "string" ? s : s?.name || "");

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : null;
const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

/* ============================================================
   PETITS COMPOSANTS
============================================================ */
function Ring({ score, size = 44 }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  const color = score >= 70 ? "#16B8B1" : score >= 50 ? "#F59E0B" : "#94A3B8";
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }} title={`Compatibilité : ${score} %`}>
      <svg viewBox="0 0 40 40" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" stroke="currentColor" className="text-[#102D43]/10 dark:text-white/10" />
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" strokeLinecap="round" stroke={color}
          strokeDasharray={c} strokeDashoffset={c - (c * Math.min(100, score)) / 100} style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <span className="absolute text-[10px] font-extrabold" style={{ color }}>{score}%</span>
    </span>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h4 className="mb-2 text-xs font-extrabold text-slate-500">{title}</h4>
      {children}
    </section>
  );
}

/* Indicateur compact : icône, chiffre, libellé */
function Stat({ icon: Icon, label, value, suffix, tone = "teal", attention }) {
  const n = useCountUp(value);
  const tones = {
    teal: "bg-[#16B8B1]/12 text-[#0B7F7A]",
    amber: "bg-amber-100 text-amber-700",
    blue: "bg-sky-100 text-sky-700",
    violet: "bg-violet-100 text-violet-700",
  };
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]} ${attention ? "ring-2 ring-amber-300/60" : ""}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="flex items-baseline gap-1 text-xl font-extrabold tabular-nums text-[#102D43] dark:text-white">
          {n}{suffix && <span className="text-xs font-bold text-slate-400">{suffix}</span>}
        </p>
        <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

function ConfirmDecline({ name, busy, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !busy) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#102D43]/30 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm" onClick={() => !busy && onCancel()}>
      <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="pub-modal w-full max-w-sm overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_40px_90px_-30px_rgba(16,45,67,.55)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0B2235]/95">
        <div className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600"><XCircle size={20} /></span>
          <h2 className="mt-4 text-base font-extrabold text-[#102D43] dark:text-white">Refuser cette proposition ?</h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{name} sera informé(e) de votre refus. Cette action est définitive.</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#102D43]/[.07] bg-[#F2F7FA]/70 px-5 py-3 dark:border-white/10 dark:bg-white/5">
          <Btn variant="secondary" size="md" onClick={onCancel} disabled={busy}>Annuler</Btn>
          <button type="button" onClick={onConfirm} disabled={busy}
            className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-[13px] font-bold text-white shadow-sm shadow-rose-600/25 transition hover:bg-rose-700 disabled:opacity-60">
            {busy ? "Refus…" : "Refuser"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ============================================================
   LISTE : carte candidat compacte
============================================================ */
function ProposalRow({ p, active, onSelect }) {
  const st = statusOf(p);
  const cfg = cfgOf(st);
  const score = p.match_score != null ? Math.round(Number(p.match_score)) : null;
  const unread = p.status === "sent";
  const email = p.profile?.user?.email;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`group relative w-full overflow-hidden rounded-2xl border p-3 text-left transition duration-200 ${
        active
          ? "border-[#36CFC9]/70 bg-white shadow-[0_16px_32px_-22px_rgba(15,150,145,.6)] dark:bg-[#131E47]"
          : "border-white/90 bg-white/60 hover:-translate-y-0.5 hover:border-[#36CFC9]/40 hover:bg-white/90 dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <span className={`absolute inset-y-3 left-0 w-1 rounded-r-full bg-[#2CC4BE] transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <Avatar src={fileUrl(p.profile?.avatar_path)} name={p.profile?.user?.name} size={40} />
          {unread && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16B8B1] dark:border-[#131E47]" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-extrabold text-[#102D43] dark:text-white">{p.profile?.user?.name || "Talent"}</p>
          <p className="truncate text-[11.5px] font-medium text-slate-500 dark:text-slate-400">{email || p.profile?.headline || "Profil talent"}</p>
        </div>
        {score != null && <Ring score={score} size={38} />}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <StatusPill tone={cfg.tone} label={cfg.label} live={unread} />
          {INTERVIEW[p.interview_status] && p.interview_status !== "pending" && (
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">{INTERVIEW[p.interview_status]}</span>
          )}
        </div>
        <span className="shrink-0 text-[11px] font-medium text-slate-400">{timeAgo(p.sent_at || p.created_at)}</span>
      </div>
    </button>
  );
}

/* ============================================================
   DOSSIER DU CANDIDAT SÉLECTIONNÉ
============================================================ */
function ProposalDetail({ p, busy, onDecline, onAccept, onBack }) {
  const [tab, setTab] = useState("dossier");
  const st = statusOf(p);
  const cfg = cfgOf(st);
  const score = p.match_score != null ? Math.round(Number(p.match_score)) : null;
  const byCompany = !!p.proposed_by_company_id;
  const pending = isPending(st);
  const userId = p.profile?.user_id ?? p.profile?.user?.id;
  const email = p.profile?.user?.email;
  const place = [p.profile?.city, p.profile?.country].filter(Boolean).join(", ");

  const skills = asArray(p.profile?.skills).map(nameOf).filter(Boolean);
  const experiences = asArray(p.profile?.experiences);
  const hasProfile = skills.length > 0 || experiences.length > 0 || !!p.profile?.bio;
  const portfolioHref = p.portfolio?.public_slug ? `/portfolio/${p.portfolio.public_slug}` : p.profile?.portfolio_url || null;
  const cvHref = p.cv_path ? `/storage/${p.cv_path}` : null;

  const timeline = [
    { label: "Proposition envoyée", date: p.sent_at || p.created_at, done: true },
    { label: "Consultée par vous", date: p.viewed_at, done: !!p.viewed_at },
    p.interview_at && { label: INTERVIEW[p.interview_status] || "Entretien", date: p.interview_at, done: true, time: true },
    p.responded_at && { label: st === "accepted" ? "Acceptée" : st === "declined" ? "Refusée" : "Réponse", date: p.responded_at, done: true },
  ].filter(Boolean);

  const tabs = [
    { id: "dossier", label: "Dossier" },
    hasProfile && { id: "profil", label: "Profil" },
    { id: "historique", label: "Historique" },
  ].filter(Boolean);

  return (
    <div className={`pub-rise overflow-hidden rounded-3xl ${GLASS}`}>
      {/* Identité compacte */}
      <div className="relative border-b border-[#102D43]/[.07] bg-gradient-to-r from-[#DDF8F7]/70 via-white/40 to-transparent px-5 py-4 dark:border-white/10">
        <button type="button" onClick={onBack} className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0F9691] lg:hidden">
          <ArrowLeft size={14} /> Retour à la liste
        </button>
        <div className="flex items-center gap-4">
          <Avatar src={fileUrl(p.profile?.avatar_path)} name={p.profile?.user?.name} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-extrabold tracking-tight text-[#102D43] dark:text-white">{p.profile?.user?.name || "Talent"}</h3>
              <StatusPill tone={cfg.tone} label={cfg.label} live={p.status === "sent"} />
            </div>
            <p className="truncate text-[13px] font-medium text-slate-500 dark:text-slate-400">{p.profile?.headline || "Profil talent"}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-slate-500">
              {email && <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-[#0F9691]"><Mail size={12} />{email}</a>}
              {place && <span className="inline-flex items-center gap-1"><MapPin size={12} />{place}</span>}
              <span>{byCompany ? `Proposé par ${p.proposing_company?.name || "une entreprise"}` : "Candidature directe"}</span>
            </div>
          </div>
          {score != null && (
            <div className="hidden shrink-0 items-center gap-2 rounded-2xl bg-white/70 px-3 py-2 ring-1 ring-white/90 sm:flex">
              <Ring score={score} size={40} />
              <span className="text-[11px] font-bold leading-tight text-slate-500">Compati-<br />bilité</span>
            </div>
          )}
        </div>

        <div role="tablist" className="mt-3 flex gap-1">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`relative px-3 py-2 text-[13px] font-bold transition ${tab === t.id ? "text-[#102D43] dark:text-white" : "text-slate-400 hover:text-slate-700"}`}>
              {t.label}
              {tab === t.id && <span className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-[#2CC4BE]" />}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5 p-5 lg:max-h-[calc(100vh-380px)] lg:min-h-[240px] lg:overflow-y-auto">
        {tab === "dossier" && (
          <>
            {(p.start_at || p.end_at || p.workload_percent || p.remote || p.days_until_expiry != null) && (
              <div className="flex flex-wrap gap-2">
                {p.start_at && <Chip icon={CalendarDays}>{fmtDate(p.start_at)}{p.end_at ? ` → ${fmtDate(p.end_at)}` : ""}</Chip>}
                {p.workload_percent ? <Chip icon={Clock3}>{p.workload_percent} % du temps</Chip> : null}
                {p.remote ? <Chip icon={Laptop} tone="teal">Télétravail</Chip> : null}
                {pending && p.days_until_expiry != null && (
                  <Chip icon={Clock3} tone={p.days_until_expiry <= 3 ? "danger" : "warn"}>Expire dans {p.days_until_expiry} j</Chip>
                )}
              </div>
            )}

            <Section title="Message du candidat">
              <div className="rounded-2xl bg-white/70 p-4 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
                <p className="whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{p.message || "Aucun message joint."}</p>
              </div>
            </Section>

            {p.conditions && (
              <Section title="Conditions proposées">
                <p className="whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{p.conditions}</p>
              </Section>
            )}

            {p.interview_at && (
              <Section title="Entretien">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-violet-50/80 p-3.5 ring-1 ring-violet-200">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-white"><Video size={16} /></span>
                    <div>
                      <p className="text-sm font-extrabold text-violet-900">{fmtDateTime(p.interview_at)}</p>
                      <p className="text-xs font-medium text-violet-700/80">{p.interview_location || (p.interview_mode === "visio" ? "Visioconférence" : "Sur site")}</p>
                    </div>
                  </div>
                  {p.interview_link && p.interview_status === "scheduled" && (
                    <a href={p.interview_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700">
                      Rejoindre <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </Section>
            )}

            {(portfolioHref || cvHref) && (
              <Section title="Documents">
                <div className="flex flex-wrap gap-2">
                  {portfolioHref && <a href={portfolioHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-[#102D43] ring-1 ring-white/90 transition hover:text-[#0F9691]"><FolderOpen size={13} />Portfolio<ExternalLink size={11} className="text-slate-400" /></a>}
                  {cvHref && <a href={cvHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-[#102D43] ring-1 ring-white/90 transition hover:text-[#0F9691]"><FileText size={13} />CV<ExternalLink size={11} className="text-slate-400" /></a>}
                </div>
              </Section>
            )}
          </>
        )}

        {tab === "profil" && (
          <>
            {p.profile?.bio && <Section title="À propos"><p className="whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{p.profile.bio}</p></Section>}
            {skills.length > 0 && (
              <Section title="Compétences">
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s) => <span key={s} className="rounded-lg bg-[#DDF8F7]/80 px-2.5 py-1 text-xs font-semibold text-[#0B7F7A] ring-1 ring-[#16B8B1]/15">{s}</span>)}
                </div>
              </Section>
            )}
            {experiences.length > 0 && (
              <Section title="Expériences">
                <ol className="space-y-3 border-l-2 border-[#16B8B1]/30 pl-4">
                  {experiences.map((e, i) => (
                    <li key={e.id ?? i}>
                      <p className="text-[13px] font-bold text-[#102D43] dark:text-white">{e.title}</p>
                      <p className="text-xs font-medium text-slate-500">{[e.company, `${e.start_date?.slice(0, 7) || ""}${e.start_date ? " → " : ""}${e.is_current ? "Aujourd'hui" : e.end_date?.slice(0, 7) || ""}`].filter(Boolean).join(" · ")}</p>
                    </li>
                  ))}
                </ol>
              </Section>
            )}
          </>
        )}

        {tab === "historique" && (
          <ol>
            {timeline.map((s, i) => (
              <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
                {i < timeline.length - 1 && <span className="absolute left-[9px] top-5 h-full w-px bg-[#102D43]/10" />}
                <span className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-[#2CC4BE] text-[#062B33]" : "bg-slate-200 text-slate-400"}`}>
                  {s.done ? <Check size={11} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-[#102D43] dark:text-white">{s.label}</p>
                  <p className="text-[11px] font-medium text-slate-400">{s.date ? (s.time ? fmtDateTime(s.date) : fmtDate(s.date)) : "En attente"}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[#102D43]/[.07] bg-white/60 px-5 py-3 dark:border-white/10 dark:bg-white/5">
        {pending && !byCompany && <Btn to={`/proposals/${p.id}`} variant="primary" size="md" icon={CalendarDays}>Planifier l'entretien</Btn>}
        {pending && byCompany && <Btn variant="primary" size="md" icon={CheckCircle2} disabled={busy} onClick={() => onAccept(p)}>Accepter</Btn>}
        {pending && <Btn variant="danger" size="md" icon={XCircle} disabled={busy} onClick={() => onDecline(p)}>Refuser</Btn>}
        <span className="flex-1" />
        {userId && <Btn to={`/talents/${userId}`} variant="ghost" icon={UserRound}>Voir le profil</Btn>}
        <Btn to={`/proposals/${p.id}`} variant="secondary" icon={ExternalLink}>Ouvrir</Btn>
      </div>
    </div>
  );
}

/* ============================================================
   CARTE MATCHING
============================================================ */
function CandidateCard({ c, index, invited, proposed, inviting, onInvite }) {
  const m = c.match || {};
  const score = Math.round(Number(m.total ?? c.match_score ?? 0));
  const matched = (m.matched_skills || m.matched || m.matching_skills || []).map(nameOf).filter(Boolean);
  const missing = (m.missing_skills || m.missing || []).map(nameOf).filter(Boolean);
  const bars = Object.entries(m)
    .filter(([k, v]) => k !== "total" && typeof v === "number" && v >= 0 && v <= 100)
    .slice(0, 4);
  const userId = c.user_id ?? c.profile_id;

  return (
    <article className={`pub-rise group flex flex-col overflow-hidden rounded-2xl ${GLASS} transition-all duration-300 hover:-translate-y-1 hover:border-[#36CFC9]/60 hover:bg-white/90`} style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Avatar src={fileUrl(c.avatar_path)} name={c.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-extrabold text-[#102D43] dark:text-white">{c.name}</p>
            <p className="line-clamp-1 text-[12px] font-medium text-slate-500 dark:text-slate-400">{c.headline || "Profil talent"}</p>
          </div>
          <Ring score={score} size={44} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ROLE_LABEL[c.role] && <Chip icon={UserRound}>{ROLE_LABEL[c.role]}</Chip>}
          {c.city && <Chip icon={MapPin}>{c.city}</Chip>}
          {proposed && <Chip icon={CheckCircle2} tone="teal">A déjà proposé</Chip>}
        </div>

        {bars.length > 0 && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {bars.map(([k, v]) => (
              <div key={k}>
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500">
                  <span>{BREAKDOWN_LABELS[k] || k}</span><span className="tabular-nums">{Math.round(v)}%</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#102D43]/[.08]">
                  <span className="block h-full rounded-full bg-[#2CC4BE]" style={{ width: `${Math.max(3, v)}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {(matched.length > 0 || missing.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {matched.slice(0, 4).map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-lg bg-[#16B8B1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0B7F7A]"><Check size={10} />{s}</span>
            ))}
            {missing.slice(0, 3).map((s) => (
              <span key={s} className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-400 line-through decoration-slate-300">{s}</span>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#102D43]/[.07] bg-white/50 px-3 py-2.5">
        <Btn to={`/talents/${userId}`} variant="ghost" icon={UserRound}>Profil</Btn>
        {proposed ? (
          <span className="text-xs font-bold text-[#0F9691]">Voir dans Propositions</span>
        ) : invited ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#16B8B1]/10 px-3 py-2 text-xs font-bold text-[#0F9691]"><CheckCircle2 size={14} />Invité(e)</span>
        ) : (
          <Btn variant="primary" icon={Send} disabled={inviting} onClick={() => onInvite(c)}>{inviting ? "Envoi…" : "Inviter à proposer"}</Btn>
        )}
      </div>
    </article>
  );
}

/* ============================================================
   PAGE
============================================================ */
export default function ResourceRequestCandidates() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const tab = params.get("tab") === "matching" ? "matching" : "proposals";
  const setTab = (t) => setParams(t === "matching" ? { tab: "matching" } : {}, { replace: true });

  const [request, setRequest] = useState(null);
  const [requestError, setRequestError] = useState(false);
  const [proposals, setProposals] = useState([]);
  const [candidates, setCandidates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [matchFilter, setMatchFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(params.get("proposal"));
  const [mobileDetail, setMobileDetail] = useState(!!params.get("proposal"));

  const [busy, setBusy] = useState(null);
  const [pendingDecline, setPendingDecline] = useState(null);
  const [invited, setInvited] = useState(() => new Set());
  const [inviting, setInviting] = useState(null);
  // Notifications : toast global (haut à droite)
  const [notice, setNotice] = useState(null);
  const notify = useCallback((message, type = "success") => setNotice({ message, type }), []);
  const closeNotice = useCallback(() => setNotice(null), []);

  /* ----------------------------- chargement ----------------------------- */
  const loadProposals = useCallback(async () => {
    try {
      const res = await api.get("/proposals/received");
      setProposals(asArray(res.data).filter((p) => String(p.resource_request_id) === String(id)));
    } catch {
      setProposals([]);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get(`/resource-requests/${id}`).then((r) => r.data).catch(() => null),
      loadProposals(),
    ]).then(([req]) => {
      if (!active) return;
      if (!req) setRequestError(true);
      else if (req.is_owner === false) navigate(`/resource-requests/${id}`, { replace: true });
      else setRequest(req);
      setLoading(false);
    });
    const onFocus = () => loadProposals();
    window.addEventListener("focus", onFocus);
    return () => { active = false; window.removeEventListener("focus", onFocus); };
  }, [id, loadProposals, navigate]);

  useEffect(() => {
    if (tab !== "matching" || candidates !== null || !request) return;
    setLoadingMatch(true);
    api.get(`/resource-requests/${id}/candidates`)
      .then((r) => setCandidates(asArray(r.data)))
      .catch(() => { setCandidates([]); notify("Impossible de charger le matching.", "error"); })
      .finally(() => setLoadingMatch(false));
  }, [tab, candidates, request, id, notify]);

  /* ----------------------------- données dérivées ----------------------------- */
  const stats = useMemo(() => {
    const total = proposals.length;
    const toTreat = proposals.filter((p) => isPending(statusOf(p))).length;
    const accepted = proposals.filter((p) => statusOf(p) === "accepted").length;
    const positions = Number(request?.positions_count || 1);
    const remaining = request?.remaining_positions !== undefined && request?.remaining_positions !== null
      ? Number(request.remaining_positions)
      : Math.max(0, positions - accepted);
    return { total, toTreat, accepted, remaining, positions };
  }, [proposals, request]);

  const filterOptions = useMemo(() => [
    { id: "all", label: "Toutes", count: proposals.length },
    { id: "pending", label: "À traiter", count: stats.toTreat },
    { id: "interview", label: "Entretien", count: proposals.filter((p) => p.interview_status === "scheduled").length },
    { id: "accepted", label: "Acceptées", count: stats.accepted },
    { id: "closed", label: "Refusées", count: proposals.filter((p) => ["declined", "expired", "cancelled"].includes(statusOf(p))).length },
  ], [proposals, stats]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = proposals.filter((p) => {
      const st = statusOf(p);
      if (filter === "pending" && !isPending(st)) return false;
      if (filter === "interview" && p.interview_status !== "scheduled") return false;
      if (filter === "accepted" && st !== "accepted") return false;
      if (filter === "closed" && !["declined", "expired", "cancelled"].includes(st)) return false;
      if (!q) return true;
      return [p.profile?.user?.name, p.profile?.user?.email, p.profile?.headline, p.message].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
    if (sort === "match") list.sort((a, b) => Number(b.match_score || 0) - Number(a.match_score || 0));
    else if (sort === "name") list.sort((a, b) => (a.profile?.user?.name || "").localeCompare(b.profile?.user?.name || "", "fr"));
    else list.sort((a, b) => new Date(b.sent_at || b.created_at || 0) - new Date(a.sent_at || a.created_at || 0));
    return list;
  }, [proposals, filter, query, sort]);

  // Sélection automatique du premier élément visible
  useEffect(() => {
    if (!filtered.length) { setSelectedId(null); return; }
    if (!filtered.some((p) => String(p.id) === String(selectedId))) setSelectedId(String(filtered[0].id));
  }, [filtered, selectedId]);

  const selected = filtered.find((p) => String(p.id) === String(selectedId)) || null;

  const proposedProfileIds = useMemo(
    () => new Set(proposals.map((p) => String(p.professional_profile_id)).filter(Boolean)),
    [proposals]
  );

  const matchList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (candidates || [])
      .filter((c) => {
        const s = Number(c.match?.total ?? 0);
        if (matchFilter === "top" && s < 70) return false;
        if (matchFilter === "good" && (s < 50 || s >= 70)) return false;
        if (!q) return true;
        return [c.name, c.headline, c.city].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => Number(b.match?.total ?? 0) - Number(a.match?.total ?? 0));
  }, [candidates, matchFilter, query]);

  const matchFilterOptions = useMemo(() => {
    const all = candidates || [];
    const sc = (c) => Number(c.match?.total ?? 0);
    return [
      { id: "all", label: "Tous", count: all.length },
      { id: "top", label: "Excellents (≥ 70 %)", count: all.filter((c) => sc(c) >= 70).length },
      { id: "good", label: "Bons (50–69 %)", count: all.filter((c) => sc(c) >= 50 && sc(c) < 70).length },
    ];
  }, [candidates]);

  /* ----------------------------- actions ----------------------------- */
  const runAction = async (p, action) => {
    setBusy(p.id);
    try {
      await api.post(`/proposals/${p.id}/${action}`);
      notify(action === "decline" ? "Proposition refusée." : "Proposition acceptée.");
      await loadProposals();
    } catch (err) {
      notify(err.response?.data?.message || "Impossible d'effectuer cette action.", "error");
    } finally {
      setBusy(null);
      setPendingDecline(null);
    }
  };

  const invite = async (c) => {
    setInviting(c.profile_id);
    try {
      await api.post(`/resource-requests/${id}/invite`, { professional_profile_id: c.profile_id });
      setInvited((s) => new Set(s).add(c.profile_id));
      notify(`Invitation envoyée à ${c.name}.`);
    } catch (err) {
      const already = err.response?.data?.code === "already_invited";
      if (already) setInvited((s) => new Set(s).add(c.profile_id));
      notify(err.response?.data?.message || "Impossible d'envoyer l'invitation.", already ? "info" : "error");
    } finally {
      setInviting(null);
    }
  };

  const selectProposal = (p) => { setSelectedId(String(p.id)); setMobileDetail(true); };
  const resetFilters = () => { setQuery(""); setFilter("all"); setMatchFilter("all"); };

  /* ----------------------------- rendu ----------------------------- */
  const shell = (children) => (
    <AppShell>
      <JakartaStyle />
      <PubStyle />
      <main className={`${JAKARTA} w-full bg-transparent px-3 pb-10 pt-4 sm:px-5 lg:px-7`}>
        <div className="w-full max-w-none space-y-3">{children}</div>
      </main>
      {notice && <Toast type={notice.type} title={TOAST_TITLES[notice.type]} message={notice.message} onClose={closeNotice} />}
    </AppShell>
  );

  if (loading) return shell(<Skeleton count={4} />);

  if (requestError || !request) {
    return shell(
      <Empty icon={Inbox} title="Demande introuvable" text="Cette demande n'existe plus ou vous n'y avez pas accès.">
        <Btn to="/my-publications" variant="primary" size="md" icon={ArrowLeft}>Mes publications</Btn>
      </Empty>
    );
  }

  const isUrgent = request.urgency === "urgent";
  const statusLabel = request.status_label || request.display_status;
  const hasActiveFilter = (tab === "proposals" ? filter !== "all" : matchFilter !== "all") || query.trim();

  return shell(
    <>
      {/* ---------- En-tête compact ---------- */}
      <header className={`pub-rise flex flex-wrap items-center gap-3 rounded-2xl px-3.5 py-3 ${GLASS}`}>
        <Link to="/my-publications" aria-label="Retour à mes publications" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-500 shadow-sm ring-1 ring-white/90 transition hover:text-[#0F9691]">
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold tracking-tight text-[#102D43] dark:text-white">{request.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {statusLabel && <StatusPill tone="teal" label={statusLabel} live />}
            {MISSION_LABELS[request.mission_type] && <Chip>{MISSION_LABELS[request.mission_type]}</Chip>}
            {isUrgent && <Chip icon={Zap} tone="danger">Urgente</Chip>}
            {request.city && <Chip icon={MapPin}>{request.city}</Chip>}
          </div>
        </div>
        <Btn to={`/resource-requests/${id}`} variant="secondary" size="md" icon={ExternalLink}>Voir la demande</Btn>
      </header>

      {/* ---------- Indicateurs compacts ---------- */}
      <div className={`grid grid-cols-2 divide-x divide-y divide-[#102D43]/[.07] overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-y-0 ${GLASS}`}>
        <Stat icon={Inbox} label="Propositions reçues" value={stats.total} tone="teal" />
        <Stat icon={Clock3} label="À traiter" value={stats.toTreat} tone="amber" attention={stats.toTreat > 0} />
        <Stat icon={CheckCircle2} label="Acceptées" value={stats.accepted} tone="blue" />
        <Stat icon={Users} label="Postes restants" value={stats.remaining} suffix={`/ ${stats.positions}`} tone="violet" />
      </div>

      {/* ---------- Barre de contrôle : onglets, recherche, filtres, tri ---------- */}
      <div className={`rounded-2xl p-2.5 ${GLASS}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <nav className="flex gap-1" aria-label="Sections">
            {[
              { id: "proposals", label: "Propositions", icon: Inbox, count: proposals.length },
              { id: "matching", label: "Matching de talents", icon: Target, count: candidates?.length },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={active ? "page" : undefined}
                  className={`relative inline-flex items-center gap-2 px-3 py-2 text-[13px] font-bold transition ${active ? "text-[#102D43] dark:text-white" : "text-slate-400 hover:text-slate-700"}`}>
                  <t.icon size={14} />
                  {t.label}
                  {typeof t.count === "number" && <span className={`rounded-full px-1.5 py-px text-[10px] font-extrabold tabular-nums ${active ? "bg-[#2CC4BE] text-[#062B33]" : "bg-slate-200/80 text-slate-500"}`}>{t.count}</span>}
                  {active && <span className="absolute inset-x-2 -bottom-0.5 h-[3px] rounded-full bg-[#2CC4BE]" />}
                </button>
              );
            })}
          </nav>
          <span className="hidden flex-1 xl:block" />
          <SearchBox value={query} onChange={setQuery} placeholder={tab === "proposals" ? "Nom, e-mail, message…" : "Nom, titre, ville…"} />
          {tab === "proposals" && (
            <SortSelect label="Trier" value={sort} onChange={setSort} options={[
              { id: "recent", label: "Plus récentes" }, { id: "match", label: "Meilleur match" }, { id: "name", label: "Nom (A–Z)" },
            ]} />
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#102D43]/[.07] pt-2.5">
          <div className="min-w-0 max-w-full">
            {tab === "proposals"
              ? <FilterPills options={filterOptions} value={filter} onChange={setFilter} />
              : <FilterPills options={matchFilterOptions} value={matchFilter} onChange={setMatchFilter} />}
          </div>
          {hasActiveFilter && (
            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-3 py-1.5 text-xs font-bold text-[#0B7F7A] transition hover:bg-rose-50 hover:text-rose-600">
              <X size={12} /> Réinitialiser
            </button>
          )}
          <span className="ml-auto text-xs font-semibold text-slate-500">
            {tab === "proposals" ? filtered.length : matchList.length} résultat{(tab === "proposals" ? filtered.length : matchList.length) > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* ---------- Propositions : liste | dossier ---------- */}
      {tab === "proposals" && (
        proposals.length === 0 ? (
          <Empty icon={Inbox} title="Aucune proposition pour le moment" text="Les talents intéressés apparaîtront ici. En attendant, consultez le matching pour inviter les meilleurs profils.">
            <Btn variant="primary" size="md" icon={Target} onClick={() => setTab("matching")}>Voir le matching</Btn>
          </Empty>
        ) : filtered.length === 0 ? (
          <Empty icon={Inbox} title="Aucun résultat" text="Aucune proposition ne correspond à ces critères.">
            <Btn variant="secondary" size="md" onClick={resetFilters}>Réinitialiser</Btn>
          </Empty>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
            <div className={`space-y-2 lg:max-h-[calc(100vh-330px)] lg:min-h-[320px] lg:overflow-y-auto lg:pr-1 ${mobileDetail ? "hidden lg:block" : ""}`}>
              {filtered.map((p) => (
                <ProposalRow key={p.id} p={p} active={String(p.id) === String(selectedId)} onSelect={() => selectProposal(p)} />
              ))}
            </div>
            <div className={`lg:sticky lg:top-24 ${mobileDetail ? "" : "hidden lg:block"}`}>
              {selected && (
                <ProposalDetail
                  key={selected.id}
                  p={selected}
                  busy={busy === selected.id}
                  onBack={() => setMobileDetail(false)}
                  onDecline={(p) => setPendingDecline(p)}
                  onAccept={(p) => runAction(p, "accept")}
                />
              )}
            </div>
          </div>
        )
      )}

      {/* ---------- Matching ---------- */}
      {tab === "matching" && (
        loadingMatch || candidates === null ? (
          <Skeleton count={3} />
        ) : matchList.length === 0 ? (
          <Empty icon={Target} title="Aucun talent correspondant" text="Ajustez les compétences de votre demande pour élargir le matching.">
            {request.id && <Btn to={`/resource-requests/${id}`} variant="secondary" size="md">Voir la demande</Btn>}
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {matchList.map((c, i) => (
              <CandidateCard
                key={c.profile_id}
                c={c}
                index={i}
                proposed={proposedProfileIds.has(String(c.profile_id))}
                invited={invited.has(c.profile_id)}
                inviting={inviting === c.profile_id}
                onInvite={invite}
              />
            ))}
          </div>
        )
      )}

      {pendingDecline && (
        <ConfirmDecline
          name={pendingDecline.profile?.user?.name || "Le candidat"}
          busy={busy === pendingDecline.id}
          onCancel={() => setPendingDecline(null)}
          onConfirm={() => runAction(pendingDecline, "decline")}
        />
      )}
    </>
  );
}