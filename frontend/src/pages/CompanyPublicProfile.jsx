/* Emplacement : src/pages/CompanyPublicProfile.jsx
 * Refonte design uniquement : même appel API, même logique.
 * Police : Plus Jakarta Sans · Palette : #0B2235 / #163650 / #16B8B1 / #3478E8 */

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Building2, MapPin, Globe, ArrowLeft, Users, ShieldCheck, Mail, Phone, Layers } from "lucide-react";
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

const surface = "border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#131E47]";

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
        <div className="cpp-root flex min-h-[60vh] items-center justify-center bg-[#F3F6FC] dark:bg-[#0A1230]">
          <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#16B8B1] dark:border-white/10 dark:border-t-[#16B8B1]" />
            <p className="text-sm font-medium">Chargement de l'entreprise…</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !company) {
    return (
      <Layout>
        <style>{STYLES}</style>
        <div className="cpp-root flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#F3F6FC] px-4 text-center dark:bg-[#0A1230]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
            <Building2 size={28} />
          </div>
          <h1 className="text-xl font-bold text-[#0B2235] dark:text-white">
            {error === "introuvable" ? "Entreprise introuvable" : "Erreur de chargement"}
          </h1>
          <p className="max-w-md text-sm font-medium text-slate-500 dark:text-slate-400">
            Cette entreprise n'existe pas ou n'est plus disponible.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B2235] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235] dark:hover:bg-[#1ACBC3]"
          >
            <ArrowLeft size={16} /> Retour à l'explorateur
          </button>
        </div>
      </Layout>
    );
  }

  const logoUrl = company.logo_url || (company.logo_path ? `${API_BASE}/storage/${company.logo_path}` : null);

  const contacts = [
    company.phone && { icon: Phone, label: "Téléphone", value: company.phone },
    company.owner?.email && { icon: Mail, label: "Email", value: company.owner.email },
  ].filter(Boolean);

  return (
    <Layout>
      <style>{STYLES}</style>
      <div className="cpp-root min-h-screen bg-[#F3F6FC] py-6 dark:bg-[#0A1230] sm:py-10">
        <div className="mx-auto max-w-4xl px-5">

          <div className="mb-6">
            <button
              onClick={() => navigate(-1)}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#0F9691] dark:text-slate-400 dark:hover:text-[#16B8B1]"
            >
              <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
              Retour à l'explorateur
            </button>
          </div>

          <div className={`cpp-rise overflow-hidden rounded-3xl shadow-[0_1px_2px_rgba(11,34,53,0.04)] ${surface}`}>
            {/* Bandeau */}
            <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#0B2235] to-[#163650]">
              <span className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-[#16B8B1]/25 blur-2xl" />
              <span className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-[#3478E8]/20 blur-3xl" />
            </div>

            <div className="relative px-6 pb-7 sm:px-10">
              {/* Logo */}
              <div className="-mt-14 flex items-end justify-between">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg dark:border-[#131E47] dark:bg-[#0A1230]">
                  {logoUrl ? (
                    <img src={logoUrl} alt={company.name} className="h-full w-full object-contain p-2" />
                  ) : (
                    <span className="text-3xl font-extrabold text-[#0F9691] dark:text-[#16B8B1]">
                      {company.name?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>
                {company.is_verified && (
                  <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
                    <ShieldCheck size={14} /> Vérifiée
                  </span>
                )}
              </div>

              {/* Informations */}
              <div className="mt-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0B2235] dark:text-white">{company.name}</h1>
                {company.industry && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F9691] dark:text-[#16B8B1]">
                    <Layers size={14} /> {company.industry}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {(company.city || company.country) && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      <MapPin size={13} className="text-[#16B8B1]" /> {[company.city, company.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {company.size && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      <Users size={13} className="text-[#16B8B1]" /> {company.size} employés
                    </span>
                  )}
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-xs font-semibold text-[#0F9691] transition hover:bg-[#16B8B1]/20 dark:text-[#16B8B1]"
                    >
                      <Globe size={13} /> {company.website}
                    </a>
                  )}
                </div>

                {company.description && (
                  <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-5 dark:border-white/5 dark:bg-white/5">
                    <h2 className="mb-2 text-sm font-bold text-[#0B2235] dark:text-white">À propos</h2>
                    <p className="whitespace-pre-line text-sm font-medium leading-7 text-slate-600 dark:text-slate-300">{company.description}</p>
                  </div>
                )}

                {contacts.length > 0 && (
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {contacts.map((c, i) => {
                      const Icon = c.icon;
                      return (
                        <div
                          key={c.label}
                          style={{ animationDelay: `${i * 70}ms` }}
                          className="cpp-rise flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 transition hover:border-[#16B8B1]/40 dark:border-white/5 dark:bg-white/5"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><Icon size={17} /></span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">{c.label}</p>
                            <p className="truncate text-sm font-bold text-[#0B2235] dark:text-white">{c.value}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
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
    <div className="min-h-screen bg-[#F3F6FC] text-[#0B2235] dark:bg-[#0A1230] dark:text-white">
      <PublicNavbar />
      {children}
    </div>
  );
}