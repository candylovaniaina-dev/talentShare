import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck, MailWarning, ChevronRight, Download, UserPlus, ShieldAlert, KeyRound, LogOut, Trash2, RotateCcw, UserCheck, UserX, Power,
  Check, Circle, UserRound,
} from "lucide-react";
import api from "../../services/api";
import {
  AdminPage, Avatar, Badge, Button, DataTable, Drawer, DrawerHero, ErrorBanner, FAINT, Field, INK, KeyValue, MUTED, Modal, Pagination,
  ResetFilters, ROLE_LABELS, STATUS_LABELS, SearchInput, Section, Segmented, Select, Skeleton, StatTile, Timeline, Toggle, Toolbar,
  ACTION_LABELS, actionTone, apiError, cx, fieldErrors, fmtDate, fmtDateTime, inputCls, inputErrCls, roleTone, statusTone, timeAgo,
  useAdminFeedback, useAdminList,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminUsers.jsx
   Route       : /admin/users  (?status=suspended | ?email_verified=no | ?role=…)
============================================================ */

const ROLE_TABS = [["", "Tous"], ["student", "Étudiants"], ["employee", "Talents"], ["company", "Entreprises"], ["university", "Universités"], ["admin", "Admins"]];
const STATUS_OPTIONS = [["", "Tous les statuts"], ["active", "Actifs"], ["inactive", "Inactifs"], ["suspended", "Suspendus"]];
const EMAIL_OPTIONS = [["", "Email : tous"], ["yes", "Email vérifié"], ["no", "Email non vérifié"]];

function orgLabel(u) {
  const names = [...(u.owned_companies || []).map((c) => c.name), ...(u.universities || []).map((x) => x.name)];
  return names.length ? names.join(", ") : "—";
}

const isRecent = (d, days = 7) => d && Date.now() - new Date(d).getTime() < days * 86400000;

export default function AdminUsers() {
  const fb = useAdminFeedback();
  const [sp] = useSearchParams();
  const list = useAdminList(
    "/admin/users",
    { q: "", role: "", status: "", email_verified: "", trashed: "" },
    { role: sp.get("role") || "", status: sp.get("status") || "", email_verified: sp.get("email_verified") || "" }
  );

  const [selectedId, setSelectedId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { page, ...filters } = list.params; // eslint-disable-line no-unused-vars
      const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
      const res = await api.get("/admin/users/export", { params: clean, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `utilisateurs_talentshare_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      fb.done("Export terminé", "Le fichier CSV a été téléchargé (filtres appliqués).");
    } catch (e) {
      fb.fail(e, "Export impossible");
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: "user",
      label: "Utilisateur",
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.name} src={u.photo_path} size={38} />
          <div className="min-w-0">
            <p className={cx("flex items-center gap-1.5 truncate text-[13px] font-bold", INK)}>
              <span className="truncate">{u.name}</span>
              {u.email_verified_at ? (
                <BadgeCheck size={14} className="shrink-0 text-[#16B8B1]" aria-label="Email vérifié" />
              ) : (
                <MailWarning size={14} className="shrink-0 text-amber-500" aria-label="Email non vérifié" />
              )}
            </p>
            <p className={cx("truncate text-[11.5px]", FAINT)}>{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: "role", label: "Rôle", render: (u) => <Badge tone={roleTone(u.role)}>{ROLE_LABELS[u.role] || u.role}</Badge> },
    {
      key: "status",
      label: "Statut",
      render: (u) => (u.deleted_at ? <Badge tone="rose">Supprimé</Badge> : <Badge tone={statusTone(u.status)}>{STATUS_LABELS[u.status] || u.status}</Badge>),
    },
    { key: "org", label: "Organisation", render: (u) => <span className={cx("line-clamp-1 max-w-[190px]", MUTED)}>{orgLabel(u)}</span> },
    { key: "created", label: "Inscription", render: (u) => <span className="whitespace-nowrap">{fmtDate(u.created_at)}</span> },
    {
      key: "login",
      label: "Activité",
      render: (u) => (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className={cx("h-2 w-2 rounded-full", isRecent(u.last_login_at) ? "bg-emerald-500" : u.last_login_at ? "bg-slate-300 dark:bg-slate-600" : "bg-transparent ring-1 ring-slate-300")} />
          {u.last_login_at ? timeAgo(u.last_login_at) : "Jamais connecté"}
        </span>
      ),
    },
    {
      key: "go",
      label: "",
      cellClassName: "w-10 text-right",
      render: () => <ChevronRight size={16} className={cx("transition group-hover:translate-x-0.5", FAINT)} aria-hidden="true" />,
    },
  ];

  return (
    <AdminPage>
      <Toolbar>
        <SearchInput value={list.params.q} onChange={(v) => list.setFilter("q", v)} placeholder="Nom ou email…" />
        <Select value={list.params.status} onChange={(v) => list.setFilter("status", v)} options={STATUS_OPTIONS} />
        <Select value={list.params.email_verified} onChange={(v) => list.setFilter("email_verified", v)} options={EMAIL_OPTIONS} />
        <Toggle checked={!!list.params.trashed} onChange={(on) => list.setFilter("trashed", on ? "1" : "")} label="Corbeille" />
        <ResetFilters show={list.isFiltered} onClick={list.reset} />
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="ghost" onClick={exportCsv} loading={exporting}>
            {!exporting && <Download size={15} aria-hidden="true" />}
            {exporting ? "Export…" : "Exporter CSV"}
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlus size={15} aria-hidden="true" />
            Nouvel administrateur
          </Button>
        </div>
      </Toolbar>

      <div className="overflow-x-auto pb-0.5">
        <Segmented tabs={ROLE_TABS} value={list.params.role} onChange={(v) => list.setFilter("role", v)} className="!flex-nowrap" />
      </div>

      <ErrorBanner message={list.error} onRetry={list.reload} />

      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        empty="Aucun utilisateur ne correspond à ces filtres."
        emptyText="Modifiez la recherche ou réinitialisez les filtres."
        emptyIcon={UserRound}
        onRowClick={(u) => setSelectedId(u.id)}
        activeKey={selectedId}
      />
      <Pagination meta={list.meta} onPage={list.setPage} />

      <UserDrawer id={selectedId} onClose={() => setSelectedId(null)} onChanged={list.reload} fb={fb} />
      <CreateAdminModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => { setCreateOpen(false); list.reload(); }} fb={fb} />

      {fb.ui}
    </AdminPage>
  );
}

/* ============================================================ Fiche utilisateur */

function UserDrawer({ id, onClose, onChanged, fb }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/admin/users/${id}`);
      setData(res.data);
    } catch (e) {
      fb.fail(e, "Chargement impossible");
      onClose();
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const run = async (fn, successTitle, successText) => {
    setBusy(true);
    try {
      await fn();
      await load();
      onChanged();
      fb.done(successTitle, successText);
    } catch (e) {
      fb.fail(e);
    } finally {
      setBusy(false);
    }
  };

  const user = data?.user;

  const suspend = async () => {
    const reason = await fb.askReason({
      title: "Suspendre ce compte",
      description: "L'utilisateur sera déconnecté immédiatement et ne pourra plus se connecter.",
      label: "Motif de la suspension",
      required: true,
      variant: "danger",
      confirmText: "Suspendre",
    });
    if (reason === null) return;
    run(() => api.patch(`/admin/users/${id}/status`, { status: "suspended", reason }), "Compte suspendu", `${user.email} ne peut plus se connecter.`);
  };

  const setStatus = async (status, label) => {
    const ok = await fb.confirm({ title: `${label} ce compte ?`, description: user.email, confirmText: label });
    if (!ok) return;
    run(() => api.patch(`/admin/users/${id}/status`, { status }), "Statut mis à jour", `Le compte est maintenant « ${STATUS_LABELS[status].toLowerCase()} ».`);
  };

  const revoke = async () => {
    const ok = await fb.confirm({ title: "Révoquer toutes les sessions ?", description: "L'utilisateur devra se reconnecter sur tous ses appareils.", confirmText: "Révoquer" });
    if (!ok) return;
    run(() => api.post(`/admin/users/${id}/revoke-sessions`), "Sessions révoquées", "L'utilisateur est déconnecté partout.");
  };

  const verifyEmail = () =>
    run(() => api.post(`/admin/users/${id}/verify-email`), "Email vérifié", "L'adresse email est maintenant marquée comme vérifiée.");

  const remove = async () => {
    const ok = await fb.confirm({
      title: "Supprimer ce compte ?",
      description: "Le compte sera désactivé et déplacé dans la corbeille. Vous pourrez le restaurer.",
      confirmText: "Supprimer",
      variant: "danger",
    });
    if (!ok) return;
    run(() => api.delete(`/admin/users/${id}`), "Compte supprimé", "Il reste restaurable depuis la corbeille.");
  };

  const restore = () => run(() => api.post(`/admin/users/${id}/restore`), "Compte restauré", "L'utilisateur peut de nouveau se connecter.");

  const stats = data?.stats;
  const profile = user?.professional_profile;

  return (
    <Drawer open={!!id} onClose={onClose} title={user ? user.name : "Chargement…"} subtitle="Fiche utilisateur" icon={UserRound} busy={busy}>
      {loading && !user && (
        <div className="space-y-4">
          <Skeleton className="h-28 !rounded-[24px]" />
          <Skeleton className="h-40" />
          <Skeleton className="h-24" />
        </div>
      )}

      {user && (
        <div className="space-y-6">
          <DrawerHero
            avatar={<Avatar name={user.name} src={user.photo_path} size={56} />}
            title={user.name}
            subtitle={user.email}
            badges={
              <>
                <Badge tone={roleTone(user.role)}>{ROLE_LABELS[user.role] || user.role}</Badge>
                {user.deleted_at ? <Badge tone="rose">Supprimé</Badge> : <Badge tone={statusTone(user.status)}>{STATUS_LABELS[user.status] || user.status}</Badge>}
                {user.email_verified_at ? <Badge tone="teal">Email vérifié</Badge> : <Badge tone="amber">Email non vérifié</Badge>}
              </>
            }
          />

          {user.status === "suspended" && (
            <div role="alert" className="flex items-start gap-3 rounded-2xl bg-rose-400/10 px-4 py-3 text-[12.5px] text-rose-700 ring-1 ring-rose-400/25 dark:text-rose-300">
              <ShieldAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">Suspendu le {fmtDateTime(user.suspended_at)}</p>
                {user.suspension_reason && <p className="mt-0.5">Motif : {user.suspension_reason}</p>}
              </div>
            </div>
          )}

          <Section title="Activité sur la plateforme">
            <div className="grid grid-cols-3 gap-2">
              <StatTile label="Candidatures" value={stats.applications} />
              <StatTile label="Propositions" value={stats.proposals} />
              <StatTile label="Missions" value={stats.missions} />
              <StatTile label="Offres" value={stats.job_offers} />
              <StatTile label="Demandes" value={stats.resource_requests} />
              <StatTile label="Sessions" value={stats.active_sessions} />
            </div>
          </Section>

          <Section title="Informations">
            <div>
              <KeyValue label="Téléphone">{user.phone}</KeyValue>
              <KeyValue label="Pays">{user.country}</KeyValue>
              <KeyValue label="Email vérifié">{user.email_verified_at ? fmtDateTime(user.email_verified_at) : "Non"}</KeyValue>
              <KeyValue label="Inscrit le">{fmtDateTime(user.created_at)}</KeyValue>
              <KeyValue label="Dernière connexion">{fmtDateTime(user.last_login_at)}</KeyValue>
              <KeyValue label="Connexion via">{user.provider || "Email / mot de passe"}</KeyValue>
              {profile && (
                <KeyValue label="Profil">
                  {profile.headline} {profile.is_verified && <Badge tone="teal" className="ml-1">Vérifié</Badge>}
                </KeyValue>
              )}
              {(user.owned_companies || []).map((c) => (
                <KeyValue key={`c${c.id}`} label="Entreprise">
                  {c.name} {c.is_verified && <Badge tone="teal" className="ml-1">Vérifiée</Badge>}
                </KeyValue>
              ))}
              {(user.universities || []).map((x) => (
                <KeyValue key={`u${x.id}`} label="Université">
                  {x.name} {x.is_verified && <Badge tone="teal" className="ml-1">Vérifiée</Badge>}
                </KeyValue>
              ))}
            </div>
          </Section>

          <Section title="Gestion du compte">
            {user.deleted_at ? (
              <Button onClick={restore} disabled={busy}>
                <RotateCcw size={14} aria-hidden="true" />
                Restaurer le compte
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {user.status !== "active" && (
                    <Button size="sm" onClick={() => setStatus("active", "Réactiver")} disabled={busy}>
                      <UserCheck size={14} aria-hidden="true" />
                      Réactiver
                    </Button>
                  )}
                  {user.status === "active" && (
                    <Button size="sm" variant="soft" onClick={() => setStatus("inactive", "Désactiver")} disabled={busy}>
                      <Power size={14} aria-hidden="true" />
                      Désactiver
                    </Button>
                  )}
                  {user.status !== "suspended" && (
                    <Button size="sm" variant="dangerSoft" onClick={suspend} disabled={busy}>
                      <UserX size={14} aria-hidden="true" />
                      Suspendre
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={revoke} disabled={busy}>
                    <LogOut size={14} aria-hidden="true" />
                    Révoquer les sessions
                  </Button>
                  {!user.email_verified_at && (
                    <Button size="sm" variant="ghost" onClick={verifyEmail} disabled={busy}>
                      <KeyRound size={14} aria-hidden="true" />
                      Marquer l'email vérifié
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl bg-rose-400/[0.07] px-4 py-3 ring-1 ring-rose-400/20">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-rose-700 dark:text-rose-300">Zone sensible</p>
                    <p className={cx("text-[11.5px]", MUTED)}>Le compte ira dans la corbeille (restaurable).</p>
                  </div>
                  <Button size="sm" variant="dangerSoft" onClick={remove} disabled={busy}>
                    <Trash2 size={14} aria-hidden="true" />
                    Supprimer
                  </Button>
                </div>
              </div>
            )}
          </Section>

          {data.audit?.length > 0 && (
            <Section title="Historique admin">
              <Timeline
                items={data.audit.map((a) => ({
                  id: a.id,
                  title: ACTION_LABELS[a.action] || a.action,
                  text: a.summary,
                  meta: fmtDateTime(a.created_at) + (a.admin?.name ? ` · ${a.admin.name}` : ""),
                  tone: actionTone(a.action) === "rose" ? "rose" : actionTone(a.action) === "green" ? "green" : "teal",
                }))}
              />
            </Section>
          )}
        </div>
      )}
    </Drawer>
  );
}

/* ============================================================ Création d'un admin */

function Rule({ ok, children }) {
  return (
    <li className={cx("flex items-center gap-2 text-[11.5px] font-semibold", ok ? "text-emerald-600 dark:text-emerald-300" : FAINT)}>
      {ok ? <Check size={13} aria-hidden="true" /> : <Circle size={11} className="mx-px" aria-hidden="true" />}
      {children}
    </li>
  );
}

function CreateAdminModal({ open, onClose, onCreated, fb }) {
  const empty = { name: "", email: "", password: "", password_confirmation: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(empty);
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async () => {
    setSaving(true);
    setErrors({});
    try {
      await api.post("/admin/users", form);
      onCreated();
      fb.done("Administrateur créé", `${form.email} peut maintenant se connecter à l'espace admin.`);
    } catch (e) {
      const fe = fieldErrors(e);
      if (Object.keys(fe).length) setErrors(fe);
      else fb.fail(apiError(e), "Création impossible");
    } finally {
      setSaving(false);
    }
  };

  const pw = form.password;
  const match = pw.length > 0 && pw === form.password_confirmation;
  const valid = form.name.trim() && form.email.trim() && pw.length >= 10 && match;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      icon={UserPlus}
      title="Nouvel administrateur"
      subtitle="Ce compte aura un accès complet à l'espace d'administration."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button onClick={submit} disabled={!valid} loading={saving}>{saving ? "Création…" : "Créer le compte"}</Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <p className={cx("text-[11px] font-extrabold uppercase tracking-[0.14em]", FAINT)}>Identité</p>
          <Field label="Nom complet" required error={errors.name}>
            <input className={cx(inputCls, errors.name && inputErrCls)} value={form.name} onChange={set("name")} placeholder="Prénom Nom" data-autofocus />
          </Field>
          <Field label="Adresse email" required error={errors.email} hint="Elle servira d'identifiant de connexion.">
            <input type="email" className={cx(inputCls, errors.email && inputErrCls)} value={form.email} onChange={set("email")} placeholder="prenom@talentshare.com" />
          </Field>
        </div>

        <div className="space-y-4">
          <p className={cx("text-[11px] font-extrabold uppercase tracking-[0.14em]", FAINT)}>Sécurité</p>
          <Field label="Mot de passe" required error={errors.password}>
            <input type="password" className={cx(inputCls, errors.password && inputErrCls)} value={form.password} onChange={set("password")} autoComplete="new-password" />
          </Field>
          <Field label="Confirmer le mot de passe" required error={errors.password_confirmation}>
            <input type="password" className={cx(inputCls, errors.password_confirmation && inputErrCls)} value={form.password_confirmation} onChange={set("password_confirmation")} autoComplete="new-password" />
          </Field>
          <ul className="space-y-1.5 rounded-2xl bg-[#0B3445]/[0.04] px-4 py-3 dark:bg-white/[0.05]" aria-label="Règles du mot de passe">
            <Rule ok={pw.length >= 10}>10 caractères minimum</Rule>
            <Rule ok={/[A-Z]/.test(pw)}>Une majuscule</Rule>
            <Rule ok={/[a-z]/.test(pw)}>Une minuscule</Rule>
            <Rule ok={/\d/.test(pw)}>Un chiffre</Rule>
            <Rule ok={match}>Les deux mots de passe correspondent</Rule>
          </ul>
        </div>
      </div>
    </Modal>
  );
}