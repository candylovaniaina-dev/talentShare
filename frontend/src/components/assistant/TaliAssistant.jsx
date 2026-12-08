import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp, RotateCcw, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

/* ============================================================
   CONFIG
============================================================ */

const ASSISTANT_NAME = "Tali";

// Pour utiliser ta propre image (logo, mascotte…), mets son chemin ici.
// Exemple : "/tali.png" (fichier placé dans frontend/public/tali.png). Laisse "" pour l'icône par défaut.
const TALI_AVATAR_URL = "";
const MAX_INPUT = 1000;
const HISTORY_SENT = 20;

// Pages où le widget ne doit pas apparaître
const HIDDEN_ON = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/email/verify",
  "/auth/callback",
  "/interview/",
];

const SUGGESTIONS = {
  company: [
    "Résume l'activité de mon entreprise",
    "Quels talents sont disponibles en design ?",
    "Aide-moi à rédiger une offre d'emploi",
    "Comment partager un employé avec une autre entreprise ?",
  ],
  employee: [
    "Trouve-moi des offres en développement web",
    "Comment améliorer mon profil ?",
    "Où en sont mes candidatures ?",
    "Comment fonctionne le score de matching ?",
  ],
  default: [
    "Comment fonctionne TalentShare ?",
    "Qu'est-ce que le recrutement partagé ?",
    "Quelles offres sont ouvertes en ce moment ?",
  ],
};

/* ============================================================
   MINI-MARKDOWN (gras, liens, listes) — sans dangerouslySetInnerHTML
============================================================ */

function renderInline(text, onLinkClick) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m;
  let i = 0;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];

    if (tok.startsWith("**")) {
      out.push(<strong key={`b${i++}`}>{tok.slice(2, -2)}</strong>);
    } else {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      const label = lm[1];
      const href = lm[2];
      const cls =
        "font-medium text-[#0F9691] underline underline-offset-2 hover:text-[#16B8B1] dark:text-[#5EE0DA]";

      if (href.startsWith("/") && !href.startsWith("//")) {
        out.push(
          <Link key={`l${i++}`} to={href} onClick={onLinkClick} className={cls}>
            {label}
          </Link>
        );
      } else if (/^https:\/\//.test(href)) {
        out.push(
          <a key={`l${i++}`} href={href} target="_blank" rel="noopener noreferrer" className={cls}>
            {label}
          </a>
        );
      } else {
        out.push(label);
      }
    }
    last = m.index + tok.length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

function RichText({ text, onLinkClick }) {
  const lines = text.split("\n");
  const blocks = [];
  let list = null;

  const flush = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);

    if (bullet || numbered) {
      const kind = bullet ? "ul" : "ol";
      if (!list || list.kind !== kind) {
        flush();
        list = { kind, items: [] };
      }
      list.items.push((bullet || numbered)[1]);
    } else if (line.trim() === "") {
      flush();
    } else {
      flush();
      blocks.push({ kind: "p", text: line, key: idx });
    }
  });
  flush();

  return (
    <div className="space-y-2">
      {blocks.map((b, i) => {
        if (b.kind === "p") {
          return <p key={i}>{renderInline(b.text, onLinkClick)}</p>;
        }
        const Tag = b.kind;
        return (
          <Tag
            key={i}
            className={`ml-5 space-y-1 ${b.kind === "ul" ? "list-disc" : "list-decimal"}`}
          >
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it, onLinkClick)}</li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}

/* ============================================================
   PETITS COMPOSANTS
============================================================ */

/* Icône de Tali : une bulle de discussion souriante */
function TaliIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.8c-5.2 0-9.2 3.6-9.2 8.3 0 2.4 1.1 4.5 2.9 6l-.9 3.6a.6.6 0 0 0 .86.68l4-2.1c.74.15 1.5.23 2.3.23 5.2 0 9.2-3.6 9.2-8.4S17.2 2.8 12 2.8Z"
        fill="currentColor"
      />
      <circle cx="8.9" cy="10.6" r="1.25" fill="#0B1F33" />
      <circle cx="15.1" cy="10.6" r="1.25" fill="#0B1F33" />
      <path
        d="M8.6 14.1c.8 1.1 1.9 1.7 3.4 1.7s2.6-.6 3.4-1.7"
        stroke="#0B1F33"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TaliAvatar({ size = 36 }) {
  if (TALI_AVATAR_URL) {
    return (
      <img
        src={TALI_AVATAR_URL}
        alt=""
        aria-hidden="true"
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#16B8B1] to-[#0B1F33] text-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <TaliIcon size={size * 0.62} />
    </span>
  );
}

function TypingDots() {
  return (
    <div className="flex items-end gap-2">
      <TaliAvatar size={28} />
      <div
        className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 dark:bg-slate-800"
        role="status"
        aria-label="Tali est en train d'écrire"
      >
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            className="h-2 w-2 rounded-full bg-slate-400 motion-safe:animate-bounce dark:bg-slate-500"
            style={{ animationDelay: `${d * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   COMPOSANT PRINCIPAL
============================================================ */

export default function TaliAssistant() {
  const { user } = useAuth() || {};
  const { pathname } = useLocation();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  const storageKey = user?.id ? `tali_chat_${user.id}` : null;
  const firstName = user?.first_name || (user?.name || "").split(" ")[0] || "";
  const roleKey = user?.role === "company" ? "company" : ["employee", "student"].includes(user?.role) ? "employee" : "default";

  const greeting = useMemo(
    () => ({
      role: "assistant",
      greeting: true,
      content: `Salut${firstName ? " " + firstName : ""} ! Je suis **${ASSISTANT_NAME}**, ton assistant TalentShare. Je peux t'aider à trouver des offres ou des talents, comprendre la plateforme, améliorer ton profil ou préparer un entretien. Que veux-tu faire ?`,
    }),
    [firstName]
  );

  /* ---------- Historique (sessionStorage, par utilisateur) ---------- */
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      setMessages(Array.isArray(saved) ? saved : []);
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      /* stockage indisponible : on ignore */
    }
  }, [messages, storageKey]);

  /* ---------- Petite bulle d'invitation (une seule fois par session) ---------- */
  useEffect(() => {
    if (!user?.id) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("tali_hint_seen") === "1";
    } catch {
      /* ignore */
    }
    if (seen) return;

    const t = setTimeout(() => setShowHint(true), 3500);
    return () => clearTimeout(t);
  }, [user?.id]);

  const dismissHint = useCallback(() => {
    setShowHint(false);
    try {
      sessionStorage.setItem("tali_hint_seen", "1");
    } catch {
      /* ignore */
    }
  }, []);

  /* ---------- Scroll auto, focus, Échap ---------- */
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      dismissHint();
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open, dismissHint]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* ---------- Envoi ---------- */
  const send = useCallback(
    async (rawText) => {
      const text = (rawText ?? input).trim();
      if (!text || loading) return;

      const next = [...messages, { role: "user", content: text }];
      setMessages(next);
      setInput("");
      if (inputRef.current) inputRef.current.style.height = "auto";
      setLoading(true);

      try {
        const payload = next
          .filter((m) => !m.error && !m.greeting)
          .slice(-HISTORY_SENT)
          .map(({ role, content }) => ({ role, content }));

        const { data } = await api.post("/assistant/chat", { messages: payload });
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Une erreur est survenue. Vérifie ta connexion et réessaie.";
        setMessages((prev) => [...prev, { role: "assistant", content: msg, error: true }]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages]
  );

  const reset = () => {
    setMessages([]);
    setInput("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const onInput = (e) => {
    setInput(e.target.value.slice(0, MAX_INPUT));
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  // Sur mobile, le panneau couvre l'écran : on le ferme quand on suit un lien
  const onLinkClick = () => {
    if (window.innerWidth < 640) setOpen(false);
  };

  /* ---------- Visibilité ---------- */
  if (!user) return null;
  if (HIDDEN_ON.some((p) => (p.endsWith("/") && p !== "/" ? pathname.startsWith(p) : pathname === p))) {
    return null;
  }

  const shown = [greeting, ...messages];
  const showSuggestions = messages.length === 0 && !loading;

  return (
    <>
      {/* ================= PANNEAU DE CHAT ================= */}
      {open && (
        <section
          role="dialog"
          aria-label={`Discussion avec ${ASSISTANT_NAME}`}
          className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-900 sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[620px] sm:max-h-[calc(100vh-7rem)] sm:w-[390px] sm:rounded-2xl sm:border sm:border-slate-200 dark:sm:border-slate-700"
        >
          {/* En-tête */}
          <header className="flex items-center gap-3 bg-[#0B1F33] px-4 py-3 text-white">
            <div className="relative">
              <TaliAvatar size={40} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0B1F33] bg-emerald-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-tight">{ASSISTANT_NAME}</p>
              <p className="truncate text-xs text-slate-300">Assistant IA TalentShare</p>
            </div>
            <button
              type="button"
              onClick={reset}
              title="Nouvelle conversation"
              aria-label="Nouvelle conversation"
              className="rounded-full p-2 text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8B1]"
            >
              <RotateCcw size={17} />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="rounded-full p-2 text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8B1]"
            >
              <X size={19} />
            </button>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">
            {shown.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gradient-to-br from-[#16B8B1] to-[#0F9691] px-3.5 py-2.5 text-[14px] leading-relaxed text-white">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2">
                  <TaliAvatar size={28} />
                  <div
                    className={`max-w-[84%] break-words rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[14px] leading-relaxed ${
                      m.error
                        ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <RichText text={m.content} onLinkClick={onLinkClick} />
                  </div>
                </div>
              )
            )}

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pl-9 pt-1">
                {(SUGGESTIONS[roleKey] || SUGGESTIONS.default).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-[#16B8B1]/50 bg-white px-3 py-1.5 text-left text-[13px] text-[#0F9691] transition hover:bg-[#16B8B1]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8B1] dark:border-[#16B8B1]/40 dark:bg-transparent dark:text-[#5EE0DA]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {loading && <TypingDots />}
            <div ref={endRef} />
          </div>

          {/* Saisie */}
          <div className="border-t border-slate-200 bg-white px-3 pb-3 pt-2 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-end gap-2 rounded-3xl bg-slate-100 py-1.5 pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-[#16B8B1]/60 dark:bg-slate-800">
              <textarea
                ref={inputRef}
                value={input}
                onChange={onInput}
                onKeyDown={onKeyDown}
                rows={1}
                placeholder={`Écris à ${ASSISTANT_NAME}…`}
                aria-label="Votre message"
                className="max-h-[120px] min-h-[36px] flex-1 resize-none bg-transparent py-2 text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => send()}
                disabled={!input.trim() || loading}
                aria-label="Envoyer"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#16B8B1] text-white transition hover:bg-[#0F9691] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[11px] text-slate-400 dark:text-slate-500">
              {ASSISTANT_NAME} peut se tromper. Ne partage pas d'informations sensibles.
            </p>
          </div>
        </section>
      )}

      {/* ================= BOUTON FLOTTANT ================= */}
      <div className={`fixed bottom-5 right-5 z-[70] ${open ? "hidden sm:block" : ""}`}>
        {showHint && !open && (
          <div className="absolute bottom-[4.25rem] right-0 w-56 rounded-2xl rounded-br-md bg-white p-3 pr-8 text-[13px] leading-snug text-slate-700 shadow-xl ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
            Besoin d'aide ? Demande à <strong>{ASSISTANT_NAME}</strong>, je connais TalentShare.
            <button
              type="button"
              onClick={dismissHint}
              aria-label="Fermer l'invitation"
              className="absolute right-1.5 top-1.5 rounded-full p-1 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? `Fermer ${ASSISTANT_NAME}` : `Ouvrir ${ASSISTANT_NAME}, l'assistant IA`}
          aria-expanded={open}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#16B8B1] to-[#0B1F33] text-white shadow-xl transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16B8B1] motion-safe:animate-pulse-glow"
        >
          {open ? <X size={24} /> : <TaliIcon size={30} />}
        </button>
      </div>
    </>
  );
}