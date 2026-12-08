import React, { useCallback, useEffect, useRef } from "react";
import Toast from "../ui/Toast";

/* Emplacement : src/components/requests/SuccessOverlay.jsx
 * Les confirmations ne bloquent plus l'écran : le succès s'affiche désormais dans le système de toasts
 * partagé (haut à droite). Le contrat reste identique : onComplete() est appelé après `duration` ms
 * (ou dès que la notification est fermée), ce qui referme la fenêtre parente comme avant. */
export default function SuccessOverlay({ title = "Succès !", subtitle = "", duration = 2500, onComplete }) {
  const completeRef = useRef(onComplete);
  const doneRef = useRef(false);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    completeRef.current?.();
  }, []);

  useEffect(() => {
    const timer = setTimeout(finish, duration);
    return () => clearTimeout(timer);
  }, [duration, finish]);

  const message = subtitle ? `${title} — ${subtitle}` : title;

  return (
    <div className="relative z-[200]" role="status" aria-live="polite">
      <Toast message={message} type="success" onClose={finish} />
    </div>
  );
}
