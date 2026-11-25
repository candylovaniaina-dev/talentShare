/* Emplacement : src/pages/CreateResourceRequest.jsx (modale « Publier un besoin »)
 * Refonte design uniquement : mêmes champs, mêmes validations, même payload, mêmes appels API.
 * Police : Plus Jakarta Sans · Palette : #0B2235 / #163650 / #16B8B1 / #3478E8
 * Messages : succès en plein écran, erreurs en modale (plus de toast). */

import React, { useEffect, useState } from "react";
import {
  X, Send, Save, User, Building2, Calendar, AlertCircle,
  Plus, MapPin, Wallet, Zap, Loader2,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { notify as showToast } from "../components/ui/Feedback";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.rq-root,.rq-root *{font-family:'Plus Jakarta Sans',sans-serif}
@keyframes rqFade{from{opacity:0}to{opacity:1}}
@keyframes rqPop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
.rq-fade{animation:rqFade .2s ease both}
.rq-pop{animation:rqPop .28s cubic-bezier(.2,.8,.2,1) both}
.rq-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:999px;background:#e2e8f0;outline:none}
.rq-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;border-radius:50%;background:#16B8B1;border:3px solid #fff;box-shadow:0 1px 4px rgba(11,34,53,.3);cursor:pointer}
.rq-range::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#16B8B1;border:3px solid #fff;box-shadow:0 1px 4px rgba(11,34,53,.3);cursor:pointer}
@media (prefers-reduced-motion:reduce){.rq-fade,.rq-pop{animation:none!important}}
`;

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-2 focus:ring-[#16B8B1]/20 dark:border-white/10 dark:bg-[#0A1230] dark:text-white";

const labelCls = "mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400";

export default function CreateResourceRequestModal({ onClose, onSuccess }) {
  const { user } = useAuth();
  const [myCompany, setMyCompany] = useState(null);
  const [loadingCompany, setLoadingCompany] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const isTalent = user?.role === "student" || user?.role === "employee";
  const isCompany = user?.role === "company";

  const [form, setForm] = useState({
    company_id: "",
    title: "",
    description: "",
    start_at: "",
    end_at: "",
    workload_percent: 100,
    remote: false,
    country: "",
    city: "",
    budget_min: "",
    budget_max: "",
    urgency: "normal",
    skills: [],
  });
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => {
    if (isCompany) {
      api.get("/companies/me")
        .then((res) => {
          setMyCompany(res.data);
          if (res.data?.id) setForm((f) => ({ ...f, company_id: res.data.id }));
        })
        .catch(() => setMyCompany(null))
        .finally(() => setLoadingCompany(false));
    } else {
      setLoadingCompany(false);
    }
  }, [isCompany]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const addSkill = () => {
    if (!newSkill.trim()) return;
    setForm({
      ...form,
      skills: [...form.skills, { name: newSkill.trim(), min_level: "intermediate" }],
    });
    setNewSkill("");
  };

  const removeSkill = (i) => {
    setForm({ ...form, skills: form.skills.filter((_, idx) => idx !== i) });
  };

  const submit = async (status) => {
    setError(null);

    if (isCompany && !form.company_id) {
      setError("Vous devez d'abord créer votre entreprise.");
      return;
    }
    if (!form.title || !form.description || !form.start_at || !form.end_at) {
      setError("Veuillez remplir tous les champs obligatoires (*).");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        company_id: isCompany ? form.company_id : null,
        title: form.title,
        description: form.description,
        start_at: form.start_at,
        end_at: form.end_at,
        workload_percent: Number(form.workload_percent) || 100,
        remote: form.remote,
        country: form.country || null,
        city: form.city || null,
        budget_min: form.budget_min ? Number(form.budget_min) : null,
        budget_max: form.budget_max ? Number(form.budget_max) : null,
        urgency: form.urgency,
        status,
        skills: form.skills,
      };

      const res = await api.post("/resource-requests", payload);
      showToast(
        status === "draft" ? "Brouillon enregistré" : "Besoin publié",
        "success"
      );
      onSuccess?.(res.data);
    } catch (err) {
      const msg = err.response?.data?.message;
      const errors = err.response?.data?.errors;
      setError(msg || (errors ? Object.values(errors).flat().join(" · ") : "Erreur"));
    } finally {
      setSubmitting(false);
    }
  };

  const blocked = submitting || loadingCompany || (isCompany && !myCompany);

  return (
    <div
      className="rq-root rq-fade fixed inset-0 z-50 flex items-center justify-center bg-[#0B2235]/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <style>{STYLES}</style>

      <div
        role="dialog"
        aria-modal="true"
        className="rq-pop flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ============ HEADER ============ */}
        <div className="relative flex items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#0B2235] to-[#163650] px-6 py-5">
          <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-2xl" />
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#16B8B1]">
            {isTalent ? <User size={19} /> : <Building2 size={19} />}
          </span>
          <div className="relative min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[#16B8B1]">Publier un besoin</p>
            <h2 className="mt-0.5 truncate text-lg font-bold tracking-tight text-white">
              {isTalent ? "Décrivez votre recherche" : "Décrivez votre besoin"}
            </h2>
            <p className="mt-0.5 truncate text-[11px] font-medium text-white/70">
              Publié en tant que{" "}
              <span className="font-semibold text-white">
                {isTalent ? user?.name : (myCompany?.name || "…")}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"
          >
            <X size={17} />
          </button>
        </div>

        {/* ============ BODY ============ */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">

          {loadingCompany && isCompany ? (
            <div className="flex justify-center py-6">
              <Loader2 className="animate-spin text-[#16B8B1]" size={24} />
            </div>
          ) : (
            <>
              {isCompany && !myCompany && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Vous devez créer votre entreprise d'abord.{" "}
                    <a href="/company" className="font-bold underline">Créer mon entreprise</a>
                  </span>
                </div>
              )}

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" /> {error}
                </div>
              )}

              {/* Titre */}
              <div>
                <label className={labelCls}>Titre *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={
                    isTalent
                      ? "Ex : Recherche stage développeur web"
                      : "Ex : Recherche développeur React senior"
                  }
                  className={inputCls}
                />
              </div>

              {/* Description */}
              <div>
                <label className={labelCls}>Description *</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Décrivez votre besoin en détail..."
                  className={`${inputCls} resize-none leading-6`}
                />
                <p className="mt-1 text-right text-[10px] font-medium tabular-nums text-slate-400">{form.description.length} caractères</p>
              </div>

              {/* Compétences */}
              <div>
                <label className={labelCls}>Compétences recherchées</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                    placeholder="Ex : React, Node.js..."
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    aria-label="Ajouter la compétence"
                    className="flex w-11 items-center justify-center rounded-xl bg-[#0B2235] text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235]"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {form.skills.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {form.skills.map((s, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#16B8B1]/30 bg-[#16B8B1]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0F9691] dark:text-[#16B8B1]"
                      >
                        {s.name}
                        <button
                          type="button"
                          onClick={() => removeSkill(i)}
                          aria-label={`Retirer ${s.name}`}
                          className="text-[#0F9691]/60 hover:text-rose-500"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Période */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}><Calendar size={12} className="text-[#16B8B1]" /> Début *</label>
                  <input
                    type="date"
                    value={form.start_at}
                    onChange={(e) => setForm({ ...form, start_at: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}><Calendar size={12} className="text-[#16B8B1]" /> Fin *</label>
                  <input
                    type="date"
                    min={form.start_at}
                    value={form.end_at}
                    onChange={(e) => setForm({ ...form, end_at: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Lieu */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}><MapPin size={12} className="text-[#16B8B1]" /> Pays</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="France, Madagascar..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}><MapPin size={12} className="text-[#16B8B1]" /> Ville</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Paris, Antananarivo..."
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Budget */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}><Wallet size={12} className="text-[#16B8B1]" /> Budget min (€/jour)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget_min}
                    onChange={(e) => setForm({ ...form, budget_min: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}><Wallet size={12} className="text-[#16B8B1]" /> Budget max (€/jour)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget_max}
                    onChange={(e) => setForm({ ...form, budget_max: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Charge + Urgence */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Charge</label>
                    <span className="rounded-md bg-[#16B8B1]/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#0F9691] dark:text-[#16B8B1]">{form.workload_percent}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="10"
                    value={form.workload_percent}
                    onChange={(e) => setForm({ ...form, workload_percent: Number(e.target.value) })}
                    className="rq-range mt-3 w-full"
                  />
                </div>
                <div>
                  <label className={labelCls}><Zap size={12} className="text-[#16B8B1]" /> Urgence</label>
                  <select
                    value={form.urgency}
                    onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                    className={inputCls}
                  >
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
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
            </>
          )}
        </div>

        {/* ============ FOOTER ============ */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5 dark:border-white/5 dark:bg-white/5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5"
          >
            Annuler
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => submit("draft")}
              disabled={blocked}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] disabled:opacity-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300"
            >
              <Save size={14} /> Brouillon
            </button>
            <button
              type="button"
              onClick={() => submit("published")}
              disabled={blocked}
              className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2 text-xs font-bold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Publication...
                </>
              ) : (
                <>
                  <Send size={14} /> Publier
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}