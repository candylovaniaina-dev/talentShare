import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  Users,
  Check,
  Loader2,
  ArrowLeft,
  ArrowRight,
  UserPlus,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";

const MIN_MEMBERS = 2;

function initials(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Avatar({ user, size = "md" }) {
  const sizeClass =
    size === "sm" ? "h-6 w-6 text-[9px]" : size === "lg" ? "h-12 w-12 text-sm" : "h-10 w-10 text-xs";

  return user?.avatar_path ? (
    <img
      src={`/storage/${user.avatar_path}`}
      alt=""
      className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-[#131E47]`}
    />
  ) : (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-[#16B8B1]/15 font-bold text-[#0F9691] ring-2 ring-white dark:text-[#16B8B1] dark:ring-[#131E47]`}
    >
      {initials(user?.name)}
    </div>
  );
}

export default function NewGroupModal({ onClose, onCreated }) {
  const [step, setStep] = useState("members");
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  /* ----------------------------- Suggestions ----------------------------- */
  useEffect(() => {
    let cancelled = false;

    api
      .get("/users/suggestions?limit=20")
      .then((res) => {
        if (!cancelled) setSuggestions(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ------------------------------ Recherche ------------------------------ */
  useEffect(() => {
    const query = search.trim();

    if (query.length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    const timeout = setTimeout(async () => {
      setLoading(true);

      try {
        const res = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
        if (!cancelled) setResults(Array.isArray(res.data) ? res.data : []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [search]);

  /* ------------------------ Échap + blocage du scroll --------------------- */
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !creating && onClose();
    window.addEventListener("keydown", onKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, creating]);

  const isSearching = search.trim().length >= 2;
  const displayUsers = isSearching ? results : suggestions;
  const missing = Math.max(0, MIN_MEMBERS - selected.length);

  const groupInitials = useMemo(() => {
    const value = groupName.trim();
    return value ? initials(value) : "G";
  }, [groupName]);

  const toggleUser = (user) => {
    setError("");
    setSelected((previous) =>
      previous.some((item) => item.id === user.id)
        ? previous.filter((item) => item.id !== user.id)
        : [...previous, user]
    );
  };

  const isSelected = (userId) => selected.some((user) => user.id === userId);

  const goToNameStep = () => {
    if (selected.length < MIN_MEMBERS) {
      setError("Sélectionnez au moins 2 personnes pour créer un groupe.");
      return;
    }
    setError("");
    setStep("name");
  };

  const backToMembers = () => {
    setError("");
    setStep("members");
  };

  const createGroup = async (event) => {
    event?.preventDefault();

    if (selected.length < MIN_MEMBERS) {
      setError("Sélectionnez au moins 2 personnes pour créer un groupe.");
      setStep("members");
      return;
    }

    if (!groupName.trim()) {
      setError("Le nom du groupe est obligatoire.");
      return;
    }

    setCreating(true);
    setError("");

    try {
      const res = await api.post("/conversations/group", {
        title: groupName.trim(),
        participant_ids: selected.map((user) => user.id),
      });
      onCreated(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la création du groupe.");
    } finally {
      setCreating(false);
    }
  };

  /* -------------------------------- Rendu -------------------------------- */
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1F33]/60 backdrop-blur-sm font-['Plus_Jakarta_Sans',sans-serif] sm:items-center sm:p-5"
      onClick={() => !creating && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-group-title"
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/70 bg-white shadow-2xl shadow-[#0B1F33]/30 dark:border-white/10 dark:bg-[#131E47] sm:max-w-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ------------------------------ En-tête ------------------------------ */}
        <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {step === "name" && (
              <button
                type="button"
                onClick={backToMembers}
                disabled={creating}
                aria-label="Retour à la sélection des membres"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-[#0B1F33] disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <ArrowLeft size={18} />
              </button>
            )}

            <div className="min-w-0">
              <h2
                id="new-group-title"
                className="truncate text-lg font-extrabold tracking-tight text-[#0B1F33] dark:text-white"
              >
                {step === "members" ? "Nouveau groupe" : "Nom du groupe"}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {step === "members"
                  ? selected.length === 0
                    ? "Choisissez au moins 2 personnes"
                    : `${selected.length} personne${selected.length > 1 ? "s" : ""} sélectionnée${selected.length > 1 ? "s" : ""}`
                  : `${selected.length + 1} participants, vous compris`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={creating}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#0B1F33] disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </header>

        {/* ----------------------------- Progression ---------------------------- */}
        <div className="flex gap-1.5 px-5 pb-3 sm:px-6" aria-hidden="true">
          <div className="h-1 flex-1 rounded-full bg-[#16B8B1]" />
          <div
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              step === "name" ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10"
            }`}
          />
        </div>

        {/* ============================ ÉTAPE 1 : MEMBRES ============================ */}
        {step === "members" && (
          <>
            <div className="px-5 pb-3 sm:px-6">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-[#16B8B1] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#16B8B1]/10 dark:border-white/10 dark:bg-[#0A1230] dark:focus-within:bg-[#0A1230]">
                <Search size={17} className="shrink-0 text-slate-400" />
                <input
                  autoFocus
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher par nom ou e-mail…"
                  aria-label="Rechercher des personnes"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[#0B1F33] outline-none placeholder:text-slate-400 dark:text-white"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Effacer la recherche"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Membres sélectionnés */}
            {selected.length > 0 && (
              <div className="px-5 pb-3 sm:px-6">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-[#0B1F33] dark:text-white">Sélection</p>
                  <button
                    type="button"
                    onClick={() => setSelected([])}
                    className="text-xs font-semibold text-slate-500 transition hover:text-rose-600"
                  >
                    Tout retirer
                  </button>
                </div>

                <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                  {selected.map((user) => (
                    <span
                      key={user.id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#16B8B1]/25 bg-[#16B8B1]/10 py-0.5 pl-0.5 pr-1.5 text-xs font-semibold text-[#087F70] dark:text-[#16B8B1]"
                    >
                      <Avatar user={user} size="sm" />
                      <span className="max-w-[110px] truncate">{user.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleUser(user)}
                        aria-label={`Retirer ${user.name}`}
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition hover:bg-[#16B8B1]/25"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Titre de liste */}
            <div className="flex items-center justify-between px-5 pb-1.5 sm:px-6">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isSearching ? "Résultats" : "Suggestions"}
              </p>
              <span className="text-xs font-semibold tabular-nums text-slate-400">
                {displayUsers.length}
              </span>
            </div>

            {/* Liste */}
            <div className="min-h-[170px] flex-1 overflow-y-auto px-2 pb-2 sm:px-3">
              {loading && (
                <div className="flex flex-col items-center justify-center py-10">
                  <Loader2 size={22} className="animate-spin text-[#16B8B1]" />
                  <p className="mt-2 text-xs text-slate-500">Recherche en cours…</p>
                </div>
              )}

              {!loading && displayUsers.length === 0 && (
                <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
                    {isSearching ? <Search size={20} /> : <Users size={20} />}
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#0B1F33] dark:text-white">
                    {isSearching ? "Aucun utilisateur trouvé" : "Aucune suggestion pour le moment"}
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
                    {isSearching
                      ? "Essayez un autre nom ou une autre adresse e-mail."
                      : "Utilisez la barre de recherche pour trouver des personnes."}
                  </p>
                </div>
              )}

              {!loading &&
                displayUsers.map((user) => {
                  const checked = isSelected(user.id);

                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => toggleUser(user)}
                      aria-pressed={checked}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                        checked
                          ? "bg-[#16B8B1]/10"
                          : "hover:bg-slate-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <Avatar user={user} />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#0B1F33] dark:text-white">
                          {user.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {user.email}
                        </p>
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          checked
                            ? "border-[#16B8B1] bg-[#16B8B1] text-[#0B1F33]"
                            : "border-slate-300 text-transparent dark:border-white/20"
                        }`}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
            </div>

            {error && (
              <div
                role="alert"
                className="mx-5 mb-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300 sm:mx-6"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 dark:border-white/10 sm:px-6">
              <p className="hidden text-xs font-medium text-slate-400 sm:block">
                {missing > 0
                  ? `Encore ${missing} personne${missing > 1 ? "s" : ""} à ajouter`
                  : "Prêt à continuer"}
              </p>

              <div className="flex flex-1 justify-end gap-2 sm:flex-none">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={goToNameStep}
                  disabled={selected.length < MIN_MEMBERS}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  Continuer
                  <ArrowRight size={16} />
                </button>
              </div>
            </footer>
          </>
        )}

        {/* ============================= ÉTAPE 2 : NOM ============================== */}
        {step === "name" && (
          <form onSubmit={createGroup} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-3 sm:px-6">
              {/* Nom + aperçu automatique */}
              <div>
                <label
                  htmlFor="new-group-name"
                  className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Nom du groupe
                </label>

                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16B8B1] to-[#0F9691] text-sm font-extrabold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25"
                  >
                    {groupInitials}
                  </div>

                  <input
                    id="new-group-name"
                    autoFocus
                    value={groupName}
                    onChange={(event) => {
                      setGroupName(event.target.value);
                      setError("");
                    }}
                    placeholder="Ex. : Équipe Marketing"
                    maxLength={180}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0B1F33] outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/10 dark:border-white/10 dark:bg-[#0A1230] dark:text-white"
                  />
                </div>

                <p className="mt-1.5 text-right text-[11px] tabular-nums text-slate-400">
                  {groupName.length}/180
                </p>
              </div>

              {/* Participants */}
              <div>
                <p className="mb-2.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  Participants
                </p>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-bold text-slate-500 dark:border-white/20 dark:text-slate-400">
                    Vous
                  </span>

                  {selected.map((user) => (
                    <div
                      key={user.id}
                      className="flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 dark:border-white/10 dark:bg-white/5"
                    >
                      <Avatar user={user} size="sm" />
                      <span className="max-w-[150px] truncate text-xs font-bold text-[#0B1F33] dark:text-white">
                        {user.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>

            <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4 dark:border-white/10 sm:px-6">
              <button
                type="button"
                onClick={backToMembers}
                disabled={creating}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Retour
              </button>
              <button
                type="submit"
                disabled={creating || !groupName.trim() || selected.length < MIN_MEMBERS}
                className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-md shadow-[#16B8B1]/25 transition hover:bg-[#0F9691] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {creating ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                {creating ? "Création…" : "Créer le groupe"}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}