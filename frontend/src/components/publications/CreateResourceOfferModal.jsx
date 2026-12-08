import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, Loader2, AlertCircle, Check, FileText, UserRound,
  CalendarDays, MapPin, Plus, Euro, ChevronRight, ChevronLeft,
  Search, Building2, Laptop, Shuffle, Globe, Users, Lock,
  Handshake, Clock, Timer, Rocket, Tag,
} from "lucide-react";
import api from "../../services/api";
import EmployeeSelector from "./EmployeeSelector";
import EmployeePickerModal from "./EmployeePickerModal";

const MISSION_TYPES = [
  { value: "loan", label: "Mise à disposition", hint: "Prêt d'un salarié", icon: Handshake },
  { value: "mission", label: "Mission", hint: "Projet ponctuel", icon: Rocket },
  { value: "freelance", label: "Freelance", hint: "Prestation indépendante", icon: Laptop },
  { value: "part_time", label: "Temps partiel", hint: "Charge réduite", icon: Timer },
  { value: "full_time", label: "Temps plein", hint: "Disponibilité complète", icon: Clock },
];

const LOCATION_TYPES = [
  { value: "onsite", label: "Sur site", hint: "Dans vos locaux", icon: Building2 },
  { value: "remote", label: "Télétravail", hint: "100 % à distance", icon: Laptop },
  { value: "hybrid", label: "Hybride", hint: "Sur site et à distance", icon: Shuffle },
];

const VISIBILITY_TYPES = [
  { value: "public", label: "Public", hint: "Visible par tous", icon: Globe },
  { value: "network", label: "Réseau", hint: "Vos relations uniquement", icon: Users },
  { value: "private", label: "Privé", hint: "Visible par vous seul", icon: Lock },
];

const STEPS = [
  { id: 0, label: "Collaborateur", icon: UserRound },
  { id: 1, label: "Offre", icon: FileText },
  { id: 2, label: "Période et lieu", icon: CalendarDays },
  { id: 3, label: "Conditions", icon: Euro },
];

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition " +
  "hover:border-slate-300 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 " +
  "dark:border-white/10 dark:bg-[#0A1230] dark:text-white dark:hover:border-white/20";

const normalize = (s = "") =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
    : "—";

const fileUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `http://localhost:8001/storage/${p}`);

const WORKLOAD_UNITS = {
  percentage: "%",
  hours_per_week: "h / semaine",
  days_per_week: "j / semaine",
};

function Avatar({ src, name, size = 40 }) {
  const [err, setErr] = useState(false);
  useEffect(() => setErr(false), [src]);
  return (
    <div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#16B8B1] font-semibold text-[#0B1F33]">
      {src && !err ? (
        <img src={src} alt={name} onError={() => setErr(true)} className="h-full w-full object-cover" />
      ) : (
        <span style={{ fontSize: size * 0.4 }}>
          {(name || "?").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("")}
        </span>
      )}
    </div>
  );
}

export default function CreateResourceOfferModal({ offerId, onClose, onSuccess }) {
  const isEdit = Boolean(offerId);

  const [step, setStep] = useState(0);
  const [company, setCompany] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [skillQuery, setSkillQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingOffer, setLoadingOffer] = useState(isEdit);
  const [error, setError] = useState(null);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [done, setDone] = useState(null);

  const [form, setForm] = useState({
    professional_profile_id: "",
    title: "",
    description: "",
    mission_type: "loan",
    start_at: "",
    end_at: "",
    workload_unit: "days_per_week",
    workload_value: 5,
    location_type: "hybrid",
    location_city: "",
    country: "Madagascar",
    city: "",
    visibility: "public",
    status: "published",
    conditions: "",
    daily_rate: "",
    hourly_rate: "",
    skills: [],
  });

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    let active = true;

    api.get("/companies/me")
      .then((res) => active && setCompany(res.data))
      .catch(() => active && setError("Impossible de charger les informations de l’entreprise."));

    api.get("/skills")
      .then((res) => {
        if (!active) return;
        const data = res.data;
        setAllSkills(Array.isArray(data) ? data : data?.data || []);
      })
      .catch(() => active && setAllSkills([]));

    if (isEdit) {
      api.get(`/resource-offers/${offerId}`)
        .then((res) => {
          if (!active) return;
          const o = res.data;
          setForm({
            professional_profile_id: o.professional_profile_id,
            title: o.title || "",
            description: o.description || "",
            mission_type: o.mission_type || "loan",
            start_at: o.start_at?.slice(0, 10) || "",
            end_at: o.end_at?.slice(0, 10) || "",
            workload_unit: o.workload_unit || "days_per_week",
            workload_value: o.workload_value ?? 5,
            location_type: o.location_type || "hybrid",
            location_city: o.location_city || "",
            country: o.country || "Madagascar",
            city: o.city || "",
            visibility: o.visibility || "public",
            status: o.status || "published",
            conditions: o.conditions || "",
            daily_rate: o.daily_rate ?? "",
            hourly_rate: o.hourly_rate ?? "",
            skills: (o.skills || []).map((s) => ({
              skill_id: s.id,
              name: s.name,
              level: s.pivot?.level || "intermediate",
            })),
          });
        })
        .catch(() => active && setError("Impossible de charger cette offre."))
        .finally(() => active && setLoadingOffer(false));
    }

    return () => { active = false; };
  }, [offerId, isEdit]);

  useEffect(() => {
    if (!company?.id) return;
    api.get(`/companies/${company.id}/employees`)
      .then((res) => setEmployees(res.data.data || []))
      .catch(() => setEmployees([]));
  }, [company]);

  useEffect(() => {
    if (!form.professional_profile_id || employees.length === 0) return;
    const found = employees.find(
      (e) => String(e.user?.professional_profile?.id) === String(form.professional_profile_id)
    );
    if (found) setSelectedEmployee(found);
  }, [form.professional_profile_id, employees]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (showPicker) setShowPicker(false);
        else if (done) onSuccess();
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, onSuccess, showPicker, done]);

  const addSkill = (skill) => {
    if (form.skills.some((s) => Number(s.skill_id) === Number(skill.id))) return;
    setForm((c) => ({
      ...c,
      skills: [...c.skills, { skill_id: skill.id, name: skill.name, level: "intermediate" }],
    }));
    setSkillQuery("");
  };

  const removeSkill = (skillId) =>
    setForm((c) => ({
      ...c,
      skills: c.skills.filter((s) => Number(s.skill_id) !== Number(skillId)),
    }));

  const suggestions = useMemo(() => {
    const q = normalize(skillQuery.trim());
    if (!q) return [];
    return allSkills
      .filter(
        (s) =>
          normalize(s.name).includes(q) &&
          !form.skills.some((fs) => Number(fs.skill_id) === Number(s.id))
      )
      .slice(0, 8);
  }, [skillQuery, allSkills, form.skills]);

  const validate = () => {
    if (!form.professional_profile_id) return { step: 0, msg: "Sélectionnez un salarié." };
    if (!form.title.trim()) return { step: 1, msg: "Le titre est requis." };
    if (!form.start_at || !form.end_at) return { step: 2, msg: "Les dates sont requises." };
    if (form.end_at < form.start_at)
      return { step: 2, msg: "La date de fin doit être postérieure à la date de début." };
    if (!company?.id)
      return { step: 0, msg: "Les informations de votre entreprise ne sont pas disponibles." };
    return null;
  };

  const validateStep = (s) => {
    const v = validate();
    return v && v.step === s ? v : null;
  };

  const goNext = () => {
    const v = validateStep(step);
    if (v) return setError(v.msg);
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const goTo = (target) => {
    if (target > step) {
      for (let s = step; s < target; s += 1) {
        const v = validateStep(s);
        if (v) return setError(v.msg);
      }
    }
    setError(null);
    setStep(target);
  };

  const submit = async (status) => {
    setError(null);
    const v = validate();
    if (v) {
      setStep(v.step);
      return setError(v.msg);
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        company_id: company.id,
        status,
        daily_rate: form.daily_rate === "" ? null : Number(form.daily_rate),
        hourly_rate: form.hourly_rate === "" ? null : Number(form.hourly_rate),
        skills: form.skills.map(({ skill_id, level }) => ({ skill_id, level })),
      };

      if (isEdit) await api.patch(`/resource-offers/${offerId}`, payload);
      else await api.post("/resource-offers", payload);

      setDone(
        status === "draft"
          ? { title: "Brouillon enregistré", text: "Votre ressource partagée est enregistrée en brouillon. Vous pourrez la publier plus tard." }
          : isEdit
          ? { title: "Offre mise à jour", text: "Les modifications de votre ressource partagée ont bien été enregistrées." }
          : { title: "Offre enregistrée", text: "Votre ressource partagée a bien été enregistrée." }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Une erreur est survenue lors de l’enregistrement.");
    } finally {
      setSubmitting(false);
    }
  };

  const isLast = step === STEPS.length - 1;
  const showCity = form.location_type === "onsite" || form.location_type === "hybrid";
  const missionLabel = MISSION_TYPES.find((m) => m.value === form.mission_type)?.label;

  const empName = selectedEmployee?.user?.name;
  const empAvatar = selectedEmployee?.user?.professional_profile?.avatar_path || selectedEmployee?.user?.professionalProfile?.avatar_path || selectedEmployee?.photo_path;

  const workloadText = form.workload_value !== "" && form.workload_value !== null
    ? `${form.workload_value} ${WORKLOAD_UNITS[form.workload_unit] || ""}`
    : "";

  const content = (
    <>
      <div
        className="fixed inset-0 z-[9999] flex bg-[#06141F]/70 p-2 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm sm:p-4"
        onClick={() => { if (!done) onClose(); }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resource-offer-title"
          onClick={(e) => e.stopPropagation()}
          className="mx-auto flex h-full w-full max-w-[1600px] flex-col overflow-hidden rounded-3xl bg-[#F4F7FB] shadow-2xl dark:bg-[#0A1230]"
        >
          {/* ===== En-tête fin ===== */}
          <header className="flex h-16 shrink-0 items-center gap-3.5 border-b border-slate-200/70 bg-white px-5 sm:px-7 dark:border-white/10 dark:bg-[#131E47]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#163650] to-[#0B1F33] text-[#16B8B1] shadow-md shadow-[#0B1F33]/20">
              <Users size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="resource-offer-title" className="truncate text-[15px] font-bold tracking-tight text-[#0B1F33] dark:text-white">
                {isEdit ? "Modifier l’offre" : "Proposer un talent"}
              </h2>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                Présentez un collaborateur disponible pour une nouvelle opportunité.
              </p>
            </div>
            {!done && (
              <button
                type="button"
                aria-label="Fermer"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
              >
                <X size={18} />
              </button>
            )}
          </header>

          {done ? (
            <SuccessView title={done.title} text={done.text} onDone={onSuccess} />
          ) : (
            <>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
                {/* ===== Rail d'étapes ===== */}
                <nav
                  aria-label="Étapes"
                  className="flex shrink-0 items-start justify-around gap-1 overflow-x-auto border-b border-slate-200/70 bg-white px-3 py-3 lg:w-[116px] lg:flex-col lg:items-center lg:justify-start lg:gap-5 lg:border-b-0 lg:border-r lg:py-6 dark:border-white/10 dark:bg-[#131E47]"
                >
                  {STEPS.map((s, i) => {
                    const doneStep = i < step;
                    const active = i === step;
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goTo(i)}
                        disabled={loadingOffer}
                        aria-current={active ? "step" : undefined}
                        className="group flex w-20 shrink-0 flex-col items-center gap-1.5 focus:outline-none lg:w-full"
                      >
                        <span
                          className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition group-hover:-translate-y-0.5 lg:h-14 lg:w-14 ${
                            active
                              ? "bg-gradient-to-br from-[#2DD4CC] to-[#16B8B1] text-[#0B1F33] shadow-[#16B8B1]/30"
                              : "bg-gradient-to-br from-[#163650] to-[#0B1F33] text-white shadow-[#0B1F33]/25"
                          }`}
                        >
                          <Icon size={22} strokeWidth={1.8} />
                          {doneStep && (
                            <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#16B8B1] text-white ring-2 ring-white dark:ring-[#131E47]">
                              <Check size={11} strokeWidth={3.5} />
                            </span>
                          )}
                        </span>
                        <span className={`text-center text-[11px] font-semibold leading-tight ${active ? "text-[#0B1F33] dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>
                          {s.label}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                {/* ===== Corps ===== */}
                <div className="grid min-h-0 flex-1 overflow-hidden xl:grid-cols-[1fr_340px]">
                  <main className="min-h-0 space-y-5 overflow-y-auto px-5 py-6 sm:px-8">
                    {error && (
                      <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    {loadingOffer ? (
                      <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
                        <Loader2 className="animate-spin text-[#16B8B1]" size={28} />
                        <p className="text-sm font-medium">Chargement de l’offre…</p>
                      </div>
                    ) : (
                      <>
                        {step === 0 && (
                          <StepBlock title="Quel collaborateur proposez-vous ?" text="Choisissez le talent de votre entreprise qui sera présenté dans l’offre.">
                            <Card>
                              {employees.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-sm leading-relaxed text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                                  Aucun salarié n’est disponible dans votre entreprise. Vous pourrez en ajouter depuis la rubrique « Mon entreprise ».
                                </div>
                              ) : (
                                <EmployeeSelector
                                  employee={selectedEmployee}
                                  onOpenPicker={() => setShowPicker(true)}
                                />
                              )}
                            </Card>
                          </StepBlock>
                        )}

                        {step === 1 && (
                          <StepBlock title="Décrivez votre offre" text="Un titre clair et des compétences précises augmentent vos chances d’être contacté.">
                            <div className="grid items-start gap-5 2xl:grid-cols-2">
                              <Card>
                                <div className="space-y-4">
                                  <Field label="Titre de l’offre *">
                                    <input
                                      value={form.title}
                                      onChange={(e) => update("title", e.target.value)}
                                      placeholder="Ex. Développeur Laravel senior disponible"
                                      className={inputCls}
                                    />
                                  </Field>
                                  <Field label="Description">
                                    <textarea
                                      rows={6}
                                      value={form.description}
                                      onChange={(e) => update("description", e.target.value)}
                                      placeholder="Présentez le profil, son expertise et le contexte de la mission…"
                                      className={`${inputCls} resize-y`}
                                    />
                                  </Field>
                                </div>
                              </Card>

                              <Card>
                                <Field label="Compétences clés">
                                  <div className="relative">
                                    <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                      value={skillQuery}
                                      onChange={(e) => setSkillQuery(e.target.value)}
                                      placeholder="Rechercher une compétence…"
                                      className={`${inputCls} pl-11`}
                                    />
                                    {suggestions.length > 0 && (
                                      <ul className="absolute z-10 mt-1.5 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#131E47]">
                                        {suggestions.map((s) => (
                                          <li key={s.id}>
                                            <button
                                              type="button"
                                              onClick={() => addSkill(s)}
                                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:text-slate-300 dark:hover:text-[#16B8B1]"
                                            >
                                              {s.name}
                                              <Plus size={14} className="text-[#16B8B1]" />
                                            </button>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>

                                  {form.skills.length > 0 ? (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {form.skills.map((skill) => (
                                        <span key={skill.skill_id} className="inline-flex items-center gap-2 rounded-xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 px-3 py-1.5 text-sm font-semibold text-[#0F9691] dark:text-[#16B8B1]">
                                          {skill.name}
                                          <button type="button" aria-label={`Retirer ${skill.name}`} onClick={() => removeSkill(skill.skill_id)} className="rounded-full p-0.5 text-[#0F9691]/60 transition hover:bg-rose-100 hover:text-rose-600 dark:text-[#16B8B1]/60 dark:hover:bg-rose-500/20">
                                            <X size={13} />
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center dark:border-white/10 dark:bg-white/5">
                                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#163650] to-[#0B1F33] text-white"><Tag size={19} /></span>
                                      <p className="text-xs text-slate-400">Aucune compétence ajoutée pour le moment.</p>
                                    </div>
                                  )}
                                </Field>
                              </Card>
                            </div>

                            <Card>
                              <Field label="Type de mission *">
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
                                  {MISSION_TYPES.map((m) => (
                                    <Tile
                                      key={m.value}
                                      active={form.mission_type === m.value}
                                      onClick={() => update("mission_type", m.value)}
                                      {...m}
                                    />
                                  ))}
                                </div>
                              </Field>
                            </Card>
                          </StepBlock>
                        )}

                        {step === 2 && (
                          <StepBlock title="Quand et où ?" text="Précisez la période de disponibilité et le mode de travail.">
                            <div className="grid items-start gap-5 2xl:grid-cols-2">
                              <Card>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  <Field label="Date de début *">
                                    <input type="date" value={form.start_at} onChange={(e) => update("start_at", e.target.value)} className={inputCls} />
                                  </Field>
                                  <Field label="Date de fin *">
                                    <input type="date" min={form.start_at || undefined} value={form.end_at} onChange={(e) => update("end_at", e.target.value)} className={inputCls} />
                                  </Field>
                                  <Field label="Charge de travail">
                                    <input type="number" min="0" max="100" value={form.workload_value} onChange={(e) => update("workload_value", Number(e.target.value))} className={inputCls} />
                                  </Field>
                                  <Field label="Unité de charge">
                                    <select value={form.workload_unit} onChange={(e) => update("workload_unit", e.target.value)} className={inputCls}>
                                      <option value="percentage">Pourcentage (%)</option>
                                      <option value="hours_per_week">Heures / semaine</option>
                                      <option value="days_per_week">Jours / semaine</option>
                                    </select>
                                  </Field>
                                </div>
                              </Card>

                              <Card>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  {showCity && (
                                    <Field label="Ville de la mission">
                                      <div className="relative">
                                        <MapPin size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input value={form.location_city} onChange={(e) => update("location_city", e.target.value)} placeholder="Ex. Antananarivo" className={`${inputCls} pl-11`} />
                                      </div>
                                    </Field>
                                  )}
                                  <Field label="Pays">
                                    <input value={form.country} onChange={(e) => update("country", e.target.value)} className={inputCls} />
                                  </Field>
                                  <Field label="Ville complémentaire">
                                    <input value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Ville, si nécessaire" className={inputCls} />
                                  </Field>
                                </div>
                              </Card>
                            </div>

                            <Card>
                              <Field label="Mode de travail">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                  {LOCATION_TYPES.map((l) => (
                                    <Tile
                                      key={l.value}
                                      active={form.location_type === l.value}
                                      onClick={() => update("location_type", l.value)}
                                      {...l}
                                    />
                                  ))}
                                </div>
                              </Field>
                            </Card>
                          </StepBlock>
                        )}

                        {step === 3 && (
                          <StepBlock title="Conditions et visibilité" text="Indiquez vos tarifs indicatifs et qui peut voir cette offre.">
                            <div className="grid items-start gap-5 2xl:grid-cols-2">
                              <Card>
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Tarif journalier (€)">
                                      <input type="number" min="0" value={form.daily_rate} onChange={(e) => update("daily_rate", e.target.value)} placeholder="Ex. 300" className={inputCls} />
                                    </Field>
                                    <Field label="Tarif horaire (€)">
                                      <input type="number" min="0" value={form.hourly_rate} onChange={(e) => update("hourly_rate", e.target.value)} placeholder="Ex. 40" className={inputCls} />
                                    </Field>
                                  </div>
                                  <Field label="Conditions particulières">
                                    <textarea rows={5} value={form.conditions} onChange={(e) => update("conditions", e.target.value)} placeholder="Ex. NDA requis, durée minimale, conditions de collaboration…" className={`${inputCls} resize-y`} />
                                  </Field>
                                </div>
                              </Card>

                              <Card>
                                <Field label="Visibilité de l’offre">
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    {VISIBILITY_TYPES.map((v) => (
                                      <Tile
                                        key={v.value}
                                        active={form.visibility === v.value}
                                        onClick={() => update("visibility", v.value)}
                                        {...v}
                                      />
                                    ))}
                                  </div>
                                </Field>
                              </Card>
                            </div>
                          </StepBlock>
                        )}
                      </>
                    )}
                  </main>

                  {/* ===== Aperçu en direct ===== */}
                  <aside className="hidden min-h-0 border-l border-slate-200/70 bg-white/60 p-6 xl:block xl:overflow-y-auto dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Aperçu de l’offre</p>

                    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#131E47]">
                      <div className="space-y-4 border-l-4 border-[#16B8B1] p-5">
                        <div className="flex items-center gap-3">
                          <Avatar src={fileUrl(empAvatar)} name={empName} size={44} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#0B1F33] dark:text-white">
                              {empName || "Collaborateur non choisi"}
                            </p>
                            <p className="truncate text-xs text-slate-400">{company?.name || "Votre entreprise"}</p>
                          </div>
                        </div>

                        <h4 className={`break-words text-sm font-bold leading-snug ${form.title ? "text-[#0B1F33] dark:text-white" : "text-slate-300 dark:text-slate-600"}`}>
                          {form.title || "Titre de l’offre"}
                        </h4>

                        <span className="inline-block rounded-lg bg-[#16B8B1]/10 px-2.5 py-1 text-[10px] font-bold text-[#0F9691] dark:text-[#16B8B1]">
                          {missionLabel}
                        </span>

                        {form.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {form.skills.slice(0, 4).map((s) => (
                              <span key={s.skill_id} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                {s.name}
                              </span>
                            ))}
                            {form.skills.length > 4 && (
                              <span className="text-[10px] font-medium text-slate-400">+{form.skills.length - 4}</span>
                            )}
                          </div>
                        )}

                        <dl className="space-y-2 border-t border-slate-100 pt-4 text-xs dark:border-white/10">
                          <Row label="Début" value={fmt(form.start_at)} />
                          <Row label="Fin" value={fmt(form.end_at)} />
                          <Row label="Charge" value={workloadText} />
                          <Row
                            label="Lieu"
                            value={
                              (LOCATION_TYPES.find((l) => l.value === form.location_type)?.label || "") +
                              (showCity && form.location_city ? ` · ${form.location_city}` : "")
                            }
                          />
                          <Row label="Visibilité" value={VISIBILITY_TYPES.find((v) => v.value === form.visibility)?.label} />
                        </dl>

                        {(form.daily_rate !== "" || form.hourly_rate !== "") && (
                          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl bg-[#16B8B1]/10 px-3.5 py-2.5">
                            {form.daily_rate !== "" && (
                              <span>
                                <span className="text-sm font-bold text-[#0F9691] dark:text-[#16B8B1]">{form.daily_rate} €</span>
                                <span className="ml-1 text-[10px] font-medium text-[#0F9691]/70 dark:text-[#16B8B1]/70">par jour</span>
                              </span>
                            )}
                            {form.hourly_rate !== "" && (
                              <span>
                                <span className="text-sm font-bold text-[#0F9691] dark:text-[#16B8B1]">{form.hourly_rate} €</span>
                                <span className="ml-1 text-[10px] font-medium text-[#0F9691]/70 dark:text-[#16B8B1]/70">par heure</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>
              </div>

              <footer className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200/70 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-8 dark:border-white/10 dark:bg-[#131E47]">
                <div className="flex items-center gap-1.5">
                  {step > 0 && (
                    <button type="button" onClick={() => goTo(step - 1)} className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/5">
                      <ChevronLeft size={16} />
                      Retour
                    </button>
                  )}
                  <button type="button" onClick={onClose} className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/5">
                    Annuler
                  </button>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button type="button" onClick={() => submit("draft")} disabled={submitting || loadingOffer} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5">
                    Enregistrer en brouillon
                  </button>

                  {isLast ? (
                    <button type="button" onClick={() => submit("published")} disabled={submitting || loadingOffer} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-6 py-2.5 text-sm font-bold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white disabled:opacity-50">
                      {submitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} strokeWidth={3} />}
                      {submitting ? "Enregistrement…" : isEdit ? "Enregistrer" : "Publier l’offre"}
                    </button>
                  ) : (
                    <button type="button" onClick={goNext} disabled={loadingOffer} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F33] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#163650] disabled:opacity-50 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691]">
                      Continuer
                      <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              </footer>
            </>
          )}
        </div>
      </div>

      {showPicker && (
        <EmployeePickerModal
          employees={employees.filter((e) => e.user)}
          selectedId={form.professional_profile_id}
          onSelect={(emp) => {
            setSelectedEmployee(emp);
            update("professional_profile_id", emp.user?.professional_profile?.id || "");
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );

  return createPortal(content, document.body);
}

/* ============================================ */
/* Briques                                      */
/* ============================================ */
function SuccessView({ title, text, onDone }) {
  const ref = useRef(onDone);
  ref.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => ref.current(), 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center bg-white px-6 text-center dark:bg-[#131E47]">
      <style>{`
        @keyframes ts-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
        @keyframes ts-ring{0%{transform:scale(.8);opacity:.7}100%{transform:scale(1.5);opacity:0}}
        @keyframes ts-bar{from{width:0}to{width:100%}}
        @keyframes ts-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion:reduce){.ts-anim{animation:none!important}}
      `}</style>
      <span className="relative flex h-28 w-28 items-center justify-center">
        <span className="ts-anim absolute inset-0 rounded-full bg-[#16B8B1]/25" style={{ animation: "ts-ring 1.6s ease-out infinite" }} />
        <span className="ts-anim flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#2DD4CC] to-[#16B8B1] text-white shadow-xl shadow-[#16B8B1]/30" style={{ animation: "ts-pop .45s cubic-bezier(.2,1.4,.4,1) both" }}>
          <Check size={36} strokeWidth={3} />
        </span>
      </span>
      <h2 className="ts-anim mt-7 text-2xl font-bold tracking-tight text-[#0B1F33] dark:text-white" style={{ animation: "ts-rise .4s .15s ease-out both" }}>{title}</h2>
      <p className="ts-anim mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400" style={{ animation: "ts-rise .4s .25s ease-out both" }}>{text}</p>
      <div className="mt-8 h-1 w-64 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
        <span className="ts-anim block h-full rounded-full bg-[#16B8B1]" style={{ animation: "ts-bar 2.2s linear both" }} />
      </div>
      <button type="button" onClick={onDone} className="mt-6 rounded-xl bg-[#0B1F33] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#163650] dark:bg-[#16B8B1] dark:text-[#0B1F33]">
        Continuer
      </button>
    </div>
  );
}

function StepBlock({ title, text, children }) {
  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-bold tracking-tight text-[#0B1F33] dark:text-white">{title}</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Card({ children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#131E47]">
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</label>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-400">{label}</dt>
      <dd className="truncate font-semibold text-slate-700 dark:text-slate-200">{value || "—"}</dd>
    </div>
  );
}

function Tile({ active, onClick, label, hint, icon: Icon }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group relative flex flex-col items-center gap-2.5 rounded-2xl border p-4 text-center transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 ${
        active
          ? "border-[#16B8B1] bg-[#16B8B1]/5 shadow-md shadow-[#16B8B1]/10 dark:bg-[#16B8B1]/10"
          : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-md dark:border-white/10 dark:bg-[#0A1230]"
      }`}
    >
      <span
        className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg transition ${
          active
            ? "bg-gradient-to-br from-[#2DD4CC] to-[#16B8B1] text-[#0B1F33] shadow-[#16B8B1]/30"
            : "bg-gradient-to-br from-[#163650] to-[#0B1F33] text-white shadow-[#0B1F33]/20"
        }`}
      >
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <span className="min-w-0">
        <span className={`block text-[13px] font-bold ${active ? "text-[#0B1F33] dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>{label}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-slate-400">{hint}</span>
      </span>
      {active && (
        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#16B8B1] text-white">
          <Check size={11} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}