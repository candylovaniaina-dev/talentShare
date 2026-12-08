import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, Plus, Loader2, AlertCircle, GraduationCap, RotateCcw, MapPin, Globe,
  Calendar, Laptop, Banknote, Clock, FileText, Check, ShieldCheck, Tag,
  Building2, Zap, CircleDashed, CheckCircle2,
} from "lucide-react";
import api from "../../services/api";
import { useModalBehavior } from "../ui/Modal";

export const JOB_OFFER_TYPES = [
  { value: "internship", label: "Stage", hint: "Durée déterminée", icon: GraduationCap, accent: "blue" },
  { value: "apprenticeship", label: "Alternance", hint: "Rythme école / entreprise", icon: RotateCcw, accent: "violet" },
  { value: "fixed_term", label: "CDD", hint: "Contrat à durée déterminée", icon: Calendar, accent: "amber" },
  { value: "permanent", label: "Recrutement permanent", hint: "CDI · sans date de fin", icon: ShieldCheck, accent: "teal" },
];

const ACCENT = {
  blue: { tile: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]", glow: "shadow-[0_14px_24px_-10px_rgba(79,155,240,0.8)]", hex: "#4F9BF0" },
  violet: { tile: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]", glow: "shadow-[0_14px_24px_-10px_rgba(139,124,240,0.8)]", hex: "#8B7CF0" },
  amber: { tile: "from-[#FFD479] to-[#F5A524] text-[#5A3500]", glow: "shadow-[0_14px_24px_-10px_rgba(245,165,36,0.8)]", hex: "#F5A524" },
  teal: { tile: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]", glow: "shadow-[0_14px_24px_-10px_rgba(22,184,177,0.85)]", hex: "#16B8B1" },
};

const DEFAULT_MONTHS = { internship: 3, apprenticeship: 12, fixed_term: 6 };
const DURATION_CHOICES = {
  internship: [2, 3, 4, 6],
  apprenticeship: [6, 12, 24, 36],
  fixed_term: [3, 6, 12, 18, 24],
};

const SALARY_PRESETS = [
  { label: "300 – 500 K", min: "300000", max: "500000" },
  { label: "500 – 800 K", min: "500000", max: "800000" },
  { label: "800 K – 1,2 M", min: "800000", max: "1200000" },
  { label: "1,2 – 2 M", min: "1200000", max: "2000000" },
];

const DEADLINE_PRESETS = [
  { label: "15 jours", days: 15 },
  { label: "1 mois", days: 30 },
  { label: "2 mois", days: 60 },
  { label: "3 mois", days: 90 },
];

const SECTION_IDS = ["sec-type", "sec-job", "sec-contract", "sec-pay", "sec-place"];

const inputCls =
  "w-full rounded-xl border border-[#0B3445]/12 bg-white/90 px-4 py-3 text-sm font-medium text-[#0B3445] placeholder:text-[#0B3445]/40 outline-none transition-all duration-200 " +
  "hover:border-[#0B3445]/25 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15";

// Formate les nombres (ex: 400000 -> 400 000)
const formatNumber = (value) => {
  if (value === "" || value === null || value === undefined) return "";
  const num = String(value).replace(/\s/g, "").replace(/\D/g, "");
  if (!num) return "";
  return num.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

// Nettoie la valeur avant l'envoi
const cleanNumber = (value) => {
  if (!value) return "";
  return String(value).replace(/\s/g, "");
};

const fmtLong = (d) =>
  d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

const isoInDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
};

const TEAL_GRAD = "linear-gradient(135deg,#7CF0E8,#16B8B1)";

/* ============================================ */
/* Briques                                      */
/* ============================================ */
function Field({ id, label, icon: Icon, error, hint, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#0B3445]/70">
        {Icon && <Icon size={13} className="text-[#16B8B1]" />}
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
          <AlertCircle size={13} /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#0B3445]/45">{hint}</p>
      ) : null}
    </div>
  );
}

function Panel({ id, n, done, icon: Icon, title, text, children, delay = 0 }) {
  return (
    <section
      id={id}
      className="ts-anim ts-enter scroll-mt-4 rounded-[26px] border border-white/90 bg-white/70 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_20px_44px_-28px_rgba(11,52,69,0.35)] sm:p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5 flex items-center gap-3.5">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#06303A] transition-all duration-500"
          style={{
            background: done ? TEAL_GRAD : "linear-gradient(135deg,#2B6B88,#0B3445)",
            color: done ? "#06303A" : "#BFF6EF",
            boxShadow: done ? "0 12px 22px -10px rgba(22,184,177,.9)" : "0 12px 22px -10px rgba(11,52,69,.7)",
          }}
        >
          {done ? <Check size={18} strokeWidth={3} /> : <Icon size={18} strokeWidth={1.9} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold text-[#0B3445]">{title}</h3>
          {text && <p className="mt-0.5 text-xs font-medium text-[#0B3445]/50">{text}</p>}
        </div>
        <span className="text-[11px] font-extrabold text-[#0B3445]/30">Étape {n}/5</span>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Tile({ active, onClick, label, hint, icon: Icon, accent }) {
  const a = ACCENT[accent];
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group relative flex flex-col items-center gap-2.5 overflow-hidden rounded-[22px] p-4 text-center ring-1 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
        active
          ? "-translate-y-1 bg-white ring-[#16B8B1] shadow-[0_22px_36px_-20px_rgba(22,184,177,0.7)]"
          : "bg-white/60 ring-white hover:-translate-y-1 hover:bg-white/95 hover:shadow-[0_20px_34px_-22px_rgba(11,52,69,0.4)]"
      }`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-8 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full opacity-30 blur-2xl transition group-hover:opacity-50" style={{ background: a.hex }} />
      <span className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/40 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${a.tile} ${a.glow}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/40 via-white/0 to-transparent" />
        <Icon size={24} strokeWidth={1.8} className="relative" />
      </span>
      <span className="relative min-w-0">
        <span className="block text-[13px] font-extrabold text-[#0B3445]">{label}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#0B3445]/45">{hint}</span>
      </span>
      {active && (
        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full text-[#06303A]" style={{ background: TEAL_GRAD, animation: "ts-pop .35s cubic-bezier(.2,1.4,.4,1) both" }}>
          <Check size={11} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

function SwitchRow({ checked, onChange, icon: Icon, title, text }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`flex w-full items-center gap-3.5 rounded-[22px] p-4 text-left ring-1 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
        checked ? "bg-[#16B8B1]/10 ring-[#16B8B1]/40" : "bg-white/60 ring-white hover:bg-white/95"
      }`}
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300"
        style={{ background: checked ? TEAL_GRAD : "linear-gradient(135deg,#2B6B88,#0B3445)", color: checked ? "#06303A" : "#BFF6EF", transform: checked ? "scale(1.06)" : "none" }}
      >
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-[#0B3445]">{title}</span>
        <span className="block text-xs text-[#0B3445]/55">{text}</span>
      </span>
      <span className="relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300" style={{ background: checked ? TEAL_GRAD : "#CBD5E1" }}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all duration-300 ${checked ? "left-6" : "left-1"}`} />
      </span>
    </button>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
        active ? "text-[#06303A] shadow-md" : "bg-white/80 text-[#0B3445]/65 ring-1 ring-white hover:bg-white"
      }`}
      style={active ? { background: TEAL_GRAD, boxShadow: "0 10px 18px -10px rgba(22,184,177,.9)" } : undefined}
    >
      {children}
    </button>
  );
}

function Row({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex shrink-0 items-center gap-1.5 text-[#0B3445]/45">
        {Icon && <Icon size={12} className="text-[#16B8B1]" />}
        {label}
      </dt>
      <dd className="text-right font-bold text-[#0B3445]">{value || "—"}</dd>
    </div>
  );
}

function Ring({ value }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
        <defs>
          <linearGradient id="ts-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7CF0E8" />
            <stop offset="100%" stopColor="#16B8B1" />
          </linearGradient>
        </defs>
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(11,52,69,0.08)" strokeWidth="5" />
        <circle
          cx="28" cy="28" r={r} fill="none" stroke="url(#ts-ring-grad)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * value) / 100}
          style={{ transition: "stroke-dashoffset .6s cubic-bezier(.4,0,.2,1)" }}
        />
      </svg>
      <span className="absolute text-[11px] font-extrabold text-[#0B3445]">{value}%</span>
    </span>
  );
}

/* ============================================ */
/* Modale                                       */
/* ============================================ */
export default function CreateJobOfferModal({ company, presetType = "internship", onClose, onSuccess }) {
  const initialType = JOB_OFFER_TYPES.some((t) => t.value === presetType) ? presetType : "internship";

  const [form, setForm] = useState({
    title: "",
    description: "",
    offer_type: initialType,
    duration_months: DEFAULT_MONTHS[initialType] ?? "",
    trial_enabled: true,
    remote: false,
    country: "Madagascar",
    city: "",
    application_deadline: "",
    salary_min: "",
    salary_max: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [activeSection, setActiveSection] = useState("sec-type");

  const scrollRef = useRef(null);
  const panelRef = useRef(null);
  const downOnOverlay = useRef(false);

  // Échap, scroll, focus piégé, retour du focus ; fermeture impossible pendant l'envoi
  useModalBehavior(panelRef, { onClose, busy: saving });

  const update = (key, value) => {
    setForm((c) => ({ ...c, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Mise à jour spéciale pour les salaires avec formatage
  const updateSalary = (key, value) => {
    const formatted = formatNumber(value);
    setForm((c) => ({ ...c, [key]: formatted }));
    if (fieldErrors.salary) setFieldErrors((e) => ({ ...e, salary: undefined }));
  };

  const isPermanent = ["permanent", "first_job"].includes(form.offer_type);
  const needsDuration = !isPermanent;

  const changeType = (value) => {
    setForm((c) => ({
      ...c,
      offer_type: value,
      duration_months: DEFAULT_MONTHS[value] ?? "",
    }));
    setFieldErrors((e) => ({ ...e, duration_months: undefined }));
  };

  /* Suivi de la section visible */
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActiveSection(vis.target.id);
      },
      { root, rootMargin: "-5% 0px -65% 0px" }
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [needsDuration]);

  const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const errs = {};
    if (form.title.trim().length < 5) errs.title = "Le titre doit faire au moins 5 caractères.";
    if (form.description.trim().length < 20) errs.description = "La description doit faire au moins 20 caractères.";

    const months = Number(form.duration_months);
    if (needsDuration && (!months || months < 1 || months > 60)) {
      errs.duration_months = "Indiquez une durée entre 1 et 60 mois.";
    }

    // On nettoie les espaces avant de convertir en nombre
    const min = cleanNumber(form.salary_min) === "" ? null : Number(cleanNumber(form.salary_min));
    const max = cleanNumber(form.salary_max) === "" ? null : Number(cleanNumber(form.salary_max));

    if (min !== null && max !== null && max < min) {
      errs.salary = "La rémunération maximale doit être supérieure au minimum.";
    }

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      const firstId = errs.title || errs.description ? "sec-job" : errs.duration_months ? "sec-contract" : "sec-pay";
      goTo(firstId);
      return;
    }
    setFieldErrors({});

    setSaving(true);
    try {
      const payload = {
        company_id: company.id,
        title: form.title.trim(),
        description: form.description.trim(),
        offer_type: form.offer_type,
        remote: form.remote,
        country: form.country,
        city: form.city || null,
        status: "published",
        application_deadline: form.application_deadline || null,
        duration_months: needsDuration ? months : null,
        duration_text: needsDuration ? `${months} mois` : null,
        trial_enabled: isPermanent ? form.trial_enabled : false,
        salary_min: min,
        salary_max: max,
      };
      if (min !== null || max !== null) payload.currency = "MGA";

      await api.post("/job-offers", payload);

      // Le parent ferme cette modale et affiche le toast de succès
      onSuccess();
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(
        (errors && Object.values(errors).flat()[0]) ||
          err.response?.data?.message ||
          "Impossible de publier l'offre."
      );
      setSaving(false);
    }
  };

  const choices = DURATION_CHOICES[form.offer_type] || [];

  /* ---------- Données de l'aperçu ---------- */
  const typeInfo = JOB_OFFER_TYPES.find((t) => t.value === form.offer_type) || JOB_OFFER_TYPES[0];
  const typeAccent = ACCENT[typeInfo.accent];
  const salaryText =
    form.salary_min && form.salary_max ? `${form.salary_min} – ${form.salary_max} Ar/mois`
    : form.salary_min ? `Dès ${form.salary_min} Ar/mois`
    : form.salary_max ? `Jusqu'à ${form.salary_max} Ar/mois`
    : "";
  const placeText = [form.city, form.country].filter(Boolean).join(", ");
  const descLen = form.description.trim().length;
  const monthsNum = Number(form.duration_months);

  const checklist = [
    { label: "Intitulé du poste", ok: form.title.trim().length >= 5 },
    { label: "Description (20 car. min.)", ok: descLen >= 20 },
    { label: "Ville", ok: Boolean(form.city) },
    { label: "Date limite", ok: Boolean(form.application_deadline) },
    { label: "Rémunération", ok: Boolean(form.salary_min || form.salary_max) },
  ];
  const progress = Math.round((checklist.filter((c) => c.ok).length / checklist.length) * 100);

  const missing = [
    form.title.trim().length < 5 && "l'intitulé",
    descLen < 20 && "la description",
    needsDuration && !(monthsNum >= 1 && monthsNum <= 60) && "la durée",
  ].filter(Boolean);

  const navItems = [
    { id: "sec-type", label: "Type de recrutement", done: true },
    { id: "sec-job", label: "Le poste", done: form.title.trim().length >= 5 && descLen >= 20 },
    { id: "sec-contract", label: needsDuration ? "Durée du contrat" : "Période d'essai", done: needsDuration ? monthsNum >= 1 && monthsNum <= 60 : true },
    { id: "sec-pay", label: "Candidature et rémunération", done: Boolean(form.application_deadline || form.salary_min || form.salary_max) },
    { id: "sec-place", label: "Lieu de travail", done: Boolean(form.city) },
  ];

  const modal = (
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#0B3445]/35 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-md sm:items-center sm:p-4"
      onMouseDown={(e) => { downOnOverlay.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnOverlay.current && !saving) onClose(); }}
    >
      <style>{`
        @keyframes ts-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
        @keyframes ts-enter{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        @keyframes ts-modal{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
        @keyframes ts-modal-d{from{opacity:0;transform:translateY(18px) scale(.975)}to{opacity:1;transform:none}}
        @keyframes ts-shine{0%{transform:translateX(-120%)}100%{transform:translateX(220%)}}
        @keyframes ts-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
        .ts-enter{animation:ts-enter .45s cubic-bezier(.2,.8,.2,1) both}
        .ts-modal{animation:ts-modal .3s cubic-bezier(.2,.8,.2,1) both}
        @media (min-width:640px){.ts-modal{animation:ts-modal-d .3s cubic-bezier(.2,.8,.2,1) both}}
        .ts-shake{animation:ts-shake .4s ease-in-out}
        .ts-shine::after{content:"";position:absolute;inset:0;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);animation:ts-shine 2.8s ease-in-out infinite}
        @media (prefers-reduced-motion:reduce){.ts-anim,.ts-enter,.ts-modal,.ts-shake,.ts-shine::after{animation:none!important}}
      `}</style>

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-offer-title"
        aria-busy={saving || undefined}
        tabIndex={-1}
        className="ts-modal flex h-[96dvh] w-full max-w-[1280px] flex-col overflow-hidden rounded-t-[28px] bg-[#F4FAFD]/95 shadow-[0_40px_100px_-30px_rgba(11,52,69,0.65)] outline-none ring-1 ring-white sm:h-[min(92vh,860px)] sm:rounded-[32px]"
      >
        {/* En-tête */}
        <header className="relative flex shrink-0 items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] px-5 py-4 sm:px-7">
          <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/60 blur-2xl" />
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#0F9691] shadow-sm">
            <FileText size={19} />
          </span>
          <div className="relative min-w-0 flex-1">
            <h2 id="job-offer-title" className="truncate text-[16px] font-extrabold tracking-tight text-[#0B3445]">
              Publier une offre de recrutement
            </h2>
            <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[#0B3445]/60">
              <Building2 size={12} className="text-[#0F9691]" />
              {company?.name || "Votre entreprise"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fermer"
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/75 text-[#0B3445] transition hover:rotate-90 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-hidden xl:grid-cols-[220px_1fr_360px]">

          {/* Navigation des étapes */}
          <aside className="hidden min-h-0 flex-col justify-between border-r border-[#0B3445]/8 bg-white/50 p-5 xl:flex">
            <nav aria-label="Étapes du formulaire">
              <p className="mb-3 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0B3445]/40">Étapes</p>
              <ol className="relative space-y-1">
                <span className="pointer-events-none absolute bottom-5 left-[21px] top-5 w-px bg-[#0B3445]/10" />
                {navItems.map((item, i) => {
                  const on = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => goTo(item.id)}
                        aria-current={on ? "step" : undefined}
                        className={`relative flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left text-[13px] font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
                          on ? "bg-[#16B8B1]/12 text-[#0B3445]" : "text-[#0B3445]/55 hover:bg-white/80 hover:text-[#0B3445]"
                        }`}
                      >
                        <span
                          className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold transition-all duration-300 ${
                            item.done ? "text-[#06303A]" : on ? "bg-[#0B3445] text-white ring-4 ring-[#16B8B1]/20" : "bg-[#0B3445]/10 text-[#0B3445]/50"
                          }`}
                          style={item.done ? { background: TEAL_GRAD } : undefined}
                        >
                          {item.done ? <Check size={12} strokeWidth={3} /> : i + 1}
                        </span>
                        <span className="min-w-0 leading-4">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <p className="rounded-2xl bg-[#16B8B1]/10 p-3.5 text-xs leading-5 text-[#0B6F6B]">
              <Zap size={13} className="mb-1" />
              Les champs marqués d'un * sont obligatoires. Le reste améliore la visibilité de votre offre.
            </p>
          </aside>

          {/* Formulaire */}
          <div ref={scrollRef} className="min-h-0 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
            {error && (
              <div key={error} role="alert" className="ts-anim ts-shake mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form id="job-offer-form" onSubmit={submit} noValidate className="mx-auto max-w-4xl space-y-5">
              <Panel id="sec-type" n={1} done icon={Tag} title="Type de recrutement" text="Le contrat détermine les champs suivants." delay={0}>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {JOB_OFFER_TYPES.map((opt) => (
                    <Tile
                      key={opt.value}
                      active={form.offer_type === opt.value}
                      onClick={() => changeType(opt.value)}
                      label={opt.label}
                      hint={opt.hint}
                      icon={opt.icon}
                      accent={opt.accent}
                    />
                  ))}
                </div>
              </Panel>

              <Panel id="sec-job" n={2} done={navItems[1].done} icon={FileText} title="Le poste" text="Un intitulé clair et une description précise." delay={60}>
                <Field id="offer-title" label="Intitulé du poste *" icon={Tag} error={fieldErrors.title}>
                  <input
                    id="offer-title"
                    data-autofocus
                    required
                    value={form.title}
                    onChange={(e) => update("title", e.target.value)}
                    placeholder="Ex. Développeur web junior"
                    aria-invalid={!!fieldErrors.title}
                    aria-describedby={fieldErrors.title ? "offer-title-error" : undefined}
                    className={`${inputCls} ${fieldErrors.title ? "!border-rose-400 !ring-rose-500/10" : ""}`}
                  />
                </Field>

                <Field id="offer-description" label="Description *" icon={FileText} error={fieldErrors.description}>
                  <textarea
                    id="offer-description"
                    required
                    rows={6}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    placeholder="Missions, profil recherché, compétences attendues…"
                    aria-invalid={!!fieldErrors.description}
                    aria-describedby={fieldErrors.description ? "offer-description-error" : undefined}
                    className={`${inputCls} resize-y ${fieldErrors.description ? "!border-rose-400 !ring-rose-500/10" : ""}`}
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#0B3445]/[0.07]">
                      <span
                        className="block h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, (descLen / 20) * 100)}%`,
                          background: descLen < 20 ? "linear-gradient(90deg,#FFD479,#F5A524)" : TEAL_GRAD,
                        }}
                      />
                    </span>
                    <span className={`text-[11px] font-bold ${descLen < 20 ? "text-amber-600" : "text-[#0B3445]/45"}`}>
                      {form.description.length} caractères · 20 minimum
                    </span>
                  </div>
                </Field>
              </Panel>

              {needsDuration ? (
                <Panel id="sec-contract" n={3} done={navItems[2].done} icon={Clock} title="Durée du contrat" text="Stage, alternance ou CDD." delay={120}>
                  <Field id="offer-duration" label="Durée (en mois) *" icon={Clock} error={fieldErrors.duration_months}>
                    <div className="flex flex-wrap items-center gap-2">
                      {choices.map((m) => (
                        <Chip key={m} active={Number(form.duration_months) === m} onClick={() => update("duration_months", m)}>
                          {m} mois
                        </Chip>
                      ))}
                      <input
                        id="offer-duration"
                        type="number"
                        min="1"
                        max="60"
                        value={form.duration_months}
                        onChange={(e) => update("duration_months", e.target.value)}
                        aria-label="Durée en mois"
                        aria-invalid={!!fieldErrors.duration_months}
                        className={`${inputCls} !w-24 ${fieldErrors.duration_months ? "!border-rose-400" : ""}`}
                      />
                      <span className="text-xs text-[#0B3445]/50">mois</span>
                    </div>
                  </Field>
                  <p className="flex items-start gap-2 rounded-2xl bg-[#16B8B1]/10 px-4 py-3 text-xs leading-5 text-[#0B6F6B]">
                    <Zap size={14} className="mt-0.5 shrink-0" />
                    <span>À l'embauche, la date de fin est calculée automatiquement : date de début + {form.duration_months || "…"} mois.</span>
                  </p>
                </Panel>
              ) : (
                <Panel id="sec-contract" n={3} done icon={ShieldCheck} title="Période d'essai" text="Souhaitez-vous une période d'essai ?" delay={120}>
                  <SwitchRow
                    checked={form.trial_enabled}
                    onChange={() => update("trial_enabled", !form.trial_enabled)}
                    icon={ShieldCheck}
                    title="Période d'essai d'1 mois"
                    text="Après l'essai, vous confirmez le talent en CDI (sans date de fin)."
                  />
                </Panel>
              )}

              <Panel id="sec-pay" n={4} done={navItems[3].done} icon={Banknote} title="Candidature et rémunération" text="Date limite et fourchette de rémunération." delay={180}>
                <Field id="offer-deadline" label="Date limite de candidature" icon={Calendar}>
                  <input
                    id="offer-deadline"
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.application_deadline}
                    onChange={(e) => update("application_deadline", e.target.value)}
                    className={inputCls}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {DEADLINE_PRESETS.map((p) => {
                      const v = isoInDays(p.days);
                      return (
                        <Chip key={p.days} active={form.application_deadline === v} onClick={() => update("application_deadline", v)}>
                          +{p.label}
                        </Chip>
                      );
                    })}
                  </div>
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="offer-salary-min" label="Rémunération minimum (Ar / mois)" icon={Banknote}>
                    <input
                      id="offer-salary-min"
                      type="text"
                      inputMode="numeric"
                      value={form.salary_min}
                      onChange={(e) => updateSalary("salary_min", e.target.value)}
                      placeholder="Ex: 400 000"
                      className={`${inputCls} ${fieldErrors.salary ? "!border-rose-400" : ""}`}
                    />
                  </Field>
                  <Field id="offer-salary-max" label="Rémunération maximum (Ar / mois)" icon={Banknote} error={fieldErrors.salary}>
                    <input
                      id="offer-salary-max"
                      type="text"
                      inputMode="numeric"
                      value={form.salary_max}
                      onChange={(e) => updateSalary("salary_max", e.target.value)}
                      placeholder="Ex: 600 000"
                      aria-invalid={!!fieldErrors.salary}
                      className={`${inputCls} ${fieldErrors.salary ? "!border-rose-400" : ""}`}
                    />
                  </Field>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-[#0B3445]/40">Fourchettes rapides (Ar / mois)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SALARY_PRESETS.map((p) => (
                      <Chip
                        key={p.label}
                        active={cleanNumber(form.salary_min) === p.min && cleanNumber(form.salary_max) === p.max}
                        onClick={() => {
                          setForm((c) => ({ ...c, salary_min: formatNumber(p.min), salary_max: formatNumber(p.max) }));
                          setFieldErrors((e) => ({ ...e, salary: undefined }));
                        }}
                      >
                        {p.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              </Panel>

              <Panel id="sec-place" n={5} done={navItems[4].done} icon={MapPin} title="Lieu de travail" text="Où le poste sera-t-il exercé ?" delay={240}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="offer-city" label="Ville" icon={MapPin}>
                    <input id="offer-city" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Antananarivo" className={inputCls} />
                  </Field>
                  <Field id="offer-country" label="Pays" icon={Globe}>
                    <input id="offer-country" value={form.country} onChange={(e) => update("country", e.target.value)} className={inputCls} />
                  </Field>
                </div>

                <SwitchRow
                  checked={form.remote}
                  onChange={() => update("remote", !form.remote)}
                  icon={Laptop}
                  title="Télétravail possible"
                  text="Le poste peut être effectué à distance."
                />
              </Panel>
            </form>
          </div>

          {/* Aperçu en direct */}
          <aside className="hidden min-h-0 border-l border-[#0B3445]/8 bg-white/50 p-6 xl:block xl:overflow-y-auto">
            <div className="flex items-center gap-3">
              <Ring value={progress} />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#0B3445]">Aperçu de l'offre</p>
                <p className="text-xs text-[#0B3445]/50">
                  {progress === 100 ? "Votre offre est complète !" : "Complétez l'offre pour attirer plus de talents"}
                </p>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-[24px] bg-white shadow-[0_26px_44px_-26px_rgba(11,52,69,0.4)] ring-1 ring-white">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] p-5 pb-6">
                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/60 blur-2xl" />
                <span className={`relative inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br px-2.5 py-1.5 text-[10px] font-extrabold ${typeAccent.tile}`}>
                  <typeInfo.icon size={12} />
                  {typeInfo.label}
                </span>
                <h4 className={`relative mt-3 break-words text-lg font-extrabold leading-6 ${form.title ? "text-[#0B3445]" : "text-[#0B3445]/35"}`}>
                  {form.title || "Intitulé du poste"}
                </h4>
                <p className="relative mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#0B3445]/60">
                  <Building2 size={12} />
                  {company?.name || "Votre entreprise"}
                </p>
              </div>

              <div className="space-y-4 p-5">
                {form.description && (
                  <p className="line-clamp-4 text-xs leading-5 text-[#0B3445]/55">{form.description}</p>
                )}

                <dl className="space-y-2.5 text-xs">
                  <Row icon={Clock} label="Durée" value={needsDuration ? (form.duration_months ? `${form.duration_months} mois` : "") : "Sans date de fin"} />
                  {isPermanent && <Row icon={ShieldCheck} label="Essai" value={form.trial_enabled ? "1 mois" : "Aucun"} />}
                  <Row icon={MapPin} label="Lieu" value={placeText} />
                  <Row icon={Laptop} label="Télétravail" value={form.remote ? "Possible" : "Non"} />
                  <Row icon={Calendar} label="Limite" value={fmtLong(form.application_deadline)} />
                </dl>

                {salaryText && (
                  <div className="ts-shine relative overflow-hidden rounded-xl px-3.5 py-3 text-sm font-extrabold text-[#06303A]" style={{ background: TEAL_GRAD, boxShadow: "0 14px 24px -12px rgba(22,184,177,.9)" }}>
                    <span className="relative flex items-center gap-2">
                      <Banknote size={16} />
                      {salaryText}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <ul className="mt-5 space-y-2">
              {checklist.map((c) => (
                <li
                  key={c.label}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-300 ${
                    c.ok ? "bg-[#16B8B1]/12 text-[#0B6F6B]" : "bg-white/70 text-[#0B3445]/40"
                  }`}
                >
                  {c.ok ? <CheckCircle2 size={15} /> : <CircleDashed size={15} />}
                  {c.label}
                </li>
              ))}
            </ul>
          </aside>
        </div>

        {/* Pied */}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#0B3445]/8 bg-white/80 px-5 py-3.5 sm:px-8">
          <p className={`hidden items-center gap-2 text-xs font-bold sm:flex ${missing.length ? "text-amber-600" : "text-[#0B6F6B]"}`}>
            {missing.length ? (
              <>
                <AlertCircle size={14} />
                À compléter : {missing.join(", ")}
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                Prête à être publiée
              </>
            )}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#0B3445]/60 transition hover:bg-[#EAF8FF] hover:text-[#0B3445] disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="job-offer-form"
              disabled={saving}
              className="ts-shine relative inline-flex items-center gap-2 overflow-hidden rounded-xl px-7 py-2.5 text-sm font-extrabold text-[#06303A] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 active:translate-y-0 disabled:opacity-60"
              style={{ background: TEAL_GRAD, boxShadow: "0 14px 26px -12px rgba(22,184,177,.95)" }}
            >
              <span className="relative inline-flex items-center gap-2">
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                {saving ? "Publication…" : "Publier l'offre"}
              </span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}