import React, { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { errMsg, useDebounced, useToast, LABELS, verifTone } from "../../pages/university/ui";
import { Avatar, Badge, Btn, Card, Field, Input, Modal, Select } from "./uniKit";
import { cx, useJakartaFont, JAKARTA, INK, SUB, MUTED } from "./uniShared";
import StudentUniversitySelections from "./StudentUniversitySelections";

/** Carte étudiant : demander le rattachement à son université et suivre le statut.
 *  À placer dans Profile.jsx ou le Dashboard étudiant.
 *  Emplacement : src/components/university/StudentUniversityLink.jsx */

const LEVELS = ["L1", "L2", "L3", "M1", "M2"];

function Pill({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "rounded-full px-3 py-1 text-[11px] font-bold ring-1 transition",
        active
          ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] ring-transparent"
          : "bg-white/70 text-[#0B3445]/70 ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
      )}
    >
      {children}
    </button>
  );
}

export default function StudentUniversityLink() {
  useJakartaFont();

  const [links, setLinks] = useState([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(""); const dq = useDebounced(q);
  const [unis, setUnis] = useState([]);
  const [uni, setUni] = useState(null);
  const [detail, setDetail] = useState(null);
  const [f, setF] = useState({ program_id: "", student_number: "", level: "", academic_year: "" });
  const [busy, setBusy] = useState(false);
  const [toast, notify] = useToast();

  const load = () => api.get("/student/university").then((r) => setLinks(r.data.links)).catch(() => {});
  useEffect(() => { load(); }, []);
  useEffect(() => { if (open) api.get("/academic/directory", { params: { q: dq } }).then((r) => setUnis(r.data.universities)).catch(() => {}); }, [open, dq]);
  useEffect(() => { if (uni) api.get(`/academic/directory/${uni.id}`).then((r) => setDetail(r.data)).catch(() => setDetail(null)); }, [uni]);

  const send = async () => {
    setBusy(true);
    try { await api.post("/student/university/request", { university_id: uni.id, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) }); setOpen(false); setUni(null); load(); notify("Demande envoyée à l'établissement"); }
    catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const cancel = (id) => api.delete(`/student/university/${id}`).then(load).catch((e) => notify(errMsg(e), "err"));

  // Années universitaires proposées automatiquement (raccourcis, remplissent le même champ)
  const years = useMemo(() => {
    const y = new Date().getFullYear();
    const start = new Date().getMonth() >= 8 ? y : y - 1;
    return [`${start}-${start + 1}`, `${start + 1}-${start + 2}`];
  }, []);

  const filledCount = ["program_id", "student_number", "level", "academic_year"].filter((k) => f[k]).length;

  const step = (on) =>
    cx("rounded-full px-3 py-1 text-[11px] font-bold", on ? "bg-[#16B8B1]/15 text-[#0F9691] dark:text-[#5EE0DA]" : "bg-[#0B3445]/5 text-[#0B3445]/50 dark:bg-white/10 dark:text-slate-400");

  return (
    <>
      <Card className={cx("p-5", JAKARTA)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className={cx("text-[15px] font-extrabold tracking-tight", INK)}>Mon établissement</h3>
            <p className={cx("mt-0.5 text-[12px] font-medium leading-5", SUB)}>Faites certifier votre statut d'étudiant pour rassurer les recruteurs.</p>
          </div>
          <Btn size="sm" onClick={() => setOpen(true)}>{links.length ? "Ajouter" : "Me rattacher"}</Btn>
        </div>

        {links.length > 0 && (
          <ul className="mt-4 space-y-2">
            {links.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/60 px-3.5 py-3 ring-1 ring-white/90 transition hover:bg-white/90 hover:ring-[#16B8B1]/40 dark:bg-white/[0.04] dark:ring-white/10"
              >
                <Avatar name={l.university?.name} src={l.university?.logo_path} />
                <div className="min-w-0 flex-1">
                  <p className={cx("truncate text-[13px] font-extrabold", INK)}>{l.university?.name}</p>
                  <p className={cx("truncate text-[11.5px] font-medium", MUTED)}>{[l.program?.name, l.level].filter(Boolean).join(" · ") || "Filière non précisée"}</p>
                </div>
                <Badge tone={verifTone[l.verification_status]}>{LABELS.verification[l.verification_status]}</Badge>
                {l.verification_status === "pending" && <Btn size="sm" variant="ghost" onClick={() => cancel(l.id)}>Annuler</Btn>}
              </li>
            ))}
          </ul>
        )}

        <Modal open={open} onClose={() => setOpen(false)} wide title="Me rattacher à mon établissement" subtitle="Le service des stages vérifiera votre demande."
          footer={<><Btn variant="ghost" onClick={() => setOpen(false)}>Annuler</Btn><Btn onClick={send} loading={busy} disabled={!uni}>Envoyer la demande</Btn></>}>
          <div>
            {/* Indicateur d'étape */}
            <div className="mb-4 flex items-center gap-2">
              <span className={step(!uni)}>1 · Établissement</span>
              <span className="h-px w-5 bg-[#16B8B1]/30" />
              <span className={step(!!uni)}>2 · Votre parcours</span>
            </div>

            {!uni ? (
              <>
                <Input autoFocus placeholder="Rechercher votre établissement" value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto pr-1">
                  {unis.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUni(u)}
                      className="flex items-center gap-3 rounded-2xl bg-white/60 px-3 py-2.5 text-left ring-1 ring-white/90 transition hover:bg-white hover:ring-[#16B8B1]/50 dark:bg-white/5 dark:ring-white/10 dark:hover:bg-white/10"
                    >
                      <Avatar name={u.name} src={u.logo_path} />
                      <span className="min-w-0 flex-1">
                        <span className={cx("block truncate text-[13px] font-extrabold", INK)}>{u.name}</span>
                        <span className={cx("block text-[11.5px] font-medium", MUTED)}>{u.city}</span>
                      </span>
                    </button>
                  ))}
                  {unis.length === 0 && <p className={cx("py-6 text-center text-[12.5px] font-medium", MUTED)}>Aucun établissement trouvé.</p>}
                </div>
              </>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#16B8B1]/10 px-3.5 py-3 ring-1 ring-[#16B8B1]/20 sm:col-span-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={uni.name} src={uni.logo_path} />
                    <div className="min-w-0">
                      <p className={cx("truncate text-[14px] font-extrabold", INK)}>{uni.name}</p>
                      {uni.city && <p className={cx("text-[11.5px] font-medium", MUTED)}>{uni.city}</p>}
                    </div>
                  </div>
                  <Btn size="sm" variant="ghost" onClick={() => { setUni(null); setDetail(null); }}>Changer</Btn>
                </div>

                <Field label="Filière">
                  <Select value={f.program_id} onChange={(e) => setF({ ...f, program_id: e.target.value })}>
                    <option value="">—</option>
                    {(detail?.programs || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </Select>
                </Field>

                <Field label="Matricule">
                  <Input value={f.student_number} onChange={(e) => setF({ ...f, student_number: e.target.value })} />
                </Field>

                <div>
                  <Field label="Niveau">
                    <Input value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} placeholder="L3, M1…" />
                  </Field>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {LEVELS.map((l) => <Pill key={l} active={f.level === l} onClick={() => setF({ ...f, level: l })}>{l}</Pill>)}
                  </div>
                </div>

                <div>
                  <Field label="Année universitaire">
                    <Input value={f.academic_year} onChange={(e) => setF({ ...f, academic_year: e.target.value })} placeholder="2026-2027" />
                  </Field>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {years.map((y) => <Pill key={y} active={f.academic_year === y} onClick={() => setF({ ...f, academic_year: y })}>{y}</Pill>)}
                  </div>
                </div>

                <p className={cx("text-[11.5px] font-medium sm:col-span-2", MUTED)}>
                  {filledCount === 0 ? "Ces informations aident l'établissement à vérifier votre statut plus vite." : `${filledCount} information${filledCount > 1 ? "s" : ""} renseignée${filledCount > 1 ? "s" : ""} sur 4.`}
                </p>
              </div>
            )}
          </div>
        </Modal>
        {toast}
      </Card>

      <StudentUniversitySelections />
    </>
  );
}