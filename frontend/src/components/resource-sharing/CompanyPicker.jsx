/* Emplacement : src/components/resource-sharing/CompanyPicker.jsx */
import React, { useState } from "react";
import { BadgeCheck, Check, Handshake, MapPin } from "lucide-react";

const src = (p) => (!p ? null : /^(https?:|data:|\/)/.test(p) ? p : `/storage/${p}`);
const logoOf = (c) => src(c?.logo_url || c?.logo_path || c?.logo);
const photoOf = (o) => {
  const u = o?.profile?.user;
  return src(u?.avatar_url || u?.avatar_path || u?.avatar || o?.profile?.avatar_path);
};
const initials = (n = "?") => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const day = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

function Picture({ url, name, className = "", fit = "object-cover" }) {
  const [failed, setFailed] = useState(null);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-white bg-white font-extrabold text-[#0F9691] shadow-[0_16px_30px_-16px_rgba(22,50,79,0.45)] ${className}`}>
      {url && failed !== url
        ? <img src={url} alt={name} onError={() => setFailed(url)} className={`h-full w-full ${fit}`} />
        : initials(name)}
    </span>
  );
}

export default function CompanyPicker({ companies, value, onChange, offer }) {
  const current = companies.find((c) => String(c.id) === String(value)) || companies[0];
  const talent = offer?.profile?.user?.name || "Salarié";

  return (
    <section aria-label="Votre entreprise (qui accueille le salarié)" className="space-y-3">
      {/* La mise en relation : votre entreprise et le talent */}
      <div className="relative overflow-hidden rounded-[28px] border border-white bg-gradient-to-br from-[#C9F3F5] via-white to-[#D6E8FF] px-4 py-5 dark:border-white/10 dark:from-[#16B8B1]/15 dark:via-transparent dark:to-[#3478E8]/15">
        <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 h-36 w-36 rounded-full bg-[#A8EDE8]/80 blur-3xl" />
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <div className="flex flex-col items-center text-center">
            <Picture url={logoOf(current)} name={current?.name} fit="object-contain p-1" className="h-20 w-20 rounded-3xl text-xl" />
            <p className="mt-3 flex items-center gap-1 text-[13px] font-extrabold text-[#0B2235] dark:text-white">
              {current?.name}
              {current?.is_verified && <BadgeCheck size={14} className="text-[#16B8B1]" />}
            </p>
            <p className="text-[11px] font-semibold text-[#16324F]/65 dark:text-slate-300">Votre entreprise accueille</p>
            {current?.city && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-[#16324F]/60 dark:text-slate-400"><MapPin size={11} />{current.city}</p>
            )}
          </div>

          <div className="flex h-20 items-center" aria-hidden="true">
            <span className="w-5 border-t-2 border-dashed border-[#16B8B1] sm:w-12" />
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B2235] ring-8 ring-[#16B8B1]/15">
              <Handshake size={19} />
            </span>
            <span className="w-5 border-t-2 border-dashed border-[#16B8B1] sm:w-12" />
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <Picture url={photoOf(offer)} name={talent} className="h-20 w-20 rounded-full text-xl" />
              {offer?.company && (
                <Picture url={logoOf(offer.company)} name={offer.company.name} fit="object-contain p-0.5" className="!absolute -bottom-1 -right-2 h-8 w-8 rounded-xl text-[10px]" />
              )}
            </div>
            <p className="mt-3 line-clamp-2 text-[13px] font-extrabold text-[#0B2235] dark:text-white">{talent}</p>
            <p className="text-[11px] font-semibold text-[#16324F]/65 dark:text-slate-300">
              {offer?.company?.name ? `Salarié de ${offer.company.name}` : "Talent proposé"}
            </p>
          </div>
        </div>

        {offer?.start_at && offer?.end_at && (
          <p className="relative mx-auto mt-4 w-fit rounded-full border border-white bg-white/80 px-3.5 py-1.5 text-[11px] font-bold text-[#0B6F6B] backdrop-blur dark:border-white/10 dark:bg-white/10 dark:text-[#5EE0DA]">
            Disponible du {day(offer.start_at)} au {day(offer.end_at)}
          </p>
        )}
      </div>

      {/* Choix uniquement si vous avez plusieurs entreprises */}
      {companies.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {companies.map((c) => {
            const on = String(c.id) === String(value);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onChange(c.id)}
                aria-pressed={on}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl border p-2 pr-3.5 transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 ${
                  on ? "border-[#16B8B1] bg-[#D9F5F3] dark:bg-[#16B8B1]/20" : "border-white bg-white/70 dark:border-white/10 dark:bg-white/5"
                }`}
              >
                <Picture url={logoOf(c)} name={c.name} fit="object-contain p-0.5" className="h-9 w-9 rounded-xl text-[11px]" />
                <span className="text-[12px] font-bold text-[#0B2235] dark:text-white">{c.name}</span>
                {on && <Check size={14} strokeWidth={3} className="text-[#0F9691]" />}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}