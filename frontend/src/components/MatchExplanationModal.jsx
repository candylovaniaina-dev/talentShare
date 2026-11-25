import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "../services/api";
import ConfirmModal, { SuccessModal, ErrorModal } from "./ConfirmModal";

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}

const BREAKDOWN_ITEMS = [
  { key: "skills", label: "Compétences", track: "bg-[#16B8B1]" },
  { key: "availability", label: "Disponibilité", track: "bg-[#3478E8]" },
  { key: "location", label: "Localisation", track: "bg-[#0F9691]" },
  { key: "remote", label: "Télétravail", track: "bg-[#7C5CFC]" },
];

// Pastille de couleur selon le type de message (plus d'emoji)
const MESSAGE_DOTS = {
  success: "bg-emerald-400",
  error: "bg-rose-400",
  warning: "bg-amber-400",
  info: "bg-[#3478E8]",
};

export default function MatchExplanationModal({
  open,
  onClose,
  profileId,
  requestId,
  mode = "profile_request",
}) {
  useJakartaFont();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (!open || !profileId) return;

    let cancelled = false;

    const fetchExplanation = async () => {
      setLoading(true);
      setError(null);
      setData(null);

      const payload = { mode, profile_id: profileId };

      if (mode === "profile_request") {
        payload.request_id = requestId;
      }

      if (mode === "profile_offer") {
        payload.offer_id = requestId;
      }

      try {
        const response = await api.post("/match/explain", payload);
        if (!cancelled) setData(response.data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Impossible de charger les détails de cette correspondance."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExplanation();

    return () => {
      cancelled = true;
    };
  }, [open, profileId, requestId, mode]);

  // Animation des jauges à l'affichage des données
  useEffect(() => {
    if (!data) { setAnimate(false); return undefined; }
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [data]);

  // Échap pour fermer
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !error && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, error]);

  if (!open) return null;

  // Toute erreur passe par un modal
  if (error) {
    return <ErrorModal open title="Analyse indisponible" text={error} onClose={onClose} />;
  }

  const total = Number(data?.total);
  const safeTotal = Number.isFinite(total) ? Math.max(0, Math.min(100, total)) : 0;

  const recommendation =
    safeTotal >= 80
      ? {
          title: "Excellente correspondance",
          message: "Ce candidat correspond très bien. Contactez-le rapidement.",
          style: "bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300",
          stroke: "#16B8B1",
        }
      : safeTotal >= 60
      ? {
          title: "Bonne correspondance",
          message: "Le profil semble adapté. Vous pouvez envisager de proposer la mission.",
          style: "bg-blue-50 text-blue-800 dark:bg-[#3478E8]/10 dark:text-blue-300",
          stroke: "#3478E8",
        }
      : {
          title: "Correspondance à renforcer",
          message: "Des informations plus détaillées sur les compétences et les disponibilités peuvent améliorer l'évaluation.",
          style: "bg-amber-50 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300",
          stroke: "#F5B342",
        };

  // Jauge circulaire
  const R = 42;
  const C = 2 * Math.PI * R;
  const dash = animate ? (safeTotal / 100) * C : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06141F]/65 p-3 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="match-explanation-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-[#0F2A40]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-1 shrink-0 bg-gradient-to-r from-[#7BE9D3] via-[#16B8B1] to-[#3478E8]" />

        <header className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6 dark:border-white/10">
          <div>
            <h2 id="match-explanation-title" className="text-[15px] font-semibold text-[#0B2235] dark:text-white">
              Pourquoi ce score ?
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slate-400">Comprendre les critères de correspondance</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            <X size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {loading && (
            <div className="animate-pulse space-y-5 py-2">
              <div className="flex items-center gap-5">
                <div className="h-24 w-24 rounded-full bg-slate-100 dark:bg-white/10" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-3.5 w-3/5 rounded-full bg-slate-100 dark:bg-white/10" />
                  <div className="h-3 w-4/5 rounded-full bg-slate-100 dark:bg-white/10" />
                </div>
              </div>
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-3 rounded-full bg-slate-100 dark:bg-white/10" />)}
              <p className="text-center text-[12px] text-slate-400">Analyse de la correspondance…</p>
            </div>
          )}

          {!loading && !error && data && (
            <div className="space-y-7">
              {/* Score global */}
              <div className="flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
                    <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" className="stroke-slate-100 dark:stroke-white/10" />
                    <circle
                      cx="50"
                      cy="50"
                      r={R}
                      fill="none"
                      strokeWidth="8"
                      strokeLinecap="round"
                      stroke={recommendation.stroke}
                      strokeDasharray={`${dash} ${C}`}
                      style={{ transition: "stroke-dasharray 0.9s ease-out" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-baseline justify-center pt-[34px]">
                    <span className="text-[26px] font-semibold tracking-tight text-[#0B2235] dark:text-white">{safeTotal}</span>
                    <span className="text-[12px] font-medium text-slate-400">%</span>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Score global</p>
                  <p className="mt-1.5 text-[15px] font-semibold leading-snug text-[#0B2235] dark:text-white">
                    {data.profile?.name || "Profil"}
                    <span className="mx-1.5 font-normal text-[#16B8B1]">×</span>
                    {data.target?.title || "Recherche"}
                  </p>
                  <p className="mt-1 text-[12.5px] font-medium text-slate-500 dark:text-slate-400">{recommendation.title}</p>
                </div>
              </div>

              {/* Détail du calcul */}
              {data.breakdown && Object.keys(data.breakdown).length > 0 && (
                <section>
                  <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Détail du calcul</h3>

                  <div className="space-y-4">
                    {BREAKDOWN_ITEMS.map(({ key, label, track }) => {
                      const rawValue = Number(data.breakdown[key] ?? 0);
                      const value = Number.isFinite(rawValue) ? Math.max(0, Math.min(100, rawValue)) : 0;

                      return (
                        <div key={key}>
                          <div className="mb-1.5 flex items-center justify-between gap-3">
                            <span className="text-[13px] text-slate-600 dark:text-slate-300">{label}</span>
                            <span className="text-[13px] font-semibold tabular-nums text-[#0B2235] dark:text-white">{value}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                            <div
                              className={`h-full rounded-full ${track}`}
                              style={{ width: `${animate ? value : 0}%`, transition: "width 0.8s ease-out" }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Analyse détaillée */}
              {Array.isArray(data.explanation) && data.explanation.length > 0 && (
                <section>
                  <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Analyse détaillée</h3>

                  <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/70 dark:divide-white/5 dark:border-white/10">
                    {data.explanation.map((item, index) => (
                      <li key={`${item.type || "info"}-${index}`} className="flex items-start gap-3 px-4 py-3 text-[13px] leading-5 text-slate-700 dark:text-slate-200">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${MESSAGE_DOTS[item.type] || "bg-slate-300"}`} />
                        <span>{item.label}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Recommandation */}
              <section className={`rounded-2xl px-4 py-3.5 ${recommendation.style}`}>
                <h3 className="text-[13px] font-semibold">{recommendation.title}</h3>
                <p className="mt-1 text-[13px] leading-5">{recommendation.message}</p>
              </section>

              <p className="text-[11.5px] leading-5 text-slate-400">
                Le score est une aide à la décision. Pensez à consulter le profil complet avant de prendre une décision.
              </p>
            </div>
          )}
        </div>

        <footer className="flex shrink-0 justify-end border-t border-slate-100 px-5 py-3 sm:px-6 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#0B2235] px-6 py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-[#163650] focus:outline-none focus:ring-4 focus:ring-[#0B2235]/15 dark:bg-[#16B8B1] dark:text-[#0B2235] dark:hover:bg-[#0F9691]"
          >
            Fermer
          </button>
        </footer>
      </section>
    </div>
  );
}