import React, { useEffect, useMemo, useState } from "react";
import {
  Building2, CalendarDays, Check, Clock, FileText, GraduationCap, Handshake, ImagePlus, Link2, ListChecks,
  Mail, MapPin, Megaphone, MessageSquare, Paperclip, PenLine, Repeat, Rocket, Tag, Target, Users, X,
} from "lucide-react";
import api from "../../services/api";
import { LABELS } from "./ui";
import { Photo, cx, errText, fmt } from "../../components/university/uniShared";
import { AquaBtn, Chip, FIELD_INPUT, Field } from "./AquaDialog";
import ModalShell, { AQUA_BANNER, Rows, Section } from "./ModalShell";

/* src/pages/university/DiffuseModal.jsx — 3 étapes, blocs séparés */

const EMPTY = { job_offer_id: "", title: "", type: "stage", company_id: "", program_id: "", description: "", deadline: "", location: "", duration: "", positions: "", contact_email: "", external_url: "" };

const STEPS = [["L'offre", "Source et type"], ["Le public", "Filière et détails"], ["Publication", "Échéance et fichiers"]];
const TIPS = [
  "Commencez par choisir d'où vient l'offre. C'est la seule étape obligatoire : les deux suivantes sont facultatives.",
  "Indiquez qui est visé et décrivez le poste. Plus l'offre est précise, plus les étudiants postulent.",
  "Dernière étape : ajoutez une date limite, un contact et des fichiers si besoin, puis cliquez sur « Diffuser l'offre ».",
];

/* Couleurs et icônes des tuiles illustrées */
const TONES = ["from-[#35E0D6] to-[#16B8B1]", "from-[#8FC8FF] to-[#4E8DF5]", "from-[#BCA6FF] to-[#8B6CF0]", "from-[#FFCB7D] to-[#F59E3B]"];
const TYPE_ICONS = [GraduationCap, Repeat, Rocket, Tag];
const TYPE_TEXT = { stage: "Période en entreprise, souvent en fin d'études.", alternance: "Alterne les cours et l'entreprise." };

/* ---------- Composants locaux ---------- */

/* Grande tuile de choix avec icône colorée et explication */
const Tile = ({ active, onClick, icon: Icon, tone, title, text }) => (
  <button type="button" onClick={onClick} aria-pressed={active}
    className={cx("relative flex flex-col items-start gap-2.5 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5",
      active ? "border-[#16B8B1] bg-[#EAF9F8] ring-[3px] ring-[#16B8B1]/10 dark:bg-[#16B8B1]/10" : "border-[#E3EEF4] bg-white hover:border-[#16B8B1]/60 dark:border-white/10 dark:bg-white/[0.03]")}>
    {active && <span className="absolute right-2.5 top-2.5 grid h-4 w-4 place-items-center rounded-full bg-[#16B8B1] text-white"><Check size={10} strokeWidth={3.5} /></span>}
    <span className={cx("grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br text-white shadow-sm", tone)}><Icon size={16} /></span>
    <span>
      <b className="block text-[12.5px] leading-tight">{title}</b>
      {text && <span className="mt-0.5 block text-[11px] leading-snug text-slate-400">{text}</span>}
    </span>
  </button>
);

/* Ligne de choix (une seule sélection) */
const PickRow = ({ active, onClick, img, title, sub, round = "rounded-lg" }) => (
  <button type="button" onClick={onClick} aria-pressed={active}
    className={cx("flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition",
      active ? "border-[#16B8B1] bg-[#EAF9F8] dark:bg-[#16B8B1]/10" : "border-[#E3EEF4] bg-white hover:border-[#16B8B1]/60 dark:border-white/10 dark:bg-white/[0.03]")}>
    <Photo src={img} name={title} size={32} round={round} />
    <span className="min-w-0 flex-1">
      <b className="block truncate text-[12.5px]">{title}</b>
      {sub && <span className="block truncate text-[11px] text-slate-400">{sub}</span>}
    </span>
    <span className={cx("grid h-4 w-4 shrink-0 place-items-center rounded-full border", active ? "border-[#16B8B1] bg-[#16B8B1] text-white" : "border-slate-300 dark:border-white/20")}>
      {active && <Check size={10} strokeWidth={3.5} />}
    </span>
  </button>
);

/* Champ avec petite icône à gauche */
const Input = ({ icon: Icon, className, ...p }) => (
  <div className="relative">
    {Icon && <Icon size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />}
    <input className={cx(FIELD_INPUT, Icon && "pl-8", className)} {...p} />
  </div>
);

/* Zone de dépôt : glisser-déposer ou clic */
const Drop = ({ icon: Icon, title, hint, accept, file, onFile, onClear }) =>
  file ? (
    <div className="flex items-center gap-2 rounded-xl border border-[#16B8B1]/50 bg-[#EAF9F8] px-3 py-2 text-[12px] font-semibold dark:bg-[#16B8B1]/10">
      <Check size={13} className="shrink-0 text-[#0F9691]" />
      <span className="min-w-0 flex-1 truncate">{file.name}</span>
      <button type="button" onClick={onClear} className="shrink-0 text-[11.5px] font-bold text-rose-500 hover:text-rose-600">Retirer</button>
    </div>
  ) : (
    <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
      className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#16B8B1]/50 bg-[#F7FBFD] px-3 py-3 transition hover:bg-[#EAF9F8] dark:bg-white/[0.03] dark:hover:bg-[#16B8B1]/10">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E1F6F4] text-[#0F9691] dark:bg-[#16B8B1]/15"><Icon size={15} /></span>
      <span className="min-w-0">
        <b className="block text-[12px]">{title}</b>
        <span className="block text-[11px] text-slate-400">{hint}</span>
      </span>
      <input type="file" accept={accept} className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );

export function DiffuseModal({ onClose, onDone }) {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState("offer");
  const [f, setF] = useState(EMPTY);
  const [skills, setSkills] = useState([]);
  const [skill, setSkill] = useState("");
  const [cover, setCover] = useState(null);
  const [attach, setAttach] = useState(null);
  const [cands, setCands] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [partners, setPartners] = useState(null);
  const [reach, setReach] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const coverUrl = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  useEffect(() => () => { if (coverUrl) URL.revokeObjectURL(coverUrl); }, [coverUrl]);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const bind = (k) => ({ value: f[k], onChange: (e) => set(k, e.target.value) });

  useEffect(() => {
    api.get("/university/opportunities/candidates").then((r) => setCands(r.data.offers || [])).catch(() => setCands([]));
    api.get("/university/academic").then((r) => setPrograms(r.data.programs || [])).catch(() => {});
    api.get("/university/partnerships", { params: { status: "active" } }).then((r) => setPartners((r.data.partnerships || []).filter((p) => p.company))).catch(() => setPartners([]));
  }, []);
  useEffect(() => {
    api.get("/university/opportunities/reach", { params: f.program_id ? { program_id: f.program_id } : {} }).then((r) => setReach(r.data)).catch(() => setReach(null));
  }, [f.program_id]);

  const offer = cands?.find((o) => String(o.id) === String(f.job_offer_id));
  const company = partners?.find((p) => String(p.company.id) === String(f.company_id))?.company;
  const title = mode === "offer" ? offer?.title : f.title;
  const valid = mode === "offer" ? !!f.job_offer_id : f.title.trim().length > 2;
  const detected = f.description.match(/(\d+)\s*(étudiants?|stagiaires?|places?|postes?)/i)?.[1];
  const programName = f.program_id ? programs.find((p) => p.id === f.program_id)?.name : "Tous les étudiants";

  const checks = [
    ["Offre ou intitulé", valid], ["Lieu", !!f.location.trim()], ["Durée", !!f.duration.trim()],
    ["Places", !!f.positions], ["Message aux étudiants", !!f.description.trim()], ["Date limite", !!f.deadline],
  ];
  const progress = (checks.filter(([, ok]) => ok).length / checks.length) * 100;

  const addSkill = () => {
    const v = skill.trim().replace(/,$/, "");
    if (v && !skills.includes(v) && skills.length < 12) setSkills([...skills, v]);
    setSkill("");
  };
  const pickFile = (file, ok, max, message, save) => {
    if (!file) return;
    if (!ok(file) || file.size > max * 1024 * 1024) return setError(message);
    save(file);
  };
  const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); };

  const submit = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      const add = (k, v) => { if (v !== "" && v !== null && v !== undefined) fd.append(k, v); };
      if (mode === "offer") add("job_offer_id", f.job_offer_id);
      else { add("title", f.title.trim()); add("type", f.type); add("company_id", f.company_id); }
      ["program_id", "description", "deadline", "location", "duration", "positions", "contact_email", "external_url"].forEach((k) => add(k, typeof f[k] === "string" ? f[k].trim() : f[k]));
      if (skills.length) fd.append("skills", JSON.stringify(skills));
      if (cover) fd.append("cover", cover);
      if (attach) fd.append("attachment", attach);
      const res = await api.post("/university/opportunities", fd, { headers: { "Content-Type": "multipart/form-data" } });
      onDone(res.data);
    } catch (e) {
      setError(Object.values(e?.response?.data?.errors || {})[0]?.[0] || errText(e));
      setBusy(false);
    }
  };

  /* Aperçu à droite */
  const preview = (
    <div className="overflow-hidden rounded-2xl border border-[#E3EEF4] dark:border-white/10">
      <div className={cx("relative px-3.5 py-3", !coverUrl && AQUA_BANNER)}>
        {coverUrl && <img src={coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {coverUrl && <div className="absolute inset-0 bg-gradient-to-t from-[#0B2235]/70 to-transparent" />}
        <div className="relative">
          <span className="inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#5B3FD0]">{mode === "offer" ? "Offre partenaire" : LABELS.oppType[f.type] || "Offre"}</span>
          <p className={cx("mt-1.5 text-[13.5px] font-extrabold leading-snug", coverUrl ? "text-white" : title ? "" : "text-[#0B2235]/40")}>{title || "Titre de l'offre"}</p>
          <p className={cx("text-[11px]", coverUrl ? "text-white/85" : "text-[#4A7381] dark:text-slate-300")}>{(mode === "offer" ? offer?.company_name : company?.name) || "Offre de l'université"}</p>
        </div>
      </div>
      <div className="bg-white px-3.5 pb-3 pt-1 dark:bg-white/[0.03]">
        <Rows rows={[["Public", programName], ["Lieu", f.location], ["Durée", f.duration], ["Places", f.positions], ["Date limite", f.deadline && fmt(f.deadline)]]} />
        {skills.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{skills.map((s) => <span key={s} className="rounded-full bg-[#E1F6F4] px-2 py-0.5 text-[10.5px] font-bold text-[#0B7A75] dark:bg-[#16B8B1]/15 dark:text-[#5EE9DF]">{s}</span>)}</div>}
        <p className="mt-3 rounded-xl bg-[#EFFAF9] p-2.5 text-[11px] font-semibold text-[#0B7A75] dark:bg-[#16B8B1]/10 dark:text-[#5EE9DF]">
          {reach ? `${reach.students} étudiant(s) et ${reach.companies} entreprise(s) seront notifiés` : "Calcul du public touché…"}
        </p>
      </div>
    </div>
  );

  return (
    <ModalShell icon={Megaphone} title="Diffuser une offre" subtitle="Vos étudiants vérifiés sont notifiés."
      steps={STEPS} step={step} setStep={setStep} canNext={valid} onSubmit={submit} submitLabel="Diffuser l'offre" busy={busy}
      progress={progress} checklist={checks} tip={TIPS[step]}
      missing={mode === "offer" ? "choisissez une offre (étape 1)" : "l'intitulé de l'offre, 3 caractères minimum (étape 1)"}
      error={error} clearError={() => setError("")} preview={preview} onClose={onClose}>

      {/* ================= ÉTAPE 1 : L'OFFRE ================= */}
      {step === 0 && (
        <>
          <Section icon={FileText} title="D'où vient l'offre ?" hint="Cliquez sur la tuile qui correspond à votre cas." tag="Obligatoire">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Tile active={mode === "offer"} onClick={() => setMode("offer")} icon={Handshake} tone={TONES[0]} title="Offre d'un partenaire" text="Reprenez une offre déjà publiée par une entreprise partenaire. Vous n'avez rien à écrire." />
              <Tile active={mode === "custom"} onClick={() => setMode("custom")} icon={PenLine} tone={TONES[2]} title="Rédiger une offre" text="Écrivez votre propre annonce : stage, alternance, premier emploi…" />
            </div>
          </Section>

          {mode === "offer" ? (
            <Section icon={Building2} title="Choisissez l'offre à diffuser" hint={cands ? `${cands.length} offre(s) disponible(s)` : "Chargement…"} tag="Obligatoire">
              {cands === null ? (
                <p className="py-4 text-center text-[12px] text-slate-400">Chargement des offres…</p>
              ) : cands.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#16B8B1]/50 bg-[#F7FBFD] px-4 py-5 text-center dark:bg-white/[0.03]">
                  <p className="text-[12.5px] font-bold">Aucune offre de partenaire disponible</p>
                  <p className="mx-auto mt-1 max-w-xs text-[11.5px] text-slate-400">Les offres apparaissent ici quand une entreprise partenaire en publie une. Vous pouvez aussi écrire la vôtre.</p>
                  <AquaBtn size="sm" variant="soft" className="mt-3" onClick={() => setMode("custom")}>Rédiger mon offre</AquaBtn>
                </div>
              ) : (
                <>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                    {cands.map((o) => <PickRow key={o.id} active={String(o.id) === String(f.job_offer_id)} onClick={() => set("job_offer_id", o.id)} img={o.company_logo_url || o.logo_url} title={o.title} sub={o.company_name} />)}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">Cliquez sur une ligne pour la sélectionner, puis sur « Continuer ».</p>
                </>
              )}
            </Section>
          ) : (
            <>
              <Section icon={Tag} title="Type d'offre" hint="Il s'affiche sur la carte de l'offre côté étudiant." tag="Obligatoire">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {Object.entries(LABELS.oppType).map(([v, l], i) => (
                    <Tile key={v} active={f.type === v} onClick={() => set("type", v)} icon={TYPE_ICONS[i % TYPE_ICONS.length]} tone={TONES[i % TONES.length]} title={l} text={TYPE_TEXT[v]} />
                  ))}
                </div>
              </Section>
              <Section icon={PenLine} title="Intitulé de l'offre" hint="Un titre court et clair, d'au moins 3 caractères." tag="Obligatoire">
                <Field label="Intitulé" required hint="Exemple : Stage en développement web.">
                  <input className={FIELD_INPUT} placeholder="Stage en développement web" {...bind("title")} />
                </Field>
              </Section>
              <Section icon={Building2} title="Entreprise partenaire" hint="À choisir seulement si l'offre vient d'une entreprise." tag="Facultatif">
                {partners === null ? (
                  <p className="text-[12px] text-slate-400">Chargement…</p>
                ) : partners.length === 0 ? (
                  <p className="rounded-xl bg-[#F7FBFD] px-3 py-2.5 text-[11.5px] text-slate-400 dark:bg-white/5">Aucun partenaire actif pour le moment. Vous pouvez continuer sans entreprise.</p>
                ) : (
                  <>
                    <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {partners.map(({ company: c }) => <PickRow key={c.id} active={String(c.id) === String(f.company_id)} onClick={() => set("company_id", String(c.id) === String(f.company_id) ? "" : c.id)} img={c.logo_url} title={c.name} sub={c.city} />)}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">Cliquez de nouveau sur l'entreprise choisie pour la désélectionner.</p>
                  </>
                )}
              </Section>
            </>
          )}
        </>
      )}

      {/* ================= ÉTAPE 2 : LE PUBLIC ================= */}
      {step === 1 && (
        <>
          <Section icon={Target} title="Qui est visé ?" hint="Une filière précise, ou tous vos étudiants." tag="Facultatif">
            <div className="flex flex-wrap gap-1.5">
              {[{ id: "", name: "Tous les étudiants" }, ...programs].map((p) => <Chip key={p.id} on={f.program_id === p.id} onClick={() => set("program_id", p.id)}>{p.name}</Chip>)}
            </div>
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#EFFAF9] px-3 py-2 text-[11.5px] font-semibold text-[#0B7A75] dark:bg-[#16B8B1]/10 dark:text-[#5EE9DF]">
              <Users size={13} className="shrink-0" />
              {reach ? `${reach.students} étudiant(s) vérifié(s) et ${reach.companies} entreprise(s) partenaire(s) seront notifiés.` : "Calcul du public touché…"}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">Seuls les étudiants vérifiés de la filière choisie reçoivent la notification.</p>
          </Section>

          <Section icon={MapPin} title="Détails du poste" hint="Ils apparaissent sur la carte de l'offre." tag="Facultatif">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Lieu" hint="Ville ou « À distance »."><Input icon={MapPin} placeholder="Antananarivo" {...bind("location")} /></Field>
              <Field label="Durée" hint="Ex. 3 mois, 6 mois."><Input icon={Clock} placeholder="3 mois" {...bind("duration")} /></Field>
              <Field label="Places" hint="Vide = sans limite."><Input icon={Users} type="number" min="1" placeholder="5" {...bind("positions")} /></Field>
            </div>
          </Section>

          <Section icon={MessageSquare} title="Message aux étudiants" hint="Présentez les missions et le profil recherché." tag="Facultatif">
            <textarea rows={4} className={FIELD_INPUT} placeholder="Nous recherchons des étudiants motivés pour…" {...bind("description")} />
            <p className="mt-1 text-[11px] text-slate-400">Astuce : écrivez « 5 étudiants » et nous proposerons de limiter à 5 places.</p>
            {detected && f.positions !== detected && <AquaBtn size="sm" variant="soft" className="mt-2" onClick={() => set("positions", detected)}>Limiter à {detected} places</AquaBtn>}
          </Section>

          <Section icon={ListChecks} title="Compétences recherchées" hint="Aident les étudiants à savoir si l'offre leur correspond." tag="Facultatif">
            {skills.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {skills.map((s) => <Chip key={s} on onClick={() => setSkills(skills.filter((x) => x !== s))}>{s} <X size={10} /></Chip>)}
              </div>
            )}
            <input className={FIELD_INPUT} value={skill} onChange={(e) => setSkill(e.target.value)} onBlur={addSkill} placeholder="React, Excel, Communication…"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkill(); } }} />
            <p className="mt-1 text-[11px] text-slate-400">Tapez une compétence puis appuyez sur Entrée. Cliquez sur une pastille pour la retirer (12 maximum).</p>
          </Section>
        </>
      )}

      {/* ================= ÉTAPE 3 : PUBLICATION ================= */}
      {step === 2 && (
        <>
          <Section icon={CalendarDays} title="Date limite" hint="Laissez vide si l'offre n'a pas de date limite." tag="Facultatif">
            <Input icon={CalendarDays} type="date" {...bind("deadline")} />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[15, 30, 60].map((n) => <Chip key={n} on={f.deadline === inDays(n)} onClick={() => set("deadline", inDays(n))}>Dans {n} jours</Chip>)}
              {f.deadline && <Chip onClick={() => set("deadline", "")}>Effacer</Chip>}
            </div>
          </Section>

          <Section icon={Mail} title="Contact" hint="Pour que les étudiants puissent poser leurs questions." tag="Facultatif">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="E-mail de contact" hint="Adresse à laquelle on peut vous écrire."><Input icon={Mail} type="email" placeholder="stages@ecole.mg" {...bind("contact_email")} /></Field>
              <Field label="Lien externe" hint="Page de l'offre ou formulaire de candidature."><Input icon={Link2} type="url" placeholder="https://" {...bind("external_url")} /></Field>
            </div>
          </Section>

          <Section icon={ImagePlus} title="Fichiers" hint="Glissez un fichier dans la zone ou cliquez pour le choisir." tag="Facultatif">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Photo de couverture" hint="Image affichée en haut de l'offre.">
                <Drop icon={ImagePlus} title="Ajouter une image" hint="JPG, PNG ou WebP, 4 Mo max" accept="image/*" file={cover}
                  onFile={(x) => pickFile(x, (y) => /^image\//.test(y.type), 4, "Choisissez une image de 4 Mo maximum.", setCover)} onClear={() => setCover(null)} />
              </Field>
              <Field label="Pièce jointe" hint="Fiche de poste, cahier des charges…">
                <Drop icon={Paperclip} title="Ajouter un document" hint="PDF, DOC ou DOCX, 8 Mo max" accept=".pdf,.doc,.docx" file={attach}
                  onFile={(x) => pickFile(x, (y) => /\.(pdf|docx?)$/i.test(y.name), 8, "Choisissez un PDF, DOC ou DOCX de 8 Mo maximum.", setAttach)} onClear={() => setAttach(null)} />
              </Field>
            </div>
          </Section>
        </>
      )}
    </ModalShell>
  );
}