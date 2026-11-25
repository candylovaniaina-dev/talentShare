import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { Card, SectionTitle, EmptyState, GhostButton } from "./ui/Card";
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

const STATUS_CONFIG = {
  available: { label: "Disponible", dot: "bg-[#16B8B1]", pill: "bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5fd6d0]", bar: "bg-[#16B8B1]" },
  partially_available: { label: "Partiellement disponible", dot: "bg-amber-400", pill: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", bar: "bg-amber-400" },
  unavailable: { label: "Non disponible", dot: "bg-rose-400", pill: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300", bar: "bg-rose-400" },
  on_mission: { label: "En mission", dot: "bg-[#3478E8]", pill: "bg-[#3478E8]/10 text-[#3478E8] dark:text-[#7ea6f0]", bar: "bg-[#3478E8]" },
};

const TYPE_LABELS = {
  full_time: "Temps plein",
  part_time: "Temps partiel",
  freelance: "Freelance",
  internship: "Stage",
  mission: "Mission",
};

const LOCATION_LABELS = {
  onsite: "Sur site",
  remote: "Télétravail",
  hybrid: "Hybride",
};

const UNIT_LABELS = {
  percentage: "%",
  hours_per_week: "h/sem",
  days_per_week: "j/sem",
};

const DAY = 86400000;

const dayStart = (v) => {
  const d = new Date(v);
  d.setHours(0, 0, 0, 0);
  return d;
};

export default function AvailabilitySection({ profile, onOpenModal, onDelete }) {
  useJakartaFont();

  const [view, setView] = useState("list");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState(null);

  const windows = profile?.availability_windows || [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = windows
    .filter((w) => new Date(w.end_at) >= today)
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at));

  const past = windows
    .filter((w) => new Date(w.end_at) < today)
    .sort((a, b) => new Date(b.start_at) - new Date(a.start_at));

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await onDelete(toDelete.id);
      setToDelete(null);
      setDeleted(true);
    } catch (e) {
      setToDelete(null);
      setError(e?.response?.data?.message || "La disponibilité n'a pas pu être supprimée. Réessayez dans un instant.");
    } finally {
      setDeleting(false);
    }
  };

  const tab = (active) =>
    `-mb-px border-b-2 px-1 pb-3 text-[13px] font-medium transition ${
      active
        ? "border-[#16B8B1] text-[#0B2235] dark:text-white"
        : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
    }`;

  return (
    <Card className="border-none bg-transparent shadow-none dark:bg-transparent">
      <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
        <SectionTitle
          title="Disponibilités"
          action={
            <GhostButton icon={Plus} onClick={() => onOpenModal("availability")}>
              Ajouter
            </GhostButton>
          }
        />

        {/* Onglets soulignés + résumé automatique */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 dark:border-white/10">
          <div className="flex gap-6">
            <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} className={tab(view === "list")}>
              Liste
            </button>
            <button type="button" onClick={() => setView("calendar")} aria-pressed={view === "calendar"} className={tab(view === "calendar")}>
              Calendrier
            </button>
          </div>
          <p className="pb-3 text-[12px] text-slate-400">
            {windows.length} période{windows.length !== 1 ? "s" : ""}
            {upcoming.length > 0 && ` · ${upcoming.length} à venir`}
          </p>
        </div>

        {windows.length === 0 ? (
          <EmptyState
            emoji="🗓️"
            text="Aucune disponibilité renseignée. Ajoutez une période pour indiquer aux recruteurs quand vous êtes disponible."
            action={
              <button
                type="button"
                onClick={() => onOpenModal("availability")}
                className="rounded-full bg-[#16B8B1] px-5 py-2.5 text-[12.5px] font-semibold text-[#0B2235] transition hover:bg-[#0F9691] hover:text-white"
              >
                Ajouter une période
              </button>
            }
          />
        ) : view === "calendar" ? (
          <AvailabilityCalendar windows={windows} onDayClick={(window) => onOpenModal("availability", window)} />
        ) : (
          <div className="space-y-8">
            {upcoming.length > 0 && (
              <section>
                <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">À venir</h3>

                {/* Pipeline vertical */}
                <ol className="relative space-y-4 pl-6">
                  <span className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-[#16B8B1]/60 via-slate-200 to-transparent dark:via-white/10" aria-hidden="true" />
                  {upcoming.map((window) => (
                    <WindowCard
                      key={window.id}
                      w={window}
                      timeline
                      onEdit={() => onOpenModal("availability", window)}
                      onDelete={() => setToDelete(window)}
                    />
                  ))}
                </ol>
              </section>
            )}

            {past.length > 0 && (
              <section className="border-t border-slate-100 pt-5 dark:border-white/10">
                <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Historique</h3>
                <ul className="space-y-3">
                  {past.slice(0, 3).map((window) => (
                    <WindowCard
                      key={window.id}
                      w={window}
                      compact
                      onEdit={() => onOpenModal("availability", window)}
                      onDelete={() => setToDelete(window)}
                    />
                  ))}
                </ul>
                {past.length > 3 && (
                  <p className="mt-3 text-center text-[12px] text-slate-400">
                    {past.length - 3} autre{past.length - 3 > 1 ? "s" : ""} période{past.length - 3 > 1 ? "s" : ""} dans l'historique
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!toDelete}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        title="Supprimer cette disponibilité ?"
        description="Cette période sera retirée de votre planning et ne sera plus visible des recruteurs. Cette action est définitive."
        confirmText="Supprimer"
        variant="danger"
        loading={deleting}
      />

      <SuccessModal
        open={deleted}
        title="Disponibilité supprimée"
        text="La période a bien été retirée de votre planning."
        onClose={() => setDeleted(false)}
      />

      <ErrorModal open={!!error} title="Suppression impossible" text={error} onClose={() => setError(null)} />
    </Card>
  );
}

function WindowCard({ w, onEdit, onDelete, compact = false, timeline = false }) {
  const config = STATUS_CONFIG[w.status] || STATUS_CONFIG.available;

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date non définie";
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  };

  const start = dayStart(w.start_at);
  const end = dayStart(w.end_at);
  const now = dayStart(new Date());

  const inProgress = start <= now && end >= now;
  const total = Math.max(1, Math.round((end - start) / DAY) + 1);
  const elapsed = Math.min(total, Math.max(0, Math.round((now - start) / DAY) + 1));
  const percent = Math.round((elapsed / total) * 100);
  const startsIn = Math.round((start - now) / DAY);

  // Libellé automatique de l'état temporel
  const when = compact
    ? "Terminée"
    : inProgress
      ? `En cours · ${total - elapsed} j restant${total - elapsed > 1 ? "s" : ""}`
      : startsIn === 1
        ? "Débute demain"
        : `Débute dans ${startsIn} jours`;

  const workloadUnit = UNIT_LABELS[w.workload_unit] || "%";
  const location = LOCATION_LABELS[w.location_type] || w.location_type || null;

  const rows = [
    ["Période", `${formatDate(w.start_at)} → ${formatDate(w.end_at)}`],
    w.workload_value != null && w.workload_value !== "" && ["Charge", `${w.workload_value} ${workloadUnit}`],
    (location || w.location_city) && ["Lieu", `${location || ""}${w.location_city ? `${location ? " · " : ""}${w.location_city}` : ""}`],
  ].filter(Boolean);

  const Tag = timeline ? "li" : "li";

  return (
    <Tag className="relative">
      {timeline && (
        <span
          className={`absolute -left-6 top-5 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-white ring-2 ring-white dark:bg-[#0D192D] dark:ring-[#0D192D]`}
          aria-hidden="true"
        >
          <span className={`h-[11px] w-[11px] rounded-full ${config.dot} ${inProgress ? "ring-4 ring-[#16B8B1]/25" : ""}`} />
        </span>
      )}

      <article
        className={`group overflow-hidden rounded-2xl border border-slate-200/70 bg-white transition duration-200 hover:border-[#16B8B1]/40 hover:shadow-[0_14px_34px_-22px_rgba(11,34,53,0.4)] dark:border-white/10 dark:bg-[#0F2A40] ${
          compact ? "opacity-80 hover:opacity-100" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${config.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
              {config.label}
            </span>
            {w.type && <span className="text-[12px] text-slate-400">{TYPE_LABELS[w.type] || w.type}</span>}
            {w.is_recurring && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-300">Récurrent</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-[#0F9691] dark:text-slate-300 dark:hover:bg-white/10"
            >
              Modifier
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
            >
              Supprimer
            </button>
          </div>
        </div>

        <dl className="grid gap-x-6 gap-y-2.5 px-4 pb-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
          {rows.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">{k}</dt>
              <dd className="mt-0.5 break-words text-[12.5px] font-medium text-[#0B2235] dark:text-white">{v}</dd>
            </div>
          ))}
        </dl>

        {/* Progression automatique */}
        {!compact && (
          <div className="border-t border-slate-100 px-4 py-3 sm:px-5 dark:border-white/10">
            <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
              <span className={inProgress ? "font-medium text-[#0F9691] dark:text-[#5fd6d0]" : "text-slate-400"}>{when}</span>
              {inProgress && <span className="text-slate-400">{percent}%</span>}
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div className={`h-full rounded-full ${config.bar}`} style={{ width: `${inProgress ? percent : 0}%` }} />
            </div>
          </div>
        )}

        {!compact && w.notes && (
          <div className="border-t border-slate-100 px-4 py-3 sm:px-5 dark:border-white/10">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">Notes</p>
            <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">{w.notes}</p>
          </div>
        )}
      </article>
    </Tag>
  );
}