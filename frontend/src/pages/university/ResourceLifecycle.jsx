import React, { useState } from "react";
import api from "../../services/api";
import { Badge, Btn, Card, Input, LABELS, Modal, Select, SuccessModal, errMsg, fmtDate, resTone, useFetch } from "./ui";

const ACTIONS = {
  draft: [["publish", "Publier"], ["close", "Clôturer"]],
  published: [["suspend", "Suspendre"], ["close", "Clôturer"]],
  suspended: [["resume", "Reprendre"], ["close", "Clôturer"]],
  expired: [["renew", "Renouveler"], ["close", "Clôturer"]],
  closed: [["renew", "Renouveler"]],
};
const EVENTS = { publish: "Publication", suspend: "Suspension", resume: "Reprise", close: "Clôture", renew: "Renouvellement", replace: "Remplacement", expire: "Expiration" };

/** Cycle de vie d'une ressource : statut, remplacement d'étudiant et historique. */
export default function ResourceLifecycle({ offers, onChanged }) {
  const [id, setId] = useState("");
  const offer = offers.find((o) => String(o.id) === id);
  const [dialog, setDialog] = useState(null); // "renew" | "replace" | "history"
  const [form, setForm] = useState({ deadline: "", old_student_id: "", new_student_id: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [failure, setFailure] = useState("");
  const students = useFetch("/university/students", { verification_status: "verified", per_page: 100 });
  const [history, setHistory] = useState([]);

  const send = async (path, body, message) => {
    setBusy(true);
    try {
      await api.post(`/university/resources/${offer.id}/${path}`, body);
      setDialog(null);
      setDone(message);
      onChanged();
    } catch (e) {
      setDialog(null);
      setFailure(errMsg(e));
    } finally { setBusy(false); }
  };
  const run = (action, label) => action === "renew" ? setDialog("renew") : send("transition", { action }, `${label} : ${offer.title}`);
  const showHistory = async () => {
    try {
      const { data } = await api.get(`/university/resources/${offer.id}/history`);
      setHistory(data.history);
      setDialog("history");
    } catch (e) { setFailure(errMsg(e)); }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const inOffer = new Set((offer?.students || []).map((s) => s.id));

  return (
    <Card className="mb-4 flex flex-wrap items-center gap-2 p-3">
      <Select aria-label="Ressource à gérer" value={id} onChange={(e) => setId(e.target.value)} className="!w-full sm:!w-72">
        <option value="">Gérer une ressource…</option>
        {offers.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </Select>
      {offer && (
        <>
          <Badge tone={resTone[offer.status]}>{LABELS.resStatus[offer.status]}</Badge>
          {(ACTIONS[offer.status] || []).map(([a, l], i) => <Btn key={a} size="sm" loading={busy} variant={i === 0 ? "primary" : "ghost"} onClick={() => run(a, l)}>{l}</Btn>)}
          {["draft", "published", "suspended"].includes(offer.status) && <Btn size="sm" variant="ghost" onClick={() => { setForm((f) => ({ ...f, old_student_id: "", new_student_id: "" })); setDialog("replace"); }}>Remplacer un étudiant</Btn>}
          <Btn size="sm" variant="soft" onClick={showHistory}>Historique</Btn>
        </>
      )}

      <Modal open={dialog === "renew"} onClose={() => setDialog(null)} title="Renouveler la ressource" subtitle={offer?.title}
        footer={<Btn loading={busy} disabled={!form.deadline} onClick={() => send("transition", { action: "renew", deadline: form.deadline }, "Ressource renouvelée")}>Renouveler</Btn>}>
        <Input type="date" aria-label="Nouvelle date limite" value={form.deadline} onChange={set("deadline")} />
      </Modal>
      <Modal open={dialog === "replace"} onClose={() => setDialog(null)} title="Remplacer un étudiant" subtitle={offer?.title}
        footer={<Btn loading={busy} disabled={!form.old_student_id || !form.new_student_id} onClick={() => send("replace-student", { old_student_id: Number(form.old_student_id), new_student_id: Number(form.new_student_id) }, "Étudiant remplacé")}>Remplacer</Btn>}>
        <div className="space-y-2">
          <Select value={form.old_student_id} onChange={set("old_student_id")}>
            <option value="">Étudiant à retirer</option>
            {(offer?.students || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select value={form.new_student_id} onChange={set("new_student_id")}>
            <option value="">Remplaçant</option>
            {(students.data?.data || []).filter((s) => !inOffer.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </Select>
        </div>
      </Modal>
      <Modal open={dialog === "history"} onClose={() => setDialog(null)} title="Historique" subtitle={offer?.title}>
        {history.length === 0 ? <p className="text-[13px] text-[#7890A8]">Aucun événement enregistré.</p> : history.map((h) => (
          <p key={h.id} className="border-b border-[#DCEAF2] py-2 text-[12.5px] text-[#16324F] last:border-0 dark:text-slate-200">{fmtDate(h.created_at)} · {EVENTS[h.action] || h.action}{h.note && ` (${h.note})`}</p>
        ))}
      </Modal>
      <SuccessModal open={!!done} title="Enregistré" text={done} onClose={() => setDone("")} />
      <Modal open={!!failure} onClose={() => setFailure("")} title="Action impossible" footer={<Btn onClick={() => setFailure("")}>Fermer</Btn>}>
        <p className="text-[13px] text-[#16324F] dark:text-slate-200">{failure}</p>
      </Modal>
    </Card>
  );
}
