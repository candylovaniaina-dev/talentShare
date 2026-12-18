/* Emplacement : src/pages/university/StudentAddModal.jsx
 * Corrections :
 *  - les photos s'affichent (URL de stockage résolue + repli sur les initiales)
 *  - la saisie manuelle se remplit automatiquement dès qu'un e-mail valide est saisi
 *    (profil trouvé dans votre établissement OU simple compte TalentShare)
 *  - plus de plantage de la bannière de détection (icône manquante)
 *  - les champs remplis automatiquement se mettent à jour si l'e-mail change */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, CheckCircle2, Loader2, Mail, Search, ShieldCheck, UserPlus, UsersRound } from "lucide-react";
import api from "../../services/api";
import {
  Badge, Btn, Empty, Field, Input, LEVEL_OPTIONS, Modal, Select, Spinner,
  cx, errMsg, useDebounced, useFetch, useToast,
} from "./ui";

const EMPTY = { full_name: "", email: "", student_number: "", program_id: "", program_name: "", level: "", academic_year: "", graduation_year: "" };

const norm = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const uniq = (arr) => [...new Set(arr)];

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

function Photo({ name, src, size = 40, round = "rounded-full" }) {
  const list = useMemo(() => photoCandidates(src), [src]);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [src]);
  const initials = (name || "?").split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const style = { width: size, height: size };
  if (!list.length || i >= list.length) {
    return (
      <span style={{ ...style, fontSize: Math.max(10, size / 3) }}
        className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] font-extrabold text-[#06303A]", round)}>
        {initials}
      </span>
    );
  }
  return <img src={list[i]} alt={name || ""} style={style} onError={() => setI((n) => n + 1)} className={cx("shrink-0 bg-white object-cover", round)} />;
}

const photoOf = (r) =>
  r?.avatar_url || r?.avatar_path || r?.photo_path || r?.photo ||
  r?.profile?.avatar_path || r?.user?.professional_profile?.avatar_path || r?.user?.professionalProfile?.avatar_path || r?.user?.avatar_path || null;

export default function StudentAddModal({ open, onClose, programs = [], universityName, onDone }) {
  const [tab, setTab] = useState("auto");
  const [toast, notify] = useToast();
  const [busy, setBusy] = useState(false);

  /* ----- Détectés automatiquement ----- */
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useFetch(open && tab === "auto" ? "/university/student-discover" : null, { q: dq || undefined });
  const [picked, setPicked] = useState([]);
  const rows = data?.data || [];
  const selectable = rows.filter((r) => r.link_status !== "verified");
  const allPicked = selectable.length > 0 && selectable.every((r) => picked.includes(r.user_id));

  /* ----- Saisie manuelle ----- */
  const [form, setForm] = useState(EMPTY);
  const [detect, setDetect] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const [foundPhoto, setFoundPhoto] = useState(null);
  const autoKeys = useRef(new Set()); // champs remplis automatiquement (écrasables)
  const demail = useDebounced(form.email.trim(), 400);

  const set = (k) => (e) => {
    autoKeys.current.delete(k);
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  useEffect(() => {
    if (!open) {
      setPicked([]); setQ(""); setTab("auto"); setForm(EMPTY); setDetect(null); setFoundPhoto(null); setDetecting(false);
      autoKeys.current = new Set();
    }
  }, [open]);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const attach = async () => {
    setBusy(true);
    try {
      const { data: r } = await api.post("/university/student-attach", { user_ids: picked });
      onDone(`${r.created + r.updated} étudiant(s) rattaché(s)${r.programs_created ? ` · ${r.programs_created} filière(s) créée(s) automatiquement` : ""}.`);
    } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };

  /* ---------- Détection automatique dès qu'un e-mail valide est saisi ---------- */
  useEffect(() => {
    if (!open || tab !== "manual" || !/^\S+@\S+\.\S+$/.test(demail)) {
      setDetect(null); setFoundPhoto(null); setDetecting(false);
      return undefined;
    }
    let alive = true;
    setDetecting(true);
    api.get("/university/student-detect", { params: { email: demail } })
      .then(({ data: d }) => {
        if (!alive) return;
        setDetect(d);
        const s = d.student || d.account || null; // profil établissement, sinon simple compte
        setFoundPhoto(photoOf(s) || photoOf(d.account));

        if (!s) {
          // plus rien à proposer : on retire ce qui avait été rempli automatiquement
          setForm((f) => {
            const n = { ...f };
            autoKeys.current.forEach((k) => { n[k] = ""; });
            autoKeys.current = new Set();
            return n;
          });
          return;
        }

        const programName = s.program_name || s.field || "";
        const existing = s.program_id
          ? String(s.program_id)
          : programName ? (programs.find((p) => norm(p.name) === norm(programName))?.id?.toString() || "__new__") : "";

        const next = {
          full_name: s.name || s.full_name || "",
          student_number: s.student_number || "",
          level: s.level || "",
          academic_year: s.academic_year || "",
          graduation_year: s.graduation_year ? String(s.graduation_year) : "",
          program_id: existing,
          program_name: existing === "__new__" ? programName : "",
        };

        setForm((f) => {
          const n = { ...f };
          Object.entries(next).forEach(([k, v]) => {
            if (v && (!f[k] || autoKeys.current.has(k))) { n[k] = v; autoKeys.current.add(k); }
          });
          return n;
        });
      })
      .catch(() => { if (alive) { setDetect(null); setFoundPhoto(null); } })
      .finally(() => { if (alive) setDetecting(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demail, tab, open]);

  const levels = form.level && !LEVEL_OPTIONS.includes(form.level) ? [form.level, ...LEVEL_OPTIONS] : LEVEL_OPTIONS;

  const save = async () => {
    setBusy(true);
    try {
      let programId = form.program_id;
      if (programId === "__new__") {
        const kind = /^L|^Licence/.test(form.level) ? "licence" : /^M/.test(form.level) ? "master" : null;
        const { data: p } = await api.post("/university/programs", { name: form.program_name.trim(), level: kind });
        programId = p.program.id;
      }
      const body = { ...form, program_id: programId };
      delete body.program_name;
      await api.post("/university/students", Object.fromEntries(Object.entries(body).filter(([, v]) => v !== "" && v != null)));
      onDone("Étudiant référencé et rattaché à votre établissement.");
    } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };

  /* ---------- Bannière de détection ---------- */
  const found = detect?.student || detect?.account || null;
  const banner = detect && (detect.student || detect.matches
    ? { cls: "bg-[#16B8B1]/10 text-[#0B6F6B] ring-[#16B8B1]/30", icon: CheckCircle2, text: "Profil détecté dans votre établissement : les champs ci-dessous ont été remplis automatiquement. Vérifiez-les puis référencez." }
    : detect.account
      ? { cls: "bg-amber-50 text-amber-700 ring-amber-200", icon: Mail, text: "Un compte TalentShare existe avec cet e-mail, mais l'étudiant n'a pas indiqué votre établissement : le nom est repris, complétez le niveau et la filière." }
      : { cls: "bg-white/60 text-slate-500 ring-white/90", icon: Mail, text: "Aucun compte TalentShare avec cet e-mail : l'étudiant sera référencé et rattaché à son inscription." });

  return (
    <Modal open={open} onClose={onClose} wide icon={UserPlus} title="Ajouter des étudiants"
      subtitle={`Détection automatique à partir des profils TalentShare de ${universityName || "votre établissement"}.`}
      footer={tab === "auto"
        ? <><Btn variant="ghost" onClick={onClose}>Fermer</Btn><Btn icon={Check} loading={busy} disabled={!picked.length} onClick={attach}>Rattacher {picked.length ? `(${picked.length})` : ""}</Btn></>
        : <><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn icon={UserPlus} loading={busy} disabled={!form.full_name || (form.program_id === "__new__" && !form.program_name.trim())} onClick={save}>Référencer</Btn></>}>

      {/* Onglets */}
      <div className="mb-5 flex gap-1 rounded-2xl bg-[#0B3445]/[0.06] p-1 dark:bg-white/5">
        {[["auto", "Détectés automatiquement", null], ["manual", "Saisie manuelle", UserPlus]].map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)}
            className={cx("flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[12.5px] font-bold transition",
              tab === id ? "bg-white text-[#0B3445] shadow-sm" : "text-[#0B3445]/55 hover:text-[#0B3445] dark:text-slate-400")}>
            {Icon && <Icon size={14} className={tab === id ? "text-[#16B8B1]" : ""} />} {label}
          </button>
        ))}
      </div>

      {/* ===================== DÉTECTÉS AUTOMATIQUEMENT ===================== */}
      {tab === "auto" && (
        <div>
          <div className="relative mb-3">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer par nom, e-mail ou filière" className="!pl-9" />
          </div>

          {loading && !data ? <Spinner small /> : error ? (
            <p className="py-6 text-center text-[12.5px] text-rose-600">{error} <button className="font-medium underline" onClick={reload}>Réessayer</button></p>
          ) : rows.length === 0 ? (
            <Empty compact icon={UsersRound} title="Aucun étudiant détecté pour l'instant"
              text={`Les étudiants qui indiquent « ${data?.institution || universityName} »${data?.acronym ? ` ou « ${data.acronym} »` : ""} dans leur profil apparaîtront ici automatiquement.`} />
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between text-[12px] font-semibold text-[#0B3445]/55">
                <span>{rows.length} profil{rows.length > 1 ? "s" : ""} détecté{rows.length > 1 ? "s" : ""}</span>
                {selectable.length > 0 && (
                  <button type="button" className="font-extrabold text-[#0F9691] hover:underline" onClick={() => setPicked(allPicked ? [] : selectable.map((r) => r.user_id))}>
                    {allPicked ? "Tout désélectionner" : "Tout sélectionner"}
                  </button>
                )}
              </div>

              <ul className="grid max-h-[380px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {rows.map((r) => {
                  const done = r.link_status === "verified";
                  const on = picked.includes(r.user_id);
                  return (
                    <li key={r.user_id}>
                      <button type="button" disabled={done} onClick={() => toggle(r.user_id)}
                        className={cx("flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition",
                          done ? "cursor-not-allowed opacity-60 ring-white/90 dark:ring-white/10"
                            : on ? "bg-[#16B8B1]/10 ring-2 ring-[#16B8B1] shadow-[0_14px_24px_-18px_rgba(22,184,177,0.9)]"
                            : "bg-white/75 ring-white hover:bg-white dark:bg-white/5 dark:ring-white/10")}>
                        <Photo name={r.name} src={photoOf(r)} size={44} round="rounded-2xl" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-extrabold text-[#0B3445] dark:text-white">{r.name}</span>
                          <span className="block truncate text-[11.5px] font-medium text-slate-400">{[r.level, r.program_name].filter(Boolean).join(" · ") || r.email}</span>
                          <span className="mt-1 flex flex-wrap gap-1">
                            {done ? <Badge tone="teal">Déjà rattaché</Badge> : r.link_status === "pending" ? <Badge tone="amber">Demande en attente</Badge> : r.level ? <Badge tone="blue">{r.level}</Badge> : null}
                          </span>
                        </span>
                        <span className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                          on || done ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]" : "bg-white ring-1 ring-[#0B3445]/20")}>
                          {(on || done) && <Check size={13} strokeWidth={3} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11.5px] text-slate-400">Niveau, filière et année universitaire sont détectés depuis le profil ; une filière absente est créée automatiquement.</p>
            </>
          )}
        </div>
      )}

      {/* ===================== SAISIE MANUELLE ===================== */}
      {tab === "manual" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail de l'étudiant" className="sm:col-span-2" hint="Dès que l'e-mail est complet, nous cherchons son profil TalentShare et remplissons le formulaire.">
            <div className="relative">
              <Input type="email" value={form.email} onChange={set("email")} placeholder="lucas@gmail.com" autoFocus />
              {detecting && <Loader2 size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-[#16B8B1]" />}
            </div>
          </Field>

          {/* Profil trouvé */}
          {found && !detecting && (
            <div className="flex items-center gap-3 rounded-2xl bg-white/80 p-3.5 ring-1 ring-[#16B8B1]/30 sm:col-span-2">
              <Photo name={found.name || found.full_name || form.email} src={foundPhoto} size={52} round="rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-extrabold text-[#0B3445] dark:text-white">{found.name || found.full_name || "Compte TalentShare"}</p>
                <p className="truncate text-[12px] font-medium text-slate-400">{[found.level, found.program_name || found.field].filter(Boolean).join(" · ") || form.email}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#16B8B1]/15 px-2.5 py-1 text-[10.5px] font-extrabold text-[#0B6F6B]"><ShieldCheck size={11} />Compte TalentShare</span>
            </div>
          )}

          {banner && !detecting && (
            <p className={cx("flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-[12.5px] font-medium ring-1 sm:col-span-2", banner.cls)}>
              <banner.icon size={15} className="mt-0.5 shrink-0" />{banner.text}
            </p>
          )}

          <Field label="Nom complet" className="sm:col-span-2"><Input value={form.full_name} onChange={set("full_name")} /></Field>
          <Field label="Matricule"><Input value={form.student_number} onChange={set("student_number")} /></Field>
          <Field label="Niveau">
            <Select value={form.level} onChange={set("level")}>
              <option value="">Sélectionner</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Filière" className={form.program_id === "__new__" ? "" : "sm:col-span-2"}>
            <Select value={form.program_id} onChange={set("program_id")}>
              <option value="">Non précisée</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="__new__">＋ Nouvelle filière (créée automatiquement)</option>
            </Select>
          </Field>
          {form.program_id === "__new__" && (
            <Field label="Nom de la nouvelle filière"><Input value={form.program_name} onChange={set("program_name")} placeholder="Informatique de gestion" /></Field>
          )}
          <Field label="Année universitaire"><Input value={form.academic_year} onChange={set("academic_year")} placeholder="2026-2027" /></Field>
          <Field label="Diplôme prévu"><Input type="number" value={form.graduation_year} onChange={set("graduation_year")} placeholder="2028" /></Field>
        </div>
      )}
      {toast}
    </Modal>
  );
}