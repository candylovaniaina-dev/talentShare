import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, CalendarDays, ExternalLink, Eye, FileSignature, FileText, Globe, Handshake, Loader2, Mail, MapPin, Megaphone, Phone, Send, Users } from "lucide-react";
import api from "../../services/api";
import { useDebounced } from "./ui";
import ContextMessageButton from "../../components/messaging/ContextMessageButton";
import { Photo, cx, errText, fmt } from "../../components/university/uniShared";
import { Board, Btn, Empty, Field, ListRow, Modal, PickGrid, Stepper, Tag, inputCls } from "../../components/university/uniKit";

/* Emplacement : src/pages/university/UniversityPartners.jsx (remplace l'ancien fichier)
 * Onglet « Partenaires » : le filtre, la recherche et le mode (Pipeline / Liste) viennent de la page parente. */

const STATUS_LABEL = { pending: "Invitation", active: "Partenaire", declined: "Refusée", ended: "Terminé" };
const TONE = { pending: "amber", active: "emerald", declined: "rose", ended: "slate" };
const STEP = { pending: 0, declined: 0, active: 1, ended: 2 };
const CONV_LABEL = { draft: "Brouillon", to_sign: "À signer", signed: "Signée", archived: "Archivée" };
const CONV_TONE = { draft: "slate", to_sign: "amber", signed: "emerald", archived: "slate" };

export const META = {
  cols: [
    { id: "pending", label: "Invitations", dot: "bg-amber-400", top: "border-t-amber-400" },
    { id: "active", label: "Partenaires", dot: "bg-emerald-500", top: "border-t-emerald-500" },
    { id: "declined", label: "Refusées", dot: "bg-rose-400", top: "border-t-rose-400" },
    { id: "ended", label: "Terminés", dot: "bg-slate-300", top: "border-t-slate-300" },
  ],
  status: (p) => p.status,
  text: (p) => `${p.company?.name || ""} ${p.company?.sector || ""} ${p.company?.city || ""}`,
  types: null,
  type: () => null,
  desc: "Entreprises qui accueillent vos étudiants",
  action: "Inviter une entreprise",
  searchHint: "Rechercher un partenaire…",
};

/* ---------------- Modale d'invitation ---------------- */
export function InviteModal({ onClose, onDone }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [list, setList] = useState(null);
  const [pick, setPick] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { api.get("/university/partnerships/companies", { params: { q: dq } }).then((r) => setList(r.data.companies || [])).catch(() => setList([])); }, [dq]);
  const items = (list || []).map((c) => ({ id: c.id, title: c.name, sub: [c.sector, c.city].filter(Boolean).join(" · "), img: c.logo_url }));

  const send = async () => {
    setBusy(true); setErr("");
    try { await api.post("/university/partnerships", { company_id: pick, message }); onDone(); }
    catch (e) { setErr(errText(e)); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} wide icon={Handshake} title="Inviter une entreprise" subtitle="Elle recevra une demande de partenariat à accepter."
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={send} loading={busy} disabled={!pick}><Send size={14} />Envoyer l'invitation</Btn></>}>
      <Field label="Entreprise"><PickGrid items={items} value={pick} onChange={setPick} q={q} setQ={setQ} loading={list === null} round="rounded-xl" empty="Aucune entreprise disponible." /></Field>
      <Field label="Message (optionnel)"><textarea rows={3} className={inputCls} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Nous aimerions accueillir vos stagiaires et diffuser vos offres auprès de nos étudiants." /></Field>
      {err && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-[12.5px] font-medium text-rose-600">{err}</p>}
    </Modal>
  );
}

/* ---------------- Boutons d'action (cartes, lignes et modale de détails) ---------------- */
function Actions({ p, canWrite, act, ask, nav, onDetails, onBefore }) {
  const run = (fn) => () => { onBefore?.(); fn(); }; // onBefore ferme la modale avant d'agir
  return (
    <>

      {onDetails && <Btn size="sm" variant="soft" onClick={() => onDetails(p)}>Voir les détails</Btn>}
      {p.status === "active" && canWrite && (
        <Btn size="sm" variant="ghost" onClick={run(() => ask({ title: "Mettre fin à ce partenariat ?", text: `${p.company?.name} ne pourra plus recevoir vos offres.`, danger: true, confirmLabel: "Mettre fin", onYes: () => act(p.id, "end") }))}>Mettre fin</Btn>
      )}
      {p.status === "pending" && canWrite && p.initiated_by === "company" && <><Btn size="sm" onClick={run(() => act(p.id, "accept"))}>Accepter</Btn><Btn size="sm" variant="danger" onClick={run(() => act(p.id, "decline"))}>Refuser</Btn></>}
      {p.status === "pending" && canWrite && p.initiated_by === "university" && <Btn size="sm" variant="ghost" onClick={run(() => act(p.id, "decline"))}>Annuler</Btn>}
      {p.company?.owner_user_id && (
        <ContextMessageButton userId={p.company.owner_user_id} context="partenariat" contextId={p.id}
          className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-3 py-2 text-[12px] font-semibold text-[#0B3445] transition hover:bg-slate-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20" />
      )}
    </>
  );
}

/* ---------------- Modale de détails de l'entreprise ---------------- */
const Section = ({ title, children }) => (
  <section>
    <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">{title}</h4>
    {children}
  </section>
);
const Stat = ({ icon: Icon, label, value }) => (
  <div className="rounded-2xl bg-white/50 px-4 py-3 dark:bg-white/5">
    <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><Icon size={12} />{label}</p>
    <p className="mt-1 text-[22px] font-bold leading-none text-[#0B3445] dark:text-white">{value ?? "—"}</p>
  </div>
);
const Loading = () => <p className="flex items-center gap-2 text-[12.5px] text-slate-400"><Loader2 size={14} className="animate-spin" />Chargement…</p>;

function DetailModal({ p, onClose, ...rest }) {
  const co = p.company || {};
  const [full, setFull] = useState(null);
  const [convs, setConvs] = useState(null);
  const [opps, setOpps] = useState(null);

  // Tout se charge automatiquement à l'ouverture
  useEffect(() => {
    let live = true;
    api.get(`/companies/${co.id}`).then((r) => live && setFull(r.data?.company || r.data?.data || r.data || {})).catch(() => live && setFull({}));
    api.get("/university/conventions").then((r) => live && setConvs((r.data.conventions || []).filter((c) => Number(c.company_id) === Number(co.id)))).catch(() => live && setConvs([]));
    api.get("/university/opportunities").then((r) => live && setOpps((r.data.opportunities || []).filter((o) => Number(o.company?.id ?? o.company_id) === Number(co.id)))).catch(() => live && setOpps([]));
    return () => { live = false; };
  }, [co.id]);

  const c = { ...co, ...(full || {}) };
  const site = c.website ? (/^https?:\/\//.test(c.website) ? c.website : `https://${c.website}`) : null;
  const rows = [
    [MapPin, "Localisation", [c.address, c.city, c.country].filter(Boolean).join(", ")],
    [Globe, "Site web", site && <a href={site} target="_blank" rel="noreferrer" className="font-semibold text-[#0F9691] hover:underline">{c.website}</a>],
    [Mail, "E-mail", c.contact_email || c.email],
    [Phone, "Téléphone", c.phone],
    [Users, "Taille", c.size],
  ].filter(([, , v]) => v);

  return (
    <Modal open onClose={onClose} wide icon={Building2} title={c.name || "Entreprise"} subtitle={[c.sector, c.city].filter(Boolean).join(" · ") || "Partenaire"}
      footer={<><Actions p={p} {...rest} onBefore={onClose} /><Btn variant="ghost" onClick={onClose} className="ml-auto">Fermer</Btn></>}>
      <div className="flex flex-wrap items-center gap-4">
        <Photo src={c.logo_url} name={c.name} size={72} round="rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[18px] font-bold text-[#0B3445] dark:text-white">{c.name}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Tag tone={TONE[p.status]}>{STATUS_LABEL[p.status] || p.status}</Tag>
            {c.sector && <Tag tone="blue">{c.sector}</Tag>}
          </div>
        </div>
        {c.id && <Link to={`/companies/${c.id}`} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F9691] hover:underline">Voir le profil public<ExternalLink size={13} /></Link>}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={Users} label="Étudiants placés" value={p.placed_students} />
        <Stat icon={FileText} label="Offres diffusées" value={p.offers_count} />
        <Stat icon={FileSignature} label="Conventions" value={convs === null ? "…" : convs.length} />
      </div>

      <Section title="Partenariat">
        <div className="space-y-3 rounded-2xl bg-white/50 p-4 dark:bg-white/5">
          <Stepper steps={["Invitation", "Partenaire", "Terminé"]} current={STEP[p.status] ?? 0} />
          <div className="grid gap-2 text-[12.5px] text-slate-600 dark:text-slate-300 sm:grid-cols-2">
            <p className="flex items-center gap-2"><CalendarDays size={14} className="text-slate-400" />{p.status === "active" ? `Partenaire depuis le ${fmt(p.started_at)}` : `Créé le ${fmt(p.created_at)}`}</p>
            <p className="flex items-center gap-2"><Handshake size={14} className="text-slate-400" />{p.initiated_by === "company" ? "Demande de l'entreprise" : "Invitation de l'université"}</p>
          </div>
          {p.message && <p className="rounded-xl bg-white/75 px-3.5 py-2.5 text-[12.5px] italic text-slate-600 dark:bg-white/5 dark:text-slate-300">« {p.message} »</p>}
        </div>
      </Section>

      <Section title="À propos de l'entreprise">
        {full === null ? <Loading /> : (
          <div className="space-y-3">
            {(c.description || c.about) && <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{c.description || c.about}</p>}
            {rows.length > 0 ? (
              <dl className="grid gap-2.5 sm:grid-cols-2">
                {rows.map(([Icon, label, value]) => (
                  <div key={label} className="flex items-center gap-3 rounded-2xl border border-[#0B3445]/10/80 p-3 dark:border-white/10">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/10"><Icon size={15} /></span>
                    <div className="min-w-0"><dt className="text-[11px] text-slate-400">{label}</dt><dd className="truncate text-[13px] font-medium text-[#0B3445] dark:text-white">{value}</dd></div>
                  </div>
                ))}
              </dl>
            ) : !(c.description || c.about) && <p className="text-[12.5px] text-slate-400">Aucune information complémentaire renseignée.</p>}
          </div>
        )}
      </Section>

      <Section title={`Conventions avec cette entreprise${convs ? ` (${convs.length})` : ""}`}>
        {convs === null ? <Loading /> : convs.length === 0 ? <p className="text-[12.5px] text-slate-400">Aucune convention pour le moment.</p> : (
          <ul className="grid gap-2">
            {convs.slice(0, 5).map((cv) => (
              <li key={cv.id}>
                <Link to={`/conventions/${cv.id}`} className="flex items-center gap-3 rounded-2xl border border-[#0B3445]/10/80 p-3 transition hover:bg-white/50 dark:border-white/10 dark:hover:bg-white/5">
                  <Photo src={cv.student?.avatar_url} name={cv.student?.full_name} size={36} round="rounded-full" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{cv.title}</span><span className="block truncate text-[11.5px] text-slate-400">{cv.student?.full_name || "Étudiant"}</span></span>
                  <Tag tone={CONV_TONE[cv.status]}>{CONV_LABEL[cv.status] || cv.status}</Tag>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Offres diffusées${opps ? ` (${opps.length})` : ""}`}>
        {opps === null ? <Loading /> : opps.length === 0 ? <p className="text-[12.5px] text-slate-400">Aucune offre diffusée pour cette entreprise.</p> : (
          <ul className="grid gap-2">
            {opps.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-[#0B3445]/10/80 p-3 dark:border-white/10">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-400/10"><Megaphone size={15} /></span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{o.title}</span>
                <Tag tone={o.status === "published" ? "blue" : "slate"}>{o.status === "published" ? "Diffusée" : "Clôturée"}</Tag>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Modal>
  );
}

/* ---------------- Carte (pipeline) ---------------- */
function PartnerCard({ p, col, ...rest }) {
  return (
    <article className={cx("overflow-hidden rounded-[18px] border border-t-[3px] border-[#0B3445]/10/80 bg-white/75 transition hover:shadow-[0_18px_40px_-22px_rgba(11,31,51,0.45)] dark:border-white/10 dark:bg-white/[0.06]", col.top)}>
      <div className="space-y-3 p-4">
        <button type="button" onClick={() => rest.onDetails(p)} className="flex w-full items-start gap-3 text-left" aria-label={`Détails de ${p.company?.name}`}>
          <Photo src={p.company?.logo_url} name={p.company?.name} size={44} round="rounded-xl" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-[14px] font-bold text-[#0B3445] dark:text-white">{p.company?.name}</span>
              {p.status === "pending" && <Tag tone="amber">{p.initiated_by === "company" ? "Reçue" : "Envoyée"}</Tag>}
            </span>
            <span className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-slate-400">{p.company?.city && <MapPin size={11} />}{[p.company?.sector, p.company?.city].filter(Boolean).join(" · ") || "—"}</span>
          </span>
        </button>
        <div className="rounded-2xl bg-white/50 p-3 dark:bg-white/5">
          <Stepper steps={["Invitation", "Partenaire", "Terminé"]} current={STEP[p.status] ?? 0} />
        </div>
        {p.status === "active" && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/50 px-3.5 py-2.5 dark:bg-white/5"><p className="flex items-center gap-1.5 text-[11px] text-slate-400"><Users size={12} />Étudiants placés</p><p className="mt-1 text-[20px] font-bold leading-none text-[#0B3445] dark:text-white">{p.placed_students}</p></div>
            <div className="rounded-2xl bg-white/50 px-3.5 py-2.5 dark:bg-white/5"><p className="flex items-center gap-1.5 text-[11px] text-slate-400"><FileText size={12} />Offres diffusées</p><p className="mt-1 text-[20px] font-bold leading-none text-[#0B3445] dark:text-white">{p.offers_count}</p></div>
          </div>
        )}
        {p.message && <p className="line-clamp-2 rounded-2xl bg-white/50 px-3.5 py-2 text-[12px] italic text-slate-600 dark:bg-white/5 dark:text-slate-300">« {p.message} »</p>}
        <p className="flex items-center gap-2 text-[12px] text-slate-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10"><CalendarDays size={14} /></span>
          {p.status === "active" ? `Depuis le ${fmt(p.started_at)}` : fmt(p.created_at)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-[#0B3445]/[0.07] px-4 py-2.5 dark:border-white/10"><Actions p={p} {...rest} /></div>
    </article>
  );
}

/* ---------------- Onglet ---------------- */
export default function UniversityPartners({ items, filter, view, canWrite, reload, notify, ask, onDone }) {
  const nav = useNavigate();
  const [detail, setDetail] = useState(null);
  const act = (id, action) => api.put(`/university/partnerships/${id}`, { action })
    .then(() => { reload(); if (action === "accept") onDone("Partenariat confirmé"); })
    .catch((e) => notify(errText(e), "err"));
  const rest = { canWrite, act, ask, nav, onDetails: setDetail };

  return (
    <>
      <Board cols={META.cols} items={items} status={META.status} filter={filter} view={view}
        renderCard={(p, col) => <PartnerCard p={p} col={col} {...rest} />}
        renderRow={(p) => (
          <ListRow lead={<Photo src={p.company?.logo_url} name={p.company?.name} size={44} round="rounded-xl" />}
            title={p.company?.name} sub={[p.company?.sector, p.company?.city].filter(Boolean).join(" · ") || "—"}
            tags={<Tag tone={TONE[p.status]}>{STATUS_LABEL[p.status] || p.status}</Tag>}
            meta={p.status === "active" ? `${p.placed_students} placés · ${p.offers_count} offres` : fmt(p.created_at)}
            actions={<Actions p={p} {...rest} />} />
        )}
        empty={<Empty icon={Handshake} title="Aucun partenaire ici" text="Invitez les entreprises avec lesquelles vous collaborez pour diffuser leurs offres à vos étudiants." />} />
      {detail && <DetailModal p={detail} onClose={() => setDetail(null)} canWrite={canWrite} act={act} ask={ask} nav={nav} />}
    </>
  );
}