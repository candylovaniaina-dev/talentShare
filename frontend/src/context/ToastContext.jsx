import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useEffect,
  useRef,
} from "react";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";

/*
  Système de notifications UNIQUE de TalentShare.
  - useToast().showToast(message, type, duration)   dans un composant
  - toastBridge.show(message, type)                  hors composant (utilisé par notify() de ui/Feedback.jsx)
  Toasts flottants, compacts, en haut à droite, couleurs pastel, fermeture manuelle.
*/

const ToastContext = createContext(null);

/* Pont pour les appels hors composants (notify, helpers…) */
export const toastBridge = { show: null };

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast doit être utilisé dans <ToastProvider>");
  }

  return context;
}

const STYLES = {
  success: {
    card: "bg-[#E4F9F5] border-[#A8EDE8]",
    icon: "bg-[#16B8B1]/20 text-[#0B6F6B]",
    bar: "bg-[#16B8B1]",
    title: "text-[#0B5F5B]",
    Icon: CheckCircle2,
    label: "Succès",
    duration: 4000,
  },
  error: {
    card: "bg-[#FFEAEF] border-[#F9C6D2]",
    icon: "bg-rose-500/15 text-rose-600",
    bar: "bg-rose-400",
    title: "text-[#A32142]",
    Icon: AlertCircle,
    label: "Erreur",
    duration: 6000,
  },
  info: {
    card: "bg-[#E8F3FF] border-[#BBDFFF]",
    icon: "bg-[#4F9BF0]/20 text-[#1F5FB0]",
    bar: "bg-[#4F9BF0]",
    title: "text-[#1A4F95]",
    Icon: Info,
    label: "Information",
    duration: 4500,
  },
  warning: {
    card: "bg-[#FFF5DE] border-[#F8DFA6]",
    icon: "bg-amber-500/20 text-amber-700",
    bar: "bg-amber-400",
    title: "text-[#7A4D00]",
    Icon: AlertTriangle,
    label: "Attention",
    duration: 5500,
  },
};

const MAX_TOASTS = 4;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const recent = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message, type = "success", duration) => {
    const kind = STYLES[type] ? type : type === "warn" ? "warning" : "info";
    const text = String(message ?? "").trim();
    if (!text) return;

    // Évite d'empiler deux fois exactement le même message en quelques instants
    const key = `${kind}:${text}`;
    const now = Date.now();
    if (now - (recent.current.get(key) || 0) < 1500) return;
    recent.current.set(key, now);

    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${now}-${Math.random()}`;

    setToasts((current) =>
      [...current, { id, message: text, type: kind, duration: duration ?? STYLES[kind].duration }].slice(-MAX_TOASTS)
    );
  }, []);

  /* Branche notify() de ui/Feedback.jsx sur ce même système */
  useEffect(() => {
    toastBridge.show = showToast;
    return () => {
      if (toastBridge.show === showToast) toastBridge.show = null;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed right-3 top-[84px] z-[10200] flex w-[calc(100%-1.5rem)] max-w-[380px] flex-col gap-2.5 sm:right-5 sm:top-[92px]"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} {...toast} onClose={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ id, message, type = "info", duration, onClose }) {
  const style = STYLES[type] || STYLES.info;
  const Icon = style.Icon;

  const [paused, setPaused] = useState(false);
  const remaining = useRef(duration);
  const startedAt = useRef(0);

  /* Fermeture automatique, mise en pause au survol */
  useEffect(() => {
    if (!duration || paused) return undefined;
    startedAt.current = Date.now();
    const timer = setTimeout(() => onClose(id), Math.max(remaining.current, 300));
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, duration, id, onClose]);

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto relative overflow-hidden rounded-2xl border shadow-[0_18px_40px_-18px_rgba(11,52,69,.45)] ${style.card}`}
      style={{ animation: "tsToastIn .28s cubic-bezier(.2,.8,.2,1) both" }}
    >
      <style>{`
        @keyframes tsToastIn { from { opacity: 0; transform: translateX(18px) scale(.97) } to { opacity: 1; transform: none } }
        @keyframes tsToastBar { from { transform: scaleX(1) } to { transform: scaleX(0) } }
        @media (prefers-reduced-motion: reduce) { [role="status"], [role="alert"] { animation: none !important } }
      `}</style>

      <div className="flex items-start gap-3 p-3.5 pr-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
          <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className={`text-[13px] font-extrabold leading-tight ${style.title}`}>{style.label}</p>
          <p className="mt-0.5 break-words text-[13px] font-medium leading-5 text-[#0B3445]/75">{message}</p>
        </div>

        <button
          type="button"
          onClick={() => onClose(id)}
          aria-label="Fermer la notification"
          className="shrink-0 rounded-lg p-1.5 text-[#0B3445]/40 transition hover:bg-white/70 hover:text-[#0B3445] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      {duration > 0 && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-0 h-[3px] w-full origin-left ${style.bar} opacity-70`}
          style={{
            animation: `tsToastBar ${duration}ms linear forwards`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      )}
    </div>
  );
}