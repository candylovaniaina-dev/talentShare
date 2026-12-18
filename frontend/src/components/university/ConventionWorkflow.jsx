/* Emplacement : src/components/university/ConventionWorkflow.jsx
 * Onglet « Clauses et signature » de /conventions/:id.
 * Composant contrôlé : la page charge GET /conventions/:id/workflow et passe le résultat en `wf`.
 * Actions : PUT /terms (clauses) · POST /submit (verrouille) · POST /sign (signature avec accept=true).
 * Props : id, wf, notify(message, "success"|"error"), onChanged()
 */
import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle, Clock3, Loader2, Lock, PenLine, Send } from "lucide-react";
import api from "../../services/api";
import { cx, errText, fmt } from "./uniShared";

/* ---------- Typographie renforcée (alignée sur le design system) ---------- */
const FIELD =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] font-bold text-[#0B2235] placeholder:font-medium placeholder:text-slate-400 outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 disabled:bg-slate-50 disabled:font-semibold dark:border-white/10 dark:bg-transparent dark:text-white";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-[13px] font-extrabold text-[#0B2235] shadow-[0_5px_15px_-7px_rgba(22,184,177,.65)] transition hover:bg-[#1ACBC3] active:scale-95 disabled:opacity-50";

const GHOST =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-bold text-[#16324F] transition hover:border-[#16B8B1] hover:bg-[#F1FBFA] dark:border-white/10 dark:bg-transparent dark:text-slate-200";

const LABEL =
  "mb-1.5 block text-[12.5px] font-extrabold tracking-tight text-[#16324F] dark:text-slate-100";

const PARTY = { university: "l'université", company: "l'entreprise", student: "l'étudiant" };
const PARTIES = ["university", "company", "student"];
const PERIODS = [["none", "Aucune"], ["hour", "Par heure"], ["month", "Par mois"], ["total", "Au total"]];

/* [clé, libellé, type, obligatoire] — les clés autorisées viennent de wf.editable_keys */
const GROUPS = [
  ["Missions et objectifs", [
    ["missions", "Missions confiées", "textarea", true],
    ["learning_objectives", "Objectifs pédagogiques", "textarea"],
  ]],
  ["Lieu et temps de travail", [
    ["workplace", "Lieu de travail", "text", true],
    ["weekly_hours", "Heures par semaine (1 à 48)", "number", true],
    ["schedule", "Horaires", "text"],
    ["leave_days", "Jours de congés (0 à 60)", "number"],
  ]],
  ["Gratification", [
    ["gratification_amount", "Montant", "number"],
    ["gratification_currency", "Devise (3 lettres, ex. MGA)", "text"],
    ["gratification_period", "Période", "select"],
  ]],
  ["Tuteur en entreprise", [
    ["company_tutor", "Nom", "text", true],
    ["company_tutor_function", "Fonction", "text"],
    ["company_tutor_email", "Email", "email"],
    ["company_tutor_phone", "Téléphone", "text"],
  ]],
  ["Tuteur académique", [
    ["academic_tutor", "Nom", "text", true],
    ["academic_tutor_email", "Email", "email"],
    ["academic_tutor_phone", "Téléphone", "text"],
  ]],
  ["Assurance et confidentialité", [
    ["insurance_company", "Compagnie d'assurance", "text", true],
    ["insurance_policy", "N° de police", "text"],
    ["confidentiality", "Inclure une clause de confidentialité", "checkbox"],
  ]],
];

const initForm = (wf) => {
  const f = {};
  (wf.editable ? wf.editable_keys || [] : []).forEach((k) => {
    const v = wf.terms?.[k];
    f[k] = k === "confidentiality" ? !!v : v ?? "";
  });
  return f;
};

export default function ConventionWorkflow({ id, wf, notify = () => {}, onChanged }) {
  const [form, setForm] = useState(() => initForm(wf));
  const [busy, setBusy] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [accept, setAccept] = useState(false);

  // Après chaque rechargement du serveur, on repart des données enregistrées.
  useEffect(() => { setForm(initForm(wf)); }, [wf]);

  const keys = wf.editable ? wf.editable_keys || [] : [];
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initForm(wf)), [form, wf]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const missing = wf.missing || [];
  const sigOf = (p) => (wf.signatures || []).find((s) => s.party === p);

  const payload = () => {
    const out = {};
    keys.forEach((k) => {
      let v = form[k];
      if (k === "confidentiality") v = !!v;
      else if (v === "" || v === undefined) v = null;
      else if (k === "gratification_currency") v = String(v).toUpperCase();
      out[k] = v;
    });
    return out;
  };

  const save = async () => {
    setBusy("save");
    try {
      await api.put(`/conventions/${id}/terms`, payload());
      notify("Clauses enregistrées", "success");
      onChanged?.();
    } catch (e) { notify(errText(e), "error"); }
    finally { setBusy(""); }
  };

  const submit = async () => {
    setBusy("submit");
    try {
      if (dirty) await api.put(`/conventions/${id}/terms`, payload()); // on enregistre d'abord
      await api.post(`/conventions/${id}/submit`);
      setConfirmSubmit(false);
      notify("Convention soumise à signature", "success");
      onChanged?.();
    } catch (e) { notify(errText(e), "error"); onChanged?.(); }
    finally { setBusy(""); }
  };

  const sign = async () => {
    setBusy("sign");
    try {
      const { data } = await api.post(`/conventions/${id}/sign`, { accept: true });
      setAccept(false);
      notify(data?.fully_signed ? "Convention signée par les 3 parties" : "Signature enregistrée", "success");
      onChanged?.();
    } catch (e) { notify(errText(e), "error"); }
    finally { setBusy(""); }
  };

  const renderField = ([k, label, type, req]) => {
    if (!keys.includes(k)) return null;
    const wide = type === "textarea" || type === "checkbox";

    if (type === "checkbox") {
      return (
        <label
          key={k}
          className="flex cursor-pointer items-center gap-2.5 text-[13px] font-bold text-[#16324F] sm:col-span-2 dark:text-slate-100"
        >
          <input
            type="checkbox"
            checked={!!form[k]}
            onChange={(e) => set(k, e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#16B8B1]"
          />
          {label}
        </label>
      );
    }

    return (
      <label key={k} className={cx("block", wide && "sm:col-span-2")}>
        <span className={LABEL}>
          {label}
          {req && <span className="ml-0.5 text-rose-500">*</span>}
        </span>

        {type === "textarea" ? (
          <textarea
            rows={4}
            value={form[k]}
            onChange={(e) => set(k, e.target.value)}
            className={cx(FIELD, "resize-y leading-6")}
          />
        ) : type === "select" ? (
          <select
            value={form[k] || "none"}
            onChange={(e) => set(k, e.target.value)}
            className={FIELD}
          >
            {PERIODS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={form[k]}
            onChange={(e) => set(k, e.target.value)}
            className={FIELD}
            {...(k === "weekly_hours" ? { min: 1, max: 48 } : {})}
            {...(k === "leave_days" ? { min: 0, max: 60 } : {})}
            {...(k === "gratification_currency" ? { maxLength: 3 } : {})}
          />
        )}
      </label>
    );
  };

  return (
    <div className="cv-rise space-y-6 p-4 sm:p-6">
      {/* ---------- 1. Clauses ---------- */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-extrabold tracking-tight text-[#0B2235] dark:text-white">
              Clauses de la convention
            </h2>
            <p className="mt-1 text-[12.5px] font-semibold text-[#71869A] dark:text-slate-400">
              {wf.editable
                ? "Renseignez les clauses que vous pouvez modifier. Les autres parties complètent les leurs."
                : wf.status === "draft"
                  ? "Les clauses sont en cours de rédaction par les parties autorisées."
                  : "Le texte est verrouillé depuis la soumission à signature."}
            </p>
          </div>
          <span
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold",
              wf.editable
                ? "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300"
            )}
          >
            {wf.editable ? <PenLine size={12} /> : <Lock size={12} />}
            {wf.editable ? "Modifiable" : "Verrouillé"}
          </span>
        </div>

        {wf.editable && (
          <div className="space-y-5">
            {GROUPS.map(([title, fields]) => {
              if (!fields.some(([k]) => keys.includes(k))) return null;
              return (
                <fieldset
                  key={title}
                  className="rounded-2xl border border-slate-200 p-4 dark:border-white/10"
                >
                  <legend className="px-2 text-[12.5px] font-extrabold uppercase tracking-wide text-[#0F9691] dark:text-[#16B8B1]">
                    {title}
                  </legend>
                  <div className="mt-1 grid gap-4 sm:grid-cols-2">
                    {fields.map(renderField)}
                  </div>
                </fieldset>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12px] font-bold text-slate-500 dark:text-slate-400">
                {dirty ? "Modifications non enregistrées" : "Tout est enregistré"}
              </span>
              <button
                type="button"
                onClick={save}
                disabled={!dirty || !!busy}
                className={BTN}
              >
                {busy === "save" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CheckCircle size={14} />
                )}
                Enregistrer les clauses
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ---------- 2. Soumission (université) ---------- */}
      {wf.can_submit && (
        <section className="rounded-2xl border border-teal-100 bg-teal-50/70 p-4 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10">
          <h3 className="text-[14px] font-extrabold tracking-tight text-[#0B2235] dark:text-white">
            Soumettre à signature
          </h3>
          <p className="mt-1 text-[12.5px] font-semibold text-[#36536B] dark:text-slate-300">
            Une fois soumise, la convention est verrouillée et les trois parties peuvent signer.
          </p>

          {missing.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12.5px] font-bold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
              Champs manquants : {missing.join(", ")}.
              {dirty && " (Enregistrez vos modifications pour mettre cette liste à jour.)"}
            </div>
          )}

          {!confirmSubmit ? (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              disabled={!!busy}
              className={cx(BTN, "mt-3")}
            >
              <Send size={14} />
              Soumettre à signature
            </button>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-bold text-[#16324F] dark:text-slate-200">
                Confirmer ? Le texte ne sera plus modifiable.
              </span>
              <button type="button" onClick={submit} disabled={!!busy} className={BTN}>
                {busy === "submit" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Oui, soumettre
              </button>
              <button type="button" onClick={() => setConfirmSubmit(false)} className={GHOST}>
                Annuler
              </button>
            </div>
          )}
        </section>
      )}

      {/* ---------- 3. Signatures ---------- */}
      {wf.status !== "draft" && (
        <section>
          <h2 className="text-[16px] font-extrabold tracking-tight text-[#0B2235] dark:text-white">
            Signatures
          </h2>
          <ul className="mt-3 space-y-2">
            {PARTIES.map((p) => {
              const s = sigOf(p);
              return (
                <li
                  key={p}
                  className={cx(
                    "flex items-center gap-3 rounded-xl border p-3.5",
                    s?.signed_at
                      ? "border-[#16B8B1]/40 bg-teal-50/60 dark:bg-[#16B8B1]/10"
                      : "border-slate-200 dark:border-white/10"
                  )}
                >
                  <span
                    className={cx(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full",
                      s?.signed_at
                        ? "bg-[#16B8B1] text-white"
                        : "bg-slate-100 text-slate-400 dark:bg-white/10"
                    )}
                  >
                    {s?.signed_at ? <CheckCircle size={16} /> : <Clock3 size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-extrabold capitalize text-[#0B2235] dark:text-white">
                      {PARTY[p]}
                    </p>
                    <p className="truncate text-[12px] font-semibold text-[#71869A] dark:text-slate-400">
                      {s?.signed_at
                        ? `Signé par ${s.signer || "—"} le ${fmt(s.signed_at)}`
                        : "En attente de signature"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {wf.can_sign && (
            <div className="mt-4 rounded-2xl border border-slate-200 p-4 dark:border-white/10">
              <p className="text-[14px] font-extrabold text-[#0B2235] dark:text-white">
                Signer en tant que {PARTY[wf.party]}
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[12.5px] font-bold text-[#36536B] dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={accept}
                  onChange={(e) => setAccept(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#16B8B1]"
                />
                Je certifie avoir lu et approuvé la convention (onglet « Convention »).
              </label>
              <button
                type="button"
                onClick={sign}
                disabled={!accept || !!busy}
                className={cx(BTN, "mt-3")}
              >
                {busy === "sign" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <PenLine size={14} />
                )}
                Signer la convention
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}