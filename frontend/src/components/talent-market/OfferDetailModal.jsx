import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  X, FileText, Calendar, Clock, MapPin, Eye, Inbox, Users, ArrowUpRight, Link2, Edit3,
  Globe, Building2, Lock, Gauge, Briefcase, Wallet, Handshake, Hourglass, Info, Pencil,
} from "lucide-react";
import api from "../../services/api";
import {
  FONT, Avatar, StateBadge, SkillChips, WaiterRow, Skeleton, Empty, MISSION_TYPES, LOCATIONS,
  fmtDate, workloadLabel, money, toDate, workingDays, workloadFactor, relDays, daysUntil,
  btnGhost, btnAccent,
} from "./ui";

/* ───────────────────────── Libellés ───────────────────────── */
const OFFER_STATUS = {
  draft: ["Brouillon", "bg-slate-100 text-slate-600 ring-slate-200"],
  published: ["Publiée", "bg-[#16B8B1]/15 text-[#0B7F7A] ring-[#16B8B1]/35"],
  closed: ["Clôturée", "bg-slate-100 text-slate-500 ring-slate-200"],
  expired: ["Expirée", "bg-rose-50 text-rose-700 ring-rose-200"],
  mission_pending: ["Mission en attente d'accord", "bg-amber-50 text-amber-700 ring-amber-200"],
  mission_planned: ["Mission planifiée", "bg-[#BBDFFF]/60 text-[#1F4E86] ring-[#BBDFFF]"],
  mission_active: ["Mission en cours", "bg-[#E4DCFF] text-[#5A46B3] ring-[#CFC3FA]"],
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

/* La description générée répète période, lieu et compétences déjà affichés ailleurs : on les masque. */
const REDUNDANT = /^(Compétences clés|Disponibilité|Lieu)\s*:/i;
const cleanParagraphs = (text = "") =>
  String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !REDUNDANT.test(p));

/* ───────────────────────── Sous-composants ───────────────────────── */
const Panel = ({ children, className = "" }) => (
  <section className={`rounded-3xl border border-white/90 bg-white/80 p-5 shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_18px_40px_-30px_rgba(11,52,69,.4)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0F2338]/70 ${className}`}>
    {children}
  </section>
);

function Label({ children, right }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <p className="flex items-center gap-2.5 text-[13px] font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
        <span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-[#16B8B1] to-[#BBDFFF]" />
        {children}
      </p>
      {right}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-4 py-3.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C9F3F5] text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]">
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-500">{label}</p>
        <p className="truncate text-[14px] font-extrabold leading-tight text-[#0B1F33] dark:text-white">{value || "—"}</p>
        {sub && <p className="truncate text-[11px] font-medium text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}

function Tile({ icon: Icon, label, value, hot }) {
  return (
    <div className={`rounded-2xl px-3.5 py-3.5 ring-1 ${hot ? "bg-amber-50 ring-amber-200" : "bg-[#EAF8FF]/80 ring-[#BBDFFF]/60 dark:bg-white/5 dark:ring-white/10"}`}>
      <Icon size={15} className={hot ? "text-amber-600" : "text-[#0F9691]"} />
      <p className={`mt-2 text-2xl font-extrabold leading-none tabular-nums ${hot ? "text-amber-700" : "text-[#0B1F33] dark:text-white"}`}>{value}</p>
      <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{label}</p>
    </div>
  );
}

function Fact({ icon: Icon, k, v }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691]">
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-500">{k}</p>
        <p className="break-words text-[13px] font-bold text-[#0B1F33] dark:text-white">{v || "—"}</p>
      </div>
    </div>
  );
}

/* Frise de la période : avancée réelle + zone « en mission » */
function Timeline({ start, end, freeFrom }) {
  const s = toDate(start), e = toDate(end);
  if (!s || !e || e <= s) return null;
  const now = new Date();
  const pos = (d) => Math.max(0, Math.min(100, ((d - s) / (e - s)) * 100));
  const today = pos(now);
  const free = freeFrom ? pos(toDate(freeFrom)) : 0;
  const phase = now < s ? "upcoming" : now > e ? "past" : "live";
  const label =
    phase === "upcoming" ? `Débute ${relDays(start) || ""}`
      : phase === "live" ? `Se termine ${relDays(end) || ""}`
        : "Période terminée";

  return (
    <div>
      <div className="relative h-2.5 rounded-full bg-[#0B3445]/10">
        {free > 0 ? (
          <div className="absolute inset-y-0 left-0 rounded-full bg-amber-300" style={{ width: `${free}%` }} />
        ) : (
          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#16B8B1] to-[#5EE0DA]" style={{ width: `${today}%` }} />
        )}
        {phase === "live" && (
          <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#16B8B1] shadow-md" style={{ left: `${today}%` }} />
        )}
      </div>
      <div className="mt-2.5 flex justify-between text-[11px] font-semibold text-slate-500">
        <span>{fmtDate(start)}</span>
        <span>{fmtDate(end)}</span>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#C9F3F5] px-3 py-1.5 text-[12px] font-bold text-[#0B5F66]">
        <Hourglass size={12} /> {label}
      </p>
      {free > 0 && (
        <p className="mt-3 flex items-center gap-4 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-300" /> En mission</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#16B8B1]/50" /> Disponible</span>
        </p>
      )}
    </div>
  );
}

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
    setLoading(true);
    setError(false);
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
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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
    const lender = hasMission && offer.active_mission;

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
    const paragraphs = cleanParagraphs(offer.description);
    const [lead, ...rest] = paragraphs;
    const where = `${LOCATIONS[offer.location_type] || "—"}${offer.location_city ? `, ${offer.location_city}` : ""}`;

    header = (
      <header className="relative shrink-0 border-b border-[#0B3445]/[0.07] bg-gradient-to-r from-white via-[#EAF8FF] to-[#D9F5F3] px-5 py-4 dark:border-white/10 dark:from-[#0F2338] dark:via-[#0C2A3C] dark:to-[#0C3A48] sm:px-7">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#A8EDE8] via-[#16B8B1] to-[#BBDFFF]" />
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_8px_18px_-8px_rgba(22,184,177,.8)]">
            <FileText size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-extrabold leading-tight tracking-tight text-[#0B1F33] dark:text-white sm:text-xl">{offer.title}</h2>
            <p className="mt-1 truncate text-xs font-medium text-[#0B3445]/60 dark:text-slate-400">
              {company.name ? `${company.name} · ` : ""}publiée {offer.published_at ? `le ${fmtDate(offer.published_at)}` : "— brouillon"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#0B3445]/50 transition hover:rotate-90 hover:bg-[#0B3445]/[0.06] hover:text-[#0B3445] dark:text-slate-300 dark:hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${statusCls}`}>{statusLabel}</span>
          <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#0B3445]/80 ring-1 ring-[#BBDFFF]">
            {MISSION_TYPES[offer.mission_type] || offer.mission_type}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#0B3445]/70 ring-1 ring-[#BBDFFF]">
            <VisIcon size={11} /> {visLabel}
          </span>
          {ao && !hasMission && <StateBadge state={state} availableFrom={ao.available_from} indefinite={ao.indefinite} compact />}
        </div>
      </header>
    );

    content = (
      <div className="space-y-5 bg-gradient-to-br from-[#EAF8FF] via-[#E3F4F8] to-[#E4EEFF] p-4 dark:from-[#0B1F33] dark:via-[#0B2236] dark:to-[#0B1F33] sm:p-6">
        {/* Bandeau d'indicateurs */}
        <section className="grid grid-cols-2 divide-[#0B3445]/[0.08] overflow-hidden rounded-3xl border border-white/90 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0F2338]/70 lg:grid-cols-4 lg:divide-x">
          <Kpi icon={Wallet} label="Tarif journalier" value={offer.daily_rate ? `${money(offer.daily_rate)} € / jour` : "À discuter"} sub={potential ? `Budget max ≈ ${money(potential)} €` : null} />
          <Kpi icon={Calendar} label="Durée" value={dur} sub={days ? `${days} jours ouvrés` : null} />
          <Kpi icon={Gauge} label="Charge" value={workloadLabel(offer.workload_value, offer.workload_unit)} sub="de disponibilité" />
          <Kpi icon={MapPin} label="Lieu" value={LOCATIONS[offer.location_type] || "—"} sub={offer.location_city || null} />
        </section>

        {/* Verrou mission */}
        {hasMission && (
          <div className="flex items-start gap-3 rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-200 dark:bg-violet-500/10 dark:ring-violet-500/20">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-200/70 text-violet-700">
              <Lock size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-extrabold text-violet-800 dark:text-violet-200">Offre verrouillée : le talent est en mission</p>
              <p className="mt-1 text-[12px] leading-5 text-violet-700/80 dark:text-violet-300">
                Une collaboration est liée à cette offre. Elle ne peut plus être modifiée, clôturée ni supprimée tant que la mission existe.
              </p>
              {lender?.id && (
                <Link to={`/missions/${lender.id}`} className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-extrabold text-violet-700 hover:underline">
                  <Handshake size={13} /> Voir la mission <ArrowUpRight size={12} />
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {/* ───── Colonne talent & mission ───── */}
          <div className="min-w-0 space-y-5">
            <Panel className="!p-0 overflow-hidden">
              <div className="h-16 bg-gradient-to-r from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]" />
              <div className="px-5 pb-5">
                <div className="-mt-9 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex min-w-0 items-end gap-4">
                    <span className="rounded-full bg-white p-1 shadow-lg"><Avatar name={talent.name} src={avatarSrc} size={76} /></span>
                    <div className="min-w-0 pb-1">
                      <p className="truncate text-xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white">{talent.name}</p>
                      {profile.headline && profile.headline !== talent.name && (
                        <p className="truncate text-[13px] font-bold text-[#0F9691]">{profile.headline}</p>
                      )}
                    </div>
                  </div>
                  {portfolio?.slug && (
                    <a href={`/portfolio/${portfolio.slug}`} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 px-3.5 py-2.5 text-xs font-extrabold text-[#0F9691] ring-1 ring-[#A8EDE8] transition hover:bg-[#16B8B1] hover:text-white">
                      Voir son portfolio <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500">Salarié de <span className="font-bold text-slate-700 dark:text-slate-200">{company.name}</span></p>
                {profile.bio && <p className="mt-3 whitespace-pre-line rounded-2xl bg-[#EAF8FF]/70 p-4 text-[13px] leading-6 text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">{profile.bio}</p>}
              </div>
            </Panel>

            <Panel>
              <Label>Description de la mission</Label>
              {lead ? (
                <div className="space-y-3">
                  <p className="text-[14px] font-semibold leading-7 text-[#0B3445] dark:text-slate-100">{lead}</p>
                  {rest.map((p, i) => (
                    <p key={i} className="whitespace-pre-line text-[13px] leading-7 text-slate-600 dark:text-slate-300">{p}</p>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-slate-500">Aucune description détaillée.</p>
              )}

              {skills.length > 0 ? (
                <div className="mt-5 border-t border-[#0B3445]/[0.07] pt-4 dark:border-white/10">
                  <p className="mb-2.5 text-xs font-bold text-slate-500">Compétences proposées</p>
                  <SkillChips skills={skills} max={30} />
                </div>
              ) : (
                <p className="mt-5 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                  <Info size={14} className="mt-0.5 shrink-0" />
                  Aucune compétence mise en avant. Ajoutez-en via « Personnaliser » pour recevoir plus de visites.
                </p>
              )}

              {offer.conditions && (
                <div className="mt-5 border-t border-[#0B3445]/[0.07] pt-4 dark:border-white/10">
                  <p className="mb-2.5 text-xs font-bold text-slate-500">Conditions particulières</p>
                  <ul className="space-y-2">
                    {offer.conditions.split("\n").filter(Boolean).map((c, i) => (
                      <li key={i} className="flex items-start gap-3 rounded-2xl bg-[#EAF8FF]/80 px-4 py-2.5 text-[13px] font-medium text-slate-600 ring-1 ring-[#BBDFFF]/60 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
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
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#A8EDE8]/70 via-[#C9F3F5]/80 to-[#BBDFFF]/60 p-5 ring-1 ring-white shadow-[0_18px_40px_-26px_rgba(11,52,69,.42)]">
              <p className="text-xs font-semibold text-[#0B3445]/65">Tarif journalier</p>
              <p className="mt-1 text-4xl font-extrabold leading-none tracking-tight text-[#0B1F33]">
                {offer.daily_rate
                  ? <>{money(offer.daily_rate)} <span className="text-sm font-semibold text-[#0B3445]/60">€ / jour</span></>
                  : <span className="text-2xl">À discuter</span>}
              </p>
              {potential != null && (
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/70 px-4 py-3">
                  <span className="text-xs font-medium text-[#0B3445]/70">Budget maximal</span>
                  <span className="text-lg font-extrabold tabular-nums text-[#0F9691]">≈ {money(potential)} €</span>
                </div>
              )}
            </div>

            <Panel className="!py-2">
              <dl className="divide-y divide-[#0B3445]/[0.07] dark:divide-white/10">
                <Fact icon={Calendar} k="Période" v={`${fmtDate(offer.start_at)} au ${fmtDate(offer.end_at)}`} />
                <Fact icon={Clock} k="Durée" v={dur ? `${dur}${days ? ` · ${days} j ouvrés` : ""}` : null} />
                <Fact icon={Gauge} k="Charge" v={workloadLabel(offer.workload_value, offer.workload_unit)} />
                <Fact icon={MapPin} k="Lieu" v={where} />
                <Fact icon={Briefcase} k="Type" v={MISSION_TYPES[offer.mission_type] || offer.mission_type} />
                {offer.published_at && <Fact icon={Edit3} k="Publiée le" v={fmtDate(offer.published_at)} />}
              </dl>
            </Panel>

            <Panel>
              <Label>Calendrier de disponibilité</Label>
              <Timeline start={offer.start_at} end={offer.end_at} freeFrom={state && state !== "available" ? ao?.available_from : null} />
              {ao?.available_from && state !== "available" && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  Libre {relDays(ao.available_from)}, le {fmtDate(ao.available_from)}
                </p>
              )}
              {left != null && left >= 0 && <p className="mt-2 text-xs text-slate-500">Offre valable {relDays(offer.end_at)}</p>}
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
                    <p className="text-xs font-bold text-slate-500">Entreprises qui attendent ce talent</p>
                    {waiters.map((w, i) => <WaiterRow key={w.company_id || i} w={w} index={i} />)}
                  </div>
                )}
              </Panel>
            )}
          </aside>
        </div>
      </div>
    );

    footer = (
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#0B3445]/[0.07] bg-white/90 px-5 py-3.5 backdrop-blur dark:border-white/10 dark:bg-[#0F2338] sm:px-6">
        <button onClick={copyLink}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#0B3445]/60 transition hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:text-slate-400">
          <Link2 size={14} /> {copied ? "Lien copié" : "Copier le lien"}
        </button>
        <div className="flex flex-wrap gap-2">
          <button onClick={onClose} className={`${btnGhost} !px-4 !py-2.5 !text-xs`}>Fermer</button>
          {isOwner && !hasMission && onEdit && (
            <button onClick={onEdit} className={`${btnGhost} !px-4 !py-2.5 !text-xs`}>
              <Pencil size={13} /> Personnaliser
            </button>
          )}
          {isOwner && (
            <Link to={`/resource-offers/${offer.id}?tab=proposals`} className={`${btnAccent} !px-4 !py-2.5 !text-xs`}>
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
        className="animate-modalContent flex max-h-[94vh] w-full max-w-[1080px] flex-col overflow-hidden rounded-t-3xl border border-white/70 bg-[#F6FBFD] shadow-[0_40px_100px_-24px_rgba(7,30,43,0.65)] dark:border-white/10 dark:bg-[#0C2133] sm:rounded-[28px]">
        {header}
        <div className="min-h-0 flex-1 overflow-y-auto">{content}</div>
        {footer}
      </div>
    </div>,
    document.body
  );
}