import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

export default function SuccessOverlay({
  title = "Succès !",
  subtitle = "",
  duration = 2500,
  onComplete,
}) {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Évite de relancer les timers quand le parent recrée onComplete à chaque rendu
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 50);
    const leaveTimer = setTimeout(() => setLeaving(true), duration);
    const endTimer = setTimeout(() => onCompleteRef.current?.(), duration + 400);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(leaveTimer);
      clearTimeout(endTimer);
    };
  }, [duration]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#071522]/75 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-md transition-opacity duration-300 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
      role="alert"
      aria-live="polite"
    >
      <div
        className={`relative w-full max-w-sm overflow-hidden rounded-[28px] border border-white/10 bg-white text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] transition-all duration-500 dark:bg-[#0F2536] ${
          visible && !leaving ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-95 opacity-0"
        }`}
      >
        {/* Bandeau dégradé */}
        <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B1F33] via-[#0C3A48] to-[#0F8C88]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />
          <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-[#16B8B1]/30 blur-3xl" />

          <span className="absolute h-20 w-20 animate-ping rounded-full bg-[#16B8B1]/30" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#16B8B1] shadow-[0_12px_30px_-8px_rgba(22,184,177,0.7)]">
            <Check
              size={38}
              strokeWidth={3.5}
              className="text-[#0B1F33] animate-[checkPop_0.6s_ease-out]"
            />
          </span>
        </div>

        {/* Texte */}
        <div className="px-6 pb-6 pt-6">
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mx-auto mt-2 max-w-xs text-[13px] font-medium leading-6 text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        {/* Barre de progression */}
        <div className="h-1 w-full bg-slate-100 dark:bg-white/10">
          <div
            className="h-full origin-left bg-[#16B8B1]"
            style={{ animation: `successProgress ${duration}ms linear forwards` }}
          />
        </div>
      </div>

      <style>{`
        @keyframes checkPop {
          0% { transform: scale(0) rotate(-45deg); opacity: 0; }
          60% { transform: scale(1.2) rotate(0); opacity: 1; }
          100% { transform: scale(1) rotate(0); opacity: 1; }
        }
        @keyframes successProgress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-ping { animation: none; }
        }
      `}</style>
    </div>
  );
}