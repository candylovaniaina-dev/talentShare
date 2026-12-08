import React from "react";
import { Plus, ChevronRight, Mail, RefreshCw, UserRound } from "lucide-react";

function Avatar({ path, name }) {
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (path) {
    return (
      <img
        src={`/storage/${path}`}
        alt={name}
        className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-[#B9EDEB]/70"
      />
    );
  }

  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#36CFC9] to-[#0E7180] text-lg font-extrabold text-white ring-4 ring-[#B9EDEB]/70"
      aria-label={name}
    >
      {initials}
    </div>
  );
}

export default function EmployeeSelector({ employee, onOpenPicker }) {
  const getInfo = (emp) => {
    if (!emp) return null;

    const name =
      emp.user?.name ||
      `${emp.first_name || ""} ${emp.last_name || ""}`.trim() ||
      "Salarié";

    const position =
      emp.position ||
      emp.user?.professional_profile?.headline ||
      emp.user?.professionalProfile?.headline ||
      "Poste non défini";

    const email = emp.user?.email || emp.email || "";

    const avatar =
      emp.photo_path ||
      emp.user?.professional_profile?.avatar_path ||
      emp.user?.professionalProfile?.avatar_path;

    return { name, position, email, avatar };
  };

  const info = getInfo(employee);

  /* ===== Aucun salarié choisi ===== */
  if (!employee) {
    return (
      <button
        type="button"
        onClick={onOpenPicker}
        className="group relative flex w-full items-center gap-5 overflow-hidden rounded-3xl border-2 border-dashed border-[#36CFC9]/50 bg-gradient-to-br from-[#DDF8F7]/70 via-white/70 to-[#D3E6FF]/50 p-5 text-left backdrop-blur-md transition hover:border-[#16B8B1] hover:shadow-[0_22px_44px_-26px_rgba(15,150,145,.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] focus-visible:ring-offset-2"
      >
        <span className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#36CFC9]/25 blur-2xl" />

        {/* Silhouettes superposées */}
        <span className="relative flex shrink-0 items-center pl-2">
          <span className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-slate-400 ring-4 ring-white">
            <UserRound size={18} />
          </span>
          <span className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#B9EDEB] text-[#0F9691] ring-4 ring-white">
            <UserRound size={18} />
          </span>
          <span className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#2CC4BE] text-[#062B33] ring-4 ring-white transition group-hover:scale-110">
            <Plus size={19} />
          </span>
        </span>

        <span className="relative min-w-0 flex-1">
          <span className="block text-sm font-extrabold text-[#102D43]">
            Sélectionner un salarié
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-500">
            Parcourez votre équipe et choisissez le talent à proposer.
          </span>
        </span>

        <ChevronRight
          size={20}
          className="relative shrink-0 text-[#36CFC9] transition group-hover:translate-x-1 group-hover:text-[#0F9691]"
        />
      </button>
    );
  }

  /* ===== Salarié choisi ===== */
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/80 shadow-[0_18px_40px_-28px_rgba(16,45,67,.4)] backdrop-blur-md">
      <div className="h-1.5 bg-gradient-to-r from-[#36CFC9] to-[#0E7180]" />

      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar path={info.avatar} name={info.name} />

        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-xs font-bold text-[#0B7F7A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16B8B1]" />
            Collaborateur choisi
          </span>

          <p className="mt-2 truncate text-base font-extrabold text-[#102D43]">
            {info.name}
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-[#0F9691]">{info.position}</p>

          {info.email && (
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-400">
              <Mail size={12} className="shrink-0" />
              <span className="truncate">{info.email}</span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPicker}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/90 bg-white/85 px-4 py-2.5 text-sm font-bold text-[#102D43] shadow-sm transition hover:border-[#36CFC9] hover:bg-[#DDF8F7]/60 hover:text-[#0B7F7A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
        >
          <RefreshCw size={15} />
          Changer
        </button>
      </div>
    </div>
  );
}