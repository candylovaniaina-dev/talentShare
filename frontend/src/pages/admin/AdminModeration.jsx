import React from "react";
import { useSearchParams } from "react-router-dom";
import { BriefcaseBusiness, ClipboardList, Handshake, Rocket, ScrollText, ChevronRight, Lock, Unlock, Gavel } from "lucide-react";
import api from "../../services/api";
import {
  AdminPage, Badge, Button, CONTENT_STATUS_LABELS, DataTable, Drawer, DrawerHero, ErrorBanner, FAINT, INK, KeyValue, MUTED, Pagination,
  ProgressBar, ResetFilters, SearchInput, Section, Segmented, Tabs, Toolbar, cx, fmtDate, statusTone, useAdminFeedback, useAdminList,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminModeration.jsx
   Route       : /admin/moderation  (?tab=requests|offers|missions|conventions)
   Modération des contenus (fermer / republier) + suivi en lecture seule (missions, conventions)
============================================================ */

const TABS = [
  ["jobs", "Recrutements", undefined, BriefcaseBusiness],
  ["requests", "Demandes de ressources", undefined, ClipboardList],
  ["offers", "Ressources partagées", undefined, Handshake],
  ["missions", "Missions", undefined, Rocket],
  ["conventions", "Conventions", undefined, ScrollText],
];

const CONTRACT_LABELS = { internship: "Stage", apprenticeship: "Alternance", fixed_term: "CDD", permanent: "CDI", sharing: "Prêt de talent" };

const statusChips = (values) => [["", "Tous"], ...values.map((v) => [v, CONTENT_STATUS_LABELS[v] || v])];

/** Progression temporelle d'une mission (calculée à partir des dates réelles). */
function PeriodCell({ start, end, status }) {
  const label = `${fmtDate(start)} → ${end ? fmtDate(end) : "sans fin"}`;
  const s = start ? new Date(start).getTime() : null;
  const e = end ? new Date(end).getTime() : null;
  const showBar = s && e && e > s && (status === "active" || status === "trial");
  const progress = showBar ? Math.max(0, Math.min(100, ((Date.now() - s) / (e - s)) * 100)) : null;
  return (
    <div className="min-w-[150px]">
      <span className="whitespace-nowrap">{label}</span>
      {progress !== null && (
        <div className="mt-1.5 flex items-center gap-2">
          <ProgressBar value={progress} />
          <span className={cx("text-[10.5px] font-bold tabular-nums", FAINT)}>{Math.round(progress)}%</span>
        </div>
      )}
    </div>
  );
}

const CONFIGS = {
  jobs: {
    icon: BriefcaseBusiness, kind: "recrutement", path: "/admin/job-offers", statusPath: (id) => `/admin/job-offers/${id}/status`,
    statuses: ["draft", "published", "closed", "expired"], title: (r) => r.title,
    columns: [
      { key: "company", label: "Entreprise", render: (r) => r.company?.name || "—" },
      { key: "type", label: "Type", render: (r) => r.offer_type },
      { key: "apps", label: "Candidatures", render: (r) => <span className="font-bold tabular-nums">{r.applications_count}</span> },
    ],
  },
  requests: {
    icon: ClipboardList, kind: "demande", path: "/admin/resource-requests", statusPath: (id) => `/admin/resource-requests/${id}/status`,
    statuses: ["draft", "published", "paused", "closed", "filled", "expired"], title: (r) => r.title,
    columns: [
      { key: "author", label: "Auteur", render: (r) => r.company?.name || r.creator?.name || "—" },
      { key: "props", label: "Propositions", render: (r) => <span className="font-bold tabular-nums">{r.proposals_count}</span> },
      { key: "views", label: "Vues", render: (r) => <span className="font-bold tabular-nums">{r.views_count}</span> },
    ],
  },
  offers: {
    icon: Handshake, kind: "ressource partagée", path: "/admin/resource-offers", statusPath: (id) => `/admin/resource-offers/${id}/status`,
    statuses: ["draft", "published", "closed"], title: (r) => r.title,
    columns: [
      { key: "company", label: "Entreprise", render: (r) => r.company?.name || "—" },
      { key: "talent", label: "Talent", render: (r) => r.profile?.headline || "—" },
      { key: "views", label: "Vues", render: (r) => <span className="font-bold tabular-nums">{r.views_count}</span> },
    ],
  },
  missions: {
    icon: Rocket, path: "/admin/missions", statuses: ["pending_employee", "planned", "active", "trial", "completed", "cancelled"],
    title: (r) => r.title || `Mission #${r.id}`,
    extraFilter: { key: "contract_type", label: "Tous les contrats", options: [["internship", "Stage"], ["apprenticeship", "Alternance"], ["fixed_term", "CDD"], ["permanent", "CDI"], ["sharing", "Prêt de talent"]] },
    columns: [
      { key: "talent", label: "Talent", render: (r) => r.professional_profile?.headline || "—" },
      { key: "req", label: "Entreprise cliente", render: (r) => r.requesting_company?.name || "—" },
      { key: "sup", label: "Fournisseur", render: (r) => r.supplying_company?.name || "—" },
      { key: "contract", label: "Contrat", render: (r) => CONTRACT_LABELS[r.contract_type] || r.contract_type || "—" },
      { key: "period", label: "Période", render: (r) => <PeriodCell start={r.start_at} end={r.end_at} status={r.status} /> },
    ],
  },
  conventions: {
    icon: ScrollText, path: "/admin/conventions", statuses: ["draft", "to_sign", "signed", "archived"], title: (r) => r.title,
    columns: [
      { key: "uni", label: "Université", render: (r) => r.university_name || "—" },
      { key: "co", label: "Entreprise", render: (r) => r.company_name || "—" },
      { key: "type", label: "Type", render: (r) => r.type },
      { key: "period", label: "Période", render: (r) => <span className="whitespace-nowrap">{`${fmtDate(r.start_date)} → ${fmtDate(r.end_date)}`}</span> },
    ],
  },
};

export default function AdminModeration() {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([id]) => id === sp.get("tab")) ? sp.get("tab") : "jobs";
  const fb = useAdminFeedback();

  return (
    <AdminPage>
      <div className="max-w-full overflow-x-auto pb-0.5">
        <Tabs tabs={TABS} value={tab} onChange={(t) => setSp(t === "jobs" ? {} : { tab: t })} className="!flex-nowrap" />
      </div>
      {/* key => on remet les filtres à zéro quand on change d'onglet */}
      <ContentList key={tab} cfg={CONFIGS[tab]} fb={fb} />
      {fb.ui}
    </AdminPage>
  );
}

/* ============================================================ Liste (modérable ou lecture seule) */

function ContentList({ cfg, fb }) {
  const moderable = !!cfg.statusPath;
  const list = useAdminList(cfg.path, { q: "", status: "", ...(cfg.extraFilter ? { [cfg.extraFilter.key]: "" } : {}) });
  const [selectedId, setSelectedId] = React.useState(null);
  const selected = list.rows.find((r) => r.id === selectedId) || null;

  const moderate = async (row) => {
    const close = row.status === "published" || row.status === "paused";
    const next = close ? "closed" : "published";

    const reason = await fb.askReason({
      title: close ? `Fermer ce ${cfg.kind}` : `Republier ce ${cfg.kind}`,
      description: `« ${row.title} » — l'auteur sera notifié.`,
      label: close ? "Motif de la fermeture" : "Note (optionnelle)",
      required: close,
      variant: close ? "danger" : "primary",
      confirmText: close ? "Fermer" : "Republier",
    });
    if (reason === null) return;

    try {
      await api.patch(cfg.statusPath(row.id), { status: next, reason: reason || null });
      list.reload();
      fb.done(close ? "Publication fermée" : "Publication republiée", row.title);
    } catch (e) {
      fb.fail(e);
    }
  };

  const canModerate = (r) => moderable && (r.status === "published" || r.status === "paused" || r.status === "closed");
  const isClose = (r) => r.status === "published" || r.status === "paused";

  const actionBtn = (r, size = "xs") =>
    canModerate(r) ? (
      <Button
        size={size}
        variant={isClose(r) ? "dangerSoft" : "soft"}
        onClick={(e) => {
          e.stopPropagation();
          moderate(r);
        }}
      >
        {isClose(r) ? <Lock size={12} aria-hidden="true" /> : <Unlock size={12} aria-hidden="true" />}
        {isClose(r) ? "Fermer" : "Republier"}
      </Button>
    ) : null;

  const columns = [
    {
      key: "title",
      label: cfg.kind ? "Publication" : "Élément",
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16B8B1]/12 text-[#0F9691] dark:text-[#5EE0DA]">
            <cfg.icon size={16} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className={cx("line-clamp-2 max-w-[320px] text-[13px] font-bold", INK)}>{cfg.title(r)}</span>
        </div>
      ),
    },
    ...cfg.columns.map((c) => ({ ...c, render: (r) => <span className={MUTED}>{c.render(r)}</span> })),
    { key: "status", label: "Statut", render: (r) => <Badge tone={statusTone(r.status)}>{CONTENT_STATUS_LABELS[r.status] || r.status}</Badge> },
    { key: "created", label: "Créé le", render: (r) => <span className="whitespace-nowrap">{fmtDate(r.created_at)}</span> },
    {
      key: "actions", label: "", className: "text-right", cellClassName: "text-right",
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          {actionBtn(r)}
          <ChevronRight size={16} className={FAINT} aria-hidden="true" />
        </div>
      ),
    },
  ];

  return (
    <>
      <Toolbar>
        <SearchInput value={list.params.q} onChange={(v) => list.setFilter("q", v)} placeholder="Rechercher par intitulé…" />
        {cfg.extraFilter && (
          <select
            aria-label={cfg.extraFilter.label}
            value={list.params[cfg.extraFilter.key]}
            onChange={(e) => list.setFilter(cfg.extraFilter.key, e.target.value)}
            className="rounded-2xl border border-[#0B3445]/12 bg-white/85 px-3.5 py-2.5 text-[13px] text-[#0B3445] outline-none focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/20 dark:border-white/12 dark:bg-white/[0.07] dark:text-white"
          >
            {[["", cfg.extraFilter.label], ...cfg.extraFilter.options].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        <ResetFilters show={list.isFiltered} onClick={list.reset} />
      </Toolbar>

      <div className="max-w-full overflow-x-auto pb-0.5">
        <Segmented tabs={statusChips(cfg.statuses)} value={list.params.status} onChange={(v) => list.setFilter("status", v)} className="!flex-nowrap" />
      </div>

      <ErrorBanner message={list.error} onRetry={list.reload} />
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        empty={moderable ? "Aucune publication." : "Aucun élément."}
        emptyText="Modifiez la recherche ou le statut sélectionné."
        emptyIcon={Gavel}
        onRowClick={(r) => setSelectedId(r.id)}
        activeKey={selectedId}
      />
      <Pagination meta={list.meta} onPage={list.setPage} />

      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected ? cfg.title(selected) : ""} subtitle={cfg.kind ? `Détail · ${cfg.kind}` : "Détail"} icon={cfg.icon}>
        {selected && (
          <div className="space-y-6">
            <DrawerHero
              avatar={
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A]">
                  <cfg.icon size={26} strokeWidth={1.9} aria-hidden="true" />
                </span>
              }
              title={cfg.title(selected)}
              subtitle={`Créé le ${fmtDate(selected.created_at)}`}
              badges={<Badge tone={statusTone(selected.status)}>{CONTENT_STATUS_LABELS[selected.status] || selected.status}</Badge>}
            />

            <Section title="Informations">
              <div>
                {cfg.columns.map((c) => (
                  <KeyValue key={c.key} label={c.label}>{c.render(selected)}</KeyValue>
                ))}
                <KeyValue label="Statut">{CONTENT_STATUS_LABELS[selected.status] || selected.status}</KeyValue>
                <KeyValue label="Créé le">{fmtDate(selected.created_at)}</KeyValue>
              </div>
            </Section>

            {moderable ? (
              canModerate(selected) && (
                <Section title="Modération" hint="L'auteur sera notifié de votre décision.">
                  <Button variant={isClose(selected) ? "dangerSoft" : "primary"} onClick={() => moderate(selected)}>
                    {isClose(selected) ? <Lock size={14} aria-hidden="true" /> : <Unlock size={14} aria-hidden="true" />}
                    {isClose(selected) ? `Fermer ce ${cfg.kind}` : `Republier ce ${cfg.kind}`}
                  </Button>
                </Section>
              )
            ) : (
              <p className={cx("rounded-2xl bg-[#0B3445]/[0.045] px-4 py-3 text-[12.5px] font-semibold dark:bg-white/[0.06]", FAINT)}>
                Suivi en lecture seule : aucune action de modération n'est disponible pour cet élément.
              </p>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}