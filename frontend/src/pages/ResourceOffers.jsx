/* Emplacement : src/pages/ResourceOffers.jsx (remplace l'ancien fichier)
 * Refonte Aqua : pleine largeur, indicateurs en tête, cartes en verre, plus de noir.
 * Même logique qu'avant ; seul le design change. */

import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus, Search, Edit3, Trash2, Calendar, Clock, MapPin, Inbox, Tag,
  Globe, Lock, Building2, Handshake, Send, Eye, LayoutGrid, Rows3, AlertTriangle, Loader2,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import {
  MISSION_TYPES, LOCATION_LABELS, VISIBILITY, OFFER_STATUS, Avatar, Spinner,
  fmtDate, durationLabel, workloadLabel, apiError,
} from "../components/resource-sharing/shared";

/* Préfixe ol- : aucun conflit avec index.css */
const FONT_CSS = `
.ol-font,.ol-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ol-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes ol-pop{0%{opacity:0;transform:scale(.92) translateY(8px)}100%{opacity:1;transform:none}}
@keyframes ol-fade{from{opacity:0}to{opacity:1}}
@keyframes ol-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ol-draw{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.ol-bar{transform-origin:left;animation:ol-bar .9s cubic-bezier(.2,.75,.25,1) both}
.ol-pop{animation:ol-pop .28s cubic-bezier(.2,.9,.3,1.2) both}
.ol-fade{animation:ol-fade .2s ease both}
.ol-rise{animation:ol-rise .4s cubic-bezier(.2,.75,.25,1) both}
.ol-draw{stroke-dasharray:30;animation:ol-draw .5s .15s ease both}
@media (prefers-reduced-motion: reduce){.ol-bar,.ol-pop,.ol-fade,.ol-rise,.ol-draw{animation:none}}
`;

const SURFACE = "rounded-[22px] bg-white/80 ring-1 ring-white shadow-[0_1px_0_rgba(255,255,255,.95)_inset,0_18px_40px_-26px_rgba(11,52,69,.42)] backdrop-blur-xl dark:bg-[#102242]/70 dark:ring-white/10";
const BTN_MAIN = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-[#0F9691] to-[#16B8B1] px-4 py-2.5 text-[12.5px] font-extrabold text-white shadow-[0_12px_24px_-14px_rgba(15,150,145,.95)] transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";
const BTN_SOFT = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/75 px-3.5 py-2.5 text-[12.5px] font-bold text-[#0B3445]/85 ring-1 ring-[#0B3445]/12 transition hover:bg-white hover:text-[#0F9691] hover:ring-[#16B8B1]/50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:text-slate-200";
const CHIP = "inline-flex items-center gap-1.5 rounded-lg bg-[#EAF8FF] px-2.5 py-1 text-[12px] font-semibold text-slate-600 ring-1 ring-[#BBDFFF]/60 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";

const TABS = [
  { key: "all", label: "Toutes", match: () => true },
  { key: "published", label: "Publiées", match: (o) => o.display_status === "published" },
  { key: "draft", label: "Brouillons", match: (o) => o.display_status === "draft" },
  { key: "mission", label: "En mission", match: (o) => String(o.display_status).startsWith("mission_") },
  { key: "closed", label: "Clôturées", match: (o) => ["closed", "expired"].includes(o.display_status) },
];

const SORTS = [
  { key: "recent", label: "Plus récentes" },
  { key: "proposals", label: "Plus de propositions" },
  { key: "start", label: "Date de début" },
];

const TONES = {
  published: { label: "Publiée", pill: "bg-[#16B8B1]/15 text-[#0B7F7A] ring-[#16B8B1]/35", dot: "bg-[#16B8B1]" },
  draft: { label: "Brouillon", pill: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
  mission: { label: "En mission", pill: "bg-[#BBDFFF]/60 text-[#1F4E86] ring-[#BBDFFF]", dot: "bg-[#5B9BEA]" },
  closed: { label: "Clôturée", pill: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
  expired: { label: "Expirée", pill: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
};

const toneOf = (key) => {
  const k = String(key);
  const base = k.startsWith("mission_") ? TONES.mission : TONES[k] || TONES.draft;
  return { ...base, label: OFFER_STATUS?.[k]?.label || base.label };
};

function timeline(o) {
  const s = new Date(o.start_at);
  const e = new Date(o.end_at);
  const n = new Date();
  if (isNaN(s) || isNaN(e)) return null;
  const day = 864e5;
  const pct = Math.min(100, Math.max(0, ((n - s) / Math.max(e - s, 1)) * 100));
  if (n < s) return { pct: 2, label: `Débute dans ${Math.ceil((s - n) / day)} j`, state: "upcoming" };
  if (n > e) return { pct: 100, label: "Période terminée", state: "past" };
  return { pct: Math.max(2, pct), label: `${Math.max(0, Math.ceil((e - n) / day))} j restants`, state: "live" };
}

/* ───────────────────────── Modal (succès / erreur / confirmation) ───────────────────────── */
function Dialog({ tone = "success", title, text, confirmLabel = "Continuer", cancelLabel = "Fermer", onConfirm, onCancel, busy }) {
  const bad = tone === "error" || tone === "danger";
  return (
    <div className="ol-font ol-fade fixed inset-0 z-[90] flex items-center justify-center bg-[#0B3445]/50 p-4 backdrop-blur-sm"
      role="dialog" aria-modal="true" onClick={busy ? undefined : onCancel || onConfirm}>
      <div onClick={(e) => e.stopPropagation()}
        className="ol-pop w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl dark:bg-[#102242]">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${bad ? "bg-rose-500/10 text-rose-500" : "bg-[#16B8B1]/15 text-[#16B8B1]"}`}>
          {bad ? <AlertTriangle size={26} /> : (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path className="ol-draw" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </span>
        <h3 className="mt-5 text-lg font-extrabold text-[#0B3445] dark:text-white">{title}</h3>
        {text && <p className="mt-2 text-[13.5px] leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
        <div className="mt-6 flex gap-2">
          {onCancel && <button type="button" disabled={busy} onClick={onCancel} className={`${BTN_SOFT} flex-1`}>{cancelLabel}</button>}
          <button type="button" disabled={busy} onClick={onConfirm}
            className={`${tone === "danger" ? "inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2.5 text-[12.5px] font-extrabold text-white transition hover:bg-rose-600 disabled:opacity-50" : BTN_MAIN} flex-1`}>
            {busy && <Loader2 size={13} className="animate-spin" />}{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* Indicateur chiffré du haut de page */
function Stat({ label, value, hint, hot }) {
  return (
    <div className="px-5 py-4">
      <p className="text-[12.5px] font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums ${hot ? "text-amber-600" : "text-[#0B3445] dark:text-white"}`}>{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-slate-500">{hint}</p>}
    </div>
  );
}

function OfferCard({ o, busy, onStatus, onRemove, navigate, index }) {
  const key = o.display_status || o.status;
  const tone = toneOf(key);
  const hasMission = String(key).startsWith("mission_");
  const vis = VISIBILITY[o.visibility || "public"];
  const VisIcon = o.visibility === "private" ? Lock : o.visibility === "companies" ? Building2 : Globe;
  const tl = timeline(o);
  const pending = o.pending_proposals_count || 0;
  const skills = o.skills || [];
  const open = () => navigate(`/resource-offers/${o.id}`);

  return (
    <li className="h-full ol-rise" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <article className={`${SURFACE} group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:ring-[#16B8B1]/40`}>
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-extrabold ring-1 ring-inset ${tone.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />{tone.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500"><VisIcon size={12} />{vis?.label}</span>
          </div>

          <button type="button" onClick={open} className="flex items-center gap-3.5 rounded-2xl bg-gradient-to-r from-[#EAF8FF] to-[#E4DCFF]/50 p-3 text-left ring-1 ring-white">
            <Avatar name={o.profile?.user?.name} path={o.profile?.avatar_path} size={52} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-extrabold text-[#0B3445] dark:text-white">{o.profile?.user?.name || "Salarié"}</p>
              <p className="truncate text-[12.5px] text-slate-500">{o.profile?.headline || "—"}</p>
            </div>
            <div className="text-right">
              {o.daily_rate ? (
                <>
                  <p className="text-[20px] font-extrabold leading-none text-[#0F9691] dark:text-[#5EE0DA]">{o.daily_rate} €</p>
                  <p className="mt-1 text-[11.5px] text-slate-500">par jour</p>
                </>
              ) : <p className="text-[12px] font-semibold text-slate-500">Tarif à discuter</p>}
            </div>
          </button>

          <h3 onClick={open} className="line-clamp-2 min-h-[2.6rem] cursor-pointer text-[16px] font-extrabold leading-snug text-[#0B3445] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#5EE0DA]">{o.title}</h3>

          <div className="flex flex-wrap gap-1.5">
            <span className={CHIP}><Tag size={12} />{MISSION_TYPES[o.mission_type] || o.mission_type}</span>
            <span className={CHIP}><Clock size={12} />{workloadLabel(o.workload_value, o.workload_unit)}</span>
            <span className={CHIP}><MapPin size={12} />{LOCATION_LABELS[o.location_type] || "—"}{o.location_city ? ` · ${o.location_city}` : ""}</span>
          </div>

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.slice(0, 4).map((s) => <span key={s.id} className="rounded-md bg-[#16B8B1]/12 px-2 py-0.5 text-[12px] font-semibold text-[#0B7F7A] dark:text-[#5EE0DA]">{s.name}</span>)}
              {skills.length > 4 && <span className="self-center text-[12px] text-slate-500">+{skills.length - 4}</span>}
            </div>
          )}

          <div className="mt-auto">
            <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
              <span className="inline-flex items-center gap-1.5 text-slate-600"><Calendar size={12} />{fmtDate(o.start_at)} → {fmtDate(o.end_at)}</span>
              {tl && <span className="font-bold text-[#0F9691] dark:text-[#5EE0DA]">{tl.label}</span>}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
              {tl && <div className="ol-bar h-full rounded-full bg-gradient-to-r from-[#16B8B1] to-[#5EE0DA]" style={{ width: `${tl.pct}%` }} />}
            </div>
            <p className="mt-1.5 text-[12px] text-slate-500">{durationLabel(o.start_at, o.end_at)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0B3445]/8 bg-[#EAF8FF]/50 px-5 py-3 dark:border-white/10 dark:bg-white/5">
          <Link to={`/resource-offers/${o.id}?tab=proposals`}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold transition ${pending > 0 ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-white/80 text-slate-600 ring-1 ring-[#0B3445]/10 hover:text-[#0F9691]"}`}>
            <Inbox size={12} />{o.proposals_count || 0} proposition{(o.proposals_count || 0) > 1 ? "s" : ""}{pending > 0 && ` · ${pending} à traiter`}
          </Link>
          <div className="flex items-center gap-1.5">
            {o.status === "published" && <span className="mr-1 inline-flex items-center gap-1 text-[12px] text-slate-500"><Eye size={12} />{o.views_count || 0}</span>}
            {o.active_mission && <Link to={`/missions/${o.active_mission.id}`} className={BTN_SOFT}>Voir la mission</Link>}
            {!hasMission && (
              <>
                {o.status === "published"
                  ? <button disabled={busy} onClick={() => onStatus(o, "closed")} className={BTN_SOFT}>Clôturer</button>
                  : <button disabled={busy} onClick={() => onStatus(o, "published")} className={BTN_MAIN}><Send size={12} />Publier</button>}
                <Link to={`/resource-offers/${o.id}/edit`} title="Modifier" aria-label="Modifier" className={`${BTN_SOFT} !px-2.5`}><Edit3 size={13} /></Link>
                <button disabled={busy} onClick={() => onRemove(o)} title="Supprimer" aria-label="Supprimer" className={`${BTN_SOFT} !px-2.5 hover:!text-rose-600 hover:!ring-rose-300`}><Trash2 size={13} /></button>
              </>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}

export default function ResourceOffers() {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const [data, setData] = useState({ has_company: true, offers: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [cols, setCols] = useState(2);
  const [busyId, setBusyId] = useState(null);

  const closeDialog = () => setDialog(null);
  const success = (title, text) => setDialog({ tone: "success", title, text, confirmLabel: "Continuer", onConfirm: closeDialog });
  const fail = (e, title = "Action impossible") => setDialog({ tone: "error", title, text: apiError(e), confirmLabel: "Compris", onConfirm: closeDialog });

  const load = () =>
    api.get("/resource-sharing/mine").then((r) => setData(r.data))
      .catch(() => setData({ has_company: true, offers: [] })).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const offers = data.offers || [];
  const pendingTotal = useMemo(() => offers.reduce((n, o) => n + (o.pending_proposals_count || 0), 0), [offers]);
  const proposalsTotal = useMemo(() => offers.reduce((n, o) => n + (o.proposals_count || 0), 0), [offers]);
  const publishedCount = useMemo(() => offers.filter(TABS[1].match).length, [offers]);
  const missionCount = useMemo(() => offers.filter(TABS[3].match).length, [offers]);

  const visible = useMemo(() => {
    const tabCfg = TABS.find((t) => t.key === tab) || TABS[0];
    const q = search.trim().toLowerCase();
    const list = offers.filter((o) => tabCfg.match(o) && (!q || `${o.title} ${o.profile?.user?.name || ""} ${o.location_city || ""}`.toLowerCase().includes(q)));
    const sorted = [...list];
    if (sort === "proposals") sorted.sort((a, b) => (b.proposals_count || 0) - (a.proposals_count || 0));
    else if (sort === "start") sorted.sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
    else sorted.sort((a, b) => b.id - a.id);
    return sorted;
  }, [offers, tab, search, sort]);

  const changeStatus = async (offer, status) => {
    setBusyId(offer.id);
    try {
      await api.patch(`/resource-sharing/${offer.id}/status`, { status });
      await load();
      if (status === "published") success("Offre publiée !", `« ${offer.title} » est maintenant visible des autres entreprises.`);
      else if (status === "closed") success("Offre clôturée", "Elle n'apparaît plus sur le marché. Vous pouvez la republier à tout moment.");
      else success("Offre repassée en brouillon", "Elle n'est plus visible des autres entreprises.");
    } catch (e) { fail(e); } finally { setBusyId(null); }
  };

  const doRemove = async (offer) => {
    setBusyId(offer.id);
    setDialog((d) => (d ? { ...d, busy: true } : d));
    try {
      await api.delete(`/resource-sharing/${offer.id}`);
      await load();
      success("Offre supprimée", "L'offre a été retirée définitivement.");
    } catch (e) { fail(e, "Suppression impossible"); } finally { setBusyId(null); }
  };

  const remove = (offer) =>
    setDialog({
      tone: "danger",
      title: "Supprimer cette offre ?",
      text: `« ${offer.title} » sera supprimée définitivement.`,
      confirmLabel: "Supprimer",
      cancelLabel: "Annuler",
      onCancel: closeDialog,
      onConfirm: () => doRemove(offer),
    });

  if (loading) return <AppShell><Spinner /></AppShell>;

  if (!data.has_company) {
    return (
      <AppShell>
        <style>{FONT_CSS}</style>
        <div className="ol-font mx-auto max-w-md px-4 py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#16B8B1]"><Building2 size={24} /></div>
          <h2 className="mt-5 text-lg font-extrabold text-[#0B3445] dark:text-white">Créez d'abord votre entreprise</h2>
          <p className="mt-2 text-sm text-slate-500">Pour partager un salarié, votre entreprise doit exister sur la plateforme.</p>
          <Link to="/company" className={`${BTN_MAIN} mt-6 !px-5`}>Créer mon entreprise</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <style>{FONT_CSS}</style>
      <div className="ol-font w-full space-y-4 px-3 pb-12 pt-4 sm:px-5 lg:px-6">

        {/* Indicateurs */}
        <section className={`${SURFACE} ol-rise grid grid-cols-2 divide-[#0B3445]/10 sm:grid-cols-4 sm:divide-x`}>
          <Stat label="Offres" value={offers.length} hint="au total" />
          <Stat label="Publiées" value={publishedCount} hint="visibles du réseau" />
          <Stat label="En mission" value={missionCount} hint={`${proposalsTotal} proposition${proposalsTotal > 1 ? "s" : ""} reçue${proposalsTotal > 1 ? "s" : ""}`} />
          <Stat label="À traiter" value={pendingTotal} hint={pendingTotal > 0 ? "propositions en attente" : "rien en attente"} hot={pendingTotal > 0} />
        </section>

        {/* Barre d'outils */}
        <div className={`${SURFACE} flex flex-wrap items-center justify-between gap-3 p-2.5`}>
          <div className="flex flex-wrap gap-1 rounded-2xl bg-[#0B3445]/[0.06] p-1" role="tablist">
            {TABS.map((t) => {
              const n = offers.filter(t.match).length; const on = tab === t.key;
              return (
                <button key={t.key} type="button" role="tab" onClick={() => setTab(t.key)} aria-selected={on}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-bold transition ${on
                    ? "bg-white text-[#0F9691] shadow-[0_8px_18px_-12px_rgba(11,52,69,.5)] ring-1 ring-[#A8EDE8]"
                    : "text-slate-600 hover:bg-white/50 hover:text-[#0B3445] dark:text-slate-400"}`}>
                  {t.label}
                  <span className={`rounded-full px-1.5 text-[11px] font-extrabold ${on ? "bg-[#16B8B1] text-white" : "bg-[#0B3445]/10 text-slate-600"}`}>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…"
                className="w-full rounded-xl border border-[#0B3445]/12 bg-white/90 py-2.5 pl-9 pr-3 text-[13px] font-medium text-[#0B3445] outline-none placeholder:font-normal focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:bg-white/5 dark:text-white" />
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-[#0B3445]/12 bg-white/90 px-3 py-2.5 text-[13px] font-semibold text-slate-700 outline-none focus:border-[#16B8B1] dark:bg-white/5 dark:text-slate-300">
              {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <div className="hidden rounded-xl bg-[#0B3445]/[0.06] p-1 md:flex" role="group" aria-label="Affichage">
              {[[2, LayoutGrid, "Grille"], [1, Rows3, "Liste"]].map(([n, I, l]) => (
                <button key={n} type="button" onClick={() => setCols(n)} aria-pressed={cols === n} title={l} aria-label={l}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${cols === n ? "bg-white text-[#0F9691] shadow-sm" : "text-slate-500 hover:text-[#0B3445]"}`}><I size={15} /></button>
              ))}
            </div>
            <Link to="/resource-offers/browse" className={BTN_SOFT}>Parcourir</Link>
            <Link to="/resource-proposals" className={BTN_SOFT}><Handshake size={13} />Propositions{pendingTotal > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-extrabold text-white">{pendingTotal}</span>}</Link>
            <Link to="/resource-offers/new" className={BTN_MAIN}><Plus size={14} />Nouvelle offre</Link>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className={`${SURFACE} flex flex-col items-center px-6 py-16 text-center`}>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#16B8B1]"><Handshake size={24} /></div>
            <h3 className="mt-4 text-base font-extrabold text-[#0B3445] dark:text-white">{offers.length === 0 ? "Aucune offre pour l'instant" : "Aucun résultat"}</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">{offers.length === 0 ? "Prêtez un salarié disponible à une entreprise qui a besoin de ses compétences." : "Essayez un autre filtre ou une autre recherche."}</p>
            {offers.length === 0 && <Link to="/resource-offers/new" className={`${BTN_MAIN} mt-5 !px-5`}><Plus size={14} />Créer ma première offre</Link>}
          </div>
        ) : (
          <ul className="grid gap-4" style={{ gridTemplateColumns: cols === 2 ? "repeat(auto-fill,minmax(min(100%,380px),1fr))" : "1fr" }}>
            {visible.map((o, i) => <OfferCard key={o.id} o={o} index={i} busy={busyId === o.id} onStatus={changeStatus} onRemove={remove} navigate={navigate} />)}
          </ul>
        )}
      </div>
      {dialog && <Dialog {...dialog} />}
    </AppShell>
  );
}