import React, { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle, CalendarClock, CalendarDays, Check, ChevronRight, Clock,
  GraduationCap, Inbox, Layers, LayoutGrid, List, Rocket, Search,
  Target, Users,
} from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Btn, Card, Empty, Input, LABELS, Spinner, SuccessModal, Tabs,
  cx, errMsg, fmtDate, useFetch, useToast,
} from "./ui";
import PublishResourceModal from "./PublishResourceModal";
import { useUniConfirm, UniDone } from "../../components/university/UniConfirm";
import OfferDrawer from "../../components/university/OfferDrawer";
import RequestsTab from "../../components/university/RequestsTab";

/* ------------------------------------------------------------------ */
/*  Constantes & utilitaires                                           */
/* ------------------------------------------------------------------ */
const TYPE_STYLE = {
  stage: { icon: GraduationCap, band: "from-[#0B3445] via-[#12364D] to-[#16B8B1]", chip: "bg-[#16B8B1]/12 text-[#0F9691]" },
  alternance: { icon: CalendarClock, band: "from-[#1B2A6B] via-[#243B94] to-[#3478E8]", chip: "bg-[#3478E8]/10 text-[#3478E8]" },
  premier_emploi: { icon: Rocket, band: "from-[#7A3E00] via-[#B45F06] to-[#E8913A]", chip: "bg-amber-400/15 text-amber-600" },
  mission: { icon: Target, band: "from-[#3B1D6E] via-[#5B34B0] to-[#7C5CFC]", chip: "bg-violet-500/10 text-violet-600" },
  autre: { icon: Layers, band: "from-slate-700 via-slate-600 to-slate-500", chip: "bg-slate-200/70 text-slate-600" },
};

const STATUS_DOT = { published: "bg-emerald-400", filled: "bg-sky-400", closed: "bg-slate-400", draft: "bg-amber-400" };

const norm = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const first = (name) => String(name || "").trim().split(/\s+/)[0];

/** Photo d'un étudiant : tolère plusieurs formes de données renvoyées par l'API. */
const avatarOf = (s) =>
  s?.avatar_url || s?.avatar_path || s?.photo_url || s?.photo || s?.avatar ||
  s?.user?.professional_profile?.avatar_path || s?.user?.professionalProfile?.avatar_path || s?.user?.avatar_path || null;

const daysLeft = (d) => {
  if (!d) return null;
  const t = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  const n = new Date(); n.setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
};
const deadlineText = (dl) =>
  dl === null ? "Pas de limite" : dl < 0 ? `Délai dépassé de ${-dl} j` : dl === 0 ? "Aujourd'hui" : dl === 1 ? "Demain" : `Dans ${dl} j`;
const timeProgress = (from, to) => {
  if (!from || !to) return 0;
  const a = new Date(from).getTime(), b = new Date(`${String(to).slice(0, 10)}T23:59:59`).getTime();
  if (b <= a) return 100;
  return Math.max(0, Math.min(100, Math.round(((Date.now() - a) / (b - a)) * 100)));
};

/* ------------------------------------------------------------------ */
/*  Petits blocs réutilisables                                         */
/* ------------------------------------------------------------------ */
function Stack({ students = [], total = 0, size = 30 }) {
  return (
    <div className="flex items-center">
      {students.slice(0, 4).map((s, i) => (
        <span key={s.id} className={cx("rounded-full ring-2 ring-white dark:ring-[#0E2A3D]", i && "-ml-2.5")}>
          <Avatar name={s.name} src={avatarOf(s)} size={size} round="rounded-full" />
        </span>
      ))}
      {total > 4 && (
        <span style={{ height: size, minWidth: size }} className="-ml-2.5 flex items-center justify-center rounded-full bg-[#0B3445] px-1.5 text-[10.5px] font-bold text-white ring-2 ring-white dark:ring-[#0E2A3D]">+{total - 4}</span>
      )}
    </div>
  );
}

function StatusPill({ status, dark }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold", dark ? "bg-white/15 text-white" : "bg-white/60 text-[#0B3445] dark:bg-white/10 dark:text-white")}>
      <span className={cx("h-1.5 w-1.5 rounded-full", STATUS_DOT[status] || "bg-slate-400")} />{LABELS.resStatus[status] || status}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  En-tête sobre : résumé en une phrase + priorités calculées         */
/* ------------------------------------------------------------------ */
function Header({ offers, pending, priorities }) {
  const published = offers.filter((o) => o.status === "published");
  const filled = offers.filter((o) => o.status === "filled").length;
  const proposed = published.reduce((n, o) => n + (o.students_count || 0), 0);

  const headline = offers.length === 0
    ? "Publiez votre première ressource"
    : `${plural(published.length, "ressource active", "ressources actives")}`;
  const sub = offers.length === 0
    ? "Proposez un groupe d'étudiants vérifiés aux entreprises depuis l'Accueil."
    : `${plural(proposed, "étudiant proposé", "étudiants proposés")} · ${plural(pending, "demande à traiter", "demandes à traiter")} · ${plural(filled, "pourvue", "pourvues")}`;

  return (
    <section className="rounded-[28px] border border-[#0B3445]/10 bg-white/75 p-5 shadow-[0_1px_2px_rgba(11,31,51,.04)] sm:p-6 dark:border-white/10 dark:bg-white/[0.06]">
      <div className="flex items-start gap-3">
        <span className="mt-1.5 h-6 w-1 rounded-full bg-[#16B8B1]" />
        <div className="min-w-0">
          <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#0B3445] dark:text-white sm:text-[26px]">{headline}</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#0B3445]/60 dark:text-slate-400">{sub}</p>
        </div>
      </div>

      {offers.length > 0 && (
        <div className="mt-5 border-t border-[#0B3445]/10 pt-4 dark:border-white/10">
          <p className="mb-2.5 text-[12px] font-semibold text-slate-400">À traiter en priorité</p>
          {priorities.length === 0 ? (
            <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-[12.5px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"><Check size={13} />Tout est à jour, rien d'urgent.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {priorities.map((p) => (
                <button key={p.id} type="button" onClick={p.action}
                  className={cx("group inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-semibold ring-1 transition hover:brightness-95",
                    p.tone === "amber" ? "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-300/20"
                      : p.tone === "rose" ? "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-400/10 dark:text-rose-200 dark:ring-rose-300/20"
                      : "bg-white/60 text-[#0B3445] ring-white/90 dark:bg-white/10 dark:text-white dark:ring-white/15")}>
                  <p.icon size={13} className="shrink-0" /><span className="truncate">{p.text}</span>
                  <ChevronRight size={13} className="shrink-0 opacity-60 transition group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Carte d'une ressource (vue grille)                                 */
/* ------------------------------------------------------------------ */
function OfferCard({ o, onOpen }) {
  const T = TYPE_STYLE[o.type] || TYPE_STYLE.autre;
  const Icon = T.icon;
  const dl = daysLeft(o.deadline);
  const live = o.status === "published";
  const urgent = live && dl !== null && dl <= 7;
  const empty = o.students_count === 0;
  const progress = timeProgress(o.created_at, o.deadline);
  const names = (o.students || []).slice(0, 2).map((s) => first(s.name)).filter(Boolean);
  const skills = o.skills || [];

  return (
    <li className="h-full">
      <button type="button" onClick={() => onOpen(o.id)}
        className="group flex h-full w-full flex-col overflow-hidden rounded-[26px] border border-[#0B3445]/10 bg-white/75 text-left shadow-[0_1px_2px_rgba(11,31,51,.04)] transition duration-300 hover:border-[#16B8B1]/50 hover:shadow-[0_22px_44px_-22px_rgba(11,31,51,.3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:border-white/10 dark:bg-white/[0.06]">
        {/* Bandeau */}
        <div className={cx("relative flex items-center justify-between bg-gradient-to-br px-5 py-3.5 text-white", T.band)}>
          <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20"><Icon size={18} /></span>
            <p className="text-[14px] font-bold leading-none">{LABELS.resType[o.type] || "Ressource"}</p>
          </div>
          <StatusPill status={o.status} dark />
        </div>

        {/* Corps */}
        <div className="flex flex-1 flex-col gap-4 p-5">
          <h3 className="line-clamp-2 text-[16px] font-extrabold leading-snug tracking-tight text-[#0B3445] dark:text-white">{o.title}</h3>

          <div className="flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 text-[11.5px] font-semibold text-[#0B3445]/60 dark:bg-white/5 dark:text-slate-300"><Users size={12} />{plural(o.students_count, "étudiant", "étudiants")}</span>
            {o.duration_months && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 text-[11.5px] font-semibold text-[#0B3445]/60 dark:bg-white/5 dark:text-slate-300"><Clock size={12} />{o.duration_months} mois</span>}
            {o.available_from && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 text-[11.5px] font-semibold text-[#0B3445]/60 dark:bg-white/5 dark:text-slate-300"><CalendarDays size={12} />dès le {fmtDate(o.available_from)}</span>}
          </div>

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.slice(0, 3).map((s) => <span key={s} className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold", T.chip)}>{s}</span>)}
              {skills.length > 3 && <span className="self-center text-[11px] text-slate-400">+{skills.length - 3}</span>}
            </div>
          )}

          {/* Étudiants */}
          {empty ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-amber-50 px-3.5 py-3 text-[12px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              <AlertCircle size={14} className="shrink-0" />Aucun étudiant associé à cette ressource
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-white/50 px-3.5 py-3 dark:bg-white/5">
              <Stack students={o.students} total={o.students_count} />
              <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#0B3445]/60 dark:text-slate-300">
                {names.join(", ")}{o.students_count > names.length && ` et ${o.students_count - names.length} autre${o.students_count - names.length > 1 ? "s" : ""}`}
              </p>
            </div>
          )}

          {/* Délai */}
          {o.deadline && (
            <div className="mt-auto">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                <span className="text-slate-400">Réponse avant le {fmtDate(o.deadline)}</span>
                <span className={cx("font-bold", dl !== null && dl < 0 ? "text-rose-500" : urgent ? "text-amber-600" : "text-[#0F9691]")}>{deadlineText(dl)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                <div className={cx("h-full rounded-full transition-all duration-500", dl !== null && dl < 0 ? "bg-rose-400" : urgent ? "bg-amber-400" : "bg-gradient-to-r from-[#5EE0DA] to-[#16B8B1]")} style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Pied */}
        <div className="flex items-center justify-between border-t border-[#0B3445]/10 px-5 py-3 dark:border-white/10">
          {o.pending_interests > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11.5px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"><Inbox size={12} />{plural(o.pending_interests, "demande", "demandes")}</span>
          ) : (
            <span className="text-[11.5px] text-slate-400">Aucune demande</span>
          )}
          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0F9691]">Ouvrir<ChevronRight size={14} className="transition group-hover:translate-x-0.5" /></span>
        </div>
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  Ligne d'une ressource (vue liste)                                  */
/* ------------------------------------------------------------------ */
function OfferRow({ o, onOpen }) {
  const T = TYPE_STYLE[o.type] || TYPE_STYLE.autre;
  const Icon = T.icon;
  const dl = daysLeft(o.deadline);
  return (
    <li>
      <button type="button" onClick={() => onOpen(o.id)}
        className="group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/90 focus:outline-none focus-visible:bg-white/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16B8B1] dark:hover:bg-white/5">
        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105", T.chip)}><Icon size={19} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold tracking-tight text-[#0B3445] dark:text-white">{o.title}</p>
          <p className="mt-0.5 truncate text-[12px] text-slate-400">
            {LABELS.resType[o.type]} · {plural(o.students_count, "étudiant", "étudiants")}
            {o.duration_months && ` · ${o.duration_months} mois`}
            {o.deadline && ` · réponse ${deadlineText(dl).toLowerCase()}`}
          </p>
        </div>
        <div className="hidden shrink-0 sm:block">{o.students_count > 0 ? <Stack students={o.students} total={o.students_count} size={28} /> : <span className="text-[11.5px] font-semibold text-amber-600">Aucun étudiant</span>}</div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusPill status={o.status} />
          {o.pending_interests > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">{plural(o.pending_interests, "demande", "demandes")}</span>}
        </div>
        <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#16B8B1]" />
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  Onglet « Mes ressources »                                          */
/* ------------------------------------------------------------------ */
const FILTERS = [["all", "Toutes"], ["published", "Publiées"], ["filled", "Pourvues"], ["closed", "Clôturées"]];

function MyResources({ offers, loading, onOpen }) {
  const [status, setStatus] = useState("all");
  const [view, setView] = useState("grid");
  const [q, setQ] = useState("");

  const counts = useMemo(() => Object.fromEntries(FILTERS.map(([id]) => [id, id === "all" ? offers.length : offers.filter((o) => o.status === id).length])), [offers]);
  const rows = useMemo(
    () => offers.filter((o) => (status === "all" || o.status === status) && (!q || norm(`${o.title} ${(o.skills || []).join(" ")}`).includes(norm(q)))),
    [offers, status, q]
  );

  if (loading && !offers.length) return <Spinner />;
  if (!offers.length) {
    return (
      <Card>
        <Empty title="Aucune ressource publiée" text="Choisissez des étudiants vérifiés depuis l'Accueil : les entreprises sont notifiées automatiquement et leurs demandes arrivent ici."
          action={<Link to="/university?tab=home"><Btn size="sm" variant="soft">Aller à l'Accueil</Btn></Link>} />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#0B3445]/10 bg-white/75 p-2.5 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none]">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setStatus(id)} aria-pressed={status === id}
              className={cx("inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition", status === id ? "bg-[#0B3445] text-white shadow-md dark:bg-[#16B8B1] dark:text-[#0B3445]" : "text-[#0B3445]/60 hover:bg-white/90 dark:text-slate-400 dark:hover:bg-white/5")}>
              {label}<span className={cx("min-w-[20px] rounded-full px-1.5 py-px text-center text-[10.5px] font-bold", status === id ? "bg-white/20" : "bg-white/60 dark:bg-white/10")}>{counts[id]}</span>
            </button>
          ))}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative w-full sm:w-60">
            <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" className="!h-10 !py-0 !pl-9" />
          </div>
          <div className="flex rounded-full bg-white/60 p-1 dark:bg-white/5" role="group" aria-label="Affichage">
            {[["grid", LayoutGrid, "Cartes"], ["list", List, "Liste"]].map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id} title={label} aria-label={label}
                className={cx("flex h-8 w-8 items-center justify-center rounded-full transition", view === id ? "bg-white/75 text-[#0B3445] shadow-sm dark:bg-white/15 dark:text-white" : "text-slate-400 hover:text-[#0B3445] dark:hover:text-white")}>
                <Icon size={15} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <Card><p className="px-5 py-12 text-center text-[13px] text-slate-400">Aucune ressource ne correspond.</p></Card>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">{rows.map((o) => <OfferCard key={o.id} o={o} onOpen={onOpen} />)}</ul>
      ) : (
        <Card className="overflow-hidden"><ul className="divide-y divide-[#0B3445]/10 dark:divide-white/10">{rows.map((o) => <OfferRow key={o.id} o={o} onOpen={onOpen} />)}</ul></Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Onglet « Besoins des entreprises » : triés par correspondance      */
/* ------------------------------------------------------------------ */
function Needs({ canWrite, offers, onPropose }) {
  const { data, loading } = useFetch("/university/resources/needs");

  const mine = useMemo(() => {
    const set = new Set();
    offers.forEach((o) => {
      (o.skills || []).forEach((s) => set.add(norm(s)));
      (o.students || []).forEach((st) => (st.skills || []).forEach((s) => set.add(norm(s))));
    });
    return set;
  }, [offers]);

  const needs = useMemo(() => {
    const list = (data?.needs || []).map((n) => {
      const skills = n.skills || [];
      const hit = skills.filter((s) => mine.has(norm(s)));
      return { ...n, matched: hit, score: skills.length ? Math.round((hit.length / skills.length) * 100) : 0 };
    });
    return list.sort((a, b) => b.score - a.score);
  }, [data, mine]);

  if (loading && !data) return <Spinner />;
  if (!needs.length) return <Card><Empty title="Aucun besoin publié" text="Les besoins en ressources des entreprises apparaîtront ici. Vous pourrez leur proposer vos étudiants en un clic." /></Card>;

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4">
      {needs.map((n) => (
        <article key={n.id} className="flex flex-col overflow-hidden rounded-[26px] border border-[#0B3445]/10 bg-white/75 shadow-[0_1px_2px_rgba(11,31,51,.04)] transition duration-300 hover:border-[#16B8B1]/50 hover:shadow-[0_22px_44px_-22px_rgba(11,31,51,.3)] dark:border-white/10 dark:bg-white/[0.06]">
          <header className="flex items-center gap-3 border-b border-[#0B3445]/10 bg-white/50 px-5 py-3.5 dark:border-white/10 dark:bg-white/5">
            <Avatar name={n.company?.name} src={n.company?.logo_url} size={42} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-[#0B3445] dark:text-white">{n.company?.name || "Entreprise"}</p>
              <p className="truncate text-[11.5px] text-slate-400">{[n.company?.sector, n.company?.city].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            {n.score > 0 && (
              <span className={cx("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", n.score >= 60 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300" : "bg-[#16B8B1]/12 text-[#0F9691]")}>
                {n.score}% de correspondance
              </span>
            )}
          </header>

          <div className="flex flex-1 flex-col p-5">
            <h3 className="text-[16px] font-extrabold leading-snug tracking-tight text-[#0B3445] dark:text-white">{n.title}</h3>
            {n.description && <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-relaxed text-[#0B3445]/60 dark:text-slate-300">{n.description}</p>}
            {(n.skills || []).length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {n.skills.slice(0, 8).map((s) => {
                  const ok = mine.has(norm(s));
                  return <span key={s} className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold", ok ? "bg-[#16B8B1]/12 text-[#0F9691]" : "bg-slate-100 text-[#0B3445]/60 dark:bg-white/10 dark:text-slate-300")}>{ok && <Check size={10} strokeWidth={3} />}{s}</span>;
                })}
              </div>
            )}
          </div>

          {canWrite && n.company && (
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0B3445]/10 px-5 py-3 dark:border-white/10">
              <p className="text-[11.5px] text-slate-400">{n.matched.length > 0 ? `${plural(n.matched.length, "compétence couverte", "compétences couvertes")}` : "Aucune compétence en commun pour l'instant"}</p>
              <Btn size="sm" onClick={() => onPropose({ title: `Réponse : ${n.title}`, skills: n.skills, resource_request_id: n.id, target_company_id: n.company.id, target_company_name: n.company.name })}>
                Proposer des étudiants
              </Btn>
            </footer>
          )}
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function UniversityResources() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const tab = ["needs", "mine", "requests"].includes(sp.get("tab")) ? sp.get("tab") : "mine";
  const focusId = Number(sp.get("focus")) || null;

  const { data: me } = useFetch("/university/me");
  const canWrite = ["owner", "admin", "internship_office"].includes(me?.role);

  const offersQ = useFetch("/university/resources");
  const reqsQ = useFetch("/university/resources/requests");
  const rawOffers = offersQ.data?.offers || [];
  const requests = reqsQ.data?.requests || [];
  const pending = requests.filter((r) => r.status === "pending").length;

  const offers = useMemo(() => {
    const rank = (o) => (o.status === "published" ? 0 : o.status === "filled" ? 1 : 2);
    return [...rawOffers].sort((a, b) =>
      rank(a) - rank(b) ||
      (b.pending_interests || 0) - (a.pending_interests || 0) ||
      (daysLeft(a.deadline) ?? 9999) - (daysLeft(b.deadline) ?? 9999) ||
      new Date(b.created_at) - new Date(a.created_at));
  }, [rawOffers]);

  const [publish, setPublish] = useState(null);
  const [result, setResult] = useState(null);
  const [done, setDone] = useState(null); // { title, text } : fenêtre de succès
  const [toast, notify] = useToast();
  const [confirmNode, ask] = useUniConfirm();

  const reloadAll = () => { offersQ.reload(); reqsQ.reload(); };
  const setTab = (t) => setSp({ tab: t });
  const openOffer = (id) => setSp({ tab: "mine", focus: String(id) });
  const closeOffer = () => setSp({ tab: "mine" });
  const focused = focusId ? offers.find((o) => o.id === focusId) : null;

  const priorities = useMemo(() => {
    const list = [];
    if (pending > 0) list.push({ id: "requests", tone: "amber", icon: Inbox, text: plural(pending, "demande à traiter", "demandes à traiter"), action: () => setSp({ tab: "requests" }) });
    offers.filter((o) => o.status === "published").forEach((o) => {
      const d = daysLeft(o.deadline);
      if (d !== null && d < 0) list.push({ id: `late-${o.id}`, tone: "rose", icon: AlertCircle, text: `Délai dépassé · ${o.title}`, action: () => openOffer(o.id) });
      else if (d !== null && d <= 7) list.push({ id: `soon-${o.id}`, tone: "amber", icon: Clock, text: `Réponse ${deadlineText(d).toLowerCase()} · ${o.title}`, action: () => openOffer(o.id) });
      if (o.students_count === 0) list.push({ id: `empty-${o.id}`, tone: "amber", icon: Users, text: `Sans étudiant · ${o.title}`, action: () => openOffer(o.id) });
    });
    return list.slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offers, pending]);

  const setStatus = (o, status) => api.put(`/university/resources/${o.id}`, { status })
    .then(() => { reloadAll(); setDone({ title: "Statut mis à jour", text: `La ressource « ${o.title} » est maintenant « ${LABELS.resStatus[status] || status} ».` }); })
    .catch((e) => notify(errMsg(e), "err"));
  const del = (o) => ask({
    title: "Supprimer cette ressource ?", text: "Les demandes associées seront aussi supprimées.", danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/university/resources/${o.id}`)
      .then(() => { closeOffer(); reloadAll(); setDone({ title: "Ressource supprimée", text: `« ${o.title} » et ses demandes associées ont été supprimées.` }); })
      .catch((e) => notify(errMsg(e), "err")),
  });
  const accept = (r) => ask({
    title: `Accepter la demande de ${r.company?.name} ?`,
    text: `Automatiquement : le partenariat est activé, les ${r.offer.students_count} étudiant(s) sont placés, des conventions en brouillon sont créées, et chacun est notifié.`,
    confirmLabel: "Accepter et lancer le processus",
    onYes: () => api.put(`/university/resources/requests/${r.id}`, { action: "accept" })
      .then((res) => { closeOffer(); setResult({ company: r.company?.name, ...res.data.summary }); reloadAll(); })
      .catch((e) => notify(errMsg(e), "err")),
  });
  const decline = (r) => ask({
    title: "Refuser cette demande ?", text: `${r.company?.name} sera informée.`, danger: true, confirmLabel: "Refuser",
    onYes: () => api.put(`/university/resources/requests/${r.id}`, { action: "decline" })
      .then(() => { reloadAll(); setDone({ title: "Demande refusée", text: `${r.company?.name} a été informée de votre décision.` }); })
      .catch((e) => notify(errMsg(e), "err")),
  });

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      <Header offers={offers} pending={pending} priorities={priorities} />

      <div>
        <Tabs value={tab} onChange={setTab} tabs={[
          { id: "needs", label: "Besoins des entreprises" },
          { id: "mine", label: "Mes ressources", count: offers.length || undefined },
          { id: "requests", label: "Demandes reçues", count: pending || undefined },
        ]} />

        <div className="mt-5">
          {tab === "needs" && <Needs canWrite={canWrite} offers={offers} onPropose={setPublish} />}
          {tab === "mine" && <MyResources offers={offers} loading={offersQ.loading} onOpen={openOffer} />}
          {tab === "requests" && <RequestsTab rows={requests} loading={reqsQ.loading} canWrite={canWrite} onAccept={accept} onDecline={decline} />}
        </div>
      </div>

      <OfferDrawer offer={focused} requests={focused ? requests.filter((r) => r.offer.id === focused.id) : []} canWrite={canWrite}
        onClose={closeOffer} onStatus={setStatus} onDelete={del} onAccept={accept} onDecline={decline}
        onOpenRequest={(id) => navigate(`/university/resources/requests/${id}`)} />

      <PublishResourceModal open={publish !== null} preset={publish || {}} onClose={() => setPublish(null)}
        onPublished={() => { reloadAll(); setSp({ tab: "mine" }); }} />

      <UniDone open={!!result} title="Collaboration lancée" text={result ? `Votre accord avec ${result.company} est enregistré.` : ""}
        onClose={() => setResult(null)} closeLabel="Terminer"
        primary={result?.convention_ids?.[0] ? { label: "Ouvrir la convention", onClick: () => navigate(`/conventions/${result.convention_ids[0]}`) } : undefined}>
        {result && (
          <ul className="space-y-2 rounded-2xl bg-white/50 p-4 text-[13px] text-[#0B3445] dark:bg-white/5 dark:text-white">
            <li>✓ {plural(result.students, "étudiant placé", "étudiants placés")}</li>
            <li>✓ {plural(result.conventions, "convention en brouillon créée", "conventions en brouillon créées")}</li>
            <li>✓ {result.partnership_created ? "Partenariat activé" : "Partenariat déjà actif"}</li>
          </ul>
        )}
      </UniDone>

      <SuccessModal open={!!done} title={done?.title} text={done?.text} onClose={() => setDone(null)} />
      {confirmNode}{toast}
    </div>
  );
}