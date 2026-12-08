import React from "react";

const TONES = {
  navy: "from-[#2A5F8A] to-[#0B1F33]",
  teal: "from-[#4FE8DF] to-[#12A8A1]",
  blue: "from-[#6BA2F5] to-[#2F6FE0]",
  amber: "from-[#FFCB5C] to-[#F59E0B]",
  violet: "from-[#B197FC] to-[#7C3AED]",
  rose: "from-[#FF8FA3] to-[#E11D48]",
};

/* Tuile d'icône « 3D » du dashboard : dégradé, reflet, ombre portée, légère inclinaison au survol */
export default function Icon3D({ icon: Icon, tone = "navy", size = 44, className = "" }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-[30%] bg-gradient-to-br text-white transition duration-300 ease-out hover:-translate-y-0.5 hover:-rotate-3 hover:scale-105 shadow-[0_10px_18px_-8px_rgba(11,31,51,0.6),inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-3px_6px_rgba(0,0,0,0.18)] ${TONES[tone] || TONES.navy} ${className}`}
    >
      <span aria-hidden className="pointer-events-none absolute inset-x-[14%] top-[6%] h-[38%] rounded-full bg-gradient-to-b from-white/45 to-transparent" />
      <Icon size={Math.round(size * 0.46)} strokeWidth={1.9} className="relative drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]" />
    </span>
  );
}