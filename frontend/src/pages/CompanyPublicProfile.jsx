/* Emplacement : src/pages/CompanyPublicProfile.jsx
 * Profil entreprise : style Aqua (panneaux de verre, tuiles dégradées turquoise),
 * photo de couverture en en-tête, informations complémentaires.
 * Police : Plus Jakarta Sans */

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Building2, MapPin, Globe, ArrowLeft, Users, ShieldCheck, Mail, Phone,
  Layers, CalendarDays, Target, Briefcase, Tag, Home, ExternalLink, BadgeCheck
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import PublicNavbar from "../components/layout/PublicNavbar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://localhost:8001";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.cpp-root,.cpp-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes cppRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.cpp-rise{animation:cppRise .45s cubic-bezier(.2,.7,.2,1) both}
@media (prefers-reduced-motion:reduce){.cpp-rise{animation:none!important}}
`;

/* ---------- Tokens Aqua (identiques à UniversityProfile) ---------- */

const glass =
  "rounded-[28px] border border-white/90 bg-white/70 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)] dark:border-white/10 dark:bg-[#0F2338]/80";

const TILE = {
  navy: "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
  teal: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
  blue: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
  amber: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  violet: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
};

const GLOW = {
  navy: "shadow-[0_14px_24px_-10px_rgba(11,52,69,0.7)]",
  teal: "shadow-[0_14px_24px_-10px_rgba(22,184,177,0.85)]",
  blue: "shadow-[0_14px_24px_-10px_rgba(79,155,240,0.8)]",
  amber: "shadow-[0_14px_24px_-10px_rgba(245,165,36,0.8)]",
  violet: "shadow-[0_14px_24px_-10px_rgba(139,124,240,0.8)]",
};

const cx = (...c) => c.filter(Boolean).join(" ");

/* ---------- Utilitaires ---------- */

function mediaUrl(value) {
  if (!value) return null;
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("data:")) return value;
  return `${API_BASE}/storage/${String(value).replace(/^\/+/, "")}`;
}

// Photo (pas le logo) de l'entreprise, utilisée comme photo d'en-tête.
function pickCover(c) {
  const auto = Object.entries(c).find(
    ([k, v]) => typeof v === "string" && v && /(cover|banner|photo|image)/i.test(k) && !/logo/i.test(k)
  );
  return mediaUrl(
    c.cover_url || c.cover_image_url || c.banner_url || c.photo_url ||
    c.image_url || c.cover_path || c.banner_path || c.photo_path ||
    (auto && auto[1])
  );
}

function toList(v) {
  if (!v) return [];
  if (Array.isArray(v)) {
    return v.map((x) => (typeof x === "string" ? x : x?.name || x?.title)).filter(Boolean);
  }
  return String(v).split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
}

function foundedLabel(c) {
  const raw = c.founded_year || c.founded_at || c.creation_year || c.created_year;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) || String(raw).length <= 4 ? String(raw) : String(d.getFullYear());
}

const OFFER_TYPE = {
  internship: "Stage",
  stage: "Stage",
  apprenticeship: "Alternance",
  alternance: "Alternance",
  job: "Emploi",
  premier_emploi: "Premier emploi",
  mission: "Mission",
};

/* ---------- Petits composants ---------- */

function CoverHeader({ src, name }) {
  const [failed, setFailed] = useState(false);
  const show = src && !failed;

  return (
    <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] sm:h-52">
      {show ? (
        <>
          <img
            src={src}
            alt={`Photo de ${name || "l'entreprise"}`}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B3445]/30 via-transparent to-transparent" />
        </>
      ) : (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute right-10 top-0 h-32 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-[#E4DCFF]/80 blur-2xl" />
        </>
      )}
    </div>
  );
}

function FactRow({ icon: Icon, label, value, tone = "teal" }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/60 p-3 ring-1 ring-white transition hover:bg-white/90">
      <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/40", TILE[tone], GLOW[tone])}>
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold text-[#0B3445]/45">{label}</p>
        <p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{value}</p>
      </div>
    </div>
  );
}

function Block({ icon: Icon, title, count, children, className = "" }) {
  return (
    <section className={cx("rounded-[22px] bg-white/55 p-5 ring-1 ring-white", className)}>
      <h2 className="mb-3 flex items-center gap-2 text-[13px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#16B8B1] shadow-sm">
            <Icon size={14} />
          </span>
        )}
        {title}
        {count != null && (
          <span className="rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0B6F6B]">
            {count}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}

const pageBg = "bg-gradient-to-br from-[#E6F8F6] via-[#EAF3FF] to-[#EFEBFF] dark:from-[#0A1B2A] dark:via-[#0C2236] dark:to-[#0F2338]";

/* ---------- Page ---------- */

export default function CompanyPublicProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api.get(`/companies/${id}`)
      .then((res) => { if (!cancelled) setCompany(res.data); })
      .catch((err) => {
        if (!cancelled) setError(err.response?.status === 404 ? "introuvable" : "erreur");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [id]);

  const Layout = user ? AppShell : PublicOnlyLayout;

  if (loading) {
    return (
      <Layout>
        <style>{STYLES}</style>
        <div className="cpp-root flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-[#0B3445]/60">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-white border-t-[#16B8B1]" />
            <p className="text-sm font-semibold">Chargement de l'entreprise…</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !company) {
    return (
      <Layout>
        <style>{STYLES}</style>
        <div className="cpp-root flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
          <div className={cx("flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br", TILE.amber, GLOW.amber)}>
            <Building2 size={28} />
          </div>
          <h1 className="text-xl font-extrabold text-[#0B3445] dark:text-white">
            {error === "introuvable" ? "Entreprise introuvable" : "Erreur de chargement"}
          </h1>
          <p className="max-w-md text-sm font-medium text-[#0B3445]/60 dark:text-slate-300">
            Cette entreprise n'existe pas ou n'est plus disponible.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-5 py-3 text-sm font-extrabold text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.9)] transition hover:-translate-y-0.5 active:scale-95"
          >
            <ArrowLeft size={16} /> Retour
          </button>
        </div>
      </Layout>
    );
  }

  const logoUrl = company.logo_url || (company.logo_path ? `${API_BASE}/storage/${company.logo_path}` : null);
  const coverUrl = pickCover(company);

  const email = company.email || company.owner?.email;
  const address = company.address || company.location;
  const founded = foundedLabel(company);
  const specialties = toList(company.specialties || company.skills || company.tags || company.expertise);
  const offers = Array.isArray(company.offers) ? company.offers : Array.isArray(company.open_offers) ? company.open_offers : [];
  const offersCount = company.offers_count ?? company.open_offers_count ?? (offers.length || null);
  const mission = company.mission || company.vision;

  const contacts = [
    email && { icon: Mail, label: "Email", value: email, tone: "teal" },
    company.phone && { icon: Phone, label: "Téléphone", value: company.phone, tone: "blue" },
    address && { icon: Home, label: "Adresse", value: address, tone: "violet" },
  ].filter(Boolean);

  const facts = [
    (company.city || company.country) && { icon: MapPin, label: "Localisation", value: [company.city, company.country].filter(Boolean).join(", "), tone: "teal" },
    company.industry && { icon: Layers, label: "Secteur", value: company.industry, tone: "blue" },
    company.size && { icon: Users, label: "Effectif", value: `${company.size} employés`, tone: "violet" },
    founded && { icon: CalendarDays, label: "Fondée en", value: founded, tone: "amber" },
    offersCount != null && { icon: Briefcase, label: "Offres ouvertes", value: String(offersCount), tone: "teal" },
  ].filter(Boolean);

  // Pas d'icônes de marques (absentes de lucide-react récent) : icône générique.
  const socials = [
    company.linkedin_url && { label: "LinkedIn", href: company.linkedin_url },
    company.facebook_url && { label: "Facebook", href: company.facebook_url },
  ].filter(Boolean);

  const chip = "inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-[12px] font-bold text-[#0B3445] ring-1 ring-white";

  return (
    <Layout>
      <style>{STYLES}</style>
      <div className="cpp-root min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-4xl px-5">

          <div className="mb-5">
            <button
              onClick={() => navigate(-1)}
              className="group inline-flex items-center gap-2 text-sm font-bold text-[#0B3445]/55 transition hover:text-[#0F9691]"
            >
              <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
              Retour
            </button>
          </div>

          <div className={cx(glass, "cpp-rise overflow-hidden")}>
            {/* En-tête : photo de l'entreprise */}
            <CoverHeader src={coverUrl} name={company.name} />

            <div className="relative px-5 pb-7 sm:px-9">
              {/* Logo */}
              <div className="-mt-12 flex items-end justify-between">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[26px] border-4 border-white bg-white shadow-[0_18px_30px_-14px_rgba(11,52,69,0.5)] sm:h-28 sm:w-28">
                  {logoUrl ? (
                    <img src={logoUrl} alt={company.name} className="h-full w-full object-contain p-2" />
                  ) : (
                    <span className="text-3xl font-extrabold text-[#0F9691]">
                      {company.name?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>
                {company.is_verified && (
                  <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/15 px-3 py-1.5 text-[11px] font-extrabold text-[#0B6F6B] ring-1 ring-[#16B8B1]/25">
                    <ShieldCheck size={14} /> Vérifiée
                  </span>
                )}
              </div>

              {/* Identité */}
              <div className="mt-4">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0B3445] dark:text-white">{company.name}</h1>
                {company.industry && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F9691]">
                    <Layers size={14} /> {company.industry}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {(company.city || company.country) && (
                    <span className={chip}>
                      <MapPin size={13} className="text-[#16B8B1]" /> {[company.city, company.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {company.size && (
                    <span className={chip}>
                      <Users size={13} className="text-[#16B8B1]" /> {company.size} employés
                    </span>
                  )}
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className={`${chip} transition hover:bg-white hover:text-[#0F9691]`}
                    >
                      <Globe size={13} className="text-[#16B8B1]" /> {company.website}
                      <ExternalLink size={11} className="opacity-50" />
                    </a>
                  )}
                </div>

                <div className="mt-6 space-y-4">
                  {company.description && (
                    <Block icon={Building2} title="À propos">
                      <p className="whitespace-pre-line text-[13.5px] font-medium leading-7 text-[#0B3445]/70 dark:text-slate-300">{company.description}</p>
                    </Block>
                  )}

                  {mission && (
                    <Block icon={Target} title="Mission et valeurs">
                      <p className="whitespace-pre-line text-[13.5px] font-medium leading-7 text-[#0B3445]/70 dark:text-slate-300">{mission}</p>
                    </Block>
                  )}

                  {facts.length > 0 && (
                    <Block icon={BadgeCheck} title="Informations clés">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {facts.map((f, i) => (
                          <div key={f.label} style={{ animationDelay: `${i * 60}ms` }} className="cpp-rise">
                            <FactRow {...f} />
                          </div>
                        ))}
                      </div>
                    </Block>
                  )}

                  {specialties.length > 0 && (
                    <Block icon={Tag} title="Domaines d'expertise">
                      <div className="flex flex-wrap gap-2">
                        {specialties.map((t) => (
                          <span key={t} className="rounded-full bg-[#16B8B1]/12 px-3 py-1.5 text-xs font-bold text-[#0B6F6B] ring-1 ring-[#16B8B1]/20">
                            {t}
                          </span>
                        ))}
                      </div>
                    </Block>
                  )}

                  {offers.length > 0 && (
                    <Block icon={Briefcase} title="Opportunités proposées" count={offers.length}>
                      <ul className="space-y-2">
                        {offers.slice(0, 5).map((o, i) => (
                          <li
                            key={o.id ?? i}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/70 p-3.5 ring-1 ring-white"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{o.title}</p>
                              {(o.duration_months || o.location) && (
                                <p className="mt-0.5 text-xs font-medium text-[#0B3445]/50">
                                  {[o.duration_months ? `${o.duration_months} mois` : null, o.location].filter(Boolean).join(", ")}
                                </p>
                              )}
                            </div>
                            {o.type && (
                              <span className="rounded-full bg-gradient-to-br from-[#9CCBFF] to-[#4F9BF0] px-2.5 py-1 text-[11px] font-extrabold text-[#0A2A55]">
                                {OFFER_TYPE[o.type] || o.type}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </Block>
                  )}

                  {contacts.length > 0 && (
                    <Block icon={Mail} title="Coordonnées">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {contacts.map((c, i) => (
                          <div key={c.label} style={{ animationDelay: `${i * 70}ms` }} className="cpp-rise">
                            <FactRow {...c} />
                          </div>
                        ))}
                      </div>
                    </Block>
                  )}

                  {socials.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {socials.map((s) => (
                        <a
                          key={s.label}
                          href={s.href}
                          target="_blank"
                          rel="noreferrer"
                          className={`${chip} transition hover:bg-white hover:text-[#0F9691]`}
                        >
                          <Globe size={13} className="text-[#16B8B1]" /> {s.label}
                          <ExternalLink size={11} className="opacity-50" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function PublicOnlyLayout({ children }) {
  return (
    <div className={`min-h-screen text-[#0B3445] dark:text-white ${pageBg}`}>
      <PublicNavbar />
      {children}
    </div>
  );
}