import React, { useEffect, useState } from "react";
import api from "../../services/api";
import { errMsg } from "../../pages/university/ui";
import { Badge, Btn, Card } from "./uniKit";
import { cx, INK, MUTED, SUB } from "./uniShared";

/** Propositions retenues pour l'étudiant : confirmer sa disponibilité et choisir un créneau d'entretien. */
export default function StudentUniversitySelections() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.get("/student/university-selections").then((r) => setRows(r.data.selections || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const call = async (req, ok) => {
    setBusy(true);
    try { await req(); setMsg(ok); load(); } catch (e) { setMsg(errMsg(e)); } finally { setBusy(false); }
  };

  if (rows.length === 0) return null;

  return (
    <Card className="mt-4 p-5">
      <h3 className={cx("text-[15px] font-extrabold tracking-tight", INK)}>Propositions qui vous concernent</h3>
      {msg && <p role="status" className={cx("mt-2 text-[12.5px] font-semibold", SUB)}>{msg}</p>}
      <ul className="mt-3 space-y-2.5">
        {rows.map((s) => {
          const waiting = s.student_available === null && ["retained", "interview_requested"].includes(s.status);
          const booked = s.slots.some((x) => x.status === "booked");
          return (
            <li key={s.id} className="rounded-2xl bg-white/60 p-3.5 ring-1 ring-white/90 dark:bg-white/[0.04] dark:ring-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={cx("truncate text-[13px] font-extrabold", INK)}>{s.title}</p>
                  <p className={cx("text-[11.5px] font-medium", MUTED)}>{s.company?.name}</p>
                </div>
                <Badge tone={s.status === "confirmed" ? "emerald" : "teal"}>
                  {{ retained: "Profil retenu", interview_requested: "Entretien demandé", confirmed: "Placement confirmé" }[s.status]}
                </Badge>
              </div>
              {s.status === "interview_requested" && !booked && s.slots.filter((x) => x.status === "proposed").map((x) => (
                <div key={x.id} className="mt-2 flex items-center justify-between gap-2 text-[12.5px]">
                  <span className={SUB}>{new Date(x.starts_at).toLocaleString("fr-FR")}{x.location && ` · ${x.location}`}</span>
                  <Btn size="sm" disabled={busy} onClick={() => call(() => api.put(`/student/university-selections/${s.id}/slots/${x.id}`), "Créneau réservé.")}>Choisir</Btn>
                </div>
              ))}
              {booked && <p className={cx("mt-2 text-[12.5px] font-semibold", SUB)}>Entretien le {new Date(s.slots.find((x) => x.status === "booked").starts_at).toLocaleString("fr-FR")}</p>}
              {waiting && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn size="sm" disabled={busy} onClick={() => call(() => api.put(`/student/university-selections/${s.id}/availability`, { available: true }), "Disponibilité confirmée.")}>Je suis disponible</Btn>
                  <Btn size="sm" variant="ghost" disabled={busy} onClick={() => call(() => api.put(`/student/university-selections/${s.id}/availability`, { available: false }), "Indisponibilité enregistrée.")}>Je ne suis pas disponible</Btn>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
