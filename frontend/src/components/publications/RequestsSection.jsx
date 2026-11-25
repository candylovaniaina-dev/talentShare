import React, { useEffect, useMemo, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  Plus, MapPin, CalendarDays, Pencil, Trash2, FileText, Clock,
  Pause, Play, Send, Users, Building2, X, Check, Banknote, Laptop, Zap,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import CreateResourceRequestModal from "./CreateResourceRequestModal";
import {
  asArray, fmtDate, Button, Segmented, SearchInput, ViewToggle,
  StatusBadge, MetaItem, Figure, ConfirmDialog, Notice, ListSkeleton, EmptyPanel,
} from "./PublicationsUI";

const MISSION_LABELS = {
  mission: "Mission ponctuelle",
  staffing: "Mise à disposition",
  freelance: "Prestation freelance",
};

const LEVEL_LABELS = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
  expert: "Expert",
};

const STATUS_CFG = {
  draft: { label: "Brouillon", style: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300", dot: "bg-slate-400" },
  published: { label: "Publiée", style: "bg-[#16B8B1]/10 text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#16B8B1]", dot: "bg-[#16B8B1]" },
  paused: { label: "En pause", style: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400", dot: "bg-amber-500" },
  closed: { label: "Fermée", style: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400", dot: "bg-rose-500" },
  filled: { label: "Pourvue", style: "bg-[#0F2340]/10 text-[#0F2340] dark:bg-white/10 dark:text-white", dot: "bg-[#0F2340]" },
  expired: { label: "Expirée", style: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400", dot: "bg-slate-400" },
};

// Affichage automatique des montants : 300000 -> 300 000
const fmtAmount = (v) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? String(v) : n.toLocaleString("fr-FR");
};

const budgetRange = (min, max) => {
  if (min && max) return `${fmtAmount(min)} – ${fmtAmount(max)} Ar/jour`;
  if (min) return `Dès ${fmtAmount(min)} Ar/jour`;
  if (max) return `Jusqu'à ${fmtAmount(max)} Ar/jour`;
  return null;
};

export default function RequestsSection({ onStats }) {
  const { user } = useAuth();
  const [company, setCompany] = useState(null);
  const [companyChecked, setCompanyChecked] = useState(false);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState("list");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editRequestId, setEditRequestId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [notice, setNotice] = useState("");

  const [selectedRequest, setSelectedRequest] = useState(null);

  // Écran de succès
  const [showSuccess, setShowSuccess] = useState(false);

  const closeNotice = useCallback(() => setNotice(""), []);

  useEffect(() => {
    if (!user?.id) return;
    api.get("/companies").then((res) => {
      const all = asArray(res.data);
      setCompany(all.find((c) => c.owner_user_id === user.id) || null);
    }).catch(() => setCompany(null)).finally(() => setCompanyChecked(true));
  }, [user?.id]);

  const load = useCallback(() => {
    setLoading(true);
    api.get("/resource-requests", { params: { my: 1 } })
      .then((res) => setRequests(asArray(res.data)))
      .catch((err) => { console.error("Erreur de chargement des demandes :", err); setRequests([]); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { if (company) load(); }, [company, load]);

  useEffect(() => {
    if (!onStats) return;
    onStats({
      total: requests.length,
      published: requests.filter((r) => r.display_status === "published").length,
      proposals: requests.reduce((s, r) => s + (Number(r.proposals_count) || 0), 0),
      views: requests.reduce((s, r) => s + (Number(r.views_count) || 0), 0),
    });
  }, [requests, onStats]);

  const doAction = async (id, action) => {
    try { await api.post(`/resource-requests/${id}/${action}`); load(); }
    catch (err) { setNotice(err.response?.data?.message || "Impossible d'effectuer cette action."); }
  };

  const confirmDelete = async () => {
    await api.delete(`/resource-requests/${pendingDelete.id}`);
    setPendingDelete(null); load();
  };

  const openCreate = () => { setEditRequestId(null); setShowCreateModal(true); };
  const openEdit = (id) => { setEditRequestId(id); setShowCreateModal(true); };
  const closeModal = () => { setShowCreateModal(false); setEditRequestId(null); };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((r) => {
      if (filter === "published" && r.display_status !== "published") return false;
      if (filter === "urgent" && r.urgency !== "urgent") return false;
      if (filter === "expired" && r.display_status !== "expired") return false;
      if (!q) return true;
      return [r.title, r.description, r.city, ...(r.skills || []).map((s) => s.name)]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [requests, filter, query]);

  if (companyChecked && !company) {
    return (
      <EmptyPanel icon={FileText} title="Configurez votre entreprise" text="Créez votre profil entreprise pour publier une demande de ressource et recevoir des propositions de talents.">
        <Button to="/company" variant="primary" size="md">Créer mon entreprise</Button>
      </EmptyPanel>
    );
  }

  if (!companyChecked) return <ListSkeleton label="Chargement des demandes" />;

  return (
    <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Barre d'outils */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:p-3.5 dark:border-white/10 dark:bg-[#131E47]">
        <div className="flex items-center gap-2">
          <ViewToggle value={view} onChange={setView} />
          <SearchInput value={query} onChange={setQuery} placeholder="Titre, ville, compétence…" />
        </div>
        <p className="text-xs font-semibold text-slate-500 sm:ml-2 dark:text-slate-400">
          {filtered.length} sur {requests.length} demande{requests.length > 1 ? "s" : ""}
        </p>
        <Button variant="primary" size="md" icon={Plus} onClick={openCreate} className="sm:ml-auto">Nouvelle demande</Button>
      </div>

      {loading ? (
        <ListSkeleton label="Chargement des demandes" />
      ) : filtered.length === 0 ? (
        <EmptyPanel icon={FileText} title={requests.length === 0 ? "Vous n'avez pas encore publié de demande" : "Aucune demande ne correspond à ces critères"} text="Décrivez votre besoin pour recevoir des propositions de talents.">
          <Button variant="primary" size="md" icon={Plus} onClick={openCreate}>Créer une demande</Button>
        </EmptyPanel>
      ) : (
        <div className={view === "grid" ? "grid gap-4 md:grid-cols-2" : "space-y-3"}>
          {filtered.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              grid={view === "grid"}
              onAction={doAction}
              onDelete={() => setPendingDelete({ id: request.id, title: request.title })}
              onEdit={openEdit}
              onOpen={() => setSelectedRequest(request)}
            />
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateResourceRequestModal
          requestId={editRequestId}
          onClose={closeModal}
          onSuccess={() => {
            closeModal();
            setShowSuccess(true);

            // Attend 2,5s avant de recharger et masquer le succès
            setTimeout(() => {
              setShowSuccess(false);
              load();
            }, 2500);
          }}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Supprimer cette demande ?"
          message={`« ${pendingDelete.title} » et les propositions associées ne seront plus accessibles.`}
          fallbackError="Impossible de supprimer cette demande."
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}

      {selectedRequest && (
        <RequestDetailModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onEdit={(id) => { setSelectedRequest(null); openEdit(id); }}
        />
      )}

      <Notice message={notice} onClose={closeNotice} />

      {/* Écran de succès téléporté dans le body */}
      {showSuccess && createPortal(
        <div
          role="status"
          onClick={() => setShowSuccess(false)}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#06141F]/70 p-6 backdrop-blur-sm font-['Plus_Jakarta_Sans',sans-serif]"
        >
          <style>{`
            @keyframes ts-pop{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
            @keyframes ts-bar{from{width:0}to{width:100%}}
            @media (prefers-reduced-motion:reduce){.ts-anim{animation:none!important}}
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            className="ts-anim w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl dark:bg-[#131E47]"
            style={{ animation: "ts-pop .3s ease-out both" }}
          >
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#16B8B1]/15">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16B8B1] text-white shadow-lg shadow-[#16B8B1]/30">
                <Check size={22} strokeWidth={3} />
              </span>
            </span>
            <h2 className="mt-5 text-lg font-bold tracking-tight text-[#0B1F33] dark:text-white">Demande enregistrée</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Votre demande a bien été prise en compte. Une demande publiée est visible par les talents du réseau.
            </p>
            <div className="mt-6 h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <span className="ts-anim block h-full rounded-full bg-[#16B8B1]" style={{ animation: "ts-bar 2.5s linear both" }} />
            </div>
            <p className="mt-3 text-xs font-medium text-slate-400">Mise à jour de vos demandes…</p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function RequestCard({ request, grid, onAction, onDelete, onEdit, onOpen }) {
  const status = request.display_status;
  const daysLeft = request.days_until_expiry;
  const isExpiringSoon = daysLeft !== null && daysLeft !== undefined && daysLeft <= 7 && status === "published";
  const isUrgent = request.urgency === "urgent";
  const proposals = request.proposals_count || 0;
  const budget = budgetRange(request.budget_min, request.budget_max);

  const positions = request.remaining_positions !== undefined
    ? request.remaining_positions
    : (request.positions_count || 1);

  const stopClick = (e) => e.stopPropagation();
  const openOnKey = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } };

  return (
    <article
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={openOnKey}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/50 hover:shadow-lg hover:shadow-[#0B1F33]/5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-[#131E47]"
    >
      <div className={`flex flex-1 flex-col gap-4 p-5 ${grid ? "" : "lg:flex-row lg:items-start lg:justify-between lg:gap-8"}`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={status} config={STATUS_CFG} />

            {isUrgent && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">
                <Zap size={11} /> Urgente
              </span>
            )}

            {request.mission_type && MISSION_LABELS[request.mission_type] && (
              <span className="rounded-md bg-[#0B1F33]/5 px-2 py-0.5 text-[11px] font-semibold text-[#0B1F33] dark:bg-white/10 dark:text-slate-200">
                {MISSION_LABELS[request.mission_type]}
              </span>
            )}

            {isExpiringSoon && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-400">
                <Clock size={11} /> Expire dans {daysLeft} j
              </span>
            )}
          </div>

          <h3 className="mt-3 text-[15px] font-bold text-[#0B1F33] transition group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#16B8B1]">{request.title}</h3>

          {request.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{request.description}</p>}
          {(request.city || (request.start_at && request.end_at) || budget || request.remote) && (
            <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5">
              {request.city && <MetaItem icon={MapPin}>{request.city}</MetaItem>}
              {request.start_at && request.end_at && <MetaItem icon={CalendarDays}>{fmtDate(request.start_at)} – {fmtDate(request.end_at)}</MetaItem>}
              {budget && <MetaItem icon={Banknote}>{budget}</MetaItem>}
              {request.remote && <MetaItem icon={Laptop}>Télétravail possible</MetaItem>}
            </div>
          )}
          {request.skills?.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              {request.skills.slice(0, 5).map((skill) => (
                <span key={skill.id} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">{skill.name}</span>
              ))}
              {request.skills.length > 5 && <span className="text-[11px] font-medium text-slate-400">+{request.skills.length - 5}</span>}
            </div>
          )}
        </div>

        <div className={`flex shrink-0 gap-6 ${grid ? "border-t border-slate-100 pt-3.5 dark:border-white/10" : "border-t border-slate-100 pt-3.5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 dark:border-white/10"}`} onClick={stopClick}>
          <Figure value={request.views_count || 0} label="Vues" />
          <Link to="/collaborations?tab=received" className="group/stat block cursor-pointer text-left transition hover:-translate-y-0.5">
            <Figure value={proposals} label={`Proposition${proposals > 1 ? "s" : ""}`} accent={proposals > 0} />
          </Link>
          <Figure value={positions} label={positions > 1 ? "Postes restants" : "Poste restant"} accent={positions === 0} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-white/10 dark:bg-white/5" onClick={stopClick}>
        <Button onClick={() => onOpen()} variant="ghost" icon={FileText} className="mr-1">
          Voir les détails
        </Button>

        {["published", "paused"].includes(status) && (
          <Button to={`/resource-requests/${request.id}?candidates=1`} variant="soft" icon={Users}>Voir les candidats</Button>
        )}

        {status === "draft" && <Button variant="soft" icon={Send} onClick={() => onAction(request.id, "publish")}>Publier</Button>}
        {status === "published" && <Button variant="ghost" icon={Pause} onClick={() => onAction(request.id, "pause")}>Mettre en pause</Button>}
        {status === "paused" && <Button variant="ghost" icon={Play} onClick={() => onAction(request.id, "publish")}>Reprendre</Button>}

        <span className="flex-1" />

        <Button variant="ghost" icon={Pencil} onClick={() => onEdit(request.id)}>Modifier</Button>
        <Button variant="danger" icon={Trash2} onClick={onDelete}>Supprimer</Button>
      </div>
    </article>
  );
}

function InfoTile({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-white/10 dark:bg-white/5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]">
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-400">{label}</p>
        <p className="break-words text-sm font-bold text-[#0B1F33] dark:text-slate-100">{children}</p>
      </div>
    </div>
  );
}

function RequestDetailModal({ request, onClose, onEdit }) {
  const status = request.display_status;
  const statusCfg = STATUS_CFG[status];
  const typeLabel = MISSION_LABELS[request.mission_type] || request.mission_type;
  const budget = budgetRange(request.budget_min, request.budget_max);

  const total = request.positions_count || 1;
  const remaining = request.remaining_positions !== undefined ? request.remaining_positions : total;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#06141F]/70 p-4 backdrop-blur-sm font-['Plus_Jakarta_Sans',sans-serif]" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>

        <div className="relative flex shrink-0 items-start justify-between gap-4 overflow-hidden bg-gradient-to-br from-[#08192B] via-[#0B1F33] to-[#0F2F42] px-6 py-5 text-white">
          <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#16B8B1]/20 blur-3xl" />

          <div className="relative z-10 min-w-0">
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                status === "published" ? "bg-[#16B8B1]/20 text-[#16B8B1]" : "bg-white/15 text-white"
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${status === "published" ? "bg-[#16B8B1]" : "bg-white/70"}`} />
                {statusCfg?.label || status}
              </span>
              {typeLabel && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">{typeLabel}</span>}
              {request.urgency === "urgent" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200">
                  <Zap size={11} /> Urgente
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold leading-tight text-white">{request.title}</h3>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white/75">
              <Building2 size={13} />{request.company?.name || "Votre entreprise"}
            </p>
          </div>

          <button type="button" onClick={onClose} aria-label="Fermer" className="relative z-10 shrink-0 rounded-lg bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white"><X size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {request.city && <InfoTile icon={MapPin} label="Lieu">{request.city}</InfoTile>}
            {(request.start_at || request.end_at) && (
              <InfoTile icon={CalendarDays} label="Période">
                {fmtDate(request.start_at)} {request.end_at && `– ${fmtDate(request.end_at)}`}
              </InfoTile>
            )}
            {budget && <InfoTile icon={Banknote} label="Budget">{budget}</InfoTile>}
            {request.workload_percent ? <InfoTile icon={Clock} label="Charge de travail">{request.workload_percent} %</InfoTile> : null}
            {request.remote && <InfoTile icon={Laptop} label="Mode de travail">Télétravail possible</InfoTile>}
            <InfoTile icon={Users} label="Propositions reçues">{request.proposals_count || 0}</InfoTile>
            <InfoTile icon={Users} label="Postes restants">
              {remaining === 0 ? (
                <span className="text-rose-600">Aucun (mission pourvue)</span>
              ) : (
                <span className={remaining === 1 ? "text-amber-600" : "text-[#0F9691] dark:text-[#16B8B1]"}>
                  {remaining} sur {total}
                </span>
              )}
            </InfoTile>
          </div>

          {request.skills?.length > 0 && (
            <div className="mb-6">
              <h4 className="mb-2.5 text-sm font-bold text-[#0B1F33] dark:text-white">Compétences recherchées</h4>
              <div className="flex flex-wrap gap-2">
                {request.skills.map((skill) => {
                  const level = LEVEL_LABELS[skill.pivot?.min_level];
                  return (
                    <span key={skill.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#16B8B1]/25 bg-[#16B8B1]/10 px-2.5 py-1 text-xs font-semibold text-[#0F9691] dark:text-[#16B8B1]">
                      {skill.name}
                      {level && <span className="font-medium text-[#0F9691]/60 dark:text-[#16B8B1]/60">· {level}</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <h4 className="mb-2.5 text-sm font-bold text-[#0B1F33] dark:text-white">Description complète</h4>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-white/10 dark:bg-[#0A1230]">
            <p className="whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">{request.description || "Aucune description fournie."}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-slate-100 px-6 py-3.5 dark:border-white/10">
          <Button variant="ghost" icon={Pencil} onClick={() => onEdit(request.id)}>Modifier</Button>
          <Button variant="secondary" size="md" onClick={onClose}>Fermer</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}