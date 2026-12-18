/* Emplacement : src/pages/university/PublishResourceModal.jsx
 * Publication en 2 étapes, sans zone vide ni défilement inutile :
 *   Étape 1 · on choisit les étudiants (grille de cartes avec photos)
 *   Étape 2 · on complète l'annonce (formulaire à gauche, aperçu en direct à droite)
 * Même logique métier et mêmes appels API qu'avant.
 *
 * Props facultatives : university (logo + nom dans l'aperçu), onManageStudents (si aucun étudiant vérifié). */

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarClock, Check, CheckCircle2, Clock, ExternalLink,
  FolderOpen, Globe2, GraduationCap, Megaphone, Rocket, Search, Send, ShieldCheck, Sparkles, Target,
  UserPlus, Users, X, Zap,
} from "lucide-react";
import api from "../../services/api";
import { Btn, FullScreenSuccess, Input, LABELS, Modal, Select, Textarea, cx, errMsg, useFetch, useToast } from "./ui";

/* ------------------------------------------------------------------ */
/*  Constantes & utilitaires                                           */
/* ------------------------------------------------------------------ */
const TYPES = ["stage", "alternance", "premier_emploi", "mission"];

const TYPE_META = {
  stage: { icon: GraduationCap, duration: 3, text: "un stage", tile: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]", bar: "from-[#9CCBFF] to-[#4F9BF0]", glow: "shadow-[0_12px_22px_-10px_rgba(79,155,240,0.8)]" },
  alternance: { icon: CalendarClock, duration: 12, text: "une alternance", tile: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]", bar: "from-[#CFC6FF] to-[#8B7CF0]", glow: "shadow-[0_12px_22px_-10px_rgba(139,124,240,0.8)]" },
  premier_emploi: { icon: Rocket, duration: "", text: "un premier emploi", tile: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]", bar: "from-[#7CF0E8] to-[#16B8B1]", glow: "shadow-[0_12px_22px_-10px_rgba(22,184,177,0.85)]" },
  mission: { icon: Target, duration: 2, text: "une mission", tile: "from-[#FFD479] to-[#F5A524] text-[#5A3500]", bar: "from-[#FFD479] to-[#F5A524]", glow: "shadow-[0_12px_22px_-10px_rgba(245,165,36,0.8)]" },
};

/* Adaptez ici l'URL publique d'un portfolio si votre route est différente */
const portfolioUrl = (slug) => `/portfolio/${slug}`;

const iso = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");
const fmtShort = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
const norm = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const skillName = (x) => (typeof x === "string" ? x : x?.name || x?.label || "");
const studentSkills = (s) => [...(s.skills || []), ...(s.skill_names || [])].map(skillName).filter(Boolean);
const progOf = (s) => s.program?.name || "Sans filière";
const uniq = (arr) => [...new Set(arr)];
const avatarOf = (s) =>
  s.avatar_url ||
  s.user?.professional_profile?.avatar_path ||
  s.user?.professionalProfile?.avatar_path ||
  s.avatar_path ||
  s.user?.avatar_path ||
  s.photo_path ||
  null;

const EMPTY_TOUCHED = {};

/* ---------- Photo robuste : essaie plusieurs URL puis retombe sur les initiales ---------- */
const apiOrigin = (() => {
  try { const b = api?.defaults?.baseURL || ""; return /^https?:/.test(b) ? new URL(b).origin : ""; } catch { return ""; }
})();

const photoCandidates = (p) => {
  if (!p) return [];
  if (/^(https?:|data:|blob:)/.test(p)) return [p];
  const clean = String(p).replace(/^\/+/, "").replace(/^storage\//, "");
  return uniq([apiOrigin && `${apiOrigin}/storage/${clean}`, `/storage/${clean}`].filter(Boolean));
};

function Photo({ name, src, size = 40, round = "rounded-full", className = "" }) {
  const list = useMemo(() => photoCandidates(src), [src]);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [src]);
  const initials = (name || "?").split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const style = { width: size, height: size };
  if (!list.length || i >= list.length) {
    return (
      <span style={{ ...style, fontSize: Math.max(10, size / 3) }}
        className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] font-extrabold text-[#06303A]", round, className)}>
        {initials}
      </span>
    );
  }
  return <img src={list[i]} alt={name || ""} style={style} onError={() => setI((n) => n + 1)} className={cx("shrink-0 bg-white object-cover", round, className)} />;
}

/** Génère automatiquement titre, description et compétences à partir de la sélection. */
function buildAuto({ type, list, progSkills, wanted, duration, avail }) {
  const n = list.length;
  const dur = duration ? Number(duration) : "";
  const base = { duration: duration ?? "", avail };

  if (n === 0) return { ...base, title: "", description: "", skills: wanted.slice(0, 10) };

  const progCount = {};
  const levels = new Set();
  const freq = {};
  list.forEach((s) => {
    const p = progOf(s);
    progCount[p] = (progCount[p] || 0) + 1;
    if (s.level) levels.add(s.level);
    uniq([...studentSkills(s), ...(progSkills[norm(p)] || [])]).forEach((k) => { freq[k] = (freq[k] || 0) + 1; });
  });

  const names = Object.keys(progCount);
  const progLabel = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} et ${names[1]}` : "plusieurs filières";
  const lvl = levels.size === 1 ? ` (${[...levels][0]})` : "";
  const who = type === "premier_emploi" ? (n > 1 ? "jeunes diplômés" : "jeune diplômé") : n > 1 ? "étudiants" : "étudiant";

  const skills = uniq([...wanted, ...Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k]) => k)]).slice(0, 10);

  const typeWord = { stage: "Stage", alternance: "Alternance", premier_emploi: "Premier emploi", mission: "Mission" }[type];
  const title = `${typeWord}${dur && type !== "premier_emploi" ? ` de ${dur} mois` : ""} · ${progLabel}${lvl}${n > 1 ? ` · ${n} ${who}` : ""}`;

  const withPortfolio = list.filter((s) => s.portfolio_slug).length;

  const parts = [
    `Partage de ressource : ${n} ${who} ${n > 1 ? "disponibles" : "disponible"} en ${progLabel}${lvl}.`,
    skills.length ? `Compétences principales : ${skills.slice(0, 6).join(", ")}.` : "",
    avail ? `Disponible${n > 1 ? "s" : ""} à partir du ${fmtDate(avail)}${dur && type !== "premier_emploi" ? ` pour ${TYPE_META[type].text} de ${dur} mois` : type === "premier_emploi" ? " pour un premier emploi" : ""}.` : "",
    withPortfolio ? `${withPortfolio > 1 ? "Leurs portfolios sont joints" : "Son portfolio est joint"} à cette proposition.` : "",
    "Tous les profils ont été vérifiés par l'établissement.",
  ];

  return { ...base, title, description: parts.filter(Boolean).join(" "), skills };
}

/* ------------------------------------------------------------------ */
/*  Petits composants                                                  */
/* ------------------------------------------------------------------ */
function Stepper({ step, count }) {
  const items = [["Étudiants", count > 0 ? `${count} choisi${count > 1 ? "s" : ""}` : "À sélectionner"], ["Annonce", "Détails et aperçu"]];
  return (
    <ol className="mb-5 flex items-center gap-3">
      {items.map(([label, hint], i) => {
        const n = i + 1;
        const active = step === n;
        const done = step > n;
        return (
          <React.Fragment key={label}>
            {i > 0 && <span className={cx("h-0.5 flex-1 rounded-full", step > 1 ? "bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1]" : "bg-[#0B3445]/10")} />}
            <li className="flex items-center gap-2.5">
              <span className={cx("flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-extrabold transition",
                done || active ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_8px_16px_-8px_rgba(22,184,177,0.9)]" : "bg-[#0B3445]/[0.07] text-[#0B3445]/45")}>
                {done ? <Check size={14} strokeWidth={3} /> : n}
              </span>
              <span className="leading-tight">
                <span className={cx("block text-[13px] font-extrabold", active || done ? "text-[#0B3445] dark:text-white" : "text-[#0B3445]/45")}>{label}</span>
                <span className="block text-[11px] font-medium text-[#0B3445]/45">{hint}</span>
              </span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
}

function Pill({ ok, children }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1",
      ok ? "bg-[#16B8B1]/12 text-[#0B6F6B] ring-[#16B8B1]/25" : "bg-white/70 text-[#0B3445]/50 ring-white")}>
      {ok ? <CheckCircle2 size={12} /> : <span className="h-3 w-3 rounded-full border-2 border-dashed border-[#0B3445]/25" />}
      {children}
    </span>
  );
}

const Block = ({ title, hint, children, className }) => (
  <div className={cx("rounded-[22px] bg-white/60 p-4 ring-1 ring-white dark:bg-white/[0.04] dark:ring-white/10", className)}>
    <p className="text-[13px] font-extrabold text-[#0B3445] dark:text-white">{title}</p>
    {hint && <p className="mt-0.5 text-[11.5px] font-medium text-[#0B3445]/50">{hint}</p>}
    <div className="mt-3">{children}</div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Composant                                                          */
/* ------------------------------------------------------------------ */
export default function PublishResourceModal({ open, onClose, preset, onPublished, university, onManageStudents }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({
    type: "stage", title: "", description: "", skills: [],
    available_from: "", duration_months: "", deadline: "", target_company_id: "",
  });
  const [touched, setTouched] = useState(EMPTY_TOUCHED);
  const [audience, setAudience] = useState("all"); // all | one
  const [skillInput, setSkillInput] = useState("");
  const [picked, setPicked] = useState({});
  const [search, setSearch] = useState("");
  const [progFilter, setProgFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [toast, notify] = useToast();

  const { data: students, loading, error: studentsError } = useFetch(open ? "/university/students" : null, { verification_status: "verified", per_page: 100, exclude_published: 1 });
  const { data: acad } = useFetch(open ? "/university/academic" : null);
  const { data: partners } = useFetch(open ? "/university/partnerships" : null, { status: "active" });

  const defaults = useMemo(() => ({ avail: inDays(30), deadline: inDays(15) }), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const wanted = useMemo(() => (preset?.skills || []).map(skillName).filter(Boolean), [preset]);

  /* ---------- Ouverture : remise à zéro ---------- */
  useEffect(() => {
    if (!open) return;
    const p = preset || {};
    setStep(1);
    setF({
      type: p.type || "stage",
      title: p.title || "",
      description: p.description || "",
      skills: wanted,
      available_from: defaults.avail,
      duration_months: TYPE_META[p.type || "stage"].duration,
      deadline: defaults.deadline,
      target_company_id: p.target_company_id || "",
    });
    setTouched({ title: !!p.title, description: !!p.description });
    setAudience(p.target_company_id ? "one" : "all");
    setPicked({});
    setSearch("");
    setProgFilter("");
    setSkillInput("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* ---------- Données dérivées ---------- */
  const allRows = students?.data || [];
  const activePartners = (partners?.partnerships || []).filter((p) => p.status === "active");

  const progSkills = useMemo(() => {
    const map = {};
    (acad?.programs || []).forEach((p) => { map[norm(p.name)] = (p.skills || []).map(skillName).filter(Boolean); });
    return map;
  }, [acad]);

  const matchOf = useMemo(() => {
    const w = wanted.map(norm);
    return (s) => {
      if (!w.length) return 0;
      const have = [...studentSkills(s), ...(progSkills[norm(progOf(s))] || [])].map(norm);
      const hit = w.filter((x) => have.some((h) => h === x || h.includes(x) || x.includes(h))).length;
      return Math.round((hit / w.length) * 100);
    };
  }, [wanted, progSkills]);

  const rows = useMemo(() => {
    const q = norm(search);
    return allRows
      .filter((s) => (!progFilter || progOf(s) === progFilter) && (!q || norm(`${s.full_name} ${progOf(s)} ${s.level || ""}`).includes(q)))
      .map((s) => ({ s, match: matchOf(s) }))
      .sort((a, b) => b.match - a.match);
  }, [allRows, search, progFilter, matchOf]);

  const groups = useMemo(() => {
    const m = {};
    allRows.forEach((s) => { const k = progOf(s); (m[k] = m[k] || []).push(s); });
    return Object.entries(m).map(([name, list]) => ({ name, list })).sort((a, b) => b.list.length - a.list.length).slice(0, 6);
  }, [allRows]);

  const pickedList = useMemo(() => Object.values(picked), [picked]);
  const pickedKey = pickedList.map((s) => `${s.id}:${s.portfolio_slug || ""}`).join(",");
  const withPortfolio = pickedList.filter((s) => s.portfolio_slug);

  /* ---------- Remplissage automatique ---------- */
  const effDuration = touched.duration_months ? f.duration_months : TYPE_META[f.type].duration;
  const effAvail = touched.available_from ? f.available_from : defaults.avail;

  const auto = useMemo(
    () => buildAuto({ type: f.type, list: pickedList, progSkills, wanted, duration: effDuration, avail: effAvail }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pickedKey, f.type, progSkills, wanted, effDuration, effAvail]
  );

  useEffect(() => {
    if (!open) return;
    setF((cur) => ({
      ...cur,
      title: touched.title ? cur.title : auto.title,
      description: touched.description ? cur.description : auto.description,
      skills: touched.skills ? cur.skills : auto.skills,
      duration_months: touched.duration_months ? cur.duration_months : auto.duration,
      available_from: touched.available_from ? cur.available_from : auto.avail,
      deadline: touched.deadline ? cur.deadline : defaults.deadline,
    }));
  }, [auto, touched, open, defaults]);

  const edit = (field, value) => {
    setF((s) => ({ ...s, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  /* ---------- Sélection ---------- */
  const toggle = (s) => setPicked((p) => { const n = { ...p }; if (n[s.id]) delete n[s.id]; else n[s.id] = s; return n; });
  const visible = rows.map((r) => r.s);
  const allOn = visible.length > 0 && visible.every((s) => picked[s.id]);
  const toggleAll = () => setPicked((p) => { const n = { ...p }; visible.forEach((s) => { if (allOn) delete n[s.id]; else n[s.id] = s; }); return n; });

  const toggleGroup = (list) => setPicked((p) => {
    const n = { ...p };
    const full = list.every((s) => n[s.id]);
    list.forEach((s) => { if (full) delete n[s.id]; else n[s.id] = s; });
    return n;
  });

  const pickBest = () => {
    const scored = allRows.map((s) => ({ s, m: matchOf(s) })).sort((a, b) => b.m - a.m);
    const good = scored.filter((x) => x.m >= 50);
    const chosen = (good.length ? good : scored.slice(0, 5)).filter((x) => x.m > 0);
    setPicked(Object.fromEntries(chosen.map((x) => [x.s.id, x.s])));
  };

  /* ---------- Compétences ---------- */
  const suggestions = useMemo(() => {
    const all = Object.values(progSkills).flat();
    return uniq(all).filter((s) => !f.skills.includes(s)).slice(0, 8);
  }, [progSkills, f.skills]);

  const addSkill = (v) => {
    const t = v.trim().replace(/,$/, "");
    if (t && !f.skills.includes(t) && f.skills.length < 20) edit("skills", [...f.skills, t]);
    setSkillInput("");
  };

  /* ---------- Aperçu ---------- */
  const breakdown = useMemo(() => {
    const m = {};
    pickedList.forEach((s) => { const k = progOf(s); m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [pickedList]);

  const meta = TYPE_META[f.type];
  const TypeIcon = meta.icon;
  const recipient =
    preset?.target_company_id ? preset.target_company_name || "l'entreprise demandeuse"
    : audience === "one" && f.target_company_id ? activePartners.find((p) => String(p.company?.id) === String(f.target_company_id))?.company?.name || "1 entreprise"
    : "Toutes les entreprises";

  /* ---------- Envoi ---------- */
  const targetId = preset?.target_company_id || (audience === "one" ? f.target_company_id : "");
  const hasTitle = f.title.trim().length > 2;
  const hasStudents = pickedList.length > 0;
  const hasTarget = audience !== "one" || !!targetId;
  const valid = hasTitle && hasStudents && hasTarget;

  const submit = async (asDraft = false) => {
    setBusy(true);
    try {
      const body = {
        title: f.title, type: f.type, description: f.description || null, skills: f.skills,
        available_from: f.available_from || null, duration_months: f.duration_months || null, deadline: f.deadline || null,
        target_company_id: targetId || null, resource_request_id: preset?.resource_request_id || null,
        student_ids: pickedList.map((s) => s.id),
        as_draft: asDraft,
      };
      const { data } = await api.post("/university/resources", body);
      if (asDraft) { onClose(); onPublished?.(); return; }
      setDone({ count: pickedList.length, notified: data.notified_companies, offerId: data.offer_id, recipient });
      onClose();
    } catch (e) {
      const msg = e?.response?.status === 422
        ? "Un ou plusieurs étudiants sélectionnés sont déjà publiés sur le marché des talents. Désélectionnez-les ou rafraîchissez la liste."
        : errMsg(e);
      notify(msg, "err");
    } finally { setBusy(false); }
  };

  const labelCls = "mb-1.5 block text-[12px] font-bold text-[#0B3445]/60 dark:text-slate-400";
  const programNames = useMemo(() => uniq(allRows.map(progOf)), [allRows]);
  const noVerified = !loading && !studentsError && allRows.length === 0;

  /* ---------- Pied de page selon l'étape ---------- */
  const footer = step === 1 ? (
    <>
      <span className="mr-auto flex min-w-0 items-center gap-3 self-center">
        {pickedList.length > 0 ? (
          <>
            <span className="flex -space-x-2">
              {pickedList.slice(0, 4).map((s) => <span key={s.id} className="rounded-full ring-2 ring-white"><Photo name={s.full_name} src={avatarOf(s)} size={28} /></span>)}
            </span>
            <span className="truncate text-[12.5px] font-bold text-[#0B3445] dark:text-white">
              {pickedList.length} étudiant{pickedList.length > 1 ? "s" : ""} sélectionné{pickedList.length > 1 ? "s" : ""}
              {withPortfolio.length > 0 && <span className="font-semibold text-[#0B3445]/50"> · {withPortfolio.length} portfolio{withPortfolio.length > 1 ? "s" : ""}</span>}
            </span>
          </>
        ) : (
          <span className="text-[12.5px] font-semibold text-[#0B3445]/45">Choisissez au moins un étudiant pour continuer</span>
        )}
      </span>
      <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
      <Btn onClick={() => setStep(2)} disabled={!hasStudents}>Continuer<ArrowRight size={14} className="ml-2" /></Btn>
    </>
  ) : (
    <>
      <Btn variant="ghost" onClick={() => setStep(1)}><ArrowLeft size={14} className="mr-2" />Modifier la sélection</Btn>
      <span className="mr-auto hidden items-center gap-1.5 self-center text-[12px] font-semibold text-[#0B3445]/50 md:flex">
        <Globe2 size={14} className="text-[#16B8B1]" />{recipient}
      </span>
      <Btn variant="soft" onClick={() => submit(true)} disabled={!valid || busy}>Enregistrer en brouillon</Btn>
      <Btn onClick={() => submit(false)} loading={busy} disabled={!valid}><Send size={14} className="mr-2" />Publier la ressource</Btn>
    </>
  );

  return (
    <>
      <Modal open={open} onClose={onClose} size="xl" icon={Megaphone}
        title={step === 1 ? "Publier une ressource" : "Compléter l'annonce"}
        subtitle={step === 1 ? "Choisissez les étudiants vérifiés que vous souhaitez proposer aux entreprises." : "Vérifiez le texte généré, ajustez si besoin et regardez l'aperçu en direct."}
        footer={footer}>
        <Stepper step={step} count={pickedList.length} />

        {/* ===================== ÉTAPE 1 · ÉTUDIANTS ===================== */}
        {step === 1 && (
          <section>
            {noVerified ? (
              <div className="mx-auto max-w-md rounded-[26px] border border-dashed border-[#0B3445]/15 bg-white/50 px-6 py-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_14px_24px_-10px_rgba(22,184,177,0.85)]"><ShieldCheck size={24} /></span>
                <p className="mt-4 text-base font-extrabold text-[#0B3445] dark:text-white">Aucun étudiant vérifié disponible</p>
                <p className="mx-auto mt-1.5 max-w-xs text-[12.5px] font-medium leading-5 text-[#0B3445]/55">
                  Vérifiez vos étudiants pour pouvoir les proposer aux entreprises. Ceux déjà publiés n'apparaissent plus ici.
                </p>
                {onManageStudents && <div className="mt-5"><Btn icon={UserPlus} onClick={onManageStudents}>Gérer mes étudiants</Btn></div>}
              </div>
            ) : (
              <>
                {/* Barre d'outils */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-[220px] flex-1">
                    <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un étudiant, une filière…" className="!pl-9" />
                  </div>
                  {wanted.length > 0 && (
                    <button type="button" onClick={pickBest}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-3.5 py-2.5 text-[12px] font-extrabold text-[#06303A] shadow-[0_12px_22px_-12px_rgba(22,184,177,.9)] transition hover:-translate-y-px">
                      <Sparkles size={13} />Meilleurs profils
                    </button>
                  )}
                  {rows.length > 0 && (
                    <button type="button" onClick={toggleAll} className="rounded-xl bg-white/80 px-3.5 py-2.5 text-[12px] font-extrabold text-[#0F9691] ring-1 ring-white transition hover:bg-white">
                      {allOn ? "Tout désélectionner" : "Tout sélectionner"}
                    </button>
                  )}
                </div>

                {/* Filières : filtre + sélection de toute une filière */}
                {programNames.length > 1 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#0B3445]/50"><Zap size={12} className="text-[#16B8B1]" />Filière</span>
                    {["", ...programNames].map((p) => (
                      <button key={p || "all"} type="button" onClick={() => setProgFilter(p)}
                        className={cx("rounded-full px-3 py-1 text-[11.5px] font-bold transition",
                          progFilter === p ? "bg-[#16B8B1]/15 text-[#0B6F6B] ring-1 ring-[#16B8B1]" : "bg-white/80 text-[#0B3445]/60 ring-1 ring-white hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-300 dark:ring-white/10")}>
                        {p || "Toutes"}
                      </button>
                    ))}
                    {groups.length > 0 && <span className="mx-1 hidden h-4 w-px bg-[#0B3445]/15 sm:block" />}
                    {groups.map((g) => {
                      const full = g.list.every((s) => picked[s.id]);
                      return (
                        <button key={g.name} type="button" onClick={() => toggleGroup(g.list)} aria-pressed={full}
                          title={`Sélectionner toute la filière ${g.name}`}
                          className={cx("inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold ring-1 transition",
                            full ? "bg-[#16B8B1] text-white ring-[#16B8B1]" : "bg-white/80 text-[#0F9691] ring-[#16B8B1]/30 hover:bg-[#16B8B1]/10")}>
                          {full ? <Check size={11} strokeWidth={3} /> : <Users size={11} />}Tous : {g.name} ({g.list.length})
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Grille d'étudiants */}
                <div className="mt-4 max-h-[52vh] overflow-y-auto pr-1">
                  {loading && !students ? (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/70" />)}</div>
                  ) : studentsError && !students ? (
                    <div role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 text-[12.5px] font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />Impossible de charger les étudiants. Réessayez dans un instant.
                    </div>
                  ) : rows.length === 0 ? (
                    <p className="rounded-2xl bg-white/60 px-4 py-10 text-center text-[12.5px] font-semibold text-[#0B3445]/50">Aucun résultat pour cette recherche.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {rows.map(({ s, match }) => {
                        const on = !!picked[s.id];
                        const sk = studentSkills(s).slice(0, 3);
                        return (
                          <div key={s.id}
                            className={cx("relative rounded-[22px] p-4 ring-1 transition",
                              on ? "bg-[#16B8B1]/10 ring-2 ring-[#16B8B1] shadow-[0_16px_28px_-18px_rgba(22,184,177,0.9)]" : "bg-white/80 ring-white hover:-translate-y-0.5 hover:bg-white dark:bg-white/5 dark:ring-white/10")}>
                            <button type="button" onClick={() => toggle(s)} aria-pressed={on} aria-label={`${on ? "Retirer" : "Choisir"} ${s.full_name}`} className="absolute inset-0 rounded-[22px]" />
                            <span className={cx("absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full transition",
                              on ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]" : "bg-white ring-1 ring-[#0B3445]/20")}>
                              {on && <Check size={13} strokeWidth={3} />}
                            </span>

                            <div className="flex items-center gap-3 pr-7">
                              <Photo name={s.full_name} src={avatarOf(s)} size={48} round="rounded-2xl" />
                              <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-extrabold text-[#0B3445] dark:text-white">{s.full_name}</p>
                                <p className="truncate text-[11.5px] font-semibold text-[#0B3445]/50">{[s.program?.name, s.level].filter(Boolean).join(" · ") || "Filière non précisée"}</p>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#16B8B1]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#0B6F6B]"><ShieldCheck size={10} />Vérifié</span>
                              {match > 0 && <span className="rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-2 py-0.5 text-[10px] font-extrabold text-[#06303A]">{match}% match</span>}
                              {sk.map((k) => <span key={k} className="rounded-md bg-[#0B3445]/[0.06] px-1.5 py-0.5 text-[10.5px] font-bold text-[#0B3445]/65">{k}</span>)}
                            </div>

                            {s.portfolio_slug && (
                              <a href={portfolioUrl(s.portfolio_slug)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
                                className="relative z-10 mt-3 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#0F9691] hover:underline">
                                <FolderOpen size={12} />Voir le portfolio<ExternalLink size={11} />
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {allRows.length >= 100 && <p className="mt-2 text-[11px] font-medium text-[#0B3445]/45">Les 100 premiers étudiants vérifiés sont affichés : affinez avec la recherche.</p>}
              </>
            )}
          </section>
        )}

        {/* ===================== ÉTAPE 2 · ANNONCE ===================== */}
        {step === 2 && (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr]">
            {/* ----- Formulaire ----- */}
            <section className="min-w-0 space-y-4">
              <Block title="Type de partage">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TYPES.map((t) => {
                    const m = TYPE_META[t];
                    const on = f.type === t;
                    return (
                      <button key={t} type="button" onClick={() => setF((s) => ({ ...s, type: t }))} aria-pressed={on}
                        className={cx("flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center ring-1 transition",
                          on ? "bg-white shadow-[0_16px_28px_-18px_rgba(11,52,69,0.5)] ring-[#16B8B1]" : "bg-white/60 ring-white hover:bg-white/90 dark:bg-white/5 dark:ring-white/10")}>
                        <span className={cx("flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br transition", m.tile, on ? m.glow : "opacity-80")}><m.icon size={18} /></span>
                        <span className="text-[12px] font-extrabold leading-tight text-[#0B3445] dark:text-white">{LABELS.resType[t]}</span>
                      </button>
                    );
                  })}
                </div>
              </Block>

              <Block title="Contenu de l'annonce" hint="Rédigé automatiquement à partir de votre sélection. Modifiez ce que vous voulez.">
                <div className="space-y-4">
                  <div>
                    <span className={labelCls}>Intitulé</span>
                    <Input value={f.title} onChange={(e) => edit("title", e.target.value)} placeholder="5 étudiants en développement web, stage de 3 mois" />
                  </div>
                  <div>
                    <span className={labelCls}>Description</span>
                    <Textarea rows={4} value={f.description} onChange={(e) => edit("description", e.target.value)} placeholder="Contexte, niveau des étudiants, modalités d'accueil…" />
                  </div>
                  <div>
                    <span className={labelCls}>Compétences proposées</span>
                    <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#0B3445]/10 bg-white/80 p-2 focus-within:border-[#16B8B1] focus-within:ring-4 focus-within:ring-[#16B8B1]/15 dark:border-white/10">
                      {f.skills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[12px] font-bold text-[#0B6F6B]">
                          {s}<button type="button" aria-label={`Retirer ${s}`} onClick={() => edit("skills", f.skills.filter((x) => x !== s))}><X size={12} /></button>
                        </span>
                      ))}
                      <input value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder={f.skills.length ? "" : "Laravel, React, Gestion de projet…"}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkill(skillInput); }
                          else if (e.key === "Backspace" && !skillInput && f.skills.length) edit("skills", f.skills.slice(0, -1));
                        }}
                        onBlur={() => skillInput && addSkill(skillInput)}
                        className="min-w-[120px] flex-1 bg-transparent px-1.5 py-1 text-[13px] text-[#0B3445] outline-none placeholder:text-slate-400 dark:text-white" />
                    </div>
                    {suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {suggestions.map((s) => <button key={s} type="button" onClick={() => addSkill(s)} className="rounded-full bg-white/80 px-2.5 py-1 text-[11.5px] font-bold text-[#0B3445]/60 ring-1 ring-white transition hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-300">+ {s}</button>)}
                      </div>
                    )}
                  </div>
                </div>
              </Block>

              <Block title="Dates et durée">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div><span className={labelCls}>Disponible dès</span><Input type="date" value={f.available_from} onChange={(e) => edit("available_from", e.target.value)} /></div>
                  <div><span className={labelCls}>Durée (mois)</span><Input type="number" min="1" max="60" placeholder="mois" value={f.duration_months} onChange={(e) => edit("duration_months", e.target.value)} /></div>
                  <div><span className={labelCls}>Réponse avant</span><Input type="date" value={f.deadline} onChange={(e) => edit("deadline", e.target.value)} /></div>
                </div>
              </Block>

              <Block title="Qui peut la voir ?">
                {preset?.target_company_id ? (
                  <div className="rounded-xl bg-[#16B8B1]/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#0B6F6B]">Réponse destinée à <strong>{preset.target_company_name || "l'entreprise"}</strong>.</div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {[
                        ["all", Globe2, "Toutes les entreprises", "Visible dans « Ressources disponibles »"],
                        ["one", Building2, "Une entreprise précise", activePartners.length ? "Choisir un partenaire actif" : "Aucun partenaire actif"],
                      ].map(([id, Icon, title, hint]) => {
                        const on = audience === id;
                        const disabled = id === "one" && activePartners.length === 0;
                        return (
                          <button key={id} type="button" disabled={disabled} aria-pressed={on}
                            onClick={() => { setAudience(id); if (id === "all") setF((s) => ({ ...s, target_company_id: "" })); }}
                            className={cx("flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-50",
                              on ? "bg-white ring-[#16B8B1] shadow-[0_14px_24px_-18px_rgba(22,184,177,0.9)]" : "bg-white/70 ring-white hover:bg-white dark:bg-white/5 dark:ring-white/10")}>
                            <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", on ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]" : "bg-[#0B3445]/[0.06] text-[#0B3445]/50")}><Icon size={15} /></span>
                            <span><span className="block text-[12.5px] font-extrabold text-[#0B3445] dark:text-white">{title}</span><span className="block text-[11px] font-medium text-[#0B3445]/50">{hint}</span></span>
                          </button>
                        );
                      })}
                    </div>
                    {audience === "one" && (
                      <Select className="mt-2.5" value={f.target_company_id} onChange={(e) => setF((s) => ({ ...s, target_company_id: e.target.value }))}>
                        <option value="">Sélectionner une entreprise partenaire…</option>
                        {activePartners.map((p) => <option key={p.company?.id} value={p.company?.id}>{p.company?.name}</option>)}
                      </Select>
                    )}
                  </>
                )}
              </Block>
            </section>

            {/* ----- Aperçu en direct ----- */}
            <section className="min-w-0 space-y-4 lg:sticky lg:top-0">
              <article className="relative overflow-hidden rounded-[26px] bg-white/85 ring-1 ring-white shadow-[0_24px_44px_-28px_rgba(11,52,69,0.45)] dark:bg-white/[0.06] dark:ring-white/10">
                <span className={cx("absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b", meta.bar)} />
                <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#A8EDE8]/40 via-[#BBDFFF]/30 to-transparent px-5 py-2 pl-6">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#0B6F6B]">Aperçu en direct</span>
                  <span className="text-[10.5px] font-semibold text-[#0B3445]/45">Tel que vu par les entreprises</span>
                </div>

                <div className="p-5 pl-6">
                  <div className="flex items-start gap-3">
                    <Photo name={university?.name || "Établissement"} src={university?.logo_path} size={44} round="rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-extrabold text-[#0B3445] dark:text-white">{university?.name || "Votre établissement"}</p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#16B8B1]/25 bg-[#16B8B1]/12 px-2 py-0.5 text-[10px] font-bold text-[#0B6F6B]"><GraduationCap size={10} />Ressource étudiante</span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B3445]/40"><Clock size={11} />À l'instant{university?.city ? ` · ${university.city}` : ""}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0B3445]/70 ring-1 ring-[#0B3445]/10"><TypeIcon size={12} />{LABELS.resType[f.type]}</span>
                    {f.duration_months ? <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-3 py-1 text-[11px] font-bold text-[#0B6F6B]"><Clock size={11} />{f.duration_months} mois</span> : null}
                  </div>
                  <h5 className={cx("mt-2 text-[17px] font-extrabold leading-snug", f.title ? "text-[#0B3445] dark:text-white" : "text-[#0B3445]/35")}>{f.title || "L'intitulé de votre annonce"}</h5>
                  <p className={cx("mt-1.5 line-clamp-4 text-[13px] font-medium leading-relaxed", f.description ? "text-[#0B3445]/70 dark:text-slate-300" : "text-[#0B3445]/35")}>
                    {f.description || "La description apparaîtra ici."}
                  </p>

                  {f.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {f.skills.slice(0, 8).map((s) => <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B3445]/65 ring-1 ring-[#0B3445]/10">{s}</span>)}
                      {f.skills.length > 8 && <span className="self-center text-xs font-semibold text-[#0B3445]/40">+{f.skills.length - 8}</span>}
                    </div>
                  )}

                  <div className="mt-4 rounded-2xl bg-[#EAF8FF]/70 p-3.5 ring-1 ring-white">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11.5px] font-extrabold text-[#0B3445]/70">Étudiants proposés</p>
                      <span className="text-[11.5px] font-bold text-[#0F9691]">{pickedList.length}{withPortfolio.length > 0 ? ` · ${withPortfolio.length} portfolio${withPortfolio.length > 1 ? "s" : ""}` : ""}</span>
                    </div>
                    <div className="mt-2.5 flex -space-x-2">
                      {pickedList.slice(0, 7).map((s) => <span key={s.id} className="rounded-full ring-2 ring-white"><Photo name={s.full_name} src={avatarOf(s)} size={32} /></span>)}
                      {pickedList.length > 7 && <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3445] text-[10.5px] font-extrabold text-white ring-2 ring-white">+{pickedList.length - 7}</span>}
                    </div>
                    {breakdown.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        {breakdown.map(([name, count]) => (
                          <div key={name} className="flex items-center gap-2 text-[11.5px]">
                            <span className="w-28 shrink-0 truncate font-semibold text-[#0B3445]/70">{name}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                              <span className="block h-full rounded-full bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1]" style={{ width: `${(count / pickedList.length) * 100}%` }} />
                            </span>
                            <span className="w-4 text-right font-extrabold text-[#0B3445]">{count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-2">
                    {[["Disponible dès", fmtShort(f.available_from)], ["Durée", f.duration_months ? `${f.duration_months} mois` : "Non définie"], ["Réponse avant", fmtShort(f.deadline)]].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-white px-3 py-2 ring-1 ring-[#0B3445]/[0.07]">
                        <dt className="text-[10.5px] font-semibold text-[#0B3445]/45">{k}</dt>
                        <dd className="mt-0.5 text-[12.5px] font-extrabold text-[#0B3445]">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0B3445]/55">
                    <Globe2 size={12} className="text-[#16B8B1]" />Visible par <strong className="font-extrabold text-[#0B3445]">{recipient}</strong>
                  </p>
                </div>
              </article>

              <div className="flex flex-wrap items-center gap-2">
                <Pill ok={hasStudents}>Étudiants choisis</Pill>
                <Pill ok={hasTitle}>Intitulé rédigé</Pill>
                <Pill ok={hasTarget}>Destinataire défini</Pill>
              </div>

              {pickedList.length > 0 && (
                <Block title="Portfolios joints" hint={`${withPortfolio.length} sur ${pickedList.length} étudiants ont un portfolio.`}>
                  <ul className="max-h-[150px] space-y-1.5 overflow-y-auto pr-1">
                    {pickedList.map((s) => (
                      <li key={s.id} className="flex items-center gap-2.5 rounded-xl bg-white/80 px-2.5 py-2 ring-1 ring-white dark:bg-white/5">
                        <Photo name={s.full_name} src={avatarOf(s)} size={28} />
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-[#0B3445] dark:text-white">{s.full_name}</span>
                        {s.portfolio_slug ? (
                          <a href={portfolioUrl(s.portfolio_slug)} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#0F9691] hover:underline">Voir <ExternalLink size={12} /></a>
                        ) : <span className="shrink-0 text-[11.5px] text-slate-400">Pas de portfolio</span>}
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
            </section>
          </div>
        )}
      </Modal>

      {/* Message de succès en plein écran après publication */}
      <FullScreenSuccess
        open={!!done}
        title="Ressource publiée"
        text={done ? (done.notified > 0
          ? `Vos étudiants sont désormais visibles. ${done.notified} entreprise${done.notified > 1 ? "s ont été notifiées" : " a été notifiée"} automatiquement.`
          : "Vos étudiants sont désormais visibles des entreprises dans « Ressources disponibles ».") : ""}
        stats={done ? [
          { label: done.count > 1 ? "Étudiants proposés" : "Étudiant proposé", value: done.count },
          { label: done.notified > 1 ? "Entreprises notifiées" : "Entreprise notifiée", value: done.notified ?? 0 },
        ] : []}
        primaryLabel="Voir ma ressource"
        onPrimary={() => { const d = done; setDone(null); onPublished?.(d); }}
        secondaryLabel="Rester ici"
        onSecondary={() => { const d = done; setDone(null); onPublished?.({ ...d, stay: true }); }}
      />
      {toast}
    </>
  );
}