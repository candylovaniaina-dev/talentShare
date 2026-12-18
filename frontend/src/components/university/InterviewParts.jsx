import React from "react";
import { cx } from "./uniShared";

/* src/components/university/InterviewParts.jsx
 * Briques communes (entreprise, université, étudiant) : pipeline, créneaux, historique daté. */

export const MODE_LABEL = { video: "Visio", onsite: "Présentiel", phone: "Téléphone" };
export const STEPS = ["Étude", "Entretien", "Retenu", "Confirmé"];

export const STATUS_LABEL = {
  pending: "En étude", retained: "Retenu", waitlisted: "Liste d'attente", refused: "Non retenu",
  info_requested: "Informations demandées", interview_requested: "Entretien demandé",
  confirmed: "Placement confirmé", unavailable: "Indisponible",  withdrawn: "Demande retirée",
};

export const badgeTone = (status) =>
  status === "confirmed" ? "bg-[#0B2235] text-white"
    : ["refused", "unavailable"].includes(status) ? "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
      : "bg-[#E4F7F5] text-[#0F7F7A] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]";

/* Les dates SQL "YYYY-MM-DD HH:MM:SS" sont rendues compatibles Safari */
export const toDate = (v) => new Date(String(v).replace(" ", "T"));
export const dayLong = (v) => toDate(v).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
export const hour = (v) => toDate(v).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const stamp = (v) => toDate(v).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

const INK = "text-[#0B2235] dark:text-white";
const MUTED = "text-[#66829A] dark:text-slate-400";

export function SectionTitle({ children }) {
  return <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#66829A] dark:text-slate-400">{children}</h3>;
}

export function Pipeline({ step }) {
  return (
    <ol className="flex">
      {STEPS.map((l, i) => (
        <li key={l} className="flex-1 text-center">
          <span className={cx("block h-1.5", i < step ? "bg-[#16B8B1]" : "bg-[#E2EFF2] dark:bg-white/10", i === 0 && "rounded-l-full", i === STEPS.length - 1 && "rounded-r-full")} />
          <span className={cx("mt-1.5 block text-[11px] font-semibold", i < step ? INK : "text-[#8AA3B5]")}>{l}</span>
        </li>
      ))}
    </ol>
  );
}

function where(x, showLink) {
  if (x.mode === "onsite") return x.location ? `Lieu : ${x.location}` : "Lieu à préciser";
  if (x.mode === "phone") return x.location ? `Appel au ${x.location}` : "Numéro à préciser";
  if (x.status === "booked") return showLink && x.meeting_url ? x.meeting_url : "Lien réservé aux participants";
  return "Lien de visio généré quand l'étudiant choisit ce créneau";
}

/* Liste de créneaux : date, heure de début et de fin, durée, mode, lieu ou lien, statut */
export function SlotList({ slots = [], showLink = false, renderAction }) {
  return (
    <ul className="space-y-2">
      {slots.map((x) => {
        const booked = x.status === "booked";
        const start = toDate(x.starts_at);
        const past = !booked && start < new Date();
        const dur = x.duration_minutes || 30;
        const end = new Date(start.getTime() + dur * 60000);
        return (
          <li key={x.id} className={cx("grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-4 rounded-xl border px-4 py-3",
            booked ? "border-[#16B8B1] bg-[#F2FBFA] dark:bg-[#16B8B1]/10" : "border-[#E1ECF2] bg-white dark:border-white/10 dark:bg-white/5", past && "opacity-60")}>
            <div className={cx("text-center", INK)}>
              <b className="block text-[20px] font-extrabold leading-none">{start.getDate()}</b>
              <span className={cx("text-[11px] font-semibold", MUTED)}>{start.toLocaleDateString("fr-FR", { month: "short" })}</span>
            </div>
            <div className="min-w-0">
              <p className={cx("text-[13px] font-bold capitalize", INK)}>{dayLong(x.starts_at)}</p>
              <p className={cx("text-[12px] font-medium", MUTED)}>
                {hour(x.starts_at)} à {end.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {dur} min · {MODE_LABEL[x.mode] || "Visio"}
              </p>
              <p className={cx("mt-0.5 truncate text-[11.5px]", MUTED)}>{where(x, showLink)}</p>
              {showLink && booked && x.mode === "video" && x.meeting_url && (
                <a href={x.meeting_url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block rounded-lg bg-[#0F9691] px-3 py-1.5 text-[12px] font-bold text-white transition hover:bg-[#0C7F7B]">
                  Rejoindre la visio
                </a>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold", booked ? "bg-[#16B8B1] text-white" : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300")}>
                {booked ? "Réservé" : past ? "Passé" : "Proposé"}
              </span>
              {renderAction?.(x)}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* Transforme un événement en { titre, détail, acteur } lisibles */
export function describe(h) {
  const raw = h.comment || "";
  if (h.kind === "interview") {
    const i = raw.indexOf(" : ");
    if (i > 0) {
      const head = raw.slice(0, i);
      return { title: head, detail: raw.slice(i + 3), actor: /^Créneaux/.test(head) ? "Entreprise" : /^Entretien confirmé/.test(head) ? "Étudiant" : null };
    }
    if (/^Entretien confirmé/.test(raw)) return { title: "Entretien confirmé", detail: raw.replace(/^Entretien confirmé( le)?\s*/, ""), actor: "Étudiant" };
    return { title: "Créneaux proposés", detail: raw, actor: "Entreprise" }; // anciens événements
  }
  if (h.to_status === "confirmed") return { title: "Placement confirmé", detail: "La convention tripartite a été créée.", actor: "Étudiant" };
  if (/^Disponibilité confirmée/.test(raw)) return { title: "Disponibilité confirmée", detail: null, actor: "Étudiant" };
  if (/^Étudiant non disponible/.test(raw)) return { title: "Étudiant indisponible", detail: null, actor: "Étudiant" };
  const byCompany = ["interview_requested", "retained", "refused", "waitlisted", "info_requested"].includes(h.to_status);
  return {
    title: STATUS_LABEL[h.to_status] || h.to_status || "Mise à jour",
    detail: raw || null,
    actor: byCompany ? "Entreprise" : h.to_status === "pending" && h.from_status === "info_requested" ? "Université" : null,
  };
}

/* Historique : date et heure à gauche, action et détail à droite */
export function HistoryTimeline({ events = [], nameOf, showName = false, className }) {
  if (!events.length) return <p className={cx("text-[12.5px]", MUTED)}>Aucun événement pour le moment.</p>;
  return (
    <ol className={className}>
      {events.map((h, i) => {
        const v = describe(h);
        const last = i === events.length - 1;
        return (
          <li key={i} className="grid grid-cols-[78px_minmax(0,1fr)] gap-4">
            <div className="pt-0.5 text-right">
              <p className={cx("text-[12px] font-bold", INK)}>{stamp(h.created_at)}</p>
              <p className={cx("text-[11px]", MUTED)}>{hour(h.created_at)}</p>
            </div>
            <div className={cx("relative border-l-2 pl-4", last ? "border-transparent" : "border-[#DCEAF2] dark:border-white/10", !last && "pb-5")}>
              <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-[#16B8B1]" />
              {v.actor && <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#0F9691] dark:text-[#5EE0DA]">{v.actor}</p>}
              <p className={cx("text-[13px] font-bold leading-snug", INK)}>{v.title}</p>
              {v.detail && <p className={cx("mt-0.5 text-[12px] font-medium leading-5", MUTED)}>{v.detail}</p>}
              {showName && nameOf && <p className={cx("mt-0.5 text-[11.5px] font-semibold", MUTED)}>{nameOf(h.student_id)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}