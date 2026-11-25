import React, { useEffect, useState } from "react";
import { Star, X, Loader2, AlertCircle } from "lucide-react";
import api from "../services/api";

// Critères selon le rôle de la personne qui évalue
const CRITERIA_TALENT = [
  { key: "skills_score", label: "Compétences" },
  { key: "quality_score", label: "Qualité du travail" },
  { key: "communication_score", label: "Communication" },
  { key: "punctuality_score", label: "Ponctualité" },
  { key: "collaboration_score", label: "Collaboration" },
];

const CRITERIA_COMPANY = [
  { key: "skills_score", label: "Environnement de travail" },
  { key: "quality_score", label: "Management / Suivi" },
  { key: "communication_score", label: "Communication" },
  { key: "punctuality_score", label: "Respect des engagements" },
  { key: "collaboration_score", label: "Ambiance d'équipe" },
];

const RATING_LABELS = ["", "Insuffisant", "Passable", "Bien", "Très bien", "Excellent"];

const INITIAL_SCORES = {
  skills_score: 0,
  quality_score: 0,
  communication_score: 0,
  punctuality_score: 0,
  collaboration_score: 0,
};

function StarRating({ id, label, value, invalid, onChange }) {
  const [hover, setHover] = useState(0);
  const active = hover || value;

  return (
    <div
      className={`rounded-2xl border p-3.5 transition ${
        invalid
          ? "border-rose-300 bg-rose-50/60 dark:border-rose-500/40 dark:bg-rose-500/5"
          : "border-slate-100 bg-slate-50/70 dark:border-white/5 dark:bg-white/[0.03]"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <span
          id={id}
          className="text-sm font-bold text-[#0B1F33] dark:text-white"
        >
          {label}
        </span>

        <span
          className={`min-w-[72px] text-right text-xs font-bold tabular-nums transition-colors ${
            active ? "text-[#0F9691] dark:text-[#16B8B1]" : "text-slate-400"
          }`}
          aria-live="polite"
        >
          {active ? RATING_LABELS[active] : "Non noté"}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={id}
        className="flex items-center gap-1.5"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = active >= star;

          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} sur 5`}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHover(star)}
              onFocus={() => setHover(star)}
              onBlur={() => setHover(0)}
              className={`flex h-10 flex-1 items-center justify-center rounded-xl transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#131E47] ${
                filled
                  ? "bg-amber-400 text-white shadow-sm shadow-amber-400/30"
                  : "bg-white text-slate-300 hover:bg-slate-100 dark:bg-white/5 dark:text-slate-600 dark:hover:bg-white/10"
              }`}
            >
              <Star size={18} fill={filled ? "currentColor" : "none"} strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ReviewModal({ mission, isTalent, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [comment, setComment] = useState("");
  const [scores, setScores] = useState(INITIAL_SCORES);
  const [showMissing, setShowMissing] = useState(false);

  const criteria = isTalent ? CRITERIA_TALENT : CRITERIA_COMPANY;
  const ratedCount = criteria.filter((c) => scores[c.key] > 0).length;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !loading && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, loading]);

  const setScore = (key, value) => {
    setError(null);
    setScores((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const allFilled = criteria.every((c) => scores[c.key] > 0);
    if (!allFilled) {
      setShowMissing(true);
      setError("Veuillez noter tous les critères avant de valider.");
      return;
    }

    setLoading(true);
    try {
      await api.post(`/missions/${mission.id}/ratings`, {
        ...scores,
        comment: comment.trim() || null,
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi de l'évaluation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-end justify-center bg-[#0B1F33]/70 backdrop-blur-sm font-['Plus_Jakarta_Sans',sans-serif] sm:items-center sm:p-4"
      onClick={() => !loading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/70 bg-white shadow-2xl shadow-[#0B1F33]/30 dark:border-white/10 dark:bg-[#131E47] sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id="review-title"
              className="text-lg font-extrabold tracking-tight text-[#0B1F33] dark:text-white"
            >
              Évaluer la mission
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {mission?.title ? (
                <>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {mission.title}
                  </span>
                  {" · "}
                </>
              ) : null}
              {isTalent
                ? "Partagez votre expérience chez l'entreprise."
                : "Partagez votre retour sur le talent."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fermer"
            className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-5 sm:px-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <p className="leading-5">{error}</p>
              </div>
            )}

            {criteria.map((c) => (
              <StarRating
                key={c.key}
                id={`rating-${c.key}`}
                label={c.label}
                value={scores[c.key]}
                invalid={showMissing && scores[c.key] === 0}
                onChange={(value) => setScore(c.key, value)}
              />
            ))}

            {/* Commentaire */}
            <div className="pt-2">
              <label
                htmlFor="review-comment"
                className="mb-2 flex items-baseline justify-between text-sm font-bold text-[#0B1F33] dark:text-white"
              >
                Commentaire
                <span className="text-xs font-medium text-slate-400">Facultatif</span>
              </label>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Partagez un détail marquant…"
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/10 dark:border-white/10 dark:bg-[#0A1230] dark:text-white"
              />
            </div>
          </div>

          {/* Pied */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 dark:border-white/10 sm:px-6">
            <p className="text-xs font-semibold tabular-nums text-slate-400">
              {ratedCount}/{criteria.length} notés
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white disabled:opacity-50 disabled:shadow-none"
              >
                {loading && <Loader2 size={15} className="animate-spin" />}
                {loading ? "Envoi…" : "Envoyer l'évaluation"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}