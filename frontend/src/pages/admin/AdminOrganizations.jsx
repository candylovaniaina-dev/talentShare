import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2, GraduationCap, ChevronRight, BadgeCheck, ShieldOff, Trash2, RotateCcw, Globe, MapPin, Mail, Phone, ExternalLink, FileText,
} from "lucide-react";
import api from "../../services/api";
import {
  AdminPage, Avatar, Badge, Button, CONTENT_STATUS_LABELS, DataTable, Drawer, DrawerHero, ErrorBanner, FAINT, INK, KeyValue, MUTED,
  Pagination, ResetFilters, SearchInput, Section, Segmented, Skeleton, StatTile, Tabs, Timeline, Toggle, Toolbar, cx, fmtDate, fmtDateTime,
  statusTone, useAdminFeedback, useAdminList,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminOrganizations.jsx
   Route       : /admin/organizations  (?tab=universities)
============================================================ */

const VERIFIED_OPTIONS = [["", "Toutes"], ["1", "Vérifiées"], ["0", "Non vérifiées"]];

export default function AdminOrganizations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "universities" ? "universities" : "companies";
  const fb = useAdminFeedback();

  return (
    <AdminPage>
      <Tabs
        tabs={[["companies", "Entreprises", undefined, Building2], ["universities", "Universités", undefined, GraduationCap]]}
        value={tab}
        onChange={(t) => setSearchParams(t === "companies" ? {} : { tab: t })}
      />
      {tab === "companies" ? <Companies fb={fb} /> : <Universities fb={fb} />}
      {fb.ui}
    </AdminPage>
  );
}

/* ============================================================ Vérification (commun) */

async function toggleVerification({ fb, kind, org, onDone }) {
  const verify = !org.is_verified;

  const note = await fb.askReason({
    title: verify ? `Vérifier « ${org.name} »` : `Retirer la vérification de « ${org.name} »`,
    description: verify
      ? "Le badge « vérifié » sera affiché publiquement et le propriétaire sera notifié."
      : "Le badge sera retiré et le propriétaire sera notifié.",
    label: "Note (optionnelle)",
    required: false,
    variant: verify ? "primary" : "danger",
    confirmText: verify ? "Vérifier" : "Retirer le badge",
  });
  if (note === null) return;

  try {
    await api.patch(`/admin/${kind}/${org.id}/verify`, { verified: verify, note: note || null });
    onDone();
    fb.done(verify ? "Organisation vérifiée" : "Vérification retirée", org.name);
  } catch (e) {
    fb.fail(e);
  }
}

const VerifBadge = ({ o }) =>
  o.deleted_at ? <Badge tone="rose">Supprimée</Badge> : o.is_verified ? <Badge tone="teal">Vérifiée</Badge> : <Badge tone="amber">Non vérifiée</Badge>;

/** Cellule « identité » : logo + nom + sous-titre. */
function OrgCell({ name, src, sub }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} src={src} size={40} />
      <div className="min-w-0">
        <p className={cx("truncate text-[13px] font-bold", INK)}>{name}</p>
        <p className={cx("truncate text-[11.5px]", FAINT)}>{sub || "—"}</p>
      </div>
    </div>
  );
}

const Go = () => <ChevronRight size={16} className={cx("transition group-hover:translate-x-0.5", FAINT)} aria-hidden="true" />;

function VerificationHistory({ items }) {
  if (!items?.length) return null;
  return (
    <Section title="Historique des vérifications">
      <Timeline
        items={items.map((v) => ({
          id: v.id,
          title: CONTENT_STATUS_LABELS[v.status] || v.status,
          text: v.review_note || undefined,
          meta: fmtDate(v.created_at),
          tone: statusTone(v.status) === "green" ? "green" : statusTone(v.status) === "rose" ? "rose" : "amber",
        }))}
      />
      {items.some((v) => v.document_url) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.filter((v) => v.document_url).map((v) => (
            <a key={v.id} href={v.document_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-[12px] font-bold text-[#0B7F7A] hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">
              <FileText size={13} aria-hidden="true" />
              Justificatif du {fmtDate(v.created_at)}
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </Section>
  );
}

/* ============================================================ Entreprises */

function Companies({ fb }) {
  const list = useAdminList("/admin/companies", { q: "", verified: "", trashed: "" });
  const [selectedId, setSelectedId] = useState(null);

  const columns = [
    { key: "name", label: "Entreprise", render: (c) => <OrgCell name={c.name} src={c.logo_url || c.logo_path} sub={[c.industry, c.city].filter(Boolean).join(" · ")} /> },
    { key: "owner", label: "Propriétaire", render: (c) => <span className={MUTED}>{c.owner?.name || "—"}</span> },
    { key: "emp", label: "Salariés", render: (c) => <span className="font-bold tabular-nums">{c.employees_count}</span> },
    { key: "jobs", label: "Recrutements", render: (c) => <span className="font-bold tabular-nums">{c.job_offers_count}</span> },
    { key: "req", label: "Demandes", render: (c) => <span className="font-bold tabular-nums">{c.resource_requests_count}</span> },
    { key: "res", label: "Ressources", render: (c) => <span className="font-bold tabular-nums">{c.resource_offers_count}</span> },
    { key: "verified", label: "Vérification", render: (c) => <VerifBadge o={c} /> },
    { key: "created", label: "Créée le", render: (c) => <span className="whitespace-nowrap">{fmtDate(c.created_at)}</span> },
    { key: "go", label: "", cellClassName: "w-10 text-right", render: () => <Go /> },
  ];

  return (
    <>
      <Toolbar>
        <SearchInput value={list.params.q} onChange={(v) => list.setFilter("q", v)} placeholder="Nom, ville, secteur…" />
        <Segmented tabs={VERIFIED_OPTIONS} value={list.params.verified} onChange={(v) => list.setFilter("verified", v)} />
        <Toggle checked={!!list.params.trashed} onChange={(on) => list.setFilter("trashed", on ? "1" : "")} label="Corbeille" />
        <ResetFilters show={list.isFiltered} onClick={list.reset} />
      </Toolbar>
      <ErrorBanner message={list.error} onRetry={list.reload} />
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="Aucune entreprise." emptyText="Aucune entreprise ne correspond à ces critères." emptyIcon={Building2} onRowClick={(c) => setSelectedId(c.id)} activeKey={selectedId} />
      <Pagination meta={list.meta} onPage={list.setPage} />
      <CompanyDrawer id={selectedId} onClose={() => setSelectedId(null)} onChanged={list.reload} fb={fb} />
    </>
  );
}

function CompanyDrawer({ id, onClose, onChanged, fb }) {
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/admin/companies/${id}`);
      setData(res.data);
    } catch (e) {
      fb.fail(e, "Chargement impossible");
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const c = data?.company;
  const refresh = () => { load(); onChanged(); };

  const remove = async () => {
    const ok = await fb.confirm({ title: `Supprimer « ${c.name} » ?`, description: "L'entreprise sera masquée de la plateforme (restaurable depuis la corbeille).", confirmText: "Supprimer", variant: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/admin/companies/${id}`);
      onChanged();
      onClose();
      fb.done("Entreprise supprimée", "Elle reste restaurable depuis la corbeille.");
    } catch (e) {
      fb.fail(e);
    }
  };

  const restore = async () => {
    try {
      await api.post(`/admin/companies/${id}/restore`);
      refresh();
      fb.done("Entreprise restaurée", c.name);
    } catch (e) {
      fb.fail(e);
    }
  };

  return (
    <Drawer open={!!id} onClose={onClose} title={c ? c.name : "Chargement…"} subtitle="Fiche entreprise" icon={Building2}>
      {!c ? (
        <div className="space-y-4">
          <Skeleton className="h-28 !rounded-[24px]" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          <DrawerHero
            avatar={<Avatar name={c.name} src={c.logo_url || c.logo_path} size={56} />}
            title={c.name}
            subtitle={[c.industry, [c.city, c.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
            badges={<VerifBadge o={c} />}
          />

          <Section title="Activité">
            <div className="grid grid-cols-4 gap-2">
              <StatTile label="Salariés" value={c.employees_count} />
              <StatTile label="Recrut." value={c.job_offers_count} />
              <StatTile label="Demandes" value={c.resource_requests_count} />
              <StatTile label="Ressources" value={c.resource_offers_count} />
            </div>
          </Section>

          <Section title="Informations">
            <div>
              <KeyValue label="Secteur">{c.industry}</KeyValue>
              <KeyValue label="Taille">{c.size}</KeyValue>
              <KeyValue label="Localisation">{[c.city, c.country].filter(Boolean).join(", ")}</KeyValue>
              <KeyValue label="Site web">{c.website}</KeyValue>
              <KeyValue label="Propriétaire">{c.owner ? `${c.owner.name} (${c.owner.email})` : "—"}</KeyValue>
              <KeyValue label="Dernière connexion">{fmtDateTime(c.owner?.last_login_at)}</KeyValue>
              <KeyValue label="Créée le">{fmtDateTime(c.created_at)}</KeyValue>
            </div>
          </Section>

          {data.job_offers?.length > 0 && (
            <Section title="Derniers recrutements">
              <ul className="space-y-2">
                {data.job_offers.map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[#0B3445]/[0.045] px-3.5 py-2.5 dark:bg-white/[0.06]">
                    <span className={cx("truncate text-[13px] font-bold", INK)}>{j.title}</span>
                    <Badge tone={statusTone(j.status)}>{CONTENT_STATUS_LABELS[j.status] || j.status}</Badge>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <VerificationHistory items={data.verifications} />

          <Section title="Actions">
            <div className="flex flex-wrap gap-2">
              {c.deleted_at ? (
                <Button onClick={restore}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Restaurer
                </Button>
              ) : (
                <>
                  <Button size="sm" variant={c.is_verified ? "soft" : "primary"} onClick={() => toggleVerification({ fb, kind: "companies", org: c, onDone: refresh })}>
                    {c.is_verified ? <ShieldOff size={14} aria-hidden="true" /> : <BadgeCheck size={14} aria-hidden="true" />}
                    {c.is_verified ? "Retirer la vérification" : "Vérifier l'entreprise"}
                  </Button>
                  <Button size="sm" variant="dangerSoft" onClick={remove}>
                    <Trash2 size={14} aria-hidden="true" />
                    Supprimer
                  </Button>
                </>
              )}
            </div>
          </Section>
        </div>
      )}
    </Drawer>
  );
}

/* ============================================================ Universités */

function Universities({ fb }) {
  const list = useAdminList("/admin/universities", { q: "", verified: "" });
  const [selectedId, setSelectedId] = useState(null);

  const columns = [
    { key: "name", label: "Université", render: (u) => <OrgCell name={u.name} src={u.logo_url || u.logo_path} sub={[u.type, u.city, u.region].filter(Boolean).join(" · ")} /> },
    { key: "owner", label: "Responsable", render: (u) => <span className={MUTED}>{u.owner?.name || "—"}</span> },
    { key: "students", label: "Étudiants", render: (u) => <span className="font-bold tabular-nums">{u.students_count}</span> },
    { key: "opps", label: "Offres", render: (u) => <span className="font-bold tabular-nums">{u.opportunities_count}</span> },
    { key: "partners", label: "Partenaires", render: (u) => <span className="font-bold tabular-nums">{u.partnerships_count}</span> },
    { key: "conv", label: "Conventions", render: (u) => <span className="font-bold tabular-nums">{u.conventions_count}</span> },
    { key: "verified", label: "Vérification", render: (u) => <VerifBadge o={u} /> },
    { key: "created", label: "Créée le", render: (u) => <span className="whitespace-nowrap">{fmtDate(u.created_at)}</span> },
    { key: "go", label: "", cellClassName: "w-10 text-right", render: () => <Go /> },
  ];

  return (
    <>
      <Toolbar>
        <SearchInput value={list.params.q} onChange={(v) => list.setFilter("q", v)} placeholder="Nom, ville, région…" />
        <Segmented tabs={VERIFIED_OPTIONS} value={list.params.verified} onChange={(v) => list.setFilter("verified", v)} />
        <ResetFilters show={list.isFiltered} onClick={list.reset} />
      </Toolbar>
      <ErrorBanner message={list.error} onRetry={list.reload} />
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="Aucune université." emptyText="Aucune université ne correspond à ces critères." emptyIcon={GraduationCap} onRowClick={(u) => setSelectedId(u.id)} activeKey={selectedId} />
      <Pagination meta={list.meta} onPage={list.setPage} />
      <UniversityDrawer id={selectedId} onClose={() => setSelectedId(null)} onChanged={list.reload} fb={fb} />
    </>
  );
}

function ContactLine({ icon: Icon, children }) {
  if (!children) return null;
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[12px] font-semibold", MUTED)}>
      <Icon size={13} aria-hidden="true" />
      {children}
    </span>
  );
}

function UniversityDrawer({ id, onClose, onChanged, fb }) {
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/admin/universities/${id}`);
      setData(res.data);
    } catch (e) {
      fb.fail(e, "Chargement impossible");
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const u = data?.university;
  const refresh = () => { load(); onChanged(); };

  return (
    <Drawer open={!!id} onClose={onClose} title={u ? u.name : "Chargement…"} subtitle="Fiche université" icon={GraduationCap}>
      {!u ? (
        <div className="space-y-4">
          <Skeleton className="h-28 !rounded-[24px]" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          <DrawerHero
            avatar={<Avatar name={u.name} src={u.logo_url || u.logo_path} size={56} />}
            title={u.name}
            subtitle={[u.type, [u.city, u.region, u.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
            badges={<VerifBadge o={u} />}
          >
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              <ContactLine icon={MapPin}>{[u.city, u.country].filter(Boolean).join(", ")}</ContactLine>
              <ContactLine icon={Mail}>{u.contact_email}</ContactLine>
              <ContactLine icon={Phone}>{u.phone}</ContactLine>
              <ContactLine icon={Globe}>{u.website}</ContactLine>
            </div>
          </DrawerHero>

          <Section title="Activité">
            <div className="grid grid-cols-3 gap-2">
              <StatTile label="Étudiants" value={u.students_count} />
              <StatTile label="Offres" value={u.opportunities_count} />
              <StatTile label="Partenaires" value={u.partnerships_count} />
              <StatTile label="Conventions" value={u.conventions_count} />
              <StatTile label="Facultés" value={u.departments_count} />
              <StatTile label="Filières" value={u.programs_count} />
            </div>
          </Section>

          <Section title="Informations">
            <div>
              <KeyValue label="Type">{u.type}</KeyValue>
              <KeyValue label="Localisation">{[u.city, u.region, u.country].filter(Boolean).join(", ")}</KeyValue>
              <KeyValue label="Contact">{u.contact_email}</KeyValue>
              <KeyValue label="Téléphone">{u.phone}</KeyValue>
              <KeyValue label="Site web">{u.website}</KeyValue>
              <KeyValue label="Accréditation">{u.accreditation}</KeyValue>
              <KeyValue label="Fondée en">{u.founded_year}</KeyValue>
              <KeyValue label="Responsable">{data.owner ? `${data.owner.name} (${data.owner.email})` : "—"}</KeyValue>
              <KeyValue label="Créée le">{fmtDateTime(u.created_at)}</KeyValue>
            </div>
          </Section>

          <VerificationHistory items={data.verifications} />

          <Section title="Actions">
            <Button size="sm" variant={u.is_verified ? "soft" : "primary"} onClick={() => toggleVerification({ fb, kind: "universities", org: u, onDone: refresh })}>
              {u.is_verified ? <ShieldOff size={14} aria-hidden="true" /> : <BadgeCheck size={14} aria-hidden="true" />}
              {u.is_verified ? "Retirer la vérification" : "Vérifier l'université"}
            </Button>
          </Section>
        </div>
      )}
    </Drawer>
  );
}