import React, { useState } from "react";
import { Check, ShieldCheck, UserPlus } from "lucide-react";
import api from "../../services/api";
import { Avatar, Badge, Btn, Card, Empty, Field, Input, LABELS, Modal, Select, Spinner, SuccessModal, cx, errMsg, useConfirm, useFetch, useToast } from "./ui";

const ROLES = ["admin", "internship_office", "teacher", "viewer"];

/* Permissions internes (miroir des règles du backend : requireAdmin / requireWrite) */
const PERMS = [
  { label: "Modifier la fiche et gérer l'équipe", roles: ["owner", "admin"] },
  { label: "Gérer étudiants, ressources, partenariats et conventions", roles: ["owner", "admin", "internship_office"] },
  { label: "Consulter les profils, compétences et disponibilités", roles: ["owner", "admin", "internship_office", "teacher", "viewer"] },
];
const ROLE_TEXT = {
  admin: "Accès complet, hors propriété de l'espace.",
  internship_office: "Gère les étudiants, les ressources et les conventions.",
  teacher: "Consulte les étudiants et leurs profils.",
  viewer: "Lecture seule.",
};

export default function UniversityTeam({ canAdmin }) {
  const { data, loading, reload } = useFetch("/university/team");
  const [toast, notify] = useToast();
  const [confirmNode, ask] = useConfirm();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", email: "", role: "internship_office" });
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [done, setDone] = useState(null); // { title, text }

  const add = async () => {
    setBusy(true);
    try {
      const { data: d } = await api.post("/university/team", f);
      setOpen(false);
      setCreated({ email: f.email, pwd: d.temporary_password });
      setF({ name: "", email: "", role: "internship_office" });
      reload();
    } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const patch = (id, body, success) => api.put(`/university/team/${id}`, body)
    .then(() => { reload(); if (success) setDone(success); })
    .catch((e) => notify(errMsg(e), "err"));
  const remove = (m) => ask({
    title: "Retirer ce membre ?", text: `${m.name} n'aura plus accès à l'espace de votre établissement.`, confirmLabel: "Retirer",
    onYes: () => api.delete(`/university/team/${m.id}`)
      .then(() => { reload(); setDone({ title: "Collaborateur retiré", text: `${m.name} n'a plus accès à l'espace de votre établissement.` }); })
      .catch((e) => notify(errMsg(e), "err")),
  });

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[13px] leading-relaxed text-[#0B3445]/60 dark:text-slate-400">Donnez accès à votre équipe pédagogique et au service des stages, avec des droits adaptés à chaque rôle.</p>
        {canAdmin && <Btn icon={UserPlus} onClick={() => setOpen(true)}>Ajouter un collaborateur</Btn>}
      </div>

      <Card className="divide-y divide-[#0B3445]/10 overflow-hidden dark:divide-white/10">
        {data?.owner && (
          <div className="flex items-center gap-3.5 bg-gradient-to-r from-[#16B8B1]/[0.07] to-transparent px-5 py-4">
            <Avatar name={data.owner.name} />
            <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-bold tracking-tight text-[#0B3445] dark:text-white">{data.owner.name}</p><p className="truncate text-[12px] text-slate-400">{data.owner.email}</p></div>
            <Badge tone="navy">Propriétaire</Badge>
          </div>
        )}
        {data?.members?.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-white/90 dark:hover:bg-white/5">
            <Avatar name={m.name} />
            <div className="min-w-0 flex-1 basis-48"><p className="truncate text-[13.5px] font-semibold text-[#0B3445] dark:text-white">{m.name}</p><p className="truncate text-[12px] text-slate-400">{m.email}</p></div>
            {canAdmin ? (
              <Select value={m.role} onChange={(e) => patch(m.id, { role: e.target.value }, { title: "Rôle mis à jour", text: `${m.name} a maintenant le rôle « ${LABELS.role[e.target.value]} ».` })} className="!w-auto !py-1.5 text-[12px]">
                {ROLES.map((r) => <option key={r} value={r}>{LABELS.role[r]}</option>)}
              </Select>
            ) : <Badge>{LABELS.role[m.role]}</Badge>}
            <Badge tone={m.status === "active" ? "teal" : "rose"}>{m.status === "active" ? "Actif" : "Révoqué"}</Badge>
            {canAdmin && (
              <>
                <Btn variant="ghost" size="sm" onClick={() => patch(m.id, { status: m.status === "active" ? "revoked" : "active" }, m.status === "active"
                  ? { title: "Accès révoqué", text: `${m.name} ne peut plus se connecter à l'espace.` }
                  : { title: "Accès rétabli", text: `${m.name} peut de nouveau accéder à l'espace.` })}>{m.status === "active" ? "Révoquer" : "Réactiver"}</Btn>
                <Btn variant="danger" size="sm" onClick={() => remove(m)}>Retirer</Btn>
              </>
            )}
          </div>
        ))}
        {!data?.members?.length && <Empty title="Aucun autre collaborateur" text="Invitez un collègue pour partager la gestion des étudiants, des ressources et des partenariats." />}
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center gap-3 border-b border-[#0B3445]/10 px-5 py-4 dark:border-white/10">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691]"><ShieldCheck size={16} /></span>
          <h3 className="text-[14px] font-bold tracking-tight text-[#0B3445] dark:text-white">Rôles et permissions</h3>
        </div>
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[560px] text-left text-[12.5px]">
            <thead>
              <tr className="text-[11.5px] font-semibold text-slate-400">
                <th className="py-2 pr-3">Permission</th>
                {["owner", ...ROLES].map((r) => <th key={r} className="px-2 py-2 text-center">{LABELS.role[r]}</th>)}
              </tr>
            </thead>
            <tbody>
              {PERMS.map((p) => (
                <tr key={p.label} className="border-t border-[#0B3445]/10 dark:border-white/10">
                  <td className="py-3 pr-3 font-medium text-[#0B3445] dark:text-slate-200">{p.label}</td>
                  {["owner", ...ROLES].map((r) => (
                    <td key={r} className="px-2 py-3 text-center">
                      {p.roles.includes(r)
                        ? <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#16B8B1]/15 text-[#0F9691]" aria-label="Autorisé"><Check size={12} strokeWidth={3} /></span>
                        : <span className="text-slate-300" aria-label="Non autorisé">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} icon={UserPlus} title="Ajouter un collaborateur" subtitle="Un compte est créé s'il n'existe pas encore ; un lien de connexion est envoyé par e-mail."
        footer={<><Btn variant="ghost" onClick={() => setOpen(false)}>Annuler</Btn><Btn onClick={add} loading={busy} disabled={!f.name || !f.email}>Ajouter</Btn></>}>
        <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom complet"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="E-mail"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          </div>
          <div>
            <span className="mb-2 block text-[12.5px] font-semibold tracking-tight text-[#0B3445]/60 dark:text-slate-400">Rôle</span>
            <div role="radiogroup" aria-label="Rôle" className="grid gap-2">
              {ROLES.map((r) => {
                const active = f.role === r;
                return (
                  <button key={r} type="button" role="radio" aria-checked={active} onClick={() => setF({ ...f, role: r })}
                    className={cx("flex items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition", active ? "bg-[#16B8B1]/10 ring-[#16B8B1]" : "ring-white/90 hover:bg-white/90 dark:ring-white/10 dark:hover:bg-white/5")}>
                    <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition", active ? "border-[#16B8B1] bg-[#16B8B1] text-white" : "border-[#0B3445]/15 dark:border-white/20")}>{active && <Check size={11} strokeWidth={3.5} />}</span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold text-[#0B3445] dark:text-white">{LABELS.role[r]}</span>
                      <span className="block text-[11.5px] text-slate-400">{ROLE_TEXT[r]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!created} onClose={() => setCreated(null)} icon={UserPlus} title="Collaborateur ajouté" footer={<Btn onClick={() => setCreated(null)}>Terminé</Btn>}>
        <div className="font-['Plus_Jakarta_Sans',sans-serif]">
          <p className="text-[13px] text-[#0B3445]/60 dark:text-slate-300">{created?.email} peut désormais accéder à l'espace.</p>
          {created?.pwd && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/20">
              <p className="text-[12px] font-semibold text-amber-800 dark:text-amber-200">Mot de passe temporaire (affiché une seule fois)</p>
              <p className="mt-1.5 select-all font-mono text-[15px] font-semibold text-[#0B3445] dark:text-white">{created.pwd}</p>
            </div>
          )}
        </div>
      </Modal>

      <SuccessModal open={!!done} title={done?.title} text={done?.text} onClose={() => setDone(null)} />
      {confirmNode}
      {toast}
    </div>
  );
}