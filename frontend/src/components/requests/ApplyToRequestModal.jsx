import React, { useEffect, useState } from "react";
import {
  Building2, AlertCircle, Send, FileText, UserRound, Wand2, MapPin, Wifi,
  CalendarDays, Banknote, Check, UploadCloud, RotateCcw, X, ListChecks, Layers,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  Avatar, BACKDROP, BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY, CARD, CHIP, FIELD, FONT, GlassBadge, INK, INSET, LABEL, MUTED,
  MetaPill, ModalHeader, PANEL, ProgressBlock, RequestStyle, SUB, cx, fileUrl, useDialog,
} from "./RequestKit";

/* Emplacement : src/components/requests/ApplyToRequestModal.jsx
 * Candidature (talent) ou offre (entreprise) à une demande de ressource.
 * Grande modale en deux colonnes : formulaire à gauche, récapitulatif + checklist à droite. */

const MAX_CV = 5 * 1024 * 1024;
const TONES = [
  { id: "pro", label: "Professionnel" },
  { id: "direct", label: "Direct" },
  { id: "warm", label: "Chaleureux" },
];

const asList = (v) => (Array.isArray(v) ? v : []);
const skillName = (s) => (typeof s === "string" ? s : s?.name || "");
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : null);
const fmtNum = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(n));
const readDraft = (key) => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } };

const FieldError = ({ children }) =>
  children ? (
    <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-300">
      <AlertCircle size={13} className="mt-0.5 shrink-0" />
      {children}
    </p>
  ) : null;

export default function ApplyToRequestModal({ request, onClose, onSuccess }) {
  const { user } = useAuth();

  const isRecruiter = user?.companies?.length > 0;
  const senderCompany = user?.companies?.[0];
  const senderProfile = user?.professional_profile || user?.professionalProfile;
  const requestId = request.real_id ?? String(request.id).replace(/^(req|job)-/, "");
  const draftKey = `talentshare_apply_draft_${user?.id || "guest"}_${requestId}`;

  const [message, setMessage] = useState(() => readDraft(draftKey)?.message || "");
  const [conditions, setConditions] = useState(() => readDraft(draftKey)?.conditions || "");
  const [cvFile, setCvFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [errorField, setErrorField] = useState("form"); // message | cv | form
  const [tone, setTone] = useState("pro");
  const [dragging, setDragging] = useState(false);
  const [restored] = useState(() => Boolean(readDraft(draftKey)?.message));

  const dialogRef = useDialog({ onClose, busy: sending });

  const fail = (msg, field = "form") => { setError(msg); setErrorField(field); };

  const senderLogo = isRecruiter ? fileUrl(senderCompany?.logo_path) : fileUrl(senderProfile?.avatar_path || user?.avatar_path);
  const senderName = isRecruiter ? senderCompany?.name : (user?.name || "Mon profil");

  const skills = asList(request.skills).map(skillName).filter(Boolean);
  const location = [request.city, request.country].filter(Boolean).join(", ");
  const isRemote = Boolean(request.remote);
  const isUrgent = request.urgency === "urgent";
  const startDate = fmtDate(request.start_at);
  const endDate = fmtDate(request.end_at);
  const period = startDate && endDate ? `${startDate} → ${endDate}` : startDate ? `Dès le ${startDate}` : endDate ? `Jusqu'au ${endDate}` : null;
  const hasMin = request.budget_min !== null && request.budget_min !== undefined && request.budget_min !== "";
  const hasMax = request.budget_max !== null && request.budget_max !== undefined && request.budget_max !== "";
  const budget = hasMin && hasMax ? `${fmtNum(request.budget_min)} – ${fmtNum(request.budget_max)} € / jour` : hasMin ? `Dès ${fmtNum(request.budget_min)} € / jour` : hasMax ? `Jusqu'à ${fmtNum(request.budget_max)} € / jour` : null;

  /* ------------------------- Sauvegarde automatique ------------------------ */
  useEffect(() => {
    try {
      if (!message && !conditions) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, JSON.stringify({ message, conditions }));
    } catch { /* stockage indisponible */ }
  }, [message, conditions, draftKey]);

  /* ------------------------- Génération de brouillon ----------------------- */
  const buildDraft = (t) => {
    const title = request.title || "votre demande";
    const top = skills.slice(0, 4).join(", ");
    const when = startDate ? ` dès le ${startDate}` : "";
    const where = isRemote ? " (télétravail possible)" : location ? ` à ${location}` : "";
    const me = user?.name || "";

    if (isRecruiter) {
      if (t === "direct") return `Bonjour,\n\n${senderName} peut répondre à « ${title} »${top ? ` (${top})` : ""}. Démarrage possible${when || " immédiatement"}${where}.\n\nPouvons-nous planifier un échange rapide ?\n\n${senderName}`;
      if (t === "warm") return `Bonjour,\n\nVotre besoin « ${title} » a retenu toute notre attention et nous serions ravis de collaborer avec vous.${top ? ` Notre équipe maîtrise ${top}.` : ""}\n\nNous pouvons démarrer${when || " rapidement"}${where} et nous adapter à vos contraintes.\n\nBien cordialement,\n${senderName}`;
      return `Bonjour,\n\n${senderName} souhaite répondre à votre besoin « ${title} ».${top ? ` Nous disposons de compétences en ${top}.` : ""}\n\nNous sommes en mesure de démarrer${when || " rapidement"}${where}. Nous restons à votre disposition pour préciser les modalités.\n\nCordialement,\n${senderName}`;
    }
    if (t === "direct") return `Bonjour,\n\nJe postule à « ${title} ».${top ? ` Mes compétences : ${top}.` : ""} Disponible${when || " immédiatement"}${where}.\n\nJe reste joignable pour un entretien.\n\n${me}`;
    if (t === "warm") return `Bonjour,\n\nVotre demande « ${title} » m'a immédiatement motivé(e) et je serais heureux(se) de contribuer à votre projet.${top ? ` Je travaille notamment avec ${top}.` : ""}\n\nJe peux commencer${when || " rapidement"}${where}. Merci beaucoup pour l'attention portée à ma candidature !\n\nBien cordialement,\n${me}`;
    return `Bonjour,\n\nJe me permets de vous proposer ma candidature pour « ${title} ».${top ? ` Mon profil couvre notamment : ${top}.` : ""}\n\nJe suis disponible${when || " rapidement"}${where} et reste à votre disposition pour un entretien.\n\nCordialement,\n${me}`;
  };

  const generate = (t = tone) => { setTone(t); setMessage(buildDraft(t)); setError(null); };
  const appendSentence = (s) => setMessage((m) => (m.trim() ? `${m.trimEnd()}\n${s}` : s));
  const appendCondition = (s) => setConditions((c) => (c.includes(s) ? c : c.trim() ? `${c.trimEnd()}\n${s}` : s));
  const clearDraft = () => { setMessage(""); setConditions(""); setCvFile(null); setError(null); };

  const talentChips = ["Disponible immédiatement.", "À l'aise en télétravail.", "Disponible pour un entretien cette semaine.", "Références disponibles sur demande."];
  const conditionChips = ["Durée : 3 mois renouvelable", "Télétravail possible", "Démarrage immédiat", "Facturation mensuelle"];

  /* ------------------------------ Qualité lettre --------------------------- */
  const len = message.trim().length;
  const quality = Math.min(100, Math.round((len / 350) * 100));
  const qualityLabel = len < 20 ? "Trop court" : len < 120 ? "À étoffer" : len < 350 ? "Bien" : "Excellent";
  const qualityTone = len < 20 ? "rose" : len < 120 ? "amber" : "teal";

  const checklist = [
    { ok: len >= 20, label: "Lettre d'accompagnement rédigée" },
    ...(!isRecruiter ? [
      { ok: Boolean(senderProfile?.id), label: "Profil professionnel renseigné" },
      { ok: Boolean(cvFile), label: "CV joint (facultatif)", optional: true },
    ] : [{ ok: Boolean(conditions.trim()), label: "Conditions précisées (facultatif)", optional: true }]),
  ];

  const pickFile = (file) => {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) { fail("Format accepté : PDF, DOC ou DOCX.", "cv"); return; }
    if (file.size > MAX_CV) { fail("Le CV ne doit pas dépasser 5 Mo.", "cv"); return; }
    setError(null);
    setCvFile(file);
  };

  /* --------------------------------- Envoi -------------------------------- */
  const submit = async (e) => {
    e?.preventDefault();
    if (sending) return;
    if (message.trim().length < 20) {
      fail("La lettre d'accompagnement doit contenir au moins 20 caractères.", "message");
      return;
    }

    setSending(true);
    setError(null);

    try {
      if (isRecruiter) {
        await api.post("/proposals/recruiter-apply", {
          resource_request_id: requestId,
          proposed_by_company_id: senderCompany.id,
          message,
          conditions: conditions || null,
          status: "sent",
        });
      } else {
        const profileId = senderProfile?.id;
        if (!profileId) {
          fail("Complétez d'abord votre profil professionnel avant de postuler.");
          return;
        }
        const formData = new FormData();
        formData.append("resource_request_id", requestId);
        formData.append("professional_profile_id", profileId);
        formData.append("status", "sent");
        formData.append("message", message);
        if (conditions) formData.append("conditions", conditions);
        if (cvFile) formData.append("cv", cvFile);
        await api.post("/proposals", formData, { headers: { "Content-Type": "multipart/form-data" } });
      }

      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      onSuccess();
    } catch (err) {
      const errors = err.response?.data?.errors;
      fail(errors ? Object.values(errors).flat().join(" · ") : err.response?.data?.message || "Impossible d'envoyer la proposition.");
    } finally {
      setSending(false);
    }
  };

  const requestTitle = request.title || "Demande de ressource";

  return (
    <div className={cx(FONT, "fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-5")}>
      <RequestStyle />
      <button type="button" aria-label="Fermer" onClick={() => !sending && onClose()} className={cx("rq-fade absolute inset-0 h-full w-full cursor-default", BACKDROP)} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-title"
        tabIndex={-1}
        className={cx("rq-pop relative z-10 flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[30px] outline-none sm:rounded-[30px]", PANEL)}
      >
        <ModalHeader
          eyebrow={isRecruiter ? "Proposer une offre" : "Candidature"}
          title={requestTitle}
          titleId="apply-title"
          onClose={onClose}
          closeDisabled={sending}
        >
          <div className="flex flex-wrap items-center gap-2">
            <GlassBadge label={isUrgent ? "Urgent" : "Ouverte"} tone={isUrgent ? "rose" : "live"} />
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pl-1 pr-3 text-xs font-bold text-[#0B3445] ring-1 ring-white/90 dark:bg-white/10 dark:text-white dark:ring-white/10">
              <Avatar src={senderLogo} name={senderName} size={24} round="rounded-full" fit="contain" icon={isRecruiter ? Building2 : UserRound} />
              {isRecruiter ? "Au nom de " : "Postuler en tant que "}{senderName}
            </span>
            {location && <MetaPill icon={MapPin}>{location}</MetaPill>}
            {isRemote && <MetaPill icon={Wifi}>Télétravail</MetaPill>}
          </div>
        </ModalHeader>

        <form
          onSubmit={submit}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit(e); }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
              {/* ============ COLONNE FORMULAIRE ============ */}
              <div className="min-w-0 space-y-6">
                {restored && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#16B8B1]/10 px-4 py-3 text-xs font-bold text-[#0F9691] ring-1 ring-[#16B8B1]/20 dark:text-[#5EE0DA]">
                    <span>Votre brouillon précédent a été restauré automatiquement.</span>
                    <button type="button" onClick={clearDraft} className="inline-flex items-center gap-1 underline underline-offset-4">
                      <RotateCcw size={12} />Repartir de zéro
                    </button>
                  </div>
                )}

                {/* Lettre */}
                <section>
                  <div className={LABEL}>
                    <label htmlFor="message">Lettre d'accompagnement <span className="text-rose-500">*</span></label>
                    <span className={cx("text-[10px] font-semibold", MUTED)}>Ctrl + Entrée pour envoyer</span>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => generate()} className={cx(BTN_SECONDARY, "min-h-8 rounded-full px-3.5 py-1.5 text-[11px]")}>
                      <Wand2 size={12} className="text-[#16B8B1]" /> Générer un brouillon
                    </button>
                    <div role="radiogroup" aria-label="Ton du message" className="flex rounded-full bg-white/60 p-0.5 ring-1 ring-white/90 dark:bg-white/10 dark:ring-white/10">
                      {TONES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={tone === t.id}
                          onClick={() => setTone(t.id)}
                          className={cx(
                            "rounded-full px-3 py-1 text-[11px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]",
                            tone === t.id ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-sm" : "text-[#0B3445]/60 hover:text-[#0F9691] dark:text-slate-300"
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    id="message"
                    data-autofocus
                    rows={8}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    aria-invalid={errorField === "message" && !!error}
                    placeholder="Présentez vos motivations, ce que vous pouvez apporter…"
                    className={cx(FIELD, "resize-y leading-6", errorField === "message" && error && "!ring-2 !ring-rose-300")}
                  />
                  {errorField === "message" && <FieldError>{error}</FieldError>}

                  <div className="mt-3">
                    <ProgressBlock label={`${message.length} caractères · 20 minimum`} hint={qualityLabel} value={quality} tone={qualityTone} />
                  </div>

                  {!isRecruiter && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {talentChips.map((c) => <button key={c} type="button" onClick={() => appendSentence(c)} className={CHIP}>+ {c.replace(/\.$/, "")}</button>)}
                    </div>
                  )}
                </section>

                {/* Conditions (entreprise) */}
                {isRecruiter && (
                  <section>
                    <div className={LABEL}>
                      <label htmlFor="conditions">Conditions de l'offre <span className={cx("font-medium", MUTED)}>(facultatif)</span></label>
                    </div>
                    <textarea id="conditions" rows={3} value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="Durée, rémunération, lieu, horaires…" className={cx(FIELD, "resize-y leading-6")} />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {conditionChips.map((c) => <button key={c} type="button" onClick={() => appendCondition(c)} className={CHIP}>+ {c}</button>)}
                    </div>
                  </section>
                )}

                {/* CV (talent) */}
                {!isRecruiter && (
                  <section>
                    <div className={LABEL}><span>Curriculum vitæ <span className={cx("font-medium", MUTED)}>(facultatif)</span></span></div>
                    <label
                      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                      className={cx(
                        "flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition focus-within:ring-4 focus-within:ring-[#16B8B1]/25",
                        dragging ? "border-[#16B8B1] bg-[#16B8B1]/10" : "border-[#16B8B1]/35 bg-white/50 hover:border-[#16B8B1] hover:bg-white/80 dark:bg-white/5",
                        errorField === "cv" && error && "!border-rose-300"
                      )}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
                        {cvFile ? <FileText size={18} /> : <UploadCloud size={18} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cx("block break-words text-sm font-extrabold", INK)}>{cvFile ? cvFile.name : "Glissez votre CV ici ou parcourez"}</span>
                        <span className={cx("mt-0.5 block text-xs font-medium", MUTED)}>{cvFile ? `${(cvFile.size / 1024).toFixed(0)} Ko` : "PDF, DOC ou DOCX · 5 Mo maximum"}</span>
                      </span>
                      {cvFile && (
                        <button type="button" aria-label="Retirer le CV" onClick={(e) => { e.preventDefault(); setCvFile(null); }} className="rounded-full p-1.5 text-slate-400 transition hover:bg-white hover:text-rose-500">
                          <X size={14} />
                        </button>
                      )}
                      <input type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0] || null)} />
                    </label>
                    {errorField === "cv" && <FieldError>{error}</FieldError>}
                  </section>
                )}
              </div>

              {/* ============ COLONNE RÉCAPITULATIF ============ */}
              <aside className="min-w-0 space-y-4 lg:sticky lg:top-0 lg:self-start">
                {(budget || period || skills.length > 0) && (
                  <section className={cx(CARD, "p-4")}>
                    <h3 className={cx("mb-3 flex items-center gap-2 text-[13px] font-extrabold", INK)}>
                      <Layers size={14} className="text-[#16B8B1]" /> La demande en bref
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {budget && <MetaPill icon={Banknote} tone="amber">{budget}</MetaPill>}
                      {period && <MetaPill icon={CalendarDays}>{period}</MetaPill>}
                    </div>
                    {skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {skills.slice(0, 8).map((s) => (
                          <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F9691] dark:bg-[#16B8B1]/15 dark:text-[#5EE0DA]">{s}</span>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                <section className={cx(CARD, "p-4")}>
                  <h3 className={cx("mb-3 flex items-center gap-2 text-[13px] font-extrabold", INK)}>
                    <ListChecks size={14} className="text-[#16B8B1]" /> Avant d'envoyer
                  </h3>
                  <ul className="space-y-2">
                    {checklist.map((item) => (
                      <li key={item.label} className={cx(INSET, "flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold", SUB)}>
                        <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                          item.ok ? "bg-[#16B8B1] text-[#0B1F33]" : item.optional ? "bg-[#0B3445]/10 text-[#0B3445]/35" : "bg-amber-100 text-amber-600")}>
                          {item.ok ? <Check size={12} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                        </span>
                        {item.label}
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
            </div>
          </div>

          {/* ------------------------------ PIED -------------------------------- */}
          <div className="shrink-0 border-t border-[#0B3445]/[0.07] bg-white/60 px-5 py-4 backdrop-blur-xl sm:px-7 dark:border-white/10 dark:bg-white/[0.03]">
            {errorField === "form" && error && (
              <div role="alert" className="mb-3 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-bold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={clearDraft} disabled={sending} className={BTN_QUIET}>Effacer le brouillon</button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button type="button" onClick={onClose} disabled={sending} className={BTN_SECONDARY}>Annuler</button>
                <button type="submit" disabled={sending || message.trim().length < 20} className={cx(BTN_PRIMARY, "px-6")}>
                  {sending ? (
                    <><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B1F33]/30 border-t-[#0B1F33]" />Envoi…</>
                  ) : (
                    <>Envoyer ma proposition <Send size={15} /></>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
