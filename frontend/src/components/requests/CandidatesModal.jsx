import React, { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { Search, Loader2, HelpCircle, ChevronDown, SearchX, Send, Wand2, Check, MapPin, X, Users } from "lucide-react";

import api from "../../services/api";
import MatchScoreBadge from "../MatchScoreBadge";
import MatchExplanationModal from "../MatchExplanationModal";
import { useToast } from "../../hooks/useToast";
import Toast from "../ui/Toast";
import useRequestProposals from "../../hooks/useRequestProposals";
import {
  Avatar, BACKDROP, BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY, CARD, CHIP, FIELD, FONT, INK, INSET, LABEL, MUTED, ModalHeader, PANEL,
  Pill, RequestStyle, SUB, EYEBROW, cx, useDialog,
} from "./RequestKit";

/* Emplacement : src/components/requests/CandidatesModal.jsx
 * Matching : candidats classés par compatibilité, sélection multiple et proposition groupée.
 * Deux modes : fenêtre autonome (très grande modale) ou panneau intégré (embedded) dans le détail d'une demande. */

const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
};

const TIERS = {
  excellent: { label: "Excellents", range: "80 % et +", dot: "bg-emerald-400", bar: "from-emerald-300 to-emerald-500", text: "text-emerald-600 dark:text-emerald-300", rail: "bg-emerald-400" },
  good: { label: "Très bons", range: "60 – 79 %", dot: "bg-sky-400", bar: "from-sky-300 to-blue-500", text: "text-blue-600 dark:text-blue-300", rail: "bg-sky-400" },
  medium: { label: "Moyens", range: "40 – 59 %", dot: "bg-amber-400", bar: "from-amber-300 to-amber-500", text: "text-amber-600 dark:text-amber-300", rail: "bg-amber-400" },
  low: { label: "Faibles", range: "moins de 40 %", dot: "bg-slate-300", bar: "from-slate-300 to-slate-400", text: "text-slate-500 dark:text-slate-400", rail: "bg-slate-300" },
};
const tierOf = (score) => (score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "medium" : "low");
const firstName = (name) => (name || "").trim().split(/\s+/)[0] || "";

const TEMPLATES = [
  { id: "std", label: "Standard", text: (t) => `Bonjour {prenom},\n\nVotre profil correspond à notre besoin « ${t} » (compatibilité {score} %). Seriez-vous disponible pour en discuter ?\n\nCordialement` },
  { id: "short", label: "Court", text: (t) => `Bonjour {prenom}, votre profil nous intéresse pour « ${t} ». Pouvons-nous échanger ?` },
  { id: "detail", label: "Détaillé", text: (t) => `Bonjour {prenom},\n\nNous recherchons un talent pour « ${t} » et votre parcours nous semble particulièrement adapté (compatibilité {score} %).\n\nNous aimerions vous présenter la mission, les conditions et répondre à vos questions lors d'un court échange.\n\nDans l'attente de votre retour,\nCordialement` },
];

const personalize = (text, c) =>
  text.replaceAll("{prenom}", firstName(c.name) || "").replaceAll("{score}", String(Math.round(c.match?.total || 0))).replace(/ ,/g, ",");

export default function CandidatesModal({
  requestId, requestTitle, onClose, embedded = false, relations: externalRelations, onChanged,
}) {
  const own = useRequestProposals(requestId, !externalRelations);
  const relations = externalRelations ?? own.byProfile;
  const refreshRelations = onChanged ?? own.reload;

  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [minScore, setMinScore] = useState("");
  const [sortBy, setSortBy] = useState("score_desc");
  const [tier, setTier] = useState("all");
  const [hideRelated, setHideRelated] = useState(false);
  const [selected, setSelected] = useState([]);

  const [showProposeModal, setShowProposeModal] = useState(false);
  const [targets, setTargets] = useState([]);
  const [message, setMessage] = useState("");
  const [proposing, setProposing] = useState(false);

  const [showExplainModal, setShowExplainModal] = useState(false);
  const [explainProfileId, setExplainProfileId] = useState(null);

  const searchRef = useRef(null);
  const { toast, show: showToast, close: closeToast } = useToast();

  /* Focus, scroll et Tab : uniquement en mode fenêtre autonome. Échap reste géré plus bas (couches). */
  const dialogRef = useDialog({ escape: false, active: !embedded });

  const loadCandidates = useCallback(() => {
    if (!requestId) { setCandidates([]); setLoading(false); return; }
    setLoading(true);
    api.get(`/resource-requests/${requestId}/candidates`)
      .then((res) => setCandidates(asArray(res.data)))
      .catch(() => setCandidates([]))
      .finally(() => setLoading(false));
  }, [requestId]);

  useEffect(() => { loadCandidates(); }, [loadCandidates]);

  useEffect(() => {
    const onKey = (event) => {
      const tag = document.activeElement?.tagName || "";
      if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag) && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (embedded) return;
      if (event.key === "Escape") {
        if (showExplainModal) setShowExplainModal(false);
        else if (!showProposeModal) onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, embedded, showExplainModal, showProposeModal]);

  const isRelated = (c) => Boolean(relations?.[String(c.profile_id)]);

  /* ------------------------------ Filtrage ------------------------------- */
  let base = candidates.filter((c) => {
    const role = c.role || c.user?.role;
    return role !== "company" && role !== "university";
  });
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    base = base.filter((c) => (c.name || "").toLowerCase().includes(q) || (c.headline || "").toLowerCase().includes(q));
  }
  if (minScore) base = base.filter((c) => (c.match?.total || 0) >= Number(minScore));

  const stats = { excellent: 0, good: 0, medium: 0, low: 0 };
  base.forEach((c) => { stats[tierOf(c.match?.total || 0)] += 1; });

  let filtered = base;
  if (tier !== "all") filtered = filtered.filter((c) => tierOf(c.match?.total || 0) === tier);
  if (hideRelated) filtered = filtered.filter((c) => !isRelated(c));

  filtered = [...filtered].sort((a, b) => {
    const sa = a.match?.total || 0;
    const sb = b.match?.total || 0;
    if (sortBy === "score_desc") return sb - sa;
    if (sortBy === "score_asc") return sa - sb;
    if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
    return 0;
  });

  const proposable = filtered.filter((c) => !isRelated(c));
  const selectedCandidates = candidates.filter((c) => selected.includes(c.profile_id));
  const hasFilters = Boolean(search || minScore || tier !== "all" || hideRelated);

  const resetFilters = () => { setSearch(""); setMinScore(""); setSortBy("score_desc"); setTier("all"); setHideRelated(false); };
  const toggleSelect = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const selectTop = () => setSelected(proposable.filter((c) => (c.match?.total || 0) >= 60).slice(0, 5).map((c) => c.profile_id));

  /* ------------------------------ Proposition ----------------------------- */
  const openPropose = (list) => {
    setTargets(list);
    setMessage(TEMPLATES[0].text(requestTitle || "votre demande"));
    setShowProposeModal(true);
  };
  const openExplain = (c) => { setExplainProfileId(c.profile_id); setShowExplainModal(true); };

  const submitProposal = async () => {
    if (!targets.length || proposing) return;
    setProposing(true);
    let ok = 0;
    let lastErr = null;

    try {
      const companyRes = await api.get("/companies/me");
      for (const c of targets) {
        try {
          await api.post("/proposals", {
            resource_request_id: Number(requestId),
            professional_profile_id: c.profile_id,
            proposed_by_company_id: companyRes.data.id,
            message: personalize(message, c).trim() || null,
            status: "sent",
          });
          ok += 1;
        } catch (err) { lastErr = err; }
      }
    } catch (err) { lastErr = err; }

    if (ok > 0) {
      showToast(ok > 1 ? `${ok} propositions envoyées avec succès.` : "Proposition envoyée avec succès.", "success");
      setShowProposeModal(false);
      setSelected([]);
      loadCandidates();
      await refreshRelations();
    }

    if (lastErr && (ok === 0 || targets.length > ok)) {
      const status = lastErr.response?.status;
      const code = lastErr.response?.data?.code;
      const msg = lastErr.response?.data?.message;
      if (status === 409 || code === "duplicate_proposal") { showToast("Ce talent a déjà été proposé pour cette demande.", "warning"); if (ok === 0) setShowProposeModal(false); refreshRelations(); }
      else if (code === "mission_overlap") showToast("Ce talent a déjà une mission sur cette période.", "warning");
      else if (code === "request_closed") showToast("Cette demande n'accepte plus de propositions.", "warning");
      else showToast(msg || "Une erreur est survenue lors de l'envoi.", "error");
    }
    setProposing(false);
  };

  /* -------------------------------- Rendu --------------------------------- */
  const selectClass = "w-full cursor-pointer appearance-none bg-transparent py-2.5 pl-1 pr-5 text-xs font-bold text-[#0B3445] outline-none dark:text-slate-200 dark:[&>option]:text-slate-800";
  const subtitle = loading
    ? "Analyse en cours…"
    : `${base.length} profil${base.length > 1 ? "s" : ""} analysé${base.length > 1 ? "s" : ""} · triés par compatibilité`;

  const content = (
    <div
      ref={embedded ? undefined : dialogRef}
      role={embedded ? undefined : "dialog"}
      aria-modal={embedded ? undefined : "true"}
      aria-labelledby={embedded ? undefined : "candidates-title"}
      tabIndex={embedded ? undefined : -1}
      className={cx(
        FONT,
        embedded
          ? "flex h-full min-h-0 flex-col overflow-hidden"
          : cx("rq-pop flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[30px] outline-none sm:rounded-[30px]", PANEL)
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {/* EN-TÊTE */}
      {embedded ? (
        <div className="shrink-0 px-1 pb-3">
          <p className={EYEBROW}>Candidats potentiels</p>
          <p className={cx("mt-0.5 truncate text-[15px] font-extrabold tracking-tight", INK)}>{requestTitle || "Votre demande"}</p>
          <p className={cx("mt-0.5 text-xs font-medium", SUB)}>{subtitle}</p>
        </div>
      ) : (
        <ModalHeader eyebrow="Candidats potentiels" title={requestTitle || "Votre demande"} titleId="candidates-title" subtitle={subtitle} onClose={onClose} />
      )}

      {/* RÉPARTITION PAR COMPATIBILITÉ */}
      <div className={cx("shrink-0 grid grid-cols-2 gap-2.5 sm:grid-cols-4", embedded ? "pb-3" : "px-5 pt-4 sm:px-7")}>
        {Object.entries(TIERS).map(([key, t]) => {
          const active = tier === key;
          const share = base.length ? Math.round((stats[key] / base.length) * 100) : 0;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setTier(active ? "all" : key)}
              className={cx(
                "rounded-2xl p-3 text-left ring-1 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
                active ? "bg-white ring-2 ring-[#16B8B1] shadow-[0_14px_28px_-18px_rgba(22,184,177,0.7)] dark:bg-white/10" : "bg-white/60 ring-white/90 hover:bg-white dark:bg-white/5 dark:ring-white/10"
              )}
            >
              <span className="flex items-center gap-2">
                <span className={cx("h-2.5 w-2.5 rounded-full", t.dot)} />
                <span className={cx("text-[11px] font-extrabold", SUB)}>{t.label}</span>
              </span>
              <span className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className={cx("text-2xl font-extrabold tabular-nums leading-none", INK)}>{stats[key]}</span>
                <span className={cx("text-[10px] font-semibold", MUTED)}>{t.range}</span>
              </span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                <span className={cx("block h-full rounded-full bg-gradient-to-r", t.bar)} style={{ width: `${share}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      {/* FILTRES */}
      <div className={cx("shrink-0", embedded ? "pb-3" : "px-5 pb-3 pt-4 sm:px-7")}>
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white/80 px-3.5 ring-1 ring-[#0B3445]/10 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#16B8B1] dark:bg-white/5 dark:ring-white/10">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom ou titre…"
              aria-label="Rechercher un candidat"
              className="w-full bg-transparent py-3 text-sm font-medium text-[#0B3445] outline-none placeholder:text-slate-400 dark:text-white"
            />
            {search ? (
              <button type="button" aria-label="Effacer la recherche" onClick={() => setSearch("")} className="rounded-md p-1 text-slate-400 hover:bg-[#0B3445]/5"><X size={14} /></button>
            ) : (
              <kbd className="hidden rounded-md border border-[#0B3445]/10 px-1.5 text-[10px] font-bold text-slate-400 sm:block">/</kbd>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:w-[340px]">
            {[
              ["Score minimum", minScore, setMinScore, [["", "Tous les scores"], ["80", "80 % et plus"], ["60", "60 % et plus"], ["40", "40 % et plus"]]],
              ["Trier par", sortBy, setSortBy, [["score_desc", "Score décroissant"], ["score_asc", "Score croissant"], ["name", "Nom A-Z"]]],
            ].map(([label, value, setter, options]) => (
              <div key={label} className="relative flex items-center rounded-2xl bg-white/80 px-3 ring-1 ring-[#0B3445]/10 dark:bg-white/5 dark:ring-white/10">
                <select aria-label={label} value={value} onChange={(e) => setter(e.target.value)} className={selectClass}>
                  {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-400" />
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={hideRelated}
            onClick={() => setHideRelated((v) => !v)}
            className={cx(
              "min-h-11 rounded-2xl px-3.5 text-xs font-bold ring-1 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
              hideRelated ? "bg-[#16B8B1]/10 text-[#0F9691] ring-2 ring-[#16B8B1]" : "bg-white/80 text-[#0B3445]/70 ring-white/90 hover:bg-white dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
            )}
          >
            Masquer les déjà contactés
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className={cx("text-[11px] font-semibold", MUTED)} aria-live="polite">
            {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}{tier !== "all" ? ` · ${TIERS[tier].label}` : ""}
          </p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={selectTop} className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0F9691] hover:underline dark:text-[#5EE0DA]">
              <Wand2 size={12} />Sélectionner les meilleurs matchs
            </button>
            {hasFilters && <button type="button" onClick={resetFilters} className={cx("text-[11px] font-extrabold hover:underline", SUB)}>Réinitialiser</button>}
          </div>
        </div>
      </div>

      {/* LISTE */}
      <div className={cx("min-h-0 flex-1 overflow-y-auto", embedded ? "pb-3 pr-0.5" : "px-5 pb-5 sm:px-7")}>
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4" role="status">
            <Loader2 size={26} className="animate-spin text-[#16B8B1]" />
            <p className={cx("text-sm font-extrabold", INK)}>Analyse des profils…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className={cx(INSET, "flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-[#16B8B1]/35 px-6 text-center")}>
            <SearchX size={26} className="text-[#0B3445]/25" />
            <h3 className={cx("mt-4 text-sm font-extrabold", INK)}>{hasFilters ? "Aucun résultat pour ces filtres" : "Aucun candidat disponible"}</h3>
            <p className={cx("mt-1 max-w-sm text-xs font-medium", SUB)}>{hasFilters ? "Essayez de modifier votre recherche." : "Les profils correspondants apparaîtront ici."}</p>
            {hasFilters && <button type="button" onClick={resetFilters} className={cx(BTN_SECONDARY, "mt-4 min-h-9 text-xs")}>Réinitialiser les filtres</button>}
          </div>
        ) : (
          <div className={cx("grid gap-4", embedded ? "grid-cols-1" : "md:grid-cols-2 xl:grid-cols-3")}>
            {filtered.map((c, i) => (
              <CandidateCard
                key={c.profile_id}
                candidate={c}
                index={i}
                rank={sortBy === "score_desc" && tier === "all" && i < 3 && (c.match?.total || 0) >= 60 ? i + 1 : null}
                relation={relations?.[String(c.profile_id)]}
                selected={selected.includes(c.profile_id)}
                onSelect={() => toggleSelect(c.profile_id)}
                onPropose={() => openPropose([c])}
                onExplain={() => openExplain(c)}
              />
            ))}
          </div>
        )}
      </div>

      {/* PIED : sélection groupée */}
      <div className={cx("flex shrink-0 flex-col gap-3 border-t border-[#0B3445]/[0.07] bg-white/60 py-3.5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-white/[0.03]", embedded ? "px-1" : "px-5 sm:px-7")}>
        <p className={cx("text-[10.5px] font-medium leading-4", MUTED)}>
          {selected.length > 0
            ? <span className={cx("inline-flex items-center gap-1.5 text-xs font-extrabold", INK)}><Users size={14} className="text-[#16B8B1]" />{selected.length} talent{selected.length > 1 ? "s" : ""} sélectionné{selected.length > 1 ? "s" : ""}</span>
            : "Les scores représentent une estimation de compatibilité."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {selected.length > 0 && (
            <>
              <button type="button" onClick={() => setSelected([])} className={BTN_QUIET}>Désélectionner</button>
              <button type="button" onClick={() => openPropose(selectedCandidates)} className={cx(BTN_PRIMARY, "min-h-9 px-4 text-xs")}>
                <Send size={13} /> Proposer à {selected.length} talent{selected.length > 1 ? "s" : ""}
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className={cx(BTN_SECONDARY, "min-h-9 px-5 text-xs")}>Fermer</button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <RequestStyle />
      {embedded ? (
        content
      ) : (
        <div className={cx(FONT, "fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-5")}>
          <button type="button" aria-label="Fermer" onClick={onClose} className={cx("rq-fade absolute inset-0 h-full w-full cursor-default", BACKDROP)} />
          <div className="relative z-10 flex w-full justify-center">{content}</div>
        </div>
      )}

      {showProposeModal && targets.length > 0 && (
        <ProposeDialog
          targets={targets}
          message={message}
          setMessage={setMessage}
          requestTitle={requestTitle}
          proposing={proposing}
          onClose={() => setShowProposeModal(false)}
          onSubmit={submitProposal}
        />
      )}

      {showExplainModal && explainProfileId && (
        <MatchExplanationModal open={showExplainModal} onClose={() => setShowExplainModal(false)} profileId={explainProfileId} requestId={requestId} mode="profile_request" />
      )}

      {toast && (
        <div className="relative z-[200]">
          <Toast message={toast.message} type={toast.type} onClose={closeToast} />
        </div>
      )}
    </>
  );
}

/* ---------- Modale « Proposer » : message à gauche, destinataires + aperçu à droite ---------- */
function ProposeDialog({ targets, message, setMessage, requestTitle, proposing, onClose, onSubmit }) {
  const dialogRef = useDialog({ onClose, busy: proposing });
  const multi = targets.length > 1;
  const preview = targets[0];

  return (
    <div className={cx(FONT, "fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-5")}>
      <button type="button" aria-label="Fermer" onClick={() => !proposing && onClose()} className={cx("rq-fade absolute inset-0 h-full w-full cursor-default", BACKDROP)} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="propose-title"
        tabIndex={-1}
        className={cx("rq-pop relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[30px] outline-none sm:rounded-[30px]", PANEL)}
      >
        <ModalHeader
          eyebrow={multi ? "Proposition groupée" : "Contacter ce talent"}
          title={multi ? `${targets.length} talents sélectionnés` : targets[0].name || "Talent"}
          titleId="propose-title"
          subtitle={`Pour la demande « ${requestTitle || "votre demande"} »`}
          onClose={onClose}
          closeDisabled={proposing}
        />

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_250px]">
            <div className="min-w-0">
              <div className={LABEL}><label htmlFor="propose-message">Message</label></div>
              <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Modèles de message">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" onClick={() => setMessage(t.text(requestTitle || "votre demande"))} className={CHIP}>{t.label}</button>
                ))}
              </div>
              <textarea
                id="propose-message"
                data-autofocus
                rows={9}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Bonjour {prenom}, votre profil nous intéresse…"
                className={cx(FIELD, "resize-none leading-6")}
              />
              <p className={cx("mt-2 text-[11px] font-medium", MUTED)}>
                <code className="rounded bg-[#0B3445]/5 px-1">{"{prenom}"}</code> et <code className="rounded bg-[#0B3445]/5 px-1">{"{score}"}</code> sont remplacés automatiquement pour chaque talent.
              </p>
            </div>

            <aside className="min-w-0 space-y-4">
              <section className={cx(CARD, "p-4")}>
                <h3 className={cx("mb-3 text-[12px] font-extrabold", INK)}>{multi ? `Destinataires (${targets.length})` : "Destinataire"}</h3>
                <ul className="max-h-40 space-y-2.5 overflow-y-auto">
                  {targets.map((t) => (
                    <li key={t.profile_id} className="flex items-center gap-2.5">
                      <Avatar src={t.avatar_path ? `/storage/${t.avatar_path}` : null} name={t.name || "Talent"} size={34} round="rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className={cx("truncate text-xs font-extrabold", INK)}>{t.name || "Talent"}</p>
                        <p className={cx("text-[10.5px] font-semibold", MUTED)}>{Math.round(t.match?.total || 0)} % de compatibilité</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {preview && message.trim() && (
                <section className={cx(INSET, "p-3.5")}>
                  <p className={cx("mb-1.5 text-[10px] font-extrabold uppercase tracking-wider", MUTED)}>Aperçu · {firstName(preview.name)}</p>
                  <p className={cx("line-clamp-6 whitespace-pre-line text-xs font-medium leading-5", SUB)}>{personalize(message, preview)}</p>
                </section>
              )}
            </aside>
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-[#0B3445]/[0.07] bg-white/60 px-5 py-4 backdrop-blur-xl sm:px-7 dark:border-white/10 dark:bg-white/[0.03]">
          <button type="button" onClick={onClose} disabled={proposing} className={BTN_SECONDARY}>Annuler</button>
          <button type="button" onClick={onSubmit} disabled={proposing || !message.trim()} className={cx(BTN_PRIMARY, "px-6")}>
            {proposing ? <><Loader2 size={15} className="animate-spin" />Envoi…</> : <>Envoyer <Send size={14} /></>}
          </button>
        </div>
      </div>
    </div>
  );
}

function CandidateCard({ candidate, index, rank, relation, selected, onSelect, onPropose, onExplain }) {
  const score = Math.round(candidate.match?.total || 0);
  const t = TIERS[tierOf(score)];
  const related = Boolean(relation);
  const skills = (Array.isArray(candidate.skills) ? candidate.skills : []).map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className={cx(
        CARD,
        "rq-rise group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-22px_rgba(22,184,177,0.45)]",
        selected && "!ring-2 !ring-[#16B8B1]"
      )}
    >
      <span className={cx("absolute inset-y-0 left-0 w-1.5", t.rail)} />
      <div className="flex-1 p-4 pl-6">
        <div className="flex items-start gap-3">
          <Avatar src={candidate.avatar_path ? `/storage/${candidate.avatar_path}` : null} name={candidate.name || "Talent"} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className={cx("truncate text-sm font-extrabold", INK)}>{candidate.name || "Talent"}</h3>
              {rank && <Pill tone="amber" className="shrink-0 px-2 py-0.5 text-[10px]">N°{rank}</Pill>}
            </div>
            <p className={cx("mt-0.5 line-clamp-2 text-xs font-medium", SUB)}>{candidate.headline || "Profil professionnel"}</p>
            {candidate.city && <p className={cx("mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold", MUTED)}><MapPin size={11} />{candidate.city}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <MatchScoreBadge score={score} size="sm" showLabel />
            <button type="button" onClick={onExplain} title="Comprendre le score" aria-label="Comprendre le score" className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3445]/5 text-slate-400 transition hover:bg-[#16B8B1]/15 hover:text-[#0F9691] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] dark:bg-white/10">
              <HelpCircle size={13} />
            </button>
          </div>
        </div>

        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className={cx("font-semibold", MUTED)}>Compatibilité</span>
            <span className={cx("font-extrabold", t.text)}>{score} %</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
            <div className={cx("rq-grow h-full rounded-full bg-gradient-to-r", t.bar)} style={{ width: `${Math.max(4, Math.min(100, score))}%` }} />
          </div>
        </div>

        {skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((s) => (
              <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]">{s}</span>
            ))}
            {skills.length > 4 && <span className={cx("self-center text-[11px] font-bold", MUTED)}>+{skills.length - 4}</span>}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#0B3445]/[0.07] bg-white/50 px-4 py-3 pl-6 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex items-center gap-3">
          {!related && (
            <button
              type="button"
              onClick={onSelect}
              aria-pressed={selected}
              aria-label={`Sélectionner ${candidate.name || "ce talent"}`}
              className={cx("flex h-5 w-5 items-center justify-center rounded-md ring-1 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
                selected ? "bg-[#16B8B1] text-[#0B1F33] ring-[#16B8B1]" : "bg-white ring-[#0B3445]/20 dark:bg-transparent dark:ring-white/20")}
            >
              {selected && <Check size={12} strokeWidth={3} />}
            </button>
          )}
          <Link to={`/talents/${candidate.profile_id}`} className={cx("text-[11px] font-extrabold transition hover:text-[#0F9691] hover:underline", SUB)}>Voir le profil</Link>
        </div>
        {relation?.direction === "applied" ? (
          <Pill tone="emerald">A postulé</Pill>
        ) : relation?.direction === "proposed" ? (
          <Pill tone="slate">Déjà proposé</Pill>
        ) : (
          <button type="button" onClick={onPropose} className={cx(BTN_PRIMARY, "min-h-8 rounded-lg px-3.5 py-1.5 text-[11px]")}>Proposer</button>
        )}
      </div>
    </article>
  );
}
