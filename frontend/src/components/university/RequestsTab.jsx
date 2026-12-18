import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Inbox, Layers } from "lucide-react";
import {
  Photo, PhotoStack, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, fmt, plural, useJakartaFont, JAKARTA,
} from "./uniShared";

/* Emplacement : src/components/university/RequestsTab.jsx
 * Onglet « Demandes reçues » : synthèse par statut (filtre), demandes à traiter en premier,
 * cartes blanches avec l'entreprise, la ressource, les profils demandés, la date et les actions.
 * Props inchangées : rows, loading, canWrite, onAccept, onDecline (+ onBrowse optionnel). */

const CARD = "rounded-2xl border border-[#DCEAF2] bg-white shadow-[0_10px_30px_-22px_rgba(22,50,79,0.35)] dark:border-white/10 dark:bg-white/[0.05]";
const ACCENT = { pending: "bg-amber-400", accepted: "bg-[#16B8B1]", declined: "bg-[#B8C7D4]", withdrawn: "bg-[#B8C7D4]" };
const DOT = { pending: "bg-amber-400", accepted: "bg-[#16B8B1]", declined: "bg-[#B8C7D4]", withdrawn: "bg-[#B8C7D4]" };

/* « il y a 3 h », « il y a 2 j »… calculé automatiquement */
function ago(value) {
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return "";
  const min = Math.floor(diff / 60000);
  if (min < 60) return `il y a ${Math.max(min, 1)} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `il y a ${d} j`;
  return `le ${fmt(value)}`;
}

const Chip = ({ children, className = "" }) => (
  <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold", className)}>{children}</span>
);
const NEUTRAL = "bg-[#F1F8FC] text-[#36536B] dark:bg-white/10 dark:text-slate-300";

const GroupLabel = ({ children, count }) => (
  <div className="flex items-center justify-between px-1 pt-1">
    <h4 className="text-[11px] font-extrabold uppercase tracking-wide text-[#0F9691] dark:text-[#5EE0DA]">{children}</h4>
    <span className="text-[11px] font-bold text-[#7890A8]">{count}</span>
  </div>
);

const BTN_MAIN = "inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] px-4 py-1.5 text-[12px] font-extrabold text-[#0B2235] shadow-[0_8px_18px_-10px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-[.98]";
const BTN_GHOST = "inline-flex items-center justify-center rounded-full border border-[#DCEAF2] bg-white px-4 py-1.5 text-[12px] font-bold text-[#0B2235] transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] active:scale-[.98] dark:border-white/10 dark:bg-white/10 dark:text-white";

export default function RequestsTab({ rows, loading, canWrite, onAccept, onDecline, onBrowse }) {
  useJakartaFont();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1)
      || new Date(b.created_at) - new Date(a.created_at)),
    [rows]
  );

  const counts = useMemo(() => {
    const c = { all: rows.length };
    rows.forEach((r) => { c[r.status] = (c[r.status] || 0) + 1; });
    return c;
  }, [rows]);

  const visible = filter === "all" ? sorted : sorted.filter((r) => r.status === filter);
  const pendingCount = visible.filter((r) => r.status === "pending").length;
  const doneCount = visible.length - pendingCount;

  if (loading && !rows.length) {
    return (
      <div role="status" aria-label="Chargement" className={cx("space-y-3", JAKARTA)}>
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#16324F]/[0.06] dark:bg-white/5" />)}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={cx(CARD, "flex flex-col items-center gap-3 px-6 py-8 text-center", JAKARTA)}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D9F5F3] text-[#0F9691]"><Inbox size={22} /></span>
        <div>
          <p className="text-[14.5px] font-extrabold text-[#0B2235] dark:text-white">Aucune demande reçue</p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] font-medium leading-5 text-[#7890A8]">
            Quand une entreprise s'intéresse à l'une de vos ressources, sa demande apparaît ici : vous pourrez l'accepter ou la refuser en un clic.
          </p>
        </div>
        {onBrowse && <button type="button" onClick={onBrowse} className={cx(BTN_GHOST, "gap-2")}><Layers size={13} />Voir mes ressources</button>}
      </div>
    );
  }

  const pills = [["all", "Toutes"], ...Object.entries(REQ_STATUS).filter(([id]) => counts[id]).map(([id, v]) => [id, v[0]])];

  return (
    <div className={cx("space-y-3", JAKARTA)}>
      {/* Synthèse par statut : uniquement les statuts présents */}
      <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {pills.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id}
            className={cx("inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]",
              filter === id ? "border-[#16B8B1] bg-[#D9F5F3] text-[#0F9691]" : "border-[#DCEAF2] bg-white text-[#36536B] hover:border-[#16B8B1]/50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300")}>
            {id !== "all" && <span className={cx("h-2 w-2 rounded-full", DOT[id])} />}{label}
            <span className={cx("min-w-[18px] rounded-full px-1.5 text-center text-[10.5px] font-extrabold", filter === id ? "bg-white/70" : "bg-[#16324F]/[0.06] dark:bg-white/10")}>{counts[id]}</span>
          </button>
        ))}
      </div>

      {visible.map((r, i) => {
        const T = TYPE_STYLE[r.offer?.type] || TYPE_STYLE.autre;
        const [label, cls] = REQ_STATUS[r.status] || REQ_STATUS.declined;
        const open = () => navigate(`/university/resources/requests/${r.id}`);
        const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
        const isPending = r.status === "pending";
        const firstPending = isPending && i === 0;
        const firstDone = !isPending && pendingCount > 0 && i === pendingCount;
        const profiles = r.offer?.students_count || 0;

        return (
          <React.Fragment key={r.id}>
            {firstPending && <GroupLabel count={pendingCount}>À traiter</GroupLabel>}
            {firstDone && <div className="pt-2"><GroupLabel count={doneCount}>Déjà traitées</GroupLabel></div>}

            <article role="link" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open()}
              className={cx(CARD, "group relative cursor-pointer overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-[0_18px_36px_-22px_rgba(22,50,79,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]")}>
              <span className={cx("absolute inset-y-0 left-0 w-1", ACCENT[r.status] || "bg-[#B8C7D4]")} />

              <div className="grid gap-4 p-5 pl-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
                {/* Étudiants proposés — entreprise */}
                <div className="flex items-center gap-3">
                  <PhotoStack people={r.students} total={profiles} size={38} max={3} />
                  <span className="flex items-center" aria-hidden="true">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
                    <span className="h-px w-5 bg-gradient-to-r from-[#16B8B1] to-[#BBDFFF]" />
                  </span>
                  <Photo src={r.company?.logo_url} name={r.company?.name} size={46} round="rounded-xl" className="ring-1 ring-[#DCEAF2] dark:ring-white/10" />
                </div>

                <div className="min-w-0">
                  <p className="text-[14px] font-extrabold text-[#0B2235] dark:text-white">
                    {r.company?.name} <span className="font-medium text-[#7890A8]">souhaite accueillir</span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-bold text-[#0F9691] dark:text-[#5EE0DA]">{r.offer?.title}</p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <Chip className={T.chip}>{TYPE_LABEL[r.offer?.type] || "Ressource"}</Chip>
                    <Chip className={NEUTRAL}>{plural(profiles, "profil demandé", "profils demandés")}</Chip>
                    {r.start_date && <Chip className={NEUTRAL}>début souhaité le {fmt(r.start_date)}</Chip>}
                    <span className="ml-1 text-[11px] font-medium text-[#7890A8]" title={fmt(r.created_at)}>reçue {ago(r.created_at)}</span>
                  </div>

                  {r.message && (
                    <p className="mt-3 line-clamp-2 rounded-xl bg-[#F1F8FC] px-4 py-2.5 text-[12.5px] font-medium leading-relaxed text-[#36536B] dark:bg-white/5 dark:text-slate-300">
                      « {r.message} »
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2.5 lg:items-end">
                  <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold ring-1", cls)}>{label}</span>
                  {isPending && canWrite && (
                    <div className="flex gap-2">
                      <button type="button" onClick={stop(() => onDecline(r))} className={BTN_GHOST}>Refuser</button>
                      <button type="button" onClick={stop(() => onAccept(r))} className={BTN_MAIN}>Accepter</button>
                    </div>
                  )}
                  <span className="text-[12px] font-bold text-[#0F9691] transition group-hover:underline dark:text-[#5EE0DA]">Voir le détail</span>
                </div>
              </div>
            </article>
          </React.Fragment>
        );
      })}
    </div>
  );
}