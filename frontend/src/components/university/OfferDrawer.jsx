import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { Photo, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, daysLeft, deadlineText, fmt, plural } from "./uniShared";

/* Emplacement : src/components/university/OfferDrawer.jsx
 * Détail d'une ressource publiée : panneau collé au bord droit, pleine hauteur. */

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

const STATUS = {
  published: ["Publiée", "bg-emerald-400", "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"],
  filled: ["Pourvue", "bg-sky-400", "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"],
  closed: ["Clôturée", "bg-slate-400", "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"],
};

const Section = ({ title, aside, children }) => (
  <section className="rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
    <header className="mb-3 flex items-center justify-between gap-3">
      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{title}</h4>
      {aside}
    </header>
    {children}
  </section>
);

export default function OfferDrawer({
  offer, requests = [], canWrite, onClose, onStatus, onDelete, onAccept, onDecline, onOpenRequest,
}) {
  useJakartaFont();
  const [allStudents, setAllStudents] = useState(false);

  useEffect(() => {
    if (!offer) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [offer, onClose]);

  useEffect(() => setAllStudents(false), [offer?.id]);

  // Demandes en attente d'abord, puis les plus récentes
  const sortedRequests = useMemo(
    () =>
      [...requests].sort((a, b) => {
        const pa = a.status === "pending" ? 0 : 1;
        const pb = b.status === "pending" ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }),
    [requests]
  );

  if (!offer) return null;

  const T = TYPE_STYLE[offer.type] || TYPE_STYLE.autre;
  const [statusLabel, statusDot, statusPill] = STATUS[offer.status] || ["—", "bg-slate-400", STATUS.closed[2]];
  const pending = requests.filter((r) => r.status === "pending").length;
  const dl = daysLeft(offer.deadline);
  const students = offer.students || [];
  const skills = offer.skills || [];
  const shownStudents = allStudents ? students : students.slice(0, 4);

  const banner =
    offer.status === "filled" ? ["bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", "Cette ressource est pourvue : la collaboration est lancée."]
    : offer.status === "closed" ? ["bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300", "Cette ressource est clôturée et n'est plus visible des entreprises."]
    : pending > 0 ? ["bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", `${plural(pending, "demande attend", "demandes attendent")} votre réponse.`]
    : dl !== null && dl < 0 ? ["bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300", "Le délai de réponse est dépassé. Vous pouvez la clôturer ou la republier."]
    : ["bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300", "Ressource en ligne : les entreprises peuvent s'y intéresser."];

  const facts = [
    ["Étudiants proposés", plural(students.length, "étudiant", "étudiants")],
    ["Durée", offer.duration_months ? `${offer.duration_months} mois` : "Non précisée"],
    ["Début possible", offer.available_from ? fmt(offer.available_from) : "Immédiat"],
    ["Réponse avant le", offer.deadline ? `${fmt(offer.deadline)} · ${deadlineText(dl).toLowerCase()}` : "Pas de limite"],
    ["Visible par", offer.target_company?.name || "Toutes les entreprises"],
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[9000] flex justify-end bg-[#06141F]/55 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-[3px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={offer.title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[580px] flex-col overflow-hidden border-l border-white/10 bg-[#F6F9FC] shadow-2xl dark:bg-[#0D192D]"
      >
        {/* Filet de couleur du type */}
        <div className={cx("h-1 shrink-0 bg-gradient-to-r", T.band)} />

        <header className="shrink-0 border-b border-slate-200/70 bg-white px-6 py-5 dark:border-white/10 dark:bg-[#0D192D]">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#0F9691]">
                {TYPE_LABEL[offer.type] || "Ressource"}
              </p>
              <h2 className="mt-1.5 text-[19px] font-semibold leading-snug text-[#0B1F33] dark:text-white">{offer.title}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-400">
                <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium", statusPill)}>
                  <span className={cx("h-1.5 w-1.5 rounded-full", statusDot)} />
                  {statusLabel}
                </span>
                <span>Publiée le {fmt(offer.created_at)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <p className={cx("rounded-xl px-4 py-3 text-[12.5px] font-medium leading-relaxed", banner[0])}>{banner[1]}</p>

          <Section title="Informations clés">
            <dl className="divide-y divide-slate-100 dark:divide-white/5">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-[12px] text-slate-400">{k}</dt>
                  <dd className="text-right text-[13px] font-medium text-[#0B1F33] dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {offer.description && (
            <Section title="Présentation">
              <p className="whitespace-pre-line text-[13.5px] leading-7 text-slate-600 dark:text-slate-300">{offer.description}</p>
            </Section>
          )}

          {skills.length > 0 && (
            <Section title="Compétences réunies" aside={<span className="text-[11px] text-slate-400">{skills.length}</span>}>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span key={s} className={cx("rounded-full px-3 py-1 text-[12px] font-medium", T.chip)}>{s}</span>
                ))}
              </div>
            </Section>
          )}

          <Section
            title="Les étudiants"
            aside={
              students.length > 4 && (
                <button
                  type="button"
                  onClick={() => setAllStudents((v) => !v)}
                  className="text-[11px] font-medium text-[#0F9691] hover:underline"
                >
                  {allStudents ? "Voir moins" : `Voir tout (${students.length})`}
                </button>
              )
            }
          >
            {students.length === 0 ? (
              <p className="py-3 text-center text-[12.5px] text-slate-400">Aucun étudiant associé.</p>
            ) : (
              <ul className="space-y-2">
                {shownStudents.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/60 dark:bg-white/5 dark:ring-white/10"
                  >
                    <Photo src={s.avatar_url} name={s.name} size={44} round="rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{s.name}</p>
                      <p className="truncate text-[11.5px] text-slate-400">{[s.program, s.level].filter(Boolean).join(" · ") || "—"}</p>
                      {s.skills?.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {s.skills.slice(0, 3).map((k) => (
                            <span key={k} className="rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#0F9691] ring-1 ring-slate-200 dark:bg-white/10 dark:ring-white/10">
                              {k}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 text-[12px] font-medium text-[#0F9691]">
                      {s.user_id && <Link to={`/talents/${s.user_id}`} className="hover:underline">Profil</Link>}
                      {s.portfolio_slug && (
                        <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="hover:underline">
                          Portfolio
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            title="Demandes des entreprises"
            aside={pending > 0 && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">{pending} en attente</span>}
          >
            {sortedRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-5 py-7 text-center dark:border-white/10">
                <p className="text-[13px] font-medium text-[#0B1F33] dark:text-white">Aucune demande pour l'instant</p>
                <p className="mx-auto mt-1 max-w-[260px] text-[12px] leading-5 text-slate-400">
                  Les entreprises concernées ont été notifiées. Leurs demandes apparaîtront ici.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {sortedRequests.map((r) => {
                  const [label, cls] = REQ_STATUS[r.status] || REQ_STATUS.declined;
                  return (
                    <li key={r.id} className="rounded-xl p-3.5 ring-1 ring-slate-200 dark:ring-white/10">
                      <div className="flex items-center gap-3">
                        <Photo src={r.company?.logo_url} name={r.company?.name} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{r.company?.name}</p>
                          <p className="text-[11.5px] text-slate-400">
                            Reçue le {fmt(r.created_at)}
                            {r.start_date && ` · début le ${fmt(r.start_date)}`}
                          </p>
                        </div>
                        <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-medium ring-1", cls)}>{label}</span>
                      </div>

                      {r.message && (
                        <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                          « {r.message} »
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenRequest(r.id)}
                          className="text-[12px] font-medium text-[#0F9691] hover:underline"
                        >
                          Voir le détail
                        </button>
                        {r.status === "pending" && canWrite && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => onDecline(r)}
                              className="rounded-full border border-slate-200 px-3.5 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                            >
                              Refuser
                            </button>
                            <button
                              type="button"
                              onClick={() => onAccept(r)}
                              className="rounded-full bg-[#16B8B1] px-3.5 py-1.5 text-[12px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white"
                            >
                              Accepter
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        </div>

        {canWrite && (
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#0D192D]">
            <button
              type="button"
              onClick={() => onDelete(offer)}
              className="rounded-full px-4 py-2 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-400/10"
            >
              Supprimer
            </button>
            {offer.status !== "filled" && (
              <button
                type="button"
                onClick={() => onStatus(offer, offer.status === "published" ? "closed" : "published")}
                className="rounded-full border border-slate-200 px-4 py-2 text-[12.5px] font-medium text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:text-slate-200"
              >
                {offer.status === "published" ? "Clôturer la ressource" : "Republier"}
              </button>
            )}
          </footer>
        )}
      </aside>
    </div>,
    document.body
  );
}