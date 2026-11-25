import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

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

export default function ConversationContextMenu({
  x,
  y,
  conversation,
  onClose,
  onAction,
}) {
  useJakartaFont();

  const ref = useRef(null);
  const [pos, setPos] = useState({ x, y });

  // Repositionnement automatique pour ne jamais sortir de l'écran
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let nx = x;
    let ny = y;
    if (x + r.width > window.innerWidth - 8) nx = window.innerWidth - r.width - 8;
    if (y + r.height > window.innerHeight - 8) ny = window.innerHeight - r.height - 8;
    setPos({ x: Math.max(8, nx), y: Math.max(8, ny) });
  }, [x, y]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    };

    const onEscape = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);

    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [onClose]);

  const items = [
    {
      label: "Marquer comme non lu",
      action: () => onAction("mark-unread", conversation),
    },
    {
      label: "Ouvrir la messagerie",
      action: () => onAction("open", conversation),
    },
    {
      label: "Archiver la discussion",
      action: () => onAction("archive", conversation),
    },
    {
      label: "Supprimer la discussion",
      danger: true,
      action: () => onAction("delete", conversation),
    },
  ];

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Actions de la conversation"
      style={{ position: "fixed", top: pos.y, left: pos.x }}
      className="z-[100] w-60 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 font-['Plus_Jakarta_Sans',sans-serif] shadow-[0_20px_60px_-20px_rgba(11,34,53,0.35)] dark:border-white/10 dark:bg-[#0F2A40]"
    >
      {items.map((item) => (
        <React.Fragment key={item.label}>
          {item.danger && <div className="mx-2 my-1.5 h-px bg-slate-100 dark:bg-white/10" />}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              item.action();
              onClose();
            }}
            className={`flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
              item.danger
                ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                : "text-slate-700 hover:bg-[#16B8B1]/10 hover:text-[#0F9691] dark:text-slate-200 dark:hover:text-[#5fd6d0]"
            }`}
          >
            {item.label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}