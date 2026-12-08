import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight, BookOpen, Building2, Check, Globe, GraduationCap, Mail, MapPin, Pencil, Phone,
  UserPlus, Users, UsersRound,
} from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Card, Embedded, Empty, ErrorState, LABELS, Modal, Panel, Ring, Spinner,
  SuccessModal, cx, errMsg, useFetch, useToast, verifTone,
} from "./ui";
import UniversityForm, { LocationMap } from "./UniversityForm";
import UniversityTeam from "./UniversityTeam";
import UniversityStudents from "./UniversityStudents";
import UniversityAcademic from "./UniversityAcademic";
import UniversityPublishedOffers from "./UniversityPublishedOffers";

const notifyBranding = () => window.dispatchEvent(new Event("university:updated"));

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
      <div className="relative mb-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0B3445] via-[#12364D] to-[#0B1F33] p-6 text-white sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-56 w-56 rounded-full bg-[#16B8B1]/25 blur-3xl" />
        <p className="relative text-[12.5px] font-semibold text-[#7BE9D3]">Bienvenue sur TalentShare</p>
        <h2 className="relative mt-2 text-[24px] font-extrabold tracking-tight sm:text-[28px]">Créez la fiche de votre établissement</h2>
        <p className="relative mt-2 max-w-2xl text-[13.5px] leading-relaxed text-white/65">
          Une fois votre fiche publiée, vous pourrez rattacher vos étudiants, inviter votre équipe et proposer vos ressources aux entreprises.
        </p>
      </div>
      <UniversityForm onSubmit={submit} submitting={saving} submitLabel="Créer ma fiche" />
      <SuccessModal open={done} title="Votre établissement est créé"
        text="Votre fiche est enregistrée. Découvrez-la et complétez-la pour inspirer confiance aux entreprises."
        cta="Voir ma fiche" onClose={() => { setSp({ tab: "profile" }); onCreated?.(); }} />
      {toast}
    </div>
  );
}

/* ============ Briques d'affichage ============ */
function Row({ icon: Icon, label, children }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#5EE0DA]"><Icon size={15} /></span>
      <div className="min-w-0"><p className="text-[11.5px] font-medium text-slate-400">{label}</p><div className="text-[13px] font-semibold text-[#0B3445] dark:text-white">{children}</div></div>
    </div>
  );
}

const ManageBtn = ({ onClick, children = "Gérer", icon }) => (
  <Btn size="sm" variant="soft" icon={icon} onClick={onClick}>{children}</Btn>
);

/* Bandeau compact : se répartit automatiquement selon la largeur */
function StatStrip({ items }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,175px),1fr))] gap-px overflow-hidden rounded-3xl bg-[#0B3445]/10 ring-1 ring-white/90 dark:bg-white/10 dark:ring-white/10">
      {items.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-3 bg-white/75 px-4 py-3.5 dark:bg-white/[0.06]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5EE0DA]"><Icon size={16} /></span>
          <div className="min-w-0">
            <p className="text-[17px] font-extrabold leading-none tracking-tight text-[#0B3445] dark:text-white">{value ?? "—"}</p>
            <p className="mt-1 truncate text-[11.5px] text-slate-400">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============ Colonne principale ============ */
function AboutCard({ uni }) {
  return (
    <Panel icon={Building2} title="À propos" bodyClass="px-5 pb-5">
      <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#0B3445]/60 dark:text-slate-300">{uni.description || "Aucune présentation renseignée."}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Row icon={Building2} label="Type">{LABELS.uniType[uni.type] || uni.type}</Row>
        <Row icon={GraduationCap} label="Secteur d'activité">{uni.sector}</Row>
        <Row icon={Users} label="Taille">{LABELS.uniSize[uni.size]}</Row>
        <Row icon={Check} label="Création">{uni.founded_year}</Row>
        <Row icon={Check} label="Accréditation">{uni.accreditation}</Row>
      </div>
    </Panel>
  );
}

function ContactCard({ uni }) {
  const address = [uni.address, uni.city, uni.region, uni.country].filter(Boolean).join(", ");
  const empty = !uni.contact_email && !uni.phone && !uni.website && !address;
  return (
    <Panel icon={Phone} title="Coordonnées" bodyClass="space-y-4 px-5 pb-5">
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
          <LocationMap pos={pos} height={210} />
          <p className="mt-2 px-1 text-[11.5px] font-medium text-slate-400">{pos[0].toFixed(5)}, {pos[1].toFixed(5)}</p>
        </>
      ) : <Empty compact icon={MapPin} title="Aucune géolocalisation" text="Modifiez la fiche pour placer l'établissement sur la carte." />}
    </Panel>
  );
}

/* ============ Colonne latérale ============ */
function CompletenessCard({ ov, loading, error, reload, goItem }) {
  const comp = ov?.completeness;
  return (
    <Card className="p-5 sm:p-6">
      {loading && !comp ? <Spinner small />
        : error && !comp ? <ErrorState compact message={error} onRetry={reload} />
        : comp && (
          <>
            <div className="flex items-center gap-4">
              <Ring value={comp.percent} size={72} />
              <div>
                <p className="text-[14.5px] font-extrabold leading-snug tracking-tight text-[#0B3445] dark:text-white">{comp.percent === 100 ? "Une fiche exemplaire" : "Une fiche qui inspire confiance"}</p>
                <p className="text-[12px] text-slate-400">Complétez votre profil</p>
              </div>
            </div>
            <ul className="mt-4 space-y-1.5">
              {comp.items.map((i) => (
                <li key={i.key}>
                  <button type="button" onClick={() => !i.done && goItem(i.key)} disabled={i.done}
                    className={cx("flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[12.5px] transition", i.done ? "bg-[#16B8B1]/10 text-[#0F9691]" : "text-[#0B3445]/60 ring-1 ring-white/90 hover:bg-white/90 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/5")}>
                    <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", i.done ? "bg-[#16B8B1] text-white" : "bg-slate-100 text-slate-400 dark:bg-white/10")}>{i.done ? <Check size={12} strokeWidth={3} /> : null}</span>
                    <span className="font-semibold">{i.label}</span>
                    {!i.done && <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-[#0F9691]">Compléter <ArrowRight size={11} /></span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
    </Card>
  );
}

function TeamCard({ uni, team, onManage }) {
  const { data, loading, error, reload } = team;
  const members = data?.members || [];
  return (
    <Panel icon={Users} title="Équipe" count={data ? members.length + 1 : undefined} action={<ManageBtn icon={UserPlus} onClick={onManage}>Gérer</ManageBtn>}>
      {loading && !data ? <Spinner small /> : error && !data ? <ErrorState compact message={error} onRetry={reload} /> : (
        <ul className="divide-y divide-[#0B3445]/10 px-5 pb-2 dark:divide-white/10">
          <li className="flex items-center gap-3 py-3">
            <Avatar name={data?.owner?.name || uni.name} />
            <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{data?.owner?.name || uni.name}</p><p className="truncate text-[11.5px] text-slate-400">{data?.owner?.email}</p></div>
            <Badge tone="navy">Propriétaire</Badge>
          </li>
          {members.slice(0, 4).map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{m.name}</p><p className="truncate text-[11.5px] text-slate-400">{m.email}</p></div>
              <Badge>{LABELS.role[m.role] || m.role}</Badge>
            </li>
          ))}
          {members.length === 0 && <li className="py-4 text-center text-[12.5px] text-slate-400">Invitez un collègue pour partager la gestion.</li>}
          {members.length > 4 && <li className="py-2.5 text-center text-[12px] text-slate-400">+ {members.length - 4} autre(s) collaborateur(s)</li>}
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
        <ul className="divide-y divide-[#0B3445]/10 px-5 pb-2 dark:divide-white/10">
          {rows.slice(0, 5).map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <Avatar name={s.full_name} src={s.user?.avatar_path} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{s.full_name}</p>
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

function ProgramLine({ p }) {
  return (
    <li className="flex items-center justify-between gap-3 text-[13px]">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#16B8B1]" />
        <span className="truncate font-semibold text-[#0B3445] dark:text-white">{p.name}</span>
      </div>
      <span className="shrink-0 rounded-full bg-white/60 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-300">
        {LABELS.level[p.level] || p.level}
      </span>
    </li>
  );
}

function AcademicCard({ academic, onManage }) {
  const { data, loading, error, reload } = academic;
  const programs = data?.programs || [];
  const depts = data?.departments || [];

  return (
    <Panel icon={BookOpen} title="Offre académique" count={programs.length || undefined} action={<ManageBtn onClick={onManage}>Gérer</ManageBtn>}>
      {loading && !data ? <Spinner small /> : error && !data ? <ErrorState compact message={error} onRetry={reload} /> : programs.length === 0 ? (
        <Empty compact icon={BookOpen} title="Aucune filière" text="Décrivez vos départements et filières pour que les entreprises sachent qui vous formez." action={<Btn size="sm" icon={BookOpen} onClick={onManage}>Ajouter une filière</Btn>} />
      ) : (
        <div className="space-y-4 px-5 pb-5">
          {/* On boucle sur les départements pour grouper les filières */}
          {depts.map((d) => {
            const dProgs = programs.filter((p) => p.department_id === d.id);
            if (dProgs.length === 0) return null;

            return (
              <div key={d.id} className="rounded-2xl bg-white/50 p-4 dark:bg-white/[0.04]">
                <h4 className="mb-2.5 text-[13px] font-bold tracking-tight text-[#0B3445] dark:text-white">{d.name}</h4>
                <ul className="space-y-2">{dProgs.map((p) => <ProgramLine key={p.id} p={p} />)}</ul>
              </div>
            );
          })}

          {/* Filières qui n'ont pas de département */}
          {programs.filter((p) => !p.department_id).length > 0 && (
            <div className="rounded-2xl bg-white/50 p-4 dark:bg-white/[0.04]">
              <h4 className="mb-2.5 text-[13px] font-bold tracking-tight text-[#0B3445] dark:text-white">Autres filières</h4>
              <ul className="space-y-2">{programs.filter((p) => !p.department_id).map((p) => <ProgramLine key={p.id} p={p} />)}</ul>
            </div>
          )}
        </div>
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
  const [sp, setSp] = useSearchParams();
  const uni = me.university;
  const role = me.role;
  const canEdit = ["owner", "admin"].includes(role);
  const canAcademic = ["owner", "admin", "internship_office"].includes(role);

  const section = SECTIONS[sp.get("section")] ? sp.get("section") : null;

  const overview = useFetch("/university/overview");
  const team = useFetch("/university/team");
  const students = useFetch("/university/students", { per_page: 5 });
  const academic = useFetch("/university/academic");

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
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

  const k = overview.data?.kpis;
  const goItem = (key) => ({ academic: () => open("academic"), team: () => open("team"), students: () => open("students") }[key] || (() => setEditing(true)))();
  const meta = section ? SECTIONS[section] : null;

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      {/* En-tête de la fiche : le overflow est sur la bannière seule pour ne pas rogner le logo */}
      <Card>
        <div className="relative h-28 overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#0B3445] via-[#12364D] to-[#16B8B1]/70 sm:h-32">
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5 sm:px-6">
          <div className="-mt-12 flex min-w-0 items-end gap-4">
            <div className="relative z-10 rounded-[28px] bg-white/75 p-1.5 shadow-lg ring-1 ring-white/90 dark:bg-white/[0.06] dark:ring-white/10">
              <Avatar name={uni.name} src={uni.logo_path} size={92} round="rounded-[22px]" />
            </div>
            <div className="min-w-0 pb-1">
              <h2 className="truncate text-[21px] font-extrabold leading-tight tracking-tight text-[#0B3445] dark:text-white sm:text-[24px]">{uni.name}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {uni.type && <Badge tone="teal">{LABELS.uniType[uni.type] || uni.type}</Badge>}
                {uni.size && <Badge>{LABELS.uniSize[uni.size]}</Badge>}
                {uni.city && <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-400"><MapPin size={12} />{[uni.city, uni.region].filter(Boolean).join(", ")}</span>}
              </div>
            </div>
          </div>
          {canEdit && <Btn variant="dark" icon={Pencil} onClick={() => setEditing(true)}>Modifier la fiche</Btn>}
        </div>
      </Card>

      <div className="mt-4">
        <StatStrip items={[
          { icon: UsersRound, label: "Étudiants vérifiés", value: k?.students_verified },
          { icon: Users, label: "Collaborateurs", value: k?.team },
          { icon: Building2, label: "Entreprises partenaires", value: k?.partners_active },
          { icon: BookOpen, label: "Ressources publiées", value: k?.resources_published },
        ]} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Colonne principale */}
        <div className="min-w-0 space-y-4">
          <AboutCard uni={uni} />
          <div className="grid gap-4 lg:grid-cols-2">
            <ContactCard uni={uni} />
            <MapCard uni={uni} />
          </div>
          <UniversityPublishedOffers />
          <AcademicCard academic={academic} onManage={() => open("academic")} />
        </div>

        {/* Colonne latérale */}
        <aside className="min-w-0 space-y-4">
          <CompletenessCard ov={overview.data} loading={overview.loading} error={overview.error} reload={overview.reload} goItem={goItem} />
          <TeamCard uni={uni} team={team} onManage={() => open("team")} />
          <StudentsCard students={students} total={k?.students_total} onManage={() => open("students")} />
        </aside>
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
      <SuccessModal open={done} title="Fiche mise à jour" text="Vos informations ont bien été enregistrées." onClose={() => setDone(false)} />
      {toast}
    </div>
  );
}