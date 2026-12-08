import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Users, Building2, GraduationCap, BriefcaseBusiness, ClipboardList, ShieldCheck, ArrowRight, RefreshCw, MailWarning,
  UserX, Star, MessagesSquare, Handshake, FileText, TrendingUp, CheckCircle2, History,
} from "lucide-react";
import api from "../../services/api";
import {
  AdminPage, Avatar, Badge, Button, Card, CardHeader, CONTENT_STATUS_LABELS, ErrorBanner, FAINT, INK, MUTED, ProgressBar,
  ROLE_LABELS, Segmented, SOFT, Skeleton, STATUS_LABELS, Timeline, actionLabel, actionTone, apiError, cx, fmtDate, fmtNumber,
  roleTone, statusTone, tintChip, timeAgo,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminDashboard.jsx
   Route       : /dashboard (rôle admin)  — branchée dans App.jsx
   Centre de pilotage : priorités à gauche/droite, tendances, répartition, activité.
   Toutes les valeurs viennent de GET /admin/stats (aucune donnée inventée).
============================================================ */

const COLORS = { teal: "#16B8B1", blue: "#4F9BF0", navy: "#0B3445", amber: "#F59E0B", rose: "#E11D48" };

const BAR_COLORS = { green: "#10B981", slate: "#94A3B8", rose: "#F43F5E", amber: "#F59E0B", blue: "#4F9BF0", teal: "#16B8B1", violet: "#8B5CF6" };

const tooltipStyle = {
  borderRadius: 16, border: "1px solid rgba(255,255,255,.9)", background: "rgba(255,255,255,.96)",
  boxShadow: "0 18px 40px -16px rgba(11,52,69,.45)", fontSize: 12, fontFamily: "Plus Jakarta Sans, sans-serif", color: "#0B3445",
};

const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

const SeeAll = ({ to, children }) => (
  <Link to={to} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#16B8B1]/10 px-3 py-1.5 text-[12px] font-bold text-[#0B7F7A] transition hover:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">
    {children}
    <ArrowRight size={13} aria-hidden="true" />
  </Link>
);

const Empty = ({ icon: Icon = CheckCircle2, children }) => (
  <div className={cx("flex flex-col items-center gap-2 rounded-2xl py-8 text-center text-[13px] font-semibold", SOFT, FAINT)}>
    <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
    {children}
  </div>
);

/** KPI de la bande de pilotage (une seule surface, pas six cartes identiques). */
function Kpi({ to, icon: Icon, tint, label, value, sub, ratio, ratioLabel, className }) {
  return (
    <Link to={to} className={cx("group flex min-w-0 flex-col gap-2.5 rounded-[20px] p-4 transition duration-200 hover:bg-[#16B8B1]/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className={cx("flex h-9 w-9 items-center justify-center rounded-xl", tintChip(tint))}>
          <Icon size={17} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <ArrowRight size={14} className={cx("opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100", FAINT)} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className={cx("text-[12px] font-bold", FAINT)}>{label}</p>
        <p className={cx("mt-1 text-[28px] font-extrabold leading-none tracking-tight tabular-nums", INK)}>{value}</p>
      </div>
      {ratio !== undefined ? (
        <div>
          <ProgressBar value={ratio} tone={tint === "amber" ? "amber" : "teal"} />
          <p className={cx("mt-1.5 truncate text-[11.5px] font-semibold", MUTED)}>{ratioLabel}</p>
        </div>
      ) : (
        <p className={cx("truncate text-[11.5px] font-semibold", MUTED)}>{sub}</p>
      )}
    </Link>
  );
}

function MetricRow({ label, value, hint }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[12.5px]">
      <span className={cx("min-w-0 truncate font-semibold", MUTED)}>{label}</span>
      <span className="flex shrink-0 items-baseline gap-1.5">
        <span className={cx("font-extrabold tabular-nums", INK)}>{value}</span>
        {hint && <span className={cx("text-[11px] font-semibold", FAINT)}>{hint}</span>}
      </span>
    </div>
  );
}

function MetricGroup({ icon: Icon, title, tint, children }) {
  return (
    <div className={cx("rounded-[22px] p-4", SOFT)}>
      <div className="mb-2 flex items-center gap-2.5">
        <span className={cx("flex h-8 w-8 items-center justify-center rounded-xl", tintChip(tint))}>
          <Icon size={15} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <h4 className={cx("text-[13px] font-extrabold", INK)}>{title}</h4>
      </div>
      <div className="divide-y divide-[#0B3445]/[0.06] dark:divide-white/[0.06]">{children}</div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <AdminPage hero={false}>
      <Skeleton className="h-44 !rounded-[26px]" />
      <div className="grid gap-4 xl:grid-cols-12">
        <Skeleton className="h-80 !rounded-[26px] xl:col-span-8" />
        <Skeleton className="h-80 !rounded-[26px] xl:col-span-4" />
      </div>
      <div className="grid gap-4 xl:grid-cols-12">
        <Skeleton className="h-72 !rounded-[26px] xl:col-span-5" />
        <Skeleton className="h-72 !rounded-[26px] xl:col-span-7" />
      </div>
    </AdminPage>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/stats");
      setData(res.data);
    } catch (e) {
      setError(apiError(e, "Impossible de charger les statistiques."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) return <DashboardSkeleton />;

  if (!data) {
    return (
      <AdminPage hero={false}>
        <ErrorBanner message={error || "Aucune donnée."} onRetry={load} />
      </AdminPage>
    );
  }

  const { users, organizations: org, activity, pending, series, recent } = data;
  const talents = users.by_role.employee + users.by_role.student;

  const roleData = [
    { name: "Talents", value: talents, color: COLORS.teal },
    { name: "Entreprises", value: users.by_role.company, color: COLORS.blue },
    { name: "Universités", value: users.by_role.university, color: COLORS.amber },
    { name: "Admins", value: users.by_role.admin, color: COLORS.navy },
  ].filter((r) => r.value > 0);

  const missionStatus = Object.entries(activity.missions_by_status || {});
  const missionTotal = missionStatus.reduce((s, [, n]) => s + n, 0);

  const days = Number(range);
  const signups = (series.signups_30d || []).slice(-days);
  const signupsTotal = signups.reduce((s, d) => s + (d.talents || 0) + (d.companies || 0) + (d.universities || 0), 0);

  const todo = (pending.verifications || 0) + (pending.suspended_users || 0);

  return (
    <AdminPage
      actions={
        <Button variant="ghost" size="sm" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          {loading ? "Actualisation…" : "Actualiser"}
        </Button>
      }
    >
      <ErrorBanner message={error} onRetry={load} />

      <div className="grid gap-4 xl:grid-cols-12">
        {/* ===== Colonne principale ===== */}
        <div className="min-w-0 space-y-4 xl:col-span-8">
          {/* Bande de pilotage */}
          <Card className="grid grid-cols-2 gap-1 p-2 lg:grid-cols-5">
            <Kpi
              to="/admin/users" icon={Users} tint="blue" label="Utilisateurs" value={fmtNumber(users.total)}
              sub={`+${users.new_7d} cette semaine · +${users.new_30d} en 30 j`}
            />
            <Kpi
              to="/admin/organizations" icon={Building2} tint="teal" label="Entreprises" value={fmtNumber(org.companies)}
              ratio={pct(org.companies_verified, org.companies)} ratioLabel={`${org.companies_verified} vérifiée(s)`}
            />
            <Kpi
              to="/admin/organizations?tab=universities" icon={GraduationCap} tint="amber" label="Universités" value={fmtNumber(org.universities)}
              ratio={pct(org.universities_verified, org.universities)} ratioLabel={`${org.universities_verified} vérifiée(s)`}
            />
            <Kpi
              to="/admin/moderation" icon={BriefcaseBusiness} tint="navy" label="Recrutements ouverts" value={fmtNumber(activity.job_offers_open)}
              sub={`${fmtNumber(activity.job_offers)} au total`}
            />
            <Kpi
              to="/admin/moderation?tab=missions" icon={ClipboardList} tint="violet" label="Missions" value={fmtNumber(activity.missions)}
              sub={`${activity.missions_by_status?.active || 0} active(s)`} className="col-span-2 lg:col-span-1"
            />
          </Card>

          {/* Inscriptions */}
          <Card className="p-5 sm:p-6">
            <CardHeader
              icon={TrendingUp}
              title="Inscriptions"
              hint={`${fmtNumber(signupsTotal)} nouveau(x) compte(s) sur ${days} jours`}
              action={<Segmented tabs={[["7", "7 j"], ["14", "14 j"], ["30", "30 j"]]} value={range} onChange={setRange} />}
            />
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={signups} margin={{ left: -20, right: 8, top: 5 }}>
                  <defs>
                    <linearGradient id="gTal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.teal} stopOpacity={0.4} />
                      <stop offset="100%" stopColor={COLORS.teal} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gCom" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.blue} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={COLORS.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,.25)" />
                  <XAxis dataKey="date" tickFormatter={(d) => String(d).slice(5)} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={days <= 7 ? 0 : days <= 14 ? 1 : 4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => fmtDate(d)} />
                  <Area type="monotone" dataKey="talents" name="Talents" stroke={COLORS.teal} strokeWidth={2.5} fill="url(#gTal)" />
                  <Area type="monotone" dataKey="companies" name="Entreprises" stroke={COLORS.blue} strokeWidth={2.5} fill="url(#gCom)" />
                  <Area type="monotone" dataKey="universities" name="Universités" stroke={COLORS.amber} strokeWidth={2.5} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className={cx("mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] font-semibold", MUTED)}>
              {[["Talents", COLORS.teal], ["Entreprises", COLORS.blue], ["Universités", COLORS.amber]].map(([n, c]) => (
                <span key={n} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                  {n}
                </span>
              ))}
            </div>
          </Card>
        </div>

        {/* ===== Colonne latérale : priorités + répartition ===== */}
        <div className="min-w-0 space-y-4 xl:col-span-4">
          <Card className="p-5">
            <CardHeader
              icon={ShieldCheck}
              title="À traiter"
              hint={todo > 0 ? "Éléments qui attendent une action" : "Rien en suspens"}
              action={<SeeAll to="/admin/verifications">Vérifications</SeeAll>}
            />

            <div className="space-y-2">
              {[
                { to: "/admin/verifications", icon: ShieldCheck, label: "Vérifications en attente", n: pending.verifications || 0, tone: "amber" },
                { to: "/admin/users?status=suspended", icon: UserX, label: "Comptes suspendus", n: pending.suspended_users || 0, tone: "rose" },
                { to: "/admin/users?email_verified=no", icon: MailWarning, label: "Emails non vérifiés", n: users.email_unverified || 0, tone: "slate" },
              ].map((r) => (
                <Link key={r.label} to={r.to} className={cx("group flex items-center gap-3 rounded-2xl px-3.5 py-3 transition hover:bg-[#16B8B1]/[0.08]", SOFT)}>
                  <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", r.n > 0 && r.tone === "amber" ? tintChip("amber") : r.n > 0 && r.tone === "rose" ? tintChip("rose") : tintChip("navy"))}>
                    <r.icon size={16} strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <span className={cx("min-w-0 flex-1 truncate text-[13px] font-bold", INK)}>{r.label}</span>
                  <span className={cx("text-[18px] font-extrabold tabular-nums", r.n > 0 && r.tone === "amber" ? "text-amber-600 dark:text-amber-300" : INK)}>{fmtNumber(r.n)}</span>
                  <ArrowRight size={14} className={cx("transition group-hover:translate-x-0.5", FAINT)} aria-hidden="true" />
                </Link>
              ))}
            </div>

            <div className="mt-4">
              <p className={cx("mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em]", FAINT)}>Dernières demandes</p>
              {recent.verifications.length === 0 ? (
                <Empty>Aucune demande en attente.</Empty>
              ) : (
                <ul className="space-y-2">
                  {recent.verifications.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 rounded-2xl bg-amber-400/10 px-3.5 py-2.5 ring-1 ring-amber-400/25">
                      <div className="min-w-0">
                        <p className={cx("truncate text-[13px] font-bold", INK)}>Vérification · {v.type}</p>
                        <p className={cx("truncate text-[11.5px]", MUTED)}>{v.requester || "—"} · {timeAgo(v.created_at)}</p>
                      </div>
                      <Link to="/admin/verifications">
                        <Button size="xs" variant="dark">Examiner</Button>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 border-t border-[#0B3445]/[0.07] pt-4 dark:border-white/[0.07]">
              <div className="mb-1.5 flex items-center justify-between text-[12px] font-bold">
                <span className={MUTED}>Comptes actifs (30 j)</span>
                <span className={cx("tabular-nums", INK)}>{fmtNumber(users.active_30d)} / {fmtNumber(users.total)}</span>
              </div>
              <ProgressBar value={pct(users.active_30d, users.total)} />
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader title="Répartition des comptes" hint={`${fmtNumber(users.total)} comptes au total`} />
            <div className="flex items-center gap-4">
              <div className="relative h-36 w-36 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={roleData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={64} paddingAngle={4} cornerRadius={6} stroke="none">
                      {roleData.map((r) => (
                        <Cell key={r.name} fill={r.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cx("text-[20px] font-extrabold leading-none", INK)}>{fmtNumber(users.total)}</span>
                  <span className={cx("mt-1 text-[10.5px] font-semibold", FAINT)}>comptes</span>
                </div>
              </div>
              <ul className="min-w-0 flex-1 space-y-2">
                {roleData.map((r) => (
                  <li key={r.name} className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className={cx("flex min-w-0 items-center gap-2 font-semibold", MUTED)}>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                      <span className="truncate">{r.name}</span>
                    </span>
                    <span className={cx("shrink-0 font-extrabold tabular-nums", INK)}>
                      {r.value} <span className={cx("font-semibold", FAINT)}>· {pct(r.value, users.total)}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>
      </div>

      {/* ===== Missions + activité ===== */}
      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="min-w-0 p-5 sm:p-6 xl:col-span-5">
          <CardHeader icon={ClipboardList} title="Missions créées" hint="6 derniers mois" action={<SeeAll to="/admin/moderation?tab=missions">Suivi</SeeAll>} />
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.missions_6m} margin={{ left: -24, right: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,.25)" />
                <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(22,184,177,.08)" }} />
                <Bar dataKey="missions" name="Missions" fill={COLORS.teal} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {missionTotal > 0 && (
            <div className="mt-5">
              <p className={cx("mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em]", FAINT)}>Répartition par statut</p>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10" role="img" aria-label="Répartition des missions par statut">
                {missionStatus.map(([s, n]) => (
                  <span key={s} title={`${CONTENT_STATUS_LABELS[s] || s} : ${n}`} style={{ width: `${(n / missionTotal) * 100}%`, background: BAR_COLORS[statusTone(s)] }} className="h-full" />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {missionStatus.map(([s, n]) => (
                  <Badge key={s} tone={statusTone(s)}>{CONTENT_STATUS_LABELS[s] || s} · {n}</Badge>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="min-w-0 p-5 sm:p-6 xl:col-span-7">
          <CardHeader icon={FileText} title="Activité de la plateforme" hint="Vue consolidée par domaine" />
          <div className="grid gap-3 sm:grid-cols-2">
            <MetricGroup icon={BriefcaseBusiness} title="Recrutement" tint="blue">
              <MetricRow label="Candidatures" value={fmtNumber(activity.applications)} />
              <MetricRow label="Recrutements ouverts" value={fmtNumber(activity.job_offers_open)} hint={`/ ${fmtNumber(activity.job_offers)}`} />
            </MetricGroup>

            <MetricGroup icon={Handshake} title="Collaboration" tint="teal">
              <MetricRow label="Propositions" value={fmtNumber(activity.proposals)} hint={`${fmtNumber(activity.proposals_accepted)} acceptée(s)`} />
              <MetricRow label="Demandes de ressources ouvertes" value={fmtNumber(activity.resource_requests_open)} />
              <MetricRow label="Ressources partagées publiées" value={fmtNumber(activity.resource_offers_open)} />
              {activity.proposals > 0 && (
                <div className="pt-2">
                  <ProgressBar value={pct(activity.proposals_accepted, activity.proposals)} />
                  <p className={cx("mt-1.5 text-[11px] font-semibold", FAINT)}>Taux d'acceptation : {pct(activity.proposals_accepted, activity.proposals)} %</p>
                </div>
              )}
            </MetricGroup>

            <MetricGroup icon={MessagesSquare} title="Communication" tint="violet">
              <MetricRow label="Conversations" value={fmtNumber(activity.conversations)} />
              <MetricRow label="Messages échangés" value={fmtNumber(activity.messages)} />
            </MetricGroup>

            <MetricGroup icon={GraduationCap} title="Universités & qualité" tint="amber">
              <MetricRow label="Conventions de stage" value={fmtNumber(activity.conventions)} />
              <MetricRow label="Étudiants référencés" value={fmtNumber(activity.university_students)} />
              <MetricRow
                label="Note moyenne des missions"
                value={
                  activity.avg_rating ? (
                    <span className="inline-flex items-center gap-1">
                      <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                      {activity.avg_rating} / 5
                    </span>
                  ) : "—"
                }
                hint={activity.avg_rating ? `${activity.ratings} avis` : undefined}
              />
            </MetricGroup>
          </div>
        </Card>
      </div>

      {/* ===== Derniers inscrits + actions admin ===== */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader icon={Users} title="Derniers inscrits" action={<SeeAll to="/admin/users">Tous les utilisateurs</SeeAll>} />
          {recent.users.length === 0 ? (
            <Empty icon={Users}>Aucun inscrit récent.</Empty>
          ) : (
            <ul className="divide-y divide-[#0B3445]/[0.07] dark:divide-white/[0.07]">
              {recent.users.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={u.name} src={u.photo_path} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className={cx("truncate text-[13px] font-bold", INK)}>{u.name}</p>
                    <p className={cx("truncate text-[11.5px]", FAINT)}>{u.email}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center">
                    <Badge tone={roleTone(u.role)}>{ROLE_LABELS[u.role] || u.role}</Badge>
                    <Badge tone={statusTone(u.status)}>{STATUS_LABELS[u.status] || u.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader icon={History} title="Dernières actions admin" action={<SeeAll to="/admin/audit">Journal complet</SeeAll>} />
          {recent.audit.length === 0 ? (
            <Empty icon={History}>Aucune action enregistrée.</Empty>
          ) : (
            <Timeline
              items={recent.audit.map((a) => ({
                id: a.id,
                title: actionLabel(a.action),
                text: `${a.summary || ""}${a.admin?.name ? ` — ${a.admin.name}` : ""}`,
                meta: timeAgo(a.created_at),
                tone: actionTone(a.action) === "rose" ? "rose" : actionTone(a.action) === "green" ? "green" : "teal",
              }))}
            />
          )}
        </Card>
      </div>
    </AdminPage>
  );
}