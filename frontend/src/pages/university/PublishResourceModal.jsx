import React, { useEffect, useMemo, useState } from "react";
import {
  Building2, CalendarClock, Check, ChevronDown, ExternalLink, FolderOpen, Globe2, GraduationCap,
  Megaphone, Rocket, Search, Send, Target, Users, X, Zap,
} from "lucide-react";
import api from "../../services/api";
import { Avatar, Btn, Input, LABELS, Modal, Select, SuccessModal, Textarea, cx, errMsg, useFetch, useToast } from "./ui";

/* ------------------------------------------------------------------ */
/*  Constantes & utilitaires                                           */
/* ------------------------------------------------------------------ */
const TYPES = ["stage", "alternance", "premier_emploi", "mission"];

const TYPE_META = {
  stage: { icon: GraduationCap, duration: 3, text: "un stage" },
  alternance: { icon: CalendarClock, duration: 12, text: "une alternance" },
  premier_emploi: { icon: Rocket, duration: "", text: "un premier emploi" },
  mission: { icon: Target, duration: 2, text: "une mission" },
};

/* Adaptez ici l'URL publique d'un portfolio si votre route est différente */
const portfolioUrl = (slug) => `/portfolio/${slug}`;

const iso = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");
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
  null;

const EMPTY_TOUCHED = {};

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

  const tail =
    type === "premier_emploi" ? " — premier emploi"
    : dur ? `, ${type === "alternance" ? "alternance" : type === "mission" ? "mission" : "stage"} de ${dur} mois`
    : "";
  const title = `${n} ${who} en ${progLabel}${lvl}${tail}`;

  const withPortfolio = list.filter((s) => s.portfolio_slug).length;

  const parts = [
    `${n} ${who} ${n > 1 ? "sont proposés" : "est proposé"} aux entreprises : ${progLabel}${lvl}.`,
    skills.length ? `Compétences principales : ${skills.slice(0, 6).join(", ")}.` : "",
    avail ? `Disponible${n > 1 ? "s" : ""} à partir du ${fmtDate(avail)}${dur && type !== "premier_emploi" ? ` pour ${TYPE_META[type].text} de ${dur} mois` : type === "premier_emploi" ? " pour un premier emploi" : ""}.` : "",
    withPortfolio ? `${withPortfolio > 1 ? "Leurs portfolios sont joints" : "Son portfolio est joint"} à cette proposition.` : "",
    "Tous les profils ont été vérifiés par l'établissement.",
  ];

  return { ...base, title, description: parts.filter(Boolean).join(" "), skills };
}

/* ------------------------------------------------------------------ */
/*  Composant                                                          */
/* ------------------------------------------------------------------ */
export default function PublishResourceModal({ open, onClose, preset, onPublished }) {
  const [f, setF] = useState({
    type: "stage", title: "", description: "", skills: [],
    available_from: "", duration_months: "", deadline: "", target_company_id: "",
  });
  const [touched, setTouched] = useState(EMPTY_TOUCHED);
  const [audience, setAudience] = useState("all"); // all | one
  const [showDetails, setShowDetails] = useState(false);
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
    setShowDetails(false);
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

  const TypeIcon = TYPE_META[f.type].icon;
  const recipient =
    preset?.target_company_id ? preset.target_company_name || "l'entreprise demandeuse"
    : audience === "one" && f.target_company_id ? activePartners.find((p) => String(p.company?.id) === String(f.target_company_id))?.company?.name || "1 entreprise"
    : "Toutes les entreprises";

  /* ---------- Envoi ---------- */
  const targetId = preset?.target_company_id || (audience === "one" ? f.target_company_id : "");
  const valid = f.title.trim().length > 2 && pickedList.length > 0 && (audience !== "one" || !!targetId);

  const submit = async () => {
    setBusy(true);
    try {
      const body = {
        title: f.title, type: f.type, description: f.description || null, skills: f.skills,
        available_from: f.available_from || null, duration_months: f.duration_months || null, deadline: f.deadline || null,
        target_company_id: targetId || null, resource_request_id: preset?.resource_request_id || null,
        student_ids: pickedList.map((s) => s.id),
      };
      const { data } = await api.post("/university/resources", body);
           setDone({ count: pickedList.length, notified: data.notified_companies, offerId: data.offer_id });
      onClose();
    } catch (e) {
  const msg = e?.response?.status === 422
    ? "Un ou plusieurs étudiants sélectionnés sont déjà publiés sur le marché des talents. Désélectionnez-les ou rafraîchissez la liste."
    : errMsg(e);
  notify(msg, "err");
} finally { setBusy(false); }
  };

  const labelCls = "text-[12px] font-semibold text-[#0B3445]/60 dark:text-slate-400";
  const programNames = useMemo(() => uniq(allRows.map(progOf)), [allRows]);

  return (
    <>
      <Modal open={open} onClose={onClose} size="xl" icon={Megaphone} title="Publier une ressource"
        subtitle="Choisissez des étudiants vérifiés : l'intitulé, les compétences, la durée et les dates se remplissent tout seuls."
        footer={
          <>
            <span className="mr-auto hidden items-center gap-2 self-center text-[12px] text-slate-400 sm:flex">
              <Users size={14} />{pickedList.length} étudiant{pickedList.length > 1 ? "s" : ""} sélectionné{pickedList.length > 1 ? "s" : ""}
              {withPortfolio.length > 0 && <><span className="text-slate-300">·</span><FolderOpen size={14} />{withPortfolio.length} portfolio{withPortfolio.length > 1 ? "s" : ""}</>}
              <span className="text-slate-300">·</span><Globe2 size={14} />{recipient}
            </span>
            <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
            <Btn onClick={submit} loading={busy} disabled={!valid}><Send size={14} className="mr-2" />Publier la ressource</Btn>
          </>
        }>
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          {/* ============ 1 · ÉTUDIANTS ============ */}
          <section className="flex min-h-0 flex-col">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3445] text-[11px] font-bold text-white dark:bg-[#16B8B1] dark:text-[#0B3445]">1</span>
              <h4 className="text-[13.5px] font-bold text-[#0B3445] dark:text-white">Qui proposez-vous ?</h4>
              <button type="button" onClick={toggleAll} className="ml-auto text-[12px] font-semibold text-[#0F9691] hover:underline">
                {allOn ? "Tout désélectionner" : "Tout sélectionner"}
              </button>
            </div>

            {/* Groupes intelligents */}
            {(groups.length > 0 || wanted.length > 0) && (
              <div className="mb-3">
                <p className={cx(labelCls, "mb-1.5 inline-flex items-center gap-1.5")}><Zap size={12} className="text-[#16B8B1]" />Sélection rapide</p>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
                  {wanted.length > 0 && (
                    <button type="button" onClick={pickBest}
                      className="min-w-[150px] shrink-0 rounded-xl bg-gradient-to-br from-[#0B3445] to-[#0F4A55] px-3 py-2 text-left text-white ring-1 ring-[#16B8B1]/40 transition hover:brightness-110">
                      <span className="flex items-center gap-1.5 text-[12.5px] font-bold">Meilleurs profils</span>
                      <span className="text-[11px] text-white/60">Selon la demande reçue</span>
                    </button>
                  )}
                  {groups.map((g) => {
                    const full = g.list.every((s) => picked[s.id]);
                    return (
                      <button key={g.name} type="button" onClick={() => toggleGroup(g.list)} aria-pressed={full}
                        className={cx("min-w-[150px] shrink-0 rounded-xl px-3 py-2 text-left ring-1 transition",
                          full ? "bg-[#16B8B1]/10 ring-[#16B8B1]" : "ring-white/90 hover:bg-white/90 dark:ring-white/10 dark:hover:bg-white/5")}>
                        <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0B3445] dark:text-white">
                          {full && <Check size={13} className="text-[#0F9691]" />}<span className="max-w-[130px] truncate">{g.name}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">{g.list.length} étudiant{g.list.length > 1 ? "s" : ""}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un étudiant, une filière…" className="!pl-9" />
            </div>

            {programNames.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["", ...programNames].map((p) => (
                  <button key={p || "all"} type="button" onClick={() => setProgFilter(p)}
                    className={cx("rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition",
                      progFilter === p ? "bg-[#0B3445] text-white dark:bg-[#16B8B1] dark:text-[#0B3445]" : "bg-slate-100 text-[#0B3445]/60 hover:bg-[#16B8B1]/12 hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-300")}>
                    {p || "Toutes les filières"}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 max-h-[340px] flex-1 space-y-1.5 overflow-y-auto pr-1">
              {loading && !students ? <p className="py-8 text-center text-[12.5px] text-slate-400">Chargement…</p>
                : studentsError && !students ? <p className="rounded-xl bg-rose-50 px-4 py-8 text-center text-[12.5px] text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">Impossible de charger les étudiants. Réessayez dans un instant.</p>
                : rows.length === 0 ? <p className="rounded-xl bg-white/60 px-4 py-8 text-center text-[12.5px] text-slate-400 dark:bg-white/5">{allRows.length === 0 ? "Aucun étudiant vérifié. Certifiez d'abord vos étudiants depuis l'onglet Profil." : "Aucun résultat pour cette recherche."}</p>
                : rows.map(({ s, match }) => {
                  const on = !!picked[s.id];
                  const sk = studentSkills(s).slice(0, 2);
                  return (
                    <div key={s.id}
                      className={cx("flex items-center gap-1 rounded-xl ring-1 transition", on ? "bg-[#16B8B1]/10 ring-[#16B8B1]" : "ring-white/90 hover:bg-white/90 dark:ring-white/10 dark:hover:bg-white/5")}>
                      <button type="button" onClick={() => toggle(s)} aria-pressed={on} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                        <Avatar name={s.full_name} src={avatarOf(s)} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{s.full_name}</p>
                          <p className="truncate text-[11.5px] text-slate-400">{[s.program?.name, s.level].filter(Boolean).join(" · ") || "—"}</p>
                          {sk.length > 0 && <p className="mt-0.5 truncate text-[11px] text-[#0F9691]">{sk.join(" · ")}</p>}
                        </div>
                        {s.portfolio_slug && (
                          <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#0F9691] sm:inline-flex">
                            <FolderOpen size={11} />Portfolio
                          </span>
                        )}
                        {match > 0 && <span className="shrink-0 rounded-full bg-[#16B8B1]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#0F9691]">{match}%</span>}
                        <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", on ? "bg-[#16B8B1] text-white" : "ring-1 ring-[#0B3445]/15 dark:ring-white/20")}>{on && <Check size={12} strokeWidth={3} />}</span>
                      </button>
                      {s.portfolio_slug && (
                        <a href={portfolioUrl(s.portfolio_slug)} target="_blank" rel="noreferrer" title="Voir le portfolio" aria-label={`Voir le portfolio de ${s.full_name}`}
                          className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-[#16B8B1]/12 hover:text-[#0F9691]">
                         
                        </a>
                      )}
                    </div>
                  );
                })}
            </div>
            {allRows.length >= 100 && <p className="mt-2 text-[11px] text-slate-400">Les 100 premiers étudiants vérifiés sont affichés : affinez avec la recherche.</p>}
          </section>

          {/* ============ 2 · ANNONCE ============ */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3445] text-[11px] font-bold text-white dark:bg-[#16B8B1] dark:text-[#0B3445]">2</span>
              <h4 className="text-[13.5px] font-bold text-[#0B3445] dark:text-white">Ce que verront les entreprises</h4>
            </div>

            {/* Type */}
            <div className="grid grid-cols-4 gap-2">
              {TYPES.map((t) => {
                const Icon = TYPE_META[t].icon;
                const on = f.type === t;
                return (
                  <button key={t} type="button" onClick={() => setF((s) => ({ ...s, type: t }))} aria-pressed={on}
                    className={cx("flex flex-col items-center gap-1.5 rounded-xl px-1.5 py-2.5 text-center text-[11.5px] font-semibold leading-tight ring-1 transition",
                      on ? "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]" : "text-[#0B3445]/60 ring-white/90 hover:bg-white/90 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/5")}>
                    <Icon size={17} />{LABELS.resType[t]}
                  </button>
                );
              })}
            </div>

            {/* Aperçu en direct */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B3445] via-[#12364D] to-[#16B8B1] p-5 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#16B8B1]/30 blur-3xl" />
              <div className="relative flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold"><TypeIcon size={12} />{LABELS.resType[f.type]}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-white/60">Aperçu en direct</span>
              </div>
              <h5 className={cx("relative mt-3 text-[16px] font-bold leading-snug", !f.title && "text-white/50")}>
                {f.title || "Sélectionnez des étudiants : l'annonce se génère toute seule."}
              </h5>

              {f.skills.length > 0 && (
                <div className="relative mt-3 flex flex-wrap gap-1.5">
                  {f.skills.slice(0, 8).map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#7BE9D3]">{s}</span>)}
                  {f.skills.length > 8 && <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/60">+{f.skills.length - 8}</span>}
                </div>
              )}

              <div className="relative mt-4 grid grid-cols-3 gap-2">
                {[
                  ["Étudiants", pickedList.length || "—"],
                  ["Durée", f.duration_months ? `${f.duration_months} mois` : "—"],
                  ["Dès le", f.available_from ? new Date(`${f.available_from}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—"],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-white/[0.07] px-3 py-2 ring-1 ring-white/10">
                    <p className="text-[10.5px] text-white/50">{k}</p>
                    <p className="text-[14px] font-bold">{v}</p>
                  </div>
                ))}
              </div>

              {breakdown.length > 0 && (
                <div className="relative mt-4 space-y-1.5">
                  {breakdown.map(([name, count]) => (
                    <div key={name} className="flex items-center gap-2 text-[11.5px]">
                      <span className="w-28 shrink-0 truncate text-white/70">{name}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <span className="block h-full rounded-full bg-gradient-to-r from-[#5EE0DA] to-[#16B8B1] transition-all duration-500" style={{ width: `${(count / pickedList.length) * 100}%` }} />
                      </span>
                      <span className="w-4 text-right font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Portfolios joints */}
            {pickedList.length > 0 && (
              <div className="rounded-2xl border border-[#0B3445]/10 p-4 dark:border-white/10">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0B3445] dark:text-white">
                    <FolderOpen size={14} className="text-[#0F9691]" />Portfolios joints à l'annonce
                  </p>
                  <span className="text-[11.5px] text-slate-400">{withPortfolio.length} sur {pickedList.length}</span>
                </div>
                <ul className="max-h-[170px] space-y-1.5 overflow-y-auto pr-1">
                  {pickedList.map((s) => (
                    <li key={s.id} className="flex items-center gap-2.5 rounded-xl bg-white/60 px-2.5 py-2 dark:bg-white/5">
                      <Avatar name={s.full_name} src={avatarOf(s)} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[#0B3445] dark:text-white">{s.full_name}</span>
                      {s.portfolio_slug ? (
                        <a href={portfolioUrl(s.portfolio_slug)} target="_blank" rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#0F9691] hover:underline">
                          Voir le portfolio 
                        </a>
                      ) : (
                        <span className="shrink-0 text-[11.5px] text-slate-400">Pas de portfolio</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Destinataires (facultatif) */}
            <div>
              <p className={cx(labelCls, "mb-1.5")}>Qui peut la voir ? <span className="font-normal text-slate-400">(facultatif)</span></p>
              {preset?.target_company_id ? (
                <div className="rounded-xl bg-[#16B8B1]/10 px-3.5 py-2.5 text-[12.5px] text-[#0F9691]">Réponse destinée à <strong>{preset.target_company_name || "l'entreprise"}</strong>.</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["all", Globe2, "Toutes les entreprises", "Visible dans « Ressources disponibles »"],
                      ["one", Building2, "Une entreprise précise", activePartners.length ? "Choisir un partenaire" : "Aucun partenaire actif"],
                    ].map(([id, Icon, title, hint]) => {
                      const on = audience === id;
                      const disabled = id === "one" && activePartners.length === 0;
                      return (
                        <button key={id} type="button" disabled={disabled} aria-pressed={on}
                          onClick={() => { setAudience(id); if (id === "all") setF((s) => ({ ...s, target_company_id: "" })); }}
                          className={cx("flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-50",
                            on ? "bg-[#16B8B1]/10 ring-[#16B8B1]" : "ring-white/90 hover:bg-white/90 dark:ring-white/10 dark:hover:bg-white/5")}>
                          <Icon size={16} className={cx("mt-0.5 shrink-0", on ? "text-[#0F9691]" : "text-slate-400")} />
                          <span><span className="block text-[12.5px] font-bold text-[#0B3445] dark:text-white">{title}</span><span className="block text-[11px] text-slate-400">{hint}</span></span>
                        </button>
                      );
                    })}
                  </div>
                  {audience === "one" && (
                    <Select className="mt-2" value={f.target_company_id} onChange={(e) => setF((s) => ({ ...s, target_company_id: e.target.value }))}>
                      <option value="">Sélectionner une entreprise partenaire…</option>
                      {activePartners.map((p) => <option key={p.company?.id} value={p.company?.id}>{p.company?.name}</option>)}
                    </Select>
                  )}
                </>
              )}
            </div>

            {/* Ajustements */}
            <div className="rounded-2xl ring-1 ring-white/90 dark:ring-white/10">
              <button type="button" onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}
                className="flex w-full items-center gap-2 px-4 py-3 text-left">
                <span className="text-[13px] font-bold text-[#0B3445] dark:text-white">Ajuster les détails</span>
                <span className="text-[11.5px] text-slate-400">rempli automatiquement</span>
                <ChevronDown size={16} className={cx("ml-auto text-slate-400 transition", showDetails && "rotate-180")} />
              </button>

              {showDetails && (
                <div className="space-y-4 border-t border-[#0B3445]/10 p-4 dark:border-white/10">
                  <div>
                    <span className={cx(labelCls, "mb-1.5 block")}>Intitulé</span>
                    <Input value={f.title} onChange={(e) => edit("title", e.target.value)} placeholder="5 étudiants en développement web, stage de 3 mois" />
                  </div>

                  <div>
                    <span className={cx(labelCls, "mb-1.5 block")}>Compétences proposées</span>
                    <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#0B3445]/10 p-2 focus-within:border-[#16B8B1] focus-within:ring-2 focus-within:ring-[#16B8B1]/20 dark:border-white/10">
                      {f.skills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[12px] font-semibold text-[#0F9691]">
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
                        {suggestions.map((s) => <button key={s} type="button" onClick={() => addSkill(s)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-medium text-[#0B3445]/60 transition hover:bg-[#16B8B1]/12 hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-300">+ {s}</button>)}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <span className={cx(labelCls, "mb-1.5 block")}>Dès le</span>
                      <Input type="date" value={f.available_from} onChange={(e) => edit("available_from", e.target.value)} />
                    </div>
                    <div>
                      <span className={cx(labelCls, "mb-1.5 block")}>Durée</span>
                      <Input type="number" min="1" max="60" placeholder="mois" value={f.duration_months} onChange={(e) => edit("duration_months", e.target.value)} />
                    </div>
                    <div>
                      <span className={cx(labelCls, "mb-1.5 block")}>Réponse avant</span>
                      <Input type="date" value={f.deadline} onChange={(e) => edit("deadline", e.target.value)} />
                    </div>
                  </div>

                  <div>
                    <span className={cx(labelCls, "mb-1.5 block")}>Description</span>
                    <Textarea rows={4} value={f.description} onChange={(e) => edit("description", e.target.value)} placeholder="Contexte, niveau des étudiants, modalités d'accueil…" />
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </Modal>

      <SuccessModal open={!!done} title="Ressource publiée"
        text={done ? `${done.count} étudiant${done.count > 1 ? "s" : ""} proposé${done.count > 1 ? "s" : ""}. ${done.notified > 0 ? `${done.notified} entreprise${done.notified > 1 ? "s" : ""} notifiée${done.notified > 1 ? "s" : ""} automatiquement.` : "Elle est visible des entreprises dans « Ressources disponibles »."}` : ""}
              onClose={() => { const d = done; setDone(null); onPublished?.(d); }} />
      {toast}
    </>
  );
}