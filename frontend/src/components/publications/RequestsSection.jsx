import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plus, MapPin, CalendarDays, Pencil, Trash2, FileText, Clock,
  Pause, Play, Send, Users, Banknote, Laptop, Zap, ClipboardList,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import CreateResourceRequestModal from "./CreateResourceRequestModal";
import { asArray, fmtDate, ConfirmDialog, Notice } from "./PublicationsUI";
import {
  PubStyle, Btn, IconTile, StatusPill, Chip, SkillTag, Toolbar, SearchBox, FilterPills,
  ViewSwitch, ResultCount, Skeleton, Empty, SuccessOverlay, DetailModal,
  HeaderBadge, InfoTile, MetricStrip, PriceBlock, ProgressLine, grad, TEAL, fmtAmount,
} from "./PublicationsKit";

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
  draft: { label: "Brouillon", tone: "slate" },
  published: { label: "Publiée", tone: "teal" },
  paused: { label: "En pause", tone: "amber" },
  closed: { label: "Fermée", tone: "rose" },
  filled: { label: "Pourvue", tone: "navy" },
  expired: { label: "Expirée", tone: "slate" },
};

const budgetParts = (min, max) => {
  if (min && max) return { value: `${fmtAmount(min)} – ${fmtAmount(max)}`, unit: "Ar/jour" };
  if (min) return { value: `Dès ${fmtAmount(min)}`, unit: "Ar/jour" };
  if (max) return { value: `Jusqu'à ${fmtAmount(max)}`, unit: "Ar/jour" };
  return null;
};

const budgetRange = (min, max) => {
  const p = budgetParts(min, max);
  return p ? `${p.value} ${p.unit}` : null;
};

const URGENT = { from: "#FB7185", to: "#E11D48" };
const REQUEST_ACCENT = { from: "#36CFC9", to: "#0E7180" };

// MODIFICATION 1 : Retour au chemin classique
const candidatesPath = (id) => `/resource-requests/${id}/candidates`;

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

  // Confirmation de succès (toast)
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

  const filterOptions = useMemo(() => [
    { id: "all", label: "Toutes", count: requests.length },
    { id: "published", label: "Publiées", count: requests.filter((r) => r.display_status === "published").length },
    { id: "urgent", label: "Urgentes", count: requests.filter((r) => r.urgency === "urgent").length },
    { id: "expired", label: "Expirées", count: requests.filter((r) => r.display_status === "expired").length },
  ], [requests]);

  if (companyChecked && !company) {
    return (
      <Empty icon={FileText} title="Configurez votre entreprise" text="Créez votre profil entreprise pour publier une demande de ressource et recevoir des propositions de talents.">
        <Btn to="/company" variant="primary" size="md">Créer mon entreprise</Btn>
      </Empty>
    );
  }

  if (!companyChecked) return <Skeleton count={3} />;

  return (
    <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <PubStyle />

      {/* Barre d'outils */}
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Titre, ville, compétence…" />
        <div className="min-w-0 xl:flex-1">
          <FilterPills options={filterOptions} value={filter} onChange={setFilter} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ResultCount shown={filtered.length} total={requests.length} noun="demande" />
          <ViewSwitch value={view} onChange={setView} />
          <Btn variant="primary" size="md" icon={Plus} onClick={openCreate}>Nouvelle demande</Btn>
        </div>
      </Toolbar>

      {loading ? (
        <Skeleton count={3} />
      ) : filtered.length === 0 ? (
        <Empty
          icon={ClipboardList}
          title={requests.length === 0 ? "Vous n'avez pas encore publié de demande" : "Aucune demande ne correspond à ces critères"}
          text="Décrivez votre besoin pour recevoir des propositions de talents."
        >
          <Btn variant="primary" size="md" icon={Plus} onClick={openCreate}>Créer une demande</Btn>
          {requests.length > 0 && <Btn variant="secondary" size="md" onClick={() => { setQuery(""); setFilter("all"); }}>Réinitialiser</Btn>}
        </Empty>
      ) : (
        <div className={view === "grid" ? "grid gap-4 md:grid-cols-2 2xl:grid-cols-3" : "space-y-3.5"}>
          {filtered.map((request, i) => (
            <RequestCard
              key={request.id}
              index={i}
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
            load();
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

      {/* MODIFICATION 4 : Retour à la condition d'origine */}
      {selectedRequest && (
        <RequestDetailModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onEdit={(id) => { setSelectedRequest(null); openEdit(id); }}
        />
      )}

      <Notice type="error" message={notice} onClose={closeNotice} />

      {showSuccess && (
        <SuccessOverlay
          title="Demande enregistrée"
          text="Une demande publiée est visible par les talents du réseau."
          duration={4500}
          onClose={() => setShowSuccess(false)}
        />
      )}
    </div>
  );
}

/* ============================================
   Carte de demande
   Gauche : identité, statut, description, lieu, dates, compétences
   Droite : budget, indicateurs et avancement des postes
============================================ */
function RequestCard({ request, grid, onAction, onDelete, onEdit, onOpen, index }) {
  const status = request.display_status;
  const statusCfg = STATUS_CFG[status] || { label: status, tone: "slate" };
  const daysLeftN = request.days_until_expiry;
  const isExpiringSoon = daysLeftN !== null && daysLeftN !== undefined && daysLeftN <= 7 && status === "published";
  const isUrgent = request.urgency === "urgent";
  const proposals = request.proposals_count || 0;
  const budget = budgetParts(request.budget_min, request.budget_max);
  const accent = isUrgent ? URGENT : REQUEST_ACCENT;

  const total = request.positions_count || 1;
  const positions = request.remaining_positions !== undefined ? request.remaining_positions : total;
  const filledPct = Math.min(100, Math.max(0, ((total - positions) / total) * 100));

  const stopClick = (e) => e.stopPropagation();
  const openOnKey = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } };

  return (
    <article
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={openOnKey}
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className="pub-card pub-rise group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/25"
    >
      {isUrgent && <span className="absolute inset-y-0 left-0 w-1" style={{ background: grad(URGENT) }} />}

      <div className={grid ? "flex flex-1 flex-col" : "grid flex-1 lg:grid-cols-[minmax(0,1fr)_320px]"}>
        {/* Identité et contenu */}
        <div className="flex min-w-0 items-start gap-4 p-5">
          <IconTile icon={isUrgent ? Zap : ClipboardList} accent={accent} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusPill tone={statusCfg.tone} label={statusCfg.label} live={status === "published"} />

              {isUrgent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/20">
                  <Zap size={11} /> Urgente
                </span>
              )}

              {request.mission_type && MISSION_LABELS[request.mission_type] && (
                <span className="rounded-full bg-[#102D43]/[.06] px-2.5 py-1 text-[11px] font-bold text-[#102D43] dark:bg-white/10 dark:text-slate-200">
                  {MISSION_LABELS[request.mission_type]}
                </span>
              )}

              {isExpiringSoon && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/10 dark:text-amber-400">
                  <Clock size={11} /> Expire dans {daysLeftN} j
                </span>
              )}
            </div>

            <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#102D43] transition-colors group-hover:text-[#0F9691] dark:text-white dark:group-hover:text-[#5EE0DA]">{request.title}</h3>

            {request.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{request.description}</p>}

            {(request.city || (request.start_at && request.end_at) || request.remote) && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {request.city && <Chip icon={MapPin}>{request.city}</Chip>}
                {request.start_at && request.end_at && <Chip icon={CalendarDays}>{fmtDate(request.start_at)} – {fmtDate(request.end_at)}</Chip>}
                {request.remote && <Chip icon={Laptop}>Télétravail</Chip>}
              </div>
            )}

            {request.skills?.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {request.skills.slice(0, 5).map((skill) => (
                  <SkillTag key={skill.id}>{skill.name}</SkillTag>
                ))}
                {request.skills.length > 5 && <SkillTag muted>+{request.skills.length - 5}</SkillTag>}
              </div>
            )}
          </div>
        </div>

        {/* Budget et indicateurs */}
        <div
          onClick={stopClick}
          className={`flex cursor-default flex-col justify-center gap-4 border-t border-[#102D43]/[.07] bg-white/45 p-5 dark:border-white/10 dark:bg-white/[.03] ${grid ? "" : "lg:border-l lg:border-t-0"}`}
        >
          <PriceBlock label="Budget" value={budget?.value} unit={budget?.unit} />
          <MetricStrip
            items={[
              { label: "Vues", value: request.views_count || 0 },
              { label: `Proposition${proposals > 1 ? "s" : ""}`, value: proposals, accent: proposals > 0, to: candidatesPath(request.id), ariaLabel: "Voir les propositions reçues" },
              { label: positions > 1 ? "Postes restants" : "Poste restant", value: positions, accent: positions === 0 },
            ]}
          />
          <ProgressLine
            label="Postes pourvus"
            hint={`${total - positions} / ${total}`}
            value={filledPct}
            tone={positions === 0 ? "rose" : "teal"}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-1 border-t border-[#102D43]/[.07] bg-white/50 px-3 py-2 dark:border-white/10 dark:bg-white/5" onClick={stopClick}>
        <Btn onClick={() => onOpen()} variant="ghost" icon={FileText} className="mr-1">
          Voir les détails
        </Btn>

        {["published", "paused", "filled"].includes(status) && (
          <Btn to={candidatesPath(request.id)} variant="soft" icon={Users}>
            Voir les candidats{proposals > 0 ? ` (${proposals})` : ""}
          </Btn>
        )}

        {status === "draft" && <Btn variant="soft" icon={Send} onClick={() => onAction(request.id, "publish")}>Publier</Btn>}
        {status === "published" && <Btn variant="ghost" icon={Pause} onClick={() => onAction(request.id, "pause")}>Mettre en pause</Btn>}
        {status === "paused" && <Btn variant="ghost" icon={Play} onClick={() => onAction(request.id, "publish")}>Reprendre</Btn>}

        <span className="flex-1" />

        <Btn variant="ghost" icon={Pencil} onClick={() => onEdit(request.id)}>Modifier</Btn>
        <Btn variant="danger" icon={Trash2} onClick={onDelete}>Supprimer</Btn>
      </div>
    </article>
  );
}

/* ============================================
   Panneau de détail
============================================ */
function RequestDetailModal({ request, onClose, onEdit }) {
  const status = request.display_status;
  const statusCfg = STATUS_CFG[status];
  const typeLabel = MISSION_LABELS[request.mission_type] || request.mission_type;
  const budget = budgetRange(request.budget_min, request.budget_max);
  const isUrgent = request.urgency === "urgent";

  const total = request.positions_count || 1;
  const remaining = request.remaining_positions !== undefined ? request.remaining_positions : total;
  const filledPct = Math.min(100, Math.max(0, ((total - remaining) / total) * 100));

  return (
    <DetailModal
      onClose={onClose}
      accent={isUrgent ? URGENT : TEAL}
      logo={
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: isUrgent ? "#FB718526" : "#36CFC926", color: isUrgent ? "#E11D48" : "#0F9691" }}
        >
          {isUrgent ? <Zap size={24} /> : <ClipboardList size={24} />}
        </span>
      }
      eyebrow={request.company?.name || "Votre entreprise"}
      title={request.title}
      badges={
        <>
          <HeaderBadge dot tone={status === "published" ? "live" : "plain"}>{statusCfg?.label || status}</HeaderBadge>
          {typeLabel && <HeaderBadge>{typeLabel}</HeaderBadge>}
          {isUrgent && <HeaderBadge tone="danger"><Zap size={11} /> Urgente</HeaderBadge>}
        </>
      }
      footer={
        <>
          <div className="flex items-center gap-1">
            <Btn variant="ghost" icon={Pencil} onClick={() => onEdit(request.id)}>Modifier</Btn>
            <Btn to={candidatesPath(request.id)} variant="soft" icon={Users}>Candidats & matching</Btn>
          </div>
          <Btn variant="secondary" size="md" onClick={onClose}>Fermer</Btn>
        </>
      }
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        {request.city && <InfoTile icon={MapPin} label="Lieu" tone="teal">{request.city}</InfoTile>}
        {(request.start_at || request.end_at) && (
          <InfoTile icon={CalendarDays} label="Période" tone="blue">
            {fmtDate(request.start_at)} {request.end_at && `– ${fmtDate(request.end_at)}`}
          </InfoTile>
        )}
        {budget && <InfoTile icon={Banknote} label="Budget" tone="teal">{budget}</InfoTile>}
        {request.workload_percent ? <InfoTile icon={Clock} label="Charge de travail" tone="amber">{request.workload_percent} %</InfoTile> : null}
        {request.remote && <InfoTile icon={Laptop} label="Mode de travail" tone="navy">Télétravail possible</InfoTile>}
        <InfoTile icon={Users} label="Propositions reçues" tone="violet">{request.proposals_count || 0}</InfoTile>
      </div>

      {/* Postes pourvus */}
      <div className="mb-6 rounded-2xl border border-white/90 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
        <div className="mb-2.5 flex items-center justify-between text-xs font-bold">
          <span className="text-slate-500 dark:text-slate-400">Postes pourvus</span>
          {remaining === 0 ? (
            <span className="text-rose-600">Aucun poste restant (mission pourvue)</span>
          ) : (
            <span className={remaining === 1 ? "text-amber-600" : "text-[#0B7F7A] dark:text-[#5EE0DA]"}>{remaining} restant{remaining > 1 ? "s" : ""} sur {total}</span>
          )}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#102D43]/[.08] dark:bg-white/10">
          <span className="block h-full rounded-full bg-[#16B8B1] transition-all duration-700" style={{ width: `${filledPct}%` }} />
        </div>
      </div>

      {request.skills?.length > 0 && (
        <div className="mb-6">
          <h4 className="mb-2.5 text-sm font-extrabold text-[#102D43] dark:text-white">Compétences recherchées</h4>
          <div className="flex flex-wrap gap-2">
            {request.skills.map((skill) => {
              const level = LEVEL_LABELS[skill.pivot?.min_level];
              return (
                <span key={skill.id} className="inline-flex items-center gap-1.5 rounded-xl border border-[#16B8B1]/25 bg-[#16B8B1]/10 px-3 py-1.5 text-xs font-bold text-[#0B7F7A] dark:text-[#5EE0DA]">
                  {skill.name}
                  {level && <span className="font-medium text-[#0B7F7A]/60 dark:text-[#5EE0DA]/60">· {level}</span>}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <h4 className="mb-2.5 text-sm font-extrabold text-[#102D43] dark:text-white">Description complète</h4>
      <div className="rounded-2xl border border-white/90 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5">
        <p className="whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">{request.description || "Aucune description fournie."}</p>
      </div>
    </DetailModal>
  );
}