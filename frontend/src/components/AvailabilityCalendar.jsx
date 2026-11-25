import React, { useEffect, useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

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

const STATUS_COLORS = {
  available: "bg-[#16B8B1] text-[#0B2235]",
  partially_available: "bg-amber-300 text-[#26334B]",
  unavailable: "bg-rose-400 text-white",
  on_mission: "bg-[#3478E8] text-white",
};

const STATUS_DOTS = {
  available: "bg-[#16B8B1]",
  partially_available: "bg-amber-400",
  unavailable: "bg-rose-400",
  on_mission: "bg-[#3478E8]",
};

const STATUS_LABELS = {
  available: "Disponible",
  partially_available: "Partiellement disponible",
  unavailable: "Non disponible",
  on_mission: "En mission",
};

const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const MONTHS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const sameDay = (a, b) =>
  a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

export default function AvailabilityCalendar({ windows = [], onDayClick }) {
  useJakartaFont();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(null);

  const days = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();
    const arr = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth, -i);
      arr.push({ date: d, isCurrentMonth: false });
    }

    for (let i = 1; i <= totalDays; i++) {
      arr.push({ date: new Date(currentYear, currentMonth, i), isCurrentMonth: true });
    }

    while (arr.length < 42) {
      const last = arr[arr.length - 1].date;
      const d = new Date(last);
      d.setDate(d.getDate() + 1);
      arr.push({ date: d, isCurrentMonth: false });
    }

    return arr;
  }, [currentMonth, currentYear]);

  const getWindowForDay = (date) => {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);

    return windows.find((w) => {
      const start = new Date(w.start_at);
      start.setHours(0, 0, 0, 0);

      const end = new Date(w.end_at);
      end.setHours(23, 59, 59, 999);

      return dayStart >= start && dayStart <= end;
    });
  };

  // Calcul automatique : périodes du mois affiché + prochaine disponibilité
  const monthInfo = useMemo(() => {
    const start = new Date(currentYear, currentMonth, 1);
    const end = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
    const inMonth = windows.filter((w) => new Date(w.start_at) <= end && new Date(w.end_at) >= start);

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const next = windows
      .filter((w) => w.status === "available" && new Date(w.end_at) >= now)
      .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))[0];

    return { count: inMonth.length, next };
  }, [windows, currentMonth, currentYear]);

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((year) => year - 1);
    } else {
      setCurrentMonth((month) => month - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((year) => year + 1);
    } else {
      setCurrentMonth((month) => month + 1);
    }
  };

  const goToToday = () => {
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
    setSelectedDate(new Date());
  };

  const isToday = (date) => sameDay(date, today);
  const isSelected = (date) => !!selectedDate && sameDay(date, selectedDate);

  const selectedWindow = selectedDate ? getWindowForDay(selectedDate) : null;

  const workloadSuffix = (unit) => (unit === "percentage" ? "%" : unit === "hours_per_week" ? " h/sem" : " j/sem");

  const longDate = (d) =>
    d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B2235] dark:text-slate-200">
      {/* Navigation du mois */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-[17px] font-semibold tracking-tight text-[#0B2235] dark:text-white">
            {MONTHS_FR[currentMonth]} {currentYear}
          </h4>
          <p className="mt-0.5 text-[12px] text-slate-400">
            {monthInfo.count === 0
              ? "Aucune période ce mois-ci"
              : `${monthInfo.count} période${monthInfo.count > 1 ? "s" : ""} ce mois-ci`}
            {monthInfo.next && (
              <>
                {" · "}prochaine disponibilité le{" "}
                {new Date(monthInfo.next.start_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToToday}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-medium text-[#0B2235] transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-transparent dark:text-white"
          >
            Aujourd'hui
          </button>
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Mois précédent"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-transparent dark:text-slate-300"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Mois suivant"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-transparent dark:text-slate-300"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {/* Grille */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-2 shadow-sm sm:p-4 dark:border-white/10 dark:bg-[#0F2A40]">
        <div className="grid grid-cols-7 gap-y-1">
          {DAYS_FR.map((day) => (
            <div key={day} className="py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[11px]">
              {day}
            </div>
          ))}

          {days.map(({ date, isCurrentMonth }, index) => {
            const win = getWindowForDay(date);
            const col = index % 7;

            // Les jours d'une même période se rejoignent en bande continue sur une ligne
            const prev = col > 0 ? days[index - 1] : null;
            const next = col < 6 ? days[index + 1] : null;
            const joinPrev = !!win && !!prev && getWindowForDay(prev.date)?.id === win.id;
            const joinNext = !!win && !!next && getWindowForDay(next.date)?.id === win.id;

            const selected = isSelected(date);
            const currentDay = isToday(date);
            const painted = win && isCurrentMonth;

            return (
              <button
                key={index}
                type="button"
                onClick={() => setSelectedDate(date)}
                aria-pressed={selected}
                aria-label={`${longDate(date)}${win ? `, ${STATUS_LABELS[win.status] || win.status}` : ""}`}
                className="group relative flex aspect-square items-center justify-center text-[12px] font-medium sm:text-[13px]"
              >
                <span
                  className={[
                    "relative flex h-[88%] items-center justify-center transition",
                    joinPrev ? "ml-0 rounded-l-none" : "ml-0.5 rounded-l-xl",
                    joinNext ? "mr-0 rounded-r-none" : "mr-0.5 rounded-r-xl",
                    "w-full",
                    painted ? STATUS_COLORS[win.status] || "" : "",
                    !isCurrentMonth ? (win ? `${STATUS_COLORS[win.status] || ""} opacity-25` : "text-slate-300 dark:text-slate-600") : "",
                    isCurrentMonth && !win ? "text-slate-700 group-hover:bg-slate-50 dark:text-slate-200 dark:group-hover:bg-white/5" : "",
                    currentDay && !win ? "border border-[#16B8B1] bg-[#16B8B1]/10 text-[#0F9691]" : "",
                    selected ? "ring-2 ring-[#0B2235] ring-offset-2 dark:ring-[#16B8B1] dark:ring-offset-[#0F2A40]" : "",
                  ].join(" ")}
                >
                  {date.getDate()}
                  {currentDay && win && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-current" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Légende */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 px-1">
        {Object.entries(STATUS_LABELS).map(([status, label]) => (
          <div key={status} className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOTS[status]}`} />
            <span className="text-[11.5px] text-slate-500 dark:text-slate-300">{label}</span>
          </div>
        ))}
      </div>

      {/* Détails de la date sélectionnée */}
      {selectedDate && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm dark:border-white/10 dark:bg-[#0F2A40]">
          <div className={`h-1 ${selectedWindow ? `${STATUS_DOTS[selectedWindow.status] || "bg-slate-300"}` : "bg-slate-200 dark:bg-white/10"}`} />

          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">Jour sélectionné</p>
              <p className="mt-1 text-[14px] font-semibold capitalize text-[#0B2235] dark:text-white">{longDate(selectedDate)}</p>
            </div>
            {isToday(selectedDate) && (
              <span className="rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[10.5px] font-medium text-[#0F9691] dark:text-[#5fd6d0]">Aujourd'hui</span>
            )}
          </div>

          <div className="p-5">
            {selectedWindow ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOTS[selectedWindow.status] || "bg-slate-300"}`} />
                  <p className="text-[14px] font-semibold text-[#0B2235] dark:text-white">
                    {STATUS_LABELS[selectedWindow.status] || selectedWindow.status}
                  </p>
                  {selectedWindow.type && <span className="text-[12px] text-slate-400">· {selectedWindow.type}</span>}
                </div>

                <dl className="divide-y divide-slate-100 dark:divide-white/5">
                  {selectedWindow.workload_value != null && (
                    <div className="flex items-baseline justify-between py-2.5 first:pt-0">
                      <dt className="text-[12px] text-slate-400">Charge de travail</dt>
                      <dd className="text-[13px] font-medium text-[#0B2235] dark:text-white">
                        {selectedWindow.workload_value}
                        {workloadSuffix(selectedWindow.workload_unit)}
                      </dd>
                    </div>
                  )}
                  {selectedWindow.location_city && (
                    <div className="flex items-baseline justify-between py-2.5 first:pt-0">
                      <dt className="text-[12px] text-slate-400">Localisation</dt>
                      <dd className="text-[13px] font-medium text-[#0B2235] dark:text-white">{selectedWindow.location_city}</dd>
                    </div>
                  )}
                </dl>

                {selectedWindow.notes && (
                  <p className="whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-[12.5px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    {selectedWindow.notes}
                  </p>
                )}

                {onDayClick && (
                  <button
                    type="button"
                    onClick={() => onDayClick(selectedWindow)}
                    className="rounded-full bg-[#16B8B1] px-5 py-2.5 text-[12.5px] font-semibold text-[#0B2235] transition hover:bg-[#0F9691] hover:text-white"
                  >
                    Modifier cette disponibilité
                  </button>
                )}
              </div>
            ) : (
              <div className="py-3 text-center">
                <p className="text-[13.5px] font-medium text-[#0B2235] dark:text-white">Aucune disponibilité</p>
                <p className="mx-auto mt-1 max-w-xs text-[12px] leading-relaxed text-slate-400">Aucune période n'est déclarée pour cette date.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}