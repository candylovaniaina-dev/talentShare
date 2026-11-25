import React, { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  X, Search, Loader2, HelpCircle, ChevronDown, SearchX, Send, Wand2, Check, MapPin,
} from "lucide-react";

import api from "../../services/api";
import MatchScoreBadge from "../MatchScoreBadge";
import MatchExplanationModal from "../MatchExplanationModal";
import { useToast } from "../../hooks/useToast";
import Toast from "../ui/Toast";
import useRequestProposals from "../../hooks/useRequestProposals";
import { JAKARTA, JakartaStyle } from "../explorer/CardKit";

const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
};

const TIERS = {
  excellent: { label: "Excellents", emoji: "🤩", bar: "from-emerald-300 to-emerald-500", text: "text-emerald-600 dark:text-emerald-300", rail: "bg-emerald-400" },
  good: { label: "Très bons", emoji: "😊", bar: "from-sky-300 to-blue-500", text: "text-blue-600 dark:text-blue-300", rail: "bg-blue-400" },
  medium: { label: "Moyens", emoji: "😐", bar: "from-amber-300 to-amber-500", text: "text-amber-600 dark:text-amber-300", rail: "bg-amber-400" },
  low: { label: "Faibles", emoji: "🙁", bar: "from-slate-300 to-slate-400", text: "text-slate-500 dark:text-slate-400", rail: "bg-slate-300" },
};
const tierOf = (score) => (score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "medium" : "low");
const firstName = (name) => (name || "").trim().split(/\s+/)[0] || "";

const TEMPLATES = [
  { id: "std", label: "Standard", text: (t) => `Bonjour {prenom},\n\nVotre profil correspond à notre besoin « ${t} » (compatibilité {score} %). Seriez-vous disponible pour en discuter ?\n\nCordialement` },
  { id: "short", label: "Court", text: (t) => `Bonjour {prenom}, votre profil nous intéresse pour « ${t} ». Pouvons-nous échanger ?` },
  { id: "detail", label: "Détaillé", text: (t) => `Bonjour {prenom},\n\nNous recherchons un talent pour « ${t} » et votre parcours nous semble particulièrement adapté (compatibilité {score} %).\n\nNous aimerions vous présenter la mission, les conditions et répondre à vos questions lors d'un court échange.\n\nDans l'attente de votre retour,\nCordialement` },
];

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
        else if (showProposeModal) setShowProposeModal(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    if (!embedded) document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = previousOverflow; };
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

  const personalize = (text, c) =>
    text.replaceAll("{prenom}", firstName(c.name) || "").replaceAll("{score}", String(Math.round(c.match?.total || 0))).replace(/ ,/g, ",");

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
  const content = (
    <div
      className={`${JAKARTA} ${embedded
        ? "flex h-full min-h-0 flex-col overflow-hidden bg-[#F5F8FB] dark:bg-[#101A31]"
        : "tsc-in flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-white/20 bg-[#F5F8FB] shadow-[0_25px_100px_rgba(2,15,30,0.30)] dark:border-white/10 dark:bg-[#101A31]"}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* EN-TÊTE + STATS */}
      <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A] px-5 pb-5 pt-5 text-white">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#16B8B1]/30 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "20px 20px" }} />

        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7FE8E1]">Candidats potentiels</p>
            <h2 className="mt-1 truncate text-lg font-extrabold tracking-tight sm:text-xl">{requestTitle || "Votre demande"}</h2>
            <p className="mt-1 text-xs text-white/60">{loading ? "Analyse en cours…" : `${base.length} profil${base.length > 1 ? "s" : ""} analysé${base.length > 1 ? "s" : ""} · triés par compatibilité`}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/20 backdrop-blur-md transition hover:rotate-90 hover:bg-white/25"><X size={17} /></button>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {Object.entries(TIERS).map(([key, t]) => (
            <button
              key={key} type="button" onClick={() => setTier(tier === key ? "all" : key)}
              className={`rounded-2xl p-3 text-left ring-1 backdrop-blur-md transition ${tier === key ? "bg-white/25 ring-white/50" : "bg-white/10 ring-white/15 hover:bg-white/15"}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white/80">{t.label}</span>
                <span className="text-sm">{t.emoji}</span>
              </div>
              <p className="mt-1 text-2xl font-extrabold">{stats[key]}</p>
            </button>
          ))}
        </div>
      </header>

      {/* FILTRES */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#15223B]">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 transition focus-within:border-[#16B8B1] focus-within:bg-white dark:border-white/10 dark:bg-white/[0.035]">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input ref={searchRef} type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher par nom ou titre…  ( / )" className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-white" />
            {search && <button type="button" onClick={() => setSearch("")} className="rounded-md p-1 text-slate-400 hover:bg-slate-200"><X size={14} /></button>}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:w-[340px]">
            {[
              [minScore, setMinScore, [["", "Tous les scores"], ["80", "80 % et plus"], ["60", "60 % et plus"], ["40", "40 % et plus"]]],
              [sortBy, setSortBy, [["score_desc", "Score décroissant"], ["score_asc", "Score croissant"], ["name", "Nom A-Z"]]],
            ].map(([value, setter, options], i) => (
              <div key={i} className="relative flex items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 dark:border-white/10 dark:bg-white/[0.035]">
                <select value={value} onChange={(e) => setter(e.target.value)} className="w-full cursor-pointer appearance-none bg-transparent py-2.5 pl-1 pr-5 text-xs font-semibold text-slate-700 outline-none dark:text-slate-200 dark:[&>option]:text-slate-800">
                  {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-400" />
              </div>
            ))}
          </div>

          <button type="button" onClick={() => setHideRelated((v) => !v)} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${hideRelated ? "bg-[#0B1F33] text-white dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"}`}>
            Masquer les déjà contactés
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{filtered.length} résultat{filtered.length !== 1 ? "s" : ""}{tier !== "all" ? ` · ${TIERS[tier].label}` : ""}</p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={selectTop} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F9691] hover:text-[#0B1F33] dark:text-[#56DAD2]"><Wand2 size={12} />Sélectionner les meilleurs matchs</button>
            {(search || minScore || tier !== "all" || hideRelated) && <button type="button" onClick={resetFilters} className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400">Réinitialiser</button>}
          </div>
        </div>
      </div>

      {/* LISTE */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4">
            <Loader2 size={26} className="animate-spin text-[#16B8B1]" />
            <p className="text-sm font-bold text-[#0B1F33] dark:text-white">Analyse des profils…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 text-center dark:border-white/10 dark:bg-white/[0.025]">
            <SearchX size={26} className="text-slate-300" />
            <h3 className="mt-4 text-sm font-bold text-[#0B1F33] dark:text-white">{search || minScore || tier !== "all" ? "Aucun résultat pour ces filtres" : "Aucun candidat disponible"}</h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">{search || minScore || tier !== "all" ? "Essayez de modifier votre recherche." : "Les profils correspondants apparaîtront ici."}</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((c, i) => (
              <CandidateCard
                key={c.profile_id} candidate={c} index={i}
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

      {/* PIED */}
      <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#15223B]">
        <p className="text-[10px] leading-4 text-slate-400">Les scores représentent une estimation de compatibilité.</p>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <>
              <button type="button" onClick={() => setSelected([])} className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800">Désélectionner</button>
              <button type="button" onClick={() => openPropose(selectedCandidates)} className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-2 text-xs font-bold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.25)] transition hover:bg-[#0F9691] hover:text-white">
                <Send size={13} /> Proposer à {selected.length} talent{selected.length > 1 ? "s" : ""}
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">Fermer</button>
        </div>
      </div>
    </div>
  );

  const previewTarget = targets[0];

  return (
    <>
      <JakartaStyle />
      {embedded ? content : (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#061323]/65 p-2 backdrop-blur-md sm:p-5" onClick={onClose}>{content}</div>
      )}

      {/* MODALE PROPOSITION */}
      {showProposeModal && targets.length > 0 && (
        <div className={`${JAKARTA} fixed inset-0 z-[70] flex items-center justify-center bg-[#061323]/70 p-3 backdrop-blur-md`}>
          <div className="tsc-in w-full max-w-xl overflow-hidden rounded-[26px] bg-white shadow-2xl dark:bg-[#15223B]">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A] p-5 text-white">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#16B8B1]/30 blur-3xl" />
              <button onClick={() => setShowProposeModal(false)} aria-label="Fermer" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/20 hover:bg-white/25"><X size={15} /></button>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7FE8E1]">{targets.length > 1 ? "Proposition groupée" : "Contacter ce talent"}</p>
              <h3 className="mt-1 pr-10 text-lg font-extrabold tracking-tight">{targets.length > 1 ? `${targets.length} talents sélectionnés` : targets[0].name || "Talent"}</h3>
              {targets.length > 1 && <p className="mt-1 truncate text-xs text-white/60">{targets.map((t) => firstName(t.name)).join(", ")}</p>}
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-2">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" onClick={() => setMessage(t.text(requestTitle || "votre demande"))} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{t.label}</button>
                ))}
              </div>
              <textarea
                rows={7} value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="Bonjour {prenom}, votre profil nous intéresse…"
                className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-6 outline-none focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
              <p className="text-[11px] text-slate-400">{"{prenom}"} et {"{score}"} sont remplacés automatiquement pour chaque talent.</p>
              {previewTarget && message.trim() && (
                <div className="rounded-2xl bg-[#F4F7FB] p-3.5 text-xs leading-5 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Aperçu · {firstName(previewTarget.name)}</p>
                  <p className="line-clamp-4 whitespace-pre-line">{personalize(message, previewTarget)}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 p-4 dark:border-white/10">
              <button onClick={() => setShowProposeModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-500">Annuler</button>
              <button onClick={submitProposal} disabled={proposing} className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-sm font-bold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.25)] transition hover:bg-[#0F9691] hover:text-white disabled:opacity-60">
                {proposing ? "Envoi…" : <>Envoyer <Send size={14} /></>}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExplainModal && explainProfileId && (
        <MatchExplanationModal open={showExplainModal} onClose={() => setShowExplainModal(false)} profileId={explainProfileId} requestId={requestId} mode="profile_request" />
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={closeToast} />}
    </>
  );
}

function CandidateAvatar({ candidate }) {
  const [imageError, setImageError] = useState(false);
  const initials = (candidate?.name || "T").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const url = candidate?.avatar_path ? `/storage/${candidate.avatar_path}` : null;
  if (url && !imageError) return <img src={url} alt="" onError={() => setImageError(true)} className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover" />;
  return <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B2235] to-[#0F8F8A] text-sm font-bold text-white">{initials}</div>;
}

function CandidateCard({ candidate, index, rank, relation, selected, onSelect, onPropose, onExplain }) {
  const score = Math.round(candidate.match?.total || 0);
  const t = TIERS[tierOf(score)];
  const related = Boolean(relation);
  const skills = (Array.isArray(candidate.skills) ? candidate.skills : []).map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className={`tsc-in tsc-card group relative overflow-hidden rounded-[22px] border bg-white shadow-[0_2px_14px_rgba(11,34,53,0.05)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-14px_rgba(15,143,138,0.3)] dark:bg-[#15223B] ${selected ? "border-[#16B8B1] ring-2 ring-[#16B8B1]/30" : "border-[#E3EAF3] dark:border-white/10"}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${t.rail}`} />
      <div className="p-4 pl-5">
        <div className="flex items-start gap-3">
          <CandidateAvatar candidate={candidate} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{candidate.name || "Talent"}</h3>
              {rank && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">N°{rank}</span>}
            </div>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{candidate.headline || "Profil professionnel"}</p>
            {candidate.city && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-400"><MapPin size={11} />{candidate.city}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <MatchScoreBadge score={score} size="sm" showLabel />
            <button type="button" onClick={onExplain} title="Comprendre le score" className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:bg-white/10"><HelpCircle size={13} /></button>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Compatibilité</span>
            <span className={`font-bold ${t.text}`}>{score} %</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div className={`tsc-bar h-full rounded-full bg-gradient-to-r ${t.bar}`} style={{ width: `${Math.max(4, Math.min(100, score))}%` }} />
          </div>
        </div>

        {skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1">
            {skills.slice(0, 4).map((s) => <span key={s} className="text-[12px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">{s}</span>)}
            {skills.length > 4 && <span className="text-xs font-semibold text-slate-400">+{skills.length - 4}</span>}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 pl-5 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex items-center gap-3">
          {!related && (
            <button type="button" onClick={onSelect} aria-pressed={selected} aria-label="Sélectionner" className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${selected ? "border-[#16B8B1] bg-[#16B8B1] text-[#0B1F33]" : "border-slate-300 bg-white dark:border-white/20 dark:bg-transparent"}`}>
              {selected && <Check size={12} strokeWidth={3} />}
            </button>
          )}
          <Link to={`/talents/${candidate.profile_id}`} className="text-[11px] font-bold text-slate-500 transition hover:text-[#078F89]">Voir le profil</Link>
        </div>
        {relation?.direction === "applied" ? (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-600 dark:bg-emerald-500/10">A postulé</span>
        ) : relation?.direction === "proposed" ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-400 dark:bg-white/10">Déjà proposé</span>
        ) : (
          <button type="button" onClick={onPropose} className="rounded-xl bg-[#0B1F33] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#0F9691] dark:bg-[#16B8B1] dark:text-[#0B1F33]">Proposer</button>
        )}
      </div>
    </article>
  );
}