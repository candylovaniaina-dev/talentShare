import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MoreHorizontal, ThumbsUp, MessageSquare, Share2, MapPin, Loader2, Banknote, Home, Calendar, Clock,
  Pencil, Trash2, Flag, Send, CheckCircle, Heart, ArrowUpRight, Users, Zap, Layers,
} from "lucide-react";
import api from "../../services/api";
import SuccessFlash from "../ui/SuccessFlash";
import { card, Avatar, Chip, StatusBadge, asArray, fileUrl, timeAgo, getAuthor, formatShortDate, OFFER_TYPES } from "./shared";

const FONT = "font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]";

const TEAL_GRAD = "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1]";
const BTN_TEAL = `${TEAL_GRAD} text-[#0B1F33] shadow-[0_12px_24px_-12px_rgba(22,184,177,0.9)] transition hover:brightness-95 active:scale-[.98]`;

// Libellés du statut de candidature (identiques au pipeline recruteur)
const APPLICATION_LABELS = {
  sent: "Candidature envoyée",
  viewed: "Candidature consultée",
  shortlisted: "Présélectionné(e)",
  interview: "Entretien prévu",
  accepted: "Candidature acceptée",
  rejected: "Candidature refusée",
};

const CONTRACT_LABELS = {
  stage: "Stage", alternance: "Alternance", emploi: "Emploi", mission: "Mission freelance",
};
const POST_STATUS = {
  draft: ["Brouillon", "slate"], paused: ["En pause", "amber"], closed: ["Fermée", "rose"],
  filled: ["Pourvue", "slate"], expired: ["Expirée", "rose"],
};

/* Une information clé : petite ligne icône + libellé + valeur */
function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5EE0DA]">
        <Icon size={13} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{children}</p>
      </div>
    </div>
  );
}

export default function PostCard({
  post, mine, onLike, onShare, onDelete, onEdit, onReport, onPatch, showToast, avatarUrl,
  sentProposals = [], myApplications = [], onOpenOffer, onApply,
}) {
  const author = getAuthor(post);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(null);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [success, setSuccess] = useState(null);
  const [localReaction, setLocalReaction] = useState(post.is_liked ? "like" : null);
  const [localLikesCount, setLocalLikesCount] = useState(post.is_job_offer ? 0 : post.likes_count || 0);
  const menuRef = useRef(null);
  const reactionTimeoutRef = useRef(null);

  const isJobOffer = post.is_job_offer || ["offre", "offer", "job"].includes(post.type);
  const isTalent = author.isTalent;
  const realId = String(post.real_id || post.id).replace(/^(req|job)-/, "");

  // Ma candidature / proposition pour cette publication (null si aucune)
  const myApplication = useMemo(() => {
    if (mine) return null;
    if (post.is_job_offer) {
      return (myApplications || []).find((app) => String(app.job_offer_id) === realId) || null;
    }
    if (!sentProposals?.length) return null;
    return (
      sentProposals.find((p) =>
        [p.resource_request_id, p.resourceRequest?.id, p.resource_request?.id, p.request_id, p.subject_id, p.proposalable_id]
          .some((id) => id != null && String(id) === realId)
      ) || null
    );
  }, [mine, realId, post.is_job_offer, sentProposals, myApplications]);

  const hasApplied = !!myApplication;
  const appliedLabel = isJobOffer
    ? APPLICATION_LABELS[myApplication?.status] || APPLICATION_LABELS.sent
    : "Proposition envoyée";

  useEffect(() => { setLocalLikesCount(post.likes_count || 0); }, [post.likes_count, post.is_job_offer]);

  useEffect(() => {
    const saved = localStorage.getItem(`reaction_${post.id}`);
    setLocalReaction(saved || (post.is_liked ? "like" : null));
  }, [post.is_liked, post.id]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const handleReactionClick = (type) => {
    const newType = localReaction === type ? null : type;
    setLocalReaction(newType);
    setShowReactions(false);
    if (newType && !localReaction) setLocalLikesCount((p) => p + 1);
    else if (!newType && localReaction) setLocalLikesCount((p) => Math.max(0, p - 1));
    if (newType) localStorage.setItem(`reaction_${post.id}`, newType); else localStorage.removeItem(`reaction_${post.id}`);
    if (newType !== null) onLike(post.id, post.real_id || post.id, post.is_job_offer);
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments === null) {
      setLoadingComments(true);
      try {
        const res = await api.get(`/resource-requests/${post.real_id || post.id}/comments`);
        setComments(asArray(res.data));
      } catch (error) {
        showToast(error.response?.status === 403 ? "Vous n'avez pas accès aux commentaires de cette publication." : "Impossible de charger les commentaires", "error");
        setComments([]);
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const sendComment = async (e) => {
    e.preventDefault();
    const content = newComment.trim();
    if (!content) return;
    setSending(true);
    try {
      const res = await api.post(`/resource-requests/${post.real_id || post.id}/comment`, { content });
      setComments((prev) => [res.data.comment, ...(prev || [])]);
      onPatch(post.id, { comments_count: (post.comments_count || 0) + 1 });
      setNewComment("");
      setSuccess({ title: "Commentaire publié", message: "Votre commentaire a bien été ajouté à la publication." });
    } catch (error) {
      showToast(error.response?.status === 403 ? "Vous n'êtes pas autorisé à commenter cette publication." : "Impossible d'ajouter le commentaire", "error");
    } finally {
      setSending(false);
    }
  };

  const description = post.description || "";
  const isLong = description.length > 260;
  const shown = isLong && !expanded ? `${description.slice(0, 260)}…` : description;

  // Budget / TJM en Ariary
  const budgetLabel = (() => {
    if (!post.budget_min && !post.budget_max) return null;
    if (post.budget_min && post.budget_max) return `${post.budget_min} - ${post.budget_max} Ar / jour`;
    if (post.budget_min) return `Dès ${post.budget_min} Ar / jour`;
    return `Jusqu'à ${post.budget_max} Ar / jour`;
  })();

  const place = [post.city, post.country].filter(Boolean).join(", ");
  const contractLabel = post.contract_type
    ? CONTRACT_LABELS[String(post.contract_type).toLowerCase()] || OFFER_TYPES[post.contract_type] || post.contract_type
    : null;
  const startLabel = post.start_at ? formatShortDate(post.start_at) : null;
  const endLabel = post.end_at ? formatShortDate(post.end_at) : null;
  const statusMeta = POST_STATUS[String(post.status || "").toLowerCase()];
  const rejected = isJobOffer && myApplication?.status === "rejected";
  const urgent = post.urgency && ["high", "urgent", "haute"].includes(String(post.urgency).toLowerCase());

  // Type de publication : identité visuelle propre à chacun
  const kind = isJobOffer
    ? { label: "Recrutement", tone: "sky", Icon: Layers, accent: "from-[#BBDFFF] to-[#A8EDE8]", rail: "bg-[#BBDFFF]" }
    : isTalent
      ? { label: "Talent disponible", tone: "lavender", Icon: Users, accent: "from-[#E4DCFF] to-[#BBDFFF]", rail: "bg-[#E4DCFF]" }
      : { label: "Demande de talent", tone: "teal", Icon: Zap, accent: "from-[#A8EDE8] to-[#C9F3F5]", rail: "bg-[#5EE0DA]" };

  const kindBadgeTone = isJobOffer ? "sky" : isTalent ? "slate" : "teal";
  const hasFacts = budgetLabel || place || post.remote || contractLabel || startLabel || post.workload_percent || post.positions_count > 1;

  const iconBtn = "group/btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-bold text-slate-500 transition hover:bg-white/80 hover:text-[#0F9691] active:scale-[.97] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white";

  return (
    <article className={`${card} ${FONT} group/post relative w-full transition-shadow duration-300 hover:shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_30px_60px_-28px_rgba(11,52,69,0.42)]`}>
      {/* Rail coloré selon le type */}
      <span aria-hidden="true" className={`absolute inset-y-6 left-0 w-1 rounded-r-full ${kind.rail}`} />

      {/* ─── En-tête ─── */}
      <header className="flex items-start justify-between gap-3 px-5 pb-1 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar src={author.logo} name={author.name} size={isTalent ? 52 : 50} rounded={isTalent ? "rounded-full" : "rounded-2xl"} fit={isTalent ? "cover" : "contain"} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-extrabold text-[#0B3445] dark:text-white">{author.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              {author.subtitle && <span className="max-w-[240px] truncate">{author.subtitle}</span>}
              {author.subtitle && <span aria-hidden="true">·</span>}
              <span>{timeAgo(post.created_at)}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {statusMeta && mine && <StatusBadge tone={statusMeta[1]}>{statusMeta[0]}</StatusBadge>}
          <StatusBadge tone={kindBadgeTone} icon={kind.Icon} className="hidden sm:inline-flex">{kind.label}</StatusBadge>
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenuOpen((o) => !o)} aria-label="Options" aria-expanded={menuOpen}
              className="rounded-full p-2 text-slate-400 transition hover:bg-white/80 hover:text-[#0B3445] dark:hover:bg-white/10">
              <MoreHorizontal size={19} />
            </button>
            {menuOpen && (
              <div className="ts-pop absolute right-0 z-30 mt-1 w-48 overflow-hidden rounded-2xl bg-white/95 p-1.5 shadow-[0_24px_50px_-20px_rgba(11,52,69,0.45)] ring-1 ring-white backdrop-blur-xl dark:bg-[#102242] dark:ring-white/10">
                {mine ? (
                  <>
                    <button onClick={() => { setMenuOpen(false); onEdit(post); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#0B3445] transition hover:bg-[#16B8B1]/10 dark:text-slate-200 dark:hover:bg-white/5"><Pencil size={14} /> Modifier</button>
                    <button onClick={() => { setMenuOpen(false); setShowDeleteModal(true); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"><Trash2 size={14} /> Supprimer</button>
                  </>
                ) : (
                  <button onClick={() => { setMenuOpen(false); onReport(post); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#0B3445] transition hover:bg-[#16B8B1]/10 dark:text-slate-200 dark:hover:bg-white/5"><Flag size={14} /> Signaler</button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ─── Corps : texte à gauche, infos clés à droite ─── */}
      <div className={`grid gap-4 px-5 pb-4 pt-3 sm:px-6 ${hasFacts ? "md:grid-cols-[minmax(0,1fr)_232px]" : ""}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {contractLabel && <Chip tone="sky">{contractLabel}</Chip>}
            {urgent && <StatusBadge tone="amber" icon={Zap}>Urgent</StatusBadge>}
          </div>
          <h3 className={`${contractLabel || urgent ? "mt-2.5" : ""} text-[17px] font-extrabold leading-snug tracking-tight text-[#0B3445] dark:text-white`}>{post.title}</h3>
          {shown && <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">{shown}</p>}
          {isLong && (
            <button onClick={() => setExpanded((e) => !e)} className="mt-1.5 text-xs font-bold text-[#0F9691] hover:underline dark:text-[#5EE0DA]">
              {expanded ? "Voir moins" : "Lire la suite"}
            </button>
          )}

          {post.skills?.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {post.skills.slice(0, 6).map((s, i) => (
                <span key={s.id ?? i} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0F9691] ring-1 ring-[#16B8B1]/15 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10">
                  {s.name || s}
                </span>
              ))}
              {post.skills.length > 6 && <span className="px-1.5 py-1 text-[11px] font-semibold text-slate-400">+{post.skills.length - 6}</span>}
            </div>
          )}
        </div>

        {hasFacts && (
          <aside className="relative space-y-3 self-start overflow-hidden rounded-2xl bg-white/60 p-4 ring-1 ring-white/90 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset] dark:bg-white/5 dark:ring-white/10">
            <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${kind.accent}`} />
            {budgetLabel && <Fact icon={Banknote} label={isTalent ? "TJM" : "Budget"}>{budgetLabel}</Fact>}
            {place && <Fact icon={MapPin} label="Lieu">{place}</Fact>}
            {post.remote && <Fact icon={Home} label="Mode">Télétravail possible</Fact>}
            {startLabel && <Fact icon={Calendar} label={isTalent ? "Disponible dès" : "Début"}>{startLabel}{endLabel ? ` → ${endLabel}` : ""}</Fact>}
            {post.workload_percent ? <Fact icon={Clock} label="Charge">{post.workload_percent} %</Fact> : null}
            {post.positions_count > 1 && <Fact icon={Users} label="Postes">{post.positions_count} postes</Fact>}
          </aside>
        )}
      </div>

      {/* ─── Barre d'actions intégrée ─── */}
      <footer className="flex flex-wrap items-center gap-1 border-t border-[#0B3445]/[0.07] px-3 py-2 dark:border-white/10 sm:flex-nowrap sm:px-4">
        <div className="relative" onMouseEnter={() => { clearTimeout(reactionTimeoutRef.current); setShowReactions(true); }} onMouseLeave={() => { reactionTimeoutRef.current = setTimeout(() => setShowReactions(false), 500); }}>
          <button onClick={() => handleReactionClick(localReaction === "like" ? null : "like")} aria-pressed={!!localReaction}
            className={`${iconBtn} ${localReaction === "love" ? "!text-rose-500" : localReaction ? "!text-[#0F9691] dark:!text-[#5EE0DA]" : ""}`}>
            {localReaction === "love"
              ? <Heart size={16} fill="currentColor" />
              : <ThumbsUp size={16} fill={localReaction === "like" ? "currentColor" : "none"} />}
            <span className="tabular-nums">{localLikesCount}</span>
          </button>
          {showReactions && (
            <div className="ts-pop absolute bottom-full left-0 z-30 mb-1 flex gap-1 rounded-full bg-white/95 p-1.5 shadow-[0_20px_40px_-18px_rgba(11,52,69,0.5)] ring-1 ring-white backdrop-blur-xl dark:bg-[#102242] dark:ring-white/10">
              <button onClick={() => handleReactionClick("like")} aria-label="J'aime" className="flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-110"><span className={`flex h-8 w-8 items-center justify-center rounded-full text-[#0B1F33] ${TEAL_GRAD}`}><ThumbsUp size={15} fill="currentColor" /></span></button>
              <button onClick={() => handleReactionClick("love")} aria-label="J'adore" className="flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-110"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white"><Heart size={15} fill="currentColor" /></span></button>
            </div>
          )}
        </div>

        <button onClick={toggleComments} aria-expanded={showComments} className={`${iconBtn} ${showComments ? "bg-white/80 !text-[#0F9691] dark:bg-white/10" : ""}`}>
          <MessageSquare size={16} /> <span className="tabular-nums">{post.comments_count || 0}</span>
          <span className="hidden sm:inline">Commenter</span>
        </button>
        <button onClick={() => onShare(post)} className={iconBtn} aria-label="Partager">
          <Share2 size={16} /> <span className="tabular-nums">{post.shares_count || 0}</span>
          <span className="hidden sm:inline">Partager</span>
        </button>

        <div className="ml-auto flex items-center">
          {!mine && (hasApplied ? (
            isJobOffer ? (
              <button
                onClick={() => onOpenOffer?.(realId)}
                title="Voir ma candidature"
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[12.5px] font-bold ring-1 transition hover:brightness-95 active:scale-[.98] ${
                  rejected
                    ? "bg-rose-50/90 text-rose-600 ring-rose-200/70 dark:bg-rose-500/10 dark:text-rose-300"
                    : "bg-[#16B8B1]/12 text-[#0F9691] ring-[#16B8B1]/25 dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]"
                }`}
              >
                <CheckCircle size={15} /> {appliedLabel}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#16B8B1]/12 px-4 py-2.5 text-[12.5px] font-bold text-[#0F9691] ring-1 ring-[#16B8B1]/25 dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">
                <CheckCircle size={15} /> {appliedLabel}
              </span>
            )
          ) : (
            <button
              onClick={() => (isJobOffer ? onOpenOffer?.(realId) : onApply(post))}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-bold ${BTN_TEAL}`}
            >
              {isJobOffer ? <>Voir l'offre <ArrowUpRight size={14} /></> : <><Send size={14} /> Proposer</>}
            </button>
          ))}
        </div>
      </footer>

      {/* ─── Commentaires ─── */}
      {showComments && (
        <section className="ts-pop space-y-4 rounded-b-[26px] border-t border-[#0B3445]/[0.07] bg-white/40 p-5 dark:border-white/10 dark:bg-white/[0.03] sm:px-6">
          <form onSubmit={sendComment} className="flex items-center gap-3">
            <Avatar src={avatarUrl} name="Moi" size={36} />
            <div className="relative flex-1">
              <input value={newComment} onChange={(e) => setNewComment(e.target.value)} maxLength={2000} placeholder="Écrire un commentaire…"
                className="w-full !rounded-full border-0 bg-white/85 py-2.5 pl-4 pr-12 text-sm text-[#0B3445] outline-none ring-1 ring-[#0B3445]/10 transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[#16B8B1] dark:bg-white/5 dark:text-white dark:ring-white/10" />
              <button type="submit" disabled={!newComment.trim() || sending} aria-label="Envoyer"
                className={`absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full disabled:opacity-40 ${BTN_TEAL}`}>
                {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </div>
          </form>
          {loadingComments ? (
            <div className="flex justify-center py-3"><Loader2 size={20} className="animate-spin text-[#16B8B1]" /></div>
          ) : comments?.length === 0 ? (
            <p className="rounded-2xl bg-white/55 py-4 text-center text-xs font-medium text-slate-500 ring-1 ring-white/80 dark:bg-white/5 dark:text-slate-400">Soyez le premier à commenter.</p>
          ) : (
            <div className="space-y-3">
              {comments?.map((c) => (
                <div key={c.id} className="flex items-start gap-3">
                  <Avatar src={fileUrl(c.user?.professional_profile?.avatar_path || c.user?.professionalProfile?.avatar_path || c.user?.avatar_path)} name={c.user?.name} size={34} />
                  <div className="min-w-0 rounded-2xl rounded-tl-md bg-white/80 px-4 py-2.5 shadow-sm ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
                    <p className="text-[13px] font-bold text-[#0B3445] dark:text-white">{c.user?.name || "Utilisateur"}</p>
                    <p className="mt-0.5 whitespace-pre-line break-words text-[13px] text-slate-600 dark:text-slate-300">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ─── Confirmation de suppression ─── */}
      {showDeleteModal && createPortal(
        <div className={`ts-root ${FONT} fixed inset-0 z-[100] flex items-center justify-center bg-[#0B3445]/35 p-4 backdrop-blur-md`} onClick={() => setShowDeleteModal(false)}>
          <div className="ts-pop w-full max-w-sm space-y-4 rounded-[28px] bg-white/95 p-7 text-center shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] ring-1 ring-white dark:bg-[#102242]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10"><Trash2 size={24} /></div>
            <h3 className="text-base font-extrabold text-[#0B3445] dark:text-white">Supprimer la publication ?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Cette action est irréversible.</p>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 rounded-xl bg-[#0B3445]/5 py-2.5 text-sm font-bold text-[#0B3445] transition hover:bg-[#0B3445]/10 dark:bg-white/10 dark:text-slate-300">Annuler</button>
              <button onClick={() => { setShowDeleteModal(false); onDelete(post); }} className="flex-1 rounded-xl bg-rose-50 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100 dark:bg-rose-500/20 dark:text-rose-300">Supprimer</button>
            </div>
          </div>
        </div>
      ,
        document.body,
      )}

      {success && createPortal(
        <SuccessFlash title={success.title} message={success.message} duration={2400} onClose={() => setSuccess(null)} />,
        document.body,
      )}
    </article>
  );
}