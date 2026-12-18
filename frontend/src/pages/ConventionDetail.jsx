/* Emplacement : src/pages/ConventionDetail.jsx
 * Route : /conventions/:id (ProtectedRoute). Même page pour l'université, l'entreprise et l'étudiant.
 * Cycle : Brouillon (clauses) -> À signer (texte verrouillé) -> Signée (3 signatures) -> Collaboration démarrée.
 * Sources de données :
 *   GET /conventions/:id            -> convention, parties, documents, droits (can_start, can_upload)
 *   GET /conventions/:id/workflow   -> clauses (terms), signatures, champs manquants
 *   GET /conventions/:id/pdf        -> PDF (vérifier le chemin dans routes/api.php)
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle, ArrowLeft, Building2, CalendarDays, CheckCircle, Clock3, Download, FileText, FileUp, Flag,
  FolderOpen, GraduationCap, Loader2, Play, RefreshCw, ShieldCheck, Trash2, Upload, UserRound, X,
} from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import ConventionWorkflow from "../components/university/ConventionWorkflow";
import { useUniConfirm, UniDone } from "../components/university/UniConfirm";
import { CONV_STATUS, Photo, cx, errText, fmt } from "../components/university/uniShared";

/* ---------- Constantes ---------- */
const LAW = "droit malgache";
const TYPE_LABEL = { internship: "Convention de stage", alternance: "Convention d'alternance", tripartite: "Convention tripartite", other: "Convention" };
const DOC_TYPES = { contract: "Contrat", agreement: "Convention", attachment: "Pièce jointe", other: "Autre" };
const DOC_TONE = {
  contract: "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/10 dark:text-blue-300",
  agreement: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  attachment: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  other: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
};
const PARTY_LABEL = { university: "L'Université", company: "L'Entreprise", student: "L'Étudiant" };
const PERIOD = { hour: "par heure", month: "par mois", total: "au total" };
const STEPS = ["Rédaction des clauses", "Signature des 3 parties", "Convention signée", "Collaboration en cours"];
const TABS = [["convention", "Convention"], ["signature", "Clauses et signature"], ["documents", "Documents"], ["history", "Historique"]];

const card = "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(11,34,53,0.04)] dark:border-white/10 dark:bg-[#131E47]";
const fieldCls = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[13.5px] font-bold text-[#0B2235] outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.cv-root,.cv-root *{font-family:'Plus Jakarta Sans',sans-serif}
.cv-root .cv-paper,.cv-root .cv-paper .font-serif{font-family:Georgia,'Times New Roman',serif}
@keyframes cvFade{from{opacity:0}to{opacity:1}}
@keyframes cvPop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
@keyframes cvRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes cvRing{0%{transform:scale(.7);opacity:.9}100%{transform:scale(1.5);opacity:0}}
@keyframes cvCheck{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.cv-fade{animation:cvFade .2s ease both}
.cv-pop{animation:cvPop .28s cubic-bezier(.2,.8,.2,1) both}
.cv-rise{animation:cvRise .35s ease both}
.cv-ring{animation:cvRing 1.6s ease-out infinite}
.cv-check{stroke-dasharray:30;stroke-dashoffset:30;animation:cvCheck .5s .25s ease forwards}
@media (prefers-reduced-motion:reduce){.cv-fade,.cv-pop,.cv-rise,.cv-ring{animation:none!important}.cv-check{animation:none!important;stroke-dashoffset:0}}
`;

/* ---------- Helpers ---------- */
const size = (b) => (b < 1024 ? `${b} o` : b < 1048576 ? `${Math.round(b / 1024)} Ko` : `${(b / 1048576).toFixed(1)} Mo`);
const blank = (v) => v === null || v === undefined || String(v).trim() === "";

// Message d'erreur lisible, avec le code HTTP pour faciliter le diagnostic.
const netErr = (e) => {
  if (e?.code === "ECONNABORTED") return "Le serveur met trop de temps à répondre. Réessayez dans un instant.";
  const status = e?.response?.status;
  return `${errText(e)}${status ? ` (code ${status})` : ""}`;
};

// Durée entre deux dates (inclusives).
function span(a, b) {
  if (!a || !b) return null;
  const d = Math.round((new Date(b) - new Date(a)) / 86400000) + 1;
  if (!(d > 0)) return null;
  const m = Math.round(d / 30.44);
  return { days: d, label: m >= 1 ? `${m} mois (${d} jours)` : `${d} jours` };
}

function gratifLabel(t) {
  const amt = Number(t.gratification_amount);
  if (blank(t.gratification_amount) || !amt || t.gratification_period === "none") return null;
  return `${amt.toLocaleString("fr-FR")} ${t.gratification_currency || "MGA"} ${PERIOD[t.gratification_period] || ""}`.trim();
}

/* ---------- Petits composants du document ---------- */
const Todo = () => (
  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[11.5px] font-extrabold not-italic text-amber-800">
    à compléter
  </span>
);

function V({ v, soft, suffix = "" }) {
  if (blank(v)) return soft ? <span className="italic text-slate-400">non précisé</span> : <Todo />;
  return <strong className="font-bold text-[#0B2235]">{v}{suffix}</strong>;
}

function Art({ n, title, children }) {
  return (
    <section className="mt-6">
      <h3 className="text-[14px] font-extrabold uppercase tracking-wide text-[#0B2235]">
        Article {n} <span className="mx-1 text-[#16B8B1]">—</span> {title}
      </h3>
      <div className="mt-2 space-y-2 text-justify">{children}</div>
    </section>
  );
}

function Tutor({ role, name, fn, email, phone }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 font-sans">
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F9691]">{role}</p>
      <p className="mt-1 text-[13.5px] font-extrabold text-[#0B2235]">{blank(name) ? <Todo /> : name}</p>
      {fn && <p className="text-[12.5px] font-bold text-slate-500">{fn}</p>}
      <p className="mt-1 text-[12.5px] font-semibold text-slate-500">
        {[email, phone].filter(Boolean).join(" · ") || "Coordonnées non précisées"}
      </p>
    </div>
  );
}

/* ---------- Retours : succès plein écran / erreur en modale ---------- */
function NoticeLayer({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    let t;
    if (notice.type === "success") t = setTimeout(onClose, 2800);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(t); };
  }, [notice, onClose]);

  if (!notice) return null;

  if (notice.type === "success") {
    return createPortal(
      <div role="status" aria-live="polite" className="cv-root cv-fade fixed inset-0 z-[10010] flex items-center justify-center bg-[#0B2235]/95 p-6 backdrop-blur-md" onClick={onClose}>
        <div className="cv-pop flex w-full max-w-md flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span className="cv-ring absolute inset-0 rounded-full bg-[#16B8B1]/25" />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B2235]">
              <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path className="cv-check" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </div>
          <h2 className="mt-8 text-2xl font-extrabold tracking-tight text-white">{notice.message}</h2>
          <button type="button" onClick={onClose} className="mt-9 inline-flex h-11 min-w-[180px] items-center justify-center rounded-xl bg-[#16B8B1] px-6 text-[13.5px] font-extrabold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95">
            Continuer
          </button>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="cv-root cv-fade fixed inset-0 z-[10010] flex items-center justify-center bg-[#0B2235]/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="cv-pop w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col items-center px-6 pb-2 pt-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10">
            <AlertCircle size={26} />
          </span>
          <h3 className="mt-4 text-[16px] font-extrabold text-[#0B2235] dark:text-white">Action impossible</h3>
          <p className="mt-2 text-[13px] font-semibold leading-6 text-slate-500 dark:text-slate-400">{notice.message}</p>
        </div>
        <div className="flex justify-center px-6 pb-6 pt-5">
          <button type="button" onClick={onClose} className="h-10 min-w-[140px] rounded-xl bg-[#0B2235] px-5 text-[13px] font-extrabold text-white transition hover:bg-[#163650] active:scale-95 dark:bg-[#16B8B1] dark:text-[#0B2235]">
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Party({ icon: Icon, label, name, sub, src, round, done }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {src !== undefined
        ? <Photo src={src} name={name} size={40} round={round || "rounded-xl"} />
        : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/10"><Icon size={17} /></span>}
      <div className="min-w-0">
        <p className="text-[11.5px] font-extrabold text-[#0F9691] dark:text-[#16B8B1]">{label}</p>
        <p className="truncate text-[13px] font-extrabold text-[#0B2235] dark:text-white">{name || "—"}</p>
        {sub && <p className="truncate text-[11.5px] font-semibold text-slate-400">{sub}</p>}
      </div>
      {done !== undefined && (
        <span title={done ? "Signé" : "Signature en attente"} className={cx("ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-full", done ? "bg-[#16B8B1] text-white" : "bg-slate-100 text-slate-400 dark:bg-white/10")}>
          {done ? <CheckCircle size={14} /> : <Clock3 size={14} />}
        </span>
      )}
    </div>
  );
}

/* ---------- Panneau d'erreur de chargement des clauses ---------- */
function WorkflowError({ message, onRetry, busy }) {
  return (
    <div className="cv-rise p-6">
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-500/20 dark:bg-rose-500/10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-rose-500 dark:bg-rose-500/10"><AlertCircle size={24} /></span>
        <h3 className="mt-3 text-[16px] font-extrabold text-[#0B2235] dark:text-white">Impossible de charger les clauses</h3>
        <p className="mt-1.5 text-[13px] font-semibold leading-6 text-slate-600 dark:text-slate-300">{message}</p>
        <p className="mt-1 text-[11.5px] font-bold text-slate-400">Requête : GET /conventions/{"{id}"}/workflow</p>
        <button type="button" onClick={onRetry} disabled={busy} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B2235] px-5 py-2.5 text-[13px] font-extrabold text-white transition hover:bg-[#163650] active:scale-95 disabled:opacity-60 dark:bg-[#16B8B1] dark:text-[#0B2235]">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}Réessayer
        </button>
      </div>
    </div>
  );
}

/* ---------- La convention rédigée ---------- */
function ConventionPaper({ data, wf, wfErr, reference, onRetry, retrying }) {
  const c = data.convention;
  const t = wf?.terms || {};
  const draft = c.status === "draft";
  const kind = c.type === "alternance" ? "alternance" : "stage";
  const dur = span(c.start_date, c.end_date);
  const g = gratifLabel(t);
  const gratifSet = !blank(t.gratification_period) || !blank(t.gratification_amount);
  const sigOf = (p) => (wf?.signatures || []).find((s) => s.party === p);
  const status = c.status === "signed"
    ? ["SIGNÉE", "border-teal-600 text-teal-700"]
    : c.status === "to_sign"
      ? ["EN ATTENTE DE SIGNATURE", "border-amber-600 text-amber-700"]
      : ["BROUILLON", "border-slate-400 text-slate-500"];

  const signBlocks = [
    ["university", "Pour l'Université", data.university?.name],
    ["company", "Pour l'Entreprise", data.company?.name],
    ["student", "L'Étudiant", data.student?.name],
  ];

  return (
    <div className="cv-rise bg-slate-100/70 p-3 sm:p-6 dark:bg-[#0A1230]">
      <article className="cv-paper mx-auto max-w-[860px] rounded-lg border border-slate-200 bg-white px-5 py-8 text-[13.5px] font-medium leading-7 text-slate-800 shadow-[0_10px_30px_-18px_rgba(11,34,53,0.35)] sm:px-12 sm:py-12">
        {/* En-tête : logos + titre */}
        <header className="border-b-2 border-[#0B2235] pb-6">
          <div className="flex items-center justify-between gap-4 font-sans">
            <Photo src={data.university?.logo_url} name={data.university?.name} size={60} round="rounded-xl" />
            <span className={cx("rounded border-2 px-3 py-1 text-[11px] font-extrabold tracking-[0.18em]", status[1])}>
              {status[0]}
            </span>
            <Photo src={data.company?.logo_url} name={data.company?.name} size={60} round="rounded-xl" />
          </div>
          <div className="mt-6 text-center">
            <p className="font-sans text-[11.5px] font-extrabold uppercase tracking-[0.3em] text-[#0F9691]">{data.university?.name}</p>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-wide text-[#0B2235] sm:text-[28px]">
              Convention de {kind}
            </h2>
            <p className="mt-1 text-[15px] font-bold uppercase tracking-[0.25em] text-slate-500">tripartite</p>
            <p className="mt-4 font-sans text-[12px] font-bold text-slate-400">
              Référence {reference} · Établie le {fmt(c.created_at)}
            </p>
          </div>
        </header>

        {/* Parties */}
        <section className="mt-7">
          <h3 className="text-[14px] font-extrabold uppercase tracking-wide text-[#0B2235]">Entre les soussignés</h3>
          <div className="mt-3 space-y-3">
            {[
              ["1", "L'établissement d'enseignement", data.university?.name, [data.university?.city, data.university?.address].filter(Boolean).join(" · "), "« l'Université »"],
              ["2", "L'entreprise d'accueil", data.company?.name, [data.company?.sector, data.company?.city, data.company?.address].filter(Boolean).join(" · "), "« l'Entreprise »"],
              ["3", "Le stagiaire", data.student?.name, [data.student?.program && `étudiant(e) en ${data.student.program}`, data.student?.level, data.university?.name && `inscrit(e) à ${data.university.name}`].filter(Boolean).join(" · "), "« l'Étudiant »"],
            ].map(([n, role, name, sub, alias]) => (
              <div key={n} className="flex gap-3 rounded-lg border-l-4 border-[#16B8B1] bg-slate-50/70 px-4 py-3">
                <span className="font-sans text-[12.5px] font-extrabold text-[#0F9691]">{n}.</span>
                <div className="min-w-0">
                  <p className="font-sans text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{role}</p>
                  <p className="text-[15px] font-extrabold text-[#0B2235]">{name || "—"}</p>
                  {sub && <p className="text-[13px] font-semibold text-slate-500">{sub}</p>}
                  <p className="text-[12.5px] italic text-slate-400">Ci-après désigné {alias}.</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 font-extrabold uppercase tracking-wide text-[#0B2235]">Il a été convenu ce qui suit :</p>
        </section>

        {/* Chargement / erreur des clauses */}
        {!wf && !wfErr && (
          <div className="mt-8 flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 py-10 font-sans text-[13px] font-bold text-slate-500">
            <Loader2 size={16} className="animate-spin text-[#16B8B1]" />Chargement des clauses…
          </div>
        )}
        {wfErr && (
          <div className="mt-8 rounded-lg border border-rose-200 bg-rose-50 p-5 text-center font-sans">
            <p className="text-[13.5px] font-extrabold text-rose-700">Les clauses n'ont pas pu être chargées</p>
            <p className="mt-1 text-[12.5px] font-semibold text-rose-600">{wfErr}</p>
            <button type="button" onClick={onRetry} disabled={retrying} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0B2235] px-4 py-2 text-[12.5px] font-extrabold text-white disabled:opacity-60">
              {retrying ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}Réessayer
            </button>
          </div>
        )}

        {wf && (
          <>
            <Art n={1} title="Objet de la convention">
              <p>
                La présente convention organise les relations entre l'Université, l'Entreprise et l'Étudiant dans le cadre d'un {kind} effectué par l'Étudiant au sein de l'Entreprise. Ce {kind} s'inscrit dans le cursus de l'Étudiant
                {data.student?.program ? <> (<V v={data.student.program} />{data.student.level ? <>, <V v={data.student.level} /></> : null})</> : null}. Il ne constitue pas un contrat de travail.
              </p>
            </Art>

            <Art n={2} title="Durée et période">
              <p>
                Le {kind} se déroule du <V v={c.start_date && fmt(c.start_date)} /> au <V v={c.end_date && fmt(c.end_date)} />
                {dur ? <>, soit une durée de <V v={dur.label} /></> : null}. Toute prolongation ou modification de période fait l'objet d'un avenant signé par les trois parties.
              </p>
            </Art>

            <Art n={3} title="Missions et activités confiées">
              <p className="whitespace-pre-line"><V v={t.missions} /></p>
            </Art>

            <Art n={4} title="Objectifs pédagogiques">
              <p className="whitespace-pre-line"><V v={t.learning_objectives} soft /></p>
            </Art>

            <Art n={5} title="Lieu et temps de travail">
              <p>Le {kind} s'effectue à : <V v={t.workplace} />.</p>
              <p>Durée hebdomadaire : <V v={t.weekly_hours} suffix=" heures" />. Horaires : <V v={t.schedule} soft />.</p>
            </Art>

            <Art n={6} title="Gratification">
              {g
                ? <p>L'Entreprise verse à l'Étudiant une gratification de <V v={g} />.</p>
                : gratifSet || !draft ? <p>Aucune gratification n'est prévue pour ce {kind}.</p> : <p><Todo /></p>}
            </Art>

            <Art n={7} title="Encadrement et suivi">
              <div className="grid gap-3 sm:grid-cols-2">
                <Tutor role="Tuteur académique (Université)" name={t.academic_tutor} email={t.academic_tutor_email} phone={t.academic_tutor_phone} />
                <Tutor role="Tuteur en entreprise" name={t.company_tutor} fn={t.company_tutor_function} email={t.company_tutor_email} phone={t.company_tutor_phone} />
              </div>
              <p>Les tuteurs assurent conjointement le suivi pédagogique et professionnel de l'Étudiant et échangent sur son évolution.</p>
            </Art>

            <Art n={8} title="Assurance">
              <p>
                L'Étudiant est couvert pour les risques liés au {kind} par : <V v={t.insurance_company} />
                {!blank(t.insurance_policy) ? <> (police n° <V v={t.insurance_policy} />)</> : null}.
              </p>
            </Art>

            <Art n={9} title="Congés et absences">
              <p>
                Nombre de jours de congés autorisés : <V v={t.leave_days} soft suffix=" jour(s)" />. Toute absence est signalée sans délai au tuteur en entreprise et à l'Université.
              </p>
            </Art>

            <Art n={10} title="Confidentialité">
              {t.confidentiality
                ? <p>L'Étudiant s'engage à ne divulguer aucune information confidentielle de l'Entreprise, pendant le {kind} et après son terme.</p>
                : <p>Aucune clause de confidentialité particulière n'a été retenue ; l'Étudiant reste néanmoins tenu à la discrétion professionnelle.</p>}
            </Art>

            <Art n={11} title="Obligations des parties">
              <p><strong className="font-bold">L'Université</strong> assure le suivi pédagogique et évalue le {kind} selon les modalités de la formation.</p>
              <p><strong className="font-bold">L'Entreprise</strong> accueille l'Étudiant, lui confie des missions conformes à son parcours, l'encadre et respecte les règles d'hygiène et de sécurité.</p>
              <p><strong className="font-bold">L'Étudiant</strong> respecte le règlement intérieur de l'Entreprise, s'investit dans les missions confiées et rend compte à ses tuteurs.</p>
            </Art>

            <Art n={12} title="Suspension et rupture">
              <p>En cas de manquement grave d'une partie, ou de force majeure, la convention peut être suspendue ou rompue d'un commun accord, avec information écrite des deux autres parties.</p>
            </Art>

            <Art n={13} title="Droit applicable et litiges">
              <p>La présente convention est régie par le {LAW}. Les parties recherchent une solution amiable avant toute action.</p>
            </Art>

            {/* Signatures */}
            <section className="mt-9 border-t-2 border-[#0B2235] pt-6">
              <h3 className="text-[14px] font-extrabold uppercase tracking-wide text-[#0B2235]">Signatures</h3>
              <p className="mt-1 font-sans text-[12px] font-semibold text-slate-400">
                Convention établie sous forme électronique. Chaque signature est horodatée et liée à une empreinte du contenu signé. Mention : « Lu et approuvé ».
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {signBlocks.map(([p, label, name]) => {
                  const s = sigOf(p);
                  return (
                    <div key={p} className={cx("rounded-lg border p-4 text-center", s?.signed_at ? "border-[#16B8B1] bg-teal-50/50" : "border-dashed border-slate-300")}>
                      <p className="font-sans text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{label}</p>
                      <p className="mt-1 text-[13px] font-extrabold text-[#0B2235]">{name || "—"}</p>
                      <div className="my-3 flex h-12 items-center justify-center">
                        {s?.signed_at
                          ? <span className="text-[19px] font-bold italic text-[#0F9691]">{s.signer}</span>
                          : <span className="font-sans text-[12px] font-bold italic text-slate-400">En attente de signature</span>}
                      </div>
                      {s?.signed_at && (
                        <p className="font-sans text-[11px] font-extrabold text-teal-700">
                          Signé électroniquement le {fmt(s.signed_at)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
}

/* ---------- Fenêtre d'ajout de document ---------- */
function UploadModal({ id, onClose, onDone }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState("attachment");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async () => {
    if (!file) return setErr("Choisissez un fichier.");
    if (file.size > 10 * 1024 * 1024) return setErr("Le fichier dépasse 10 Mo.");
    setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("type", type); if (notes) fd.append("notes", notes);
      await api.post(`/conventions/${id}/files`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      onDone();
    } catch (e) { setErr(errText(e)); setBusy(false); }
  };

  return createPortal(
    <div className="cv-root fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <button type="button" aria-label="Fermer" onClick={onClose} className="cv-fade absolute inset-0 h-full w-full cursor-default bg-[#0B2235]/70 backdrop-blur-sm" />
      <div role="dialog" aria-modal="true" className="cv-pop relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131E47]">
        <div className="relative flex items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#0B2235] to-[#163650] px-6 py-5">
          <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#16B8B1]/25 blur-2xl" />
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#16B8B1]"><FileUp size={20} /></span>
          <div className="relative min-w-0 flex-1">
            <h3 className="text-[16.5px] font-extrabold text-white">Ajouter un document</h3>
            <p className="text-[11.5px] font-semibold text-white/75">Pièce justificative, attestation d'assurance… Visible par les parties.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"><X size={17} /></button>
        </div>
        <div className="space-y-4 p-6">
          {err && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-[13px] font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{err}</p>}
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-[#16B8B1] hover:bg-teal-50/40 dark:border-white/15 dark:bg-white/5">
            <Upload size={26} className="text-[#0F9691]" />
            <span className="text-[14px] font-extrabold text-slate-700 dark:text-slate-200">{file ? file.name : "Choisir un fichier"}</span>
            <span className="text-[12px] font-semibold text-slate-400">{file ? size(file.size) : "PDF, DOC, DOCX, JPG ou PNG · 10 Mo max"}</span>
            <input type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={(e) => { setFile(e.target.files?.[0] || null); setErr(""); }} />
          </label>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-extrabold text-[#16324F] dark:text-slate-200">Type de document</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={fieldCls}>
              {Object.entries(DOC_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-extrabold text-[#16324F] dark:text-slate-200">
              Note <span className="font-semibold text-slate-400">(facultatif)</span>
            </label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={cx(fieldCls, "resize-y")} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-white/10 dark:bg-white/5">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-200">Annuler</button>
          <button type="button" onClick={send} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-2.5 text-[13px] font-extrabold text-[#0B2235] transition hover:bg-[#1ACBC3] active:scale-95 disabled:opacity-60">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />}Ajouter
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Page ---------- */
export default function ConventionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const show = useCallback((message, type = "success") => setNotice({ message, type }), []);
  const closeNotice = useCallback(() => setNotice(null), []);
  const [confirmNode, ask] = useUniConfirm();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("convention");
  const [upload, setUpload] = useState(false);
  const [started, setStarted] = useState(false);
  const [dlId, setDlId] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  // Clauses + signatures (endpoint /workflow) : état séparé, avec erreur explicite.
  const [wf, setWf] = useState(null);
  const [wfErr, setWfErr] = useState("");
  const [wfBusy, setWfBusy] = useState(false);

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    try {
      setData((await api.get(`/conventions/${id}`, { timeout: 20000 })).data);
    } catch (e) { setData(null); show(netErr(e), "error"); }
    finally { setLoading(false); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadWf = useCallback(async () => {
    setWfBusy(true);
    try {
      const r = await api.get(`/conventions/${id}/workflow`, { timeout: 15000 });
      setWf(r.data); setWfErr("");
    } catch (e) {
      const m = netErr(e);
      setWfErr(m); show(m, "error");
    } finally { setWfBusy(false); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); loadWf(); }, [load, loadWf]);

  const reloadAll = useCallback(() => { load(true); loadWf(); }, [load, loadWf]);

  const c = data?.convention;
  const party = data?.party;
  const isUni = party === "university";
  const sigs = wf?.signatures || [];
  const signedBy = (p) => !!sigs.find((s) => s.party === p)?.signed_at;
  const backTo = isUni ? "/university/collaborations?tab=conventions" : party === "student" ? "/my-selections" : "/resource-offers/browse?tab=universities";
  const backLabel = isUni ? "Toutes les conventions" : party === "student" ? "Mes entretiens et placements" : "Ressources des universités";

  const reference = useMemo(() => {
    if (!c) return "";
    const y = new Date(c.start_date || c.created_at || Date.now()).getFullYear();
    return `CT-${y}-${String(c.id).padStart(4, "0")}`;
  }, [c]);

  const progress = useMemo(() => {
    if (!c?.start_date || !c?.end_date) return null;
    const a = new Date(c.start_date).getTime(), b = new Date(c.end_date).getTime(), n = Date.now();
    if (!(b > a)) return null;
    return {
      pct: Math.max(0, Math.min(100, Math.round(((n - a) / (b - a)) * 100))),
      left: Math.max(0, Math.ceil((b - n) / 86400000)),
      before: n < a,
      after: n > b,
    };
  }, [c]);

  const start = () => ask({
    title: "Démarrer la collaboration ?",
    text: `${data.company?.name} et ${data.student?.name} seront notifiés. La convention passera en cours.`,
    confirmLabel: "Démarrer la collaboration",
    onYes: () => api.post(`/conventions/${id}/start`).then(() => { setStarted(true); reloadAll(); }).catch((e) => show(errText(e), "error")),
  });

  const download = async (d) => {
    setDlId(d.id);
    try {
      const res = await api.get(`/conventions/${id}/files/${d.id}/download`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = d.name; document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) { show("Téléchargement impossible.", "error"); }
    finally { setDlId(null); }
  };

  // PDF officiel généré par le backend (ConventionWorkflowController@pdf)
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const res = await api.get(`/conventions/${id}/pdf`, { responseType: "blob", timeout: 60000 });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a"); a.href = url; a.download = `convention-${reference}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) { show("Le PDF n'a pas pu être généré. Réessayez dans un instant.", "error"); }
    finally { setPdfBusy(false); }
  };

  const remove = (d) => ask({
    title: "Supprimer ce document ?", text: d.name, danger: true, confirmLabel: "Supprimer",
    onYes: () => api.delete(`/conventions/${id}/files/${d.id}`).then(() => { load(true); show("Document supprimé.", "success"); }).catch((e) => show(errText(e), "error")),
  });

  if (loading) {
    return (
      <AppShell>
        <style>{STYLES}</style>
        <div className="cv-root flex min-h-screen items-center justify-center">
          <Loader2 className="animate-spin text-[#16B8B1]" size={30} />
        </div>
        <NoticeLayer notice={notice} onClose={closeNotice} />
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <style>{STYLES}</style>
        <div className="cv-root flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/10">
            <Flag size={26} />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-[#0B2235] dark:text-white">Convention introuvable</h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">Elle est indisponible ou vous n'y avez pas accès.</p>
          <button onClick={() => navigate(-1)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B2235] px-5 py-3 text-[13.5px] font-extrabold text-white transition hover:bg-[#163650] dark:bg-[#16B8B1] dark:text-[#0B2235]">
            <ArrowLeft size={16} />Retour
          </button>
        </div>
        <NoticeLayer notice={notice} onClose={closeNotice} />
      </AppShell>
    );
  }

  const [stLabel, stCls] = CONV_STATUS[c.status] || CONV_STATUS.draft;
  const running = !!c.started_at;
  const signed = c.status === "signed";
  const t = wf?.terms || {};
  const dur = span(c.start_date, c.end_date);
  const g = gratifLabel(t);
  const stepIdx = running ? 3 : signed ? 2 : c.status === "to_sign" ? 1 : 0;
  const missing = wf?.missing || [];

  const nextStep = running
    ? (c.end_date ? `Fin prévue le ${fmt(c.end_date)}` : "Collaboration en cours")
    : c.status === "draft"
      ? (isUni
          ? "Compléter les clauses avec l'entreprise, puis soumettre à signature"
          : party === "company"
            ? "Renseignez vos clauses (missions, lieu, gratification, tuteur) ; l'université soumettra ensuite à signature"
            : "La convention est en préparation par l'université et l'entreprise")
      : c.status === "to_sign"
        ? "Lisez la convention puis signez : les trois parties doivent signer"
        : isUni
          ? "Convention signée : vous pouvez démarrer la collaboration"
          : "Convention signée : en attente du démarrage par l'université";

  const phaseTone = running
    ? "border-teal-200 bg-teal-50 text-teal-800 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]"
    : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300";

  const who = (p) => (p === "university" ? "l'université" : p === "company" ? "l'entreprise" : "l'étudiant");
  const history = [
    { label: "Convention créée", date: c.created_at, tone: "bg-[#16B8B1]" },
    ...(c.submitted_at ? [{ label: "Soumise à signature par l'université (texte verrouillé)", date: c.submitted_at, tone: "bg-[#3478E8]" }] : []),
    ...sigs.filter((s) => s.signed_at).map((s) => ({ label: `Signée par ${who(s.party)} (${s.signer})`, date: s.signed_at, tone: "bg-[#3478E8]" })),
    ...(c.fully_signed_at ? [{ label: "Signée par les 3 parties", date: c.fully_signed_at, tone: "bg-[#16B8B1]" }] : []),
    ...(c.started_at ? [{ label: "Collaboration démarrée", date: c.started_at, tone: "bg-[#3478E8]" }] : []),
    ...data.documents.slice().reverse().map((d) => ({
      label: `${d.party === "company" ? "Entreprise" : d.party === "student" ? "Étudiant" : "Université"} : ${d.name}`,
      date: d.created_at,
      tone: "bg-slate-300",
    })),
  ].filter((h) => h.date).sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <AppShell>
      <style>{STYLES}</style>
      <main className="cv-root min-h-screen bg-[#F3F6FC] px-3 pb-10 pt-5 dark:bg-transparent sm:px-5 lg:px-8">
        <div className="mx-auto max-w-[1350px]">
          <Link
            to={backTo}
            className="mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-extrabold text-[#16324F] shadow-sm transition hover:border-[#16B8B1]/50 hover:text-[#0F9691] dark:border-white/10 dark:bg-[#131E47] dark:text-slate-300"
          >
            <ArrowLeft size={15} />{backLabel}
          </Link>

          {/* En-tête */}
          <section className={cx(card, "relative mb-5 overflow-hidden p-5 sm:p-6")}>
            <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#16B8B1] to-[#3478E8]" />
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-extrabold", phaseTone)}>
                    {running ? <CheckCircle size={12} /> : <Clock3 size={12} />}
                    {running ? "En cours" : signed ? "Signée" : "En préparation"}
                  </span>
                  <span className={cx("rounded-full px-3 py-1.5 text-[11.5px] font-extrabold", stCls)}>{stLabel}</span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11.5px] font-extrabold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    Réf. {reference}
                  </span>
                </div>
                <h1 className="break-words text-xl font-extrabold tracking-tight text-[#0B2235] dark:text-white sm:text-[26px]">
                  {TYPE_LABEL[c.type] || "Convention"} {c.type === "tripartite" ? "" : "tripartite"}
                </h1>
                <p className="mt-2 max-w-3xl text-[13px] font-bold leading-6 text-[#36536B] dark:text-slate-400">
                  {data.student?.name} · {data.company?.name} · {data.university?.name}
                  {dur ? ` · ${dur.label}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 xl:max-w-[420px] xl:justify-end">
                <button
                  type="button"
                  onClick={downloadPdf}
                  disabled={pdfBusy}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[12.5px] font-extrabold text-[#0B2235] shadow-sm transition hover:border-[#16B8B1]/60 hover:text-[#0F9691] active:scale-95 disabled:opacity-60 dark:border-white/10 dark:bg-transparent dark:text-white"
                >
                  {pdfBusy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  Télécharger le PDF
                </button>
                {data.can_start && signed && (
                  <button
                    type="button"
                    onClick={start}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-3 text-[12.5px] font-extrabold text-[#0B2235] shadow-sm transition hover:bg-[#1ACBC3] active:scale-95"
                  >
                    <Play size={15} />Démarrer la collaboration
                  </button>
                )}
                {party === "company" && signed && !running && (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] font-extrabold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                    <Clock3 size={14} />Seule l'université peut démarrer
                  </span>
                )}
              </div>
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            {/* Colonne principale */}
            <div className="min-w-0 space-y-5">
              {running && progress && (
                <section className={cx(card, "p-5 sm:p-6")}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">Progression de la collaboration</h2>
                      <p className="mt-1 text-[12.5px] font-semibold text-slate-500">Démarrée le {fmt(c.started_at)}</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[12px] font-extrabold text-teal-700 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
                      <Clock3 size={13} />
                      {progress.before ? "Pas encore commencée" : progress.after ? "Période échue" : `${progress.left} jours restants`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#3478E8] to-[#16B8B1] transition-all duration-700" style={{ width: `${Math.max(progress.pct, 2)}%` }} />
                  </div>
                  <div className="mt-3 flex justify-between text-[12px] font-bold text-slate-400">
                    <span>{fmt(c.start_date)}</span>
                    <span className="font-extrabold text-[#0F9691] dark:text-[#16B8B1]">{progress.pct}% écoulé</span>
                    <span>{fmt(c.end_date)}</span>
                  </div>
                </section>
              )}

              <section className={cx(card, "overflow-hidden")}>
                <div className="flex overflow-x-auto border-b border-slate-200 px-2 dark:border-white/10 sm:px-3">
                  {TABS.map(([k, l]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTab(k)}
                      className={cx(
                        "relative inline-flex shrink-0 items-center gap-2 px-4 py-4 text-[13px] font-extrabold transition",
                        tab === k ? "text-[#0B2235] dark:text-[#16B8B1]" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      )}
                    >
                      {l}
                      {k === "documents" && (
                        <span className="rounded-full bg-slate-100 px-1.5 text-[11px] font-extrabold dark:bg-white/10">
                          {data.documents.length}
                        </span>
                      )}
                      {tab === k && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#16B8B1]" />}
                    </button>
                  ))}
                </div>

                {tab === "convention" && (
                  <ConventionPaper data={data} wf={wf} wfErr={wfErr} reference={reference} onRetry={loadWf} retrying={wfBusy} />
                )}

                {tab === "signature" && (
                  wfErr
                    ? <WorkflowError message={wfErr} onRetry={loadWf} busy={wfBusy} />
                    : !wf
                      ? <div className="flex items-center justify-center gap-2 p-10 text-[13.5px] font-bold text-slate-500"><Loader2 size={16} className="animate-spin text-[#16B8B1]" />Chargement…</div>
                      : (
                        <div>
                          <p className="border-b border-slate-100 bg-slate-50 px-5 py-3.5 text-[12.5px] font-semibold text-[#36536B] dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                            C'est ici que l'on renseigne les clauses (brouillon), que l'université soumet à signature et que chaque partie signe. Le document se met à jour dans l'onglet « Convention ».
                          </p>
                          <ConventionWorkflow id={id} wf={wf} notify={show} onChanged={reloadAll} />
                        </div>
                      )
                )}

                {tab === "documents" && (
                  <div className="cv-rise p-4 sm:p-6">
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-[16px] font-extrabold text-[#0B2235] dark:text-white">Pièces jointes</h2>
                        <p className="mt-1 text-[12.5px] font-semibold text-slate-500">
                          Attestation d'assurance, pièces justificatives… Chaque partie voit les documents des autres.
                        </p>
                      </div>
                      {data.can_upload && (
                        <button
                          type="button"
                          onClick={() => setUpload(true)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#16B8B1] px-4 py-3 text-[12.5px] font-extrabold text-[#0B2235] shadow-sm transition hover:bg-[#1ACBC3] active:scale-95"
                        >
                          <FolderOpen size={15} />Ajouter un document
                        </button>
                      )}
                    </div>

                    {data.documents.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center dark:border-white/15 dark:bg-[#0A1230]">
                        <FolderOpen size={30} className="mx-auto text-slate-400" />
                        <h3 className="mt-3 text-[14.5px] font-extrabold text-slate-800 dark:text-slate-100">Aucun document</h3>
                        <p className="mt-1 text-[12.5px] font-semibold text-slate-500">
                          Le PDF de la convention se télécharge avec le bouton en haut de la page.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {data.documents.map((d, i) => (
                          <article
                            key={d.id}
                            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                            className="cv-rise flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-[#16B8B1]/50 hover:shadow-[0_10px_24px_-16px_rgba(11,34,53,0.3)] sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#0A1230]"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-4">
                              <span className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", d.party === "company" ? "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/10" : "bg-teal-50 text-teal-600 dark:bg-[#16B8B1]/10")}>
                                {d.type === "contract" || d.type === "agreement" ? <ShieldCheck size={24} /> : <FileText size={24} />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate text-[14.5px] font-extrabold text-[#0B2235] dark:text-white">{d.name}</h3>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] font-bold text-slate-500">
                                  <span>{size(d.size)}</span>
                                  <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} />{fmt(d.created_at)}</span>
                                  <span className={cx("rounded-md px-2 py-0.5 text-[10.5px] font-extrabold", DOC_TONE[d.type] || DOC_TONE.other)}>
                                    {DOC_TYPES[d.type] || "Document"}
                                  </span>
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-extrabold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                    {d.party === "company" ? "Entreprise" : d.party === "student" ? "Étudiant" : "Université"}
                                    {d.uploader ? ` · ${d.uploader}` : ""}
                                  </span>
                                </div>
                                {d.notes && <p className="mt-1.5 text-[12.5px] font-semibold italic text-slate-500">« {d.notes} »</p>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {d.can_delete && (
                                <button type="button" onClick={() => remove(d)} aria-label="Supprimer" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                                  <Trash2 size={16} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => download(d)}
                                disabled={dlId === d.id}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E8F8F7] px-4 py-2.5 text-[12.5px] font-extrabold text-[#0F9691] transition hover:bg-[#16B8B1] hover:text-[#0B2235] disabled:opacity-60 dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]"
                              >
                                {dlId === d.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={15} />}Télécharger
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === "history" && (
                  <div className="cv-rise p-5 sm:p-6">
                    {c.title && (
                      <div className="mb-6 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5">
                        <p className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-400">Offre d'origine</p>
                        <p className="mt-1 text-[13.5px] font-bold text-slate-600 dark:text-slate-300">{c.title}</p>
                      </div>
                    )}
                    <div className="space-y-6 border-l-2 border-slate-100 pl-5 dark:border-white/10">
                      {history.map((h, i) => (
                        <div key={i} className="relative">
                          <span className={cx("absolute -left-[26px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white dark:ring-[#131E47]", h.tone)} />
                          <p className="text-[14px] font-extrabold text-[#0B2235] dark:text-white">{h.label}</p>
                          <p className="mt-1 text-[12.5px] font-semibold text-slate-500">{fmt(h.date)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Colonne latérale */}
            <aside className="space-y-4">
              <section className={cx(card, "p-5")}>
                <h2 className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">Avancement</h2>
                <ol className="mt-4 space-y-0">
                  {STEPS.map((s, i) => {
                    const done = i < stepIdx || (i === 3 && running), cur = i === stepIdx && !done;
                    return (
                      <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
                        {i < STEPS.length - 1 && (
                          <span className={cx("absolute left-[11px] top-6 h-[calc(100%-14px)] w-0.5", i < stepIdx ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10")} />
                        )}
                        <span
                          className={cx(
                            "relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold",
                            done ? "bg-[#16B8B1] text-white"
                              : cur ? "bg-[#0B2235] text-white ring-4 ring-[#16B8B1]/25 dark:bg-white dark:text-[#0B2235]"
                                : "bg-slate-100 text-slate-400 dark:bg-white/10"
                          )}
                        >
                          {done ? <CheckCircle size={13} /> : i + 1}
                        </span>
                        <span className={cx("pt-0.5 text-[13px] font-extrabold", done || cur ? "text-[#0B2235] dark:text-white" : "text-slate-400")}>
                          {s}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 dark:border-[#16B8B1]/20 dark:bg-[#16B8B1]/10">
                  <p className="text-[12.5px] font-bold leading-5 text-teal-800 dark:text-[#16B8B1]">{nextStep}</p>
                </div>
              </section>

              <section className={cx(card, "space-y-4 p-5")}>
                <h2 className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">Signatures</h2>
                <Party icon={GraduationCap} label="Université" name={data.university?.name} sub={data.university?.city} src={data.university?.logo_url} done={signedBy("university")} />
                <Party icon={Building2} label="Entreprise d'accueil" name={data.company?.name} sub={data.company?.sector || data.company?.city} src={data.company?.logo_url} done={signedBy("company")} />
                <Party icon={UserRound} label="Étudiant" name={data.student?.name} sub={[data.student?.program, data.student?.level].filter(Boolean).join(" · ")} src={data.student?.avatar_url} round="rounded-full" done={signedBy("student")} />
              </section>

              <section className={cx(card, "p-5")}>
                <h2 className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">Récapitulatif</h2>
                <dl className="mt-3 divide-y divide-slate-100 text-[13px] dark:divide-white/10">
                  {[
                    ["Début", c.start_date ? fmt(c.start_date) : "—"],
                    ["Fin", c.end_date ? fmt(c.end_date) : "—"],
                    ["Durée", dur?.label || "—"],
                    ["Heures / semaine", t.weekly_hours ? `${t.weekly_hours} h` : "—"],
                    ["Gratification", g || (wf ? "Aucune" : "—")],
                    ["Lieu", t.workplace || "—"],
                    ["Tuteur académique", t.academic_tutor || c.academic_tutor || "—"],
                    ["Tuteur entreprise", t.company_tutor || c.company_tutor || "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-3 py-2.5">
                      <dt className="font-bold text-slate-400">{k}</dt>
                      <dd className="max-w-[60%] text-right font-extrabold text-[#0B2235] dark:text-slate-200">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {c.status === "draft" && missing.length > 0 && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
                  <h2 className="text-[15px] font-extrabold text-amber-900 dark:text-amber-300">À compléter avant la signature</h2>
                  <ul className="mt-3 space-y-1.5">
                    {missing.map((m) => (
                      <li key={m} className="flex items-center gap-2 text-[13px] font-bold text-amber-800 dark:text-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{m}
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => setTab("signature")} className="mt-3 text-[12.5px] font-extrabold text-amber-900 underline underline-offset-2 dark:text-amber-300">
                    Renseigner les clauses
                  </button>
                </section>
              )}
            </aside>
          </div>
        </div>
      </main>

      {upload && <UploadModal id={id} onClose={() => setUpload(false)} onDone={() => { setUpload(false); load(true); show("Document ajouté", "success"); }} />}
      {confirmNode}
      <UniDone open={started} title="Collaboration démarrée !" text="La convention est maintenant en cours. L'entreprise et l'étudiant ont été notifiés." onClose={() => setStarted(false)} closeLabel="Continuer" />
      <NoticeLayer notice={notice} onClose={closeNotice} />
    </AppShell>
  );
}