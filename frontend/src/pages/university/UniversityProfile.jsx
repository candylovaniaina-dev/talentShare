/* Emplacement : src/pages/university/UniversityProfile.jsx
 * Refonte UI : même direction artistique que « Mon activité · Profil » (espace entreprise).
 * Mêmes appels API, mêmes données, mêmes règles métier, mêmes modales.
 * Aqua : panneaux de verre, tuiles dégradées, accents turquoise, police Plus Jakarta Sans. */

import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, Building2, CalendarClock, Check, ExternalLink, Globe,
  GraduationCap, Layers, Mail, MapPin, Megaphone, Pencil, Phone, Plus, Rocket, Target, UserPlus, Users,
  UsersRound, Zap,
} from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Embedded, Empty, ErrorState, LABELS, Modal, Panel, Ring, Spinner,
  SuccessModal, cx, errMsg, useFetch, useToast, verifTone,
} from "./ui";
import UniversityForm, { LocationMap } from "./UniversityForm";
import UniversityTeam from "./UniversityTeam";
import UniversityStudents from "./UniversityStudents";
import UniversityAcademic from "./UniversityAcademic";
import UniversityPublishedOffers from "./UniversityPublishedOffers";
import PublishResourceModal from "./PublishResourceModal";

/* -------------------------------------------------------------------------- */
/*                               TOKENS DE STYLE                              */
/* -------------------------------------------------------------------------- */

/* Panneau flottant en verre (identique à la page entreprise) */
const glass =
  "rounded-[28px] border border-white/90 bg-white/70 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)] dark:border-white/10 dark:bg-[#0F2338]/80";

const TILE = {
  navy: "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
  teal: "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
  blue: "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
  amber: "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  violet: "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
};

const GLOW = {
  navy: "shadow-[0_14px_24px_-10px_rgba(11,52,69,0.7)]",
  teal: "shadow-[0_14px_24px_-10px_rgba(22,184,177,0.85)]",
  blue: "shadow-[0_14px_24px_-10px_rgba(79,155,240,0.8)]",
  amber: "shadow-[0_14px_24px_-10px_rgba(245,165,36,0.8)]",
  violet: "shadow-[0_14px_24px_-10px_rgba(139,124,240,0.8)]",
};

const HEX = { navy: "#0B3445", teal: "#16B8B1", blue: "#4F9BF0", amber: "#F5A524", violet: "#8B7CF0" };

const TYPE_TILES = [
  { type: "stage", label: "Stage", hint: "Durée déterminée", note: "3 mois par défaut", icon: GraduationCap, accent: "blue" },
  { type: "alternance", label: "Alternance", hint: "Rythme école / entreprise", note: "12 mois par défaut", icon: CalendarClock, accent: "violet" },
  { type: "premier_emploi", label: "Premier emploi", hint: "Jeunes diplômés", note: "Sans durée fixe", icon: Rocket, accent: "teal" },
  { type: "mission", label: "Mission", hint: "Projet ponctuel", note: "2 mois par défaut", icon: Target, accent: "amber" },
];

const notifyBranding = () => window.dispatchEvent(new Event("university:updated"));

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Compteur animé : repart de la valeur précédente */
function useCountUp(target = 0, duration = 800) {
  const [val, setVal] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const to = Number(target) || 0;
    if (prefersReducedMotion()) { setVal(to); prev.current = to; return undefined; }
    const from = prev.current;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

/* ============ Création de la fiche (affichée directement dans l'onglet Profil) ============ */
export function UniversityCreate({ onCreated }) {
  const [, setSp] = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, notify] = useToast();

  const submit = async (body, logo) => {
    setSaving(true);
    try {
      await api.post("/university/onboarding", body);
      if (logo) {
        const fd = new FormData();
        fd.append("logo", logo);
        await api.post("/university/profile/logo", fd).catch(() => notify("Fiche créée, mais le logo n'a pas pu être envoyé. Vous pourrez l'ajouter ensuite.", "err"));
      }
      notifyBranding();
      setDone(true);
    } catch (e) { notify(errMsg(e), "err"); } finally { setSaving(false); }
  };

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <section className={cx(glass, "relative mb-5 overflow-hidden")}>
        <div className="relative h-20 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF]">
          <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute right-10 top-0 h-32 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
        </div>
        <div className="relative flex items-center gap-4 px-5 pb-5 sm:px-7">
          <span className={cx("-mt-8 flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] border-4 border-white bg-gradient-to-br", TILE.teal, GLOW.teal)}>
            <GraduationCap size={26} />
          </span>
          <div className="min-w-0 pt-3">
            <h2 className="text-[19px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Créez la fiche de votre établissement</h2>
            <p className="mt-1 max-w-2xl text-[13px] font-medium leading-relaxed text-[#0B3445]/60 dark:text-slate-300">
              Une fois votre fiche publiée, vous pourrez rattacher vos étudiants, inviter votre équipe et proposer vos ressources aux entreprises.
            </p>
          </div>
        </div>
      </section>
      <UniversityForm onSubmit={submit} submitting={saving} submitLabel="Créer ma fiche" />
      <SuccessModal open={done} title="Votre établissement est créé"
        text="Votre fiche est enregistrée. Découvrez-la et complétez-la pour inspirer confiance aux entreprises."
        cta="Voir ma fiche" onClose={() => { setSp({ tab: "profile" }); onCreated?.(); }} />
      {toast}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             BRIQUES D'AFFICHAGE                            */
/* -------------------------------------------------------------------------- */

function Row({ icon: Icon, label, children }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white/55 p-3 ring-1 ring-white">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#16B8B1] shadow-sm dark:bg-white/10"><Icon size={15} /></span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold text-[#0B3445]/45">{label}</p>
        <div className="mt-0.5 text-[13px] font-bold text-[#0B3445] dark:text-white">{children}</div>
      </div>
    </div>
  );
}

const ManageBtn = ({ onClick, children = "Gérer", icon }) => (
  <Btn size="sm" variant="soft" icon={icon} onClick={onClick}>{children}</Btn>
);

/* Pastille d'information : cliquable pour ajouter si vide */
function InfoChip({ icon: Icon, label, value, href, onAdd }) {
  if (!value) {
    if (!onAdd) return null;
    return (
      <button type="button" onClick={onAdd}
        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#0B3445]/20 bg-white/40 px-3 py-1.5 text-[11px] font-bold text-[#0B3445]/50 transition hover:border-[#16B8B1] hover:bg-white/80 hover:text-[#0F9691]">
        <Plus size={11} /> {label}
      </button>
    );
  }
  const cls = "inline-flex max-w-full items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-[12px] font-bold text-[#0B3445] ring-1 ring-white";
  const inner = (<><Icon size={13} className="shrink-0 text-[#16B8B1]" /><span className="truncate">{value}</span></>);
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={`${cls} transition hover:bg-white hover:text-[#0F9691]`}>
      {inner}<ExternalLink size={11} className="shrink-0 opacity-50" />
    </a>
  ) : <span className={cls}>{inner}</span>;
}

/* ============ En-tête identité ============ */
function IdentityHero({ uni, canWrite, canEdit, onPublish, onStudents, onEdit }) {
  const website = uni.website ? (uni.website.startsWith("http") ? uni.website : `https://${uni.website}`) : null;
  const place = [uni.city, uni.region].filter(Boolean).join(", ");
  const sub = [LABELS.uniType[uni.type] || uni.type, uni.sector, LABELS.uniSize[uni.size]].filter(Boolean).join(" · ");

  return (
    <section className={cx(glass, "relative overflow-hidden")}>
      <div className="relative h-24 overflow-hidden bg-gradient-to-br from-[#A8EDE8] via-[#BBDFFF] to-[#E4DCFF] sm:h-28">
        <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute right-10 top-0 h-32 w-48 rounded-full bg-[#16B8B1]/30 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-[#E4DCFF]/80 blur-2xl" />
      </div>

      <div className="relative px-5 pb-5 sm:px-7 sm:pb-6">
        <div className="-mt-12 flex flex-wrap items-end gap-4">
          <span className="relative shrink-0 rounded-[26px] border-4 border-white bg-white shadow-[0_18px_30px_-14px_rgba(11,52,69,0.5)]">
            <Avatar name={uni.name} src={uni.logo_path} size={92} round="rounded-[20px]" />
            {uni.is_verified && (
              <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] ring-4 ring-white" title="Établissement vérifié">
                <BadgeCheck size={15} />
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1 basis-56 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-extrabold tracking-tight text-[#0B3445] dark:text-white sm:text-2xl">{uni.name}</h2>
              {uni.is_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#16B8B1]/15 px-2.5 py-1 text-[10px] font-extrabold text-[#0B6F6B] ring-1 ring-[#16B8B1]/25">
                  <BadgeCheck size={12} /> Vérifié
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-semibold text-[#0B3445]/55">{sub || "Complétez les informations de votre établissement"}</p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1">
           
            {canEdit && <Btn variant="soft" icon={Pencil} onClick={onEdit}>Modifier la fiche</Btn>}
            {canWrite && <Btn icon={Megaphone} onClick={onPublish}>Publier une ressource</Btn>}
          </div>
        </div>

        {uni.description && (
          <p className="mt-5 line-clamp-2 max-w-4xl whitespace-pre-line text-[14px] font-medium leading-7 text-[#0B3445]/70 dark:text-slate-300">{uni.description}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <InfoChip icon={Building2} label="Type" value={LABELS.uniType[uni.type] || uni.type} onAdd={canEdit ? onEdit : null} />
          <InfoChip icon={Layers} label="Secteur" value={uni.sector} onAdd={canEdit ? onEdit : null} />
          <InfoChip icon={Users} label="Taille" value={uni.size ? LABELS.uniSize[uni.size] : ""} onAdd={canEdit ? onEdit : null} />
          <InfoChip icon={MapPin} label="Localisation" value={place} onAdd={canEdit ? onEdit : null} />
          <InfoChip icon={Globe} label="Site web" value={uni.website} href={website} onAdd={canEdit ? onEdit : null} />
          <InfoChip icon={Phone} label="Téléphone" value={uni.phone} onAdd={canEdit ? onEdit : null} />
        </div>
      </div>
    </section>
  );
}

/* ============ Publication rapide ============ */
function QuickPublish({ onPick, verified, published }) {
  return (
    <section className={cx(glass, "relative overflow-hidden p-5 sm:p-6")} aria-label="Publier une ressource">
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#A8EDE8]/60 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-64 rounded-full bg-[#E4DCFF]/70 blur-3xl" />

      <div className="relative">
        <h3 className="text-[16px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Publier une ressource</h3>
        <p className="mt-0.5 text-xs font-medium leading-5 text-[#0B3445]/55 dark:text-slate-400">
          Choisissez le type de partage : vous sélectionnez ensuite vos étudiants vérifiés et l'annonce se rédige toute seule.
        </p>
      </div>

      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {TYPE_TILES.map((t) => (
          <button key={t.type} type="button" onClick={() => onPick(t.type)} aria-label={`Publier : ${t.label}`}
            className="group relative overflow-hidden rounded-[22px] bg-white/65 p-4 text-left ring-1 ring-white transition duration-300 hover:-translate-y-1 hover:bg-white/95 hover:shadow-[0_22px_36px_-22px_rgba(11,52,69,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]">
            <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full opacity-25 blur-2xl transition group-hover:opacity-45" style={{ background: HEX[t.accent] }} />
            <span className={cx("relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:-rotate-6 group-hover:scale-110", TILE[t.accent], GLOW[t.accent])}>
              <t.icon size={20} />
            </span>
            <span className="relative mt-3 block text-[14px] font-extrabold leading-tight text-[#0B3445] dark:text-white">{t.label}</span>
            <span className="relative mt-0.5 block text-[11px] font-medium text-[#0B3445]/50">{t.hint}</span>
            <span className="relative mt-3 flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#0B3445]/[0.06] px-2.5 py-1 text-[10px] font-bold text-[#0B3445]/60">{t.note}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0F9691] shadow-sm transition group-hover:bg-[#16B8B1] group-hover:text-white">
                <ArrowUpRight size={14} />
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-[#0B3445]/55">
        <span className="inline-flex items-center gap-1.5"><Zap size={12} className="text-[#16B8B1]" /> Visible par toutes les entreprises ou par un partenaire précis</span>
        <span className="inline-flex items-center gap-1.5"><UsersRound size={12} className="text-[#16B8B1]" /> {verified ?? 0} étudiant{(verified ?? 0) > 1 ? "s" : ""} vérifié{(verified ?? 0) > 1 ? "s" : ""} · {published ?? 0} ressource{(published ?? 0) > 1 ? "s" : ""} publiée{(published ?? 0) > 1 ? "s" : ""}</span>
      </div>
    </section>
  );
}

/* ============ Indicateurs ============ */
function KpiCell({ icon: Icon, tone = "navy", label, value, hint, progress, onClick }) {
  const n = useCountUp(value, 800);
  return (
    <button type="button" onClick={onClick}
      className="group relative flex min-w-0 flex-col gap-3 bg-white/65 p-4 text-left transition duration-300 hover:bg-white/95 focus:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[#16B8B1] sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/40 transition duration-300 group-hover:-rotate-3 group-hover:scale-110", TILE[tone], GLOW[tone])}>
          <Icon size={16} />
        </span>
        <p className="min-w-0 flex-1 truncate text-[11px] font-extrabold uppercase tracking-wide text-[#0B3445]/50">{label}</p>
        <ArrowUpRight size={14} className="shrink-0 text-[#0B3445]/20 transition group-hover:text-[#16B8B1]" />
      </div>
      <p className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums text-[#0B3445] dark:text-white">{value == null ? "—" : n}</p>
      {typeof progress === "number" && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/[0.08]">
          <div className="h-full rounded-full bg-gradient-to-r from-[#7CF0E8] to-[#16B8B1] transition-all duration-700" style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
      {hint && <p className="truncate text-[11px] font-semibold text-[#0B3445]/50">{hint}</p>}
    </button>
  );
}

/* ============ Colonne principale ============ */
function AboutCard({ uni }) {
  return (
    <Panel icon={Building2} title="À propos" bodyClass="px-5 pb-5">
      <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#0B3445]/65 dark:text-slate-300">{uni.description || "Aucune présentation renseignée."}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Row icon={Building2} label="Type">{LABELS.uniType[uni.type] || uni.type}</Row>
        <Row icon={GraduationCap} label="Secteur d'activité">{uni.sector}</Row>
        <Row icon={Users} label="Taille">{LABELS.uniSize[uni.size]}</Row>
        <Row icon={Check} label="Création">{uni.founded_year}</Row>
        <Row icon={BadgeCheck} label="Accréditation">{uni.accreditation}</Row>
      </div>
    </Panel>
  );
}

function ContactCard({ uni }) {
  const address = [uni.address, uni.city, uni.region, uni.country].filter(Boolean).join(", ");
  const empty = !uni.contact_email && !uni.phone && !uni.website && !address;
  return (
    <Panel icon={Phone} title="Coordonnées" bodyClass="space-y-2.5 px-5 pb-5">
      <Row icon={Mail} label="E-mail">{uni.contact_email && <a href={`mailto:${uni.contact_email}`} className="break-all text-[#0F9691] hover:underline">{uni.contact_email}</a>}</Row>
      <Row icon={Phone} label="Téléphone">{uni.phone}</Row>
      <Row icon={Globe} label="Site web">{uni.website && <a href={uni.website} target="_blank" rel="noreferrer" className="break-all text-[#0F9691] hover:underline">{uni.website}</a>}</Row>
      <Row icon={MapPin} label="Adresse">{address}</Row>
      {empty && <p className="text-[12.5px] text-slate-400">Aucune coordonnée renseignée.</p>}
    </Panel>
  );
}

function MapCard({ uni }) {
  const pos = uni.latitude != null && uni.longitude != null ? [Number(uni.latitude), Number(uni.longitude)] : null;
  return (
    <Panel icon={MapPin} title="Localisation" bodyClass="px-4 pb-4">
      {pos ? (
        <>
          <div className="overflow-hidden rounded-2xl ring-1 ring-white"><LocationMap pos={pos} height={210} /></div>
          <p className="mt-2 px-1 text-[11.5px] font-medium text-slate-400">{pos[0].toFixed(5)}, {pos[1].toFixed(5)}</p>
        </>
      ) : <Empty compact icon={MapPin} title="Aucune géolocalisation" text="Modifiez la fiche pour placer l'établissement sur la carte." />}
    </Panel>
  );
}

function ProgramLine({ p }) {
  return (
    <li className="flex items-center justify-between gap-3 text-[13px]">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#16B8B1]" />
        <span className="truncate font-semibold text-[#0B3445] dark:text-white">{p.name}</span>
      </div>
      <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-0.5 text-[11.5px] font-bold text-[#0B3445]/55 ring-1 ring-white dark:bg-white/10 dark:text-slate-300">
        {LABELS.level[p.level] || p.level}
      </span>
    </li>
  );
}

function AcademicCard({ academic, onManage }) {
  const { data, loading, error, reload } = academic;
  const programs = data?.programs || [];
  const depts = data?.departments || [];
  const orphan = programs.filter((p) => !p.department_id);

  return (
    <Panel icon={BookOpen} title="Offre académique" count={programs.length || undefined} action={<ManageBtn onClick={onManage}>Gérer</ManageBtn>}>
      {loading && !data ? <Spinner small /> : error && !data ? <ErrorState compact message={error} onRetry={reload} /> : programs.length === 0 ? (
        <Empty compact icon={BookOpen} title="Aucune filière" text="Décrivez vos départements et filières pour que les entreprises sachent qui vous formez." action={<Btn size="sm" icon={BookOpen} onClick={onManage}>Ajouter une filière</Btn>} />
      ) : (
        <div className="grid gap-3 px-5 pb-5 md:grid-cols-2">
          {depts.map((d) => {
            const dProgs = programs.filter((p) => p.department_id === d.id);
            if (dProgs.length === 0) return null;
            return (
              <div key={d.id} className="rounded-2xl bg-white/60 p-4 ring-1 ring-white dark:bg-white/[0.04] dark:ring-white/10">
                <h4 className="mb-2.5 text-[13px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">{d.name}</h4>
                <ul className="space-y-2">{dProgs.map((p) => <ProgramLine key={p.id} p={p} />)}</ul>
              </div>
            );
          })}
          {orphan.length > 0 && (
            <div className="rounded-2xl bg-white/60 p-4 ring-1 ring-white dark:bg-white/[0.04] dark:ring-white/10">
              <h4 className="mb-2.5 text-[13px] font-extrabold tracking-tight text-[#0B3445] dark:text-white">Autres filières</h4>
              <ul className="space-y-2">{orphan.map((p) => <ProgramLine key={p.id} p={p} />)}</ul>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

/* ============ Colonne latérale ============ */
function CompletenessCard({ ov, loading, error, reload, goItem }) {
  const comp = ov?.completeness;
  const next = comp?.items.find((i) => !i.done);
  const done = comp ? comp.items.filter((i) => i.done).length : 0;
  const level = !comp ? "" : comp.percent >= 100 ? "Fiche exemplaire" : comp.percent >= 60 ? "Fiche solide" : comp.percent >= 40 ? "Bon début" : "À renforcer";

  return (
    <section className={cx(glass, "overflow-hidden")}>
      {loading && !comp ? <div className="p-5"><Spinner small /></div>
        : error && !comp ? <div className="p-5"><ErrorState compact message={error} onRetry={reload} /></div>
        : comp && (
          <>
            <div className="bg-gradient-to-br from-[#A8EDE8]/70 via-white/40 to-[#E4DCFF]/70 p-5">
              <div className="flex items-center gap-4">
                <Ring value={comp.percent} size={80} />
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]">Qualité du profil</p>
                  <h3 className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#0B3445] dark:text-white">{level}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#0B3445]/55">{done}/{comp.items.length} éléments complétés</p>
                </div>
              </div>
            </div>

            <div className="p-5">
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                {comp.items.map((i) => (
                  <li key={i.key}>
                    <button type="button" onClick={() => !i.done && goItem(i.key)} disabled={i.done}
                      className={cx("flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[11.5px] font-bold transition",
                        i.done ? "bg-[#16B8B1]/12 text-[#0B6F6B]" : "bg-white/70 text-[#0B3445]/70 ring-1 ring-white hover:bg-white hover:text-[#0F9691]")}>
                      <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        i.done ? "bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]" : "border-2 border-dashed border-[#0B3445]/25")}>
                        {i.done && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{i.label}</span>
                      {!i.done && <Plus size={12} className="shrink-0" />}
                    </button>
                  </li>
                ))}
              </ul>

              {next && (
                <button type="button" onClick={() => goItem(next.key)}
                  className="group mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-4 py-3 text-left text-xs font-extrabold text-[#06303A] shadow-[0_14px_24px_-12px_rgba(22,184,177,0.9)] transition hover:-translate-y-0.5">
                  <span>
                    <span className="block text-[10px] font-bold uppercase tracking-wide opacity-70">Prochaine étape</span>
                    {next.label}
                  </span>
                  <ArrowRight size={15} className="shrink-0 transition group-hover:translate-x-1" />
                </button>
              )}
            </div>
          </>
        )}
    </section>
  );
}

function TeamCard({ uni, team, onManage }) {
  const { data, loading, error, reload } = team;
  const members = data?.members || [];
  return (
    <Panel icon={Users} title="Équipe" count={data ? members.length + 1 : undefined} action={<ManageBtn icon={UserPlus} onClick={onManage}>Gérer</ManageBtn>}>
      {loading && !data ? <Spinner small /> : error && !data ? <ErrorState compact message={error} onRetry={reload} /> : (
        <ul className="space-y-1.5 px-4 pb-4">
          <li className="flex items-center gap-3 rounded-2xl bg-white/55 p-2.5 ring-1 ring-white">
            <Avatar name={data?.owner?.name || uni.name} src={uni.logo_path || data?.owner?.avatar_path} />
            <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{data?.owner?.name || uni.name}</p><p className="truncate text-[11.5px] text-slate-400">{data?.owner?.email}</p></div>
            <Badge tone="navy">Propriétaire</Badge>
          </li>
          {members.slice(0, 4).map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-white/55 p-2.5 ring-1 ring-white">
              <Avatar name={m.name} src={m.avatar_path || m.user?.avatar_path} />
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{m.name}</p><p className="truncate text-[11.5px] text-slate-400">{m.email}</p></div>
              <Badge>{LABELS.role[m.role] || m.role}</Badge>
            </li>
          ))}
          {members.length === 0 && <li className="py-3 text-center text-[12.5px] text-slate-400">Invitez un collègue pour partager la gestion.</li>}
          {members.length > 4 && <li className="py-1.5 text-center text-[12px] text-slate-400">+ {members.length - 4} autre(s) collaborateur(s)</li>}
        </ul>
      )}
    </Panel>
  );
}

function StudentsCard({ students, total, onManage }) {
  const { data, loading, error, reload } = students;
  const rows = data?.data || [];
  return (
    <Panel icon={UsersRound} title="Étudiants rattachés" count={total ?? data?.total} action={<ManageBtn onClick={onManage}>Voir tout</ManageBtn>}>
      {loading && !data ? <Spinner small /> : error && !data ? <ErrorState compact message={error} onRetry={reload} /> : rows.length === 0 ? (
        <Empty compact icon={UsersRound} title="Aucun étudiant référencé" text="Ajoutez vos étudiants ou importez un fichier CSV." action={<Btn size="sm" icon={UserPlus} onClick={onManage}>Ajouter des étudiants</Btn>} />
      ) : (
        <ul className="space-y-1.5 px-4 pb-4">
          {rows.slice(0, 5).map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/55 p-2.5 ring-1 ring-white">
              <Avatar name={s.full_name} src={s.user?.avatar_path} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{s.full_name}</p>
                <p className="truncate text-[11.5px] text-slate-400">{s.program?.name || s.email || "—"}{s.level ? ` · ${s.level}` : ""}</p>
              </div>
              <Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ============ Page ============ */
const SECTIONS = {
  team:     { title: "Équipe et permissions", subtitle: "Invitez vos collègues et définissez leurs rôles.", icon: Users },
  students: { title: "Étudiants rattachés", subtitle: "Annuaire, vérification et suivi de l'insertion.", icon: UsersRound },
  academic: { title: "Offre académique", subtitle: "Départements et filières de l'établissement.", icon: BookOpen },
};

export default function UniversityProfile({ me, onChange }) {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const uni = me.university;
  const role = me.role;
  const canEdit = ["owner", "admin"].includes(role);
  const canAcademic = ["owner", "admin", "internship_office"].includes(role);
  const canWrite = ["owner", "admin", "internship_office"].includes(role);

  const section = SECTIONS[sp.get("section")] ? sp.get("section") : null;

  const overview = useFetch("/university/overview");
  const team = useFetch("/university/team");
  const students = useFetch("/university/students", { per_page: 5 });
  const academic = useFetch("/university/academic");

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [publish, setPublish] = useState(null); // null | preset
  const [toast, notify] = useToast();

  const reloadAll = () => { overview.reload(); team.reload(); students.reload(); academic.reload(); };
  const open = (s) => setSp({ tab: "profile", section: s });
  const close = () => { setSp({ tab: "profile" }); reloadAll(); };

  // un lien externe (?section=students) ouvre directement la bonne fenêtre
  useEffect(() => { if (section) reloadAll(); /* eslint-disable-next-line */ }, []);

  const save = async (body, logo) => {
    setSaving(true);
    try {
      let { data } = await api.put("/university/profile", body);
      let updated = data.university;
      if (logo) {
        const fd = new FormData();
        fd.append("logo", logo);
        ({ data } = await api.post("/university/profile/logo", fd));
        updated = data.university;
      }
      onChange(updated);
      notifyBranding();
      overview.reload();
      setEditing(false);
      setDone(true);
    } catch (e) { notify(errMsg(e), "err"); } finally { setSaving(false); }
  };

  /* Après publication : recharge les chiffres puis, sauf si l'on reste ici, ouvre la ressource */
  const handlePublished = (res) => {
    reloadAll();
    if (res?.stay) return;
    nav(`/university/resources?tab=mine${res?.offerId ? `&focus=${res.offerId}` : ""}`);
  };

  const k = overview.data?.kpis;
  const goItem = (key) => ({ academic: () => open("academic"), team: () => open("team"), students: () => open("students") }[key] || (() => setEditing(true)))();
  const meta = section ? SECTIONS[section] : null;
  const verifiedPct = k?.students_total ? Math.round(((k.students_verified || 0) / k.students_total) * 100) : 0;

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="space-y-5">
        <IdentityHero
          uni={uni} canWrite={canWrite} canEdit={canEdit}
          onPublish={() => setPublish({})} onStudents={() => open("students")} onEdit={() => setEditing(true)}
        />

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* ---------------- Colonne principale ---------------- */}
          <div className="min-w-0 space-y-5">
            {canWrite && <QuickPublish onPick={(type) => setPublish({ type })} verified={k?.students_verified} published={k?.resources_published} />}

            {/* Indicateurs : une seule surface, quatre mesures réelles */}
            <section aria-label="Indicateurs" className={cx(glass, "overflow-hidden p-0")}>
              <div className="grid grid-cols-2 gap-px bg-[#0B3445]/[0.07] lg:grid-cols-4">
                <KpiCell icon={UsersRound} tone="teal" label="Étudiants vérifiés" value={k?.students_verified}
                  progress={verifiedPct} hint={k?.students_total != null ? `${verifiedPct}% des ${k.students_total} étudiants` : undefined}
                  onClick={() => open("students")} />
                <KpiCell icon={Users} tone="blue" label="Collaborateurs" value={k?.team} hint="Équipe de gestion" onClick={() => open("team")} />
                <KpiCell icon={Building2} tone="violet" label="Entreprises partenaires" value={k?.partners_active} hint="Partenariats actifs"
                  onClick={() => nav("/university/resources?tab=mine")} />
                <KpiCell icon={BookOpen} tone="amber" label="Ressources publiées" value={k?.resources_published} hint="Visibles par les entreprises"
                  onClick={() => nav("/university/resources?tab=mine")} />
              </div>
            </section>

            <AboutCard uni={uni} />
            <div className="grid gap-5 lg:grid-cols-2">
              <ContactCard uni={uni} />
              <MapCard uni={uni} />
            </div>
            <UniversityPublishedOffers />
            <AcademicCard academic={academic} onManage={() => open("academic")} />
          </div>

          {/* ---------------- Colonne latérale ---------------- */}
          <aside className="min-w-0 space-y-5 xl:sticky xl:top-[104px]">
            <CompletenessCard ov={overview.data} loading={overview.loading} error={overview.error} reload={overview.reload} goItem={goItem} />
            <TeamCard uni={uni} team={team} onManage={() => open("team")} />
            <StudentsCard students={students} total={k?.students_total} onManage={() => open("students")} />

            {canWrite && (
              <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#16B8B1] via-[#4F9BF0] to-[#8B7CF0] p-5 text-white shadow-[0_24px_44px_-24px_rgba(22,184,177,0.75)]">
                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/25 blur-2xl" />
                <h3 className="relative text-base font-extrabold">Faites connaître vos talents</h3>
                <p className="relative mt-2 text-xs font-medium leading-5 text-white/90">
                  Chaque ressource publiée met vos étudiants vérifiés, avec leurs portfolios, devant les entreprises du réseau.
                </p>
                <button type="button" onClick={() => setPublish({})}
                  className="group relative mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0B6F6B] shadow-lg transition hover:-translate-y-px active:scale-95">
                  Publier une ressource <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                </button>
              </section>
            )}
          </aside>
        </div>
      </div>

      {/* Fenêtres de gestion complètes */}
      <Modal open={!!section} onClose={close} size="xl" icon={meta?.icon} title={meta?.title} subtitle={meta?.subtitle}>
        {section === "team" && <UniversityTeam canAdmin={canEdit} />}
        {section === "students" && <Embedded.Provider value={true}><UniversityStudents /></Embedded.Provider>}
        {section === "academic" && <UniversityAcademic canEdit={canAcademic} />}
      </Modal>

      <Modal open={editing} onClose={() => setEditing(false)} size="xl" icon={Pencil} title="Modifier la fiche" subtitle="Mettez à jour les informations visibles par les entreprises et les étudiants.">
        <UniversityForm compact initial={uni} onSubmit={save} submitting={saving} submitLabel="Enregistrer les modifications" onCancel={() => setEditing(false)} />
      </Modal>

      <PublishResourceModal
        open={publish !== null}
        preset={publish || {}}
        university={uni}
        onClose={() => setPublish(null)}
        onPublished={handlePublished}
        onManageStudents={() => { setPublish(null); open("students"); }}
      />
      <SuccessModal open={done} title="Fiche mise à jour" text="Vos informations ont bien été enregistrées." onClose={() => setDone(false)} />
      {toast}
    </div>
  );
}