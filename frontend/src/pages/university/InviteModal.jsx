import React, { useEffect, useState } from "react";
import { Building2, Handshake, MessageSquare, Search } from "lucide-react";
import api from "../../services/api";
import { useDebounced } from "./ui";
import { Photo, cx, errText } from "../../components/university/uniShared";
import ModalShell, { AQUA_BANNER, ChoiceCard, INPUT, Rows, Section } from "./ModalShell";

/* src/pages/university/InviteModal.jsx */

const TEMPLATES = [
  ["Stages", (n) => `Bonjour ${n}, nous souhaitons établir un partenariat pour accueillir nos étudiants en stage.`],
  ["Alternance", (n) => `Bonjour ${n}, nous proposons de collaborer sur des parcours en alternance pour nos étudiants.`],
  ["Offres", (n) => `Bonjour ${n}, nous aimerions diffuser vos offres auprès de nos étudiants vérifiés.`],
];

export function InviteModal({ onClose, onDone }) {
  const [step, setStep] = useState(0);
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [list, setList] = useState(null);
  const [pick, setPick] = useState(null); // conservé même si la recherche change
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/university/partnerships/companies", { params: { q: dq } })
      .then((r) => setList(r.data.companies || [])).catch(() => setList([]));
  }, [dq]);

  const send = async () => {
    setBusy(true);
    try {
      await api.post("/university/partnerships", { company_id: pick.id, message });
      onDone();
    } catch (e) { setError(errText(e)); setBusy(false); }
  };

  const infos = (c) => [["Secteur", c.sector], ["Ville", c.city], ...(c.size ? [["Taille", c.size]] : []), ...(c.website ? [["Site", c.website]] : [])];

  const checks = [["Entreprise choisie", !!pick], ["Message d'introduction", !!message.trim()]];
  const progress = (checks.filter(([, ok]) => ok).length / checks.length) * 100;

  const preview = (
    <div className="overflow-hidden rounded-[28px] border border-[#DCEAF2] bg-white shadow-[0_18px_40px_-28px_rgba(11,52,69,0.5)] dark:border-white/10 dark:bg-white/[0.05]">
      <div className={cx("h-20", AQUA_BANNER)} />
      <div className="px-4 pb-4">
        <div className="-mt-8 w-fit rounded-2xl bg-white ring-4 ring-white dark:bg-[#0B2234] dark:ring-[#0B2234]"><Photo src={pick?.logo_url} name={pick?.name} size={56} /></div>
        <p className="mt-2 text-[14.5px] font-extrabold">{pick?.name || "Entreprise à choisir"}</p>
        {pick && <Rows rows={infos(pick)} />}
        <p className="mt-3 whitespace-pre-line rounded-2xl bg-[#EFFCFB] p-3 text-[12.5px] dark:bg-white/5">{message || <span className="text-slate-400">Aucun message joint.</span>}</p>
        <ol className="mt-4 space-y-3 border-l-2 border-[#CFE7EE] pl-4 text-[12px] dark:border-white/10">
          <li className="font-bold text-[#0F9691] dark:text-[#35E0D6]">Vous envoyez l'invitation</li>
          <li className="text-slate-500 dark:text-slate-300">L'entreprise accepte ou refuse</li>
          <li className="text-slate-500 dark:text-slate-300">Après acceptation, elle reçoit vos offres</li>
        </ol>
      </div>
    </div>
  );

  return (
    <ModalShell icon={Handshake} title="Inviter une entreprise" subtitle={pick?.name || "Créez un nouveau partenariat"}
      steps={[["Entreprise", "Choisir le partenaire"], ["Message", "Présenter la demande"]]}
      step={step} setStep={setStep} canNext={!!pick} onSubmit={send} submitLabel="Envoyer l'invitation" busy={busy}
      progress={progress} checklist={checks} missing="choisir une entreprise"
      tip="Le message est facultatif, mais une présentation claire augmente vos chances d'obtenir une réponse."
      error={error} clearError={() => setError("")} preview={preview} onClose={onClose}>
      {step === 0 ? (
        <Section icon={Building2} tag="Étape 1/2" title="Entreprises disponibles" hint={list ? `${list.length} résultat(s)` : "Chargement…"}>
          <label className="relative mb-4 block">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className={cx(INPUT, "!mt-0 !pl-10")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom de l'entreprise…" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {(list || []).map((c) => <ChoiceCard key={c.id} active={pick?.id === c.id} onClick={() => setPick(c)} img={c.logo_url} name={c.name} rows={infos(c)} />)}
          </div>
          {list?.length === 0 && <p className="py-8 text-center text-[13px] text-slate-400">Aucune entreprise disponible.</p>}
        </Section>
      ) : (
        <Section icon={MessageSquare} tag="Étape 2/2" title="Votre message" hint="Facultatif, partez d'un modèle.">
          <div className="mb-3 flex flex-wrap gap-2">
            {TEMPLATES.map(([label, text]) => <button key={label} type="button" onClick={() => setMessage(text(pick.name))} className="rounded-full bg-[#D9F5F3] px-4 py-2 text-[12px] font-bold text-[#0F9691] transition hover:bg-[#BFEFEA] dark:bg-[#16B8B1]/15 dark:text-[#35E0D6]">{label}</button>)}
          </div>
          <textarea rows={7} className={cx(INPUT, "!mt-0")} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Présentez votre établissement et vos attentes." />
          <p className="mt-1.5 text-right text-[11px] text-slate-400">{message.length} caractères</p>
        </Section>
      )}
    </ModalShell>
  );
}