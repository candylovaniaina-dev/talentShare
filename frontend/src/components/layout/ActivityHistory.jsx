import React from "react";
import { History } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export default function ActivityHistory() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const active = pathname.startsWith("/history");

  return (
    <button
      type="button"
      onClick={() => navigate("/history")}
      aria-label="Historique d'activité"
      aria-current={active ? "page" : undefined}
      title="Historique d'activité"
      className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ring-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
        active
          ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] ring-white/60 shadow-[0_8px_18px_-8px_rgba(22,184,177,.8)]"
          : "bg-white/70 text-[#0B3445] ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 dark:hover:bg-[#16B8B1]/20 dark:hover:text-[#5EE0DA]"
      }`}
    >
      <History size={19} strokeWidth={1.9} />
    </button>
  );
}