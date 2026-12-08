import React, { useEffect, useState } from "react";
import { Check, Mail, Search, UserPlus, UsersRound } from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Empty, Field, Input, LEVEL_OPTIONS, Modal, Select, Spinner,
  cx, errMsg, useDebounced, useFetch, useToast,
} from "./ui";

const EMPTY = { full_name: "", email: "", student_number: "", program_id: "", program_name: "", level: "", academic_year: "", graduation_year: "" };

export default function StudentAddModal({ open, onClose, programs, universityName, onDone }) {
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
  const demail = useDebounced(form.email.trim(), 450);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (!open) { setPicked([]); setQ(""); setTab("auto"); setForm(EMPTY); setDetect(null); }
  }, [open]);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const attach = async () => {
    setBusy(true);
    try {
      const { data: r } = await api.post("/university/student-attach", { user_ids: picked });
      onDone(`${r.created + r.updated} étudiant(s) rattaché(s)${r.programs_created ? ` · ${r.programs_created} filière(s) créée(s) automatiquement` : ""}.`);
    } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };

  // Détection dès qu'un e-mail valide est saisi
  useEffect(() => {
    if (!open || tab !== "manual" || !/^\S+@\S+\.\S+$/.test(demail)) { setDetect(null); return; }
    let alive = true;
    api.get("/university/student-detect", { params: { email: demail } })
      .then(({ data: d }) => {
        if (!alive) return;
        setDetect(d);
        const s = d.student;
        if (!s) return;
        setForm((f) => ({
          ...f,
          full_name: f.full_name || s.name || "",
          level: f.level || s.level || "",
          academic_year: f.academic_year || s.academic_year || "",
          graduation_year: f.graduation_year || s.graduation_year || "",
          program_id: f.program_id || (s.program_id ? String(s.program_id) : s.program_is_new ? "__new__" : ""),
          program_name: f.program_name || (s.program_is_new ? s.program_name || "" : ""),
        }));
      })
      .catch(() => alive && setDetect(null));
    return () => { alive = false; };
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

  const banner = detect && (detect.matches
    ? { cls: "bg-[#16B8B1]/10 text-[#0F9691] ring-[#16B8B1]/30", text: `Profil détecté : ${detect.student.name}${detect.student.level ? ` · ${detect.student.level}` : ""}${detect.student.field ? ` · ${detect.student.field}` : ""}. Les champs ont été remplis automatiquement.` }
    : detect.account
      ? { cls: "bg-amber-50 text-amber-700 ring-amber-200", icon: Mail, text: "Un compte TalentShare existe avec cet e-mail, mais l'étudiant n'a pas indiqué votre établissement : renseignez le niveau et la filière à la main." }
      : { cls: "bg-white/50 text-slate-500 ring-white/90", icon: Mail, text: "Aucun compte TalentShare avec cet e-mail : l'étudiant sera référencé et rattaché à son inscription." });

  return (
    <Modal open={open} onClose={onClose} wide icon={UserPlus} title="Ajouter des étudiants"
      subtitle={`Détection automatique à partir des profils TalentShare de ${universityName || "votre établissement"}.`}
      footer={tab === "auto"
        ? <><Btn variant="ghost" onClick={onClose}>Fermer</Btn><Btn icon={Check} loading={busy} disabled={!picked.length} onClick={attach}>Rattacher {picked.length ? `(${picked.length})` : ""}</Btn></>
        : <><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn icon={UserPlus} loading={busy} disabled={!form.full_name || (form.program_id === "__new__" && !form.program_name.trim())} onClick={save}>Référencer</Btn></>}>

           <div className="mb-4 flex gap-1 rounded-xl bg-white/60 p-1 dark:bg-white/5">
        {[["auto", "Détectés automatiquement"], ["manual", "Saisie manuelle", UserPlus]].map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)}
            className={cx("flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium transition", tab === id ? "bg-white/75 text-[#0B3445] shadow-sm dark:bg-white/10 dark:text-white" : "text-[#0B3445]/60 hover:text-[#0B3445] dark:text-slate-400")}>
            {Icon && <Icon size={14} />} {label}
          </button>
        ))}
      </div>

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
              <div className="mb-2 flex items-center justify-between text-[12px] text-slate-500">
                <span>{rows.length} profil{rows.length > 1 ? "s" : ""} détecté{rows.length > 1 ? "s" : ""}</span>
                {selectable.length > 0 && (
                  <button type="button" className="font-medium text-[#0F9691] hover:underline" onClick={() => setPicked(allPicked ? [] : selectable.map((r) => r.user_id))}>
                    {allPicked ? "Tout désélectionner" : "Tout sélectionner"}
                  </button>
                )}
              </div>
              <ul className="max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
                {rows.map((r) => {
                  const done = r.link_status === "verified";
                  const on = picked.includes(r.user_id);
                  return (
                    <li key={r.user_id}>
                      <button type="button" disabled={done} onClick={() => toggle(r.user_id)}
                        className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 transition", done ? "cursor-not-allowed opacity-55 ring-white/90 dark:ring-white/10" : on ? "bg-[#16B8B1]/10 ring-[#16B8B1]" : "ring-white/90 hover:bg-white/90 dark:ring-white/10 dark:hover:bg-white/5")}>
                        <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md ring-1", on || done ? "bg-[#16B8B1] text-white ring-[#16B8B1]" : "bg-white/75 ring-[#0B3445]/15 dark:bg-transparent")}>
                          {(on || done) && <Check size={13} strokeWidth={3} />}
                        </span>
                        <Avatar name={r.name} src={r.avatar_path} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-[#0B3445] dark:text-white">{r.name}</span>
                          <span className="block truncate text-[11.5px] text-slate-400">{[r.email, r.level, r.program_name].filter(Boolean).join(" · ")}</span>
                        </span>
                        {done ? <Badge tone="teal">Déjà rattaché</Badge> : r.link_status === "pending" ? <Badge tone="amber">Demande en attente</Badge> : r.level ? <Badge tone="blue">{r.level}</Badge> : null}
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

      {tab === "manual" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail de l'étudiant" className="sm:col-span-2" hint="Niveau, filière et année sont détectés si l'étudiant a un profil TalentShare.">
            <Input type="email" value={form.email} onChange={set("email")} placeholder="lucas@gmail.com" autoFocus />
          </Field>
          {banner && (
            <p className={cx("flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-[12.5px] ring-1 sm:col-span-2", banner.cls)}>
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