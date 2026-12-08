import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  X, FileText, Calendar, Clock, MapPin, Eye, Inbox, Users, ArrowUpRight, Link2, Edit3,
  Globe, Building2, Lock, Gauge, Briefcase,
} from "lucide-react";
import api from "../../services/api";
import {
  FONT, Avatar, StateBadge, SkillChips, WaiterRow, Skeleton, Empty, MISSION_TYPES, LOCATIONS,
  fmtDate, workloadLabel, money, toDate, workingDays, workloadFactor, relDays, daysUntil,
  btnGhost, btnAccent,
} from "./ui";

/* ───────────────────────── Libellés ───────────────────────── */
const OFFER_STATUS = {
  draft: ["Brouillon", "bg-white/10 text-white/80"],
  published: ["Publiée", "bg-[#16B8B1]/25 text-[#9FF5EF]"],
  closed: ["Clôturée", "bg-white/10 text-white/60"],
  expired: ["Expirée", "bg-rose-400/20 text-rose-200"],
  mission_pending: ["Mission en attente d'accord", "bg-amber-400/20 text-amber-200"],
  mission_planned: ["Mission planifiée", "bg-sky-400/20 text-sky-200"],
  mission_active: ["Mission en cours", "bg-violet-400/20 text-violet-200"],
};

const VISIBILITY = {
  public: ["Visible par tout le réseau", Globe],
  companies: ["Visible par les entreprises", Building2],
  private: ["Privée", Lock],
};

const storage = (p) => (p ? (p.startsWith("http") ? p : `/storage/${p.replace(/^\/?storage\//, "")}`) : null);

const durationText = (a, b) => {
  const s = toDate(a), e = toDate(b);
  if (!s || !e || e < s) return "";
  const days = Math.round((e - s) / 86400000) + 1;
  if (days < 60) return `${days} jour${days > 1 ? "s" : ""}`;
  const m = Math.round(days / 30.4);
  return m >= 12 && m % 12 === 0 ? `${m / 12} an${m > 12 ? "s" : ""}` : `${m} mois`;
};

/* ───────────────────────── Sous-composants ───────────────────────── */
function Label({ children, dot = "bg-[#16B8B1]" }) {
  return (
    <p className="mb-3.5 flex items-center gap-2 text-[13px] font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
      <span className={`h-2 w-2 rounded-full ${dot}`} /> {children}
    </p>
  );
}

function Fact({ icon: Icon, k, v }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">{k}</p>
        <p className="break-words text-[13px] font-bold text-[#0B1F33] dark:text-white">{v || "—"}</p>
      </div>
    </div>
  );
}

function Tile({ icon: Icon, label, value, hot }) {
  return (
    <div
      className={`rounded-2xl border px-3.5 py-3.5 transition hover:-translate-y-0.5 ${
        hot
          ? "border-amber-300/60 bg-amber-400/15 dark:border-amber-400/20 dark:bg-amber-400/10"
          : "border-white/80 bg-white/70 dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <Icon size={15} className={hot ? "text-amber-600" : "text-[#16B8B1]"} />
      <p className={`mt-2 text-2xl font-extrabold leading-none tabular-nums ${hot ? "text-amber-700 dark:text-amber-300" : "text-[#0B1F33] dark:text-white"}`}>{value}</p>
      <p className="mt-1.5 text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">{label}</p>
    </div>
  );
}

function PeriodBar({ start, end, freeFrom }) {
  const s = toDate(start), e = toDate(end);
  if (!s || !e || e <= s) return null;
  const pos = (d) => Math.max(0, Math.min(100, ((d - s) / (e - s)) * 100));
  const today = pos(new Date());
  const free = freeFrom ? pos(toDate(freeFrom)) : 0;
  return (
    <div>
      <div className="relative h-2.5 rounded-full bg-[#16B8B1]/20">
        {free > 0 && <div className="absolute inset-y-0 left-0 rounded-full bg-amber-300" style={{ width: `${free}%` }} />}
        {today > 0 && today < 100 && (
          <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0B1F33] shadow dark:border-[#0F2536] dark:bg-white" style={{ left: `${today}%` }} />
        )}
      </div>
      <div className="mt-2.5 flex justify-between text-[11px] font-semibold text-[#0B3445]/55 dark:text-slate-400">
        <span>{fmtDate(start)}</span>
        <span>{fmtDate(end)}</span>
      </div>
      {free > 0 && (
        <p className="mt-3 flex items-center gap-4 text-[11px] font-medium text-[#0B3445]/55 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-300" /> En mission</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#16B8B1]/50" /> Disponible</span>
        </p>
      )}
    </div>
  );
}

const Panel = ({ children, className = "" }) => (
  <section className={`rounded-3xl border border-white/90 bg-white/75 p-5 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_18px_40px_-30px_rgba(11,52,69,.4)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0F2338]/70 ${className}`}>
    {children}
  </section>
);

/* ───────────────────────── Modal ───────────────────────── */
export default function OfferDetailModal({ offerId, onClose, onEdit }) {
  const [offer, setOffer] = useState(null);
  const [avail, setAvail] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(false);
    Promise.all([
      api.get(`/resource-sharing/${offerId}`).then((r) => r.data),
      api.get(`/talent-market/${offerId}`).then((r) => r.data).catch(() => null),
      api.get(`/resource-sharing/${offerId}/proposals`).then((r) => (Array.isArray(r.data) ? r.data : [])).catch(() => []),
    ])
      .then(([o, a, p]) => { if (alive) { setOffer(o); setAvail(a); setProposals(p); } })
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [offerId]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/resource-offers/${offerId}`);
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  };

  let content;
  let header = null;
  let footer = null;

  if (loading) {
    content = <div className="p-6"><Skeleton rows={3} /></div>;
  } else if (error || !offer) {
    content = <div className="p-10"><Empty title="Offre introuvable" text="Cette offre est indisponible ou vous n'y avez pas accès." /></div>;
  } else {
    const profile = offer.profile || {};
    const company = offer.company || {};
    const talent = profile.user || {};
    const ao = avail?.offer;
    const state = ao?.state;
    const key = offer.display_status || offer.status;
    const [statusLabel, statusCls] = OFFER_STATUS[key] || [key, OFFER_STATUS.draft[1]];
    const [visLabel, VisIcon] = VISIBILITY[offer.visibility || "public"] || VISIBILITY.public;
    const hasMission = String(key).startsWith("mission_");
    const isOwner = !!offer.is_owner;

    const avatarSrc = ao?.talent?.avatar_url || storage(profile.avatar_path);
    const portfolio = ao?.talent?.portfolio;
    const waiters = avail?.waiting_companies || [];
    const waitCount = ao?.waitlist_count || 0;
    const skills = ao?.skills?.length
      ? ao.skills
      : (offer.skills || []).map((s) => ({ ...s, level: (profile.skills || []).find((x) => x.id === s.id)?.pivot?.level }));

    const pending = proposals.filter((p) => ["sent", "viewed"].includes(p.display_status || p.status)).length;
    const dur = durationText(offer.start_at, offer.end_at);
    const days = workingDays(offer.start_at, offer.end_at);
    const potential = offer.daily_rate ? offer.daily_rate * days * workloadFactor(offer.workload_value, offer.workload_unit) : null;
    const left = daysUntil(offer.end_at);

    header = (
      <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0B1F33] via-[#0C3A48] to-[#0F7F7B] px-5 py-4 sm:px-7">
        <span
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "16px 16px" }}
        />
        <span className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-[#5EE0DA]/35 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-16 left-1/3 h-36 w-56 rounded-full bg-[#BBDFFF]/20 blur-3xl" />
        <div className="relative flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/12 text-[#7CF0EA] ring-1 ring-white/20 backdrop-blur">
            <FileText size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-extrabold leading-tight tracking-tight text-white sm:text-xl">{offer.title}</h2>
            <p className="mt-1 truncate text-xs font-medium text-white/65">
              {fmtDate(offer.start_at)} au {fmtDate(offer.end_at)}
              {offer.location_city ? ` · ${offer.location_city}` : ""} · {LOCATIONS[offer.location_type] || "—"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 transition hover:rotate-90 hover:bg-white/20 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="relative mt-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusCls}`}>{statusLabel}</span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85">{MISSION_TYPES[offer.mission_type] || offer.mission_type}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/75"><VisIcon size={11} /> {visLabel}</span>
          {ao && <StateBadge state={state} availableFrom={ao.available_from} indefinite={ao.indefinite} compact />}
        </div>
      </header>
    );

    content = (
      <div className="grid gap-5 bg-gradient-to-br from-[#EAF8FF] via-[#E3F4F8] to-[#E4EEFF] p-4 dark:from-[#0B1F33] dark:via-[#0B2236] dark:to-[#0B1F33] sm:p-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* ───── Colonne talent & mission ───── */}
        <div className="min-w-0 space-y-5">
          <Panel>
            <Label>Le talent</Label>
            <div className="flex items-center gap-4">
              <Avatar name={talent.name} src={avatarSrc} size={72} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white">{talent.name}</p>
                {profile.headline && profile.headline !== talent.name && (
                  <p className="truncate text-sm font-semibold text-[#0F9691] dark:text-[#7CF0EA]">{profile.headline}</p>
                )}
                <p className="mt-1 truncate text-xs text-[#0B3445]/55 dark:text-slate-400">Salarié de {company.name}</p>
              </div>
              {portfolio?.slug && (
                <a href={`/portfolio/${portfolio.slug}`} target="_blank" rel="noreferrer"
                  className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#12354F] to-[#0B1F33] px-3.5 py-2.5 text-xs font-bold text-white transition hover:-translate-y-px dark:from-[#2BD0C9] dark:to-[#16B8B1] dark:text-[#0B1F33] sm:inline-flex">
                  Portfolio <ArrowUpRight size={13} />
                </a>
              )}
            </div>
            {profile.bio && <p className="mt-4 whitespace-pre-line rounded-2xl bg-white/70 p-4 text-sm leading-6 text-[#0B3445]/75 dark:bg-white/[0.04] dark:text-slate-300">{profile.bio}</p>}
          </Panel>

          <Panel>
            <Label dot="bg-[#0B1F33] dark:bg-white">Description de la mission</Label>
            <p className="whitespace-pre-line text-sm leading-7 text-[#0B3445]/75 dark:text-slate-300">{offer.description}</p>

            {skills.length > 0 ? (
              <div className="mt-5 border-t border-[#0B3445]/[0.07] pt-4 dark:border-white/10">
                <p className="mb-2.5 text-xs font-bold text-[#0B3445]/55 dark:text-slate-400">Compétences proposées</p>
                <SkillChips skills={skills} max={30} />
              </div>
            ) : (
              <p className="mt-5 rounded-2xl bg-amber-400/15 px-4 py-3 text-xs font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                Aucune compétence mise en avant. Ajoutez-en via « Personnaliser » pour recevoir plus de visites.
              </p>
            )}

            {offer.conditions && (
              <div className="mt-5 border-t border-[#0B3445]/[0.07] pt-4 dark:border-white/10">
                <p className="mb-2.5 text-xs font-bold text-[#0B3445]/55 dark:text-slate-400">Conditions particulières</p>
                <ul className="space-y-2">
                  {offer.conditions.split("\n").filter(Boolean).map((c, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#0B3445]/75 dark:text-slate-300">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#16B8B1]" /> {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>
        </div>

        {/* ───── Colonne tarif & suivi ───── */}
        <aside className="min-w-0 space-y-5">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1F33] via-[#0C3A48] to-[#0F8C88] p-5 text-white shadow-[0_24px_46px_-22px_rgba(11,31,51,0.7)]">
            <span
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "14px 14px" }}
            />
            <span className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#5EE0DA]/40 blur-3xl" />
            <div className="relative">
              <p className="text-xs font-medium text-white/65">Tarif journalier</p>
              <p className="mt-1 text-4xl font-extrabold leading-none tracking-tight">
                {offer.daily_rate ? <>{offer.daily_rate} <span className="text-sm font-semibold text-white/60">€ / jour</span></> : <span className="text-2xl">À discuter</span>}
              </p>
              {potential != null && (
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
                  <span className="text-xs font-medium text-white/70">Budget maximal</span>
                  <span className="text-lg font-extrabold tabular-nums text-[#7CF0EA]">≈ {money(potential)} €</span>
                </div>
              )}
            </div>
          </div>

          <Panel className="!py-2">
            <dl className="divide-y divide-[#0B3445]/[0.07] dark:divide-white/10">
              <Fact icon={Calendar} k="Période" v={`${fmtDate(offer.start_at)} au ${fmtDate(offer.end_at)}`} />
              <Fact icon={Clock} k="Durée" v={dur ? `${dur}${days ? ` · ${days} j ouvrés` : ""}` : null} />
              <Fact icon={Gauge} k="Charge" v={workloadLabel(offer.workload_value, offer.workload_unit)} />
              <Fact icon={MapPin} k="Lieu" v={`${LOCATIONS[offer.location_type] || "—"}${offer.location_city ? `, ${offer.location_city}` : ""}`} />
              <Fact icon={Briefcase} k="Type" v={MISSION_TYPES[offer.mission_type] || offer.mission_type} />
              {offer.published_at && <Fact icon={Edit3} k="Publiée le" v={fmtDate(offer.published_at)} />}
            </dl>
          </Panel>

          <Panel>
            <Label>Calendrier de disponibilité</Label>
            <PeriodBar start={offer.start_at} end={offer.end_at} freeFrom={state && state !== "available" ? ao?.available_from : null} />
            {ao?.available_from && state !== "available" && (
              <p className="mt-3 rounded-xl bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">Libre {relDays(ao.available_from)}, le {fmtDate(ao.available_from)}</p>
            )}
            {left != null && left >= 0 && <p className="mt-2 text-xs text-[#0B3445]/55 dark:text-slate-400">Offre valable {relDays(offer.end_at)}</p>}
          </Panel>

          {isOwner && (
            <Panel>
              <Label>Suivi de l'offre</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <Tile icon={Eye} label="Vues" value={offer.views_count || 0} />
                <Tile icon={Inbox} label="Propositions" value={proposals.length} />
                <Tile icon={Inbox} label="À traiter" value={pending} hot={pending > 0} />
                <Tile icon={Users} label="En attente du talent" value={waitCount} />
              </div>
              {waiters.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-bold text-[#0B3445]/55 dark:text-slate-400">Entreprises qui attendent ce talent</p>
                  {waiters.map((w, i) => <WaiterRow key={w.company_id || i} w={w} index={i} />)}
                </div>
              )}
            </Panel>
          )}
        </aside>
      </div>
    );

    footer = (
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#0B3445]/[0.07] bg-white/85 px-5 py-3.5 backdrop-blur dark:border-white/10 dark:bg-[#0F2338] sm:px-6">
        <button onClick={copyLink}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#0B3445]/60 transition hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-[#16B8B1]">
          <Link2 size={14} /> {copied ? "Lien copié" : "Copier le lien"}
        </button>
        <div className="flex flex-wrap gap-2">
          <button onClick={onClose} className={`${btnGhost} !px-4 !py-2.5 !text-xs`}>
            Fermer
          </button>

          {isOwner && (
            <Link to={`/resource-offers/${offer.id}?tab=proposals`}
              className={`${btnAccent} !px-4 !py-2.5 !text-xs`}>
              Gérer les propositions{pending > 0 ? ` (${pending})` : ""}
            </Link>
          )}
        </div>
      </footer>
    );
  }

  return createPortal(
    <div className={`animate-modalOverlay fixed inset-0 z-[9000] flex items-end justify-center bg-[#071E2B]/55 backdrop-blur-md sm:items-center sm:p-6 ${FONT}`} onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        className="animate-modalContent flex max-h-[94vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-t-3xl border border-white/70 bg-[#F6FBFD] shadow-[0_40px_100px_-24px_rgba(7,30,43,0.65)] dark:border-white/10 dark:bg-[#0C2133] sm:rounded-[28px]">
        {header}
        <div className="min-h-0 flex-1 overflow-y-auto">{content}</div>
        {footer}
      </div>
    </div>,
    document.body
  );
}