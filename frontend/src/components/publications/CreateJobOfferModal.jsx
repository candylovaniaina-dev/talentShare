import React, { useEffect, useState } from "react";
import {
  X, Plus, Loader2, AlertCircle, GraduationCap, RotateCcw, MapPin, Globe,
  Calendar, Laptop, Banknote, Clock, FileText, Check, ShieldCheck, Tag,
} from "lucide-react";
import api from "../../services/api";

export const JOB_OFFER_TYPES = [
  { value: "internship", label: "Stage", hint: "Durée déterminée", icon: GraduationCap },
  { value: "apprenticeship", label: "Alternance", hint: "Rythme école / entreprise", icon: RotateCcw },
  { value: "fixed_term", label: "CDD", hint: "Contrat à durée déterminée", icon: Calendar },
  { value: "permanent", label: "Recrutement permanent", hint: "CDI · sans date de fin", icon: ShieldCheck },
];

const DEFAULT_MONTHS = { internship: 3, apprenticeship: 12, fixed_term: 6 };
const DURATION_CHOICES = {
  internship: [2, 3, 4, 6],
  apprenticeship: [6, 12, 24, 36],
  fixed_term: [3, 6, 12, 18, 24],
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition " +
  "hover:border-slate-300 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 " +
  "dark:border-white/10 dark:bg-[#0A1230] dark:text-white dark:hover:border-white/20";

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

function Field({ label, icon: Icon, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
        {Icon && <Icon size={13} className="text-[#16B8B1]" />}
        {label}
      </label>
      {children}
    </div>
  );
}

function Section({ title, text, children }) {
  return (
    <section className="space-y-4 border-t border-slate-100 pt-6 first:border-0 first:pt-0 dark:border-white/10">
      <div>
        <h3 className="text-sm font-bold text-[#0B1F33] dark:text-white">{title}</h3>
        {text && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{text}</p>}
      </div>
      {children}
    </section>
  );
}

function SwitchRow({ checked, onChange, icon: Icon, title, text }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
        checked
          ? "border-[#16B8B1] bg-[#16B8B1]/5 dark:bg-[#16B8B1]/10"
          : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#0A1230] dark:hover:border-white/20"
      }`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${checked ? "bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]" : "bg-slate-100 text-slate-400 dark:bg-white/5"}`}>
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#0B1F33] dark:text-slate-100">{title}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{text}</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-slate-600"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-slate-400">{label}</dt>
      <dd className="text-right font-semibold text-slate-700 dark:text-slate-200">{value || "—"}</dd>
    </div>
  );
}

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

  const update = (key, value) => setForm((c) => ({ ...c, [key]: value }));

  // Mise à jour spéciale pour les salaires avec formatage
  const updateSalary = (key, value) => {
    const formatted = formatNumber(value);
    setForm((c) => ({ ...c, [key]: formatted }));
  };

  const isPermanent = ["permanent", "first_job"].includes(form.offer_type);
  const needsDuration = !isPermanent;

  const changeType = (value) => {
    setForm((c) => ({
      ...c,
      offer_type: value,
      duration_months: DEFAULT_MONTHS[value] ?? "",
    }));
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, saving]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (form.title.trim().length < 5) return setError("Le titre doit faire au moins 5 caractères.");
    if (form.description.trim().length < 20) return setError("La description doit faire au moins 20 caractères.");

    const months = Number(form.duration_months);
    if (needsDuration && (!months || months < 1 || months > 60)) {
      return setError("Indiquez une durée entre 1 et 60 mois.");
    }

    // On nettoie les espaces avant de convertir en nombre
    const min = cleanNumber(form.salary_min) === "" ? null : Number(cleanNumber(form.salary_min));
    const max = cleanNumber(form.salary_max) === "" ? null : Number(cleanNumber(form.salary_max));

    if (min !== null && max !== null && max < min) {
      return setError("La rémunération maximale doit être supérieure au minimum.");
    }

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
      onSuccess();
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(
        (errors && Object.values(errors).flat()[0]) ||
          err.response?.data?.message ||
          "Impossible de publier l'offre."
      );
    } finally {
      setSaving(false);
    }
  };

  const choices = DURATION_CHOICES[form.offer_type] || [];

  /* ---------- Données de l'aperçu (calculées automatiquement) ---------- */
  const typeInfo = JOB_OFFER_TYPES.find((t) => t.value === form.offer_type);
  const salaryText =
    form.salary_min && form.salary_max ? `${form.salary_min} – ${form.salary_max} Ar/mois`
    : form.salary_min ? `Dès ${form.salary_min} Ar/mois`
    : form.salary_max ? `Jusqu'à ${form.salary_max} Ar/mois`
    : "";
  const placeText = [form.city, form.country].filter(Boolean).join(", ");
  const descLen = form.description.trim().length;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#06141F]/60 p-3 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-offer-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]"
      >
        {/* En-tête compact */}
        <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#08192B] via-[#0B1F33] to-[#0F2F42] px-5 py-4 text-white sm:px-7">
          <span className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#16B8B1]/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#16B8B1]">
              <FileText size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="job-offer-title" className="truncate text-base font-bold tracking-tight sm:text-lg">
                Publier une offre de recrutement
              </h2>
              <p className="truncate text-xs font-medium text-white/65">
                {company?.name || "Votre entreprise"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Fermer"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Corps */}
        <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[1fr_290px]">
          <div className="min-h-0 overflow-y-auto px-5 py-6 sm:px-7">
            {error && (
              <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form id="job-offer-form" onSubmit={submit} className="space-y-6">
              <Section title="Type de recrutement" text="Le contrat détermine les champs suivants.">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {JOB_OFFER_TYPES.map((opt) => {
                    const active = form.offer_type === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => changeType(opt.value)}
                        className={`relative flex items-start gap-3 rounded-xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
                          active
                            ? "border-[#16B8B1] bg-[#16B8B1]/5 dark:bg-[#16B8B1]/10"
                            : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#0A1230] dark:hover:border-white/20"
                        }`}
                      >
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#16B8B1]" : "bg-slate-100 text-slate-400 dark:bg-white/5"}`}>
                          <opt.icon size={17} />
                        </span>
                        <span className="min-w-0 pr-5">
                          <span className={`block text-[13px] font-semibold ${active ? "text-[#0B1F33] dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>{opt.label}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-400">{opt.hint}</span>
                        </span>
                        {active && (
                          <span className="absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full bg-[#16B8B1] text-white">
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Section>

              <Section title="Le poste">
                <Field label="Intitulé du poste *" icon={Tag}>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => update("title", e.target.value)}
                    placeholder="Ex. Développeur web junior"
                    className={inputCls}
                  />
                </Field>

                <Field label="Description *" icon={FileText}>
                  <textarea
                    required
                    rows={4}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    placeholder="Missions, profil recherché, compétences attendues…"
                    className={`${inputCls} resize-y`}
                  />
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                      <span
                        className={`block h-full rounded-full transition-all ${descLen < 20 ? "bg-amber-400" : "bg-[#16B8B1]"}`}
                        style={{ width: `${Math.min(100, (descLen / 20) * 100)}%` }}
                      />
                    </span>
                    <span className={`text-[11px] font-medium ${descLen < 20 ? "text-amber-600" : "text-slate-400"}`}>
                      {form.description.length} caractères · 20 minimum
                    </span>
                  </div>
                </Field>
              </Section>

              {needsDuration && (
                <Section title="Durée du contrat" text="Stage, alternance ou CDD.">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/5">
                    <Field label="Durée (en mois) *" icon={Clock}>
                      <div className="flex flex-wrap items-center gap-2">
                        {choices.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => update("duration_months", m)}
                            aria-pressed={Number(form.duration_months) === m}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                              Number(form.duration_months) === m
                                ? "border-[#16B8B1] bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-[#0A1230] dark:text-slate-300"
                            }`}
                          >
                            {m} mois
                          </button>
                        ))}
                        <input
                          type="number"
                          min="1"
                          max="60"
                          value={form.duration_months}
                          onChange={(e) => update("duration_months", e.target.value)}
                          aria-label="Durée en mois"
                          className={`${inputCls} !w-24`}
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">mois</span>
                      </div>
                    </Field>
                    <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      À l'embauche, la date de fin est calculée automatiquement : date de début + {form.duration_months || "…"} mois.
                    </p>
                  </div>
                </Section>
              )}

              {isPermanent && (
                <Section title="Période d'essai">
                  <SwitchRow
                    checked={form.trial_enabled}
                    onChange={() => update("trial_enabled", !form.trial_enabled)}
                    icon={ShieldCheck}
                    title="Période d'essai d'1 mois"
                    text="Après l'essai, vous confirmez le talent en CDI (sans date de fin)."
                  />
                </Section>
              )}

              <Section title="Candidature et rémunération">
                <Field label="Date limite de candidature" icon={Calendar}>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.application_deadline}
                    onChange={(e) => update("application_deadline", e.target.value)}
                    className={inputCls}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Rémunération minimum (Ar / mois)" icon={Banknote}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.salary_min}
                      onChange={(e) => updateSalary("salary_min", e.target.value)}
                      placeholder="Ex: 400 000"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Rémunération maximum (Ar / mois)" icon={Banknote}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.salary_max}
                      onChange={(e) => updateSalary("salary_max", e.target.value)}
                      placeholder="Ex: 600 000"
                      className={inputCls}
                    />
                  </Field>
                </div>
              </Section>

              <Section title="Lieu de travail">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Ville" icon={MapPin}>
                    <input value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Antananarivo" className={inputCls} />
                  </Field>
                  <Field label="Pays" icon={Globe}>
                    <input value={form.country} onChange={(e) => update("country", e.target.value)} className={inputCls} />
                  </Field>
                </div>

                <SwitchRow
                  checked={form.remote}
                  onChange={() => update("remote", !form.remote)}
                  icon={Laptop}
                  title="Télétravail possible"
                  text="Le poste peut être effectué à distance."
                />
              </Section>
            </form>
          </div>

          {/* Aperçu en direct */}
          <aside className="hidden min-h-0 border-l border-slate-100 bg-slate-50/60 p-5 lg:block lg:overflow-y-auto dark:border-white/10 dark:bg-white/5">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Aperçu de l'offre</p>

            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#131E47]">
              <div className="space-y-3 border-l-4 border-[#16B8B1] p-4">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1F33] px-2 py-1 text-[10px] font-bold text-white">
                  {typeInfo && <typeInfo.icon size={11} />}
                  {typeInfo?.label}
                </span>

                <h4 className={`break-words text-sm font-bold leading-5 ${form.title ? "text-[#0B1F33] dark:text-white" : "text-slate-300 dark:text-slate-600"}`}>
                  {form.title || "Intitulé du poste"}
                </h4>

                {form.description && (
                  <p className="line-clamp-3 text-xs leading-5 text-slate-500 dark:text-slate-400">{form.description}</p>
                )}

                <dl className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                  <Row label="Entreprise" value={company?.name} />
                  <Row label="Durée" value={needsDuration ? (form.duration_months ? `${form.duration_months} mois` : "") : "Sans date de fin"} />
                  {isPermanent && <Row label="Essai" value={form.trial_enabled ? "1 mois" : "Aucun"} />}
                  <Row label="Lieu" value={placeText} />
                  <Row label="Télétravail" value={form.remote ? "Possible" : "Non"} />
                  <Row label="Limite" value={fmtLong(form.application_deadline)} />
                </dl>

                {salaryText && (
                  <div className="rounded-lg bg-[#16B8B1]/10 px-3 py-2 text-xs font-bold text-[#0F9691] dark:text-[#16B8B1]">
                    {salaryText}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Pied */}
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-7 dark:border-white/10 dark:bg-[#131E47]">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="job-offer-form"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-sm transition hover:bg-[#0F9691] hover:text-white disabled:opacity-60"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {saving ? "Publication…" : "Publier l'offre"}
          </button>
        </footer>
      </div>
    </div>
  );
}