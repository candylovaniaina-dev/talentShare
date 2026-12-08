import React, { useState } from "react";
import { ScrollText, ChevronRight, Copy, Check, Globe, User, Target, Clock } from "lucide-react";
import {
  AdminPage, Avatar, Badge, Button, DataTable, Drawer, DrawerHero, ErrorBanner, FAINT, INK, KeyValue, MUTED, Pagination, ResetFilters,
  SearchInput, Section, Segmented, Toolbar, actionLabel, actionTone, cx, fmtDateTime, inputCls, timeAgo, useAdminList,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminAudit.jsx
   Route       : /admin/audit  — journal de toutes les actions admin
============================================================ */

const GROUPS = [
  ["", "Toutes"],
  ["user", "Utilisateurs"],
  ["company", "Entreprises"],
  ["university", "Universités"],
  ["verification", "Vérifications"],
  ["job_offer", "Recrutements"],
  ["resource_request", "Demandes"],
  ["resource_offer", "Ressources partagées"],
  ["skill", "Compétences"],
  ["skill_category", "Catégories"],
];

const dateCls = cx(inputCls, "!w-auto");

export default function AdminAudit() {
  const list = useAdminList("/admin/audit-logs", { q: "", action: "", from: "", to: "" });
  const [selectedId, setSelectedId] = useState(null);
  const [copied, setCopied] = useState(false);
  const open = list.rows.find((l) => l.id === selectedId) || null;

  const copyMeta = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(open.meta, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // presse-papiers indisponible : on ignore
    }
  };

  const columns = [
    {
      key: "action",
      label: "Action",
      render: (l) => (
        <div className="min-w-0">
          <Badge tone={actionTone(l.action)}>{actionLabel(l.action)}</Badge>
          <p className={cx("mt-1 truncate font-mono text-[10.5px]", FAINT)}>{l.action}</p>
        </div>
      ),
    },
    { key: "summary", label: "Détail", render: (l) => <span className="line-clamp-2 max-w-[420px]">{l.summary}</span> },
    {
      key: "admin",
      label: "Administrateur",
      render: (l) =>
        l.admin?.name ? (
          <span className="flex items-center gap-2">
            <Avatar name={l.admin.name} size={26} square={false} />
            <span className="whitespace-nowrap font-semibold">{l.admin.name}</span>
          </span>
        ) : (
          <span className={FAINT}>compte supprimé</span>
        ),
    },
    { key: "target", label: "Cible", render: (l) => (l.target_type ? <span className="whitespace-nowrap">{`${l.target_type} #${l.target_id ?? "—"}`}</span> : "—") },
    {
      key: "date",
      label: "Date",
      render: (l) => (
        <span className="whitespace-nowrap" title={fmtDateTime(l.created_at)}>
          {timeAgo(l.created_at)}
        </span>
      ),
    },
    { key: "go", label: "", cellClassName: "w-10 text-right", render: () => <ChevronRight size={16} className={cx("transition group-hover:translate-x-0.5", FAINT)} aria-hidden="true" /> },
  ];

  return (
    <AdminPage>
      <Toolbar>
        <SearchInput value={list.params.q} onChange={(v) => list.setFilter("q", v)} placeholder="Rechercher dans le détail…" />
        <label className="flex items-center gap-2 text-[12px] font-bold text-[#4F6B7A] dark:text-[#A6B2D1]">
          Du
          <input type="date" value={list.params.from} onChange={(e) => list.setFilter("from", e.target.value)} className={dateCls} />
        </label>
        <label className="flex items-center gap-2 text-[12px] font-bold text-[#4F6B7A] dark:text-[#A6B2D1]">
          Au
          <input type="date" value={list.params.to} onChange={(e) => list.setFilter("to", e.target.value)} className={dateCls} />
        </label>
        <ResetFilters show={list.isFiltered} onClick={list.reset} />
      </Toolbar>

      <div className="max-w-full overflow-x-auto pb-0.5">
        <Segmented tabs={GROUPS} value={list.params.action} onChange={(v) => list.setFilter("action", v)} className="!flex-nowrap" />
      </div>

      <ErrorBanner message={list.error} onRetry={list.reload} />
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        empty="Aucune action enregistrée."
        emptyText="Aucune action ne correspond à ces filtres."
        emptyIcon={ScrollText}
        onRowClick={(l) => setSelectedId(l.id)}
        activeKey={selectedId}
      />
      <Pagination meta={list.meta} onPage={list.setPage} />

      <Drawer open={!!open} onClose={() => setSelectedId(null)} title={open ? actionLabel(open.action) : ""} subtitle="Détail de l'action" icon={ScrollText}>
        {open && (
          <div className="space-y-6">
            <DrawerHero
              avatar={
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]">
                  <ScrollText size={26} strokeWidth={1.9} aria-hidden="true" />
                </span>
              }
              title={actionLabel(open.action)}
              subtitle={fmtDateTime(open.created_at)}
              badges={<Badge tone={actionTone(open.action)}>{open.action}</Badge>}
            />

            {open.summary && (
              <p className={cx("rounded-2xl bg-[#0B3445]/[0.045] px-4 py-3 text-[13px] font-medium leading-relaxed dark:bg-white/[0.06]", INK)}>{open.summary}</p>
            )}

            <Section title="Contexte">
              <div>
                <KeyValue label={<span className="inline-flex items-center gap-1.5"><User size={12} aria-hidden="true" />Administrateur</span>}>{open.admin?.name || "compte supprimé"}</KeyValue>
                <KeyValue label={<span className="inline-flex items-center gap-1.5"><Target size={12} aria-hidden="true" />Cible</span>}>{open.target_type ? `${open.target_type} #${open.target_id ?? "—"}` : "—"}</KeyValue>
                <KeyValue label={<span className="inline-flex items-center gap-1.5"><Globe size={12} aria-hidden="true" />Adresse IP</span>}>{open.ip}</KeyValue>
                <KeyValue label={<span className="inline-flex items-center gap-1.5"><Clock size={12} aria-hidden="true" />Date</span>}>{fmtDateTime(open.created_at)}</KeyValue>
              </div>
            </Section>

            {open.meta && (
              <Section
                title="Détails techniques"
                action={
                  <Button size="xs" variant="ghost" onClick={copyMeta}>
                    {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                    {copied ? "Copié" : "Copier"}
                  </Button>
                }
              >
                <pre className={cx("max-h-80 overflow-auto rounded-2xl bg-[#0B3445]/[0.06] p-4 font-mono text-[12px] leading-relaxed dark:bg-black/25", MUTED)}>{JSON.stringify(open.meta, null, 2)}</pre>
              </Section>
            )}
          </div>
        )}
      </Drawer>
    </AdminPage>
  );
}