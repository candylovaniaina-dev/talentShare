import React, { useEffect, useState } from "react";
import { Check, Loader2, Send, Save, UserPlus, Users } from "lucide-react";
import api from "../../services/api";
import {
  Modal, Field, Avatar, inputCls, btnAccent, btnGhost, toInputDate, apiError,
} from "./shared";

/**
 * Entreprise A propose UN DE SES SALARIÉS à l'entreprise B.
 *  - flux 1 (direct)  : <ProposeTalentModal targetCompany={{id,name}} />
 *  - flux 2 (demande) : <ProposeTalentModal targetCompany={request.company} resourceRequest={request} />
 * props : myCompanies, targetCompany, resourceRequest?, onClose, onSaved(message)
 */

const SectionTitle = ({ children, aside }) => (
  <div className="mb-2.5 flex items-center justify-between gap-2">
    <p className="text-xs font-extrabold text-[#0B3445] dark:text-white">{children}</p>
    {aside}
  </div>
);

export default function ProposeTalentModal({
  myCompanies = [],
  targetCompany,
  resourceRequest = null,
  onClose,
  onSaved,
}) {
  const companies = myCompanies.filter((c) => c.id !== targetCompany?.id);
  const [companyId, setCompanyId] = useState(companies[0]?.id || "");
  const [employees, setEmployees] = useState([]);
  const [loadingEmp, setLoadingEmp] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [form, setForm] = useState({
    message: "",
    description: "",
    conditions: "",
    start_at: toInputDate(resourceRequest?.start_at),
    end_at: toInputDate(resourceRequest?.end_at),
    workload_percent: 100,
    expires_at: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!companyId) return;
    setLoadingEmp(true);
    setProfileId("");
    api
      .get("/resource-sharing/employees", { params: { company_id: companyId } })
      .then((r) => {
        const list = Array.isArray(r.data) ? r.data : r.data?.data || [];
        // On garde ceux qui ont un ID de profil professionnel
        setEmployees(list.filter((e) => e.professional_profile_id));
      })
      .catch(() => setEmployees([]))
      .finally(() => setLoadingEmp(false));
  }, [companyId]);

  const messageLen = form.message.trim().length;
  const messageOk = messageLen >= 20;
  const ok = companyId && profileId && messageOk;

  const save = async (status) => {
    setError("");
    if (status === "sent" && !ok) {
      setError("Choisissez un salarié et rédigez un message d'au moins 20 caractères.");
      return;
    }
    if (!profileId) {
      setError("Choisissez un salarié.");
      return;
    }
    setBusy(status);
    try {
      await api.post("/proposals", {
        professional_profile_id: Number(profileId),
        proposed_by_company_id: Number(companyId),
        to_company_id: targetCompany?.id || null,
        resource_request_id: resourceRequest?.id || null,
        message: form.message || null,
        description: form.description || null,
        conditions: form.conditions || null,
        start_at: form.start_at || null,
        end_at: form.end_at || null,
        workload_percent: Number(form.workload_percent) || 100,
        expires_at: form.expires_at || null,
        remote: false,
        status,
      });
      onSaved?.(
        status === "sent"
          ? `✅ Proposition envoyée à ${targetCompany?.name || "l'entreprise"}`
          : "Brouillon enregistré"
      );
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      wide
      icon={UserPlus}
      title="Proposer un talent"
      subtitle={
        resourceRequest
          ? `En réponse à « ${resourceRequest.title} » · ${targetCompany?.name}`
          : `À ${targetCompany?.name}`
      }
      onClose={() => { if (!busy) onClose(); }}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={!!busy} className={btnGhost}>
            Annuler
          </button>
          <div className="flex-1" />
          <button type="button" onClick={() => save("draft")} disabled={!!busy} className={btnGhost}>
            {busy === "draft" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Brouillon
          </button>
          <button type="button" onClick={() => save("sent")} disabled={!!busy} className={btnAccent}>
            {busy === "sent" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Envoyer la proposition
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {companies.length > 1 && (
          <Field label="Votre entreprise" required>
            <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={inputCls}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
        )}

        {/* Salarié */}
        <div>
          <SectionTitle
            aside={
              employees.length > 0 && (
                <span className="rounded-full bg-[#0B3445]/[0.06] px-2.5 py-0.5 text-[11px] font-bold text-[#0B3445]/60 dark:bg-white/10 dark:text-slate-300">
                  {employees.length}
                </span>
              )
            }
          >
            Salarié proposé <span className="text-[#16B8B1]">*</span>
          </SectionTitle>

          {loadingEmp ? (
            <p className="flex items-center gap-2 rounded-2xl bg-[#F2F7FA]/80 px-4 py-3 text-xs font-medium text-[#0B3445]/60 dark:bg-white/5">
              <Loader2 size={14} className="animate-spin text-[#16B8B1]" /> Chargement des salariés…
            </p>
          ) : employees.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[#0B3445]/10 px-4 py-4 text-xs text-[#0B3445]/60 dark:border-white/10 dark:text-slate-400">
              <Users size={18} className="shrink-0 text-[#0B3445]/45" />
              Aucun salarié partageable (profil professionnel requis).
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {employees.map((e) => {
                const on = Number(profileId) === e.professional_profile_id;
                return (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => setProfileId(e.professional_profile_id)}
                    aria-pressed={on}
                    className={`flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30 ${
                      on
                        ? "bg-[#16B8B1]/10 !ring-2 !ring-[#16B8B1]"
                        : "bg-white/70 ring-white/90 hover:bg-white dark:bg-white/5 dark:ring-white/10"
                    }`}
                  >
                    <Avatar name={e.name} path={e.avatar_path} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#0B3445] dark:text-white">{e.name}</p>
                      <p className="truncate text-xs text-[#0B3445]/60 dark:text-slate-400">
                        {e.headline || e.position || "—"}
                      </p>
                    </div>
                    {on && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B3445]">
                        <Check size={12} strokeWidth={3.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Période */}
        <div>
          <SectionTitle>Période et disponibilité</SectionTitle>
          <div className="space-y-4 rounded-2xl border border-[#0B3445]/10 bg-[#F2F7FA]/80 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Début">
                <input type="date" value={form.start_at} onChange={(e) => set("start_at", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Fin">
                <input type="date" min={form.start_at} value={form.end_at} onChange={(e) => set("end_at", e.target.value)} className={inputCls} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <label className="text-xs font-bold text-[#0B3445] dark:text-slate-200">Charge de travail</label>
                  <span className="text-lg font-extrabold text-[#0F9691] dark:text-[#5EE0DA]">{form.workload_percent}%</span>
                </div>
                <input
                  type="range" min={10} max={100} step={5}
                  value={form.workload_percent}
                  onChange={(e) => set("workload_percent", e.target.value)}
                  className="w-full accent-[#16B8B1]"
                />
              </div>
              <Field label="Réponse attendue avant le">
                <input type="date" value={form.expires_at} onChange={(e) => set("expires_at", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </div>
        </div>

        {/* Message */}
        <div>
          <SectionTitle>Message</SectionTitle>
          <div className="space-y-4">
            <Field label="Message d'accompagnement" required>
              <textarea
                rows={4}
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
                className={inputCls}
                placeholder="Présentez ce profil et expliquez en quoi il répond à leur besoin..."
              />
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#0B3445]/[0.06] dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${messageOk ? "bg-[#16B8B1]" : "bg-amber-400"}`}
                  style={{ width: `${Math.min(messageLen / 20, 1) * 100}%` }}
                />
              </div>
              <p className={`mt-1.5 text-[11px] ${messageOk ? "text-[#0F9691] dark:text-[#5EE0DA]" : "text-[#0B3445]/45"}`}>
                {messageOk ? "Message suffisamment détaillé." : `${messageLen}/20 caractères minimum`}
              </p>
            </Field>

            <Field label="Conditions (optionnel)">
              <textarea
                rows={2}
                value={form.conditions}
                onChange={(e) => set("conditions", e.target.value)}
                className={inputCls}
                placeholder="Facturation, matériel, avantages..."
              />
            </Field>
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}