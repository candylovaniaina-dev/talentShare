import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Loader2, Clock, Check, Calendar, Building2, FileText,
  MapPin, AlertCircle, Trash2, Download, ShieldCheck, ChevronRight,
  ArrowRight, X, ChevronDown, ChevronUp, Video,
} from "lucide-react";

import AppShell from "../../components/layout/AppShell";
import api from "../../services/api";
import PublicPortfolio from "../PublicPortfolio";

/* ======================================================
   CONFIG
====================================================== */

const STATUS_CFG = {
  sent: {
    label: "Envoyée", step: 1, dot: "bg-slate-400",
    color: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/10 dark:text-slate-200 dark:border-white/10",
  },
  viewed: {
    label: "Consultée", step: 2, dot: "bg-sky-500",
    color: "bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20",
  },
  shortlisted: {
    label: "Présélectionnée", step: 3, dot: "bg-violet-500",
    color: "bg-violet-50 text-violet-700 border-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/20",
  },
  interview: {
    label: "Entretien", step: 4, dot: "bg-amber-500",
    color: "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20",
  },
  accepted: {
    label: "Acceptée", step: 5, dot: "bg-[#16B8B1]",
    color: "bg-[#16B8B1]/10 text-[#0F9691] border-[#16B8B1]/25 dark:text-[#16B8B1]",
  },
  rejected: {
    label: "Refusée", step: 0, dot: "bg-rose-500",
    color: "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20",
  },
};

const STEPS = [
  { key: "sent", label: "Envoyée", hint: "Votre dossier a été transmis" },
  { key: "viewed", label: "Consultée", hint: "L'entreprise a ouvert votre candidature" },
  { key: "shortlisted", label: "Présélectionnée", hint: "Votre profil retient l'attention" },
  { key: "interview", label: "Entretien", hint: "Un échange est organisé" },
  { key: "accepted", label: "Décision", hint: "Réponse finale de l'entreprise" },
];

/* ======================================================
   HELPERS
====================================================== */

function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", options);
}

function getDocumentUrl(path) {
  if (!path || typeof path !== "string") return "";
  const value = path.trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const baseURL = api.defaults?.baseURL || window.location.origin;
  const serverBase = baseURL
    .replace(/\/api\/v\d+\/?$/i, "")
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");
  let cleanPath = value.replace(/^\/+/, "");
  if (!cleanPath.startsWith("storage/")) cleanPath = `storage/${cleanPath}`;
  return `${serverBase}/${cleanPath}`;
}

function getPortfolioSlug(portfolio) {
  return (
    portfolio?.public_slug ||
    portfolio?.slug ||
    portfolio?.portfolio?.public_slug ||
    portfolio?.portfolio?.slug ||
    ""
  );
}

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0A1230]";

const CSS = `
@keyframes ad-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
@keyframes ad-pop { from { opacity: 0; transform: scale(.96) } to { opacity: 1; transform: none } }
.ad-rise { animation: ad-rise .45s cubic-bezier(.22,1,.36,1) both }
.ad-pop { animation: ad-pop .18s ease-out both }
@media (prefers-reduced-motion: reduce) { .ad-rise, .ad-pop { animation: none } }
`;

/* ======================================================
   UI
====================================================== */

function Card({ children, className = "", delay = 0 }) {
  return (
    <section
      style={{ animationDelay: `${delay}ms` }}
      className={`ad-rise overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_8px_30px_rgb(11,34,53,0.05)] dark:border-white/10 dark:bg-[#131E47] dark:shadow-none ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeader({ title, subtitle }) {
  return (
    <div className="border-b border-slate-100 px-6 py-5 dark:border-white/10">
      <h2 className="text-sm font-extrabold tracking-tight text-[#0B2235] dark:text-white">{title}</h2>
      {subtitle && <p className="mt-1 text-xs font-medium text-slate-400">{subtitle}</p>}
    </div>
  );
}

function InfoItem({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-bold text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold leading-relaxed text-[#263C4D] dark:text-slate-100">
        {children}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.sent;
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${cfg.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function DocumentLink({ href, title, subtitle, download = false }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      {...(download ? { download: true } : {})}
      className={`group flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-md dark:border-white/10 dark:bg-white/5 ${focusRing}`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#16B8B1]">
        <FileText size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#0B2235] dark:text-white">{title}</p>
        <p className="mt-0.5 truncate text-xs text-slate-400">{subtitle}</p>
      </div>
      <Download size={16} className="shrink-0 text-slate-300 transition group-hover:text-[#16B8B1]" />
    </a>
  );
}

/* Suivi vertical : lisible dans n'importe quelle largeur */
function ApplicationTimeline({ currentStep }) {
  const progress = ((Math.max(1, currentStep) - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="px-6 py-6">
      <div className="mb-6 flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-[#0B2235] dark:text-white">Suivi de votre candidature</h3>
        <span className="rounded-full bg-[#16B8B1]/12 px-3 py-1 text-[11px] font-bold tabular-nums text-[#0F9691] dark:text-[#16B8B1]">
          {currentStep} / {STEPS.length}
        </span>
      </div>

      <ol className="relative">
        {/* rail */}
        <span className="absolute bottom-3 left-[13px] top-3 w-[3px] rounded-full bg-slate-100 dark:bg-white/10" aria-hidden="true" />
        <span
          className="absolute left-[13px] top-3 w-[3px] rounded-full bg-[#16B8B1] transition-all duration-700 ease-out"
          style={{ height: `calc((100% - 24px) * ${progress / 100})` }}
          aria-hidden="true"
        />

        {STEPS.map((step, index) => {
          const n = index + 1;
          const done = n <= currentStep;
          const current = n === currentStep;

          return (
            <li key={step.key} className="relative flex items-start gap-4 pb-6 last:pb-0" aria-current={current ? "step" : undefined}>
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[3px] transition-all duration-300 ${
                  done
                    ? "border-[#16B8B1] bg-[#16B8B1] text-[#0B2235]"
                    : "border-slate-200 bg-white text-slate-300 dark:border-white/15 dark:bg-[#131E47] dark:text-slate-500"
                } ${current ? "ring-4 ring-[#16B8B1]/20" : ""}`}
              >
                {done ? <Check size={12} strokeWidth={3.5} /> : <span className="text-[10px] font-bold">{n}</span>}
              </span>

              <div className="min-w-0 pt-0.5">
                <p className={`text-sm font-bold ${done ? "text-[#0B2235] dark:text-white" : "text-slate-400"}`}>
                  {step.label}
                  {current && (
                    <span className="ml-2 rounded-full bg-[#16B8B1]/15 px-2 py-0.5 align-middle text-[10px] font-bold text-[#0F9691] dark:text-[#16B8B1]">
                      Étape actuelle
                    </span>
                  )}
                </p>
                <p className={`mt-0.5 text-xs ${done ? "text-slate-500 dark:text-slate-400" : "text-slate-300 dark:text-slate-600"}`}>
                  {step.hint}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ConfirmDialog({ busy, error, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0B1F33]/60 p-4 backdrop-blur-sm sm:items-center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="withdraw-title"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="ad-pop w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:border dark:border-white/10 dark:bg-[#131E47]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/15">
          <Trash2 size={20} />
        </span>
        <h2 id="withdraw-title" className="mt-4 text-base font-extrabold text-[#0B2235] dark:text-white">
          Retirer cette candidature ?
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Cette action est irréversible. L'entreprise ne verra plus votre candidature.
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/5 ${focusRing}`}
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60 ${focusRing}`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            {busy ? "Retrait…" : "Retirer"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ======================================================
   PAGE
====================================================== */

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");

  const [missionId, setMissionId] = useState(null);
  const [linkedMission, setLinkedMission] = useState(null);
  const [portfolioData, setPortfolioData] = useState(null);
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);
  const [isLetterExpanded, setIsLetterExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .get(`/applications/${id}`)
      .then(async (res) => {
        if (!active) return;
        const appData = res?.data?.data ?? res?.data;
        setApplication(appData);

        if (appData.status === "accepted" && appData.job_offer_id) {
          try {
            const missionsRes = await api.get("/missions");
            const missions = Array.isArray(missionsRes.data) ? missionsRes.data : missionsRes.data?.data || [];
            const linked = missions.find((m) => m.job_offer_id === appData.job_offer_id);
            if (active && linked) {
              setMissionId(linked.id);
              setLinkedMission(linked);
            }
          } catch (err) {
            console.error("Impossible de trouver la mission liée", err);
          }
        }

        const portfolio = appData.portfolio || appData.portfolio_data;
        const slug = getPortfolioSlug(portfolio);
        if (slug) {
          try {
            const portfolioRes = await api.get(`/portfolio/${encodeURIComponent(slug)}`);
            if (active) setPortfolioData(portfolioRes?.data?.data ?? portfolioRes?.data);
          } catch (err) {
            console.error("Erreur portfolio :", err);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 404) {
          navigate(`/proposals/${id}`, { replace: true });
          return;
        }
        setError(err.response?.status === 403 ? "forbidden" : "not_found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, navigate]);

  const documents = useMemo(() => {
    if (!application) return {};
    const portfolio = application.portfolio || application.portfolio_data || null;
    const slug = getPortfolioSlug(portfolio);
    const cvPath =
      application.cv_path ||
      application.cv?.path ||
      application.cv?.url ||
      application.profile?.cv_path ||
      application.candidate?.cv_path ||
      application.user?.cv_path ||
      application.profile_data?.cv_path ||
      "";
    return {
      portfolio,
      portfolioSlug: slug,
      portfolioUrl: slug ? `/portfolio/${encodeURIComponent(slug)}` : "",
      cvUrl: getDocumentUrl(cvPath),
    };
  }, [application]);

  const withdraw = async () => {
    setWithdrawing(true);
    setWithdrawError("");
    try {
      await api.delete(`/applications/${id}`);
      navigate("/opportunites");
    } catch (err) {
      setWithdrawError(err.response?.data?.message || "Erreur lors du retrait.");
    } finally {
      setWithdrawing(false);
    }
  };

  /* ---------------- États ---------------- */

  if (loading) {
    return (
      <AppShell>
        <style>{CSS}</style>
        <main className="flex min-h-[70vh] items-center justify-center bg-[#F3F6FA] px-4 font-['Plus_Jakarta_Sans',sans-serif] dark:bg-[#0A1230]">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-[#131E47]">
              <Loader2 size={26} className="animate-spin text-[#16B8B1]" />
            </div>
            <p className="mt-4 text-sm font-bold text-[#0B2235] dark:text-white">Chargement de votre candidature</p>
          </div>
        </main>
      </AppShell>
    );
  }

  if (error || !application) {
    return (
      <AppShell>
        <style>{CSS}</style>
        <main className="flex min-h-[70vh] items-center justify-center bg-[#F3F6FA] px-4 font-['Plus_Jakarta_Sans',sans-serif] dark:bg-[#0A1230]">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#131E47]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
              <AlertCircle size={27} />
            </div>
            <h1 className="mt-5 text-xl font-extrabold text-[#0B2235] dark:text-white">
              {error === "forbidden" ? "Accès refusé" : "Candidature introuvable"}
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {error === "forbidden"
                ? "Vous n'avez pas les droits pour consulter cette candidature."
                : "Elle a peut-être été retirée ou n'existe plus."}
            </p>
            <Link
              to="/applications"
              className={`mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B2235] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16B8B1] hover:text-[#0B2235] ${focusRing}`}
            >
              <ArrowLeft size={16} /> Retour
            </Link>
          </div>
        </main>
      </AppShell>
    );
  }

  /* ---------------- Données dérivées ---------------- */

  const cfg = STATUS_CFG[application.status] || STATUS_CFG.sent;
  const currentStep = cfg.step;
  const isWithdrawable = !["accepted", "rejected"].includes(application.status);
  const offer = application.job_offer || {};
  const company = offer.company || {};
  const hasDocuments = Boolean(documents.portfolioUrl || documents.cvUrl);
  const contract = offer.offer_type || offer.employment_type || "—";
  const location = offer.city ? `${offer.city}${offer.country ? `, ${offer.country}` : ""}` : "";

  const getContractText = () => {
    const type = (offer.offer_type || offer.employment_type || "").toLowerCase();
    const title = offer.title || "ce poste";
    const companyName = company.name || "L'entreprise";
    if (type.includes("intern") || type.includes("stage")) return `${companyName} a accepté votre candidature pour le stage de ${title}.`;
    if (type.includes("apprenti") || type.includes("alternance")) return `${companyName} a accepté votre candidature pour l'alternance de ${title}.`;
    if (type.includes("cdd")) return `${companyName} a accepté votre candidature pour le CDD de ${title}.`;
    if (type.includes("cdi") || type.includes("permanent")) return `${companyName} a accepté votre candidature pour le CDI de ${title}.`;
    return `${companyName} a accepté votre candidature pour le poste de ${title}.`;
  };

  const letterText = application.cover_letter || "";
  const isLetterLong = letterText.length > 200;
  const displayedLetter = isLetterExpanded ? letterText : letterText.slice(0, 200) + (isLetterLong ? "…" : "");
  const isTrial = linkedMission?.status === "trial";
  const interviewDate = application.interview_at ? new Date(application.interview_at) : null;
  const hasInterview = application.status === "interview" && interviewDate && !Number.isNaN(interviewDate.getTime());

  return (
    <AppShell>
      <style>{CSS}</style>
      <main
        translate="no"
        className="min-h-screen bg-[#F3F6FA] px-4 py-8 font-['Plus_Jakarta_Sans',sans-serif] dark:bg-[#0A1230] sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Retour */}
          <Link
            to="/applications"
            className={`inline-flex items-center gap-2 rounded-lg text-sm font-bold text-slate-500 transition hover:text-[#0B2235] dark:text-slate-400 dark:hover:text-white ${focusRing}`}
          >
            <ArrowLeft size={16} /> Mes candidatures
          </Link>

          {isTrial && (
            <div className="ad-rise rounded-3xl border border-violet-200 bg-violet-50 p-5 dark:border-violet-500/20 dark:bg-violet-500/10">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-violet-500/20 dark:text-violet-300">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-violet-900 dark:text-violet-200">
                    Période d'essai en cours
                    {linkedMission.trial_ends_at && ` · jusqu'au ${formatDate(linkedMission.trial_ends_at)}`}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-violet-800/80 dark:text-violet-300/80">
                    À l'issue de l'essai, l'entreprise confirmera (ou non) votre embauche en CDI.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-3">
            {/* ============ COLONNE 1 : RÉSUMÉ ============ */}
            <div className="space-y-6">
              <Card className="!border-0 ring-1 ring-[#0B2235]/10">
                <div className="relative bg-gradient-to-br from-[#0B2235] to-[#12364D] p-6 text-white">
                  <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#16B8B1]/20 blur-3xl" />
                  <div className="relative">
                    <h1 className="break-words text-xl font-extrabold leading-tight tracking-tight">
                      {offer.title || "Ma candidature"}
                    </h1>

                    <div className="mt-4 space-y-2.5 text-sm text-white/75">
                      {company.name && (
                        <div className="flex items-center gap-2.5">
                          <Building2 size={15} className="shrink-0 text-[#16B8B1]" />
                          <span className="min-w-0 truncate">{company.name}</span>
                        </div>
                      )}
                      {location && (
                        <div className="flex items-center gap-2.5">
                          <MapPin size={15} className="shrink-0 text-[#16B8B1]" />
                          <span className="min-w-0 truncate">{location}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                      <div>
                        <p className="mb-2 text-[11px] font-semibold text-white/45">Statut actuel</p>
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold ring-1 ring-white/15">
                          <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[11px] font-semibold text-white/45">Envoyée le</p>
                          <p className="mt-1 text-sm font-bold text-white/90">
                            {formatDate(application.created_at, { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-white/45">Contrat</p>
                          <p className="mt-1 text-sm font-bold text-white/90">{contract}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {application.status === "accepted" && (
                <Card delay={80} className="!border-[#16B8B1]/30">
                  <div className="border-b border-slate-100 bg-[#16B8B1]/8 p-6 dark:border-white/10">
                    <span className="inline-flex rounded-full bg-[#16B8B1]/15 px-3 py-1 text-[11px] font-bold text-[#0F9691] dark:text-[#16B8B1]">
                      Candidature acceptée
                    </span>
                    <h3 className="mt-3 text-lg font-extrabold text-[#0B2235] dark:text-white">Félicitations !</h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Vous faites désormais partie de l'équipe.</p>
                  </div>
                  <div className="p-6">
                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{getContractText()}</p>
                    {missionId && (
                      <Link
                        to={`/missions/${missionId}`}
                        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-3 text-sm font-bold text-[#0B2235] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white ${focusRing}`}
                      >
                        Accéder à ma mission <ArrowRight size={16} />
                      </Link>
                    )}
                  </div>
                </Card>
              )}

              {hasDocuments && (
                <Card delay={120}>
                  <SectionHeader title="Mes documents" subtitle="Pièces jointes à la candidature" />
                  <div className="space-y-3 p-5">
                    {documents.portfolioUrl ? (
                      <button
                        type="button"
                        onClick={() => setShowPortfolioModal(true)}
                        className={`group flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-md dark:border-white/10 dark:bg-white/5 ${focusRing}`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#16B8B1]">
                          <FileText size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#0B2235] dark:text-white">
                            {documents.portfolio?.title || "Mon portfolio public"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">Consulter mon portfolio</p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-[#16B8B1]" />
                      </button>
                    ) : documents.portfolio ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                        Le portfolio est associé, mais son slug public est absent.
                      </div>
                    ) : null}

                    {documents.cvUrl && (
                      <DocumentLink href={documents.cvUrl} title="Curriculum Vitæ" subtitle="Ouvrir ou télécharger" download />
                    )}
                  </div>
                </Card>
              )}
            </div>

            {/* ============ COLONNE 2 : SUIVI + LETTRE ============ */}
            <div className="space-y-6">
              <Card delay={40}>
                {application.status !== "rejected" ? (
                  <ApplicationTimeline currentStep={currentStep} />
                ) : (
                  <div className="p-6">
                    <div className="flex items-start gap-4 rounded-2xl border border-rose-100 bg-rose-50/70 p-5 dark:border-rose-500/20 dark:bg-rose-500/10">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-rose-500 shadow-sm dark:bg-rose-500/20">
                        <AlertCircle size={18} />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">Candidature non retenue</h3>
                        <p className="mt-1 text-xs leading-relaxed text-rose-700/80 dark:text-rose-300/80">
                          Cette candidature n'a pas été retenue. Continuez à explorer les offres, la bonne viendra.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </Card>

              {letterText && (
                <Card delay={100}>
                  <SectionHeader title="Lettre de motivation" subtitle="Message transmis à l'entreprise" />
                  <div className="p-5">
                    <div className="relative rounded-2xl border border-slate-100 bg-slate-50 p-5 dark:border-white/10 dark:bg-white/5">
                      <span className="absolute bottom-5 left-0 top-5 w-[3px] rounded-full bg-[#16B8B1]" />
                      <p className="whitespace-pre-wrap break-words pl-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                        {displayedLetter}
                      </p>

                      {isLetterLong && (
                        <div className="mt-4 pl-4">
                          <button
                            type="button"
                            onClick={() => setIsLetterExpanded((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-xs font-bold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1] ${focusRing}`}
                          >
                            {isLetterExpanded ? (
                              <><ChevronUp size={14} /> Voir moins</>
                            ) : (
                              <><ChevronDown size={14} /> Voir plus</>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              )}
            </div>

            {/* ============ COLONNE 3 : INFOS ============ */}
            <div className="space-y-6">
              {hasInterview && (
                <Card delay={60} className="!border-amber-200 dark:!border-amber-500/30">
                  <SectionHeader title="Entretien programmé" subtitle="Votre rendez-vous" />
                  <div className="p-5">
                    <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-500/10">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm dark:bg-amber-500/20 dark:text-amber-300">
                          <Calendar size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold capitalize leading-5 text-amber-900 dark:text-amber-100">
                            {formatDate(application.interview_at, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">
                            <Clock size={14} />
                            {interviewDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>

                      {application.interview_link && (
                        <a
                          href={application.interview_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2235] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#16B8B1] hover:text-[#0B2235] ${focusRing}`}
                        >
                          <Video size={15} /> Rejoindre l'entretien
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              )}

              <Card delay={80}>
                <SectionHeader title="Informations générales" subtitle="Récapitulatif de votre candidature" />
                <div className="grid gap-5 p-6 sm:grid-cols-2">
                  <InfoItem label="Date">
                    {formatDate(application.created_at, { day: "numeric", month: "long", year: "numeric" })}
                  </InfoItem>
                  <InfoItem label="Statut">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  </InfoItem>
                  <InfoItem label="Entreprise">{company.name || "—"}</InfoItem>
                  <InfoItem label="Localisation">{location || "—"}</InfoItem>
                  <InfoItem label="Contrat">{contract}</InfoItem>
                  <InfoItem label="Poste">{offer.title || "—"}</InfoItem>
                </div>
              </Card>

              {application.recruiter_notes && (
                <Card delay={120}>
                  <SectionHeader title="Retour du recruteur" subtitle="Informations communiquées" />
                  <div className="p-5">
                    <div className="rounded-2xl border border-[#16B8B1]/25 bg-[#16B8B1]/8 p-4">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {application.recruiter_notes}
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {isWithdrawable && (
                <Card delay={160}>
                  <div className="p-5">
                    <p className="text-sm font-extrabold text-[#0B2235] dark:text-white">Gérer ma candidature</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Vous pouvez retirer votre candidature tant qu'aucune décision n'a été prise.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setWithdrawError("");
                        setConfirmOpen(true);
                      }}
                      className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-bold text-rose-600 transition hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-transparent dark:hover:bg-rose-500/10 ${focusRing}`}
                    >
                      <Trash2 size={16} /> Retirer ma candidature
                    </button>
                  </div>
                </Card>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pb-2 pt-6 dark:border-white/10">
            <p className="text-xs font-medium text-slate-400">TalentShare · Share, Connect, Grow</p>
          </div>
        </div>

        {confirmOpen && (
          <ConfirmDialog
            busy={withdrawing}
            error={withdrawError}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={withdraw}
          />
        )}

        {showPortfolioModal && portfolioData && (
          <PublicPortfolio asModal={true} onClose={() => setShowPortfolioModal(false)} data={portfolioData} />
        )}
      </main>
    </AppShell>
  );
}