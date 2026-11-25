import React, { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ConfirmModal, { SuccessModal, ErrorModal } from "./ConfirmModal";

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

function initials(name) {
  return (name || "?").split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

const GRADIENTS = [
  "from-[#16B8B1] to-[#0e8f98]",
  "from-[#3478E8] to-[#2a5fc0]",
  "from-[#163650] to-[#0B2235]",
  "from-[#16B8B1] to-[#3478E8]",
];

function Avatar({ person, size = 40, ring = false }) {
  const style = { width: size, height: size, minWidth: size };
  const ringCls = ring ? "ring-2 ring-[#0B1F33]" : "";
  if (person?.avatar_path) {
    return <img src={`/storage/${person.avatar_path}`} alt="" style={style} className={`shrink-0 rounded-full object-cover ${ringCls}`} />;
  }
  const g = GRADIENTS[(person?.id ?? 0) % GRADIENTS.length];
  return (
    <span
      style={{ ...style, fontSize: Math.max(10, size * 0.34) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${g} font-semibold text-white ${ringCls}`}
    >
      {initials(person?.name)}
    </span>
  );
}

export default function ConversationInfoModal({ conversation, onClose, onUpdated, onLeft }) {
  useJakartaFont();
  const { user } = useAuth();

  const [conv, setConv] = useState(conversation);
  const [participants, setParticipants] = useState(conversation?.participants || []);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(conversation?.title || "");
  const [savingTitle, setSavingTitle] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);

  // Modals de confirmation / succès / erreur
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [success, setSuccess] = useState(null); // { title, text, after }
  const [error, setError] = useState(null); // { title, text }

  const isGroup = participants.length > 2 || !!conv.title;

  // ✅ Refresh au démarrage
  useEffect(() => {
    api.get(`/conversations/${conversation.id}`)
      .then((res) => {
        setConv(res.data);
        setParticipants(res.data.participants || []);
        setTitleDraft(res.data.title || "");
      })
      .catch(() => {});
  }, [conversation.id]);

  // ✅ Recherche d'utilisateurs à ajouter
  useEffect(() => {
    if (!showAddMember) return;
    const t = setTimeout(() => {
      if (search.trim().length < 2) { setSearchResults([]); return; }
      setSearching(true);
      api.get(`/users/search?q=${encodeURIComponent(search)}`)
        .then((res) => {
          const existingIds = participants.map((p) => p.id);
          const filtered = (res.data || []).filter((u) => !existingIds.includes(u.id));
          setSearchResults(filtered);
        })
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [search, showAddMember, participants]);

  const errText = (err, fallback) => err?.response?.data?.message || fallback;

  // ✅ Renommer le groupe
  const saveTitle = async () => {
    if (!titleDraft.trim() || titleDraft === conv.title) {
      setEditingTitle(false);
      return;
    }
    setSavingTitle(true);
    try {
      const res = await api.patch(`/conversations/${conv.id}`, { title: titleDraft.trim() });
      setConv(res.data.conversation);
      setEditingTitle(false);
      onUpdated?.(res.data.conversation);
      setSuccess({ title: "Groupe renommé", text: `Le groupe s'appelle maintenant « ${titleDraft.trim()} ».` });
    } catch (err) {
      setError({ title: "Renommage impossible", text: errText(err, "Le nom du groupe n'a pas pu être modifié. Réessayez.") });
    } finally {
      setSavingTitle(false);
    }
  };

  // ✅ Ajouter un participant
  const addParticipant = async (userId) => {
    const added = searchResults.find((u) => u.id === userId);
    setLoading(true);
    try {
      const res = await api.post(`/conversations/${conv.id}/participants`, { user_id: userId });
      setParticipants(res.data.participants);
      setSearch("");
      setSearchResults([]);
      setShowAddMember(false);
      onUpdated?.(res.data);
      setSuccess({
        title: "Membre ajouté",
        text: `${added?.name || "Le participant"} fait désormais partie du groupe.`,
      });
    } catch (err) {
      setError({ title: "Ajout impossible", text: errText(err, "Le participant n'a pas pu être ajouté.") });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Retirer un participant (après confirmation)
  const removeParticipant = async () => {
    const target = confirmRemove;
    if (!target) return;
    setLoading(true);
    try {
      const res = await api.delete(`/conversations/${conv.id}/participants/${target.id}`);
      setParticipants(res.data.participants);
      onUpdated?.(res.data);
      setConfirmRemove(null);
      setSuccess({ title: "Participant retiré", text: `${target.name} ne fait plus partie du groupe.` });
    } catch (err) {
      setConfirmRemove(null);
      setError({ title: "Retrait impossible", text: errText(err, "Le participant n'a pas pu être retiré.") });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Quitter le groupe (après confirmation)
  const leaveGroup = async () => {
    setLoading(true);
    try {
      await api.post(`/conversations/${conv.id}/leave`);
      setConfirmLeave(false);
      setSuccess({
        title: "Vous avez quitté le groupe",
        text: "Vous ne recevrez plus les messages de cette conversation.",
        after: () => onLeft?.(),
      });
    } catch (err) {
      setConfirmLeave(false);
      setError({ title: "Impossible de quitter le groupe", text: errText(err, "Une erreur est survenue. Réessayez dans un instant.") });
    } finally {
      setLoading(false);
    }
  };

  const dismissSuccess = () => {
    const after = success?.after;
    setSuccess(null);
    after?.();
  };

  const others = participants.filter((p) => p.id !== user?.id);
  const contact = participants.find((p) => p.id !== user?.id) || participants[0];

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#06141F]/70 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#0B1F33] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1 bg-gradient-to-r from-[#7BE9D3] via-[#16B8B1] to-[#3478E8]" />

          {/* En-tête */}
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-[15px] font-semibold text-white">{isGroup ? "Infos du groupe" : "Infos du contact"}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* Identité */}
          <div className="flex flex-col items-center gap-3 border-y border-white/10 px-6 py-6">
            {isGroup ? (
              <div className="flex items-center">
                {participants.slice(0, 3).map((p, i) => (
                  <span key={p.id} className={i ? "-ml-4" : ""}>
                    <Avatar person={p} size={i === 0 ? 64 : 56} ring />
                  </span>
                ))}
                {participants.length > 3 && (
                  <span className="-ml-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#163650] text-[12px] font-semibold text-[#7BE9D3] ring-2 ring-[#0B1F33]">
                    +{participants.length - 3}
                  </span>
                )}
              </div>
            ) : (
              <Avatar person={contact} size={88} />
            )}

            {isGroup ? (
              <div className="flex w-full items-center justify-center gap-2">
                {editingTitle ? (
                  <>
                    <input
                      autoFocus
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveTitle()}
                      maxLength={180}
                      className="max-w-[250px] flex-1 rounded-xl border border-[#16B8B1]/50 bg-white/5 px-3 py-2 text-center text-sm font-medium text-white focus:border-[#16B8B1] focus:outline-none focus:ring-2 focus:ring-[#16B8B1]/20"
                    />
                    <button
                      type="button"
                      onClick={saveTitle}
                      disabled={savingTitle}
                      className="rounded-full bg-[#16B8B1] px-4 py-2 text-[12px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white disabled:opacity-50"
                    >
                      {savingTitle ? <Loader2 size={14} className="animate-spin" /> : "Enregistrer"}
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="max-w-[75%] text-center text-[18px] font-semibold leading-tight text-white">{conv.title || "Groupe"}</h3>
                    <button
                      type="button"
                      onClick={() => setEditingTitle(true)}
                      className="rounded-full px-3 py-1 text-[11.5px] font-medium text-[#16B8B1] transition hover:bg-[#16B8B1]/10"
                    >
                      Renommer
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="text-center">
                <h3 className="text-[18px] font-semibold text-white">{contact?.name || "Contact"}</h3>
                <p className="mt-1 text-[12px] text-slate-400">{contact?.email}</p>
              </div>
            )}

            <p className="text-[12px] text-slate-400">
              {participants.length} participant{participants.length > 1 ? "s" : ""}
            </p>
          </div>

          {/* Membres */}
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Membres</p>
              {isGroup && (
                <button
                  type="button"
                  onClick={() => setShowAddMember(!showAddMember)}
                  className="rounded-full bg-[#16B8B1]/15 px-3.5 py-1.5 text-[11.5px] font-medium text-[#16B8B1] transition hover:bg-[#16B8B1]/25"
                >
                  {showAddMember ? "Fermer" : "Ajouter"}
                </button>
              )}
            </div>

            {showAddMember && (
              <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un utilisateur…"
                  className="w-full rounded-xl bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#16B8B1]/30"
                />

                {searching && (
                  <div className="flex justify-center py-4">
                    <Loader2 size={18} className="animate-spin text-[#16B8B1]" />
                  </div>
                )}

                {!searching && search.trim().length >= 2 && searchResults.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-400">Aucun utilisateur trouvé</p>
                )}

                {!searching &&
                  searchResults.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => addParticipant(u.id)}
                      disabled={loading}
                      className="mt-1.5 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/5 disabled:opacity-50"
                    >
                      <Avatar person={u} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{u.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{u.email}</p>
                      </div>
                      <span className="text-[11.5px] font-medium text-[#16B8B1]">Ajouter</span>
                    </button>
                  ))}
              </div>
            )}

            <ul className="space-y-0.5">
              {participants.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-white/5">
                  <Avatar person={p} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {p.name}
                      {p.id === user?.id && <span className="ml-1.5 text-[11px] font-normal text-[#16B8B1]">Vous</span>}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{p.email}</p>
                  </div>
                  {isGroup && p.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(p)}
                      disabled={loading}
                      className="rounded-full px-3 py-1.5 text-[11.5px] font-medium text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
                    >
                      Retirer
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          {isGroup && (
            <div className="border-t border-white/10 p-5">
              <button
                type="button"
                onClick={() => setConfirmLeave(true)}
                className="w-full rounded-full border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-[13px] font-medium text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300"
              >
                Quitter le groupe
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={!!confirmRemove}
        onClose={() => !loading && setConfirmRemove(null)}
        onConfirm={removeParticipant}
        title="Retirer ce participant ?"
        description={`${confirmRemove?.name || "Ce participant"} ne pourra plus voir les messages de ce groupe.`}
        confirmText="Retirer"
        variant="danger"
        loading={loading}
      />

      <ConfirmModal
        isOpen={confirmLeave}
        onClose={() => !loading && setConfirmLeave(false)}
        onConfirm={leaveGroup}
        title="Quitter ce groupe ?"
        description="Vous ne verrez plus les messages de cette conversation. Un membre pourra vous y rajouter."
        confirmText="Quitter le groupe"
        variant="danger"
        loading={loading}
      />

      <SuccessModal open={!!success} title={success?.title} text={success?.text} onClose={dismissSuccess} />

      <ErrorModal open={!!error} title={error?.title} text={error?.text} onClose={() => setError(null)} />
    </>
  );
}