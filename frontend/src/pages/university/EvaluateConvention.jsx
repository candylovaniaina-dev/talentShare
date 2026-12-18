import React, { useState } from "react";
import api from "../../services/api";
import { Btn, Modal, Select, SuccessModal, Textarea, errMsg } from "./ui";

/** Évaluation de fin : visible pour une convention signée ou archivée et terminée. */
export default function EvaluateConvention({ convention: c }) {
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState("5");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const ended = c.end_date && String(c.end_date).slice(0, 10) < new Date().toLocaleDateString("en-CA");
  if (!["signed", "archived"].includes(c.status) || !ended) return null;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/university/conventions/${c.id}/evaluation`, { score: Number(score), comment: comment || null });
      setOpen(false);
      setDone(true);
    } catch (e) { setError(errMsg(e)); }
    finally { setBusy(false); }
  };

  return (
    <>
      <Btn size="sm" variant="soft" onClick={() => setOpen(true)}>Évaluer</Btn>
      <Modal open={open} onClose={() => setOpen(false)} title="Évaluer la collaboration" subtitle={c.title}
        footer={<Btn loading={busy} onClick={save}>Enregistrer</Btn>}>
        <div className="space-y-2">
          <Select aria-label="Note" value={score} onChange={(e) => setScore(e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
          </Select>
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Commentaire (facultatif)" />
          {error && <p className="text-[12.5px] text-rose-600">{error}</p>}
        </div>
      </Modal>
      <SuccessModal open={done} title="Évaluation enregistrée" text={c.title} onClose={() => setDone(false)} />
    </>
  );
}
