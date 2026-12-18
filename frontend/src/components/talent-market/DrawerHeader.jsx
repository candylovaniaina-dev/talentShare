/* Emplacement : src/components/talent-market/DrawerHeader.jsx */
import React from "react";
import { Building2, X } from "lucide-react";
import { Avatar } from "./ui";

export default function DrawerHeader({ o, onClose }) {
  return (
    <header className="relative shrink-0 overflow-hidden border-b border-white bg-gradient-to-br from-[#EAF8FF] via-[#C9F3F5] to-[#BBDFFF] px-5 py-5 dark:border-white/10 dark:from-[#12354F] dark:via-[#12354F] dark:to-[#16324F] sm:px-7">
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-14 h-44 w-44 rounded-full bg-[#A8EDE8] blur-3xl dark:opacity-20" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-56 rounded-full bg-white/80 blur-3xl dark:opacity-10" />

      <div className="relative flex items-start justify-between gap-4">
        {o ? (
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <div className="shrink-0 rounded-2xl border border-white bg-white/60 p-1.5 shadow-[0_14px_28px_-18px_rgba(22,50,79,0.45)] backdrop-blur-xl">
              <Avatar name={o.talent.name} src={o.talent.avatar_url} size={58} />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <h2 className="text-[19px] font-extrabold leading-snug tracking-tight text-[#0B2235] dark:text-white">
                {o.talent.name}
              </h2>
              <p className="mt-1 line-clamp-2 text-[12px] font-bold text-[#0B6F6B] dark:text-[#5EE0DA]">
                {o.talent.headline || o.title}
              </p>
              <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-white bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-[#16324F] backdrop-blur dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
                <Avatar name={o?.company?.name} src={o?.company?.logo_url} size={22} square /> {o.company.name}
              </span>
            </div>
          </div>
        ) : (
          <span className="text-sm font-semibold text-[#16324F]/70 dark:text-slate-300">Chargement du profil…</span>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white bg-white/70 text-[#16324F] backdrop-blur transition hover:bg-white hover:text-[#0F9691] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:border-white/10 dark:bg-white/10 dark:text-white"
        >
          <X size={17} />
        </button>
      </div>
    </header>
  );
}