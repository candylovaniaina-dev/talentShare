import React, { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { Avatar, Badge, Btn, Card, Field, Input, Modal, Select, errMsg, useDebounced, useToast, LABELS, verifTone } from "../../pages/university/ui";

/** Carte étudiant : demander le rattachement à son université et suivre le statut.
 *  À placer dans Profile.jsx ou le Dashboard étudiant. */

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}

const LEVELS = ["L1", "L2", "L3", "M1", "M2"];

function Pill({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-[11px] font-medium ring-1 transition ${
        active
          ? "bg-[#16B8B1] text-[#0B1F33] ring-[#16B8B1]"
          : "bg-white text-slate-600 ring-slate-200 hover:text-[#0F9691] hover:ring-[#16B8B1] dark:bg-transparent dark:text-slate-300 dark:ring-white/10"
      }`}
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

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 font-['Plus_Jakarta_Sans',sans-serif]">
        <div>
          <h3 className="text-[14px] font-semibold text-[#0B1F33] dark:text-white">Mon établissement</h3>
          <p className="mt-0.5 text-[12px] text-slate-400">Faites certifier votre statut d'étudiant pour rassurer les recruteurs.</p>
        </div>
        <Btn size="sm" onClick={() => setOpen(true)}>{links.length ? "Ajouter" : "Me rattacher"}</Btn>
      </div>

      {links.length > 0 && (
        <ul className="mt-4 space-y-2 font-['Plus_Jakarta_Sans',sans-serif]">
          {links.map((l) => (
            <li
              key={l.id}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-3.5 py-3 ring-1 ring-slate-200/70 transition hover:ring-[#16B8B1]/40 dark:bg-white/[0.04] dark:ring-white/10"
            >
              <Avatar name={l.university?.name} src={l.university?.logo_path} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{l.university?.name}</p>
                <p className="truncate text-[11.5px] text-slate-400">{[l.program?.name, l.level].filter(Boolean).join(" · ") || "Filière non précisée"}</p>
              </div>
              <Badge tone={verifTone[l.verification_status]}>{LABELS.verification[l.verification_status]}</Badge>
              {l.verification_status === "pending" && <Btn size="sm" variant="ghost" onClick={() => cancel(l.id)}>Annuler</Btn>}
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={() => setOpen(false)} wide title="Me rattacher à mon établissement" subtitle="Le service des stages vérifiera votre demande."
        footer={<><Btn variant="ghost" onClick={() => setOpen(false)}>Annuler</Btn><Btn onClick={send} loading={busy} disabled={!uni}>Envoyer la demande</Btn></>}>
        <div className="font-['Plus_Jakarta_Sans',sans-serif]">
          {/* Indicateur d'étape */}
          <div className="mb-4 flex items-center gap-2 text-[11px] font-medium text-slate-400">
            <span className={`rounded-full px-2.5 py-1 ${!uni ? "bg-[#16B8B1]/15 text-[#0F9691]" : "bg-slate-100 dark:bg-white/10"}`}>1 · Établissement</span>
            <span className="h-px w-5 bg-slate-200 dark:bg-white/10" />
            <span className={`rounded-full px-2.5 py-1 ${uni ? "bg-[#16B8B1]/15 text-[#0F9691]" : "bg-slate-100 dark:bg-white/10"}`}>2 · Votre parcours</span>
          </div>

          {!uni ? (
            <>
              <Input autoFocus placeholder="Rechercher votre établissement" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="mt-3 grid max-h-64 gap-1.5 overflow-y-auto pr-1">
                {unis.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setUni(u)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 ring-[#E4EBF1] transition hover:bg-[#F3F6FC] hover:ring-[#16B8B1]/50 dark:ring-white/10 dark:hover:bg-white/5"
                  >
                    <Avatar name={u.name} src={u.logo_path} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{u.name}</span>
                      <span className="block text-[11.5px] text-slate-400">{u.city}</span>
                    </span>
                  </button>
                ))}
                {unis.length === 0 && <p className="py-6 text-center text-[12.5px] text-slate-400">Aucun établissement trouvé.</p>}
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 sm:col-span-2 dark:bg-white/5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={uni.name} src={uni.logo_path} />
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#0B1F33] dark:text-white">{uni.name}</p>
                    {uni.city && <p className="text-[11.5px] text-slate-400">{uni.city}</p>}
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

              <p className="text-[11.5px] text-slate-400 sm:col-span-2">
                {filledCount === 0 ? "Ces informations aident l'établissement à vérifier votre statut plus vite." : `${filledCount} information${filledCount > 1 ? "s" : ""} renseignée${filledCount > 1 ? "s" : ""} sur 4.`}
              </p>
            </div>
          )}
        </div>
      </Modal>
      {toast}
    </Card>
  );
}