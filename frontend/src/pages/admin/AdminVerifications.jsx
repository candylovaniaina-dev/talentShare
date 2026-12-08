import React, { useState } from "react";
import {
  ShieldCheck, Building2, GraduationCap, UserRound, FileText, ExternalLink, Check, X, CheckCircle2, Clock, AlertTriangle, Mail,
} from "lucide-react";
import {
  AdminPage, Avatar, Badge, Button, Card, EmptyState, ErrorBanner, FAINT, INK, MUTED, Pagination, Section, Segmented, Select, Skeleton, Tabs,
  Timeline, cx, fmtDateTime, statusTone, timeAgo, useAdminFeedback, useAdminList, useMediaQuery, SOFT, Drawer,
} from "./adminUi";
import api from "../../services/api";

/* ============================================================
   Emplacement : src/pages/admin/AdminVerifications.jsx
   Route       : /admin/verifications
   Écran maître-détail : file d'attente à gauche, dossier à droite
   (sur tablette / mobile, le dossier s'ouvre dans un panneau latéral).
============================================================ */

const TYPE_LABELS = { company: "Entreprise", university: "Université", profile: "Profil talent", other: "Autre" };
const TYPE_ICONS = { company: Building2, university: GraduationCap, profile: UserRound };
const TYPE_OPTIONS = [["", "Tous les types"], ["company", "Entreprises"], ["university", "Universités"], ["profile", "Profils talents"]];
const STATUS_LABEL = { pending: "En attente", approved: "Approuvée", rejected: "Refusée" };

const isImage = (url) => /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url || "");

export default function AdminVerifications() {
  const fb = useAdminFeedback();
  const list = useAdminList("/admin/verification-requests", { status: "pending", type: "" });
  const [processing, setProcessing] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const desktop = useMediaQuery("(min-width: 1280px)");

  const counts = list.extra?.counts || { pending: 0, approved: 0, rejected: 0 };

  const picked = list.rows.find((r) => r.id === selectedId) || null;
  const current = picked || (desktop ? list.rows[0] || null : null);

  const review = async (item, status) => {
    let note = null;

    if (status === "rejected") {
      note = await fb.askReason({
        title: `Refuser la demande de « ${item.target_name} »`,
        description: "Le demandeur recevra ce motif par notification.",
        label: "Motif du refus",
        required: true,
        variant: "danger",
        confirmText: "Refuser",
      });
      if (note === null) return;
    } else {
      const ok = await fb.confirm({
        title: `Valider « ${item.target_name} » ?`,
        description: "Le badge « vérifié » sera immédiatement activé.",
        confirmText: "Valider",
        variant: "success",
      });
      if (!ok) return;
    }

    setProcessing(item.id);
    try {
      await api.patch(`/admin/verification-requests/${item.id}/review`, { status, review_note: note });
      list.reload();
      fb.done(status === "approved" ? "Demande validée" : "Demande refusée", item.target_name);
    } catch (e) {
      fb.fail(e, "Traitement impossible");
    } finally {
      setProcessing(null);
    }
  };

  const empty = list.rows.length === 0;

  return (
    <AdminPage>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 max-w-full overflow-x-auto">
          <Tabs
            tabs={[["pending", "En attente", counts.pending], ["approved", "Approuvées", counts.approved], ["rejected", "Refusées", counts.rejected], ["all", "Toutes"]]}
            value={list.params.status}
            onChange={(v) => list.setFilter("status", v)}
          />
        </div>
        <Select value={list.params.type} onChange={(v) => list.setFilter("type", v)} options={TYPE_OPTIONS} />
      </div>

      <ErrorBanner message={list.error} onRetry={list.reload} />

      {list.loading && empty ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-5">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 !rounded-[22px]" />)}
          </div>
          <Skeleton className="hidden h-96 !rounded-[26px] xl:col-span-7 xl:block" />
        </div>
      ) : empty ? (
        <Card>
          <EmptyState
            icon={list.params.status === "pending" ? CheckCircle2 : ShieldCheck}
            title={list.params.status === "pending" ? "Tout est à jour" : "Aucune demande"}
            text={list.params.status === "pending" ? "Aucune demande de vérification n'attend votre validation." : "Aucune demande dans cette catégorie."}
          />
        </Card>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-12">
          {/* File d'attente */}
          <div className="min-w-0 space-y-2.5 xl:col-span-5">
            {list.rows.map((v) => (
              <QueueItem key={v.id} v={v} active={current?.id === v.id} onClick={() => setSelectedId(v.id)} />
            ))}
            <Pagination meta={list.meta} onPage={list.setPage} />
          </div>

          {/* Dossier (desktop) */}
          {desktop && current && (
            <div className="min-w-0 xl:sticky xl:top-[110px] xl:col-span-7">
              <Card className="p-6">
                <RequestDetail key={current.id} v={current} processing={processing === current.id} onReview={review} />
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Dossier (tablette / mobile) */}
      <Drawer open={!desktop && !!picked} onClose={() => setSelectedId(null)} title={picked?.target_name || "Demande"} subtitle="Dossier de vérification" icon={ShieldCheck} busy={processing === picked?.id}>
        {picked && <RequestDetail key={picked.id} v={picked} processing={processing === picked.id} onReview={review} />}
      </Drawer>

      {fb.ui}
    </AdminPage>
  );
}

/* ============================================================ File d'attente */

function QueueItem({ v, active, onClick }) {
  const Icon = TYPE_ICONS[v.type] || ShieldCheck;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "ts-glass-strong group flex w-full items-center gap-3.5 rounded-[22px] p-3.5 text-left transition duration-200 hover:-translate-y-0.5",
        active ? "!ring-2 !ring-[#16B8B1] shadow-[0_18px_36px_-20px_rgba(22,184,177,.7)]" : "hover:shadow-[0_16px_34px_-22px_rgba(11,52,69,.5)]"
      )}
    >
      <Avatar name={v.target_name} src={v.target_photo} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cx("truncate text-[13.5px] font-extrabold", INK)}>{v.target_name}</p>
          {!v.target_exists && <AlertTriangle size={13} className="shrink-0 text-rose-500" aria-label="Élément supprimé" />}
        </div>
        <p className={cx("mt-0.5 truncate text-[12px]", MUTED)}>{v.requester?.name || "—"}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="blue" dot={false}>
            <Icon size={11} aria-hidden="true" />
            {TYPE_LABELS[v.type] || v.type}
          </Badge>
          <Badge tone={statusTone(v.status)}>{STATUS_LABEL[v.status] || v.status}</Badge>
        </div>
      </div>
      <span className={cx("shrink-0 self-start text-[11.5px] font-semibold", FAINT)}>{timeAgo(v.created_at)}</span>
    </button>
  );
}

/* ============================================================ Dossier */

function RequestDetail({ v, processing, onReview }) {
  const Icon = TYPE_ICONS[v.type] || ShieldCheck;
  const [imgOk, setImgOk] = useState(true);
  const pending = v.status === "pending";

  const events = [
    {
      id: "created",
      title: "Demande envoyée",
      text: v.requester ? `Par ${v.requester.name || "—"}${v.requester.email ? ` (${v.requester.email})` : ""}` : undefined,
      meta: fmtDateTime(v.created_at),
      tone: "teal",
    },
    ...(pending
      ? [{ id: "wait", title: "En attente de traitement", tone: "amber" }]
      : [
          {
            id: "reviewed",
            title: v.status === "approved" ? "Demande validée" : "Demande refusée",
            text: `Traitée par ${v.reviewer?.name || "—"}${v.review_note ? ` — « ${v.review_note} »` : ""}`,
            meta: v.reviewed_at ? fmtDateTime(v.reviewed_at) : undefined,
            tone: v.status === "approved" ? "green" : "rose",
          },
        ]),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Avatar name={v.target_name} src={v.target_photo} size={60} />
        <div className="min-w-0 flex-1">
          <h3 className={cx("truncate text-[19px] font-extrabold tracking-tight", INK)}>{v.target_name}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="blue" dot={false}>
              <Icon size={11} aria-hidden="true" />
              {TYPE_LABELS[v.type] || v.type}
            </Badge>
            <Badge tone={statusTone(v.status)}>{STATUS_LABEL[v.status] || v.status}</Badge>
            {!v.target_exists && <Badge tone="rose">Élément supprimé</Badge>}
          </div>
        </div>
      </div>

      {!v.target_exists && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-rose-400/10 px-4 py-3 text-[12.5px] font-semibold text-rose-700 ring-1 ring-rose-400/25 dark:text-rose-300">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          L'élément concerné a été supprimé : la demande ne peut plus être validée.
        </div>
      )}

      <Section title="Demandeur">
        <div className={cx("flex items-center gap-3 rounded-2xl px-4 py-3", SOFT)}>
          <Avatar name={v.requester?.name} size={38} square={false} />
          <div className="min-w-0">
            <p className={cx("truncate text-[13px] font-bold", INK)}>{v.requester?.name || "—"}</p>
            {v.requester?.email && (
              <p className={cx("flex items-center gap-1.5 truncate text-[12px]", MUTED)}>
                <Mail size={12} aria-hidden="true" />
                {v.requester.email}
              </p>
            )}
          </div>
        </div>
      </Section>

      <Section title="Justificatif">
        {v.document_url ? (
          <div className="space-y-3">
            {isImage(v.document_url) && imgOk && (
              <a href={v.document_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl ring-1 ring-[#0B3445]/10 dark:ring-white/10">
                <img src={v.document_url} alt="Aperçu du justificatif" onError={() => setImgOk(false)} className="max-h-72 w-full object-contain bg-white/60 dark:bg-white/5" />
              </a>
            )}
            <a href={v.document_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#16B8B1]/10 px-4 py-2 text-[12.5px] font-bold text-[#0B7F7A] transition hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">
              <FileText size={14} aria-hidden="true" />
              Consulter le justificatif
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        ) : (
          <p className={cx("rounded-2xl px-4 py-3 text-[12.5px] font-semibold", SOFT, FAINT)}>Aucun justificatif joint à cette demande.</p>
        )}
      </Section>

      <Section title="Historique">
        <Timeline items={events} />
      </Section>

      {pending && (
        <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center justify-end gap-2 rounded-2xl bg-white/80 p-1 backdrop-blur-md dark:bg-[#0F2338]/80">
          <Button variant="dangerSoft" disabled={processing} onClick={() => onReview(v, "rejected")}>
            <X size={15} aria-hidden="true" />
            Refuser
          </Button>
          <Button disabled={!v.target_exists} loading={processing} onClick={() => onReview(v, "approved")}>
            {!processing && <Check size={15} aria-hidden="true" />}
            Valider la demande
          </Button>
        </div>
      )}
    </div>
  );
}