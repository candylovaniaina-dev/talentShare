import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X, ArrowRight } from "lucide-react";

const CONFETTI_COLORS = ["#16B8B1", "#0F9691", "#0B1F33", "#F59E0B", "#8B5CF6", "#3B82F6", "#EC4899"];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SuccessModal({
  open,
  onClose,
  title = "Candidature envoyée !",
  message,
  primaryLabel = "Voir mes candidatures",
  primaryLink = "/my-activity",
}) {
  const [confetti, setConfetti] = useState([]);
  const primaryRef = useRef(null);

  // Confettis (désactivés si l'utilisateur réduit les animations)
  useEffect(() => {
    if (!open) return;

    if (prefersReducedMotion()) {
      setConfetti([]);
      return;
    }

    const items = Array.from({ length: 48 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1.5 + Math.random() * 1.5,
      rotate: Math.random() * 360,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 6 + Math.random() * 8,
      shape: Math.random() > 0.5 ? "circle" : "square",
    }));

    setConfetti(items);
  }, [open]);

  // Blocage du scroll + focus sur l'action principale
  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    primaryRef.current?.focus();

    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Touche Échap
  useEffect(() => {
    if (!open) return;

    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-title"
    >
      {/* Fond */}
      <button
        type="button"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#0B1F33]/70 backdrop-blur-sm"
      />

      {/* Confettis */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {confetti.map((c) => (
          <span
            key={c.id}
            className="absolute animate-confetti"
            style={{
              left: `${c.left}%`,
              top: "-20px",
              width: c.size,
              height: c.size,
              backgroundColor: c.color,
              borderRadius: c.shape === "circle" ? "50%" : "2px",
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.duration}s`,
              transform: `rotate(${c.rotate}deg)`,
            }}
          />
        ))}
      </div>

      {/* Carte */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl shadow-[#0B1F33]/40 dark:border dark:border-white/10 dark:bg-[#131E47]">
        {/* Halo turquoise */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#16B8B1]/20 blur-3xl"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 z-10 rounded-xl p-2 text-[#526B83] transition hover:bg-[#F1F6FA] dark:text-slate-400 dark:hover:bg-white/10"
        >
          <X size={18} />
        </button>

        <div className="relative flex flex-col items-center px-6 pb-8 pt-12 text-center sm:px-10 sm:pb-10">
          {/* Check animé */}
          <div className="relative mb-7">
            <span className="absolute inset-0 animate-ping-slow rounded-full bg-[#16B8B1]/30" />
            <span className="absolute inset-0 animate-ping-slower rounded-full bg-[#16B8B1]/20" />

            <div className="relative flex h-24 w-24 animate-pop items-center justify-center rounded-full bg-gradient-to-br from-[#16B8B1] to-[#0F9691] shadow-2xl shadow-[#16B8B1]/40">
              <svg
                width="50"
                height="50"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#0B1F33"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-draw"
                aria-hidden="true"
              >
                <polyline points="4 12 10 18 20 6" />
              </svg>
            </div>
          </div>

          <h2
            id="success-title"
            className="text-2xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white"
          >
            {title}
          </h2>

          {message && (
            <p className="mt-3 max-w-sm text-sm leading-6 text-[#64788C] dark:text-slate-400">
              {message}
            </p>
          )}

          <span className="mt-4 inline-flex items-center rounded-full border border-[#16B8B1]/30 bg-[#16B8B1]/10 px-3 py-1 text-xs font-bold text-[#0F9691] dark:text-[#16B8B1]">
            Bonne chance !
          </span>

          {/* Actions */}
          <div className="mt-8 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              ref={primaryRef}
              to={primaryLink}
              onClick={onClose}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F33] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#16B8B1] hover:text-[#0B1F33] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#0F9691] dark:hover:text-white dark:focus-visible:ring-offset-[#131E47]"
            >
              {primaryLabel}
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DDE7EF] bg-white px-5 py-3 text-sm font-bold text-[#334B63] transition hover:bg-[#F6F9FB] dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}