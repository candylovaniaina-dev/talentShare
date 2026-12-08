import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search, Send, Plus, X, Users, Image as ImageIcon, Smile, Check, CheckCheck,
  ArrowLeft, Info, FileText, ChevronDown,
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ConversationContextMenu from "../components/ConversationContextMenu";
import NewGroupModal from "../components/NewGroupModal";
import ConversationInfoModal from "../components/ConversationInfoModal";
import { JAKARTA, JakartaStyle } from "../components/explorer/CardKit";
import Icon3D from "../components/ui/Icon3D";
const API_BASE = "http://127.0.0.1:8001";
const PLACEHOLDER_MESSAGE = "nouvelle conversation";
const QUICK_REPLIES = [
  "Bonjour, ravi d'échanger avec vous.",
  "Seriez-vous disponible pour un court échange ?",
  "Pouvez-vous m'envoyer plus de détails ?",
  "Merci pour votre retour.",
];

/* Boutons d'action ronds, version verre clair (remplace GlassButton sur fond clair) */
const ICON_BTN =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#0B3445] ring-1 ring-white/90 shadow-sm transition hover:bg-white hover:text-[#0F9691] active:scale-95 dark:bg-white/10 dark:text-white dark:ring-white/10";
const TEAL_BTN =
  "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-[.98]";

/* ------------------------------- Helpers -------------------------------- */

function initials(name) {
  return (name || "?").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function isPlaceholderMessage(message) {
  return (message?.body || "").trim().toLowerCase() === PLACEHOLDER_MESSAGE;
}

function buildImageUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith("http")) return pathOrUrl;
  if (pathOrUrl.startsWith("/storage/")) return `${API_BASE}${pathOrUrl}`;
  if (pathOrUrl.startsWith("storage/")) return `${API_BASE}/${pathOrUrl}`;
  return `${API_BASE}/storage/${pathOrUrl}`;
}

function getAvatarPath(user) {
  if (!user) return null;
  return (
    user.avatar_path || user.logo_path || user.logo_url ||
    user.company?.logo_path || user.company?.logo_url ||
    user.professional_profile?.avatar_path || user.professionalProfile?.avatar_path || null
  );
}

function roleLabel(role) {
  return role === "company" ? "Entreprise" : role === "student" ? "Étudiant" : role === "university" ? "Établissement" : "Talent";
}

function timeAgo(date) {
  if (!date) return "";
  const d = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "À l'instant";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (diff < 604800) return d.toLocaleDateString("fr-FR", { weekday: "short" });
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function formatMessageTime(date) {
  return date ? new Date(date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
}

function formatDateHeader(date) {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

const isGroupConv = (c) => Boolean(c?.title) || (c?.participants?.length || 0) > 2;

/* Deux conversations directes avec les mêmes participants → une seule. */
function removeDuplicateConversations(list) {
  const direct = new Map();
  const groups = [];

  list.forEach((conv) => {
    const participants = conv.participants || [];
    if (isGroupConv(conv)) { groups.push(conv); return; }

    const key = participants.map((p) => Number(p.id)).sort((a, b) => a - b).join("-");
    if (!key) { groups.push(conv); return; }

    const previous = direct.get(key);
    if (!previous) { direct.set(key, conv); return; }

    const prevDate = new Date(previous.updated_at || previous.created_at || 0).getTime();
    const curDate = new Date(conv.updated_at || conv.created_at || 0).getTime();
    if (curDate > prevDate) direct.set(key, conv);
  });

  return [...direct.values(), ...groups].sort(
    (a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)
  );
}

/* Cache : un seul appel /companies pour tous les avatars d'entreprise. */
let companiesPromise = null;
const loadCompanies = () => {
  if (!companiesPromise) {
    companiesPromise = api.get("/companies")
      .then((res) => res.data?.data || res.data || [])
      .catch(() => { companiesPromise = null; return []; });
  }
  return companiesPromise;
};

function formatSystemMessage(msg, currentUser) {
  if (!msg?.body) return "";
  let text = msg.body.replace(/\*\*/g, "").trim();

  if (text.includes("a ajouté") && text.includes("au groupe")) {
    const senderName = msg.sender?.name;
    const currentUserName = currentUser?.name;

    if (senderName && msg.sender_id === currentUser?.id) {
      text = text.replace(senderName, "Vous");
    } else if (currentUserName && text.includes(currentUserName)) {
      const match = text.match(/^(.*?) a ajouté/);
      if (match?.[1]) text = text.replace(`${match[1]} a ajouté ${currentUserName}`, `${match[1]} vous a ajouté`);
    }
  }
  return text;
}

const isSystemMessage = (msg) =>
  msg?.type === "system" || (msg?.body?.includes("a ajouté") && msg?.body?.includes("au groupe"));

/* ------------------------------ Avatars --------------------------------- */

function AvatarBubble({ path, name, size = 48, highlight = false, className = "", role, userId }) {
  const [err, setErr] = useState(false);
  const [fallbackLogo, setFallbackLogo] = useState(null);

  useEffect(() => {
    if (path || role !== "company" || !userId) return;
    let cancelled = false;
    loadCompanies().then((list) => {
      if (cancelled) return;
      const comp = list.find((c) => c.user_id === userId || c.owner_user_id === userId);
      if (comp) setFallbackLogo(comp.logo_path || comp.logo || comp.logo_url);
    });
    return () => { cancelled = true; };
  }, [path, role, userId]);

  useEffect(() => { setErr(false); }, [path, fallbackLogo]);

  const imageUrl = buildImageUrl(path || fallbackLogo);

  return (
    <div
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold ring-2 ring-white shadow-[0_8px_18px_-10px_rgba(11,52,69,0.5)] dark:ring-[#102242] ${
        highlight ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33]" : "bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] text-[#0B3445]"
      } ${className}`}
    >
      {imageUrl && !err ? (
        <img src={imageUrl} alt={name || ""} onError={() => setErr(true)} className="h-full w-full object-cover" />
      ) : (
        <span style={{ fontSize: size * 0.34 }}>{initials(name)}</span>
      )}
    </div>
  );
}

function GroupBubble({ size = 48 }) {
  return (
    <div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E4DCFF] to-[#BBDFFF] text-[#0B3445] ring-2 ring-white shadow-[0_8px_18px_-10px_rgba(11,52,69,0.5)] dark:ring-[#102242]">
      <Users size={size * 0.42} />
    </div>
  );
}

/* -------------------------------- Page ---------------------------------- */

export default function Messages() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get("to");

  const [conversations, setConversations] = useState([]);
  const [draftConv, setDraftConv] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [body, setBody] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null);
  const [opening, setOpening] = useState(false);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showMobileList, setShowMobileList] = useState(true);
  const [showJump, setShowJump] = useState(false);

  const [contextMenu, setContextMenu] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [attachment, setAttachment] = useState(null);

  const scrollRef = useRef(null);
  const stickRef = useRef(true);
  const lastIdRef = useRef(null);
  const inputRef = useRef(null);
  const searchRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const noticeTimer = useRef(null);
  const handledTargetsRef = useRef(new Set());

  const flash = (message) => {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 3800);
  };

  const getOtherParticipant = useCallback(
    (conv) => conv?.participants?.find((p) => Number(p.id) !== Number(user?.id)) || conv?.participants?.[0],
    [user?.id]
  );

  const getLastMessage = useCallback((conv) => {
    const list = (conv?.messages || []).filter((m) => !isPlaceholderMessage(m));
    if (!list.length) return null;
    return [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  }, []);

  /* --------------------------- Conversations ---------------------------- */

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get("/conversations");
      const list = removeDuplicateConversations(res.data || []);
      setConversations(list);
      return list;
    } catch (err) {
      console.error("Erreur chargement conversations:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const initialize = async () => {
      const list = await loadConversations();
      if (!mounted) return;
      if (!targetUserId && !activeId && list.length > 0) setActiveId(list[0].id);
    };
    initialize();
    const interval = setInterval(loadConversations, 30000);
    return () => { mounted = false; clearInterval(interval); };
  }, [loadConversations]);

  useEffect(() => {
    if (draftConv && conversations.some((c) => c.id === draftConv.id)) setDraftConv(null);
  }, [conversations, draftConv]);

  const selectConversation = (id) => {
    setActiveId(id);
    setShowMobileList(false);
    setDraftConv((d) => (d && d.id !== id ? null : d));
  };

  const openConversationObject = (conv) => {
    setMessages([]);
    setDraftConv(conv);
    setActiveId(conv.id);
    setShowMobileList(false);
    loadConversations();
  };

  useEffect(() => {
    if (!targetUserId || !user?.id) return;
    const targetKey = `${user.id}-${targetUserId}`;
    if (handledTargetsRef.current.has(targetKey)) return;
    handledTargetsRef.current.add(targetKey);

    // Pas d'annulation au nettoyage de l'effet : c'était la cause du bug
    // (la réponse était jetée puis la relance était bloquée).
    (async () => {
      setOpening(true);
      try {
        const userId = Number(targetUserId);
        if (!Number.isInteger(userId) || userId <= 0) throw new Error("Identifiant utilisateur invalide.");
        if (userId === Number(user.id)) throw new Error("Vous ne pouvez pas discuter avec vous-même.");

        const res = await api.post("/conversations/direct", { user_id: userId });
        const conversation = res.data?.conversation;
        if (!conversation?.id) throw new Error("Conversation introuvable.");

        openConversationObject(conversation);
      } catch (err) {
        console.error("Erreur ouverture conversation:", err);
        handledTargetsRef.current.delete(targetKey);
        flash(err.response?.data?.message || err.message || "Impossible d'ouvrir la conversation.");
      } finally {
        setOpening(false);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete("to");
            next.delete("name");
            return next;
          },
          { replace: true }
        );
      }
    })();
  }, [targetUserId, user?.id]);

  /* ------------------------------ Messages ------------------------------ */

  useEffect(() => {
    stickRef.current = true;
    lastIdRef.current = null;
    setShowJump(false);
    setMessages([]);

    if (!activeId) return undefined;

    let cancelled = false;
    setShowMobileList(false);

    const fetchMessages = async () => {
      try {
        const res = await api.get(`/conversations/${activeId}/messages`);
        if (cancelled) return;
        setMessages((res.data || []).filter((msg) => !isPlaceholderMessage(msg)));
      } catch (err) {
        console.error("Erreur chargement messages:", err);
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [activeId]);

  const jumpToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    stickRef.current = near;
    setShowJump(!near);
  };

  useEffect(() => {
    const last = messages[messages.length - 1];
    const lastId = last?.id ?? null;
    const first = lastIdRef.current === null;
    const changed = lastId !== lastIdRef.current;
    lastIdRef.current = lastId;
    if (!changed || lastId === null) return;

    const mine = last && Number(last.sender_id) === Number(user?.id);
    if (first || stickRef.current || mine) requestAnimationFrame(() => jumpToBottom(!first));
  }, [messages, user?.id, jumpToBottom]);

  /* --------------------- Brouillon de saisie par discussion --------------------- */

  const draftKey = (id) => `talentshare_msg_draft_${user?.id}_${id}`;

  useEffect(() => {
    if (!activeId || !user) return;
    try { setBody(localStorage.getItem(draftKey(activeId)) || ""); } catch { setBody(""); }
  }, [activeId, user?.id]);

  const updateBody = (value) => {
    setBody(value);
    try {
      if (value) localStorage.setItem(draftKey(activeId), value);
      else localStorage.removeItem(draftKey(activeId));
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [body]);

  // Ctrl/Cmd + K → recherche
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowMobileList(true);
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ------------------------------ Emojis / fichiers ------------------------------ */

  const onEmojiClick = (emojiData) => {
    updateBody(body + emojiData.emoji);
    inputRef.current?.focus();
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { flash("Fichier trop lourd (5 Mo maximum)."); e.target.value = ""; return; }

    const isImage = file.type.startsWith("image/");
    setAttachment({ file, preview: isImage ? URL.createObjectURL(file) : null, isImage, name: file.name });
    e.target.value = "";
  };

  const removeAttachment = () => {
    if (attachment?.preview) URL.revokeObjectURL(attachment.preview);
    setAttachment(null);
  };

  /* -------------------------------- Envoi -------------------------------- */

  const send = async (e) => {
    e?.preventDefault();
    if ((!body.trim() && !attachment) || !activeId || sending) return;

    const text = body.trim();
    const file = attachment?.file;
    const preview = attachment?.preview;

    updateBody("");
    setShowEmojiPicker(false);
    setSending(true);

    const tempMsg = {
      id: `temp-${Date.now()}`,
      body: text,
      attachment_url: preview || null,
      attachment_name: attachment?.name || null,
      sender_id: user?.id,
      sender: user,
      created_at: new Date().toISOString(),
      pending: true,
    };

    setMessages((previous) => [...previous, tempMsg]);
    setAttachment(null);

    try {
      const formData = new FormData();
      formData.append("body", text);
      if (file) formData.append("attachment", file);

      const res = await api.post(`/conversations/${activeId}/messages`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessages((previous) => [...previous.filter((m) => m.id !== tempMsg.id), res.data]);
      await loadConversations();
    } catch (err) {
      console.error("Erreur envoi:", err);
      setMessages((previous) => previous.filter((m) => m.id !== tempMsg.id));
      updateBody(text);
      flash(err.response?.data?.message || "Message non envoyé. Réessayez.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
      if (preview) URL.revokeObjectURL(preview);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  /* --------------------------- Actions conversation --------------------------- */

  const handleContextAction = async (action, conv) => {
    try {
      if (action === "open") { selectConversation(conv.id); return; }

      if (action === "mark-unread") {
        await api.post(`/conversations/${conv.id}/mark-unread`);
        await loadConversations();
        return;
      }

      if (action === "archive") {
        await api.post(`/conversations/${conv.id}/archive`);
        if (activeId === conv.id) { setActiveId(null); setMessages([]); }
        await loadConversations();
        return;
      }

      if (action === "delete") {
        if (!window.confirm("Supprimer cette conversation ?")) return;
        await api.delete(`/conversations/${conv.id}`);
        if (activeId === conv.id) { setActiveId(null); setMessages([]); }
        await loadConversations();
      }
    } catch (err) {
      flash(err.response?.data?.message || "Une erreur est survenue.");
    }
  };

  /* ------------------------------- Dérivés ------------------------------- */

  const counts = {
    all: conversations.length,
    unread: conversations.filter((c) => c.unread_count > 0).length,
    groups: conversations.filter(isGroupConv).length,
  };
  const unreadTotal = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);

  const filtered = conversations.filter((c) => {
    if (filter === "unread" && !c.unread_count) return false;
    if (filter === "groups" && !isGroupConv(c)) return false;

    if (search.trim()) {
      const other = getOtherParticipant(c);
      const lastMsg = getLastMessage(c);
      const haystack = [other?.name || "", c.title || "", lastMsg?.body || ""].join(" ").toLowerCase();
      if (!haystack.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const showDraftRow = Boolean(draftConv) && filter === "all" && !search.trim();

  const activeConv = conversations.find((c) => c.id === activeId) || (draftConv?.id === activeId ? draftConv : null);
  const otherUser = activeConv ? getOtherParticipant(activeConv) : null;
  const hasActiveChat = Boolean(activeConv);
  const activeIsGroup = isGroupConv(activeConv);
  const activeIsDraft = Boolean(draftConv) && draftConv.id === activeId;
  const canSend = Boolean(body.trim() || attachment) && !sending;

  const previewOf = (msg) => {
    if (!msg) return "";
    if (isSystemMessage(msg)) return formatSystemMessage(msg, user);
    return `${Number(msg.sender_id) === Number(user?.id) ? "Vous : " : ""}${msg.body || "Pièce jointe"}`;
  };

  if (loading || !user) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#16B8B1] border-t-transparent" />
        </div>
      </AppShell>
    );
  }

  const rowBase = "relative flex w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-3 text-left transition";
  const rowActive = "bg-white/90 ring-1 ring-[#16B8B1]/30 shadow-[0_14px_28px_-18px_rgba(11,52,69,0.4)]";
  const rowIdle = "hover:bg-white/60 dark:hover:bg-white/5";

  /* En-tête de la conversation active (partagé desktop / mobile) */
  const chatTitle = activeIsGroup ? activeConv?.title || "Groupe" : otherUser?.name || "Conversation";
  const chatSubtitle = activeIsGroup ? `${activeConv?.participants?.length || 0} participants` : roleLabel(otherUser?.role);

  return (
    <AppShell>
      <JakartaStyle />
      <div className={`${JAKARTA} tsc-in flex h-[calc(100vh-11rem)] min-h-[540px] overflow-hidden rounded-[30px] bg-white/70 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_30px_70px_-34px_rgba(11,52,69,0.4)] dark:bg-[#102242]/60 dark:ring-white/10`}>

        {/* ==================== LISTE DES CONVERSATIONS ==================== */}
        <aside className={`w-full shrink-0 flex-col border-r border-[#0B3445]/[0.07] bg-white/40 md:flex md:w-[360px] dark:border-white/10 dark:bg-transparent ${showMobileList ? "flex" : "hidden"}`}>
          <div className="shrink-0 space-y-3 px-5 pb-3 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0F9691] dark:text-[#5EE0DA]">Messagerie</p>
                <div className="mt-0.5 flex items-center gap-2.5">
                  <h2 className="text-xl font-extrabold tracking-tight text-[#0B3445] dark:text-white">Discussions</h2>
                  {unreadTotal > 0 && <span className="rounded-full bg-[#16B8B1] px-2 py-0.5 text-[11px] font-extrabold text-[#0B1F33]">{unreadTotal}</span>}
                </div>
              </div>
              <button onClick={() => setShowNewModal(true)} aria-label="Nouveau message" title="Nouveau message" className={`${ICON_BTN} !h-10 !w-10`}><Plus size={18} /></button>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl bg-white/80 px-4 py-2.5 ring-1 ring-white/90 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1] dark:bg-white/5 dark:ring-white/10">
              <Search size={16} className="text-slate-400" />
              <input ref={searchRef} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…  (Ctrl + K)" className="w-full bg-transparent text-sm text-[#0B3445] placeholder:text-slate-400 focus:outline-none dark:text-white" />
              {search && <button onClick={() => setSearch("")} aria-label="Effacer" className="text-slate-400 hover:text-slate-700"><X size={14} /></button>}
            </div>

            <div className="inline-flex rounded-xl bg-white/60 p-1 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
              {[
                { id: "all", label: "Tout" },
                { id: "unread", label: "Non lu" },
                { id: "groups", label: "Groupes" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={filter === tab.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    filter === tab.id ? "bg-white text-[#0B3445] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 hover:text-[#0B3445] dark:text-slate-400"
                  }`}
                >
                  {tab.label}
                  <span className={`text-[10px] ${filter === tab.id ? "text-[#0F9691]" : "text-slate-400"}`}>{counts[tab.id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
            {showDraftRow && draftConv && (() => {
              const other = getOtherParticipant(draftConv);
              const group = isGroupConv(draftConv);
              const isActive = draftConv.id === activeId;
              return (
                <button
                  key={`draft-${draftConv.id}`}
                  onClick={() => selectConversation(draftConv.id)}
                  className={`${rowBase} ${isActive ? rowActive : rowIdle}`}
                >
                  {isActive && <span className="absolute inset-y-3 left-0 w-1 rounded-full bg-[#16B8B1]" />}
                  {group ? <GroupBubble size={48} /> : <AvatarBubble path={getAvatarPath(other)} name={other?.name} size={48} role={other?.role} userId={other?.id} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#0B3445] dark:text-slate-200">{group ? draftConv.title || "Groupe" : other?.name || "Conversation"}</p>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Brouillon</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs italic text-slate-400">Écrivez votre premier message</p>
                  </div>
                </button>
              );
            })()}

            {filtered.length === 0 && !showDraftRow && (
              <div className="mx-1 mt-3 rounded-2xl bg-white/45 px-4 py-12 text-center ring-1 ring-dashed ring-[#16B8B1]/35 dark:bg-white/[0.03]">
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90"><Send size={20} /></span>
                <p className="text-sm font-extrabold text-[#0B3445] dark:text-slate-300">{search ? "Aucun résultat" : "Aucune conversation"}</p>
                <p className="mt-1 text-xs text-slate-500">{search ? "Essayez un autre mot-clé." : "Cliquez sur + pour écrire à quelqu'un."}</p>
              </div>
            )}

            {filtered.map((conv, i) => {
              const other = getOtherParticipant(conv);
              const lastMsg = getLastMessage(conv);
              const isActive = conv.id === activeId;
              const isUnread = conv.unread_count > 0;
              const group = isGroupConv(conv);

              return (
                <button
                  key={conv.id}
                  style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
                  onClick={() => selectConversation(conv.id)}
                  onContextMenu={(e) => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, conversation: conv }); }}
                  className={`${rowBase} tsc-in ${isActive ? rowActive : rowIdle}`}
                >
                  {isActive && <span className="absolute inset-y-3 left-0 w-1 rounded-full bg-[#16B8B1]" />}

                  {group ? (
                    <GroupBubble size={48} />
                  ) : (
                    <AvatarBubble path={getAvatarPath(other)} name={other?.name} size={48} highlight={isUnread} role={other?.role} userId={other?.id} />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`truncate text-sm ${isUnread ? "font-extrabold text-[#0B3445] dark:text-white" : "font-semibold text-slate-700 dark:text-slate-200"}`}>
                        {group ? conv.title || "Groupe" : other?.name || "Conversation"}
                      </p>
                      <span className={`shrink-0 text-[11px] ${isUnread ? "font-bold text-[#0F9691]" : "text-slate-400"}`}>{timeAgo(lastMsg?.created_at)}</span>
                    </div>
                    <p className={`mt-0.5 truncate text-xs ${isUnread ? "font-semibold text-slate-700 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>{previewOf(lastMsg)}</p>
                  </div>

                  {isUnread && (
                    <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#16B8B1] px-1.5 text-[10px] font-extrabold text-[#0B1F33]">{conv.unread_count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* ==================== FENÊTRE DE DISCUSSION ==================== */}
        <section className={`relative min-w-0 flex-1 flex-col md:flex ${!showMobileList && hasActiveChat ? "flex" : "hidden md:flex"}`}>
          {!hasActiveChat ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center text-slate-500 dark:text-slate-400">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[30px] bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] text-[#0B3445] ring-1 ring-white/90 shadow-[0_24px_50px_-24px_rgba(11,52,69,0.5)]">
                <span className="tsc-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                <Send size={34} />
              </div>
              <p className="mt-5 text-lg font-extrabold text-[#0B3445] dark:text-white">Vos messages</p>
              <p className="mt-1 text-sm">Sélectionnez une conversation ou écrivez à quelqu'un.</p>
              <button onClick={() => setShowNewModal(true)} className={`mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${TEAL_BTN}`}>
                <Plus size={15} /> Nouveau message
              </button>
            </div>
          ) : (
            <>
              {/* En-tête de conversation : compact, clair */}
              <header className="relative flex shrink-0 items-center justify-between gap-3 border-b border-[#0B3445]/[0.07] bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/5">
                <div className="flex min-w-0 items-center gap-3">
                  <button onClick={() => setShowMobileList(true)} aria-label="Retour" className="rounded-full p-2 text-[#0B3445] hover:bg-white/80 md:hidden dark:text-white"><ArrowLeft size={18} /></button>
                  {activeIsGroup ? <GroupBubble size={42} /> : <AvatarBubble path={getAvatarPath(otherUser)} name={otherUser?.name} size={42} role={otherUser?.role} userId={otherUser?.id} />}
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-extrabold text-[#0B3445] dark:text-white">{chatTitle}</p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{chatSubtitle}{activeIsDraft && " · nouvelle discussion"}</p>
                  </div>
                </div>
                <button onClick={() => setShowInfoModal(true)} aria-label="Informations" title="Informations" className={ICON_BTN}><Info size={16} /></button>
              </header>

              {/* Messages */}
              <div className="relative min-h-0 flex-1">
                <div
                  ref={scrollRef}
                  onScroll={onScroll}
                  className="h-full space-y-1 overflow-y-auto p-5"
                >
                  {messages.length === 0 && (
                    <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90"><Send size={26} /></div>
                      <p className="text-sm font-extrabold text-[#0B3445] dark:text-white">
                        {activeIsGroup ? "Aucun message pour l'instant" : `Commencez la discussion avec ${otherUser?.name || "ce contact"}`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Votre premier message créera la conversation.</p>
                      <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
                        {QUICK_REPLIES.map((q) => (
                          <button key={q} type="button" onClick={() => { updateBody(q); inputRef.current?.focus(); }} className="rounded-full bg-white/80 px-3.5 py-1.5 text-[11.5px] font-semibold text-[#0B3445] ring-1 ring-white/90 transition hover:text-[#0F9691] hover:ring-[#16B8B1] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {messages.map((msg, i) => {
                    const isMine = Number(msg.sender_id) === Number(user.id);
                    const prevMsg = messages[i - 1];
                    const nextMsg = messages[i + 1];
                    const system = isSystemMessage(msg);

                    const showDateHeader = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                    const showAvatar = !isMine && !system && (!prevMsg || Number(prevMsg.sender_id) !== Number(msg.sender_id));
                    const isLastInGroup = !nextMsg || Number(nextMsg.sender_id) !== Number(msg.sender_id) || new Date(nextMsg.created_at).getTime() - new Date(msg.created_at).getTime() > 60000;

                    const attachmentUrl = msg.attachment_url || (msg.attachment_path ? buildImageUrl(msg.attachment_path) : null);
                    const isImage = attachmentUrl ? /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(attachmentUrl) || attachmentUrl.startsWith("blob:") : false;

                    return (
                      <React.Fragment key={msg.id}>
                        {showDateHeader && (
                          <div className="flex justify-center py-3">
                            <span className="rounded-full bg-white/85 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 shadow-sm ring-1 ring-white/90 dark:bg-white/10 dark:text-slate-400 dark:ring-white/10">{formatDateHeader(msg.created_at)}</span>
                          </div>
                        )}

                        {system ? (
                          <div className="flex justify-center py-1.5">
                            <p className="max-w-[80%] rounded-full bg-white/70 px-4 py-1.5 text-center text-[11px] font-medium text-slate-500 ring-1 ring-white/90 dark:bg-white/5 dark:text-slate-400 dark:ring-white/10">{formatSystemMessage(msg, user)}</p>
                          </div>
                        ) : (
                          <div className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
                            {!isMine && (
                              <div className="w-8 shrink-0">
                                {showAvatar && <AvatarBubble path={getAvatarPath(msg.sender)} name={msg.sender?.name} size={32} role={msg.sender?.role} userId={msg.sender?.id} />}
                              </div>
                            )}

                            <div className={`flex max-w-[72%] flex-col ${isMine ? "items-end" : "items-start"}`}>
                              {!isMine && showAvatar && activeIsGroup && <p className="mb-1 px-1 text-[11px] font-bold text-slate-500">{msg.sender?.name}</p>}

                              <div
                                className={`overflow-hidden rounded-[22px] ${
                                  isMine
                                    ? `bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_22px_-12px_rgba(22,184,177,0.9)] ${isLastInGroup ? "rounded-br-md" : ""}`
                                    : `bg-white/90 text-[#0B3445] shadow-sm ring-1 ring-white dark:bg-white/10 dark:text-slate-200 dark:ring-white/10 ${isLastInGroup ? "rounded-bl-md" : ""}`
                                } ${msg.pending ? "opacity-60" : ""}`}
                              >
                                {attachmentUrl && isImage && (
                                  <a href={attachmentUrl} target="_blank" rel="noreferrer"><img src={attachmentUrl} alt="Pièce jointe" className="max-h-72 max-w-xs object-cover" /></a>
                                )}
                                {attachmentUrl && !isImage && (
                                  <a href={attachmentUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold underline underline-offset-4">
                                    <FileText size={16} />{msg.attachment_name || "Télécharger"}
                                  </a>
                                )}
                                {msg.body && <p className="whitespace-pre-wrap break-words px-4 py-2.5 text-sm leading-6">{msg.body}</p>}
                              </div>

                              {isLastInGroup && (
                                <div className="mt-1 flex items-center gap-1 px-1">
                                  <span className="text-[10px] text-slate-400">{formatMessageTime(msg.created_at)}</span>
                                  {isMine && (msg.pending ? <Check size={12} className="text-slate-400" /> : <CheckCheck size={12} className="text-[#16B8B1]" />)}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {showJump && (
                  <button onClick={() => jumpToBottom(true)} aria-label="Aller au dernier message" className="absolute bottom-4 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#0B3445] shadow-[0_14px_28px_-14px_rgba(11,52,69,0.55)] ring-1 ring-white transition hover:-translate-y-0.5 hover:text-[#0F9691]">
                    <ChevronDown size={18} />
                  </button>
                )}
              </div>

              {/* Pièce jointe */}
              {attachment && (
                <div className="tsc-in mx-4 mb-2 flex items-center gap-3 rounded-2xl bg-white/85 p-3 shadow-sm ring-1 ring-white dark:bg-white/10 dark:ring-white/10">
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-[#16B8B1]/10 dark:bg-white/5">
                    {attachment.isImage ? <img src={attachment.preview} className="h-full w-full object-cover" alt="" /> : <FileText size={20} className="text-[#16B8B1]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#0B3445] dark:text-white">{attachment.name}</p>
                    <p className="text-xs text-slate-500">Prêt à envoyer</p>
                  </div>
                  <button onClick={removeAttachment} aria-label="Retirer" className="rounded-full p-2 text-slate-400 hover:text-rose-500"><X size={16} /></button>
                </div>
              )}

              {/* Emojis */}
              {showEmojiPicker && (
                <div className="relative">
                  <div className="absolute bottom-2 right-4 z-20 overflow-hidden rounded-2xl shadow-xl">
                    <EmojiPicker onEmojiClick={onEmojiClick} theme="auto" height={350} width={300} searchDisabled={false} skinTonesDisabled />
                  </div>
                </div>
              )}

              {/* Zone d'envoi */}
              <form onSubmit={send} className="relative shrink-0 border-t border-[#0B3445]/[0.07] bg-white/50 p-3.5 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-end gap-1.5 rounded-[26px] bg-white/85 px-3 py-2 ring-1 ring-white/90 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1] dark:bg-white/5 dark:ring-white/10">
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-full p-2 text-slate-500 hover:bg-[#16B8B1]/10 hover:text-[#0F9691]" title="Joindre un fichier"><Plus size={18} /></button>
                  <input ref={fileInputRef} type="file" accept="image/*,application/pdf,.doc,.docx" className="hidden" onChange={handleFilePick} />

                  <button type="button" onClick={() => imageInputRef.current?.click()} className="rounded-full p-2 text-slate-500 hover:bg-[#16B8B1]/10 hover:text-[#0F9691]" title="Envoyer une photo"><ImageIcon size={18} /></button>
                  <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleFilePick} />

                  <textarea
                    ref={inputRef}
                    value={body}
                    onChange={(e) => updateBody(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Écrire un message…"
                    rows={1}
                    className="max-h-28 flex-1 resize-none bg-transparent py-2 text-sm text-[#0B3445] placeholder:text-slate-400 focus:outline-none dark:text-white"
                  />

                  <button type="button" onClick={() => setShowEmojiPicker((prev) => !prev)} className={`rounded-full p-2 transition ${showEmojiPicker ? "bg-[#16B8B1]/20 text-[#0F9691]" : "text-slate-500 hover:bg-[#16B8B1]/10 hover:text-[#0F9691]"}`} title="Emojis"><Smile size={18} /></button>

                  <button type="submit" disabled={!canSend} aria-label="Envoyer" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:disabled:bg-white/10 ${TEAL_BTN}`}>
                    <Send size={16} />
                  </button>
                </div>
                <p className="mt-1.5 px-3 text-[10px] text-slate-400">Entrée pour envoyer · Maj + Entrée pour un retour à la ligne · le brouillon est enregistré automatiquement</p>
              </form>
            </>
          )}
        </section>
      </div>

      {opening && (
        <div className={`${JAKARTA} fixed inset-0 z-[80] flex items-center justify-center bg-[#0B3445]/30 backdrop-blur-md`}>
          <div className="tsc-in flex items-center gap-3 rounded-2xl bg-white/95 px-6 py-4 shadow-[0_30px_70px_-24px_rgba(11,52,69,0.5)] ring-1 ring-white dark:bg-[#102242]">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#16B8B1] border-t-transparent" />
            <p className="text-sm font-bold text-[#0B3445] dark:text-white">Ouverture de la conversation…</p>
          </div>
        </div>
      )}

      {notice && (
        <div className={`${JAKARTA} fixed inset-0 z-[80] flex items-center justify-center bg-[#0B3445]/30 p-4 backdrop-blur-md`} onClick={() => setNotice(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            className="tsc-in w-full max-w-sm rounded-[28px] bg-white/95 p-7 text-center shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white dark:bg-[#102242]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center"><Icon3D icon={Info} tone="rose" size={56} /></div>
            <h3 className="mt-4 text-base font-extrabold text-[#0B3445] dark:text-white">Action impossible</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{notice}</p>
            <button type="button" onClick={() => setNotice(null)} className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold ${TEAL_BTN}`}>
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* ============================== MODALES ============================== */}

      {showNewModal && (
        <NewConversationModal
          onClose={() => setShowNewModal(false)}
          onCreated={(conv, action) => {
            setShowNewModal(false);
            if (action === "openGroup") { setShowGroupModal(true); return; }
            if (conv) openConversationObject(conv);
          }}
        />
      )}

      {showGroupModal && (
        <NewGroupModal
          onClose={() => setShowGroupModal(false)}
          onCreated={(conv) => {
            setShowGroupModal(false);
            openConversationObject(conv);
          }}
        />
      )}

      {showInfoModal && activeConv && (
        <ConversationInfoModal
          conversation={activeConv}
          onClose={() => setShowInfoModal(false)}
          onUpdated={loadConversations}
          onLeft={() => {
            setShowInfoModal(false);
            setActiveId(null);
            setMessages([]);
            loadConversations();
          }}
        />
      )}

      {contextMenu && (
        <ConversationContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          conversation={contextMenu.conversation}
          onClose={() => setContextMenu(null)}
          onAction={handleContextAction}
        />
      )}
    </AppShell>
  );
}

/* ----------------------- Modale « Nouveau message » ---------------------- */

function NewConversationModal({ onClose, onCreated }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get("/users/suggestions?limit=10")
      .then((res) => { if (!cancelled) setSuggestions(res.data || []); })
      .catch(() => { if (!cancelled) setSuggestions([]); })
      .finally(() => { if (!cancelled) setLoadingSuggestions(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (search.trim().length < 2) { setResults([]); return undefined; }

    let cancelled = false;
    const timeout = setTimeout(() => {
      setLoading(true);
      api.get(`/users/search?q=${encodeURIComponent(search)}`)
        .then((res) => { if (!cancelled) setResults(res.data || []); })
        .catch(() => { if (!cancelled) setResults([]); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 300);

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [search]);

  const startDirect = async (userId) => {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await api.post("/conversations/direct", { user_id: userId });
      const conversation = res.data?.conversation;
      if (conversation?.id) onCreated(conversation);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'ouverture de la conversation.");
    } finally {
      setCreating(false);
    }
  };

  const showingSuggestions = search.trim().length < 2;
  const displayUsers = showingSuggestions ? suggestions : results;
  const isLoading = showingSuggestions ? loadingSuggestions : loading;

  return (
    <div className={`${JAKARTA} fixed inset-0 z-50 flex items-center justify-center bg-[#0B3445]/35 p-4 backdrop-blur-md`} onClick={onClose}>
      <div className="tsc-in w-full max-w-md overflow-hidden rounded-[30px] bg-white/92 shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white backdrop-blur-2xl dark:bg-[#0E2038]/95 dark:ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#0B3445]/[0.07] px-6 py-4 dark:border-white/10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0F9691]">Messagerie</p>
            <h2 className="mt-0.5 text-[15px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Nouveau message</h2>
          </div>
          <button onClick={onClose} aria-label="Fermer" className={ICON_BTN}><X size={16} /></button>
        </div>

        <button onClick={() => onCreated(null, "openGroup")} className="flex w-full items-center gap-3 border-b border-[#0B3445]/[0.07] px-6 py-3.5 text-left transition hover:bg-[#16B8B1]/[0.06] dark:border-white/10 dark:hover:bg-white/5">
          <GroupBubble size={42} />
          <div className="flex-1">
            <p className="text-sm font-extrabold text-[#0B3445] dark:text-white">Créer un canal / groupe</p>
            <p className="text-xs text-slate-500">Discussion à plusieurs</p>
          </div>
        </button>

        <div className="px-5 pb-2 pt-4">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/85 px-4 py-2.5 ring-1 ring-[#0B3445]/10 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1] dark:bg-white/5 dark:ring-white/10">
            <Search size={16} className="text-slate-400" />
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="À : rechercher un utilisateur…" className="w-full bg-transparent text-sm text-[#0B3445] placeholder:text-slate-400 focus:outline-none dark:text-white" />
          </div>
        </div>

        {error && <p role="alert" className="mx-5 mb-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

        <div className="px-6 pb-2 pt-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0F9691]">{showingSuggestions ? "Suggestions" : "Résultats"}</p>
        </div>

        <div className="max-h-80 overflow-y-auto px-2.5 pb-3">
          {isLoading && (
            <div className="flex justify-center py-6"><div className="h-6 w-6 animate-spin rounded-full border-2 border-[#16B8B1] border-t-transparent" /></div>
          )}

          {!isLoading && displayUsers.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">{showingSuggestions ? "Aucune suggestion" : "Aucun utilisateur trouvé"}</p>
          )}

          {!isLoading && displayUsers.map((u) => (
            <button key={u.id} onClick={() => startDirect(u.id)} disabled={creating} className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition hover:bg-[#16B8B1]/[0.08] disabled:opacity-50 dark:hover:bg-white/5">
              <AvatarBubble path={getAvatarPath(u)} name={u.name} size={42} role={u.role} userId={u.id} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">{u.name}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{roleLabel(u.role)}{u.email && ` · ${u.email}`}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}