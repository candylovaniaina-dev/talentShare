import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Photo, PhotoStack, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, fmt, plural, useJakartaFont,
  JAKARTA, GLASS, INSET, INK, SUB, MUTED, EYEBROW, PILL_PRIMARY, PILL_GHOST,
} from "./uniShared";

/* Emplacement : src/components/university/RequestsTab.jsx */

const ACCENT = { pending: "bg-amber-400", accepted: "bg-emerald-400", declined: "bg-slate-300", withdrawn: "bg-slate-300" };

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

const GroupLabel = ({ children, count }) => (
  <div className="flex items-center justify-between px-1 pt-1">
    <h4 className={EYEBROW}>{children}</h4>
    <span className={cx("text-[11px] font-bold", MUTED)}>{count}</span>
  </div>
);

export default function RequestsTab({ rows, loading, canWrite, onAccept, onDecline }) {
  useJakartaFont();
  const navigate = useNavigate();

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1)
      || new Date(b.created_at) - new Date(a.created_at)),
    [rows]
  );

  const pendingCount = sorted.filter((r) => r.status === "pending").length;
  const doneCount = sorted.length - pendingCount;

  if (loading && !rows.length) {
    return (
      <div className={cx("space-y-3", JAKARTA)}>
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-[26px] bg-white/60 dark:bg-white/5" />)}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={cx(INSET, "rounded-[26px] border border-dashed border-[#16B8B1]/35 px-6 py-14 text-center", JAKARTA)}>
        <p className={cx("text-[14.5px] font-extrabold", INK)}>Aucune demande reçue</p>
        <p className={cx("mx-auto mt-1 max-w-sm text-[12.5px] font-medium leading-5", MUTED)}>
          Quand une entreprise s'intéresse à l'une de vos ressources, sa demande apparaît ici.
        </p>
      </div>
    );
  }

  return (
    <div className={cx("space-y-3", JAKARTA)}>
      {sorted.map((r, i) => {
        const T = TYPE_STYLE[r.offer?.type] || TYPE_STYLE.autre;
        const [label, cls] = REQ_STATUS[r.status] || REQ_STATUS.declined;
        const open = () => navigate(`/university/resources/requests/${r.id}`);
        const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
        const isPending = r.status === "pending";
        const firstPending = isPending && i === 0;
        const firstDone = !isPending && pendingCount > 0 && i === pendingCount;

        return (
          <React.Fragment key={r.id}>
            {firstPending && <GroupLabel count={pendingCount}>À traiter</GroupLabel>}
            {firstDone && <div className="pt-2"><GroupLabel count={doneCount}>Déjà traitées</GroupLabel></div>}

            <article
              role="link"
              tabIndex={0}
              onClick={open}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open()}
              className={cx(GLASS, "group relative cursor-pointer overflow-hidden rounded-[26px] transition duration-200 hover:-translate-y-0.5 hover:ring-[#16B8B1]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]")}
            >
              <span className={cx("absolute inset-y-0 left-0 w-1.5", ACCENT[r.status] || "bg-slate-300")} />

              <div className="grid gap-4 p-5 pl-7 lg:grid-cols-[auto_1fr_auto] lg:items-center">
                {/* Étudiants — entreprise */}
                <div className="flex items-center gap-3">
                  <PhotoStack people={r.students} total={r.offer?.students_count} size={40} max={3} />
                  <span className="flex items-center" aria-hidden="true">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
                    <span className="h-px w-5 bg-gradient-to-r from-[#16B8B1] to-[#BBDFFF]" />
                  </span>
                  <Photo src={r.company?.logo_url} name={r.company?.name} size={48} round="rounded-2xl" className="ring-1 ring-white/90 dark:ring-white/10" />
                </div>

                <div className="min-w-0">
                  <p className={cx("text-[14px] font-extrabold", INK)}>
                    {r.company?.name} <span className={cx("font-medium", MUTED)}>souhaite accueillir</span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-bold text-[#0F9691] dark:text-[#5EE0DA]">{r.offer?.title}</p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <Chip className={T.chip}>{TYPE_LABEL[r.offer?.type]}</Chip>
                    <Chip className="bg-white/80 text-[#0B3445]/70 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                      {plural(r.offer?.students_count || 0, "étudiant", "étudiants")}
                    </Chip>
                    {r.start_date && (
                      <Chip className="bg-white/80 text-[#0B3445]/70 ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                        début souhaité le {fmt(r.start_date)}
                      </Chip>
                    )}
                    <span className={cx("ml-1 text-[11px] font-medium", MUTED)} title={fmt(r.created_at)}>reçue {ago(r.created_at)}</span>
                  </div>

                  {r.message && (
                    <p className={cx(INSET, "mt-3 line-clamp-2 rounded-2xl px-4 py-2.5 text-[12.5px] font-medium leading-relaxed", SUB)}>
                      « {r.message} »
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2.5 lg:items-end">
                  <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold ring-1", cls)}>{label}</span>

                  {isPending && canWrite && (
                    <div className="flex gap-2">
                      <button type="button" onClick={stop(() => onDecline(r))} className={PILL_GHOST}>Refuser</button>
                      <button type="button" onClick={stop(() => onAccept(r))} className={PILL_PRIMARY}>Accepter</button>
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
