/* Emplacement : src/pages/CreateCompanyPage.jsx (importé comme CompanyOnboarding)
 * Refonte UI/UX : mêmes champs, mêmes validations, mêmes appels API.
 * Direction Aqua : panneaux de verre sur le fond lumineux d'AppShell, aperçu en direct, progression.
 * Messages : toasts partagés (ui/Feedback -> ToastContext). Le toast de succès « Entreprise créée »
 * est émis par la page parente (CompanyProfile) via onCreated. */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Layers,
  MapPin,
  Globe,
  Phone,
  Users,
  Camera,
  X,
  Loader2,
  AlertCircle,
  ArrowRight,
  Check,
  ShieldCheck,
  Link2,
  ImagePlus,
} from "lucide-react";

import api from "../services/api";
import { notify as showToast } from "../components/ui/Feedback";
import { countries } from "../utils/countries";
import { cities } from "../utils/cities";

const SECTORS = ["Tech", "Finance", "Santé", "Éducation", "Commerce", "Industrie", "Autre"];

const COMPANY_SIZES = [
  { value: "1-10", label: "1–10", description: "Petite équipe" },
  { value: "11-50", label: "11–50", description: "Petite entreprise" },
  { value: "51-200", label: "51–200", description: "Entreprise moyenne" },
  { value: "201-500", label: "201–500", description: "Grande équipe" },
  { value: "501-1000", label: "501–1 000", description: "Grande entreprise" },
  { value: "1000+", label: "1 000+", description: "Grande organisation" },
];

/* ---------- Styles partagés ---------- */

const inputCls =
  "block w-full rounded-2xl border border-[#0B3445]/12 bg-white/85 px-4 py-3 text-sm font-medium text-[#0B3445] " +
  "shadow-[inset_0_2px_4px_rgba(11,52,69,0.04)] outline-none transition duration-200 placeholder:text-[#0B3445]/40 " +
  "hover:border-[#0B3445]/25 hover:bg-white " +
  "focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const labelCls = "mb-2 block text-[13px] font-extrabold text-[#0B3445]/80";

const glass =
  "rounded-[28px] border border-white/90 bg-white/70 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)]";

const TILE_IDLE = "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF] shadow-[0_12px_22px_-10px_rgba(11,52,69,0.7)]";
const TILE_DONE = "from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_22px_-10px_rgba(22,184,177,0.85)]";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Format du téléphone : 1 - 2 - 2 - 3 - 2 (ex : 0 34 46 824 29)
const formatPhoneNumber = (value) => {
  const numbers = value.replace(/\D/g, "");
  const truncated = numbers.slice(0, 10);

  const p1 = truncated.slice(0, 1);
  const p2 = truncated.slice(1, 3);
  const p3 = truncated.slice(3, 5);
  const p4 = truncated.slice(5, 8);
  const p5 = truncated.slice(8, 10);

  return [p1, p2, p3, p4, p5].filter(Boolean).join(" ");
};

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.co-root,.co-root *{font-family:'Plus Jakarta Sans',sans-serif}

@keyframes coRise{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:none}}
@keyframes coFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes coPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}
@keyframes coShine{from{transform:translateX(0) skewX(-20deg)}to{transform:translateX(520%) skewX(-20deg)}}
@keyframes coShimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}

/* "backwards" : après l'entrée, le survol (translateY) reprend la main */
.co-rise{animation:coRise .6s cubic-bezier(.22,1,.36,1) backwards}
.co-float{animation:coFloat 4.6s ease-in-out infinite}
.co-pop{animation:coPop .35s cubic-bezier(.2,.8,.2,1) both}
.co-shimmer{animation:coShimmer 2.2s ease-in-out infinite}
.co-btn:hover .co-shine{animation:coShine .9s ease}

@media (prefers-reduced-motion:reduce){
  .co-rise,.co-float,.co-pop,.co-shimmer{animation:none!important}
  .co-btn:hover .co-shine{animation:none}
}
`;

/* ============================================================
   COMPOSANTS
============================================================ */

function IconTile({ icon: Icon, done = false, size = 44, iconSize = 19, className = "" }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`relative flex shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br ring-1 ring-white/40 transition duration-300 ${
        done ? TILE_DONE : TILE_IDLE
      } ${className}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/35 via-white/0 to-transparent" />
      {done ? (
        <Check key="done" size={iconSize} strokeWidth={2.8} className="co-pop relative" />
      ) : (
        <Icon size={iconSize} strokeWidth={1.9} className="relative" />
      )}
    </span>
  );
}

function Field({ id, label, required = false, error, hint, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelCls}>
        {label}
        {required && <span className="ml-1 text-[#16B8B1]">*</span>}
      </label>

      {children}

      {error ? (
        <p id={id ? `${id}-error` : undefined} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
          <AlertCircle size={13} />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-5 text-[#0B3445]/50">{hint}</p>
      ) : null}
    </div>
  );
}

function SectionCard({ delay = 0, children }) {
  return (
    <section style={{ animationDelay: `${delay}ms` }} className={`co-rise ${glass} p-5 sm:p-6`}>
      {children}
    </section>
  );
}

function SectionHeader({ number, icon, title, description, completed }) {
  return (
    <div className="mb-6 flex items-start gap-3.5">
      <IconTile icon={icon} done={completed} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-extrabold tracking-tight text-[#0B3445]">{title}</h2>
          {completed && (
            <span className="co-pop rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0B6F6B]">
              Complété
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs font-medium leading-5 text-[#0B3445]/50">{description}</p>
      </div>

      <span className="pt-1 text-[11px] font-extrabold tabular-nums text-[#0B3445]/30">0{number}</span>
    </div>
  );
}

function SectorButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 active:translate-y-[1px] ${
        active
          ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_20px_-10px_rgba(22,184,177,0.9)]"
          : "bg-white/80 text-[#0B3445]/65 ring-1 ring-white hover:-translate-y-0.5 hover:bg-white hover:text-[#0B3445]"
      }`}
    >
      {active && <Check size={14} strokeWidth={2.8} className="co-pop" />}
      {children}
    </button>
  );
}

function SizeOption({ active, onClick, option }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group flex min-h-[74px] items-center gap-3 rounded-[20px] p-3 text-left transition duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] active:scale-[0.98] ${
        active
          ? "bg-white ring-2 ring-[#16B8B1] shadow-[0_18px_28px_-16px_rgba(22,184,177,0.7)]"
          : "bg-white/60 ring-1 ring-white hover:bg-white/95 hover:shadow-[0_16px_26px_-18px_rgba(11,52,69,0.35)]"
      }`}
    >
      <span
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:scale-110 ${
          active ? TILE_DONE : "from-[#E3F0FF] to-[#BBDFFF] text-[#1F5FB0]"
        }`}
      >
        <Users size={17} className="relative" />
      </span>

      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-extrabold ${active ? "text-[#0F9691]" : "text-[#0B3445]"}`}>{option.label}</span>
        <span className="mt-0.5 block text-[10px] font-semibold leading-4 text-[#0B3445]/50">{option.description}</span>
      </span>

      <span
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${
          active ? "border-[#16B8B1] bg-[#16B8B1] text-[#06303A]" : "border-[#0B3445]/20"
        }`}
      >
        {active && <Check size={11} strokeWidth={3} className="co-pop" />}
      </span>
    </button>
  );
}

function CompletionRow({ label, completed }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          completed
            ? "border-[#16B8B1] bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_6px_12px_-6px_rgba(22,184,177,0.9)]"
            : "border-[#0B3445]/20 text-transparent"
        }`}
      >
        {completed && <Check size={12} strokeWidth={3} className="co-pop" />}
      </span>
      <span className={`text-xs ${completed ? "font-extrabold text-[#0B3445]" : "font-semibold text-[#0B3445]/50"}`}>{label}</span>
    </div>
  );
}

function PreviewLine({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691]">
        <Icon size={14} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[10px] font-bold text-[#0B3445]/40">{label}</p>
        {children}
      </div>
    </div>
  );
}

/** Carte qui s'incline légèrement en 3D selon la position de la souris */
function TiltCard({ children, className = "" }) {
  const ref = useRef(null);

  const onMove = (event) => {
    if (prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1100px) rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 4).toFixed(2)}deg)`;
  };

  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={reset}
      className={`transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

function SubmitButton({ saving, children }) {
  return (
    <button
      type="submit"
      disabled={saving}
      className="co-btn group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-4 text-sm font-extrabold text-[#06303A] shadow-[0_18px_30px_-14px_rgba(22,184,177,0.95)] transition duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      <span aria-hidden="true" className="co-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 bg-white/45" />
      <span className="relative flex items-center gap-2.5">{children}</span>
    </button>
  );
}

/* ============================================================
   PAGE
============================================================ */

export default function CompanyOnboarding({ onCreated }) {
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    industry: "",
    size: "",
    country: "Madagascar",
    city: "",
    address: "",
    website: "",
    phone: "",
  });

  const [sectorChoice, setSectorChoice] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = (key) => (event) => {
    const value = event.target.value;

    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handlePhoneChange = (e) => {
    const formatted = formatPhoneNumber(e.target.value);
    setForm((current) => ({
      ...current,
      phone: formatted,
    }));
  };

  useEffect(() => {
    return () => {
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const chooseSector = (sector) => {
    setSectorChoice(sector);

    setForm((current) => ({
      ...current,
      industry: sector === "Autre" ? "" : sector,
    }));
  };

  const handleLogo = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!supportedTypes.includes(file.type)) {
      showToast("Format non supporté. Utilisez JPG, PNG ou WEBP.", "error");

      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast("Image trop lourde : 2 Mo maximum.", "error");
      event.target.value = "";
      return;
    }

    const preview = URL.createObjectURL(file);

    setLogoFile(file);
    setLogoPreview(preview);

    event.target.value = "";
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  const errors = {
    name: !form.name.trim() ? "Le nom de l'entreprise est requis." : null,
    industry: !form.industry.trim() ? "Choisissez ou saisissez un secteur." : null,
    size: !form.size ? "Sélectionnez la taille de votre équipe." : null,
  };

  const hasErrors = Object.values(errors).some(Boolean);

  const steps = useMemo(
    () => ({
      identity: !!form.name.trim(),
      activity: !!form.industry.trim() && !!form.size,
      location: !!form.city.trim(),
      contact: !!(form.website.trim() || form.phone.trim()),
    }),
    [form]
  );

  const progress = useMemo(() => {
    const checks = [
      !!form.name.trim(),
      !!form.description.trim(),
      !!form.industry.trim(),
      !!form.size,
      !!form.city.trim(),
      !!form.address.trim(),
      !!form.website.trim(),
      !!form.phone.trim(),
      !!logoFile,
    ];

    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [form, logoFile]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);

    if (hasErrors) {
      showToast("Veuillez compléter les champs obligatoires.", "warning");
      return;
    }

    const payload = { ...form };

    // Nettoyage du site web (ajout du https:// si absent)
    if (payload.website && payload.website.trim()) {
      let url = payload.website.trim();
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      payload.website = url;
    }

    // Nettoyage du téléphone (on enlève les espaces pour la BDD)
    if (payload.phone) {
      payload.phone = payload.phone.replace(/\s/g, "");
    }

    Object.keys(payload).forEach((key) => {
      if (typeof payload[key] === "string") {
        payload[key] = payload[key].trim();
      }

      if (payload[key] === "") {
        payload[key] = null;
      }
    });

    payload.name = form.name.trim();

    setSaving(true);

    try {
      const response = await api.post("/companies", payload);

      const created = response.data?.data || response.data;

      if (logoFile && created?.id) {
        try {
          const data = new FormData();

          data.append("logo", logoFile);

          await api.post(`/companies/${created.id}/logo`, data, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          });
        } catch (logoError) {
          console.warn("Logo non uploadé :", logoError.response?.data || logoError.message);

          showToast("Entreprise créée, mais le logo n'a pas pu être envoyé.", "warning");
        }
      }

      // Le toast de succès est émis par la page parente (onCreated)
      onCreated?.(created);
    } catch (error) {
      const validationErrors = error.response?.data?.errors || {};

      const message =
        error.response?.data?.message ||
        Object.values(validationErrors)[0]?.[0] ||
        "Impossible de créer l'entreprise.";

      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const showError = (key) => (submitted ? errors[key] : null);

  const initial = form.name.trim().charAt(0).toUpperCase();

  const location = [form.city.trim(), form.country].filter(Boolean).join(", ");

  const checklist = [
    { label: "Nom de l'entreprise", completed: steps.identity },
    { label: "Secteur d'activité", completed: !!form.industry.trim() },
    { label: "Taille de l'équipe", completed: !!form.size },
  ];

  const submitLabel = saving ? (
    <>
      <Loader2 size={17} className="animate-spin" />
      Création en cours...
    </>
  ) : (
    <>
      Créer mon entreprise
      <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
    </>
  );

  return (
    <div className="co-root relative min-h-full w-full overflow-x-clip bg-transparent">
      <style>{STYLES}</style>

      <div className="relative w-full">
        {/* Bandeau : titre + progression */}
        <div className={`co-rise ${glass} relative z-10 mb-5 flex flex-col gap-4 overflow-hidden px-5 py-4 sm:flex-row sm:items-center sm:justify-between`}>
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-[#A8EDE8]/60 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-3.5">
            <IconTile icon={Building2} size={46} iconSize={20} className="co-float" />
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-extrabold tracking-tight text-[#0B3445]">Créez votre espace professionnel</h1>
              <p className="truncate text-xs font-medium text-[#0B3445]/50">
                Présentez votre organisation et créez de nouvelles opportunités.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:max-w-[280px]">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#0B3445]/50">Progression du profil</span>
              <span className="text-sm font-extrabold tabular-nums text-[#0F9691]">{progress}%</span>
            </div>

            <div
              className="relative h-2.5 overflow-hidden rounded-full bg-[#0B3445]/[0.08]"
              role="progressbar"
              aria-label="Progression du profil"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#7CF0E8] via-[#16B8B1] to-[#4F9BF0] shadow-[0_0_12px_rgba(22,184,177,0.5)] transition-all duration-700 ease-out"
                style={{ width: `${progress}%` }}
              >
                {progress > 0 && <span aria-hidden="true" className="co-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent" />}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={submit} noValidate>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
            {/* FORMULAIRE */}
            <div className="min-w-0 space-y-5">
              {/* Identité */}
              <SectionCard delay={60}>
                <SectionHeader
                  number={1}
                  icon={Building2}
                  title="Identité de l'entreprise"
                  description="Les informations essentielles de votre organisation."
                  completed={steps.identity}
                />

                <div className="space-y-5">
                  {/* Logo */}
                  <div className="flex flex-col gap-4 rounded-[22px] border border-dashed border-[#0B3445]/20 bg-white/50 p-4 transition hover:border-[#16B8B1]/60 hover:bg-white/70 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Choisir le logo de l'entreprise"
                      className="group relative flex h-[92px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-[24px] bg-white ring-1 ring-white shadow-[0_18px_30px_-16px_rgba(11,52,69,0.5)] transition duration-300 hover:-translate-y-1 hover:ring-[#16B8B1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
                    >
                      {logoPreview ? (
                        <>
                          <img src={logoPreview} alt="Aperçu du logo" className="h-full w-full object-contain p-1.5" />
                          <span className="absolute inset-0 flex items-center justify-center bg-[#0B3445]/55 text-white opacity-0 transition group-hover:opacity-100">
                            <Camera size={22} />
                          </span>
                        </>
                      ) : (
                        <span className="co-float flex flex-col items-center gap-1.5 text-[#0B3445]/40 transition group-hover:text-[#0F9691]">
                          <ImagePlus size={26} strokeWidth={1.5} />
                          <span className="text-[10px] font-bold">Ajouter</span>
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-[#0B3445]">
                        Logo de votre entreprise
                        <span className="ml-1.5 text-[10px] font-semibold text-[#0B3445]/40">Facultatif</span>
                      </p>

                      <p className="mt-1.5 max-w-md text-xs font-medium leading-5 text-[#0B3445]/55">
                        Ajoutez votre identité visuelle pour rendre votre profil plus reconnaissable.
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#0B3445] ring-1 ring-[#0B3445]/10 transition hover:-translate-y-0.5 hover:text-[#0F9691] active:translate-y-px"
                        >
                          <Camera size={14} />
                          {logoPreview ? "Changer le logo" : "Importer un logo"}
                        </button>

                        {logoPreview && (
                          <button
                            type="button"
                            onClick={removeLogo}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                          >
                            <X size={14} />
                            Supprimer
                          </button>
                        )}
                      </div>

                      <p className="mt-2 text-[10px] font-semibold text-[#0B3445]/40">JPG, PNG ou WEBP · 2 Mo maximum</p>

                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleLogo}
                      />
                    </div>
                  </div>

                  <Field id="company-name" label="Nom de l'entreprise" required error={showError("name")}>
                    <input
                      id="company-name"
                      autoFocus
                      value={form.name}
                      onChange={update("name")}
                      placeholder="Ex. : TalentShare Madagascar"
                      autoComplete="organization"
                      maxLength={255}
                      aria-invalid={!!showError("name")}
                      aria-describedby={showError("name") ? "company-name-error" : undefined}
                      className={`${inputCls} ${showError("name") ? "!border-rose-400 focus:!ring-rose-500/10" : ""}`}
                    />
                  </Field>

                  <Field id="company-description" label="Présentation" hint="Présentez votre activité, votre mission et vos domaines d'expertise.">
                    <textarea
                      id="company-description"
                      rows={4}
                      value={form.description}
                      onChange={update("description")}
                      placeholder="Quelques mots sur votre entreprise et ce qui la rend unique..."
                      className={`${inputCls} min-h-[105px] resize-y leading-6`}
                    />

                    <div className="mt-1.5 flex justify-end">
                      <span className="text-[10px] font-semibold tabular-nums text-[#0B3445]/40">{form.description.length} caractères</span>
                    </div>
                  </Field>
                </div>
              </SectionCard>

              {/* Activité */}
              <SectionCard delay={120}>
                <SectionHeader
                  number={2}
                  icon={Layers}
                  title="Activité & équipe"
                  description="Définissez votre secteur et la taille de votre organisation."
                  completed={steps.activity}
                />

                <div className="space-y-6">
                  <Field label="Secteur d'activité" required error={showError("industry")}>
                    <div className="flex flex-wrap gap-2.5 pb-1" role="group" aria-label="Secteur d'activité">
                      {SECTORS.map((sector) => (
                        <SectorButton key={sector} active={sectorChoice === sector} onClick={() => chooseSector(sector)}>
                          {sector}
                        </SectorButton>
                      ))}
                    </div>

                    {sectorChoice === "Autre" && (
                      <div className="co-rise mt-3">
                        <input
                          value={form.industry}
                          onChange={update("industry")}
                          placeholder="Précisez votre secteur d'activité"
                          maxLength={255}
                          aria-label="Autre secteur d'activité"
                          aria-invalid={!!showError("industry")}
                          className={`${inputCls} ${showError("industry") ? "!border-rose-400" : ""}`}
                        />
                      </div>
                    )}
                  </Field>

                  <div>
                    <Field label="Taille de l'équipe" required error={showError("size")}>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" role="group" aria-label="Taille de l'équipe">
                        {COMPANY_SIZES.map((option) => (
                          <SizeOption
                            key={option.value}
                            option={option}
                            active={form.size === option.value}
                            onClick={() =>
                              setForm((current) => ({
                                ...current,
                                size: option.value,
                              }))
                            }
                          />
                        ))}
                      </div>
                    </Field>
                  </div>
                </div>
              </SectionCard>

              {/* Localisation + coordonnées côte à côte sur grand écran */}
              <div className="grid gap-5 2xl:grid-cols-2">
                <SectionCard delay={180}>
                  <SectionHeader
                    number={3}
                    icon={MapPin}
                    title="Localisation"
                    description="Indiquez où se trouve votre organisation."
                    completed={steps.location}
                  />

                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="company-country" label="Pays">
                        <div className="relative">
                          <Globe size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0B3445]/40" />

                          <select id="company-country" value={form.country} onChange={update("country")} className={`${inputCls} appearance-none pl-10 pr-8`}>
                            {countries.map((country) => (
                              <option key={country.code} value={country.name}>
                                {country.name}
                              </option>
                            ))}
                          </select>

                          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#0B3445]/40">
                            <ArrowRight size={13} className="rotate-90" />
                          </span>
                        </div>
                      </Field>

                      <Field id="company-city" label="Ville">
                        <div className="relative">
                          <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0B3445]/40" />

                          <input
                            id="company-city"
                            list="company-onboarding-cities"
                            value={form.city}
                            onChange={update("city")}
                            placeholder="Ex. : Antananarivo"
                            autoComplete="address-level2"
                            className={`${inputCls} pl-10`}
                          />

                          <datalist id="company-onboarding-cities">
                            {cities.map((city) => (
                              <option key={city} value={city} />
                            ))}
                          </datalist>
                        </div>
                      </Field>
                    </div>

                    <Field id="company-address" label="Adresse du siège">
                      <input
                        id="company-address"
                        value={form.address}
                        onChange={update("address")}
                        placeholder="Rue, quartier, adresse..."
                        autoComplete="street-address"
                        className={inputCls}
                      />
                    </Field>
                  </div>
                </SectionCard>

                <SectionCard delay={240}>
                  <SectionHeader
                    number={4}
                    icon={Phone}
                    title="Coordonnées"
                    description="Facilitez les échanges avec votre organisation."
                    completed={steps.contact}
                  />

                  <div className="space-y-4">
                    <Field id="company-website" label="Site web">
                      <div className="relative">
                        <Link2 size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0B3445]/40" />

                        <input
                          id="company-website"
                          type="text"
                          inputMode="url"
                          value={form.website}
                          onChange={update("website")}
                          placeholder="www.votreentreprise.com"
                          autoComplete="url"
                          className={`${inputCls} pl-10`}
                        />
                      </div>
                    </Field>

                    <Field id="company-phone" label="Téléphone professionnel">
                      <div className="relative">
                        <Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0B3445]/40" />

                        <input
                          id="company-phone"
                          type="tel"
                          value={form.phone}
                          onChange={handlePhoneChange}
                          placeholder="0 34 46 824 29"
                          maxLength={14}
                          autoComplete="tel"
                          className={`${inputCls} pl-10`}
                        />
                      </div>
                    </Field>
                  </div>
                </SectionCard>
              </div>

              {/* Bouton de création pour les petits écrans */}
              <div className="lg:hidden">
                <SubmitButton saving={saving}>{submitLabel}</SubmitButton>

                <p className="mt-3 text-center text-[11px] font-medium leading-5 text-[#0B3445]/50">
                  Vérifiez les informations avant de confirmer.
                </p>
              </div>
            </div>

            {/* APERÇU LATÉRAL */}
            <aside className="co-rise space-y-4 lg:sticky lg:top-[104px]" style={{ animationDelay: "160ms" }}>
              <TiltCard>
                <section className={`${glass} overflow-hidden`}>
                  <div className="flex items-center justify-between px-4 py-4">
                    <div>
                      <p className="text-sm font-extrabold text-[#0B3445]">Aperçu du profil</p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#0B3445]/45">Actualisé en direct</p>
                    </div>

                    <span className="flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[10px] font-extrabold text-[#0B6F6B]">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16B8B1] opacity-70" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
                      </span>
                      Direct
                    </span>
                  </div>

                  {/* Bannière */}
                  <div className="relative h-[96px] overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]">
                    <div aria-hidden="true" className="absolute -left-8 -top-14 h-40 w-40 rounded-full bg-white/60 blur-2xl" />
                    <div aria-hidden="true" className="absolute right-6 top-0 h-28 w-44 rounded-full bg-[#16B8B1]/30 blur-3xl" />
                  </div>

                  <div className="px-4 pb-5">
                    <div className="relative z-10 -mt-9 flex items-end justify-between">
                      {logoPreview ? (
                        <div className="co-float flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] border-4 border-white bg-white shadow-[0_18px_30px_-12px_rgba(11,52,69,0.55)]">
                          <img src={logoPreview} alt="Logo de l'entreprise" className="h-full w-full object-contain p-1" />
                        </div>
                      ) : (
                        <div className="co-float relative flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] border-4 border-white bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-2xl font-extrabold text-[#06303A] shadow-[0_18px_30px_-12px_rgba(11,52,69,0.55)]">
                          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/40 via-white/0 to-transparent" />
                          <span className="relative">{initial || <Building2 size={27} />}</span>
                        </div>
                      )}

                      {form.size && (
                        <span className="co-pop mb-1 shrink-0 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-bold text-[#0B3445]/70 shadow-sm">
                          <Users size={11} className="mr-1 inline" />
                          {form.size} employés
                        </span>
                      )}
                    </div>

                    <div className="mt-4">
                      <h2 className={`break-words text-lg font-extrabold leading-snug tracking-tight ${form.name ? "text-[#0B3445]" : "text-[#0B3445]/25"}`}>
                        {form.name || "Nom de votre entreprise"}
                      </h2>

                      <p className="mt-1 text-xs font-bold text-[#0F9691]">{form.industry || "Secteur d'activité"}</p>
                    </div>

                    <div className="my-4 h-px bg-[#0B3445]/8" />

                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B3445]/40">À propos</p>

                    <p className={`mt-2 whitespace-pre-wrap break-words text-xs font-medium leading-5 ${form.description ? "text-[#0B3445]/70" : "text-[#0B3445]/35"}`}>
                      {form.description || "La présentation de votre entreprise apparaîtra ici."}
                    </p>

                    <div className="mt-4 space-y-3">
                      <PreviewLine icon={MapPin} label="Localisation">
                        <p className="mt-0.5 break-words text-xs font-bold text-[#0B3445]">{location || "Ville et pays"}</p>
                      </PreviewLine>

                      {form.address && (
                        <PreviewLine icon={Building2} label="Adresse">
                          <p className="mt-0.5 break-words text-xs font-medium text-[#0B3445]/70">{form.address}</p>
                        </PreviewLine>
                      )}

                      {form.website && (
                        <PreviewLine icon={Globe} label="Site web">
                          <p className="mt-0.5 break-all text-xs font-bold text-[#0F9691]">{form.website}</p>
                        </PreviewLine>
                      )}

                      {form.phone && (
                        <PreviewLine icon={Phone} label="Téléphone">
                          <p className="mt-0.5 break-words text-xs font-bold text-[#0B3445]">{form.phone}</p>
                        </PreviewLine>
                      )}
                    </div>

                    <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#16B8B1]/20 bg-[#16B8B1]/8 p-3">
                      <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#0F9691]" />
                      <p className="text-[11px] font-medium leading-5 text-[#0B3445]/70">Votre profil pourra être enrichi après sa création.</p>
                    </div>
                  </div>
                </section>
              </TiltCard>

              {/* Checklist */}
              <section className={`${glass} p-4`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-[#0B3445]">Informations essentielles</h3>

                  <span className="rounded-full bg-[#16B8B1]/12 px-2 py-0.5 text-xs font-extrabold tabular-nums text-[#0B6F6B]">
                    {checklist.filter((item) => item.completed).length}/3
                  </span>
                </div>

                <div className="space-y-3.5">
                  {checklist.map((item) => (
                    <CompletionRow key={item.label} label={item.label} completed={item.completed} />
                  ))}
                </div>

                {submitted && hasErrors && (
                  <div role="alert" className="co-rise mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3">
                    <p className="flex items-start gap-2 text-xs font-semibold leading-5 text-rose-600">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      Complétez les champs obligatoires signalés dans le formulaire.
                    </p>
                  </div>
                )}
              </section>

              {/* Action principale desktop */}
              <div className="hidden lg:block">
                <SubmitButton saving={saving}>{submitLabel}</SubmitButton>

                <p className="mt-3 text-center text-[10px] font-medium leading-5 text-[#0B3445]/50">
                  Vérifiez les informations avant de confirmer.
                </p>
              </div>
            </aside>
          </div>
        </form>
      </div>
    </div>
  );
}