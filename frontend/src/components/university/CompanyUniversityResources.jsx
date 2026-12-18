import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight, CalendarClock, Clock, Download, GraduationCap, LayoutGrid,
  List as ListIcon, Loader2, MoreHorizontal, RefreshCw, Repeat, Search, Star, Users, X,
  Building2, ExternalLink,
} from "lucide-react";
import api from "../../services/api";
import Toast from "../ui/Toast";
import { useToast } from "../../hooks/useToast";
import useLiveRefresh from "../../hooks/useLiveRefresh"; // ✅ NEW
import { useUniConfirm } from "./UniConfirm";
import SelectionPanel from "../../pages/university/SelectionPanel";
import CompanyProfileModal from "./CompanyProfileModal"; // ✅ NEW
import {
  Photo, PhotoStack, TYPE_LABEL, cx, daysLeft, errText, fmt, plural,
  useJakartaFont, JAKARTA, PANEL, FIELD,
} from "./uniShared";

/* src/components/university/CompanyUniversityResources.jsx */

/* ───────────── Styles Aqua modernes ───────────── */
const CARD = "rounded-[26px] border border-white/90 bg-gradient-to-br from-white/85 via-[#EAF8FF]/75 to-[#DDF7F5]/80 shadow-[0_24px_48px_-32px_rgba(22,150,170,0.65)] backdrop-blur-xl dark:border-white/10 dark:from-white/[0.07] dark:via-white/[0.05] dark:to-white/[0.04]";
const SOFT = "rounded-2xl border border-white bg-gradient-to-br from-[#E3FAF8] to-[#E6F2FF] dark:border-white/10 dark:from-white/5 dark:to-white/5";
const INK = "text-[#0B2235] dark:text-white";
const MUTED = "text-[#4F6C86] dark:text-slate-300";
const CHIP = "rounded-full bg-[#DDF6F4] px-2.5 py-1 text-[11.5px] font-semibold text-[#0F7F7A] dark:bg-white/10 dark:text-[#7CEDE5]";
const BTN = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#7CEDE5] to-[#1FBDB6] px-4 py-2 text-[12.5px] font-bold text-[#06303A] transition hover:brightness-105 disabled:opacity-50";
const GHOST = "inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-[12.5px] font-bold text-[#0B2235] ring-1 ring-[#CFE6EA] hover:ring-[#16B8B1] dark:bg-white/10 dark:text-white dark:ring-white/10";
const SELECT = "rounded-xl border border-[#DCEBF3] bg-white px-2.5 py-2 text-[12.5px] font-semibold text-[#0B2235] outline-none focus:border-[#16B8B1] dark:border-white/10 dark:bg-[#0E2A3D] dark:text-white";
const ITEM = "block w-full rounded-xl px-3 py-2 text-left text-[12.5px] font-medium hover:bg-[#EAF5FC] dark:hover:bg-white/10";
const pill = (on) => cx("rounded-full px-3.5 py-1.5 text-[12px] font-bold transition", on ? "bg-[#0F9691] text-white" : "bg-white text-[#36536B] hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200");

const PAGE = 8;
const ICONS = { stage: GraduationCap, alternance: Repeat };
const NONE = { q: "", type: "", level: "", program: "", uni: "", city: "", avail: "", published: "", skill: "" };

const cleanTitle = (t = "") => {
  const c = t.replace(/^\d+\s+étudiant(\(e\))?s?(\(s\))?\s+(en\s+)?/i, "");
  return c.charAt(0).toUpperCase() + c.slice(1);
};

const cleanDescription = (raw = "") => {
  const txt = raw.trim();
  if (!/étudiant.*est proposé|profils ont été vérifiés|portfolio est joint/i.test(txt)) return txt;
  return txt
    .replace(/^\d+\s+étudiant(?:\(e\))?s?\s+est proposé[^.]*\.\s*/i, "")
    .replace(/Disponible à partir du[^.]*\.\s*/i, "")
    .replace(/Son portfolio est joint[^.]*\.\s*/i, "")
    .replace(/Tous les profils ont été vérifiés[^.]*\.?/i, "")
    .trim();
};

const open4me = (o) => !o.my_interest && o.status === "published";
const refused = (o) => ["declined", "refused", "rejected"].includes(o.my_interest);

/* ✅ Vocabulaire : l'entreprise « retient » des étudiants → « sélection en cours » puis « placement confirmé » */
const stateOf = (o) =>
  o.my_convention_id ? "Convention en cours"
  : o.my_interest === "accepted" ? "Placement confirmé"
  : o.my_interest === "pending" ? "Sélection en cours"
  : refused(o) ? "Refusée"
  : o.status === "published" ? "Ouverte" : "Clôturée";

const deadline = (d) => (d === null || d === undefined ? "Sans limite" : d < 0 ? "Clôturée" : d === 0 ? "Aujourd'hui" : `Dans ${d} j`);
const age = (o) => (Date.now() - new Date(o.created_at || 0)) / 86400000;
const studentsOf = (o) => o.students || [];
const skillsOf = (o) => [...new Set([...(o.skills || []), ...studentsOf(o).flatMap((s) => s.skills || [])])];
const uniq = (a) => [...new Set(a.filter(Boolean))].sort();
const namesOf = (o) => studentsOf(o).map((s) => s.name).join(", ") || cleanTitle(o.title);
const availableIn = (o, days) => !o.available_from || new Date(o.available_from) <= Date.now() + days * 86400000;

const stepOf = (o) => (o.my_convention_id ? 4 : o.my_interest === "accepted" ? 3 : o.my_interest === "pending" ? 2 : 1);

/* ✅ Vues : vocabulaire « sélection / confirmation » */
const VIEWS = [
  ["all", "Ressources", () => true],
  ["new", "Nouvelles (7 j)", (o) => age(o) <= 7],
  ["open", "À saisir", open4me],
  ["sent", "Demandes envoyées", (o) => !!o.my_interest],
  ["pending", "En sélection", (o) => o.my_interest === "pending"],
  ["accepted", "Confirmées", (o) => o.my_interest === "accepted"],
  ["refused", "Refusées", refused],
  ["started", "Collaborations", (o) => !!o.my_convention_id],
];

function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage indisponible */ }
  }, [key, value]);
  return [value, setValue];
}

function Status({ o }) {
  const wait = o.my_interest === "pending";
  return (
    <span className={cx(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold",
      wait ? "bg-amber-50 text-amber-700"
        : refused(o) ? "bg-rose-50 text-rose-600"
        : "bg-white/85 text-[#0F7F7A] dark:bg-white/10"
    )}>
      <span className={cx("h-1.5 w-1.5 rounded-full", wait ? "bg-amber-400" : refused(o) ? "bg-rose-400" : "bg-[#16B8B1]")} />
      {stateOf(o)}
    </span>
  );
}

/* ───────────── Carte moderne Aqua ───────────── */
function OfferCard({ o, fav, compared, onFav, onCompare, onOpen, onWithdraw, onOpenCompany }) {
  const d = daysLeft(o.deadline);
  const soon = d !== null && d >= 0 && d <= 14;
  const late = d !== null && d < 0;
  const Icon = ICONS[o.type] || Users;
  const list = studentsOf(o);
  const first = list[0];
  const count = o.students_count ?? list.length;
  const step = stepOf(o);

  const program = first?.program || first?.program_name || "";
  const level = first?.level || "";
  const formation = [program, level].filter(Boolean).join(", ");
  const profileTitle = formation
    ? `${count > 1 ? `${count} étudiants` : "Étudiant"} en ${formation}`
    : cleanTitle(o.title);

  const cleanDesc = cleanDescription(o.description);

  const start = o.created_at ? new Date(o.created_at).getTime() : null;
  const end = o.deadline ? new Date(`${String(o.deadline).slice(0, 10)}T23:59:59`).getTime() : null;
  const pct = late ? 100 : start && end > start ? Math.min(100, Math.max(4, ((Date.now() - start) / (end - start)) * 100)) : 0;

  const pillBox = "inline-flex items-center gap-1.5 rounded-full border border-white bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-[#0B3445] dark:border-white/10 dark:bg-white/10 dark:text-slate-200";

  return (
    <li className={cx(CARD, "flex flex-col overflow-hidden font-['Plus_Jakarta_Sans',sans-serif] transition duration-200 hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgba(22,184,177,0.85)] motion-reduce:transform-none")}>
      <button type="button" onClick={() => onOpen(o.id)} className="flex flex-1 flex-col text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8B1]">
        <span className="block bg-gradient-to-br from-[#C9F3F5] via-[#CDE8FF] to-[#E4DCFF] p-4 pb-5 dark:from-[#16B8B1]/25 dark:via-[#3478E8]/15 dark:to-transparent">
          <span className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/85 text-[#0F9691] shadow-sm">
              <Icon size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[15px] font-bold leading-snug text-[#0B3445] dark:text-white">
                {profileTitle}
              </span>
              <span className="mt-1 block text-[12px] font-semibold text-[#3F6077] dark:text-slate-300">
                {TYPE_LABEL[o.type] || "Ressource"}{o.created_at && `, publiée le ${fmt(o.created_at)}`}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11.5px] font-bold text-[#0F7F7A]">
              <span className={cx("h-1.5 w-1.5 rounded-full", step === 2 ? "bg-amber-400" : "bg-[#16B8B1]")} />
              {stateOf(o)}
            </span>
          </span>
        </span>

        <span className="flex flex-1 flex-col gap-3 p-4">
          {cleanDesc && (
            <span className={cx("line-clamp-2 block text-[13px] font-medium leading-relaxed", MUTED)}>
              {cleanDesc}
            </span>
          )}

          <span className={cx(SOFT, "flex items-center gap-3 p-3")}>
            <PhotoStack people={list} total={count} size={36} />
            <span className="min-w-0 flex-1">
              <span className={cx("block truncate text-[13px] font-bold", INK)}>
                {first ? first.name : "Profil vérifié"}
              </span>
              <span className={cx("mt-0.5 block truncate text-[12px] font-semibold", MUTED)}>
                {formation || "Filière non précisée"}
              </span>
            </span>
            {count > 1 && <span className={cx(CHIP, "shrink-0")}>+{count - 1}</span>}
          </span>

          <span className="flex items-center gap-2">
            <Photo src={o.university?.logo_url} name={o.university?.name} size={26} round="rounded-full" />
            <span className={cx("min-w-0 truncate text-[12.5px] font-semibold", INK)}>
              {o.university?.name}
              <span className={MUTED}>{o.university?.city && `, ${o.university.city}`}</span>
            </span>
          </span>

          <span className="flex flex-wrap gap-1.5">
            <span className={pillBox}>
              <Clock size={12} className="text-[#0F9691]" />
              {o.duration_months ? `${o.duration_months} mois` : "Durée à définir"}
            </span>
            <span className={pillBox}>
              <CalendarClock size={12} className="text-[#3478E8]" />
              {o.available_from ? `Dès le ${fmt(o.available_from)}` : "Immédiat"}
            </span>
            {skillsOf(o).slice(0, 3).map((k) => <span key={k} className={CHIP}>{k}</span>)}
            {skillsOf(o).length > 3 && <span className={CHIP}>+{skillsOf(o).length - 3}</span>}
          </span>

          <span className="mt-auto block border-t border-[#BFE6EA]/70 pt-3 dark:border-white/10">
            <span className="mb-2 flex justify-between gap-2 text-[12px] font-semibold">
              <span className={MUTED}>{o.deadline ? `Réponse avant le ${fmt(o.deadline)}` : "Sans échéance"}</span>
              <span className={cx("font-bold", late ? "text-rose-500" : soon ? "text-amber-600" : "text-[#0F9691]")}>{deadline(d)}</span>
            </span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-white dark:bg-white/10">
              <span className={cx("block h-full rounded-full", late ? "bg-rose-400" : soon ? "bg-amber-400" : "bg-gradient-to-r from-[#5EE0DA] to-[#16B8B1]")} style={{ width: `${pct}%` }} />
            </span>
          </span>
        </span>
      </button>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
        <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label="Favori" className="p-1">
          <Star size={16} className={fav ? "fill-[#16B8B1] text-[#16B8B1]" : "text-slate-300"} />
        </button>
        <label className={cx("flex items-center gap-1.5 text-[12px] font-semibold", MUTED)}>
          <input type="checkbox" checked={compared} onChange={() => onCompare(o.id)} className="accent-[#16B8B1]" />
          Comparer
        </label>
        {o.my_interest === "pending" && (
          <button type="button" onClick={() => onWithdraw(o)} className="text-[12.5px] font-bold text-rose-500 hover:underline">Retirer</button>
        )}
        {o.my_convention_id && <Link to={`/conventions/${o.my_convention_id}`} className={GHOST}>Convention</Link>}
        <button type="button" onClick={() => onOpen(o.id)} className={cx(BTN, "ml-auto")}>
          {open4me(o) ? "Demander ces profils" : "Ouvrir le dossier"}<ArrowRight size={14} />
        </button>
      </div>
    </li>
  );
}

/* ───────────── Ligne (vue Liste) ───────────── */
function Row({ o, fav, compared, onFav, onCompare, onOpen, onWithdraw }) {
  const list = studentsOf(o);
  const s = list[0];
  const count = o.students_count ?? list.length;
  const Icon = ICONS[o.type] || Users;
  const d = daysLeft(o.deadline);
  const skills = skillsOf(o);
  const formation = [s?.program, s?.level].filter(Boolean).join(", ");
  const profileTitle = formation ? `${count > 1 ? `${count} étudiants` : "Étudiant"} en ${formation}` : cleanTitle(o.title);
  const facts = [
    ["Disponible", o.available_from ? fmt(o.available_from) : "Immédiatement"],
    ["Durée", o.duration_months ? `${o.duration_months} mois` : "À définir"],
    ["Réponse", deadline(d)],
  ];

  return (
    <li className={cx(CARD, "p-4 transition-colors hover:border-[#16B8B1]/60")}>
      <div className="flex flex-wrap items-start gap-3">
        {s ? <Photo src={s.avatar_url} name={s.name} size={52} round="rounded-xl" /> : <span className={cx(SOFT, "grid h-[52px] w-[52px] place-items-center text-[#16B8B1]")}><Users size={20} /></span>}
        <div className="min-w-[200px] flex-1">
          <button type="button" onClick={() => onOpen(o.id)} className={cx("text-left text-[15px] font-bold hover:underline", INK)}>
            {profileTitle}
          </button>
          <p className={cx("text-[12.5px] font-bold", INK)}>{s?.name || "—"}{count > 1 && ` +${count - 1}`}</p>
          <p className={cx("mt-1 flex items-center gap-1.5 text-[12px] font-medium", MUTED)}>
            <Photo src={o.university?.logo_url} name={o.university?.name} size={18} round="rounded-full" />
            {[o.university?.name, o.university?.city].filter(Boolean).join(", ")}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0B2235] dark:text-white">
          <Icon size={14} className="text-[#16B8B1]" />{TYPE_LABEL[o.type] || "Ressource"}
        </span>
        <Status o={o} />
        <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label="Favori" className="p-1">
          <Star size={17} className={fav ? "fill-[#16B8B1] text-[#16B8B1]" : "text-slate-300"} />
        </button>
      </div>

      <dl className={cx(SOFT, "mt-3 grid grid-cols-3 gap-2 px-3 py-2")}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className={cx("text-[11px] font-medium", MUTED)}>{label}</dt>
            <dd className={cx("text-[12.5px] font-bold", label === "Réponse" && d !== null && d >= 0 && d <= 14 ? "text-amber-600" : INK)}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {skills.slice(0, 5).map((k) => <span key={k} className={CHIP}>{k}</span>)}
        {skills.length > 5 && <span className={CHIP}>+{skills.length - 5}</span>}
        <span className={cx("text-[12px] font-medium", MUTED)}>Publiée le {o.created_at ? fmt(o.created_at) : "(date inconnue)"}</span>
        <span className="ml-auto flex items-center gap-2">
          <label className={cx("flex items-center gap-1.5 text-[12px] font-semibold", MUTED)}>
            <input type="checkbox" checked={compared} onChange={() => onCompare(o.id)} className="accent-[#16B8B1]" />
            Comparer
          </label>
          <button type="button" onClick={() => onOpen(o.id)} className={BTN}>
            {open4me(o) ? "Demander ces profils" : "Ouvrir le dossier"}<ArrowRight size={13} />
          </button>
          <details className="relative">
            <summary className={cx(GHOST, "cursor-pointer list-none px-2")} aria-label="Plus d'actions"><MoreHorizontal size={15} /></summary>
            <div className={cx(CARD, "absolute right-0 z-20 mt-1 w-44 p-1", INK)}>
              {s?.user_id && <Link to={`/talents/${s.user_id}`} className={ITEM}>Consulter le profil</Link>}
              {s?.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className={ITEM}>Voir le portfolio</a>}
              <button type="button" onClick={() => onOpen(o.id)} className={ITEM}>Voir les détails</button>
              {o.my_convention_id && <Link to={`/conventions/${o.my_convention_id}`} className={ITEM}>Voir la convention</Link>}
              {o.my_interest === "pending" && <button type="button" onClick={() => onWithdraw(o)} className={cx(ITEM, "text-rose-500")}>Retirer la demande</button>}
            </div>
          </details>
        </span>
      </div>
    </li>
  );
}

/* ───────────── Modale / Drawer ───────────── */
function Modal({ onClose, side, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className={cx("fixed inset-0 z-[9000] flex bg-[#0B2235]/40 backdrop-blur-sm", side ? "justify-end" : "items-center justify-center p-4", JAKARTA)} onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className={cx(PANEL, JAKARTA, "flex flex-col", side ? "h-full w-full max-w-[600px]" : "max-h-[90vh] w-full max-w-4xl rounded-2xl")}>{children}</div>
    </div>,
    document.body
  );
}

const Section = ({ title, children }) => (
  <section className="rounded-2xl border border-white bg-white/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/5">
    <h3 className={cx("mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0F9691]", INK)}>{title}</h3>
    {children}
  </section>
);

/* ───────────── Drawer Aqua moderne ───────────── */
function Drawer({ o, onClose, onSent, onWithdraw, notify }) {
  const [message, setMessage] = useState("");
  const [start, setStart] = useState(o.available_from ? String(o.available_from).slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const list = studentsOf(o);
  const first = list[0];
  const count = o.students_count ?? list.length;
  const formation = [first?.program, first?.level].filter(Boolean).join(", ");
  const title = formation ? `${count > 1 ? `${count} étudiants` : "Étudiant"} en ${formation}` : cleanTitle(o.title);
  const cleanDesc = cleanDescription(o.description);
  const Icon = ICONS[o.type] || GraduationCap;

  const send = async () => {
    setBusy(true);
    try {
      await api.post(`/company/university-resources/${o.id}/interest`, { message: message || null, start_date: start || null });
      onSent();
    } catch (e) { notify(errText(e), "error"); }
    finally { setBusy(false); }
  };

  return (
    <Modal side onClose={onClose}>
      <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#C9F3F5] via-[#D5E9FF] to-[#E7E0FF] p-5 sm:rounded-tl-[28px]">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
        <div className="relative flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#35E0D6] to-[#0F9691] text-white shadow-md">
            <Icon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0F9691]">
              Partage de ressource · {TYPE_LABEL[o.type] || "Ressource"}
            </p>
            <h2 className={cx("mt-0.5 text-[18px] font-extrabold leading-snug", INK)}>{title}</h2>
            <p className={cx("mt-1 text-[12px] font-semibold", MUTED)}>
              {[o.university?.name, o.university?.city].filter(Boolean).join(", ")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Status o={o} />
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/80 text-[#0B2235] transition hover:bg-white">
            <X size={16} />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-[#F3FBFF] to-[#EEF9F8] p-5 dark:from-[#0B2234] dark:to-[#0B2234]">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            [Users, "Étudiants", count || "—", "from-[#BBDFFF] to-[#7FB8F0] text-[#1F4E8C]"],
            [Clock, "Durée", o.duration_months ? `${o.duration_months} mois` : "À définir", "from-[#E4DCFF] to-[#B8A8F5] text-[#4B36A8]"],
            [CalendarClock, "Début", o.available_from ? fmt(o.available_from, { day: "numeric", month: "short" }) : "Immédiat", "from-[#B8F2EA] to-[#5EE0DA] text-[#0B6F6B]"],
          ].map(([KIcon, label, value, grad]) => (
            <div key={label} className="rounded-2xl border border-white bg-white/80 p-3 shadow-sm dark:border-white/10 dark:bg-white/5">
              <span className={cx("grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br", grad)}>
                <KIcon size={15} />
              </span>
              <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#7890A8]">{label}</p>
              <p className={cx("truncate text-[13.5px] font-extrabold", INK)}>{value}</p>
            </div>
          ))}
        </div>

        {cleanDesc && (
          <Section title="Présentation">
            <p className={cx("whitespace-pre-line text-[13.5px] font-medium leading-6", MUTED)}>{cleanDesc}</p>
          </Section>
        )}

        <Section title="Étudiants proposés">
          <div className="space-y-2">
            {list.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-white bg-gradient-to-br from-[#E3FAF8] to-[#E6F2FF] p-3 dark:border-white/10 dark:from-white/5 dark:to-white/5">
                <Photo src={s.avatar_url} name={s.name} size={42} round="rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className={cx("truncate text-[13px] font-extrabold", INK)}>{s.name}</p>
                  <p className={cx("truncate text-[12px] font-semibold", MUTED)}>{[s.program, s.level].filter(Boolean).join(", ")}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5 text-[12px] font-bold text-[#0F9691]">
                  {s.user_id && <Link to={`/talents/${s.user_id}`} className="hover:underline">Profil</Link>}
                  {s.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="hover:underline">Portfolio</a>}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Disponibilité">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/85 px-3 py-1.5 text-[12px] font-bold text-[#0B3445] dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
              <CalendarClock size={13} className="text-[#3478E8]" />
              {o.available_from ? `Dès le ${fmt(o.available_from)}` : "Immédiat"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/85 px-3 py-1.5 text-[12px] font-bold text-[#0B3445] dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
              <Clock size={13} className="text-[#0F9691]" />
              {o.duration_months ? `${o.duration_months} mois` : "Durée à définir"}
            </span>
            {o.deadline && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[12px] font-bold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
                Réponse avant le {fmt(o.deadline)}
              </span>
            )}
          </div>
        </Section>

        {o.skills?.length > 0 && (
          <Section title="Compétences">
            <div className="flex flex-wrap gap-1.5">
              {o.skills.map((k) => <span key={k} className={CHIP}>{k}</span>)}
            </div>
          </Section>
        )}

        {o.my_interest_id && o.my_interest && (
          <SelectionPanel id={o.my_interest_id} role="company" />
        )}

        {open4me(o) && (
          <Section title="Votre demande">
            <label className={cx("block text-[12px] font-bold", MUTED)}>
              Début souhaité
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={cx(FIELD, "mt-1")} />
            </label>
            <textarea
              rows={4}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Message pour l'établissement (facultatif)"
              className={cx(FIELD, "mt-2 resize-y")}
            />
            <p className={cx("text-right text-[11px] font-medium", MUTED)}>{message.length}/1000</p>
          </Section>
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#DCEBF3] bg-white/90 px-5 py-4 dark:border-white/10 dark:bg-[#0B2234]/95">
        <span className={cx("text-[12px] font-semibold", MUTED)}>
          {open4me(o) ? "L'établissement sera notifié." : stateOf(o)}
        </span>
        <div className="flex items-center gap-2">
          {o.my_interest === "pending" && (
            <button type="button" onClick={() => onWithdraw(o)} className={cx(GHOST, "text-rose-500")}>
              Retirer ma demande
            </button>
          )}
          {o.my_convention_id && <Link to={`/conventions/${o.my_convention_id}`} className={BTN}>Voir la convention</Link>}
          {open4me(o) && (
            <button type="button" onClick={send} disabled={busy} className={BTN}>
              {busy && <Loader2 size={14} className="animate-spin" />}Envoyer ma demande
            </button>
          )}
        </div>
      </footer>
    </Modal>
  );
}

function Compare({ items, onClose, onOpen }) {
  const lines = [
    ["Formation", (o) => uniq(studentsOf(o).map((s) => s.program)).join(", ")],
    ["Niveau", (o) => uniq(studentsOf(o).map((s) => s.level)).join(", ")],
    ["Compétences", (o) => skillsOf(o).join(", ")],
    ["Université", (o) => o.university?.name],
    ["Disponible", (o) => (o.available_from ? fmt(o.available_from) : "Immédiatement")],
    ["Durée", (o) => o.duration_months && `${o.duration_months} mois`],
    ["Statut", stateOf],
  ];
  return (
    <Modal onClose={onClose}>
      <header className="flex items-center justify-between p-4">
        <h2 className={cx("text-[16px] font-bold", INK)}>Comparer les profils</h2>
        <button type="button" onClick={onClose} aria-label="Fermer" className={cx(GHOST, "px-2")}><X size={16} /></button>
      </header>
      <div className="overflow-auto px-4 pb-4">
        <table className={cx("w-full min-w-[520px] text-left text-[12.5px] font-medium", INK)}>
          <thead><tr><th />{items.map((o) => <th key={o.id} className="p-2 align-top"><button type="button" onClick={() => onOpen(o.id)} className="font-bold hover:underline">{namesOf(o)}</button></th>)}</tr></thead>
          <tbody>{lines.map(([label, get]) => <tr key={label} className="border-t border-[#DCEBF3] dark:border-white/10"><th className={cx("p-2 align-top font-bold", MUTED)}>{label}</th>{items.map((o) => <td key={o.id} className="p-2 align-top font-semibold">{get(o) || "Non précisé"}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </Modal>
  );
}

function Side({ title, items, onOpen, detail, empty }) {
  return (
    <section className={cx(CARD, "p-3")}>
      <h3 className={cx("px-1 text-[13px] font-bold", INK)}>{title}</h3>
      {!items.length && <p className={cx("px-1 pt-2 text-[12px] font-medium", MUTED)}>{empty}</p>}
      {items.slice(0, 3).map((o) => (
        <button key={o.id} type="button" onClick={() => onOpen(o.id)} className={ITEM}>
          <span className={cx("block truncate font-bold", INK)}>{namesOf(o)}</span>
          <span className={cx("block truncate text-[11.5px] font-medium", MUTED)}>{detail(o)}</span>
        </button>
      ))}
    </section>
  );
}

/* ───────────── Page principale ───────────── */
export default function CompanyUniversityResources() {
  useJakartaFont();
  const [sp, setSp] = useSearchParams();
  const { toast, show, close } = useToast();
  const [confirmNode, ask] = useUniConfirm();
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState("");
  const [syncedAt, setSyncedAt] = useState(null);
  const [view, setView] = useState("all");
  const [display, setDisplay] = useState("cards");
  const [f, setF] = useState(NONE);
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [onlyFav, setOnlyFav] = useState(false);
  const [compare, setCompare] = useState([]);
  const [comparing, setComparing] = useState(false);
  const [favs, setFavs] = useStored("ts.uni.favorites", []);
  const [history, setHistory] = useStored("ts.uni.history", []);
  const [saved, setSaved] = useStored("ts.uni.filters", null);
  const [companyModal, setCompanyModal] = useState(null); // ✅ NEW
  const searchRef = useRef(null);

  const load = useCallback(() => api.get("/company/university-resources")
    .then((r) => { setOffers(r.data.offers || []); setSyncedAt(new Date()); setError(""); })
    .catch((e) => { setOffers((p) => p || []); setError(errText(e)); }), []);

  // ✅ Synchro live (20 s) + focus/visibility
  useLiveRefresh(load, 20000);

  useEffect(() => {
    // Premier chargement déjà fait par useLiveRefresh ; on garde le raccourci clavier
    const onKey = (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const all = offers || [];
  const set = (key, value) => { setF((p) => ({ ...p, [key]: value })); setPage(1); };
  const reset = () => { setF(NONE); setView("all"); setOnlyFav(false); setPage(1); };
  const openId = Number(sp.get("uoffer")) || null;
  const open = (id) => {
    api.post(`/company/university-resources/${id}/view`).catch(() => {});
    setHistory((h) => [id, ...h.filter((x) => x !== id)].slice(0, 10));
    setComparing(false);
    setSp((p) => { const n = new URLSearchParams(p); n.set("uoffer", id); return n; });
  };
  const closeDrawer = () => setSp((p) => { const n = new URLSearchParams(p); n.delete("uoffer"); return n; }, { replace: true });
  const withdraw = (o) => ask({
    title: "Retirer votre demande ?", text: `${o.university?.name} ne verra plus votre demande.`, danger: true, confirmLabel: "Retirer ma demande",
    onYes: () => api.delete(`/company/university-resources/${o.id}/interest`).then(() => { show("Demande retirée.", "success"); load(); }).catch((e) => show(errText(e), "error")),
  });
  const toggleFav = (id) => setFavs((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const toggleCompare = (id) => {
    if (compare.includes(id)) setCompare(compare.filter((x) => x !== id));
    else if (compare.length < 3) setCompare([...compare, id]);
    else show("Trois profils au maximum.", "error");
  };

  const students = all.flatMap(studentsOf);
  const unis = [...new Map(all.filter((o) => o.university).map((o) => [o.university.name, o.university])).values()];
  const filters = [
    ["type", "Type", uniq(all.map((o) => o.type))],
    ["level", "Niveau", uniq(students.map((s) => s.level))],
    ["program", "Formation", uniq(students.map((s) => s.program))],
    ["skill", "Compétence", uniq(all.flatMap(skillsOf))],
    ["uni", "Université", unis.map((u) => u.name)],
    ["city", "Ville", uniq(unis.map((u) => u.city))],
  ];
  const test = VIEWS.find((v) => v[0] === view)[2];
  const byProgram = (o) => studentsOf(o)[0]?.program || "";
  const soonest = (o) => new Date(o.available_from || 0).getTime();
  const SORTS = {
    recent: ["Plus récentes", (a, b) => age(a) - age(b)],
    old: ["Plus anciennes", (a, b) => age(b) - age(a)],
    avail: ["Disponibilité la plus proche", (a, b) => soonest(a) - soonest(b)],
    program: ["Formation", (a, b) => byProgram(a).localeCompare(byProgram(b))],
    uni: ["Université", (a, b) => (a.university?.name || "").localeCompare(b.university?.name || "")],
  };
  const rows = all.filter((o) => {
    const text = [o.title, o.university?.name, ...skillsOf(o), ...studentsOf(o).flatMap((s) => [s.name, s.program])].join(" ").toLowerCase();
    return test(o) && text.includes(f.q.trim().toLowerCase())
      && (!onlyFav || favs.includes(o.id))
      && (!f.type || o.type === f.type)
      && (!f.level || studentsOf(o).some((s) => s.level === f.level))
      && (!f.program || studentsOf(o).some((s) => s.program === f.program))
      && (!f.skill || skillsOf(o).includes(f.skill))
      && (!f.uni || o.university?.name === f.uni)
      && (!f.city || o.university?.city === f.city)
      && (!f.avail || availableIn(o, Number(f.avail)))
      && (!f.published || age(o) <= Number(f.published));
  }).sort(SORTS[sort][1]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const opened = all.find((o) => o.id === openId);
  const compared = all.filter((o) => compare.includes(o.id));
  const todo = all.filter((o) => open4me(o) && o.deadline && daysLeft(o.deadline) >= 0 && daysLeft(o.deadline) <= 14);

  const exportCsv = () => {
    const cell = (v) => { const s = String(v ?? ""); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const lines = [["Étudiants", "Annonce", "Université", "Type", "Disponible", "Statut"],
      ...rows.map((o) => [namesOf(o), cleanTitle(o.title), o.university?.name, TYPE_LABEL[o.type] || o.type, o.available_from ? fmt(o.available_from) : "Immédiat", stateOf(o)])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.map(cell).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "ressources-universites.csv" }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cx("space-y-3 font-['Plus_Jakarta_Sans',sans-serif]", JAKARTA)}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
         
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} disabled={!rows.length} className={GHOST}><Download size={14} />Exporter</button>
          <button type="button" onClick={load} className={GHOST}><RefreshCw size={14} />Actualiser</button>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] font-semibold text-rose-600">{error}</p>}

      <nav className={cx(CARD, "flex overflow-x-auto")} aria-label="Synthèse">
        {VIEWS.map(([id, label, match]) => (
          <button key={id} type="button" onClick={() => { setView(id); setPage(1); }} aria-pressed={view === id}
            className={cx("min-w-[118px] flex-1 border-b-2 px-3 py-2.5 text-left", view === id ? "border-[#16B8B1] bg-[#EAF5FC] dark:bg-white/10" : "border-transparent")}>
            <b className={cx("block text-[19px] leading-none tabular-nums", INK)}>{all.filter(match).length}</b>
            <span className={cx("whitespace-nowrap text-[11.5px] font-semibold", MUTED)}>{label}</span>
          </button>
        ))}
      </nav>

      <div className={cx(CARD, "space-y-2 p-3")}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl bg-[#EAF5FC] px-3 py-2 dark:bg-white/10">
            <Search size={14} className="text-[#16B8B1]" />
            <input ref={searchRef} value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="Étudiant, compétence, formation, université (touche /)" className={cx("w-full bg-transparent text-[12.5px] font-medium outline-none", INK)} />
          </label>

          <div className="flex items-center gap-1 rounded-2xl bg-white/90 p-1 ring-1 ring-[#DCEBF3] dark:bg-white/10 dark:ring-white/10" role="group" aria-label="Affichage">
            {[["cards", "Cartes", LayoutGrid], ["list", "Liste", ListIcon]].map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDisplay(id)}
                aria-pressed={display === id}
                aria-label={label}
                title={label}
                className={cx(
                  "grid h-9 w-10 place-items-center rounded-xl transition",
                  display === id
                    ? "bg-white text-[#0F9691] shadow-[0_4px_10px_-6px_rgba(15,150,145,0.75)] ring-1 ring-[#DCEBF3] dark:bg-white/20 dark:text-[#7CEDE5]"
                    : "text-slate-400 hover:text-[#0F9691]"
                )}
              >
                <Icon size={17} strokeWidth={2.1} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map(([key, label, options]) => (
            <select key={key} value={f[key]} onChange={(e) => set(key, e.target.value)} aria-label={label} className={cx(SELECT, "max-w-[180px]")}>
              <option value="">{label}</option>
              {options.map((v) => <option key={v} value={v}>{key === "type" ? TYPE_LABEL[v] || v : v}</option>)}
            </select>
          ))}
          <select value={f.avail} onChange={(e) => set("avail", e.target.value)} aria-label="Disponibilité" className={SELECT}>
            <option value="">Disponibilité</option><option value="0">Maintenant</option><option value="30">Sous 30 jours</option><option value="90">Sous 3 mois</option>
          </select>
          <select value={f.published} onChange={(e) => set("published", e.target.value)} aria-label="Date de publication" className={SELECT}>
            <option value="">Publication</option><option value="7">7 derniers jours</option><option value="30">30 derniers jours</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier" className={SELECT}>
            {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[12px] font-bold text-[#16B8B1]">
          <span className={MUTED}>{plural(rows.length, "résultat", "résultats")}</span>
          <button type="button" onClick={() => { setOnlyFav((v) => !v); setPage(1); }} aria-pressed={onlyFav}>{onlyFav ? "Voir tout" : `Favoris (${favs.length})`}</button>
          <button type="button" onClick={() => { setSaved(f); show("Filtres enregistrés.", "success"); }}>Enregistrer ces filtres</button>
          {saved && <button type="button" onClick={() => { setF({ ...NONE, ...saved }); setPage(1); }}>Appliquer mes filtres</button>}
          <button type="button" onClick={reset}>Réinitialiser</button>
          {compare.length > 1 && <button type="button" onClick={() => setComparing(true)} className={cx(BTN, "ml-auto")}>Comparer ({compare.length})</button>}
        </div>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <main className="min-w-0 space-y-3">
          {offers === null ? <Loader2 className="mx-auto my-10 animate-spin text-[#16B8B1]" /> : rows.length ? (
            display === "list" ? (
              <ul className="space-y-3">
                {rows.slice((current - 1) * PAGE, current * PAGE).map((o) => (
                  <Row key={o.id} o={o} fav={favs.includes(o.id)} compared={compare.includes(o.id)} onFav={toggleFav} onCompare={toggleCompare} onOpen={open} onWithdraw={withdraw} />
                ))}
              </ul>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch gap-4">
                {rows.slice((current - 1) * PAGE, current * PAGE).map((o) => (
                  <OfferCard key={o.id} o={o} fav={favs.includes(o.id)} compared={compare.includes(o.id)} onFav={toggleFav} onCompare={toggleCompare} onOpen={open} onWithdraw={withdraw} onOpenCompany={setCompanyModal} />
                ))}
              </ul>
            )
          ) : (
            <div className={cx(CARD, "p-8 text-center text-[13px] font-medium", MUTED)}>
              Aucune ressource ne correspond.
              <button type="button" onClick={reset} className="ml-1 font-bold text-[#16B8B1]">Réinitialiser les filtres</button>
            </div>
          )}
          {pages > 1 && (
            <div className={cx("flex items-center justify-center gap-3 text-[12.5px] font-semibold", MUTED)}>
              <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className={GHOST}>Précédent</button>
              Page {current} sur {pages}
              <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className={GHOST}>Suivant</button>
            </div>
          )}
        </main>

        <aside className="space-y-3">
          <Side title="À traiter avant échéance" items={todo} onOpen={open} detail={(o) => `Réponse ${deadline(daysLeft(o.deadline)).toLowerCase()}`} empty="Rien d'urgent." />
          <Side title="Suivi de mes demandes" items={all.filter((o) => o.my_interest)} onOpen={open} detail={stateOf} empty="Aucune demande envoyée." />
          <section className={cx(CARD, "p-3")}>
            <h3 className={cx("px-1 text-[13px] font-bold", INK)}>Universités partenaires</h3>
            {unis.map((u) => (
              <button key={u.name} type="button" onClick={() => set("uni", f.uni === u.name ? "" : u.name)} aria-pressed={f.uni === u.name} className={cx(ITEM, "flex items-center gap-2", f.uni === u.name && "bg-[#EAF5FC] dark:bg-white/10")}>
                <Photo src={u.logo_url} name={u.name} size={28} round="rounded-full" />
                <span className={cx("min-w-0 flex-1 truncate font-bold", INK)}>{u.name}</span>
                <span className={cx("font-semibold", MUTED)}>{all.filter((o) => o.university?.name === u.name).length}</span>
              </button>
            ))}
          </section>
          <Side title="Consultées récemment" items={history.map((id) => all.find((o) => o.id === id)).filter(Boolean)} onOpen={open} detail={(o) => o.university?.name} empty="Aucune consultation." />
          {students.length > 0 && (
            <section className={cx(CARD, "flex items-center gap-3 p-3")}>
              <PhotoStack people={students} total={students.length} size={28} />
              <span className={cx("text-[12px] font-medium", MUTED)}>{plural(students.length, "étudiant proposé", "étudiants proposés")}</span>
            </section>
          )}
        </aside>
      </div>

      {opened && <Drawer key={opened.id} o={opened} onClose={closeDrawer} notify={show} onWithdraw={withdraw} onSent={() => { show("Demande envoyée à l'établissement.", "success"); load(); }} />}
      {comparing && <Compare items={compared} onClose={() => setComparing(false)} onOpen={open} />}
      {confirmNode}
      {toast && createPortal(<div className={cx("relative z-[10070]", JAKARTA)}><Toast message={toast.message} type={toast.type} onClose={close} /></div>, document.body)}

      {/* ✅ Modal profil entreprise */}
      {companyModal && (
        <CompanyProfileModal
          companyId={companyModal}
          fallback={null}
          onClose={() => setCompanyModal(null)}
        />
      )}
    </div>
  );
}