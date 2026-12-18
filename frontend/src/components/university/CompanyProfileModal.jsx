import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, Building2, MapPin, Globe, Mail, Phone, Users, Calendar, Loader2, ExternalLink, ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { Photo, cx } from "./uniShared";

const API_BASE = "http://localhost:8001";

function mediaUrl(p) {
  if (!p) return null;
  if (/^(https?:)?\/\//i.test(p) || p.startsWith("data:")) return p;
  return `${API_BASE}/storage/${String(p).replace(/^\/+/, "")}`;
}

/**
 * Modale de profil entreprise.
 * Charge GET /companies/{id} à l'ouverture.
 */
export default function CompanyProfileModal({ companyId, fallback = null, onClose }) {
  const [company, setCompany] = useState(fallback);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!companyId) return;
    setLoading(true);
    setError("");

    api.get(`/companies/${companyId}`)
      .then((r) => {
        // Selon la structure : { company: {...} } ou directement { ... }
        const payload = r.data?.company || r.data?.data || r.data;
        setCompany(payload || fallback);
      })
      .catch((e) => {
        setError(e?.response?.data?.message || "Impossible de charger le profil de l'entreprise.");
      })
      .finally(() => setLoading(false));
  }, [companyId, fallback]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!companyId) return null;

  const c = company || {};
  const logo = mediaUrl(c.logo_url || c.logo_path);
  const cover = mediaUrl(c.cover_url || c.cover_image_url || c.banner_url || c.cover_path);

  const contacts = [
    [Mail, c.email],
    [Phone, c.phone],
    [Globe, c.website],
    [MapPin, [c.address, c.city, c.country].filter(Boolean).join(", ")],
    [Users, c.sector],
  ].filter(([, v]) => v);

  return createPortal(
    <div
      className="fixed inset-0 z-[9500] flex items-center justify-center bg-[#0B2235]/45 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] bg-white shadow-[0_30px_80px_-24px_rgba(11,52,69,.6)] dark:bg-[#0F2338]"
      >
        {/* En-tête visuel */}
        <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] dark:from-[#16B8B1]/30 dark:via-[#3478E8]/20 dark:to-transparent">
          {cover && (
            <img src={cover} alt="" className="h-full w-full object-cover" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-white/85 text-[#0B2235] shadow-sm transition hover:bg-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Logo + nom */}
        <div className="relative px-5 pb-4">
          <div className="-mt-10 flex items-end gap-3">
            <Photo
              src={logo}
              name={c.name}
              size={72}
              round="rounded-2xl"
              className="ring-4 ring-white dark:ring-[#0F2338]"
            />
            <div className="min-w-0 flex-1 pb-1">
              <h2 className="truncate text-[18px] font-extrabold text-[#0B2235] dark:text-white">
                {c.name || "Entreprise"}
              </h2>
              <p className="truncate text-[12px] font-semibold text-[#71869A] dark:text-slate-400">
                {[c.sector, c.city].filter(Boolean).join(" · ") || "Entreprise partenaire"}
              </p>
            </div>
            {c.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[10.5px] font-bold text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                <ShieldCheck size={12} /> Vérifiée
              </span>
            )}
          </div>
        </div>

        {/* Contenu scrollable */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[12.5px] font-semibold text-[#71869A]">
              <Loader2 size={16} className="animate-spin text-[#16B8B1]" />
              Chargement du profil…
            </div>
          ) : error ? (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          ) : (
            <div className="space-y-4">
              {/* Description */}
              {c.description && (
                <section>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">
                    À propos
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[12.5px] leading-6 text-[#36536B] dark:text-slate-300">
                    {c.description}
                  </p>
                </section>
              )}

              {/* Contacts */}
              {contacts.length > 0 && (
                <section>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">
                    Coordonnées
                  </p>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {contacts.map(([Icon, value], i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2.5 rounded-xl border border-[#EAF0F3] bg-[#FAFCFD] px-3 py-2 dark:border-white/10 dark:bg-white/5"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EAF8F7] text-[#0F9691] dark:bg-white/10">
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0 truncate text-[11.5px] font-semibold text-[#16324F] dark:text-slate-200">
                          {value}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Métadonnées */}
              <section className="flex flex-wrap gap-2 text-[10.5px] font-semibold">
                {c.industry && (
                  <span className="rounded-full bg-[#EAF8F7] px-2.5 py-1 text-[#0F9691] dark:bg-white/10">
                    {c.industry}
                  </span>
                )}
                {c.size && (
                  <span className="rounded-full bg-[#EAF8F7] px-2.5 py-1 text-[#0F9691] dark:bg-white/10">
                    {c.size} employés
                  </span>
                )}
                {c.founded_year && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8F7] px-2.5 py-1 text-[#0F9691] dark:bg-white/10">
                    <Calendar size={11} /> Depuis {c.founded_year}
                  </span>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Pied */}
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[#EAF0F3] bg-white/90 px-5 py-3 dark:border-white/10 dark:bg-[#0F2338]/95">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDE9EE] bg-white px-4 py-2 text-[12px] font-bold text-[#16324F] transition hover:border-[#16B8B1] hover:bg-[#F1FBFA] dark:border-white/10 dark:bg-white/10 dark:text-slate-200"
          >
            Fermer
          </button>

          <Link
            to={`/entreprises/${companyId}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-2 text-[12px] font-bold text-[#0B2235] shadow-[0_5px_15px_-7px_rgba(22,184,177,.65)] transition hover:bg-[#35D0C8]"
          >
            Voir la page complète
            <ExternalLink size={13} />
          </Link>
        </footer>
      </div>
    </div>,
    document.body
  );
}