import React from "react";
import { ArrowRight } from "lucide-react";

/** Bandeau « Prochaine étape » : à placer dans un <Link> ou un <button>. */
export default function NextStep({ label }) {
  return (
    <span className="mt-4 flex w-full items-center justify-between rounded-2xl bg-gradient-to-br from-[#35E0D6] to-[#0F9691] px-5 py-3.5 text-left text-white shadow-[0_16px_30px_-16px_rgba(15,150,145,0.9)] transition hover:brightness-105">
      <span>
        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">Prochaine étape</span>
        <span className="block text-[14px] font-bold">{label}</span>
      </span>
      <ArrowRight size={18} />
    </span>
  );
}