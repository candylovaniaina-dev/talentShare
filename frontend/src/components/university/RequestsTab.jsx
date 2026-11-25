import React, { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Photo, PhotoStack, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, fmt, plural } from "./uniShared";

/* Emplacement : src/components/university/RequestsTab.jsx */

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}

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
  <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-medium", className)}>{children}</span>
);

const GroupLabel = ({ children, count }) => (
  <div className="flex items-baseline justify-between px-1 pt-1">
    <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{children}</h4>
    <span className="text-[11px] text-slate-400">{count}</span>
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
      <div className="space-y-3 font-['Plus_Jakarta_Sans',sans-serif]">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />)}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center font-['Plus_Jakarta_Sans',sans-serif] dark:border-white/15 dark:bg-white/[0.03]">
        <p className="text-[14px] font-medium text-[#0B1F33] dark:text-white">Aucune demande reçue</p>
        <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-5 text-slate-400">
          Quand une entreprise s'intéresse à l'une de vos ressources, sa demande apparaît ici.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 font-['Plus_Jakarta_Sans',sans-serif]">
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
              className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:shadow-[0_18px_40px_-24px_rgba(11,31,51,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:border-white/10 dark:bg-[#0F2A40]"
            >
              <span className={cx("absolute inset-y-0 left-0 w-1", ACCENT[r.status] || "bg-slate-300")} />

              <div className="grid gap-4 p-5 pl-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
                {/* Étudiants — entreprise */}
                <div className="flex items-center gap-3">
                  <PhotoStack people={r.students} total={r.offer?.students_count} size={40} max={3} />
                  <span className="flex items-center" aria-hidden="true">
                    <span className="h-1 w-1 rounded-full bg-[#16B8B1]" />
                    <span className="h-px w-5 bg-gradient-to-r from-[#16B8B1] to-slate-200 dark:to-white/20" />
                  </span>
                  <Photo src={r.company?.logo_url} name={r.company?.name} size={48} round="rounded-xl" className="ring-1 ring-slate-200 dark:ring-white/10" />
                </div>

                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0B1F33] dark:text-white">
                    {r.company?.name} <span className="font-normal text-slate-400">souhaite accueillir</span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-medium text-[#0F9691]">{r.offer?.title}</p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <Chip className={T.chip}>{TYPE_LABEL[r.offer?.type]}</Chip>
                    <Chip className="bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                      {plural(r.offer?.students_count || 0, "étudiant", "étudiants")}
                    </Chip>
                    {r.start_date && (
                      <Chip className="bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                        début souhaité le {fmt(r.start_date)}
                      </Chip>
                    )}
                    <span className="ml-1 text-[11px] text-slate-400" title={fmt(r.created_at)}>reçue {ago(r.created_at)}</span>
                  </div>

                  {r.message && (
                    <p className="mt-3 line-clamp-2 rounded-xl bg-slate-50 px-4 py-2.5 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                      « {r.message} »
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2.5 lg:items-end">
                  <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-medium ring-1", cls)}>{label}</span>

                  {isPending && canWrite && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={stop(() => onDecline(r))}
                        className="rounded-full border border-slate-200 px-3.5 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                      >
                        Refuser
                      </button>
                      <button
                        type="button"
                        onClick={stop(() => onAccept(r))}
                        className="rounded-full bg-[#16B8B1] px-3.5 py-1.5 text-[12px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white"
                      >
                        Accepter
                      </button>
                    </div>
                  )}

                  <span className="text-[12px] font-medium text-[#0F9691] transition group-hover:underline">Voir le détail</span>
                </div>
              </div>
            </article>
          </React.Fragment>
        );
      })}
    </div>
  );
}