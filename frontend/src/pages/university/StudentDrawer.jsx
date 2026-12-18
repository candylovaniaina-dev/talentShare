/* Emplacement : src/pages/university/StudentDrawer.jsx
 * Corrections :
 *  - bouton « Fermer » remplacé par une croix (X) qui ne chevauche plus le nom
 *  - le nom long passe sur 2 lignes au lieu d'être coupé
 *  - la photo de l'étudiant s'affiche (repli sur les initiales)
 *  - sections en cartes de verre, même style que le reste de l'espace université
 * Même logique et mêmes appels API qu'avant. */

import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BadgeCheck, ExternalLink, FolderOpen, GraduationCap, Mail, MessageCircle, ScrollText, X } from "lucide-react";
import api from "../../services/api";
import {
  Badge, Btn, Field, Input, LABELS, Modal, Select, Spinner,
  Textarea, cx, errMsg, fmtDate, useFetch, useToast, verifTone,
} from "./ui";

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

function Photo({ name, src, size = 40, round = "rounded-full", className = "" }) {
  const list = useMemo(() => photoCandidates(src), [src]);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [src]);
  const initials = (name || "?").split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const style = { width: size, height: size };
  if (!list.length || i >= list.length) {
    return (
      <span style={{ ...style, fontSize: Math.max(10, size / 3) }}
        className={cx("flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] font-extrabold text-[#06303A]", round, className)}>
        {initials}
      </span>
    );
  }
  return <img src={list[i]} alt={name || ""} style={style} onError={() => setI((n) => n + 1)} className={cx("shrink-0 bg-white object-cover", round, className)} />;
}

const SectionCard = ({ title, children }) => (
  <section className="rounded-[22px] bg-white/70 p-4 ring-1 ring-white dark:bg-white/[0.05] dark:ring-white/10">
    <h3 className="mb-3 text-[13px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">{title}</h3>
    {children}
  </section>
);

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

  /* Échap ferme le panneau */
  useEffect(() => {
    if (!id) return undefined;
    const onKey = (e) => { if (e.key === "Escape" && !rejecting) onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id, onClose, rejecting]);

  if (!id) return null;

  const act = async (fn, msg) => { setBusy(true); try { await fn(); await reload(); onChanged(); notify(msg); } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); } };
  const s = data?.student; const snap = data?.snapshot;
  const profile = snap?.profile;
  const slug = snap?.portfolio_slug;
  const av = snap?.availability;
  const availText = av ? (av.status || av.availability_status || av.mode || (av.is_available === true ? "Disponible" : av.is_available === false ? "Indisponible" : null)) : null;

  const photo =
    s?.avatar_url || s?.avatar_path || s?.photo_path ||
    profile?.avatar_path || profile?.avatar_url ||
    s?.user?.professional_profile?.avatar_path || s?.user?.professionalProfile?.avatar_path || s?.user?.avatar_path || null;

  return (
    <div className="fixed inset-0 z-[55]">
      <button aria-label="Fermer le panneau" onClick={onClose} className="absolute inset-0 cursor-default bg-[#06141F]/50 backdrop-blur-sm" />
      <aside role="dialog" aria-modal="true" className="absolute bottom-3 right-3 top-3 flex w-[480px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[28px] bg-white/85 shadow-[0_40px_90px_-30px_rgba(11,52,69,0.6)] backdrop-blur-xl dark:bg-[#0F2338]/95">
        {/* Croix de fermeture : toujours visible, jamais sur le texte */}
        <button type="button" onClick={onClose} aria-label="Fermer"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#0B3445] shadow-sm ring-1 ring-white transition hover:rotate-90 hover:bg-white">
          <X size={17} />
        </button>

        {loading || !s ? <div className="flex flex-1 items-center justify-center"><Spinner /></div> : (
          <>
            {/* En-tête */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] px-6 pb-5 pt-6 text-[#0B3445]">
              <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/60 blur-2xl" />
              <div className="relative flex items-start gap-4 pr-12">
                <span className="rounded-[22px] border-4 border-white bg-white shadow-[0_14px_24px_-12px_rgba(11,52,69,0.5)]">
                  <Photo name={s.full_name} src={photo} size={64} round="rounded-[18px]" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h2 className="line-clamp-2 break-words text-[17px] font-extrabold leading-snug tracking-tight">{s.full_name}</h2>
                  <p className="mt-0.5 flex items-center gap-1.5 break-all text-[12.5px] font-medium text-[#0B3445]/65"><Mail size={12} className="shrink-0" />{s.email || "E-mail non renseigné"}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge>
                    {s.user_id && <Badge tone="blue">Compte TalentShare</Badge>}
                  </div>
                </div>
              </div>
            </div>

            {/* Contenu */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {s.verification_status !== "verified" && canWrite && (
                <div className="rounded-[22px] bg-amber-50 p-4 ring-1 ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/20">
                  <p className="text-[13px] font-bold text-amber-800 dark:text-amber-200">{s.verification_status === "pending" ? "Demande de rattachement en attente" : "Rattachement refusé"}</p>
                  {s.verification_note && <p className="mt-1 text-[12px] text-amber-700 dark:text-amber-300">Motif : {s.verification_note}</p>}
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" loading={busy} onClick={() => act(() => api.post(`/university/students/${s.id}/verify`), "Statut étudiant certifié")}>Certifier le statut</Btn>
                    {s.verification_status === "pending" && <Btn size="sm" variant="danger" onClick={() => setRejecting(true)}>Refuser</Btn>}
                  </div>
                </div>
              )}
              {s.verification_status === "verified" && (
                <p className="flex items-start gap-2 rounded-[18px] bg-[#16B8B1]/10 px-4 py-3 text-[12.5px] font-semibold text-[#0B6F6B] ring-1 ring-[#16B8B1]/20">
                  <BadgeCheck size={15} className="mt-0.5 shrink-0" />
                  Profil vérifié par votre établissement le {fmtDate(s.verified_at)}. Le badge est visible par les recruteurs.
                </p>
              )}

              <SectionCard title="Parcours">
                <dl className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                  {[["Filière", s.program?.name], ["Niveau", s.level], ["Matricule", s.student_number], ["Année universitaire", s.academic_year], ["Diplôme prévu", s.graduation_year], ["Référencé le", fmtDate(s.created_at)]].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#0B3445]/[0.06] dark:bg-white/5">
                      <dt className="text-[11px] font-semibold text-slate-400">{k}</dt>
                      <dd className="mt-0.5 break-words font-bold text-[#0B3445] dark:text-white">{v || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </SectionCard>

              {s.user_id && (
                <SectionCard title="Profil et disponibilité">
                  {profile ? (
                    <div className="space-y-3 text-[12.5px]">
                      {(profile.headline || profile.title) && <p className="font-bold text-[#0B3445] dark:text-white">{profile.headline || profile.title}</p>}
                      {availText && <p className="text-[#0B3445]/60 dark:text-slate-400">Disponibilité : <span className="font-bold text-[#0B3445] dark:text-white">{String(availText)}</span></p>}
                      {profile.city && <p className="text-[#0B3445]/60 dark:text-slate-400">{[profile.city, profile.country].filter(Boolean).join(", ")}</p>}
                      {snap.skills?.length > 0 && <div className="flex flex-wrap gap-1.5">{snap.skills.map((k) => <Badge key={k} tone="slate">{k}</Badge>)}</div>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link to={`/talents/${s.user_id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12px] font-bold text-[#0F9691] ring-1 ring-white transition hover:bg-[#16B8B1]/10">
                          <ExternalLink size={12} />Profil public
                        </Link>
                        {slug && (
                          <Link to={`/portfolio/${slug}`} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12px] font-bold text-[#0F9691] ring-1 ring-white transition hover:bg-[#16B8B1]/10">
                            <FolderOpen size={12} />Portfolio
                          </Link>
                        )}
                      </div>
                    </div>
                  ) : <p className="text-[12.5px] text-slate-400">Cet étudiant n'a pas encore complété son profil.</p>}
                  {snap?.missions?.count > 0 && (
                    <div className="mt-3 rounded-xl bg-white/80 p-3 ring-1 ring-[#0B3445]/[0.06] dark:bg-white/5">
                      <p className="mb-1.5 text-[12px] font-bold text-[#0B3445]/60 dark:text-slate-300">{snap.missions.count} mission{snap.missions.count > 1 ? "s" : ""} / stage{snap.missions.count > 1 ? "s" : ""}</p>
                      {snap.missions.recent.map((m) => <p key={m.id} className="flex justify-between gap-3 py-0.5 text-[12px] text-[#0B3445] dark:text-slate-200"><span className="truncate">{m.title}</span><span className="shrink-0 text-slate-400">{m.status}</span></p>)}
                    </div>
                  )}
                </SectionCard>
              )}

              <SectionCard title="Insertion professionnelle">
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
              </SectionCard>

              {s.conventions?.length > 0 && (
                <SectionCard title="Conventions">
                  {s.conventions.map((c) => (
                    <p key={c.id} className="flex items-center justify-between gap-3 border-t border-[#0B3445]/10 py-2 text-[12.5px] first:border-0 first:pt-0 dark:border-white/10">
                      <span className="truncate font-semibold text-[#0B3445] dark:text-white">{c.title}</span>
                      <Badge tone={c.status === "signed" ? "teal" : "amber"}>{LABELS.convention[c.status]}</Badge>
                    </p>
                  ))}
                </SectionCard>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between gap-2 border-t border-[#0B3445]/10 bg-white/50 px-5 py-4 dark:border-white/10">
              {s.user_id
                ? <Btn variant="soft" icon={MessageCircle} onClick={() => nav(`/messages?to=${s.user_id}`)}>Envoyer un message</Btn>
                : <span className="text-[11.5px] text-slate-400">Pas encore de compte TalentShare</span>}
              <Btn variant="ghost" icon={ScrollText} onClick={() => nav("/university/collaborations?tab=conventions", { state: { studentId: s.id } })}>Préparer une convention</Btn>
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