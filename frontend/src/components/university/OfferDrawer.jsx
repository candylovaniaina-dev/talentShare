import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CalendarDays, Clock, Globe2, Hourglass, Users, X } from "lucide-react";
import {
  Photo, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, daysLeft, deadlineText, fmt, plural, useJakartaFont,
  JAKARTA, INSET, PANEL, INK, SUB, MUTED, EYEBROW, PILL_PRIMARY, PILL_GHOST, PILL_DANGER,
} from "./uniShared";

/* Emplacement : src/components/university/OfferDrawer.jsx
 * Fiche d'une ressource : en-tête pastel, chiffres clés, informations, filières, étudiants et demandes. */

const STATUS = {
  draft: ["Brouillon", "bg-slate-400", "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"],
  published: ["Publiée", "bg-[#16B8B1]", "bg-[#D9F5F3] text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]"],
  suspended: ["Suspendue", "bg-amber-400", "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"],
  filled: ["Pourvue", "bg-[#4A91D9]", "bg-[#EAF5FC] text-[#235A8F] dark:bg-[#4A91D9]/15 dark:text-[#A9CFF5]"],
  expired: ["Expirée", "bg-rose-400", "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300"],
  closed: ["Clôturée", "bg-slate-400", "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"],
};

const TILE = [
  "from-[#BBDFFF] to-[#7FB8F0] text-[#1F4E8C]",
  "from-[#E4DCFF] to-[#B8A8F5] text-[#4B36A8]",
  "from-[#B8F2EA] to-[#5EE0DA] text-[#0B6F6B]",
  "from-[#FFE3A3] to-[#F5B95C] text-[#8A5A0B]",
];

/* Nettoie la description auto-générée pour éviter les répétitions */
const cleanDescription = (raw = "") => {
  const txt = raw.trim();
  if (!/étudiant.*est proposé|profils ont été vérifiés|portfolio est joint/i.test(txt)) return txt;
  return txt
    .replace(/^\d+\s+étudiant(?:\(e\))?s?\s+est proposé[^.]*\.\s*/i, "")
    .replace(/Disponible à partir du[^.]*\.\s*/i, "")
    .replace(/Son portfolio est joint[^.]*\.\s*/i, "")
    .replace(/Tous les profils ont été vérifiés[^.]*\.?/i, "")
    .trim();
};

const Section = ({ title, aside, children }) => (
  <section className={cx(INSET, "rounded-[22px] p-4")}>
    <header className="mb-3 flex items-center justify-between gap-3">
      <h4 className={EYEBROW}>{title}</h4>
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
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [offer, onClose]);

  useEffect(() => setAllStudents(false), [offer?.id]);

  const sortedRequests = useMemo(
    () => [...requests].sort((a, b) => {
      const pa = a.status === "pending" ? 0 : 1;
      const pb = b.status === "pending" ? 0 : 1;
      return pa !== pb ? pa - pb : new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }),
    [requests]
  );

  const students = offer?.students || [];
  const programs = useMemo(() => {
    const m = {};
    students.forEach((s) => { const k = s.program || "Sans filière"; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [students]);

  if (!offer) return null;

  const T = TYPE_STYLE[offer.type] || TYPE_STYLE.autre;
  const TypeIcon = T.icon;
  const [statusLabel, statusDot, statusPill] = STATUS[offer.status] || ["—", "bg-slate-400", STATUS.closed[2]];
  const pending = requests.filter((r) => r.status === "pending").length;
  const dl = daysLeft(offer.deadline);
  const skills = offer.skills || [];
  const shownStudents = allStudents ? students : students.slice(0, 4);

  /* Titre propre sans répéter le nom :
     "Étudiant en Communication et management, L3" (ou "X étudiants en ...") */
  const first = students[0];
  const text = `${offer.title || ""} ${offer.description || ""}`;
  const parsedLevel = text.match(/\b([LM][1-3])\b/)?.[1];
  const programName = first?.program || first?.program_name || "";
  const level = first?.level || parsedLevel || "";
  const formation = [programName, level].filter(Boolean).join(", ");
  const title = formation
    ? `${students.length > 1 ? `${students.length} étudiants` : "Étudiant"} en ${formation}`
    : offer.title;

  /* Nettoyage de la présentation */
  const rawDesc = (offer.description || "").trim();
  const isAutoDesc = /étudiant.*est proposé|profils ont été vérifiés|portfolio est joint/i.test(rawDesc);
  const cleanDesc = isAutoDesc
    ? rawDesc
        .replace(/^\d+\s+étudiant(?:\(e\))?s?\s+est proposé[^.]*\.\s*/i, "")
        .replace(/Disponible à partir du[^.]*\.\s*/i, "")
        .replace(/Son portfolio est joint[^.]*\.\s*/i, "")
        .replace(/Tous les profils ont été vérifiés[^.]*\.?/i, "")
        .trim()
    : rawDesc;

  const banner =
    offer.status === "filled" ? ["bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", "Cette ressource est pourvue : la collaboration est lancée."]
    : offer.status === "closed" ? ["bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300", "Cette ressource est clôturée et n'est plus visible des entreprises."]
    : offer.status === "suspended" ? ["bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", "Cette ressource est suspendue et n'est plus visible des entreprises."]
    : offer.status === "expired" ? ["bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300", "Cette ressource est expirée et n'est plus visible des entreprises."]
    : offer.status === "draft" ? ["bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300", "Cette ressource est en brouillon : elle n'est pas encore visible."]
    : pending > 0 ? ["bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", `${plural(pending, "demande attend", "demandes attendent")} votre réponse.`]
    : dl !== null && dl < 0 ? ["bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300", "Le délai de réponse est dépassé. Vous pouvez la clôturer ou la republier."]
    : ["bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]", "Ressource en ligne : les entreprises peuvent s'y intéresser."];

  const kpis = [
    [Users, "Étudiants", students.length || "—"],
    [Clock, "Durée", offer.duration_months ? `${offer.duration_months} mois` : (text.match(/(\d+)\s*mois/i)?.[1] ? `${text.match(/(\d+)\s*mois/i)[1]} mois` : "—")],
    [CalendarDays, "Début possible", offer.available_from ? fmt(offer.available_from, { day: "numeric", month: "short" }) : "Immédiat"],
    [Hourglass, "Réponse", offer.deadline ? deadlineText(dl) : "Sans limite"],
  ];

  const facts = [
    ["Type de collaboration", TYPE_LABEL[offer.type] || "Ressource"],
    ["Visible par", offer.target_company?.name || "Toutes les entreprises"],
    ["Date limite de réponse", offer.deadline ? fmt(offer.deadline) : "Pas de limite"],
    ["Demandes reçues", `${requests.length}${pending ? ` · ${pending} en attente` : ""}`],
    ["Publiée le", fmt(offer.created_at)],
    ["Compétences réunies", skills.length ? plural(skills.length, "compétence", "compétences") : "Non précisées"],
  ];

  return createPortal(
    <div className={cx("fixed inset-0 z-[9000] flex justify-end bg-[#0B2235]/35 backdrop-blur-md", JAKARTA)} onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={cx(PANEL, JAKARTA, "flex h-full w-full max-w-[600px] flex-col overflow-hidden shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] sm:rounded-l-[32px]")}>

        <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#CFF3F0] via-[#DDEBFF] to-[#E6E0FF] px-6 pb-5 pt-6">
          <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <span className={cx("flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md", T.band.includes("EAF5FC") ? "from-[#7FB8F0] to-[#4A91D9]" : "from-[#35E0D6] to-[#0F9691]")}>
              <TypeIcon size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={EYEBROW}>Partage de ressource · {TYPE_LABEL[offer.type] || "Ressource"}</p>
              <h2 className={cx("mt-1 text-[19px] font-extrabold leading-snug tracking-tight", INK)}>{title}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] font-semibold text-[#16324F]/70">
                <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold", statusPill)}>
                  <span className={cx("h-1.5 w-1.5 rounded-full", statusDot)} />{statusLabel}
                </span>
                <span className="inline-flex items-center gap-1"><Globe2 size={12} />{offer.target_company?.name || "Toutes les entreprises"}</span>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#0B2235] transition hover:bg-white">
              <X size={17} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {kpis.map(([Icon, label, value], i) => (
              <div key={label} className={cx(INSET, "rounded-2xl p-3")}>
                <span className={cx("flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br", TILE[i])}><Icon size={15} /></span>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#7890A8]">{label}</p>
                <p className={cx("truncate text-[14px] font-extrabold", INK)}>{value}</p>
              </div>
            ))}
          </div>

          <p className={cx("rounded-2xl px-4 py-3 text-[12.5px] font-bold leading-relaxed", banner[0])}>{banner[1]}</p>

          {cleanDesc && (
            <Section title="Présentation">
              <p className={cx("whitespace-pre-line text-[13.5px] font-medium leading-7", SUB)}>{cleanDesc}</p>
            </Section>
          )}

          <Section title="Informations clés">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className={cx("text-[11px] font-semibold", MUTED)}>{k}</dt>
                  <dd className={cx("text-[13px] font-bold", INK)}>{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {(skills.length > 0 || programs.length > 0) && (
            <Section title="Profils et compétences">
              {programs.length > 0 && (
                <div className="mb-3 space-y-1.5">
                  {programs.map(([name, n]) => (
                    <div key={name} className="flex items-center gap-2 text-[12px] font-semibold">
                      <span className="w-40 shrink-0 truncate text-[#16324F] dark:text-slate-200">{name}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#DCEAF2] dark:bg-white/10">
                        <span className="block h-full rounded-full bg-gradient-to-r from-[#65E2CB] to-[#16B8B1]" style={{ width: `${(n / students.length) * 100}%` }} />
                      </span>
                      <span className="w-4 text-right font-bold">{n}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => <span key={s} className={cx("rounded-full px-3 py-1 text-[12px] font-bold", T.chip)}>{s}</span>)}
              </div>
            </Section>
          )}

          <Section title="Les étudiants proposés" aside={students.length > 4 && (
            <button type="button" onClick={() => setAllStudents((v) => !v)} className="text-[11px] font-bold text-[#0F9691] hover:underline">
              {allStudents ? "Voir moins" : `Voir tout (${students.length})`}
            </button>
          )}>
            {students.length === 0 ? <p className={cx("py-3 text-center text-[12.5px] font-medium", MUTED)}>Aucun étudiant associé.</p> : (
              <ul className="space-y-2">
                {shownStudents.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-[#DCEAF2] dark:bg-white/5 dark:ring-white/10">
                    <Photo src={s.avatar_url} name={s.name} size={46} round="rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className={cx("truncate text-[13px] font-extrabold", INK)}>{s.name}</p>
                      <p className={cx("truncate text-[11.5px] font-semibold", MUTED)}>{[s.program, s.level].filter(Boolean).join(" · ") || "—"}</p>
                      {s.skills?.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {s.skills.slice(0, 3).map((k) => <span key={k} className="rounded-full bg-[#16B8B1]/10 px-2 py-0.5 text-[10.5px] font-bold text-[#0F9691]">{k}</span>)}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 text-[12px] font-bold text-[#0F9691]">
                      {s.user_id && <Link to={`/talents/${s.user_id}`} className="hover:underline">Profil</Link>}
                      {s.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="hover:underline">Portfolio</a>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Demandes des entreprises" aside={pending > 0 && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-700">{pending} en attente</span>
          )}>
            {sortedRequests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#16B8B1]/35 px-5 py-7 text-center">
                <p className={cx("text-[13px] font-extrabold", INK)}>Aucune demande pour l'instant</p>
                <p className={cx("mx-auto mt-1 max-w-[260px] text-[12px] font-medium leading-5", MUTED)}>Les entreprises concernées ont été notifiées. Leurs demandes apparaîtront ici.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {sortedRequests.map((r) => {
                  const [label, cls] = REQ_STATUS[r.status] || REQ_STATUS.declined;
                  return (
                    <li key={r.id} className="rounded-2xl bg-white/80 p-3.5 ring-1 ring-[#DCEAF2] dark:bg-white/5 dark:ring-white/10">
                      <div className="flex items-center gap-3">
                        <Photo src={r.company?.logo_url} name={r.company?.name} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className={cx("truncate text-[13px] font-extrabold", INK)}>{r.company?.name}</p>
                          <p className={cx("text-[11.5px] font-medium", MUTED)}>
                            Reçue le {fmt(r.created_at)}{r.start_date && ` · début le ${fmt(r.start_date)}`}
                          </p>
                        </div>
                        <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold ring-1", cls)}>{label}</span>
                      </div>
                      {r.message && <p className={cx("mt-2.5 rounded-xl bg-[#F1F8FC] px-3 py-2 text-[12.5px] font-medium leading-relaxed dark:bg-white/5", SUB)}>« {r.message} »</p>}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <button type="button" onClick={() => onOpenRequest(r.id)} className="text-[12px] font-bold text-[#0F9691] hover:underline">
                          Voir le détail et répondre étudiant par étudiant
                        </button>
                        {r.status === "pending" && canWrite && (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => onDecline(r)} className={PILL_GHOST}>Refuser</button>
                            <button type="button" onClick={() => onAccept(r)} className={PILL_PRIMARY}>Accepter</button>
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
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#DCEAF2] px-5 py-3.5 dark:border-white/10">
            <button type="button" onClick={() => onDelete(offer)} className={PILL_DANGER}>Supprimer</button>
            {["published", "closed"].includes(offer.status) && (
              <button type="button" onClick={() => onStatus(offer, offer.status === "published" ? "closed" : "published")} className={PILL_GHOST}>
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