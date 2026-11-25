import React, { useEffect, useMemo, useState } from "react";
import { X, Loader2 } from "lucide-react";
import api from "../services/api";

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

// ✅ Dictionnaire pour traduire les types d'offres
const OFFER_TYPES = {
  internship: "Stage",
  apprenticeship: "Alternance",
  fixed_term: "CDD",
  permanent: "Recrutement permanent",
  first_job: "Recrutement permanent",
  junior_mission: "Mission junior",
  freelance: "Freelance",
  student_project: "Projet étudiant",
};

const STATUS_META = {
  sent:        { label: "Envoyée",         style: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",  dot: "bg-slate-400",  step: 1 },
  viewed:      { label: "Consultée",       style: "bg-blue-50 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400",     dot: "bg-blue-500",   step: 2 },
  shortlisted: { label: "Présélectionnée", style: "bg-violet-50 text-violet-800 dark:bg-violet-500/10 dark:text-violet-400", dot: "bg-violet-500", step: 3 },
  interview:   { label: "Entretien",       style: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400",   dot: "bg-amber-500",  step: 4 },
  accepted:    { label: "Acceptée",        style: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]", dot: "bg-[#16B8B1]", step: 5 },
  rejected:    { label: "Refusée",         style: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",   dot: "bg-rose-500",   step: 0 },
};

const TIMELINE_STEPS = [
  { key: "sent", label: "Envoyée" },
  { key: "viewed", label: "Consultée" },
  { key: "shortlisted", label: "Présélectionnée" },
  { key: "interview", label: "Entretien" },
  { key: "accepted", label: "Décision" },
];

// Message affiché sous le pipeline, selon l'étape en cours
const STEP_MESSAGE = {
  sent: "Votre candidature a bien été envoyée. Le recruteur va la consulter prochainement.",
  viewed: "Le recruteur a consulté votre dossier. Il reviendra vers vous très bientôt.",
  shortlisted: "Bonne nouvelle : votre profil fait partie des candidatures présélectionnées.",
  interview: "Un entretien est prévu. Préparez-vous et vérifiez la date ci-dessous.",
  accepted: "Félicitations, votre candidature a été acceptée.",
  rejected: "Cette candidature n'a pas été retenue.",
};

const formatDate = (v, opts = { day: "numeric", month: "long", year: "numeric" }) =>
  v ? new Date(v).toLocaleDateString("fr-FR", opts) : null;

const shortDate = (v) => formatDate(v, { day: "numeric", month: "short" });

// « dans 2 j », « demain », « aujourd'hui »… calculé automatiquement
function countdown(value) {
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) return null;
  const diffMs = t.getTime() - Date.now();
  if (diffMs < 0) return "passé";
  const h = Math.floor(diffMs / 3600000);
  if (h < 1) return "dans moins d'une heure";
  if (h < 24) return `dans ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "demain" : `dans ${d} jours`;
}

export default function ApplicationDetailModal({ applicationId, onClose, embedded = false }) {
  useJakartaFont();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (embedded) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [embedded]);

  useEffect(() => {
    if (embedded) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, embedded]);

  useEffect(() => {
    if (!applicationId) return;
    let active = true;
    setLoading(true);

    api
      .get(`/applications/${applicationId}`)
      .then((res) => active && setApplication(res.data?.data || res.data))
      .catch(() => active && setError("Candidature introuvable."))
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, [applicationId]);

  const statusMeta = application?.status ? STATUS_META[application.status] : null;
  const rejected = application?.status === "rejected";
  const currentStep = rejected ? 1 : statusMeta?.step || 1;
  const jobOffer = application?.job_offer || {};
  const company = jobOffer.company || {};
  const place = [jobOffer.city, jobOffer.country].filter(Boolean).join(", ");
  const offerTypeLabel = OFFER_TYPES[jobOffer.offer_type] || jobOffer.offer_type;

  // Dates affichées sous chaque étape (uniquement celles réellement connues)
  const stepDates = useMemo(() => {
    if (!application) return {};
    return {
      sent: application.created_at,
      viewed: application.viewed_at,
      shortlisted: application.shortlisted_at,
      interview: application.interview_at,
      accepted: ["accepted", "rejected"].includes(application.status) ? application.decided_at : null,
    };
  }, [application]);

  /* ---------- Blocs ---------- */

  const Summary = application && (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] text-slate-500 dark:text-slate-400">{company.name || "Entreprise"}</p>
          <h1 className="mt-1 text-[19px] font-semibold leading-snug tracking-tight text-[#0B1F33] dark:text-white">
            {jobOffer.title || "Candidature"}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-slate-500 dark:text-slate-400">
            {offerTypeLabel && (
              <span className="rounded-md bg-[#16B8B1]/12 px-2 py-0.5 font-medium text-[#0F9691] dark:text-[#5fd6d0]">{offerTypeLabel}</span>
            )}
            {place && <span>{place}</span>}
            <span>Candidature du {formatDate(application.created_at)}</span>
          </div>
        </div>

        {statusMeta && (
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium ${statusMeta.style}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </span>
        )}
      </div>
    </Card>
  );

  /* Pipeline de suivi : étapes numérotées, ligne de progression, date et message de l'étape en cours */
  const Timeline = application && (
    <Card
      title="Suivi de la candidature"
      aside={
        !rejected && (
          <span className="text-[11px] text-slate-400">
            Étape {currentStep} sur {TIMELINE_STEPS.length}
          </span>
        )
      }
    >
      <div className="flex items-start">
        {TIMELINE_STEPS.map((s, i) => {
          const stepNum = i + 1;
          const done = stepNum <= currentStep;
          const isCurrent = stepNum === currentStep;
          const isLast = i === TIMELINE_STEPS.length - 1;
          const date = stepDates[s.key];

          return (
            <React.Fragment key={s.key}>
              <div className="flex w-[64px] shrink-0 flex-col items-center sm:w-[84px]">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-semibold transition ${
                    done
                      ? rejected
                        ? "bg-rose-500 text-white"
                        : "bg-[#16B8B1] text-[#0B1F33]"
                      : "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500"
                  } ${isCurrent ? (rejected ? "ring-4 ring-rose-500/15" : "ring-4 ring-[#16B8B1]/20") : ""}`}
                >
                  {done && !isCurrent ? (
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                      <path d="M5 10.4l3.2 3.2L15 6.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    stepNum
                  )}
                </span>
                <span
                  className={`mt-2 text-center text-[10.5px] font-medium leading-tight ${
                    done ? (rejected ? "text-rose-600 dark:text-rose-400" : "text-[#0F9691] dark:text-[#16B8B1]") : "text-slate-400"
                  }`}
                >
                  {s.label}
                </span>
                {date && <span className="mt-0.5 text-[10px] text-slate-400">{shortDate(date)}</span>}
              </div>

              {!isLast && (
                <div className="mt-4 h-0.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${rejected ? "bg-rose-400" : "bg-[#16B8B1]"}`}
                    style={{ width: stepNum < currentStep ? "100%" : "0%" }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <p
        className={`mt-5 rounded-xl px-4 py-3 text-[12.5px] leading-relaxed ${
          rejected
            ? "bg-rose-50 text-rose-700 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20"
            : application.status === "accepted"
              ? "bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#5fd6d0]"
              : "bg-slate-50 text-slate-600 dark:bg-white/5 dark:text-slate-300"
        }`}
      >
        {STEP_MESSAGE[application.status] || STEP_MESSAGE.sent}
      </p>
    </Card>
  );

  const Interview =
    application?.status === "interview" && application.interview_at ? (
      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white dark:border-amber-500/20 dark:from-amber-500/10 dark:to-[#0F2A40]">
        <div className="h-1 bg-gradient-to-r from-amber-300 to-amber-500" />
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-400">Entretien programmé</p>
            {countdown(application.interview_at) && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-medium text-amber-700 dark:text-amber-300">
                {countdown(application.interview_at)}
              </span>
            )}
          </div>

          <p className="mt-2.5 text-[15px] font-semibold capitalize text-[#0B1F33] dark:text-white">
            {formatDate(application.interview_at, {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            })}
          </p>
          <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">
            à{" "}
            <span className="font-medium text-[#0B1F33] dark:text-white">
              {new Date(application.interview_at).toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Indian/Antananarivo",
              })}
            </span>
          </p>

          {application.interview_link && (
            <a
              href={application.interview_link}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-amber-600 px-4 py-2 text-[12px] font-semibold text-white shadow-sm transition hover:bg-amber-700"
            >
              Rejoindre l'entretien
            </a>
          )}
        </div>
      </section>
    ) : null;

  const infoRows = application
    ? [
        ["Date de candidature", formatDate(application.created_at)],
        place && ["Localisation", place],
        jobOffer.offer_type && ["Type de contrat", offerTypeLabel],
        company.name && ["Entreprise", company.name],
      ].filter(Boolean)
    : [];

  const Infos = application && (
    <Card title="Informations">
      <dl className="divide-y divide-slate-100 dark:divide-white/5">
        {infoRows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-[12px] text-slate-400">{k}</dt>
            <dd className="text-right text-[13px] font-medium text-[#0B1F33] dark:text-white">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );

  const hasCv = application && (application.cv_path || application.profile?.cv_path);

  const Documents =
    application ? (
      <Card title="Documents joints">
        <div className="space-y-2">
          {application.portfolio && (
            <DocLink
              href={`/portfolio/${application.portfolio.public_slug}`}
              tag="WEB"
              title={application.portfolio.title || "Mon portfolio"}
              subtitle="Portfolio"
              action="Ouvrir"
            />
          )}

          {/* ✅ CV : celui de la candidature, sinon celui du profil */}
          {hasCv ? (
            <DocLink
              href={`/storage/${application.cv_path || application.profile?.cv_path}`}
              tag="PDF"
              title="Mon CV.pdf"
              subtitle="Curriculum vitæ"
              action="Télécharger"
              download
            />
          ) : (
            !application.portfolio && <p className="text-xs italic text-slate-400">Aucun document joint.</p>
          )}
        </div>
      </Card>
    ) : null;

  const Letter = application?.cover_letter ? (
    <Card title="Lettre de motivation">
      <p className="whitespace-pre-line text-[13.5px] leading-7 text-slate-600 dark:text-slate-300">{application.cover_letter}</p>
    </Card>
  ) : null;

  const Notes = application?.recruiter_notes ? (
    <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 dark:border-sky-500/20 dark:bg-sky-500/10">
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-300">Notes du recruteur</h2>
      <p className="whitespace-pre-line text-[13.5px] leading-7 text-slate-600 dark:text-slate-300">{application.recruiter_notes}</p>
    </section>
  ) : null;

  /* ---------- Corps ---------- */
  const Body = (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#F6F9FC] p-4 sm:p-6 dark:bg-[#0D192D]">
      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
          <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
          <div className="flex justify-center pt-2"><Loader2 size={20} className="animate-spin text-[#16B8B1]" /></div>
        </div>
      ) : error || !application ? (
        <div className="py-16 text-center">
          <h2 className="text-[15px] font-semibold text-[#0B1F33] dark:text-white">
            {error || "Candidature introuvable"}
          </h2>
          <p className="mt-1 text-[12.5px] text-slate-400">Elle a peut-être été retirée ou n'est plus accessible.</p>
        </div>
      ) : embedded ? (
        <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
          {Summary}{Timeline}{Interview}{Infos}{Documents}{Letter}{Notes}
        </div>
      ) : (
        <div className="grid gap-4 font-['Plus_Jakarta_Sans',sans-serif] lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-4">
            {Summary}{Timeline}{Letter}{Notes}
          </div>
          <div className="min-w-0 space-y-4">
            {Interview}{Infos}{Documents}
          </div>
        </div>
      )}
    </div>
  );

  /* ---------- Mode embarqué ---------- */
  if (embedded) {
    return (
      <div className="font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-white/10 dark:bg-[#0F2A40]">
          <p className="text-[13px] font-semibold text-[#0B1F33] dark:text-white">Détail de la candidature</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={17} />
          </button>
        </div>
        {Body}
      </div>
    );
  }

  /* ---------- Mode overlay ---------- */
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 font-['Plus_Jakarta_Sans',sans-serif] sm:p-6" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className="absolute inset-0 bg-[#06141F]/70 backdrop-blur-sm"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-[#0B1F33]/30 dark:bg-[#0F2A40]">
        <div className="h-1 shrink-0 bg-gradient-to-r from-[#7BE9D3] via-[#16B8B1] to-[#3478E8]" />

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-3.5 sm:px-6 dark:border-white/10 dark:bg-[#0F2A40]">
          <div>
            <h2 className="text-[14px] font-semibold text-[#0B1F33] dark:text-white">Détail de la candidature</h2>
            <p className="text-[11.5px] text-slate-400">Suivi et documents de votre candidature</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            <X size={16} />
          </button>
        </header>

        {Body}
      </div>
    </div>
  );
}

/* ============================================
   Briques
============================================ */
function Card({ title, aside, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0F2A40]">
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

function DocLink({ href, tag, title, subtitle, action, download }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      download={download}
      className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-[#16B8B1]/40 hover:bg-[#16B8B1]/5 dark:border-white/10 dark:hover:bg-white/5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[9.5px] font-semibold tracking-wider text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]">
          {tag}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-[#0B1F33] dark:text-white">{title}</p>
          <p className="text-[11.5px] text-slate-400">{subtitle}</p>
        </div>
      </div>
      <span className="shrink-0 text-[11.5px] font-medium text-slate-400 transition group-hover:text-[#0F9691]">{action}</span>
    </a>
  );
}