import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  X, FileText, MapPin, Clock, Calendar, Banknote, Link2, Wand2, Check, UploadCloud, Wifi, ChevronRight, ArrowLeft,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ApplicationDetailModal from "../components/ApplicationDetailModal";
import SuccessModal from "../components/SuccessModal";
import { JAKARTA, JakartaStyle, GlassBadge, GlassButton, ProgressBlock } from "../components/explorer/CardKit";

const MAX_CV = 5 * 1024 * 1024;

const STATUS_META = {
  sent: { label: "Envoyée", cls: "bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]", step: 1 },
  viewed: { label: "Consultée", cls: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300", step: 2 },
  shortlisted: { label: "Présélectionnée", cls: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300", step: 3 },
  interview: { label: "Entretien", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", step: 4 },
  accepted: { label: "Acceptée", cls: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]", step: 5 },
  rejected: { label: "Refusée", cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300", step: 0 },
};

const TIMELINE_STEPS = [
  { key: "sent", label: "Envoyée" },
  { key: "viewed", label: "Consultée" },
  { key: "shortlisted", label: "Présélectionnée" },
  { key: "interview", label: "Entretien" },
  { key: "accepted", label: "Décision" },
];

const OFFER_TYPE_LABEL = {
  internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD", permanent: "Recrutement permanent",
  first_job: "Recrutement permanent", junior_mission: "Mission junior", freelance: "Freelance", student_project: "Projet étudiant",
};

const TONES = [
  { id: "pro", label: "Professionnel" },
  { id: "direct", label: "Direct" },
  { id: "warm", label: "Chaleureux" },
];

const formatDate = (value) => (value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : null);

const formatSalary = (min, max, rawCurrency = "Ar") => {
  if (!min && !max) return null;
  const currency = !rawCurrency || rawCurrency === "MGA" ? "Ar" : rawCurrency;
  const format = (value) => new Intl.NumberFormat("fr-FR").format(Number(value));
  if (min && max) return `${format(min)} – ${format(max)} ${currency} / mois`;
  if (min) return `Dès ${format(min)} ${currency} / mois`;
  return `Jusqu'à ${format(max)} ${currency} / mois`;
};

const formatDuration = (offer) => {
  if (offer?.duration_text) {
    const text = String(offer.duration_text).trim();
    return /^\d+$/.test(text) ? `${text} mois` : text;
  }
  if (offer?.duration_value && offer?.duration_unit) {
    const value = Number(offer.duration_value);
    const unit = offer.duration_unit.toLowerCase();
    if (["day", "days", "jour", "jours"].includes(unit)) return `${value} jour${value > 1 ? "s" : ""}`;
    if (["month", "months", "mois"].includes(unit)) return `${value} mois`;
    if (["year", "years", "an", "ans"].includes(unit)) return `${value} an${value > 1 ? "s" : ""}`;
  }
  return null;
};

const parseCriteria = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return value.split(",").map((item) => item.trim()).filter(Boolean);
    }
  }
  return [];
};

const logoSrc = (company) => {
  const path = company?.logo_url || company?.logo_path;
  if (!path) return null;
  return /^https?:/.test(path) ? path : `http://localhost:8001/storage/${path}`;
};

const readDraft = (key) => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } };

/* ----------------------------- Composants UI ----------------------------- */

const Section = ({ title, hint, children, className = "", innerRef }) => (
  <section ref={innerRef} className={`border-t border-slate-100 px-5 py-7 dark:border-white/10 sm:px-8 ${className}`}>
    <h2 className="text-base font-extrabold tracking-tight text-[#0B1F33] dark:text-white">{title}</h2>
    {hint && <p className="mt-1 text-[13px] font-medium text-slate-500 dark:text-slate-400">{hint}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

const HeaderPill = ({ children, icon: Icon }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white/90 ring-1 ring-white/15 backdrop-blur-md">
    {Icon && <Icon size={13} className="text-[#7FE8E1]" />}
    {children}
  </span>
);

const InfoCell = ({ label, value, icon: Icon }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-[#F3F6FC] p-4 dark:bg-[#0A1230]">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-[#131E47] dark:text-[#16B8B1]"><Icon size={18} /></span>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-slate-100">{value}</p>
    </div>
  </div>
);

const PrimaryButton = ({ children, className = "", ...props }) => (
  <button {...props} className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-[#16B8B1] px-6 py-3 text-sm font-extrabold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.28)] transition hover:-translate-y-0.5 hover:bg-[#0F9691] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}>{children}</button>
);

const SecondaryButton = ({ children, className = "", ...props }) => (
  <button {...props} className={`inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:border-[#16B8B1]/50 hover:text-[#0B1F33] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5 ${className}`}>{children}</button>
);

const FileRow = ({ title, text, action }) => (
  <div className="flex flex-col gap-3 rounded-2xl bg-[#F3F6FC] p-4 dark:bg-[#0A1230] sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-[#131E47] dark:text-[#16B8B1]"><FileText size={17} /></span>
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{title}</p>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{text}</p>
      </div>
    </div>
    {action}
  </div>
);

const Label = ({ children, optional, htmlFor }) => (
  <label htmlFor={htmlFor} className="mb-2.5 flex items-center gap-2 text-sm font-extrabold text-[#0B1F33] dark:text-slate-200">
    {children}
    {optional && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-white/10 dark:text-slate-400">Facultatif</span>}
  </label>
);

const smallAction = "self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1F33] transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-transparent dark:text-white";

/* --------------------------------- Page ---------------------------------- */

export default function JobOfferDetail({ offerId: propOfferId, onClose }) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const offerId = propOfferId || routeId;
  const isModal = Boolean(onClose);
  const isCompany = user?.role === "company";
  const draftKey = `talentshare_apply_offer_${user?.id || "guest"}_${offerId}`;
  const applyRef = useRef(null);

  const [offer, setOffer] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState(null);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const [coverLetter, setCoverLetter] = useState(() => readDraft(draftKey)?.coverLetter || "");
  const [tone, setTone] = useState("pro");
  const [cvFile, setCvFile] = useState(null);
  const [useExistingCv, setUseExistingCv] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showApplicationDetail, setShowApplicationDetail] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    if (!isModal) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [isModal]);

  useEffect(() => {
    if (!isModal) return;
    const onKey = (event) => { if (event.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModal, onClose]);

  useEffect(() => {
    try {
      if (!coverLetter) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, JSON.stringify({ coverLetter }));
    } catch { /* ignore */ }
  }, [coverLetter, draftKey]);

  useEffect(() => {
    if (!offerId) { setLoading(false); return; }
    let active = true;

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [offerRes, portfolioRes, appsRes] = await Promise.allSettled([
          api.get(`/job-offers/${offerId}`),
          api.get("/portfolio/my"),
          api.get("/applications"),
        ]);
        if (!active) return;

        if (offerRes.status === "fulfilled") setOffer(offerRes.value.data?.data || offerRes.value.data);
        else { setOffer(null); setError("Offre introuvable."); }

        if (portfolioRes.status === "fulfilled") setPortfolio(portfolioRes.value.data?.data || portfolioRes.value.data);

        if (appsRes.status === "fulfilled") {
          const list = appsRes.value.data?.data || appsRes.value.data || [];
          const found = Array.isArray(list) ? list.find((item) => String(item.job_offer_id) === String(offerId)) : null;
          setApplication(found || null);
        }
      } catch (err) {
        console.error(err);
        if (active) setError("Une erreur est survenue lors du chargement.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAll();
    return () => { active = false; };
  }, [offerId]);

  const submitApplication = async (event) => {
    event.preventDefault();
    setApplying(true);
    setError(null);

    try {
      let cvPath = null;

      if (!useExistingCv && cvFile) {
        const formData = new FormData();
        formData.append("cv", cvFile);
        const cvRes = await api.post("/profile/cv", formData, { headers: { "Content-Type": "multipart/form-data" } });
        cvPath = cvRes.data?.cv_path || cvRes.data?.data?.cv_path || cvRes.data?.path || cvRes.data?.data?.path || cvRes.data?.file_path || null;
        if (!cvPath) throw new Error("Le CV a été uploadé mais l'API n'a pas renvoyé le chemin du fichier.");
      } else if (useExistingCv && user?.cv_path) {
        cvPath = user.cv_path;
      }

      const payload = { job_offer_id: Number(offerId), cover_letter: coverLetter.trim() || null, portfolio_id: portfolio?.id || null };
      if (cvPath) payload.cv_path = cvPath;

      await api.post("/applications", payload);

      const appsRes = await api.get("/applications");
      const list = appsRes.data?.data || appsRes.data || [];
      const found = list.find((item) => String(item.job_offer_id) === String(offerId));

      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      setApplication(found || { status: "sent" });
      setShowSuccessModal(true);
    } catch (err) {
      const message = err.response?.data?.message || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : (err.message || "Impossible d'envoyer la candidature."));
      setError(message);
    } finally {
      setApplying(false);
    }
  };

  /* ------------------------------- Dérivés -------------------------------- */
  const companyName = offer?.company?.name || "Entreprise";
  const salary = offer ? formatSalary(offer.salary_min, offer.salary_max, offer.currency) : null;
  const techs = offer ? parseCriteria(offer.criteria) : [];
  const duration = offer ? formatDuration(offer) : null;
  const statusMeta = application?.status ? STATUS_META[application.status] : null;
  const currentStep = statusMeta?.step ?? 1;
  const logo = offer ? logoSrc(offer.company) : null;
  const location = offer ? [offer.city, offer.country].filter(Boolean).join(", ") : "";

  const deadlineDate = offer?.application_deadline ? new Date(offer.application_deadline) : null;
  const daysLeft = deadlineDate ? Math.ceil((new Date(deadlineDate).setHours(23, 59, 59, 999) - Date.now()) / 86400000) : null;
  const expired = daysLeft !== null && daysLeft < 0;
  const closingSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
  const progress = (() => {
    if (!deadlineDate || !offer?.created_at) return null;
    const s = new Date(offer.created_at).getTime();
    const e = deadlineDate.getTime();
    if (e <= s) return 100;
    return Math.round(Math.min(1, Math.max(0, (Date.now() - s) / (e - s))) * 100);
  })();
  const progressHint = daysLeft === null ? "" : expired ? "Terminée" : daysLeft === 0 ? "Dernier jour" : `Dans ${daysLeft} j`;
  const progressTone = expired ? "rose" : closingSoon ? "amber" : "teal";

  const headerBadge = expired ? { label: "Clôturée", tone: "rose" } : closingSoon ? { label: daysLeft === 0 ? "Dernier jour" : `Plus que ${daysLeft} j`, tone: "amber" } : { label: "Ouverte", tone: "live" };

  /* ---------------------- Automatisations de candidature -------------------- */
  const buildLetter = (t) => {
    const me = user?.name || "";
    const title = offer?.title || "ce poste";
    const top = techs.map((s) => (typeof s === "string" ? s : s?.name || s?.label || "")).filter(Boolean).slice(0, 4).join(", ");
    if (t === "direct") return `Bonjour,\n\nJe postule au poste de « ${title} » chez ${companyName}.${top ? ` Mes compétences : ${top}.` : ""} Je suis disponible rapidement et reste joignable pour un entretien.\n\n${me}`;
    if (t === "warm") return `Bonjour,\n\nL'offre « ${title} » chez ${companyName} m'a immédiatement motivé(e) : c'est exactement le type d'opportunité que je recherche.${top ? ` Je travaille notamment avec ${top} et je suis impatient(e) de mettre ces compétences à votre service.` : ""}\n\nMerci beaucoup pour l'attention portée à ma candidature !\n\nBien cordialement,\n${me}`;
    return `Bonjour,\n\nJe me permets de vous adresser ma candidature pour le poste de « ${title} » au sein de ${companyName}.${top ? ` Mon profil couvre notamment : ${top}.` : ""}\n\nMotivé(e) et rigoureux(se), je serais ravi(e) de vous présenter mon parcours lors d'un entretien.\n\nCordialement,\n${me}`;
  };
  const generateLetter = (t = tone) => { setTone(t); setCoverLetter(buildLetter(t)); };

  const pickFile = (file) => {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) { setError("Format accepté : PDF, DOC ou DOCX."); return; }
    if (file.size > MAX_CV) { setError("Le CV ne doit pas dépasser 5 Mo."); return; }
    setError(null);
    setCvFile(file);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/job-offers/${offerId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  const checklist = [
    { ok: Boolean(portfolio), label: "Portfolio associé" },
    { ok: (useExistingCv && Boolean(user?.cv_path)) || Boolean(cvFile), label: "CV prêt" },
    { ok: coverLetter.trim().length >= 40, label: "Lettre rédigée", optional: true },
  ];

  const handleClose = () => {
    if (isModal) onClose?.();
    else navigate("/job-offers");
  };

  const inputClass = "w-full rounded-2xl border border-transparent bg-[#F3F6FC] px-4 py-3.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/10 dark:bg-[#0A1230] dark:text-white dark:focus:bg-[#0A1230]";

  const Content = (
    <>
      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#16B8B1] dark:border-white/10 dark:border-t-[#16B8B1]" />
            <p className="mt-4 text-sm font-bold text-slate-600 dark:text-slate-300">Chargement de l'offre…</p>
          </div>
        </div>
      ) : !offer ? (
        <div className="px-6 py-20 text-center">
          <h1 className="text-xl font-extrabold text-[#0B1F33] dark:text-white">Offre introuvable</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-slate-500 dark:text-slate-400">Cette offre est peut-être indisponible ou a été retirée.</p>
          {error && <p className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          <PrimaryButton onClick={handleClose} className="mt-6">Retour aux offres</PrimaryButton>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#131E47]">

          {/* ===== EN-TÊTE ===== */}
          <header className="relative overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A] px-5 pb-8 pt-8 text-white sm:px-8">
            <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#16B8B1]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
            <div className="tsc-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

            <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
              <GlassButton onClick={copyLink} aria-label="Copier le lien">{copied ? <Check size={15} /> : <Link2 size={15} />}</GlassButton>
              {isModal && <GlassButton onClick={onClose} aria-label="Fermer"><X size={16} /></GlassButton>}
            </div>

            <div className="relative flex items-start gap-4 sm:gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-white/12 p-2 ring-1 ring-white/20 backdrop-blur-md sm:h-[72px] sm:w-[72px]">
                {logo ? <img src={logo} alt="" className="h-full w-full object-contain drop-shadow-md" /> : <span className="text-lg font-extrabold text-white">{companyName.slice(0, 2).toUpperCase()}</span>}
              </div>

              <div className="min-w-0 flex-1 pr-20">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#7FE8E1]">{companyName}</p>
                  {statusMeta ? <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.cls}`}>{statusMeta.label}</span> : <GlassBadge {...headerBadge} />}
                </div>
                <h1 className="mt-1.5 break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-[28px]">{offer.title}</h1>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <HeaderPill icon={FileText}>{OFFER_TYPE_LABEL[offer.offer_type] || offer.offer_type || "Opportunité"}</HeaderPill>
                  {duration && <HeaderPill icon={Clock}>{duration}</HeaderPill>}
                  {offer.remote && <HeaderPill icon={Wifi}>Télétravail</HeaderPill>}
                </div>
              </div>
            </div>
          </header>

          {/* ===== INFOS ===== */}
          <div className="space-y-4 border-b border-slate-100 p-5 dark:border-white/10 sm:px-8 sm:py-6">
            <div className="grid gap-3 sm:grid-cols-2">
              {location && <InfoCell icon={MapPin} label="Localisation" value={location} />}
              {salary && <InfoCell icon={Banknote} label="Rémunération" value={salary} />}
              {offer.application_deadline && <InfoCell icon={Calendar} label="Date limite" value={formatDate(offer.application_deadline)} />}
              {duration && <InfoCell icon={Clock} label="Durée" value={duration} />}
            </div>
            {progress !== null && <ProgressBlock label={`Réponse avant le ${formatDate(offer.application_deadline)}`} hint={progressHint} value={progress} tone={progressTone} />}
          </div>

          {/* ===== DESCRIPTION ===== */}
          <Section title="Description du poste">
            <div className="rounded-2xl bg-[#F3F6FC] p-5 dark:bg-[#0A1230]">
              <p className={`whitespace-pre-line text-sm font-medium leading-7 text-slate-600 dark:text-slate-300 ${isDescriptionExpanded ? "" : "line-clamp-4"}`}>
                {offer.description || "Aucune description renseignée."}
              </p>
              {offer.description && offer.description.length > 200 && (
                <button onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)} className="mt-3 text-sm font-bold text-[#0F9691] hover:underline dark:text-[#16B8B1]">
                  {isDescriptionExpanded ? "Voir moins" : "Voir plus"}
                </button>
              )}
            </div>

            {techs.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-3 text-sm font-extrabold text-[#0B1F33] dark:text-white">Compétences recherchées</h3>
                <div className="flex flex-wrap gap-2">
                  {techs.map((skill, index) => {
                    const skillName = typeof skill === "string" ? skill : skill.name || skill.label || JSON.stringify(skill);
                    return <span key={`${skillName}-${index}`} className="rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-[13px] font-bold text-[#0F9691] dark:text-[#16B8B1]">{skillName}</span>;
                  })}
                </div>
              </div>
            )}
          </Section>

          {/* ===== CANDIDATURE ===== */}
          {isCompany ? (
            <Section title="Aperçu entreprise" hint="Vous consultez cette offre en tant qu'entreprise : la candidature est réservée aux talents." />
          ) : !application ? (
            <Section innerRef={applyRef} title="Postuler à cette offre" hint="Votre portfolio, votre CV et un message : trois étapes.">
              {expired && <div className="mb-5 rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">Cette offre est clôturée : les candidatures ne sont plus acceptées.</div>}
              {error && <div role="alert" className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">{error}</div>}

              <ul className="mb-7 grid gap-2 sm:grid-cols-3">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 rounded-2xl bg-[#F3F6FC] px-3.5 py-3 text-xs font-bold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${item.ok ? "bg-[#16B8B1] text-[#0B1F33]" : item.optional ? "bg-slate-200 text-slate-400 dark:bg-white/10" : "bg-amber-100 text-amber-600"}`}>
                      {item.ok ? <Check size={12} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    {item.label}
                  </li>
                ))}
              </ul>

              <form onSubmit={submitApplication} className="space-y-7">
                <div>
                  <Label>Portfolio</Label>
                  {portfolio ? (
                    <FileRow title={portfolio.title || "Mon portfolio"} text="Sera partagé avec l'entreprise" action={<Link to="/profile" onClick={(event) => { if (isModal) event.preventDefault(); }} className={smallAction}>Modifier</Link>} />
                  ) : (
                    <div className="rounded-2xl bg-amber-50 p-4 text-sm font-medium leading-6 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                      Aucun portfolio associé à votre profil. <Link to="/profile" onClick={(event) => { if (isModal) event.preventDefault(); }} className="font-bold underline underline-offset-4">Compléter mon profil</Link>
                    </div>
                  )}
                </div>

                <div>
                  <Label>Curriculum vitæ</Label>
                  {user?.cv_path && useExistingCv ? (
                    <FileRow title="CV enregistré" text="Le CV de votre profil sera utilisé" action={<button type="button" onClick={() => setUseExistingCv(false)} className={smallAction}>Choisir un autre CV</button>} />
                  ) : (
                    <div>
                      {!user?.cv_path && <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Aucun CV enregistré : ajoutez un document pour continuer.</p>}
                      <label
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition ${dragging ? "border-[#16B8B1] bg-[#16B8B1]/10" : "border-slate-300 bg-[#F3F6FC]/60 hover:border-[#16B8B1] dark:border-white/15 dark:bg-[#0A1230]"}`}
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F9691] shadow-sm dark:bg-white/10 dark:text-[#16B8B1]"><UploadCloud size={20} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-extrabold text-[#0B1F33] dark:text-white">{cvFile ? cvFile.name : "Glissez votre CV ici ou parcourez"}</p>
                          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">PDF, DOC ou DOCX · 5 Mo maximum</p>
                        </div>
                        <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(event) => { pickFile(event.target.files?.[0] || null); event.target.value = ""; }} />
                      </label>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="cover-letter" optional>Lettre de motivation</Label>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => generateLetter()} className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F33] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0F9691] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white">
                      <Wand2 size={13} /> Générer un brouillon
                    </button>
                    <div className="flex rounded-full bg-slate-100 p-0.5 dark:bg-white/10">
                      {TONES.map((t) => (
                        <button key={t.id} type="button" onClick={() => setTone(t.id)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${tone === t.id ? "bg-white text-[#0B1F33] shadow-sm dark:bg-[#16B8B1]" : "text-slate-500 dark:text-slate-300"}`}>{t.label}</button>
                      ))}
                    </div>
                  </div>
                  <textarea id="cover-letter" rows={6} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} placeholder="Présentez votre motivation…" className={`${inputClass} resize-y leading-7`} />
                  <p className="mt-1.5 text-right text-xs font-medium text-slate-400">{coverLetter.length} caractères · brouillon enregistré automatiquement</p>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
                  <SecondaryButton type="button" onClick={handleClose}>Annuler</SecondaryButton>
                  <PrimaryButton type="submit" disabled={applying || expired || (!useExistingCv && !cvFile)}>
                    {applying ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B1F33]/30 border-t-[#0B1F33]" />Envoi en cours…</> : "Envoyer ma candidature"}
                  </PrimaryButton>
                </div>
              </form>
            </Section>
          ) : (
            <Section title="Votre candidature" hint={`Envoyée à ${companyName}`}>
              {application.status === "rejected" ? (
                <div className="rounded-2xl bg-rose-50 p-4 dark:bg-rose-500/10">
                  <p className="text-sm font-extrabold text-rose-800 dark:text-rose-300">Cette candidature n'a pas été retenue.</p>
                  <p className="mt-1 text-sm font-medium leading-6 text-rose-700 dark:text-rose-300/80">Vous pouvez continuer à explorer les autres opportunités.</p>
                </div>
              ) : (
                <div className="flex items-start">
                  {TIMELINE_STEPS.map((step, index) => {
                    const stepNumber = index + 1;
                    const done = stepNumber <= currentStep;
                    const last = index === TIMELINE_STEPS.length - 1;
                    return (
                      <React.Fragment key={step.key}>
                        <div className="flex min-w-0 flex-1 flex-col items-center">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold transition ${done ? "bg-gradient-to-br from-[#0B2235] to-[#0F8F8A] text-white shadow-md dark:from-[#16B8B1] dark:to-[#16B8B1] dark:text-[#0B1F33]" : "border border-slate-200 bg-white text-slate-400 dark:border-white/10 dark:bg-transparent dark:text-slate-500"}`}>
                            {done ? "✓" : stepNumber}
                          </div>
                          <span className={`mt-2.5 max-w-[76px] text-center text-[10px] font-bold leading-4 sm:max-w-none sm:text-xs ${done ? "text-[#0B1F33] dark:text-white" : "text-slate-400 dark:text-slate-500"}`}>{step.label}</span>
                        </div>
                        {!last && <div className={`mt-[19px] h-0.5 min-w-2 flex-1 rounded-full ${stepNumber < currentStep ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10"}`} />}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {application.status === "interview" && application.interview_at && (
                <div className="mt-6 rounded-2xl bg-amber-50 p-4 dark:bg-amber-500/10">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Entretien programmé</p>
                  <p className="mt-1 text-sm font-extrabold text-[#0B1F33] dark:text-white">
                    {formatDate(application.interview_at)} à {new Date(application.interview_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Indian/Antananarivo" })}
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Consultez les détails et les mises à jour.</p>
                <PrimaryButton type="button" onClick={() => setShowApplicationDetail(true)} className="!py-2.5">Voir les détails</PrimaryButton>
              </div>
            </Section>
          )}

          {/* ===== BARRE D'ACTION COLLANTE ===== */}
          {!isCompany && !application && !expired && (
            <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-slate-100 bg-white/90 px-5 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#131E47]/90 sm:px-8">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{offer.title}</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{progressHint ? `Candidatures : ${progressHint.toLowerCase()}` : companyName}</p>
              </div>
              <PrimaryButton type="button" onClick={() => applyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="!px-5 !py-2.5">
                Postuler <ChevronRight size={15} />
              </PrimaryButton>
            </div>
          )}
        </div>
      )}
    </>
  );

  if (isModal) {
    const hasSidePanel = showApplicationDetail && application?.id;
    return (
      <div className={`${JAKARTA} fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6`} role="dialog" aria-modal="true">
        <JakartaStyle />
        <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 bg-[#0B1F33]/55 backdrop-blur-sm" />
        <div className={`relative z-10 flex w-full items-stretch justify-center gap-4 ${hasSidePanel ? "max-w-[1200px]" : "max-w-3xl"}`}>
          <div className={`tsc-in flex max-h-[92vh] flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_100px_rgba(6,20,31,0.3)] dark:bg-[#131E47] ${hasSidePanel ? "hidden w-full max-w-xl lg:flex lg:w-1/2" : "w-full"}`}>
            <div className="min-h-0 flex-1 overflow-y-auto">{Content}</div>
          </div>
          {hasSidePanel && (
            <div className="hidden max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_100px_rgba(6,20,31,0.3)] dark:bg-[#131E47] lg:flex lg:w-1/2">
              <ApplicationDetailModal applicationId={application.id} onClose={() => setShowApplicationDetail(false)} embedded />
            </div>
          )}
        </div>
        {hasSidePanel && (
          <div className="lg:hidden">
            <ApplicationDetailModal applicationId={application.id} onClose={() => setShowApplicationDetail(false)} />
          </div>
        )}
        <SuccessModal open={showSuccessModal} onClose={() => { setShowSuccessModal(false); if (isModal) onClose?.(); else navigate("/job-offers"); }} title="Candidature envoyée !" message={`Votre candidature a bien été transmise à ${companyName}.`} primaryLabel="Voir mes candidatures" primaryLink="/my-activity" />
      </div>
    );
  }

  return (
    <div className={`${JAKARTA} relative min-h-screen bg-[#F3F6FC] dark:bg-[#0A1230]`}>
      <JakartaStyle />
      <div className="relative mx-auto max-w-3xl overflow-hidden bg-white shadow-xl dark:bg-[#131E47] sm:my-6 sm:rounded-[28px]">
        <button type="button" onClick={() => navigate("/job-offers")} className="absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25"><ArrowLeft size={13} /> Retour aux offres</button>
        <div className="pt-0">{Content}</div>
      </div>
      <SuccessModal open={showSuccessModal} onClose={() => { setShowSuccessModal(false); navigate("/job-offers"); }} title="Candidature envoyée !" message={`Votre candidature a bien été transmise à ${companyName}.`} primaryLabel="Voir mes candidatures" primaryLink="/my-activity" />
    </div>
  );
}