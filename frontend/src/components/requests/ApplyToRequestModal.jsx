import React, { useEffect, useState } from "react";
import {
  X, Building2, AlertCircle, Send, FileText, UserRound, Wand2, MapPin, Wifi,
  CalendarDays, Banknote, Check, UploadCloud, RotateCcw,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { JAKARTA, JakartaStyle, GlassBadge, MetaPill, ProgressBlock } from "../explorer/CardKit";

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
  const [tone, setTone] = useState("pro");
  const [dragging, setDragging] = useState(false);
  const [restored] = useState(() => Boolean(readDraft(draftKey)?.message));

  const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  const fileUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`);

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

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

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
    if (!/\.(pdf|docx?)$/i.test(file.name)) { setError("Format accepté : PDF, DOC ou DOCX."); return; }
    if (file.size > MAX_CV) { setError("Le CV ne doit pas dépasser 5 Mo."); return; }
    setError(null);
    setCvFile(file);
  };

  /* --------------------------------- Envoi -------------------------------- */
  const submit = async (e) => {
    e?.preventDefault();
    if (message.trim().length < 20) {
      setError("La lettre d'accompagnement doit contenir au moins 20 caractères.");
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
          setError("Complétez d'abord votre profil professionnel avant de postuler.");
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
      setError(errors ? Object.values(errors).flat().join(" · ") : err.response?.data?.message || "Impossible d'envoyer la proposition.");
    } finally {
      setSending(false);
    }
  };

  const inputClass = "w-full rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0B1F33] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#112A3A]";
  const labelClass = "mb-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200";
  const chipClass = "rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:bg-white/5 dark:text-slate-300";

  return (
    <div className={`${JAKARTA} fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6`} role="dialog" aria-modal="true">
      <JakartaStyle />
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 bg-[#0B1F33]/60 backdrop-blur-md dark:bg-black/80" />

      <div className="tsc-in relative z-10 flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_100px_rgba(6,20,31,0.4)] dark:border-white/10 dark:bg-[#112A3A]">

        {/* ------------------------------ EN-TÊTE ------------------------------ */}
        <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0B2235] via-[#0E3D4F] to-[#0F8F8A] px-5 pb-6 pt-6 text-white sm:px-7">
          <div className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "20px 20px" }} />

          <button type="button" onClick={onClose} aria-label="Fermer" className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/20 backdrop-blur-md transition hover:rotate-90 hover:bg-white/25">
            <X size={17} />
          </button>

          <div className="relative pr-10">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7FE8E1]">{isRecruiter ? "Proposer une offre" : "Proposition de candidature"}</p>
              <GlassBadge label={isUrgent ? "Urgent" : "Ouverte"} tone={isUrgent ? "rose" : "live"} />
            </div>
            <h2 className="mt-2 text-xl font-extrabold leading-snug tracking-tight sm:text-2xl">{request.title || "Demande de ressource"}</h2>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/12 py-1.5 pl-1.5 pr-3 text-xs font-semibold ring-1 ring-white/20 backdrop-blur-md">
                {senderLogo ? (
                  <img src={senderLogo} alt={senderName} className="h-6 w-6 rounded-full bg-white object-contain p-0.5" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">{isRecruiter ? <Building2 size={12} /> : <UserRound size={12} />}</span>
                )}
                {senderName}
              </span>
              {location && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/10"><MapPin size={12} />{location}</span>}
              {isRemote && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/10"><Wifi size={12} />Télétravail</span>}
            </div>
          </div>
        </header>

        {/* ------------------------------ FORMULAIRE --------------------------- */}
        <form
          onSubmit={submit}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit(e); }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
            {/* Résumé de la demande */}
            {(budget || period || skills.length > 0) && (
              <div className="rounded-2xl bg-[#F4F7FB] p-4 dark:bg-white/5">
                <div className="flex flex-wrap gap-2">
                  {budget && <MetaPill icon={Banknote} tone="amber">{budget}</MetaPill>}
                  {period && <MetaPill icon={CalendarDays}>{period}</MetaPill>}
                </div>
                {skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                    {skills.slice(0, 8).map((s) => <span key={s} className="text-[12.5px] font-semibold text-[#0F9691] dark:text-[#16B8B1]">{s}</span>)}
                  </div>
                )}
              </div>
            )}

            {restored && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800 dark:bg-teal-500/10 dark:text-teal-200">
                <span>Votre brouillon précédent a été restauré automatiquement.</span>
                <button type="button" onClick={clearDraft} className="inline-flex items-center gap-1 font-bold underline underline-offset-4"><RotateCcw size={12} />Repartir de zéro</button>
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Lettre */}
            <div>
              <div className={labelClass}>
                <label htmlFor="message">Lettre d'accompagnement</label>
                <span className="text-[10px] font-medium text-slate-400">Ctrl + Entrée pour envoyer</span>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => generate()} className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F33] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#0F9691] dark:bg-[#16B8B1] dark:text-[#0B1F33]">
                  <Wand2 size={12} /> Générer un brouillon
                </button>
                <div className="flex rounded-full bg-slate-100 p-0.5 dark:bg-white/10">
                  {TONES.map((t) => (
                    <button key={t.id} type="button" onClick={() => setTone(t.id)} className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${tone === t.id ? "bg-white text-[#0B1F33] shadow-sm dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-slate-500 dark:text-slate-300"}`}>{t.label}</button>
                  ))}
                </div>
              </div>

              <textarea
                id="message" rows={7} required value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Présentez vos motivations, ce que vous pouvez apporter…"
                className={`${inputClass} resize-y leading-6`}
              />
              <div className="mt-3">
                <ProgressBlock label={`${message.length} caractères · 20 minimum`} hint={qualityLabel} value={quality} tone={qualityTone} />
              </div>

              {!isRecruiter && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {talentChips.map((c) => <button key={c} type="button" onClick={() => appendSentence(c)} className={chipClass}>+ {c.replace(/\.$/, "")}</button>)}
                </div>
              )}
            </div>

            {/* Conditions (entreprise) */}
            {isRecruiter && (
              <div>
                <div className={labelClass}><label htmlFor="conditions">Conditions de l'offre <span className="font-medium text-slate-400">(facultatif)</span></label></div>
                <textarea id="conditions" rows={3} value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="Durée, rémunération, lieu, horaires…" className={`${inputClass} resize-y leading-6`} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {conditionChips.map((c) => <button key={c} type="button" onClick={() => appendCondition(c)} className={chipClass}>+ {c}</button>)}
                </div>
              </div>
            )}

            {/* CV (talent) */}
            {!isRecruiter && (
              <div>
                <div className={labelClass}><span>Curriculum vitæ <span className="font-medium text-slate-400">(facultatif)</span></span></div>
                <label
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                  className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition ${dragging ? "border-[#16B8B1] bg-[#16B8B1]/10" : "border-slate-300 bg-slate-50/60 hover:border-[#16B8B1] dark:border-white/10 dark:bg-[#0B1F33]"}`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#0F9691] shadow-sm dark:bg-white/10 dark:text-[#16B8B1]">
                    {cvFile ? <FileText size={18} /> : <UploadCloud size={18} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold text-slate-700 dark:text-white">{cvFile ? cvFile.name : "Glissez votre CV ici ou parcourez"}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{cvFile ? `${(cvFile.size / 1024).toFixed(0)} Ko` : "PDF, DOC ou DOCX · 5 Mo maximum"}</span>
                  </span>
                  {cvFile && <button type="button" onClick={(e) => { e.preventDefault(); setCvFile(null); }} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"><X size={14} /></button>}
                  <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => pickFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            )}

            {/* Checklist */}
            <ul className="grid gap-2 sm:grid-cols-2">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 rounded-xl bg-[#F4F7FB] px-3 py-2.5 text-xs font-medium text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${item.ok ? "bg-[#16B8B1] text-[#0B1F33]" : item.optional ? "bg-slate-200 text-slate-400 dark:bg-white/10" : "bg-amber-100 text-amber-600"}`}>
                    {item.ok ? <Check size={12} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                  </span>
                  {item.label}
                </li>
              ))}
            </ul>
          </div>

          {/* ------------------------------ PIED -------------------------------- */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <button type="button" onClick={clearDraft} className="text-xs font-semibold text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200">Effacer le brouillon</button>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button type="button" onClick={onClose} disabled={sending} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/5">Annuler</button>
              <button type="submit" disabled={sending || message.trim().length < 20} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-6 py-3 text-sm font-bold text-[#0B1F33] shadow-[0_8px_20px_rgba(22,184,177,0.25)] transition hover:-translate-y-0.5 hover:bg-[#0F9691] hover:text-white disabled:translate-y-0 disabled:opacity-50">
                {sending ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B1F33]/30 border-t-[#0B1F33]" />Envoi…</> : <>Envoyer ma proposition <Send size={15} /></>}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}