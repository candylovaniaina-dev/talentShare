import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, Check, ChevronRight, Clock, ExternalLink, FileSignature, Globe, Handshake, Mail,
  MapPin, Megaphone, MoreHorizontal, Phone, Plus, Quote, Send, Sparkles, Users, X,
} from "lucide-react";
import api from "../../services/api";
import { useDebounced } from "./ui";
import ContextMessageButton from "../../components/messaging/ContextMessageButton";
import { BANNER, CONV_STATUS, Photo, cx, errText, fmt } from "../../components/university/uniShared";
import {
  Badge, Btn, Callout, Field, Info, Modal, PickGrid, Row, Section, Stat, Step, TabsBar, inputCls,
} from "../../components/university/uniKit";

/* src/pages/university/UniversityPartners.jsx */

const LABEL = { pending: "Invitation", active: "Partenaire", declined: "Refusée", ended: "Terminé" };
const TONE = { pending: "amber", active: "emerald", declined: "rose", ended: "slate" };
const STEP = { pending: 1, declined: 1, active: 2, ended: 3 };
const CONV = { draft: "Brouillon", to_sign: "À signer", signed: "Signée", archived: "Archivée" };
const CARD =
  "relative rounded-2xl border border-white bg-white/90 shadow-[0_14px_34px_-24px_rgba(11,52,69,0.45)] backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#16B8B1]/70 hover:shadow-[0_22px_40px_-24px_rgba(15,150,145,0.55)] dark:border-white/10 dark:bg-white/[0.06] [&:has(details[open])]:z-30";

export const META = {
  cols: [
    { id: "pending", label: "Invitations", dot: "bg-amber-400" },
    { id: "active", label: "Partenaires", dot: "bg-[#16B8B1]" },
    { id: "declined", label: "Refusées", dot: "bg-rose-400" },
    { id: "ended", label: "Terminés", dot: "bg-slate-300" },
  ],
  status: (p) => p.status,
  text: (p) => `${p.company?.name || ""} ${p.company?.sector || ""} ${p.company?.city || ""}`,
  types: null,
  type: () => null,
  action: "Inviter une entreprise",
  searchHint: "Rechercher un partenaire…",
};

const place = (c) => [c?.sector, c?.city].filter(Boolean).join(", ") || "Secteur non renseigné";

const TEMPLATES = [
  ["Stages", "Bonjour, nous souhaitons établir un partenariat pour accueillir nos étudiants en stage et leur diffuser vos offres."],
  ["Alternance", "Bonjour, nous aimerions vous compter parmi nos partenaires pour proposer des contrats d'alternance à nos étudiants."],
  ["Premier emploi", "Bonjour, nous cherchons des entreprises partenaires pour faciliter l'insertion professionnelle de nos jeunes diplômés."],
];
const MAX = 500;

export function InviteModal({ onClose, onDone }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [list, setList] = useState(null);
  const [pick, setPick] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.get("/university/partnerships/companies", { params: { q: dq } })
      .then((r) => setList(r.data.companies || []))
      .catch(() => setList([]));
  }, [dq]);

  const items = (list || []).map((c) => ({
    id: c.id,
    title: c.name,
    sub: place(c),
    img: c.logo_url,
  }));
  const chosen = items.find((i) => String(i.id) === String(pick));

  const send = async () => {
    setBusy(true);
    setErr("");
    try {
      await api.post("/university/partnerships", { company_id: pick, message });
      onDone();
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      icon={Handshake}
      title="Inviter une entreprise"
      subtitle="Elle recevra une demande de partenariat qu'elle pourra accepter ou refuser."
      footer={
        <>
          <span className="mr-auto text-[12.5px] font-semibold text-slate-400">
            {chosen ? `Invitation pour ${chosen.title}` : "Choisissez une entreprise pour continuer"}
          </span>
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn onClick={send} loading={busy} disabled={!pick}><Send size={14} />Envoyer l'invitation</Btn>
        </>
      }
    >
      <div>
        <Step n={1} title="Choisissez l'entreprise" hint="Recherchez par nom, secteur ou ville." done={!!pick}>
          <PickGrid
            items={items}
            value={pick}
            onChange={setPick}
            q={q}
            setQ={setQ}
            loading={list === null}
            round="rounded-xl"
            empty="Aucune entreprise disponible."
          />
        </Step>
        <Step n={2} title="Ajoutez un message" hint="Facultatif : un mot personnalisé rassure l'entreprise." done={message.trim().length > 0}>
          <div className="mb-2.5 flex flex-wrap gap-2">
            {TEMPLATES.map(([label, text]) => (
              <button
                key={label}
                type="button"
                onClick={() => setMessage(text)}
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold ring-1 transition",
                  message === text
                    ? "bg-[#D9F5F3] text-[#0F7F7A] ring-[#16B8B1]/40"
                    : "bg-white text-slate-500 ring-[#DCEAF2] hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                )}
              >
                <Sparkles size={12} />{label}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            maxLength={MAX}
            className={inputCls}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Écrivez votre message ou choisissez un modèle ci-dessus."
          />
          <p className="mt-1 text-right text-[12px] font-semibold tabular-nums text-slate-400">{message.length}/{MAX}</p>
        </Step>
      </div>

      <Section icon={Mail} title="Aperçu de ce que l'entreprise recevra">
        <div className="flex items-start gap-3.5 rounded-2xl bg-gradient-to-br from-[#D9F5F3]/70 to-[#EAF5FC] p-4 ring-1 ring-[#16B8B1]/20 dark:from-[#16B8B1]/10 dark:to-transparent dark:ring-white/10">
          <span className="rounded-xl shadow-sm ring-2 ring-white dark:ring-white/10">
            <Photo src={chosen?.img} name={chosen?.title || "?"} size={44} round="rounded-xl" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-extrabold text-[#0B2235] dark:text-white">{chosen?.title || "Nom de l'entreprise"}</p>
            <p className="text-[12.5px] font-semibold text-slate-500">Demande de partenariat de votre université</p>
            <p className={cx("mt-2 text-[13px] leading-5", message ? "font-semibold text-[#0B2235] dark:text-white" : "italic font-semibold text-slate-400")}>
              {message || "Aucun message : l'entreprise verra seulement la demande."}
            </p>
          </div>
        </div>
      </Section>

      {err && (
        <Modal
          open
          onClose={() => setErr("")}
          title="Envoi impossible"
          footer={<Btn onClick={() => setErr("")}>Compris</Btn>}
        >
          <p className="text-[13px] font-semibold">{err}</p>
        </Modal>
      )}
    </Modal>
  );
}

/* inline = boutons visibles directement (utilisé dans le pied de la modale de détails) */
function Actions({ p, canWrite, act, ask, onBefore, onDetails, inline }) {
  const run = (fn) => () => {
    onBefore?.();
    fn();
  };
  const received = p.status === "pending" && p.initiated_by === "company";
  const sent = p.status === "pending" && p.initiated_by === "university";
  const hasMenu = (canWrite && (p.status === "active" || sent)) || p.company?.owner_user_id;

  const cancel = canWrite && sent && (
    <Btn size="sm" variant="danger" onClick={run(() => act(p.id, "decline"))}>Annuler l'invitation</Btn>
  );
  const end = canWrite && p.status === "active" && (
    <Btn
      size="sm"
      variant="danger"
      onClick={run(() =>
        ask({
          title: "Mettre fin à ce partenariat ?",
          text: `${p.company?.name} ne pourra plus recevoir vos offres.`,
          danger: true,
          confirmLabel: "Mettre fin",
          onYes: () => act(p.id, "end"),
        })
      )}
    >
      Mettre fin
    </Btn>
  );
  const message = p.company?.owner_user_id && (
    <ContextMessageButton
      userId={p.company.owner_user_id}
      context="partenariat"
      contextId={p.id}
      className="rounded-xl bg-[#EAF5FC] px-3 py-2 text-[12.5px] font-semibold text-[#0B2235] dark:bg-white/10 dark:text-white"
    />
  );

  if (inline) {
    return (
      <div className="mr-auto flex flex-wrap items-center gap-2">
        {message}
        {cancel}
        {end}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {received && canWrite && (
        <>
          <Btn size="sm" onClick={run(() => act(p.id, "accept"))}>Accepter</Btn>
          <Btn size="sm" variant="ghost" onClick={run(() => act(p.id, "decline"))}>Refuser</Btn>
        </>
      )}
      {onDetails && (
        <Btn size="sm" variant="soft" onClick={() => onDetails(p)}>
          Détails<ChevronRight size={13} />
        </Btn>
      )}
      {hasMenu && (
        <details className="relative ml-auto">
          <summary
            aria-label="Plus d'actions"
            className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-xl text-slate-400 transition hover:bg-[#EAF5FC] [&::-webkit-details-marker]:hidden dark:hover:bg-white/10"
          >
            <MoreHorizontal size={16} />
          </summary>
          <div className="absolute bottom-full right-0 z-20 grid min-w-[190px] gap-1 rounded-2xl border border-[#DCEAF2] bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#0B2234]">
            {message}
            {cancel}
            {end}
          </div>
        </details>
      )}
    </div>
  );
}

/* Avancement : invitation, partenariat, fin */
const Track = ({ p }) => (
  <div>
    <div className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cx(
            "h-1.5 flex-1 rounded-full transition-all duration-500",
            i > STEP[p.status]
              ? "bg-[#DCEAF2] dark:bg-white/10"
              : p.status === "declined"
              ? "bg-rose-400"
              : "bg-gradient-to-r from-[#1CC7C0] to-[#16B8B1]"
          )}
        />
      ))}
    </div>
    <p className="mt-1.5 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
      {p.status === "active"
        ? `Partenaire depuis le ${fmt(p.started_at)}`
        : p.status === "pending"
        ? `${p.initiated_by === "company" ? "Demande reçue" : "Invitation envoyée"} le ${fmt(p.created_at)}`
        : `${LABEL[p.status]}, créé le ${fmt(p.created_at)}`}
    </p>
  </div>
);

const ago = (d) => {
  const n = Math.round((Date.now() - new Date(d).getTime()) / 864e5);
  if (!Number.isFinite(n)) return "";
  return n <= 0 ? "aujourd'hui" : n === 1 ? "hier" : `il y a ${n} jours`;
};

/* Parcours vertical du partenariat */
function Timeline({ p }) {
  const fromCompany = p.initiated_by === "company";
  const steps = [
    { label: fromCompany ? "Demande reçue" : "Invitation envoyée", date: p.created_at, state: "done" },
    p.status === "declined"
      ? { label: "Invitation refusée", date: p.updated_at, state: "bad" }
      : { label: "Partenariat confirmé", date: p.started_at, state: p.status === "active" || p.status === "ended" ? "done" : "todo" },
  ];
  if (p.status !== "declined") steps.push({ label: "Partenariat terminé", date: p.ended_at, state: p.status === "ended" ? "done" : "todo" });
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-3.5 pb-5 last:pb-0">
          {i < steps.length - 1 && (
            <span className={cx("absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 rounded-full", s.state === "done" ? "bg-[#16B8B1]" : "bg-[#DCEAF2] dark:bg-white/10")} />
          )}
          <span className={cx(
            "relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ring-4 ring-white dark:ring-[#0B2234]",
            s.state === "done" ? "bg-[#16B8B1]" : s.state === "bad" ? "bg-rose-400" : "bg-[#DCEAF2] dark:bg-white/10"
          )}>
            {s.state === "done" && <Check size={12} strokeWidth={3.5} />}
            {s.state === "bad" && <X size={12} strokeWidth={3.5} />}
          </span>
          <span className="min-w-0">
            <span className={cx("block text-[13px] font-bold", s.state === "todo" ? "text-slate-400" : "text-[#0B2235] dark:text-white")}>{s.label}</span>
            <span className="block text-[12px] font-semibold text-slate-400">{s.state === "todo" ? "À venir" : fmt(s.date)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function DetailModal({ p, onClose, ...rest }) {
  const [full, setFull] = useState(null);
  const [convs, setConvs] = useState(null);
  const [opps, setOpps] = useState(null);
  const [more, setMore] = useState(false);
  const [tab, setTab] = useState("about");
  const id = p.company?.id;

  useEffect(() => {
    let live = true;
    const load = (url, pick, set, fallback) =>
      api.get(url)
        .then((r) => live && set(pick(r.data)))
        .catch(() => live && set(fallback));
    load(`/companies/${id}`, (d) => d?.company || d?.data || d || {}, setFull, {});
    load("/university/conventions", (d) => (d.conventions || []).filter((c) => Number(c.company_id) === Number(id)), setConvs, []);
    load("/university/opportunities", (d) => (d.opportunities || []).filter((o) => Number(o.company?.id ?? o.company_id) === Number(id)), setOpps, []);
    return () => { live = false; };
  }, [id]);

  const c = { ...p.company, ...full };
  const site = c.website && (/^https?:\/\//.test(c.website) ? c.website : `https://${c.website}`);
  const about = c.description || c.about || "";
  const received = p.status === "pending" && p.initiated_by === "company";
  const sent = p.status === "pending" && p.initiated_by === "university";
  const { canWrite, act } = rest;
  const decide = (action) => () => { onClose(); act(p.id, action); };

  /* Prochaine étape calculée automatiquement selon l'état du partenariat */
  const step = received
    ? { tone: "amber", icon: Mail, title: "Cette entreprise attend votre réponse", text: `Elle vous a invité ${ago(p.created_at)}. Acceptez pour lui diffuser vos offres et placer vos étudiants.` }
    : sent
    ? { tone: "teal", icon: Clock, title: "En attente de sa réponse", text: `Invitation envoyée ${ago(p.created_at)}. Vous serez notifié dès que l'entreprise aura répondu.` }
    : p.status === "active"
    ? { tone: "teal", icon: Sparkles, title: opps && opps.length === 0 ? "Partenariat actif : aucune offre pour le moment" : "Partenariat actif", text: convs && opps ? `${opps.length} offre(s) et ${convs.length} convention(s) avec cette entreprise.` : "Chargement de l'activité…" }
    : p.status === "declined"
    ? { tone: "rose", icon: X, title: "Invitation refusée", text: "L'entreprise a décliné le partenariat." }
    : { tone: "slate", icon: Check, title: "Partenariat terminé", text: "Cette collaboration est clôturée." };

  const contacts = [
    [Mail, "E-mail", c.contact_email || c.email, (v) => `mailto:${v}`],
    [Phone, "Téléphone", c.phone, (v) => `tel:${v}`],
    [Globe, "Site web", c.website, () => site],
  ].filter((x) => x[2]);
  const statics = [
    [MapPin, "Adresse", [c.address, c.city, c.country].filter(Boolean).join(", ")],
    [Users, "Taille", c.size && `${c.size} personnes`],
  ].filter((x) => x[2]);

  const hero = (
    <div>
      <div className={cx("relative h-28 overflow-hidden bg-gradient-to-br", BANNER[p.status] || BANNER.ended)}>
        <span aria-hidden="true" className="absolute -right-10 -top-14 h-44 w-60 rounded-full bg-white/50 blur-2xl" />
        <span aria-hidden="true" className="absolute -bottom-16 left-10 h-40 w-56 rounded-full bg-[#35E0D6]/30 blur-3xl" />
      </div>
      <div className="flex flex-wrap items-end gap-4 px-6">
        <span className="-mt-10 rounded-3xl shadow-lg ring-4 ring-white dark:ring-[#0B2234]">
          <Photo src={c.logo_url} name={c.name} size={80} round="rounded-3xl" />
        </span>
        <div className="min-w-0 flex-1 pb-1">
          <h3 className="truncate text-[20px] font-extrabold tracking-tight text-[#0B2235] dark:text-white">{c.name || "Entreprise"}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge tone={TONE[p.status]} dot>{LABEL[p.status]}</Badge>
            {c.sector && <Badge tone="blue">{c.sector}</Badge>}
            {c.city && (
              <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">
                <MapPin size={13} />{c.city}
              </span>
            )}
          </div>
        </div>
        {c.id && (
          <Link
            to={`/companies/${c.id}`}
            className="mb-1 inline-flex items-center gap-1.5 rounded-xl bg-[#D9F5F3] px-3.5 py-2 text-[13px] font-bold text-[#0F7F7A] transition hover:bg-[#c4efeb]"
          >
            Profil public<ExternalLink size={13} />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      wide="xl"
      title={c.name || "Entreprise"}
      hero={hero}
      footer={
        <>
          <Actions p={p} {...rest} inline onBefore={onClose} />
          <Btn variant="ghost" onClick={onClose}>Fermer</Btn>
        </>
      }
    >
      <Callout
        tone={step.tone}
        icon={step.icon}
        title={step.title}
        actions={
          received && canWrite && (
            <>
              <Btn size="sm" onClick={decide("accept")}><Check size={14} />Accepter</Btn>
              <Btn size="sm" variant="ghost" onClick={decide("decline")}>Refuser</Btn>
            </>
          )
        }
      >
        {step.text}
      </Callout>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={Users} value={p.placed_students || 0} label="Étudiants placés" />
        <Stat icon={Megaphone} value={opps?.length ?? p.offers_count ?? 0} label="Offres diffusées" />
        <Stat icon={FileSignature} value={convs?.length ?? "…"} label="Conventions" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4">
          <TabsBar
            value={tab}
            onChange={setTab}
            options={[
              { id: "about", label: "À propos" },
              { id: "convs", label: "Conventions", count: convs?.length ?? 0 },
              { id: "offers", label: "Offres", count: opps?.length ?? 0 },
            ]}
          />

          {tab === "about" && (
            full === null ? (
              <p className="text-[13px] font-semibold text-slate-400">Chargement de la fiche…</p>
            ) : (
              <div className="space-y-5">
                {about ? (
                  <div>
                    <p className={cx("text-[13px] font-semibold leading-6 text-slate-600 dark:text-slate-300", !more && "line-clamp-4")}>{about}</p>
                    {about.length > 280 && (
                      <button type="button" onClick={() => setMore((m) => !m)} className="mt-1 text-[12.5px] font-bold text-[#0F9691]">
                        {more ? "Voir moins" : "Lire la suite"}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-[13px] font-semibold text-slate-400">Cette entreprise n'a pas encore rédigé sa présentation.</p>
                )}
                {contacts.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {contacts.map(([Icon, label, value, href]) => (
                      <a
                        key={label}
                        href={href(value)}
                        target={label === "Site web" ? "_blank" : undefined}
                        rel="noreferrer"
                        className="group flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-[#DCEAF2] transition hover:ring-[#16B8B1]/60 dark:bg-white/5 dark:ring-white/10"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#D9F5F3] text-[#0F9691]"><Icon size={16} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-semibold text-slate-400">{label}</span>
                          <span className="block truncate text-[13px] font-bold text-[#0B2235] dark:text-white">{value}</span>
                        </span>
                        <ArrowUpRight size={15} className="text-slate-300 transition group-hover:text-[#16B8B1]" />
                      </a>
                    ))}
                  </div>
                )}
                {statics.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {statics.map(([Icon, label, value]) => (
                      <Info key={label} icon={Icon} label={label} wrap>{value}</Info>
                    ))}
                  </div>
                )}
              </div>
            )
          )}

          {tab === "convs" && (
            convs === null ? <p className="text-[13px] font-semibold text-slate-400">Chargement…</p>
            : convs.length === 0 ? <EmptyList icon={FileSignature} text="Aucune convention avec cette entreprise pour le moment." />
            : (
              <ul className="space-y-2">
                {convs.slice(0, 8).map((x) => {
                  const [lbl, cls] = CONV_STATUS[x.status] || [x.status, "slate"];
                  return (
                    <li key={x.id}>
                      <Link to={`/conventions/${x.id}`} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-[#DCEAF2] transition hover:ring-[#16B8B1]/60 dark:bg-white/5 dark:ring-white/10">
                        <Photo src={x.student?.avatar_url} name={x.student?.full_name} size={36} round="rounded-full" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-extrabold text-[#0B2235] dark:text-white">{x.student?.full_name || "Étudiant"}</span>
                          <span className="block truncate text-[12px] font-semibold text-slate-400">{x.start_date ? `Dès le ${fmt(x.start_date)}` : "Dates à définir"}</span>
                        </span>
                        <Badge tone={cls} dot>{lbl}</Badge>
                        <ChevronRight size={15} className="text-slate-300" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )
          )}

          {tab === "offers" && (
            opps === null ? <p className="text-[13px] font-semibold text-slate-400">Chargement…</p>
            : opps.length === 0 ? <EmptyList icon={Megaphone} text="Cette entreprise n'a diffusé aucune offre pour le moment." />
            : (
              <ul className="space-y-2">
                {opps.slice(0, 8).map((x) => (
                  <li key={x.id} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-[#DCEAF2] dark:bg-white/5 dark:ring-white/10">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#D9F5F3] text-[#0F9691]"><Megaphone size={16} /></span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold text-[#0B2235] dark:text-white">{x.title}</span>
                    <Badge tone={x.status === "published" ? "emerald" : "slate"} dot>{x.status === "published" ? "Diffusée" : "Clôturée"}</Badge>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>

        <aside className="space-y-5">
          <Section icon={Clock} title="Parcours">
            <Timeline p={p} />
          </Section>
          {p.message && (
            <Section icon={Quote} title="Message">
              <p className="rounded-2xl bg-[#F1F8FC] p-3.5 text-[13px] font-semibold italic leading-5 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                {p.message}
              </p>
            </Section>
          )}
        </aside>
      </div>
    </Modal>
  );
}

function EmptyList({ icon: Icon, text }) {
  return (
    <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-[#16B8B1]/35 px-4 py-8 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#D9F5F3] text-[#0F9691]"><Icon size={18} /></span>
      <p className="max-w-xs text-[13px] font-semibold text-slate-400">{text}</p>
    </div>
  );
}

function PartnerCard({ p, row, ...rest }) {
  const c = p.company;

  const head = (
    <button type="button" onClick={() => rest.onDetails(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
      <span className="rounded-xl shadow-sm ring-2 ring-white dark:ring-white/10">
        <Photo src={c?.logo_url} name={c?.name} size={44} round="rounded-xl" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-extrabold text-[#0B2235] dark:text-white">{c?.name}</span>
        <span className="block truncate text-[12.5px] text-slate-500 dark:text-slate-400">{c?.sector || "Secteur non renseigné"}</span>
      </span>
    </button>
  );
  const top = (
    <div className="flex items-center gap-3">
      {head}
      <Badge tone={TONE[p.status]} dot>{LABEL[p.status]}</Badge>
    </div>
  );

  const facts = (
    <div className="space-y-3.5">
      <dl className="space-y-2">
        <Row label="Ville">{c?.city || "Non renseignée"}</Row>
        {p.status === "active" && (
          <>
            <Row label="Étudiants placés">{p.placed_students || 0}</Row>
            <Row label="Offres diffusées">{p.offers_count || 0}</Row>
          </>
        )}
      </dl>
      <Track p={p} />
      {!row && p.message && (
        <p className="line-clamp-2 flex gap-2 rounded-xl bg-[#F1F8FC] px-3 py-2 text-[12.5px] italic text-slate-500 dark:bg-white/5">
          <Quote size={13} className="mt-0.5 shrink-0 text-[#16B8B1]" />
          {p.message}
        </p>
      )}
    </div>
  );

  const foot = <Actions p={p} {...rest} />;

  if (row) {
    return (
      <article className={cx(CARD, "grid items-center gap-5 p-4 md:grid-cols-[1.1fr_1.2fr_auto]")}>
        {top}
        {facts}
        {foot}
      </article>
    );
  }

  return (
    <article className={CARD}>
      <div className={cx("rounded-t-2xl bg-gradient-to-br px-4 py-3.5", BANNER[p.status] || BANNER.ended)}>{top}</div>
      <div className="space-y-4 p-4">
        {facts}
        <div className="border-t border-[#DCEAF2] pt-3 dark:border-white/10">{foot}</div>
      </div>
    </article>
  );
}

export default function UniversityPartners({ items, filter, view, canWrite, reload, notify, ask, onDone, onCreate }) {
  const [detailId, setDetailId] = useState(null);
  const act = (id, action) =>
    api.put(`/university/partnerships/${id}`, { action })
      .then(() => {
        reload();
        if (action === "accept") onDone("Partenariat confirmé");
        else onDone("Partenariat mis à jour");
      })
      .catch((e) => notify(errText(e)));

  const rest = { canWrite, act, ask };
  const cols = META.cols.filter((c) => filter === "all" || c.id === filter);
  const shown = items.filter((p) => filter === "all" || p.status === filter);
  const detail = items.find((p) => p.id === detailId);
  const card = (p, row) => (
    <PartnerCard key={p.id} p={p} row={row} {...rest} onDetails={(x) => setDetailId(x.id)} />
  );

  return (
    <>
      {shown.length === 0 ? (
        <div className={cx(CARD, "flex flex-col items-center px-6 py-14 text-center")}>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B2235] ring-1 ring-white/90">
            <Handshake size={26} />
          </span>
          <p className="mt-4 text-[15px] font-extrabold text-[#0B2235] dark:text-white">
            Aucun partenaire ici
          </p>
          <p className="mt-1 max-w-md text-[13px] font-semibold text-slate-400">
            Invitez une entreprise pour lui diffuser vos offres et placer vos étudiants.
          </p>
          {canWrite && (
            <Btn className="mt-4" onClick={onCreate}>
              <Plus size={15} />Inviter une entreprise
            </Btn>
          )}
        </div>
      ) : view === "list" ? (
        <div className="space-y-2.5">{shown.map((p) => card(p, true))}</div>
      ) : (
        <div className={cx("grid items-start gap-4", cols.length > 1 && "md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(4,minmax(0,1fr))]")}>
          {cols.map((c) => {
            const list = shown.filter((p) => p.status === c.id);
            return (
              <section
                key={c.id}
                className="min-w-0 rounded-3xl border border-white/70 bg-white/45 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/10 dark:bg-white/[0.03]"
              >
                <h3 className="flex items-center gap-2 px-2 py-2.5 text-[13px] font-bold text-[#0B2235] dark:text-white">
                  <i className={cx("h-2.5 w-2.5 rounded-full", c.dot)} />
                  {c.label}
                  <span className="ml-auto grid h-5 min-w-[22px] tabular-nums place-items-center rounded-full bg-white/80 px-1.5 text-[12px] font-bold text-slate-500 shadow-sm dark:bg-white/10 dark:text-slate-300">
                    {list.length}
                  </span>
                </h3>
                <div className={cx("grid grid-cols-1 gap-3 [&>*]:min-w-0", cols.length === 1 && "md:grid-cols-2 xl:grid-cols-3")}>
                  {list.map((p) => card(p))}
                  {!list.length && (
                    <p className="rounded-2xl border border-dashed border-[#16B8B1]/35 py-8 text-center text-[12.5px] font-bold text-slate-400">
                      Aucun élément
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {detail && <DetailModal p={detail} onClose={() => setDetailId(null)} {...rest} />}
    </>
  );
}