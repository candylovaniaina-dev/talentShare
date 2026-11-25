import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Calendar,
  Clock,
  Video,
  Loader2,
  AlertCircle,
  Link2,
  Send,
} from "lucide-react";
import api from "../services/api";

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

const nextMonday = () => {
  const d = new Date();
  const diff = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + diff);
  return d;
};

const DATE_SHORTCUTS = [
  { label: "Demain", get: () => addDays(1) },
  { label: "Dans 2 jours", get: () => addDays(2) },
  { label: "Lundi prochain", get: nextMonday },
];

const TIME_SHORTCUTS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/10 dark:border-white/10 dark:bg-[#0A1230] dark:text-white dark:placeholder:text-slate-500 dark:[color-scheme:dark]";

const chipClass = (active) =>
  `rounded-full border px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-35 ${
    active
      ? "border-[#16B8B1] bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"
      : "border-slate-200 text-slate-500 hover:border-[#16B8B1]/40 hover:bg-[#16B8B1]/5 hover:text-[#0F9691] dark:border-white/10 dark:text-slate-400 dark:hover:text-[#16B8B1]"
  }`;

function FieldLabel({ htmlFor, icon: Icon, children, optional, required }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300"
    >
      <Icon size={15} className="text-[#16B8B1]" />
      <span>{children}</span>
      {required && <span className="text-rose-500">*</span>}
      {optional && <span className="font-medium text-slate-400">Facultatif</span>}
    </label>
  );
}

export default function ScheduleInterviewModal({ application, onClose, onSuccess }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const minDate = toISO(new Date());
  const candidate = application?.profile?.user?.name;
  const isToday = date === minDate;

  // Un créneau est passé si la date choisie est aujourd'hui et l'heure déjà écoulée
  const isPastTime = (t) => {
    if (!isToday || !t) return false;
    const now = new Date();
    return t < `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, saving]);

  const submit = async (event) => {
    event.preventDefault();

    if (!date || !time) {
      setError("La date et l’heure sont obligatoires.");
      return;
    }
    if (date < minDate) {
      setError("Choisissez une date qui n’est pas déjà passée.");
      return;
    }
    if (isPastTime(time)) {
      setError("Cette heure est déjà passée. Choisissez un créneau à venir.");
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const interview_at = `${date}T${time}:00`;
      const response = await api.post(`/applications/${application.id}/schedule-interview`, {
        interview_at,
        interview_link: link.trim() || null,
      });
      onSuccess(response.data.application);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Une erreur est survenue lors de la programmation de l’entretien."
      );
    } finally {
      setSaving(false);
    }
  };

  const recap = useMemo(() => {
    if (!date || !time) return null;
    const d = new Date(`${date}T${time}:00`);
    if (Number.isNaN(d.getTime())) return null;

    return `${d.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })} à ${time}`;
  }, [date, time]);

  const clearError = () => setError(null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1F33]/60 backdrop-blur-sm font-['Plus_Jakarta_Sans',sans-serif] sm:items-center sm:p-5"
      onClick={() => !saving && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-interview-title"
        className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl shadow-[#0B1F33]/30 dark:bg-[#131E47] sm:max-w-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ============================ En-tête marine ============================ */}
        <header className="relative overflow-hidden bg-[#0B1F33] px-5 py-5 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-14 -top-20 h-48 w-48 rounded-full bg-[#16B8B1]/25 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#16B8B1] ring-1 ring-white/15">
                <Video size={21} />
              </div>
              <div className="min-w-0">
                <h2
                  id="schedule-interview-title"
                  className="truncate text-lg font-extrabold tracking-tight"
                >
                  Programmer un entretien
                </h2>
                <p className="mt-0.5 truncate text-sm text-white/70">
                  {candidate ? `Avec ${candidate}` : "Proposez un créneau au candidat"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Fermer"
              className="rounded-xl bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* ============================== Formulaire ============================== */}
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
            <p className="rounded-2xl bg-[#F3F6FC] p-4 text-xs leading-5 text-slate-600 dark:bg-white/5 dark:text-slate-400">
              Une invitation sera envoyée par e-mail. Selon la configuration du service, elle
              pourra être ajoutée au calendrier du candidat.
            </p>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p className="leading-5">{error}</p>
              </div>
            )}

            {/* Date */}
            <div>
              <FieldLabel htmlFor="interview-date" icon={Calendar} required>
                Date de l’entretien
              </FieldLabel>
              <input
                id="interview-date"
                type="date"
                required
                min={minDate}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  clearError();
                }}
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {DATE_SHORTCUTS.map((s) => {
                  const value = toISO(s.get());
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setDate(value);
                        clearError();
                      }}
                      className={chipClass(date === value)}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Heure */}
            <div>
              <FieldLabel htmlFor="interview-time" icon={Clock} required>
                Heure de l’entretien
              </FieldLabel>
              <input
                id="interview-time"
                type="time"
                required
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  clearError();
                }}
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {TIME_SHORTCUTS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={isPastTime(t)}
                    onClick={() => {
                      setTime(t);
                      clearError();
                    }}
                    className={`${chipClass(time === t)} tabular-nums`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Vérifiez le fuseau horaire avant d’envoyer l’invitation.
              </p>
            </div>

            {/* Lien */}
            <div>
              <FieldLabel htmlFor="interview-link" icon={Link2} optional>
                Lien de visioconférence
              </FieldLabel>
              <input
                id="interview-link"
                type="url"
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  clearError();
                }}
                placeholder="https://meet.google.com/…"
                className={inputClass}
              />
              <p className="mt-2 text-[11px] leading-5 text-slate-400">
                Laissez ce champ vide si votre application génère automatiquement un lien.
              </p>
            </div>

            {/* Récapitulatif */}
            {recap && (
              <div className="flex items-center gap-3 rounded-2xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 px-4 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1F33] text-[#16B8B1]">
                  <Calendar size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Créneau proposé
                  </p>
                  <p className="truncate text-sm font-extrabold capitalize text-[#0B1F33] dark:text-white">
                    {recap}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* =============================== Pied =============================== */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#131E47] sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/5"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving || !date || !time}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {saving ? "Envoi en cours…" : "Envoyer l’invitation"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}