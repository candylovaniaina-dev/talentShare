/* Emplacement : src/pages/CreateProposal.jsx
 * Refonte design uniquement : mêmes champs, mêmes appels API, même logique (brouillon / envoi / doublon 409).
 * Police : Plus Jakarta Sans · Palette : #0B2235 / #163650 / #16B8B1 / #3478E8
 * Messages : succès en plein écran, erreurs en modale (plus de toast). */

import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Save, User, Building2, Calendar, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { FeedbackHost, notify as showToast } from "../components/ui/Feedback";
import SuccessOverlay from "../components/requests/SuccessOverlay";

const asArray = (data) => Array.isArray(data) ? data : (data?.data || []);

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.cp2-root,.cp2-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes cp2Rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.cp2-rise{animation:cp2Rise .45s cubic-bezier(.2,.7,.2,1) both}
.cp2-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:999px;background:#e2e8f0;outline:none}
.cp2-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;border-radius:50%;background:#16B8B1;border:3px solid #fff;box-shadow:0 1px 4px rgba(11,34,53,.3);cursor:pointer}
.cp2-range::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#16B8B1;border:3px solid #fff;box-shadow:0 1px 4px rgba(11,34,53,.3);cursor:pointer}
@media (prefers-reduced-motion:reduce){.cp2-rise{animation:none!important}}
`;

const card = "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(11,34,53,0.04)] dark:border-white/10 dark:bg-[#131E47]";
const fieldCls = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-[#0A1230] dark:text-white";
const labelCls = "flex items-center gap-2 text-[13px] font-semibold text-[#0B2235] dark:text-slate-200";

function Section({ title, hint, children }) {
  return (
    <section className={`${card} cp2-rise p-5 sm:p-6`}>
      <div className="mb-4">
        <h2 className="text-[15px] font-bold text-[#0B2235] dark:text-white">{title}</h2>
        {hint && <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export default function CreateProposal() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [allCompanies, setAllCompanies] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [alreadySent, setAlreadySent] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successMessage, setSuccessMessage] = useState({ title: "", subtitle: "" });

  const [form, setForm] = useState({
    professional_profile_id: "",
    to_company_id: "",
    message: "",
    description: "",
    conditions: "",
    start_at: "",
    end_at: "",
    workload_percent: 100,
    remote: false,
    expires_at: "",
  });

  useEffect(() => {
    api.get("/companies/me")
      .then((res) => setCompany(res.data))
      .catch(() => setCompany(null));

    api.get("/companies/me/employees")
      .then((res) => {
        const list = asArray(res.data.data || res.data);
        setEmployees(list.map((e) => ({
          profile_id: e.user?.professional_profile?.id || e.user?.professionalProfile?.id,
          name: e.user?.name || `${e.first_name} ${e.last_name}`,
          headline: e.position || e.user?.professional_profile?.headline,
        })).filter((t) => t.profile_id));
      })
      .catch(() => setEmployees([]));

    api.get("/companies", { params: { per_page: 100 } })
      .then((res) => setAllCompanies(asArray(res.data)))
      .catch(() => setAllCompanies([]));
  }, []);

  const submit = async (status) => {
    setError(null);
    setAlreadySent(false);
    setSubmitting(true);

    try {
      const res = await api.post("/proposals", {
        ...form,
        proposed_by_company_id: company.id,
        status,
        workload_percent: Number(form.workload_percent) || 100,
      });

      // Brouillon → message de succès
      if (status === "draft") {
        showToast("Brouillon enregistré", "success");
        setTimeout(() => navigate(`/proposals/${res.data.id}`), 1200);
        return;
      }

      // Proposition envoyée → écran de succès animé
      setSuccessMessage({
        title: "Proposition envoyée !",
        subtitle: "Le destinataire sera notifié dès que possible.",
      });
      setShowSuccessOverlay(true);
    } catch (err) {
      // Cas spécial : déjà proposé (409 duplicate_proposal)
      if (err.response?.status === 409 && err.response?.data?.code === "duplicate_proposal") {
        setAlreadySent(true);
        setSuccessMessage({
          title: "Candidature déjà envoyée",
          subtitle: "Vous pouvez suivre son statut dans votre activité.",
        });
        setShowSuccessOverlay(true);
        return;
      }
      const msg = err.response?.data?.message;
      const errors = err.response?.data?.errors;
      setError(msg || (errors ? Object.values(errors).flat().join(" · ") : "Erreur"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!company) {
    return (
      <AppShell>
        <style>{STYLES}</style>
        <div className="cp2-root flex min-h-[50vh] items-center justify-center px-4">
          <div className={`${card} max-w-sm p-8 text-center`}>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#16B8B1]/10 text-[#0F9691] dark:text-[#16B8B1]"><Building2 size={22} /></span>
            <p className="mt-4 text-sm font-semibold text-[#0B2235] dark:text-white">Créez d'abord votre entreprise.</p>
            <Link to="/company" className="mt-4 inline-flex rounded-xl bg-[#16B8B1] px-5 py-2.5 text-xs font-bold text-[#0B2235] transition hover:bg-[#1ACBC3]">
              Créer mon entreprise
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const incomplete = !form.professional_profile_id || !form.to_company_id;
  const disabled = submitting || incomplete || alreadySent;

  /* Durée calculée automatiquement */
  const days = form.start_at && form.end_at
    ? Math.round((new Date(form.end_at) - new Date(form.start_at)) / 86400000) + 1
    : null;
  const durationLabel = days && days > 0
    ? days >= 60 ? `${Math.round(days / 30.4)} mois` : `${days} jour${days > 1 ? "s" : ""}`
    : null;

  const chosenEmployee = employees.find((e) => String(e.profile_id) === String(form.professional_profile_id));
  const chosenCompany = allCompanies.find((c) => String(c.id) === String(form.to_company_id));

  return (
    <AppShell>
      <style>{STYLES}</style>
      <FeedbackHost />

      <div className="cp2-root mx-auto max-w-5xl px-3 pb-12 pt-5 sm:px-5">
        <button
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] dark:border-white/10 dark:bg-[#131E47] dark:text-slate-300"
        >
          <ArrowLeft size={14} /> Retour
        </button>

        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-[#0B2235] dark:text-white sm:text-2xl">Nouvelle proposition</h1>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Proposez un de vos salariés à une autre entreprise.
          </p>
        </div>

        {/* Bandeau succès si déjà envoyé (en plus de l'écran de succès) */}
        {alreadySent && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
            <CheckCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Candidature déjà envoyée</p>
              <p className="mt-0.5 text-xs font-medium">Redirection vers votre activité…</p>
            </div>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            <Section title="Qui et pour qui" hint="Le salarié proposé et l'entreprise destinataire.">
              <div>
                <label className={labelCls}><User size={14} className="text-[#16B8B1]" /> Salarié à proposer *</label>
                <select
                  required
                  value={form.professional_profile_id}
                  onChange={(e) => setForm({ ...form, professional_profile_id: e.target.value })}
                  className={fieldCls}
                >
                  <option value="">— Sélectionner un salarié —</option>
                  {employees.map((e) => (
                    <option key={e.profile_id} value={e.profile_id}>
                      {e.name} {e.headline ? `· ${e.headline}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}><Building2 size={14} className="text-[#16B8B1]" /> Entreprise destinataire *</label>
                <select
                  required
                  value={form.to_company_id}
                  onChange={(e) => setForm({ ...form, to_company_id: e.target.value })}
                  className={fieldCls}
                >
                  <option value="">— Sélectionner une entreprise —</option>
                  {allCompanies
                    .filter((c) => c.id !== company.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.city ? `· ${c.city}` : ""}
                      </option>
                    ))}
                </select>
              </div>
            </Section>

            <Section title="Contenu" hint="Ce que le destinataire verra en premier.">
              <div>
                <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Message d'accompagnement</label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Bonjour, nous pensons que..."
                  className={fieldCls}
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Description du besoin et du profil proposé..."
                  className={fieldCls}
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Conditions</label>
                <textarea
                  rows={3}
                  value={form.conditions}
                  onChange={(e) => setForm({ ...form, conditions: e.target.value })}
                  placeholder="Modalités particulières, contacts..."
                  className={fieldCls}
                />
              </div>
            </Section>

            <Section title="Période et charge" hint="La durée se calcule automatiquement.">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Début</label>
                  <input
                    type="date"
                    value={form.start_at}
                    onChange={(e) => setForm({ ...form, start_at: e.target.value })}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Fin</label>
                  <input
                    type="date"
                    min={form.start_at}
                    value={form.end_at}
                    onChange={(e) => setForm({ ...form, end_at: e.target.value })}
                    className={fieldCls}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-semibold text-[#0B2235] dark:text-slate-200">Charge de travail</label>
                  <span className="rounded-lg bg-[#16B8B1]/10 px-2.5 py-1 text-xs font-bold tabular-nums text-[#0F9691] dark:text-[#16B8B1]">{form.workload_percent}%</span>
                </div>
                <input
                  type="range" min="10" max="100" step="10"
                  value={form.workload_percent}
                  onChange={(e) => setForm({ ...form, workload_percent: Number(e.target.value) })}
                  className="cp2-range mt-3 w-full"
                />
                <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400"><span>10%</span><span>100%</span></div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.remote}
                onClick={() => setForm({ ...form, remote: !form.remote })}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  form.remote
                    ? "border-[#16B8B1] bg-[#16B8B1]/10"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-transparent"
                }`}
              >
                <span className="text-sm font-semibold text-[#0B2235] dark:text-slate-200">Télétravail possible</span>
                <span className={`relative h-6 w-11 rounded-full transition ${form.remote ? "bg-[#16B8B1]" : "bg-slate-300 dark:bg-white/20"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${form.remote ? "left-[22px]" : "left-0.5"}`} />
                </span>
              </button>

              <div>
                <label className={labelCls}><Calendar size={14} className="text-[#16B8B1]" /> Expiration (optionnel)</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={form.expires_at}
                  onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                  className={fieldCls}
                />
                <p className="mt-1.5 text-xs font-medium text-slate-400">Par défaut : 30 jours après envoi</p>
              </div>
            </Section>

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}
          </div>

          {/* Récapitulatif dynamique + actions */}
          <aside className="space-y-4 lg:sticky lg:top-5">
            <section className={`${card} p-5`}>
              <h2 className="text-sm font-bold text-[#0B2235] dark:text-white">Récapitulatif</h2>

              <dl className="mt-4 space-y-3.5 text-xs">
                {[
                  ["Salarié", chosenEmployee ? chosenEmployee.name : null],
                  ["Destinataire", chosenCompany ? chosenCompany.name : null],
                  ["Période", form.start_at && form.end_at ? `${new Date(form.start_at).toLocaleDateString("fr-FR")} → ${new Date(form.end_at).toLocaleDateString("fr-FR")}` : null],
                  ["Durée", durationLabel],
                  ["Charge", `${form.workload_percent}%`],
                  ["Lieu", form.remote ? "Télétravail possible" : "Sur site"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-3">
                    <dt className="font-medium text-slate-400">{k}</dt>
                    <dd className={`text-right font-semibold ${v ? "text-[#0B2235] dark:text-white" : "text-slate-300 dark:text-slate-600"}`}>{v || "—"}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                <button
                  onClick={() => submit("sent")}
                  disabled={disabled}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] py-3 text-sm font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 disabled:opacity-50"
                >
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={14} />}
                  {submitting ? "Envoi..." : alreadySent ? "Déjà envoyé" : "Envoyer"}
                </button>
                <button
                  onClick={() => submit("draft")}
                  disabled={disabled}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] disabled:opacity-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300"
                >
                  <Save size={14} /> Brouillon
                </button>
              </div>

              {incomplete && (
                <p className="mt-3 text-center text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Choisissez un salarié et une entreprise pour continuer.
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>

      {/* Écran de succès animé */}
      {showSuccessOverlay && (
        <SuccessOverlay
          title={successMessage.title}
          subtitle={successMessage.subtitle}
          duration={2600}
          onComplete={() => {
            setShowSuccessOverlay(false);
            setTimeout(() => {
              if (alreadySent) navigate("/my-activity?tab=profile");
            }, 200);
          }}
        />
      )}
    </AppShell>
  );
}