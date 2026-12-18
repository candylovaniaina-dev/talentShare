import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Check, Eye, FileText, Loader2, Search, Wand2, X } from "lucide-react";
import api from "../../services/api";
import { Avatar, cx, errMsg, fmtDate } from "./ui";
import PlacementHeader from "./PlacementHeader";

/* ---------- Thème Aqua partagé ---------- */
export const GLASS = "rounded-[26px] border border-white bg-white/70 shadow-[0_22px_45px_-34px_rgba(11,110,130,0.6)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]";
export const SOFT = "rounded-[20px] border border-white bg-gradient-to-br from-white/90 to-[#E6FAF8]/80 dark:border-white/10 dark:from-white/5 dark:to-white/5";
export const INK = "text-[#0B2235] dark:text-white";
export const MUTED = "text-[#66829A] dark:text-slate-400";
export const BTN = "inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#7CEDE5] to-[#1FBDB6] px-4 py-2.5 text-[12.5px] font-medium text-[#06303A] shadow-[0_14px_24px_-15px_rgba(22,184,177,1)] transition hover:-translate-y-px hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F9691] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none";
export const CHIP = "inline-flex items-center gap-1 rounded-full bg-[#DDF6F4] px-2.5 py-1 text-[11px] font-medium text-[#0F7F7A] dark:bg-white/10 dark:text-[#7CEDE5]";
export const PILL = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium";

export function Ring({ value = 0, size = 56, label }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `conic-gradient(#16B8B1 ${v}%, #D9EEF2 0)` }}
      role="img" aria-label={`${label || "Progression"} : ${v}%`}>
      <span className={cx("grid place-items-center rounded-full bg-white font-semibold dark:bg-[#0E2A3D]", INK)} style={{ width: size - 12, height: size - 12, fontSize: size / 4.4 }}>{v}%</span>
    </span>
  );
}

/* ---------- Suivi d'une demande (l'université est spectatrice) ---------- */
const STEPS = ["Intérêt", "Examen", "Entretien", "Confirmation", "Convention"];

/* Étape et message déduits des données réelles.
 * L'entreprise décide, l'étudiant confirme : l'université ne peut répondre qu'à une question de l'entreprise. */
function stateOf(s) {
  const booked = s.slots?.find((x) => x.status === "booked");
  const when = booked && new Date(booked.starts_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  if (s.status === "confirmed") return { step: 5, text: s.convention_id ? "Convention tripartite créée" : "Placement confirmé" };
  if (s.status === "retained") return { step: 3, text: "Retenu : confirmation de l'étudiant attendue" };
  if (s.status === "interview_requested") return { step: 2, text: booked ? `Entretien le ${when}` : s.slots?.length ? "Créneaux proposés à l'étudiant" : "Créneaux attendus de l'entreprise" };
  if (s.status === "info_requested") return { step: 1, text: s.company_comment || "L'entreprise demande des informations", act: "answer" };
  if (["refused", "unavailable"].includes(s.status)) return { step: 1, text: s.status === "refused" ? "Non retenu" : "Indisponible", stop: true };
  return { step: 1, text: s.status === "waitlisted" ? "Sur liste d'attente" : "L'entreprise étudie le profil" };
}

export function Track({ request, photos, canWrite, onDecline, onOpen, notify, onChanged }) {
  const [data, setData] = useState(null);
  const [answer, setAnswer] = useState({});
  const [busy, setBusy] = useState(null);
  const url = `/university/resources/requests/${request.id}`;
  const load = useCallback(() => api.get(`${url}/selection`).then((r) => setData(r.data)).catch(() => {}), [url]);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (student, action) => {
    setBusy(student);
    try {
      const r = await api.put(`${url}/students/${student}`, { action, comment: answer[student] || null });
      setData(r.data);
      onChanged();
    } catch (e) { notify(errMsg(e), "err"); }
    setBusy(null);
  };

  const students = data?.students || [];
  const untouched = students.every((s) => s.status === "pending");
  const running = students.map(stateOf).filter((s) => !s.stop);
  const progress = running.length ? (running.reduce((t, s) => t + s.step, 0) / (running.length * STEPS.length)) * 100 : 0;
  const todo = students.filter((s) => s.status === "info_requested").length;
  const lastOf = (sid) => (data?.history || []).find((h) => h.student_id === sid && h.comment);

  return (
    <article className={cx(GLASS, "p-5")}>
      <header className="flex items-center gap-3">
        <Avatar name={request.company?.name} src={request.company?.logo_url} size={48} />
        <div className="min-w-0 flex-1">
          <h3 className={cx("truncate text-[15px] font-semibold", INK)}>{request.company?.name}</h3>
          <p className={cx("truncate text-[12px]", MUTED)}>{(request.offer?.title || "").replace(/^\d+\s+étudiant(\(e\))?s?(\(s\))?\s+(en\s+)?/i, "")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className={CHIP}>{students.length} étudiant{students.length > 1 ? "s" : ""}</span>
            <span className={CHIP}>Reçue le {fmtDate(request.created_at)}</span>
            <span className={cx(PILL, "bg-sky-50 text-sky-700")}><Eye size={11} />Suivi</span>
            {todo > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-700">{todo} question{todo > 1 ? "s" : ""} à traiter</span>}
          </div>
        </div>
        <Ring value={progress} label="Avancement du placement" />
        <button type="button" onClick={() => onOpen(request.id)} className={BTN}>Ouvrir le suivi</button>
      </header>

      {!data && <Loader2 size={18} className="mx-auto mt-5 animate-spin text-[#16B8B1]" />}

      {students.map((s) => {
        const st = stateOf(s);
        const last = lastOf(s.id);
        return (
          <div key={s.id} className={cx(SOFT, "mt-4 p-4")}>
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name={s.name} src={photos[s.id]} size={46} round="rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className={cx("truncate text-[13.5px] font-semibold", INK)}>{s.name}</p>
                <p className={cx("text-[11.5px]", MUTED)}>{[s.program, s.level].filter(Boolean).join(", ")}</p>
              </div>
              <span className={cx(CHIP, st.stop && "!bg-rose-50 !text-rose-600")}>{st.text}</span>
            </div>

            <ol className="mt-4 flex">
              {STEPS.map((label, i) => (
                <li key={label} className="relative flex-1 text-center">
                  {i > 0 && <span className={cx("absolute right-1/2 top-3 h-1 w-full -translate-y-1/2", i <= st.step && !st.stop ? "bg-[#16B8B1]" : "bg-[#D5ECF0]")} />}
                  <span className={cx("relative mx-auto grid h-6 w-6 place-items-center rounded-full text-[10px] font-medium",
                    i < st.step ? "bg-[#16B8B1] text-white" : i === st.step && !st.stop ? "bg-white text-[#0F9691] ring-4 ring-[#16B8B1]/30" : "bg-white text-slate-400")}>
                    {i < st.step ? <Check size={13} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cx("mt-1.5 block truncate text-[10.5px] font-semibold", i <= st.step ? INK : MUTED)}>{label}</span>
                </li>
              ))}
            </ol>

            {last && st.act !== "answer" && <p className={cx("mt-3 truncate text-[11.5px] font-medium", MUTED)}>Dernier échange : {last.comment}</p>}

            {s.convention_id && (
              <Link to={`/conventions/${s.convention_id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1.5 text-[12px] font-bold text-teal-800 transition hover:bg-teal-100">
                <FileText size={13} />Ouvrir la convention
              </Link>
            )}

            {canWrite && st.act === "answer" && (
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <input value={answer[s.id] || ""} onChange={(e) => setAnswer({ ...answer, [s.id]: e.target.value })} placeholder="Votre réponse à l'entreprise"
                  className="min-w-0 flex-1 rounded-2xl bg-white px-3 py-2 text-[12.5px] text-[#0B2235] outline-none ring-1 ring-[#CBE3E8] focus:ring-2 focus:ring-[#16B8B1]" />
                <button type="button" className={BTN} onClick={() => act(s.id, "answer")} disabled={busy === s.id || !answer[s.id]?.trim()}>
                  {busy === s.id && <Loader2 size={14} className="animate-spin" />}Envoyer la réponse
                </button>
              </div>
            )}
          </div>
        );
      })}

      {canWrite && data && request.status === "pending" && untouched && (
        <button type="button" onClick={() => onDecline(request)} className="mt-3 text-[12px] font-medium text-slate-400 hover:text-rose-500">Clôturer cette demande</button>
      )}
    </article>
  );
}

/* ---------- Proposition automatique ---------- */
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export function MatchModal({ need, photos, taken, onClose, onSent, notify }) {
  const [matches, setMatches] = useState(null);
  const [picked, setPicked] = useState([]);
  const [type, setType] = useState("stage");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const isOff = (m) => m.mission_conflict || taken.has(m.student_id);
  const best = (list) => list.filter((m) => !isOff(m) && m.total > 0).slice(0, 3).map((m) => m.student_id);

  useEffect(() => {
    api.get(`/university/resources/needs/${need.id}/matches`)
      .then((r) => { const list = r.data.matches || []; setMatches(list); setPicked(best(list)); })
      .catch((e) => { setMatches([]); notify(errMsg(e), "err"); });
  }, [need.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    setBusy(true);
    const months = parseInt(need.duration, 10);
    try {
      await api.post("/university/resources", {
        title: `Réponse : ${need.title}`.slice(0, 200), type, student_ids: picked,
        skills: (need.skills || []).slice(0, 20), target_company_id: need.company.id, resource_request_id: need.id,
        available_from: inDays(30), deadline: inDays(15), duration_months: months >= 1 && months <= 60 ? months : null,
        description: `${picked.length} étudiant(s) vérifié(s) proposé(s) pour votre besoin « ${need.title} ».`,
      });
      onSent();
    } catch (e) { notify(errMsg(e), "err"); setBusy(false); }
  };

  const shown = (matches || []).filter((m) => m.name?.toLowerCase().includes(q.toLowerCase()));

  return createPortal(
    <div className="fixed inset-0 z-[9500] grid place-items-center bg-[#0B3445]/35 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-md" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={need.title} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[30px] bg-[#F1FAFC] shadow-2xl dark:bg-[#0E2A3D]">
        <header className="flex items-start gap-3 bg-gradient-to-br from-[#C9F3F5] via-[#D5E9FF] to-[#E7E0FF] p-5">
          <Avatar name={need.company?.name} src={need.company?.logo_url} size={50} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-semibold text-[#0B2235]">{need.title}</h2>
            <p className="text-[12px] text-[#3F6077]">{need.company?.name}{need.duration ? `, durée : ${need.duration}` : ""}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{(need.skills || []).slice(0, 6).map((s, i) => <span key={i} className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#0F7F7A]">{s.name || s}</span>)}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-xl bg-white/80 p-2 text-[#0B2235]"><X size={16} /></button>
        </header>

        <div className="flex gap-2 px-4 pt-4">
          <label className="flex flex-1 items-center gap-2 rounded-2xl bg-white px-3 dark:bg-white/10">
            <Search size={14} className="text-[#0F9691]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un étudiant" className={cx("w-full bg-transparent py-2.5 text-[12.5px] outline-none", INK)} />
          </label>
          <button type="button" onClick={() => setPicked(best(matches || []))} className={BTN}><Wand2 size={14} />Sélection automatique</button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
          {!matches && <Loader2 className="mx-auto animate-spin text-[#16B8B1]" />}
          {matches?.length === 0 && <p className={cx("py-8 text-center text-[13px]", MUTED)}>Aucun étudiant vérifié en recherche avec un compte actif.</p>}
          {shown.map((m) => {
            const off = isOff(m);
            const on = picked.includes(m.student_id);
            return (
              <button key={m.student_id} type="button" disabled={off} aria-pressed={on}
                onClick={() => setPicked(on ? picked.filter((i) => i !== m.student_id) : [...picked, m.student_id])}
                className={cx("flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition disabled:opacity-50", on ? "bg-[#E4FAF8] ring-2 ring-[#16B8B1] dark:bg-white/10" : "bg-white ring-[#DCEAF2] dark:bg-white/5")}>
                <Avatar name={m.name} src={photos[m.student_id]} size={46} round="rounded-2xl" />
                <span className="min-w-0 flex-1">
                  <span className={cx("block truncate text-[13px] font-semibold", INK)}>{m.name}</span>
                  <span className={cx("block truncate text-[11.5px]", MUTED)}>
                    {taken.has(m.student_id) ? "Déjà proposé dans une ressource" : m.mission_conflict ? "Mission sur la même période" : m.matched_skills?.join(", ") || "Aucune compétence commune"}
                  </span>
                </span>
                <Ring value={m.total || 0} size={46} label="Compatibilité" />
              </button>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-[#DCEAF2] p-4 dark:border-white/10">
          {[["stage", "Stage"], ["alternance", "Alternance"], ["premier_emploi", "Emploi"], ["mission", "Mission"]].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setType(id)} aria-pressed={type === id} className={cx("rounded-full px-3 py-1.5 text-[11.5px] font-medium", type === id ? "bg-[#0F9691] text-white" : "bg-white text-[#36536B]")}>{label}</button>
          ))}
          <button type="button" onClick={send} disabled={busy || !picked.length} className={cx(BTN, "ml-auto")}>
            {busy && <Loader2 size={14} className="animate-spin" />}Envoyer {picked.length} profil{picked.length > 1 ? "s" : ""}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Besoins ouverts ---------- */
export const KINDS = {
  stage: { id: "stage", label: "Stage", icon: FileText, tint: "from-[#7CEDE5] to-[#1FBDB6]" },
  alternance: { id: "alternance", label: "Alternance", icon: FileText, tint: "from-[#A8D8FF] to-[#4A90E2]" },
  premier_emploi: { id: "premier_emploi", label: "Emploi", icon: FileText, tint: "from-[#D5C8FF] to-[#8B6FE8]" },
  mission: { id: "mission", label: "Mission", icon: FileText, tint: "from-[#FFD59E] to-[#F5A623]" },
  autre: { id: "autre", label: "Autre", icon: FileText, tint: "from-[#DCEAF2] to-[#9FB8C8]" },
};

function KindTile({ kind, small }) {
  const k = KINDS[kind] || KINDS.autre;
  const Icon = k.icon;
  return (
    <span className={cx("grid place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm", k.tint, small ? "h-7 w-7" : "h-10 w-10")}>
      <Icon size={small ? 14 : 18} />
    </span>
  );
}

export function NeedCard({ need, photos, taken, onMatch, onOpen }) {
  const kind = KINDS[need.kind] || KINDS.autre;
  return (
    <article className={cx(GLASS, "relative p-4")}>
      <div className="flex items-start gap-3">
        <KindTile kind={need.kind} />
        <div className="min-w-0 flex-1">
          <h3 className={cx("truncate text-[14px] font-semibold", INK)}>{need.title}</h3>
          <p className={cx("truncate text-[11.5px]", MUTED)}>{need.company?.name}{need.duration ? ` · ${need.duration}` : ""}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {kind.id !== "autre" && (
              <span className={cx(PILL, "text-[#0F7F7A]")}>
                <kind.icon size={12} />
                {kind.label}
              </span>
            )}
            {(need.skills || []).slice(0, 4).map((s, i) => (
              <span key={i} className={CHIP}>{s.name || s}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => onOpen(need)} className="rounded-xl bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#36536B] ring-1 ring-[#DCEAF2]">Détails</button>
        <button type="button" onClick={() => onMatch(need)} className={cx(BTN, "!px-3 !py-1.5 !text-[11.5px]")}>
          <Wand2 size={13} />Proposer
        </button>
      </div>
    </article>
  );
}