import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2, Users, GraduationCap, Eye, EyeOff, ArrowLeft, ArrowRight, X, Mail, UserRound,
  LockKeyhole, CheckCircle2, ShieldCheck, Check, School, Network, AlertCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Logo, { Slogan, BRAND_FONT, useBrandFont } from "../../components/layout/Logo";

const MINT_GRADIENT = "bg-gradient-to-br from-[#14B5C6] to-[#6AE6DE]";

const HEADING_STYLE = { fontFamily: BRAND_FONT };

/* Rôles : mêmes valeurs qu'avant (company / employee / student / university) */
const roles = [
  {
    value: "company",
    icon: Building2,
    title: "Entreprise",
    subtitle: "Publiez vos besoins et mobilisez des compétences.",
    nameLabel: "Raison sociale",
    namePlaceholder: "Ex. Ambatovy Services",
  },
  {
    value: "employee",
    icon: Users,
    title: "Professionnel",
    subtitle: "Partagez votre expertise et vos disponibilités.",
    nameLabel: "Nom complet",
    namePlaceholder: "Ex. Sarah Andrianina",
  },
  {
    value: "student",
    icon: GraduationCap,
    title: "Étudiant / diplômé",
    subtitle: "Présentez vos projets et lancez votre parcours.",
    nameLabel: "Nom complet",
    namePlaceholder: "Ex. Hery Rakoto",
  },
  {
    value: "university",
    icon: School,
    title: "Université",
    subtitle: "Connectez vos filières au monde professionnel.",
    nameLabel: "Nom de l'établissement",
    namePlaceholder: "Ex. Université d'Antananarivo",
  },
];

const getStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
};

const STRENGTH_LABELS = ["Très faible", "Faible", "Moyen", "Bon", "Excellent"];
const STRENGTH_COLORS = ["bg-rose-500", "bg-rose-500", "bg-amber-400", "bg-[#14B5C6]", "bg-[#6AE6DE]"];

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

const inputClass =
  "w-full rounded-xl border border-[color:var(--a-border)] bg-[color:var(--a-field)] py-3 pl-10 pr-3 text-sm text-[color:var(--a-ink)] outline-none transition placeholder:text-[color:var(--a-faint)] hover:border-[color:var(--a-accent-border)] focus:border-[color:var(--a-accent)] focus:ring-4 focus:ring-[color:var(--a-accent-soft)]";

const labelClass = "mb-1.5 block text-xs font-semibold text-[color:var(--a-ink)]";

const iconLeft =
  "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--a-faint)]";

const eyeBtn =
  "absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[color:var(--a-faint)] transition hover:bg-[color:var(--a-accent-soft)] hover:text-[color:var(--a-accent)]";

function FieldError({ children, id }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-rose-500">
      <AlertCircle size={12} className="shrink-0" />
      {children}
    </p>
  );
}

export default function Register() {
  const [params] = useSearchParams();
  const { theme, updatePreference } = useTheme();
  useBrandFont();

  const isDark = theme === "dark";

  const [role, setRole] = useState(() => {
    const requestedRole = params.get("role");
    return roles.some((item) => item.value === requestedRole) ? requestedRole : "employee";
  });

  const [form, setForm] = useState({ name: "", email: "", password: "", password_confirmation: "" });
  const [touched, setTouched] = useState({ email: false, confirm: false });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerError, setRegisterError] = useState(false);
  const errorTimer = useRef(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    return () => clearTimeout(errorTimer.current);
  }, []);

  const showTemporaryError = () => {
    setRegisterError(true);
    clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setRegisterError(false), 2200);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError(null);

    // Vérification stricte du domaine Gmail
    if (!GMAIL_REGEX.test(form.email)) {
      setError("L'adresse e-mail doit obligatoirement être une adresse @gmail.com.");
      setTouched((current) => ({ ...current, email: true }));
      showTemporaryError();
      return;
    }

    if (form.password !== form.password_confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      setTouched((current) => ({ ...current, confirm: true }));
      showTemporaryError();
      return;
    }

    setLoading(true);

    try {
      await register({ ...form, role });

      // 1. On force le mode clair en local immédiatement
      localStorage.setItem("theme", "light");
      localStorage.setItem("talentshare_theme", "light");
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      document.documentElement.setAttribute("data-theme", "light");

      // 2. On tente la mise à jour API en isolant l'erreur
      try {
        await updatePreference("theme_preference", "light");
      } catch (themeError) {
        console.warn("L'API de thème a échoué, mais le mode clair est forcé en local.", themeError);
      }

      // 3. On force la redirection (le navigateur rechargera la page et lira le localStorage)
      if (role === "company") {
        window.location.href = "/company";
      } else if (role === "university") {
        window.location.href = "/university?tab=profile";
      } else {
        window.location.href = "/dashboard";
      }
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstValidationError = errors ? Object.values(errors).flat()[0] : null;
      setError(firstValidationError || err.response?.data?.message || "Impossible de créer le compte.");
      showTemporaryError();
    } finally {
      setLoading(false);
    }
  };

  const currentRole = roles.find((item) => item.value === role) || roles[1];

  const confirmFilled = form.password_confirmation.length > 0;
  const isMatch = confirmFilled && form.password === form.password_confirmation;
  const isMismatch = confirmFilled && form.password !== form.password_confirmation;

  const emailFilled = form.email.length > 0;
  const emailValid = GMAIL_REGEX.test(form.email);
  const emailInvalid = touched.email && emailFilled && !emailValid;

  const strength = getStrength(form.password);

  /* Progression : rôle, nom, e-mail valide, mot de passe suffisant, confirmation */
  const progressSteps = [
    true,
    form.name.trim().length > 1,
    emailValid,
    form.password.length >= 8,
    isMatch,
  ];
  const progress = Math.round((progressSteps.filter(Boolean).length / progressSteps.length) * 100);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  return (
    <div
      className="ts-auth relative min-h-screen overflow-hidden bg-gradient-to-br from-[#EAF5FC] via-[#F4FAFE] to-[#D9F5F3] text-[color:var(--a-ink)] dark:from-[#0A2A45] dark:via-[#0C3150] dark:to-[#0A2A45]"
      style={{ fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        /* ---------- Palette claire ---------- */
        .ts-auth {
          --a-page: #EAF5FC;
          --a-panel: #FFFFFF;
          --a-field: #FFFFFF;
          --a-field-alt: #F2F9FD;
          --a-border: #D3E5EE;
          --a-ink: #0A2A45;
          --a-muted: #50677D;
          --a-faint: #7890A8;
          --a-accent: #0E93A0;
          --a-accent-strong: #0B7A8A;
          --a-accent-soft: rgba(20,181,198,.12);
          --a-accent-border: rgba(14,147,160,.40);
        }
        /* ---------- Palette sombre ---------- */
        .dark .ts-auth {
          --a-page: #0A2A45;
          --a-panel: #0C3150;
          --a-field: #14456A;
          --a-field-alt: #1A5078;
          --a-border: rgba(255,255,255,.10);
          --a-ink: #FFFFFF;
          --a-muted: #A9BCCD;
          --a-faint: #7890A8;
          --a-accent: #6AE6DE;
          --a-accent-strong: #A8F1EE;
          --a-accent-soft: rgba(106,230,222,.14);
          --a-accent-border: rgba(106,230,222,.45);
        }

        .ts-auth input:-webkit-autofill,
        .ts-auth input:-webkit-autofill:hover,
        .ts-auth input:-webkit-autofill:focus,
        .ts-auth input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px var(--a-field) inset !important;
          -webkit-text-fill-color: var(--a-ink) !important;
          transition: background-color 5000s ease-in-out 0s;
        }

        .ts-auth .ts-dash { animation: tsDash 1.6s linear infinite; }
        @keyframes tsDash { to { stroke-dashoffset: -22; } }
        @keyframes tsShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
        .ts-auth .ts-shake { animation: tsShake .3s ease-in-out 2; }

        @media (prefers-reduced-motion: reduce) {
          .ts-auth *, .ts-auth *::before, .ts-auth *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#27BFE6]/15 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-[420px] w-[420px] rounded-full bg-[#6AE6DE]/20 blur-[110px]" />

      <header className="relative z-10">
        <div className="mx-auto flex h-[68px] max-w-[1300px] items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="TalentShare, accueil" className="rounded-2xl">
            <Logo size={40} onDark={isDark} />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden text-xs text-[color:var(--a-muted)] sm:inline">Déjà membre ?</span>
            <Link to="/login" className="inline-flex items-center rounded-full border border-[color:var(--a-border)] bg-[color:var(--a-field)] px-4 py-2 text-xs font-bold text-[color:var(--a-accent)] transition hover:border-[color:var(--a-accent-border)]">
              Se connecter
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-[color:var(--a-muted)] transition hover:bg-[color:var(--a-accent-soft)] hover:text-[color:var(--a-accent)]">
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Accueil</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-[1300px] items-start gap-8 px-4 pb-10 pt-2 sm:px-6 lg:grid-cols-[.85fr_1.15fr] lg:gap-10 lg:pb-12">
        {/* Zone visuelle */}
        <section className="relative hidden min-h-[640px] overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-[#0A2A45] via-[#0D3556] to-[#14456A] p-8 text-white lg:flex lg:flex-col xl:p-10">
          <div className="pointer-events-none absolute inset-0 opacity-[0.10]" style={{ backgroundImage: "radial-gradient(circle, #D9F5F3 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
          <div className="pointer-events-none absolute -right-20 top-12 h-60 w-60 rounded-full bg-[#27BFE6]/30 blur-[70px]" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full bg-[#6AE6DE]/15 blur-[80px]" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6AE6DE]/25 bg-[#6AE6DE]/[0.08] px-3 py-1 text-[11px] font-semibold text-[#6AE6DE]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6AE6DE]" />
              L’avenir du partage des compétences
            </span>
            <h1
              style={HEADING_STYLE}
              className="mt-6 max-w-lg text-3xl font-bold leading-[1.2] tracking-[-0.01em] xl:text-[36px]"
            >
              Les bonnes compétences.
              <span className="mt-2 block bg-gradient-to-r from-[#14B5C6] to-[#6AE6DE] bg-clip-text text-transparent">Au bon moment.</span>
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-[#B5C8D8]">
              Rejoignez une communauté qui connecte les entreprises, les professionnels et les jeunes talents.
            </p>
          </div>

          {/* Écosystème : le rôle choisi s'allume */}
          <div className="relative z-10 my-auto py-6">
            <div className="relative mx-auto aspect-[1/.9] w-full max-w-[400px]">
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 360" fill="none" aria-hidden="true">
                <circle cx="200" cy="180" r="62" stroke="#6AE6DE" strokeOpacity=".25" strokeDasharray="3 7" />
                {["M200 180 L70 60", "M200 180 L330 60", "M200 180 L70 300", "M200 180 L330 300"].map((d) => (
                  <path key={d} d={d} stroke="#6AE6DE" strokeOpacity=".4" strokeWidth="1.5" strokeDasharray="5 6" className="ts-dash" />
                ))}
              </svg>

              <div className={`absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl ${MINT_GRADIENT} text-[#0A2A45] shadow-[0_16px_40px_-10px_rgba(20,181,198,.7)]`}>
                <Network size={26} strokeWidth={1.8} />
              </div>

              {[
                { value: "company", icon: Building2, label: "Entreprises", pos: "left-0 top-0" },
                { value: "employee", icon: Users, label: "Professionnels", pos: "right-0 top-0" },
                { value: "university", icon: School, label: "Universités", pos: "bottom-0 left-0" },
                { value: "student", icon: GraduationCap, label: "Jeunes talents", pos: "bottom-0 right-0" },
              ].map(({ value, icon: Icon, label, pos }) => {
                const on = role === value;
                return (
                  <div
                    key={value}
                    className={`absolute ${pos} flex w-[40%] items-center gap-2 rounded-xl border p-2.5 backdrop-blur-md transition-all duration-300 ${
                      on
                        ? "scale-105 border-[#6AE6DE]/60 bg-[#6AE6DE]/15 shadow-[0_0_30px_-6px_rgba(106,230,222,.5)]"
                        : "border-white/10 bg-[#14456A]/70"
                    }`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${on ? `${MINT_GRADIENT} text-[#0A2A45]` : "bg-[#6AE6DE]/10 text-[#6AE6DE]"}`}>
                      <Icon size={16} />
                    </span>
                    <span className="truncate text-[11px] font-bold text-white">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6AE6DE]/20 bg-[#6AE6DE]/10 text-[#6AE6DE]"><ShieldCheck size={18} /></span>
              <span>
                <span className="block text-sm font-medium text-white">Un espace pensé pour vous</span>
                <span className="mt-0.5 block text-xs text-[#8FA9BF]">Votre parcours commence ici.</span>
              </span>
            </span>
            <Slogan onDark className="hidden text-[10px] xl:inline-flex" />
          </div>
        </section>

        {/* Zone formulaire */}
        <section className="mx-auto w-full max-w-[680px] lg:mx-0 lg:ml-auto">
          <div className="rounded-[28px] border border-white/80 bg-white/85 p-6 shadow-[0_30px_70px_-30px_rgba(10,42,69,0.3)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0C3150]/85 dark:shadow-none sm:p-8 xl:p-10">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[color:var(--a-accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--a-accent)]" /> Créer mon accès
              </span>
              <h2
                style={HEADING_STYLE}
                className="mt-2 text-xl font-bold tracking-[-0.01em] text-[color:var(--a-ink)] sm:text-2xl"
              >
                Bienvenue dans TalentShare
              </h2>
              <p className="mt-1.5 text-sm leading-5 text-[color:var(--a-muted)]">
                Choisissez votre profil, puis créez votre compte en quelques instants.
              </p>

              <div className="mt-5" aria-label={`Progression : ${progress}%`}>
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-[color:var(--a-faint)]">
                  <span>Progression</span>
                  <span className="text-[color:var(--a-accent)]">{progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--a-border)]">
                  <div
                    className={`h-full rounded-full ${MINT_GRADIENT} transition-all duration-500`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Étape 1 : type de compte */}
            <fieldset>
              <legend className="mb-3 flex w-full items-center gap-2 text-xs font-semibold text-[color:var(--a-ink)]">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${MINT_GRADIENT} text-[10px] font-extrabold text-[#0A2A45]`}>1</span>
                Je rejoins en tant que
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Type de compte">
                {roles.map(({ value, icon: Icon, title, subtitle }) => {
                  const active = role === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setRole(value)}
                      className={`group relative flex flex-col gap-3 overflow-hidden rounded-2xl border p-4 text-left transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--a-accent-soft)] ${
                        active
                          ? "border-[color:var(--a-accent)] bg-[color:var(--a-accent-soft)] shadow-[0_12px_30px_-14px_rgba(20,181,198,.6)]"
                          : "border-[color:var(--a-border)] bg-[color:var(--a-field)] hover:-translate-y-0.5 hover:border-[color:var(--a-accent-border)]"
                      }`}
                    >
                      {active && <span className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#27BFE6]/20 blur-2xl" />}
                      <div className="relative flex items-start justify-between">
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
                            active
                              ? `${MINT_GRADIENT} text-[#0A2A45] shadow-[0_8px_18px_-8px_rgba(20,181,198,.8)]`
                              : "bg-[color:var(--a-field-alt)] text-[color:var(--a-muted)] group-hover:bg-[color:var(--a-accent-soft)] group-hover:text-[color:var(--a-accent)]"
                          }`}
                        >
                          <Icon size={21} strokeWidth={1.8} />
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                            active
                              ? `border-transparent ${MINT_GRADIENT} text-[#0A2A45]`
                              : "border-[color:var(--a-border)] text-transparent"
                          }`}
                        >
                          {active && <Check size={12} strokeWidth={3} />}
                        </span>
                      </div>
                      <span className="relative block">
                        <span className="block text-sm font-bold text-[color:var(--a-ink)]">{title}</span>
                        <span className="mt-1 block text-xs leading-5 text-[color:var(--a-muted)]">{subtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="my-6 h-px bg-[color:var(--a-border)]" />

            {/* Étape 2 : accès */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
              <p className="flex items-center gap-2 text-xs font-semibold text-[color:var(--a-ink)]">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${MINT_GRADIENT} text-[10px] font-extrabold text-[#0A2A45]`}>2</span>
                Vos informations d'accès
              </p>

              <div>
                <label htmlFor="register-name" className={labelClass}>{currentRole.nameLabel}</label>
                <div className="relative">
                  <UserRound size={16} className={iconLeft} />
                  <input
                    id="register-name"
                    type="text"
                    required
                    placeholder={currentRole.namePlaceholder}
                    className={inputClass}
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="register-email" className={labelClass}>Adresse e-mail</label>
                <div className="relative">
                  <Mail size={16} className={iconLeft} />
                  <input
                    id="register-email"
                    type="email"
                    required
                    pattern="[a-zA-Z0-9._%+-]+@gmail\.com"
                    title="L'adresse doit se terminer par @gmail.com"
                    placeholder="vous@gmail.com"
                    aria-invalid={emailInvalid}
                    aria-describedby={emailInvalid ? "register-email-error" : undefined}
                    className={`${inputClass} pr-10 ${emailInvalid ? "!border-rose-400 focus:!ring-rose-400/20" : emailValid ? "!border-[#14B5C6]" : ""}`}
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                  />
                  {emailValid && <CheckCircle2 size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#14B5C6]" />}
                </div>
                <FieldError id="register-email-error">
                  {emailInvalid && "Utilisez une adresse Gmail, par exemple vous@gmail.com."}
                </FieldError>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="register-password" className={labelClass}>Mot de passe</label>
                  <div className="relative">
                    <LockKeyhole size={16} className={iconLeft} />
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="8 caractères minimum"
                      className={`${inputClass} pr-10`}
                      value={form.password}
                      onChange={(e) => updateField("password", e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      className={eyeBtn}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="register-password-confirmation" className={labelClass}>Confirmation</label>
                  <div className="relative">
                    <LockKeyhole size={16} className={iconLeft} />
                    <input
                      id="register-password-confirmation"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      placeholder="Répétez le mot de passe"
                      aria-invalid={isMismatch && touched.confirm}
                      className={`${inputClass} pr-10 ${isMatch ? "!border-[#14B5C6]" : isMismatch && touched.confirm ? "!border-rose-400 focus:!ring-rose-400/20" : ""}`}
                      value={form.password_confirmation}
                      onChange={(e) => updateField("password_confirmation", e.target.value)}
                      onBlur={() => setTouched((current) => ({ ...current, confirm: true }))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Masquer la confirmation" : "Afficher la confirmation"}
                      className={eyeBtn}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <FieldError>{isMismatch && touched.confirm && "Les mots de passe ne correspondent pas."}</FieldError>
                  {isMatch && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--a-accent)]">
                      <CheckCircle2 size={12} /> Les mots de passe correspondent.
                    </p>
                  )}
                </div>
              </div>

              {form.password && (
                <div className="rounded-xl bg-[color:var(--a-field-alt)] p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-1 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <span key={step} className={`h-1.5 flex-1 rounded-full transition-colors ${step <= strength ? STRENGTH_COLORS[strength] : "bg-[color:var(--a-border)]"}`} />
                      ))}
                    </div>
                    <span className="min-w-[64px] text-right text-[11px] font-semibold text-[color:var(--a-muted)]">{STRENGTH_LABELS[strength]}</span>
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-[color:var(--a-faint)]">
                    Astuce : mélangez majuscules, minuscules, chiffres et symboles.
                  </p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className={`flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 ${registerError ? "ts-shake" : ""}`}
                >
                  <X size={15} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                onClick={(e) => {
                  if (loading) e.preventDefault();
                }}
                className={`group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl ${MINT_GRADIENT} px-4 py-3 text-sm font-bold text-[#0A2A45] shadow-[0_10px_26px_-8px_rgba(20,181,198,0.65)] transition hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#6AE6DE]/40 disabled:opacity-60`}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0A2A45] border-t-transparent" />
                    Création…
                  </>
                ) : (
                  <>
                    Créer mon compte <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
              <p className="text-center text-[11px] leading-4 text-[color:var(--a-faint)]">
                En créant votre compte, vous rejoignez l’écosystème TalentShare.
              </p>
            </form>

            <div className="my-5 h-px bg-[color:var(--a-border)]" />

            <p className="text-center text-xs text-[color:var(--a-muted)]">
              Déjà un compte ?{" "}
              <Link to="/login" className="font-semibold text-[color:var(--a-accent)] hover:text-[color:var(--a-accent-strong)]">
                Se connecter
              </Link>
            </p>
          </div>

          <div className="mt-4 flex flex-col items-center gap-1.5">
            <Slogan onDark={isDark} className="text-[9px]" />
            <p className="text-center text-[10px] text-[color:var(--a-faint)]">
              © {new Date().getFullYear()} TalentShare · Madagascar
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}