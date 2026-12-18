import React, { useState } from "react";
import { CalendarClock, Clock, FileText, MapPin, MessageCircle, Phone, Plus, Trash2, UserCheck, UserX, Video } from "lucide-react";
import api from "../../services/api";
import { cx, JAKARTA, useJakartaFont } from "../../components/university/uniShared";
import { HistoryTimeline, Pipeline, SectionTitle, SlotList, STATUS_LABEL, badgeTone, toDate } from "../../components/university/InterviewParts";
import { Btn, ErrorState, FullScreenSuccess, Modal, Spinner, Textarea, errMsg, useFetch } from "./ui";

/* src/pages/university/SelectionPanel.jsx
 * Flux : l'ENTREPRISE décide (entretien, retenir, refuser…), l'ÉTUDIANT choisit le créneau et confirme sa disponibilité,
 * l'UNIVERSITÉ suit en spectatrice. Le lien de visio est généré quand l'étudiant choisit son créneau. */

const STEP = { pending: 1, waitlisted: 1, info_requested: 1, interview_requested: 2, retained: 3, confirmed: 4 };
const MAX_PENDING = 5;

const ACTIONS = {
  interview_requested: ["Organiser un entretien", "Proposer des créneaux", CalendarClock],
  slot: ["Ajouter des créneaux", "Proposer d'autres dates", Plus],
  retained: ["Retenir", "Souhaite accueillir l'étudiant", UserCheck],
  info_requested: ["Demander des infos", "Question à l'université", MessageCircle],
  waitlisted: ["Liste d'attente", "Garder pour plus tard", Clock],
  refused: ["Refuser", "Ne pas poursuivre", UserX],
  answer: ["Répondre", "Envoyer les précisions", MessageCircle],
  unavailable: ["Signaler un empêchement", "L'étudiant ne peut plus participer", UserX],
};

/* [libellé, icône, placeholder, clé API] */
const MODES = [
  ["Visio", Video, "Lien de la réunion (facultatif : un lien est créé automatiquement)", "video"],
  ["Présentiel", MapPin, "Adresse, salle", "onsite"],
  ["Téléphone", Phone, "Numéro à appeler", "phone"],
];

const SUGGESTED_HOURS = ["09:00", "10:30", "14:00", "15:30", "17:00"];

const pad = (n) => String(n).padStart(2, "0");
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const longDate = (v) =>
  new Date(v).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

const fieldBox =
  "w-full rounded-xl border border-[#DCEAF2] bg-white px-3 py-2.5 text-[12.5px] font-semibold text-[#0B2235] outline-none transition focus:border-[#16B8B1] focus:ring-2 focus:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-white/5 dark:text-white";

const chipBtn = (on) =>
  cx(
    "inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-bold transition",
    on
      ? "border-[#16B8B1] bg-[#EAF9F8] text-[#0B3445]"
      : "border-[#DCEAF2] bg-white text-[#36536B] hover:border-[#16B8B1]/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
  );

const pendingCount = (s) => (s.slots || []).filter((x) => x.status === "proposed" && toDate(x.starts_at) > new Date()).length;
const hasBooked = (s) => (s.slots || []).some((x) => x.status === "booked");

/* Planificateur de créneaux (entreprise) */
function Planner({ form, setForm }) {
  const [day, setDay] = useState(todayISO());
  const [time, setTime] = useState("09:00");
  const mode = MODES.find((m) => m[0] === form.mode) || MODES[0];
  const full = form.slots.length >= form.max;

  const addSlot = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return;
    const iso = `${dateStr}T${timeStr}`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime()) || d <= new Date()) return;
    if (form.slots.includes(iso) || full) return;
    setForm((f) => ({ ...f, slots: [...f.slots, iso].sort() }));
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#66829A]">Format</p>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(([label, Icon]) => (
            <button key={label} type="button" aria-pressed={form.mode === label}
              onClick={() => setForm({ ...form, mode: label, place: "" })}
              className={cx(chipBtn(form.mode === label), "flex flex-col items-center gap-1.5 py-2.5")}>
              <Icon size={17} className="text-[#0F9691]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <input type="text" placeholder={mode[2]} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} className={cx(fieldBox, "mt-2")} />
        {form.mode === "Visio" && !form.place.trim() && (
          <p className="mt-1.5 text-[11.5px] font-semibold text-[#0F7F7A]">Le lien de visio sera généré automatiquement quand l'étudiant choisira son créneau.</p>
        )}
      </div>

      <div className="rounded-2xl border border-[#DCEAF2] bg-[#F7FCFC] p-3.5 dark:border-white/10 dark:bg-white/5">
        <p className="mb-2 text-[12px] font-bold text-[#0B2235] dark:text-white">Choisir une date et une heure</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-[#66829A]">Date souhaitée</span>
            <input type="date" min={todayISO()} value={day} onChange={(e) => setDay(e.target.value)} className={fieldBox} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-[#66829A]">Heure</span>
            <div className="flex gap-2">
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldBox} />
              <button type="button" disabled={!day || !time || full} onClick={() => addSlot(day, time)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0F9691] px-3 py-2 text-[12px] font-bold text-white transition hover:bg-[#0C7F7B] disabled:opacity-40">
                <Plus size={14} /> Ajouter
              </button>
            </div>
          </label>
        </div>
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-semibold text-[#66829A]">Heures suggérées</p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_HOURS.map((h) => {
              const active = form.slots.includes(`${day}T${h}`);
              return (
                <button key={h} type="button" disabled={!day || active || full} onClick={() => addSlot(day, h)}
                  className={cx(chipBtn(active), "px-2.5 py-1.5 text-[11.5px] disabled:opacity-40")}>
                  {h}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {form.slots.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#66829A]">Nouveaux créneaux ({form.slots.length}/{form.max})</p>
          <ul className="space-y-2">
            {form.slots.map((v) => (
              <li key={v} className="flex items-center gap-2 rounded-xl border border-[#DCEAF2] bg-white px-3 py-2 text-[12.5px] font-semibold capitalize text-[#0B3445] dark:border-white/10 dark:bg-white/5 dark:text-white">
                <CalendarClock size={15} className="shrink-0 text-[#0F9691]" />
                <span className="flex-1">{longDate(v)}</span>
                <button type="button" aria-label="Retirer ce créneau" onClick={() => setForm({ ...form, slots: form.slots.filter((x) => x !== v) })}
                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function SelectionPanel({ id, role = "university", canWrite = true, onChanged, showHistory = true }) {
  useJakartaFont();
  const uni = role === "university";
  const base = uni ? `/university/resources/requests/${id}` : `/company/university-interests/${id}`;
  const { data, loading, error, reload } = useFetch(uni ? `${base}/selection` : base);
  const [form, setForm] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState("");

  if (loading && !data) return <Spinner />;
  if (error && !data) return <ErrorState compact message={error} onRetry={reload} />;

  /* Entreprise : toutes les décisions. Université : répondre à une question, ou signaler un empêchement. */
  const actions = (s) => {
    if (!canWrite || ["confirmed", "unavailable"].includes(s.status)) return [];
    if (!uni) {
      const list = ["interview_requested", "retained", "info_requested", "waitlisted", "refused"].filter((k) => k !== s.status);
      if (s.status !== "interview_requested") return list;
      const canAdd = !hasBooked(s) && pendingCount(s) < MAX_PENDING;
      return [...(canAdd ? ["slot"] : []), ...list];
    }
    return [...(s.status === "info_requested" ? ["answer"] : []), ...(s.status !== "refused" ? ["unavailable"] : [])];
  };

  const planning = !uni && (form?.key === "slot" || form?.key === "interview_requested");
  const needsText = form?.key === "answer" || form?.key === "info_requested";
  const start = (student, key) => {
    setText("");
    setForm({ student, key, mode: "Visio", place: "", slots: [], max: Math.max(1, MAX_PENDING - pendingCount(student)) });
  };

  const submit = async () => {
    setBusy(true);
    const url = `${base}/students/${form.student.id}`;
    try {
      if (form.key !== "slot") {
        await api.put(url, uni ? { action: form.key, comment: text || null } : { decision: form.key, comment: text || null });
      }
      if (planning && form.slots.length) {
        const mode = MODES.find((m) => m[0] === form.mode)[3];
        const place = form.place.trim();
        await api.post(`${url}/slots`, {
          mode,
          location: mode === "video" ? null : place || null,
          meeting_url: mode === "video" && /^https?:\/\//.test(place) ? place : null,
          slots: form.slots.map((v) => ({ starts_at: new Date(v).toISOString() })),
        });
      }
      setResult(`${ACTIONS[form.key][0]} : ${form.student.name}`);
    } catch (e) {
      setFailure(errMsg(e));
    } finally {
      setForm(null);
      setBusy(false);
      reload();
      onChanged?.();
    }
  };

  const students = data?.students || [];
  const name = (sid) => students.find((s) => s.id === sid)?.name || "Étudiant remplacé";

  return (
    <section className={cx(JAKARTA, "space-y-4 font-['Plus_Jakarta_Sans',sans-serif]")}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">Suivi de la sélection</h2>
        <span className="rounded-full bg-[#EAF9F8] px-3 py-1 text-[11.5px] font-bold text-[#0F7F7A]">
          {students.filter((s) => s.status === "confirmed").length} sur {students.length} confirmé(s)
        </span>
      </div>

      {students.map((s) => {
        const step = STEP[s.status] || 0;
        const acts = actions(s);
        const main = acts.filter((k) => !(uni && k === "unavailable"));
        const canReport = uni && acts.includes("unavailable");
        const proposedCount = pendingCount(s);
        return (
          <article key={s.id} className="overflow-hidden rounded-2xl border border-[#DCEAF2] bg-white shadow-sm dark:border-white/10 dark:bg-white/5">
            <header className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-extrabold text-[#0B2235] dark:text-white">{s.name}</p>
                <p className="text-[12px] font-medium text-[#66829A]">{[s.program, s.level].filter(Boolean).join(" · ") || "Filière non précisée"}</p>
              </div>
              <span className={cx("rounded-full px-3 py-1 text-[11.5px] font-bold", badgeTone(s.status))}>{STATUS_LABEL[s.status] || s.status}</span>
            </header>

            {step > 0 && <div className="px-5 pb-4"><Pipeline step={step} /></div>}

            <section className="border-t border-[#E6EFF4] px-5 py-4 dark:border-white/10">
              <SectionTitle>Entretien{s.slots?.length ? ` · ${s.slots.length} créneau${s.slots.length > 1 ? "x" : ""}` : ""}</SectionTitle>
              {s.slots?.length > 0 ? (
                <SlotList slots={s.slots} showLink={!uni} />
              ) : (
                <p className="text-[12.5px] font-medium text-[#66829A]">
                  {s.status === "interview_requested"
                    ? uni ? "L'entreprise n'a pas encore proposé de créneau." : "Aucun créneau proposé. Utilisez « Ajouter des créneaux »."
                    : "Aucun entretien programmé."}
                </p>
              )}
              {!uni && s.status === "interview_requested" && s.slots?.length > 0 && !hasBooked(s) && (
                <p className="mt-2 text-[11.5px] font-medium text-[#66829A]">
                  L'étudiant voit les {proposedCount} créneau{proposedCount > 1 ? "x" : ""} en attente et choisit celui qui lui convient.
                </p>
              )}
            </section>

            {s.status === "retained" && !s.student_available && (
              <section className="border-t border-[#E6EFF4] px-5 py-4 dark:border-white/10">
                <SectionTitle>Confirmation de l'étudiant</SectionTitle>
                <p className="text-[12.5px] font-medium text-[#36536B] dark:text-slate-300">
                  En attente de sa disponibilité. La convention tripartite sera créée automatiquement.
                </p>
              </section>
            )}

            {(s.company_comment || s.university_comment) && (
              <section className="border-t border-[#E6EFF4] px-5 py-4 dark:border-white/10">
                <SectionTitle>Échanges</SectionTitle>
                <div className="space-y-1.5 text-[12.5px] font-medium text-[#36536B] dark:text-slate-300">
                  {s.company_comment && <p><b className="text-[#0B2235] dark:text-white">Entreprise :</b> {s.company_comment}</p>}
                  {s.university_comment && <p><b className="text-[#0B2235] dark:text-white">Université :</b> {s.university_comment}</p>}
                </div>
              </section>
            )}

            {s.convention_id && (
              <section className="border-t border-[#E6EFF4] px-5 py-4 dark:border-white/10">
                <a href={`/conventions/${s.convention_id}`} className="inline-flex items-center gap-2 rounded-xl bg-[#EAF9F8] px-4 py-2.5 text-[12.5px] font-bold text-[#0F7F7A] transition hover:bg-[#DDF3F1]">
                  <FileText size={15} />Ouvrir la convention tripartite
                </a>
              </section>
            )}

            {(main.length > 0 || canReport) && (
              <section className="border-t border-[#E6EFF4] bg-[#F8FCFD] px-5 py-4 dark:border-white/10 dark:bg-white/[0.03]">
                <SectionTitle>{uni ? "Réponse à l'entreprise" : "Décision de l'entreprise"}</SectionTitle>
                <div className="grid gap-2 sm:grid-cols-2">
                  {main.map((key, i) => {
                    const [title, hint, Icon] = ACTIONS[key];
                    const primary = i === 0;
                    const danger = key === "refused";
                    return (
                      <button key={key} type="button" onClick={() => start(s, key)}
                        className={cx("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
                          primary ? "border-[#16B8B1]/60 bg-white text-[#0B3445] hover:border-[#16B8B1] sm:col-span-2 dark:bg-[#16B8B1]/15 dark:text-white"
                            : "border-[#DCEAF2] bg-white text-[#0B3445] hover:border-[#16B8B1]/60 dark:border-white/10 dark:bg-white/5 dark:text-white")}>
                        <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", primary ? "bg-[#16B8B1] text-white" : "bg-slate-100 text-[#0F9691] dark:bg-white/10")}>
                          <Icon size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cx("block text-[12.5px] font-extrabold leading-tight", danger && "text-rose-600")}>{title}</span>
                          <span className="block text-[11px] font-semibold text-[#66829A] dark:text-slate-300">{hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {canReport && (
                  <button type="button" onClick={() => start(s, "unavailable")} className="mt-3 text-[11.5px] font-semibold text-slate-400 underline-offset-2 transition hover:text-rose-500 hover:underline">
                    {ACTIONS.unavailable[0]}
                  </button>
                )}
              </section>
            )}
          </article>
        );
      })}

      {showHistory && (
        <div className="rounded-2xl border border-[#DCEAF2] bg-white px-5 py-4 dark:border-white/10 dark:bg-white/5">
          <SectionTitle>Historique ({data?.history?.length || 0})</SectionTitle>
          <HistoryTimeline events={data?.history || []} nameOf={name} showName={students.length > 1} className="max-h-96 overflow-y-auto pr-1" />
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form ? ACTIONS[form.key][0] : ""}
        subtitle={form?.student.name}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setForm(null)}>Annuler</Btn>
            <Btn loading={busy}
              disabled={(needsText && !text.trim()) || (form?.key === "slot" && !form.slots.length) || (planning && form.mode !== "Visio" && !form.place.trim())}
              onClick={submit}>
              {planning && form.slots.length ? `Envoyer ${form.slots.length} créneau(x)` : "Valider"}
            </Btn>
          </>
        }
      >
        {form && (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto">
            {planning && <Planner form={form} setForm={setForm} />}
            {form.key !== "slot" && (
              <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={needsText ? "Votre message (obligatoire)" : "Commentaire (facultatif)"} />
            )}
          </div>
        )}
      </Modal>

      <FullScreenSuccess open={!!result} title="Action enregistrée" text={result} primaryLabel="Continuer" onPrimary={() => setResult(null)} />

      <Modal open={!!failure} onClose={() => setFailure("")} title="Action impossible" footer={<Btn onClick={() => setFailure("")}>Fermer</Btn>}>
        <p className="text-[13px] font-medium text-[#16324F] dark:text-slate-200">{failure}</p>
      </Modal>
    </section>
  );
}