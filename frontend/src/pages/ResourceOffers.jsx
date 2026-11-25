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

/* Emplacement : src/pages/ResourceOffers.jsx (remplace l'ancien fichier)
 * Même logique qu'avant ; seul le design change. */

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-bar{from{width:0}}
@keyframes ts-pop{0%{opacity:0;transform:scale(.92) translateY(8px)}100%{opacity:1;transform:none}}
@keyframes ts-fade{from{opacity:0}to{opacity:1}}
@keyframes ts-draw{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.ts-bar{animation:ts-bar .9s ease both}
.ts-pop{animation:ts-pop .28s cubic-bezier(.2,.9,.3,1.2) both}
.ts-fade{animation:ts-fade .2s ease both}
.ts-draw{stroke-dasharray:30;animation:ts-draw .5s .15s ease both}
@media (prefers-reduced-motion: reduce){.ts-bar,.ts-pop,.ts-fade,.ts-draw{animation:none}}
`;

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
  published: { label: "Publiée", accent: "bg-[#16B8B1]", pill: "bg-[#16B8B1]/12 text-[#0E8F8A] dark:text-[#5EE0DA]", dot: "bg-[#16B8B1]" },
  draft: { label: "Brouillon", accent: "bg-slate-300 dark:bg-slate-600", pill: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", dot: "bg-slate-400" },
  mission: { label: "En mission", accent: "bg-[#3478E8]", pill: "bg-[#3478E8]/12 text-[#2A62C4] dark:text-[#8DB4F5]", dot: "bg-[#3478E8]" },
  closed: { label: "Clôturée", accent: "bg-slate-300 dark:bg-slate-600", pill: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", dot: "bg-slate-400" },
  expired: { label: "Expirée", accent: "bg-amber-400", pill: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300", dot: "bg-amber-500" },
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

const chip = "inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11.5px] font-medium text-slate-600 dark:bg-white/5 dark:text-slate-300";
const btnMain = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16B8B1] px-3.5 py-2 text-[12px] font-bold text-[#0B2235] transition hover:bg-[#2BD0C9] disabled:opacity-50";
const btnSoft = "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[12px] font-semibold text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0E8F8A] disabled:opacity-50 dark:border-white/10 dark:text-slate-200";

/* ───────────────────────── Modal (succès / erreur / confirmation) ───────────────────────── */
function Dialog({ tone = "success", title, text, confirmLabel = "Continuer", cancelLabel = "Fermer", onConfirm, onCancel, busy }) {
  const bad = tone === "error" || tone === "danger";
  return (
    <div className="ts-font ts-fade fixed inset-0 z-[90] flex items-center justify-center bg-[#0B1F33]/70 p-4 backdrop-blur-sm"
      role="dialog" aria-modal="true" onClick={busy ? undefined : onCancel || onConfirm}>
      <div onClick={(e) => e.stopPropagation()}
        className="ts-pop w-full max-w-sm rounded-3xl border border-slate-200/70 bg-white p-7 text-center shadow-2xl dark:border-white/10 dark:bg-[#0F2A40]">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${bad ? "bg-rose-500/10 text-rose-500" : "bg-[#16B8B1]/15 text-[#16B8B1]"}`}>
          {bad ? <AlertTriangle size={26} /> : (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path className="ts-draw" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </span>
        <h3 className="mt-5 text-lg font-extrabold text-[#0B2235] dark:text-white">{title}</h3>
        {text && <p className="mt-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{text}</p>}
        <div className="mt-6 flex gap-2">
          {onCancel && <button type="button" disabled={busy} onClick={onCancel} className={`${btnSoft} flex-1 !py-2.5`}>{cancelLabel}</button>}
          <button type="button" disabled={busy} onClick={onConfirm}
            className={`${tone === "danger" ? "inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2.5 text-[12px] font-bold text-white transition hover:bg-rose-600 disabled:opacity-50" : `${btnMain} !py-2.5`} flex-1`}>
            {busy && <Loader2 size={13} className="animate-spin" />}{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function OfferCard({ o, busy, onStatus, onRemove, navigate }) {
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
    <li className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-slate-200/80 bg-white transition duration-200 hover:border-[#16B8B1]/50 hover:shadow-[0_18px_40px_-24px_rgba(11,34,53,0.45)] dark:border-white/10 dark:bg-[#0F2A40]">
        <div className={`h-1 ${tone.accent}`} />

        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${tone.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />{tone.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400"><VisIcon size={12} />{vis?.label}</span>
          </div>

          <button type="button" onClick={open} className="flex items-center gap-3 text-left">
            <Avatar name={o.profile?.user?.name} path={o.profile?.avatar_path} size={46} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-[#0B2235] dark:text-white">{o.profile?.user?.name || "Salarié"}</p>
              <p className="truncate text-[12px] text-slate-400">{o.profile?.headline || "—"}</p>
            </div>
            <div className="text-right">
              {o.daily_rate ? (<><p className="text-[16px] font-extrabold leading-none text-[#0E8F8A] dark:text-[#5EE0DA]">{o.daily_rate} €</p><p className="mt-1 text-[10.5px] text-slate-400">par jour</p></>)
                : <p className="text-[11px] font-semibold text-slate-400">Tarif à discuter</p>}
            </div>
          </button>

          <h3 onClick={open} className="line-clamp-2 min-h-[2.5rem] cursor-pointer text-[15px] font-bold leading-snug text-[#0B2235] transition group-hover:text-[#0E8F8A] dark:text-white dark:group-hover:text-[#5EE0DA]">{o.title}</h3>

          <div className="flex flex-wrap gap-1.5">
            <span className={chip}><Tag size={12} />{MISSION_TYPES[o.mission_type] || o.mission_type}</span>
            <span className={chip}><Clock size={12} />{workloadLabel(o.workload_value, o.workload_unit)}</span>
            <span className={chip}><MapPin size={12} />{LOCATION_LABELS[o.location_type] || "—"}{o.location_city ? ` · ${o.location_city}` : ""}</span>
          </div>

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.slice(0, 4).map((s) => <span key={s.id} className="rounded-md bg-[#16B8B1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0E8F8A] dark:text-[#5EE0DA]">{s.name}</span>)}
              {skills.length > 4 && <span className="self-center text-[11px] text-slate-400">+{skills.length - 4}</span>}
            </div>
          )}

          <div className="mt-auto">
            <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
              <span className="inline-flex items-center gap-1.5 text-slate-400"><Calendar size={12} />{fmtDate(o.start_at)} → {fmtDate(o.end_at)}</span>
              {tl && <span className="font-semibold text-[#0E8F8A] dark:text-[#5EE0DA]">{tl.label}</span>}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              {tl && <div className="ts-bar h-full rounded-full bg-gradient-to-r from-[#16B8B1] to-[#3478E8]" style={{ width: `${tl.pct}%` }} />}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">{durationLabel(o.start_at, o.end_at)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 dark:border-white/10">
          <Link to={`/resource-offers/${o.id}?tab=proposals`}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold transition ${pending > 0 ? "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-400/15 dark:text-amber-300" : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300"}`}>
            <Inbox size={12} />{o.proposals_count || 0} proposition{(o.proposals_count || 0) > 1 ? "s" : ""}{pending > 0 && ` · ${pending} à traiter`}
          </Link>
          <div className="flex items-center gap-1.5">
            {o.status === "published" && <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-400"><Eye size={12} />{o.views_count || 0}</span>}
            {o.active_mission && <Link to={`/missions/${o.active_mission.id}`} className={btnSoft}>Voir la mission</Link>}
            {!hasMission && (
              <>
                {o.status === "published"
                  ? <button disabled={busy} onClick={() => onStatus(o, "closed")} className={btnSoft}>Clôturer</button>
                  : <button disabled={busy} onClick={() => onStatus(o, "published")} className={btnMain}><Send size={12} />Publier</button>}
                <Link to={`/resource-offers/${o.id}/edit`} title="Modifier" aria-label="Modifier" className={`${btnSoft} !px-2.5`}><Edit3 size={13} /></Link>
                <button disabled={busy} onClick={() => onRemove(o)} title="Supprimer" aria-label="Supprimer" className={`${btnSoft} !px-2.5 hover:!border-rose-300 hover:!text-rose-600`}><Trash2 size={13} /></button>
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
        <div className="ts-font mx-auto max-w-md px-4 py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#16B8B1]"><Building2 size={24} /></div>
          <h2 className="mt-5 text-lg font-extrabold text-[#0B2235] dark:text-white">Créez d'abord votre entreprise</h2>
          <p className="mt-2 text-sm text-slate-500">Pour partager un salarié, votre entreprise doit exister sur la plateforme.</p>
          <Link to="/company" className={`${btnMain} mt-6 !px-5 !py-2.5`}>Créer mon entreprise</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <style>{FONT_CSS}</style>
      <div className="ts-font mx-auto max-w-[1200px] space-y-4 px-3 pb-12 pt-5 sm:px-5 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 dark:border-white/10 dark:bg-[#0F2A40]">
          <div className="flex flex-wrap gap-1" role="tablist">
            {TABS.map((t) => {
              const n = offers.filter(t.match).length; const on = tab === t.key;
              return (
                <button key={t.key} type="button" role="tab" onClick={() => setTab(t.key)} aria-selected={on}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition ${on ? "bg-[#0B2235] text-white dark:bg-[#16B8B1] dark:text-[#0B2235]" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"}`}>
                  {t.label}<span className={`rounded-full px-1.5 text-[10.5px] ${on ? "bg-white/20" : "bg-slate-100 dark:bg-white/10"}`}>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-[13px] font-medium outline-none placeholder:font-normal focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white" />
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12.5px] font-semibold text-slate-600 outline-none focus:border-[#16B8B1] dark:border-white/10 dark:bg-[#0F2A40] dark:text-slate-300">
              {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <div className="hidden rounded-xl bg-slate-100 p-1 dark:bg-white/5 md:flex" role="group" aria-label="Affichage">
              {[[2, LayoutGrid, "Grille"], [1, Rows3, "Liste"]].map(([n, I, l]) => (
                <button key={n} type="button" onClick={() => setCols(n)} aria-pressed={cols === n} title={l} aria-label={l}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${cols === n ? "bg-white text-[#0B2235] shadow-sm dark:bg-white/15 dark:text-white" : "text-slate-400 hover:text-[#0B2235] dark:hover:text-white"}`}><I size={15} /></button>
              ))}
            </div>
            <Link to="/resource-offers/browse" className={btnSoft}>Parcourir</Link>
            <Link to="/resource-proposals" className={btnSoft}><Handshake size={13} />Propositions{pendingTotal > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[10.5px] font-extrabold text-[#0B2235]">{pendingTotal}</span>}</Link>
            <Link to="/resource-offers/new" className={btnMain}><Plus size={14} />Nouvelle offre</Link>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-white/15 dark:bg-white/[0.03]">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16B8B1]/12 text-[#16B8B1]"><Handshake size={24} /></div>
            <h3 className="mt-4 text-base font-bold text-[#0B2235] dark:text-white">{offers.length === 0 ? "Aucune offre pour l'instant" : "Aucun résultat"}</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">{offers.length === 0 ? "Prêtez un salarié disponible à une entreprise qui a besoin de ses compétences." : "Essayez un autre filtre ou une autre recherche."}</p>
            {offers.length === 0 && <Link to="/resource-offers/new" className={`${btnMain} mt-5 !px-5 !py-2.5`}><Plus size={14} />Créer ma première offre</Link>}
          </div>
        ) : (
          <ul className="grid gap-4" style={{ gridTemplateColumns: cols === 2 ? "repeat(auto-fill,minmax(min(100%,360px),1fr))" : "1fr" }}>
            {visible.map((o) => <OfferCard key={o.id} o={o} busy={busyId === o.id} onStatus={changeStatus} onRemove={remove} navigate={navigate} />)}
          </ul>
        )}
      </div>
      {dialog && <Dialog {...dialog} />}
    </AppShell>
  );
}