import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Field, Input, LABELS, Modal, Select, Spinner,
  Textarea, errMsg, fmtDate, useFetch, useToast, verifTone,
} from "./ui";

export default
function StudentDrawer({ id, onClose, onChanged, canWrite, programs }) {
  const nav = useNavigate();
  const { data, loading, reload } = useFetch(id ? `/university/students/${id}` : null);
  const [toast, notify] = useToast();
  const [place, setPlace] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => { if (data?.student) { const s = data.student; setPlace({ placement_status: s.placement_status, placement_company_name: s.placement_company_name || "", placement_title: s.placement_title || "", placement_start: s.placement_start || "" }); } }, [data]);
  if (!id) return null;

  const act = async (fn, msg) => { setBusy(true); try { await fn(); await reload(); onChanged(); notify(msg); } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); } };
  const s = data?.student; const snap = data?.snapshot;
  const profile = snap?.profile;
  const slug = snap?.portfolio_slug;
  const av = snap?.availability;
  const availText = av ? (av.status || av.availability_status || av.mode || (av.is_available === true ? 'Disponible' : av.is_available === false ? 'Indisponible' : null)) : null;

  return (
    <div className="fixed inset-0 z-[55]">
      <button aria-label="Fermer" onClick={onClose} className="absolute inset-0 bg-[#06141F]/50 backdrop-blur-sm" />
      <aside className="absolute bottom-3 right-3 top-3 flex w-[460px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[28px] bg-white/75 shadow-2xl dark:bg-white/[0.06]">
        {loading || !s ? <Spinner /> : (
          <>
            <div className="relative bg-gradient-to-br from-[#0B3445] to-[#0F3B4A] px-6 pb-5 pt-6 text-white">
              <button onClick={onClose} className="absolute right-4 top-4 rounded-full px-2.5 py-1 text-[12px] font-medium text-white/70 hover:bg-white/10">Fermer</button>
              <div className="flex items-center gap-4">
                <Avatar name={s.full_name} size={56} round="rounded-2xl" />
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-semibold">{s.full_name}</h2>
                  <p className="truncate text-[12.5px] text-white/60">{s.email || "E-mail non renseigné"}</p>
                  <div className="mt-2 flex gap-1.5"><Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge>{s.user_id && <Badge tone="blue">Compte TalentShare</Badge>}</div>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {s.verification_status !== "verified" && canWrite && (
                <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/20">
                  <p className="text-[13px] font-medium text-amber-800 dark:text-amber-200">{s.verification_status === "pending" ? "Demande de rattachement en attente" : "Rattachement refusé"}</p>
                  {s.verification_note && <p className="mt-1 text-[12px] text-amber-700 dark:text-amber-300">Motif : {s.verification_note}</p>}
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" loading={busy} onClick={() => act(() => api.post(`/university/students/${s.id}/verify`), "Statut étudiant certifié")}>Certifier le statut</Btn>
                    {s.verification_status === "pending" && <Btn size="sm" variant="danger" onClick={() => setRejecting(true)}>Refuser</Btn>}
                  </div>
                </div>
              )}
              {s.verification_status === "verified" && (
                <p className="rounded-xl bg-[#16B8B1]/10 px-4 py-2.5 text-[12.5px] text-[#0F9691]">Profil vérifié par votre établissement le {fmtDate(s.verified_at)}. Le badge est visible par les recruteurs.</p>
              )}

              <section>
                <h3 className="mb-2 text-[13px] font-semibold text-[#0B3445] dark:text-white">Parcours</h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px]">
                  {[["Filière", s.program?.name], ["Niveau", s.level], ["Matricule", s.student_number], ["Année universitaire", s.academic_year], ["Diplôme prévu", s.graduation_year], ["Référencé le", fmtDate(s.created_at)]].map(([k, v]) => (
                    <div key={k}><dt className="text-slate-400">{k}</dt><dd className="mt-0.5 font-medium text-[#0B3445] dark:text-white">{v || "—"}</dd></div>
                  ))}
                </dl>
              </section>

              {s.user_id && (
                <section>
                  <h3 className="mb-2 text-[13px] font-semibold text-[#0B3445] dark:text-white">Profil et disponibilité</h3>
                  {profile ? (
                    <div className="space-y-3 text-[12.5px]">
                      {(profile.headline || profile.title) && <p className="font-medium text-[#0B3445] dark:text-white">{profile.headline || profile.title}</p>}
                      {availText && <p className="text-[#0B3445]/60 dark:text-slate-400">Disponibilité : <span className="font-medium text-[#0B3445] dark:text-white">{String(availText)}</span></p>}
                      {profile.city && <p className="text-[#0B3445]/60 dark:text-slate-400">{[profile.city, profile.country].filter(Boolean).join(", ")}</p>}
                      {snap.skills?.length > 0 && <div className="flex flex-wrap gap-1.5">{snap.skills.map((k) => <Badge key={k} tone="slate">{k}</Badge>)}</div>}
                      <div className="flex gap-3 text-[12px] font-medium text-[#0F9691]">
                        <Link to={`/talents/${s.user_id}`}>Profil public</Link>
                        {slug && <Link to={`/portfolio/${slug}`}>Portfolio</Link>}
                      </div>
                    </div>
                  ) : <p className="text-[12.5px] text-slate-400">Cet étudiant n'a pas encore complété son profil.</p>}
                  {snap?.missions?.count > 0 && (
                    <div className="mt-3 rounded-xl bg-white/60 p-3 dark:bg-white/5">
                      <p className="mb-1 text-[12px] font-medium text-[#0B3445]/60 dark:text-slate-300">{snap.missions.count} mission{snap.missions.count > 1 ? "s" : ""} / stage{snap.missions.count > 1 ? "s" : ""}</p>
                      {snap.missions.recent.map((m) => <p key={m.id} className="flex justify-between text-[12px] text-[#0B3445] dark:text-slate-200"><span className="truncate">{m.title}</span><span className="text-slate-400">{m.status}</span></p>)}
                    </div>
                  )}
                </section>
              )}

              <section>
                <h3 className="mb-2 text-[13px] font-semibold text-[#0B3445] dark:text-white">Insertion professionnelle</h3>
                {place && (
                  <div className="space-y-3">
                    <Select disabled={!canWrite} value={place.placement_status} onChange={(e) => setPlace({ ...place, placement_status: e.target.value })}>
                      {Object.entries(LABELS.placement).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                    {["internship", "employed"].includes(place.placement_status) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Entreprise"><Input disabled={!canWrite} value={place.placement_company_name} onChange={(e) => setPlace({ ...place, placement_company_name: e.target.value })} /></Field>
                        <Field label="Poste / sujet"><Input disabled={!canWrite} value={place.placement_title} onChange={(e) => setPlace({ ...place, placement_title: e.target.value })} /></Field>
                        <Field label="Date de début"><Input type="date" disabled={!canWrite} value={place.placement_start || ""} onChange={(e) => setPlace({ ...place, placement_start: e.target.value })} /></Field>
                      </div>
                    )}
                    {canWrite && <Btn size="sm" variant="dark" loading={busy} onClick={() => act(() => api.put(`/university/students/${s.id}/placement`, { ...place, placement_start: place.placement_start || null }), "Insertion mise à jour")}>Enregistrer</Btn>}
                  </div>
                )}
              </section>

              {s.conventions?.length > 0 && (
                <section>
                  <h3 className="mb-2 text-[13px] font-semibold text-[#0B3445] dark:text-white">Conventions</h3>
                  {s.conventions.map((c) => <p key={c.id} className="flex justify-between border-t border-[#0B3445]/10 py-2 text-[12.5px] first:border-0 dark:border-white/10"><span className="truncate">{c.title}</span><Badge tone={c.status === "signed" ? "teal" : "amber"}>{LABELS.convention[c.status]}</Badge></p>)}
                </section>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#0B3445]/10 px-6 py-4 dark:border-white/10">
              {s.user_id ? <Btn variant="soft" onClick={() => nav(`/messages?to=${s.user_id}`)}>Envoyer un message</Btn> : <span className="text-[11.5px] text-slate-400">Pas encore de compte TalentShare</span>}
              <Btn variant="ghost" onClick={() => nav("/university/collaborations?tab=conventions", { state: { studentId: s.id } })}>Préparer une convention</Btn>
            </div>
          </>
        )}
        <Modal open={rejecting} onClose={() => setRejecting(false)} title="Refuser le rattachement" subtitle="L'étudiant sera notifié."
          footer={<><Btn variant="ghost" onClick={() => setRejecting(false)}>Annuler</Btn><Btn variant="dark" onClick={() => { setRejecting(false); act(() => api.post(`/university/students/${s.id}/reject`, { note }), "Demande refusée"); }}>Confirmer le refus</Btn></>}>
          <Field label="Motif (optionnel)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Matricule introuvable, inscription non confirmée…" /></Field>
        </Modal>
      </aside>
      {toast}
    </div>
  );
}
