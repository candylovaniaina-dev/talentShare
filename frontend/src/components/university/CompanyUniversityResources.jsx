import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Search, X } from "lucide-react";
import api from "../../services/api";
import Toast from "../ui/Toast";
import { useToast } from "../../hooks/useToast";
import { useUniConfirm } from "./UniConfirm";
import {
  Photo, PhotoStack, TYPE_LABEL, TYPE_STYLE, cx, daysLeft, deadlineText, errText, fmt, plural, useJakartaFont,
  JAKARTA, GLASS, INSET, PANEL, INK, SUB, MUTED, EYEBROW, FIELD, PILL_PRIMARY, PILL_GHOST, PILL_DANGER,
} from "./uniShared";

/* Emplacement : src/components/university/CompanyUniversityResources.jsx (remplace l'ancien fichier)
 * Onglet « Universités » de la page Ressources disponibles (entreprise). */

const FILTERS = [["", "Toutes"], ["stage", "Stages"], ["alternance", "Alternances"], ["premier_emploi", "Premier emploi"], ["mission", "Missions"]];

const SORTS = [
  ["recent", "Plus récentes"],
  ["deadline", "Échéance proche"],
  ["students", "Plus d'étudiants"],
];

const MINE = {
  pending: ["Demande envoyée", "bg-amber-400", "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"],
  accepted: ["Demande acceptée", "bg-emerald-400", "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"],
};

const progress = (from, to) => {
  if (!from || !to) return 0;
  const a = new Date(from).getTime();
  const b = new Date(`${String(to).slice(0, 10)}T23:59:59`).getTime();
  return b <= a ? 100 : Math.max(2, Math.min(100, Math.round(((Date.now() - a) / (b - a)) * 100)));
};

const isoIn = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const MineBadge = ({ mine }) =>
  mine ? (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold", mine[2])}>
      <span className={cx("h-1.5 w-1.5 rounded-full", mine[1])} />
      {mine[0]}
    </span>
  ) : null;

const DrawerSection = ({ title, aside, children, className }) => (
  <section className={cx(INSET, "rounded-[22px] p-4", className)}>
    <h4 className={cx(EYEBROW, "mb-3 flex items-center justify-between")}>{title}{aside}</h4>
    {children}
  </section>
);

/* ---------- Carte ---------- */
function Card({ o, onOpen, onWithdraw }) {
  const T = TYPE_STYLE[o.type] || TYPE_STYLE.autre;
  const dl = daysLeft(o.deadline);
  const mine = MINE[o.my_interest];
  const urgent = dl !== null && dl <= 7;
  const names = (o.students || []).slice(0, 2).map((s) => s.name).join(", ");
  const facts = [
    plural(o.students_count, "étudiant", "étudiants"),
    o.duration_months ? `${o.duration_months} mois` : null,
    o.available_from ? `dès le ${fmt(o.available_from)}` : null,
  ].filter(Boolean);

  return (
    <li className="h-full">
      <article className={cx(GLASS, "group flex h-full flex-col overflow-hidden rounded-[26px] transition duration-200 hover:-translate-y-0.5 hover:ring-[#16B8B1]/40")}>
        <div className={cx("h-1.5 bg-gradient-to-r", T.band)} />

        <button type="button" onClick={() => onOpen(o.id)} className="flex flex-1 flex-col gap-3.5 p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]">
          <div className="flex items-center justify-between gap-2">
            <span className={EYEBROW}>{TYPE_LABEL[o.type] || "Ressource"}</span>
            <MineBadge mine={mine} />
          </div>

          <div>
            <h3 className={cx("line-clamp-2 text-[16px] font-extrabold leading-snug tracking-tight", INK)}>{o.title}</h3>
            {o.description && <p className={cx("mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-relaxed", SUB)}>{o.description}</p>}
          </div>

          <div className="flex items-center gap-2.5">
            <Photo src={o.university?.logo_url} name={o.university?.name} size={30} round="rounded-full" className="ring-1 ring-white/90 dark:ring-white/10" />
            <p className={cx("min-w-0 truncate text-[12.5px] font-medium", SUB)}>
              <span className={cx("font-extrabold", INK)}>{o.university?.name}</span>
              {o.university?.city && <span className={MUTED}> · {o.university.city}</span>}
            </p>
          </div>

          <p className={cx("text-[12px] font-semibold", SUB)}>{facts.join(" · ")}</p>

          {o.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {o.skills.slice(0, 4).map((s) => (
                <span key={s} className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold", T.chip)}>{s}</span>
              ))}
              {o.skills.length > 4 && <span className={cx("self-center text-[11px] font-bold", MUTED)}>+{o.skills.length - 4}</span>}
            </div>
          )}

          <div className={cx(INSET, "flex items-center gap-3 rounded-2xl px-3 py-2.5")}>
            <PhotoStack people={o.students} total={o.students_count} size={30} />
            <p className={cx("min-w-0 flex-1 truncate text-[12px] font-medium", SUB)}>
              {names}
              {o.students_count > 2 && ` et ${o.students_count - 2} autre${o.students_count - 2 > 1 ? "s" : ""}`}
            </p>
          </div>

          {o.deadline && o.status === "published" && (
            <div className="mt-auto pt-1">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                <span className={cx("font-medium", MUTED)}>Réponse avant le {fmt(o.deadline)}</span>
                <span className={cx("font-extrabold", dl < 0 ? "text-rose-500" : urgent ? "text-amber-600" : "text-[#0F9691] dark:text-[#5EE0DA]")}>{deadlineText(dl)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#0B3445]/10 dark:bg-white/10">
                <div
                  className={cx("h-full rounded-full", dl < 0 ? "bg-rose-400" : urgent ? "bg-amber-400" : "bg-gradient-to-r from-[#35E0D6] to-[#16B8B1]")}
                  style={{ width: `${progress(o.created_at, o.deadline)}%` }}
                />
              </div>
            </div>
          )}
        </button>

        <div className="flex items-center justify-end gap-2 border-t border-[#0B3445]/[0.07] px-4 py-3 dark:border-white/10">
          {o.my_interest === "pending" && (
            <button type="button" onClick={() => onWithdraw(o)} className={PILL_DANGER}>Retirer</button>
          )}
          {o.my_convention_id && (
            <Link to={`/conventions/${o.my_convention_id}`} className={PILL_PRIMARY}>Voir la convention</Link>
          )}
          <button type="button" onClick={() => onOpen(o.id)} className={PILL_GHOST}>Ouvrir</button>
        </div>
      </article>
    </li>
  );
}

/* ---------- Panneau latéral ---------- */
function Drawer({ o, onClose, onSent, onWithdraw, notify }) {
  const [message, setMessage] = useState("");
  const [start, setStart] = useState(o.available_from ? String(o.available_from).slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const T = TYPE_STYLE[o.type] || TYPE_STYLE.autre;
  const mine = MINE[o.my_interest];

  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Modèles de message générés automatiquement à partir de la ressource
  const templates = useMemo(() => {
    const n = o.students_count || 0;
    const who = n > 1 ? `vos ${n} étudiants` : "votre étudiant";
    const dur = o.duration_months ? ` sur ${o.duration_months} mois` : "";
    return [
      ["Accueillir", `Bonjour, nous souhaitons accueillir ${who} pour « ${o.title} »${dur}. Notre équipe est prête à les encadrer dès le début de la mission.`],
      ["Entretien d'abord", `Bonjour, « ${o.title} » nous intéresse. Pourriez-vous organiser un court entretien avec ${n > 1 ? "les étudiants" : "l'étudiant"} avant de confirmer ?`],
      ["Convention", `Bonjour, nous sommes intéressés par « ${o.title} ». Pouvez-vous nous indiquer la procédure et les documents nécessaires pour la convention ?`],
    ];
  }, [o]);

  const quickStarts = [
    ["Dès que possible", isoIn(0)],
    ["Dans 2 semaines", isoIn(14)],
    ["Dans 1 mois", isoIn(30)],
  ];

  const send = async () => {
    setBusy(true);
    try {
      await api.post(`/company/university-resources/${o.id}/interest`, { message: message || null, start_date: start || null });
      onSent();
    } catch (e) {
      notify(errText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const facts = [
    ["Étudiants", plural(o.students_count, "étudiant", "étudiants")],
    ["Durée", o.duration_months ? `${o.duration_months} mois` : "Non précisée"],
    ["Début possible", o.available_from ? fmt(o.available_from) : "Immédiat"],
  ];

  const quick = (on) =>
    cx("rounded-full px-3 py-1 text-[11px] font-bold ring-1 transition",
      on ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] ring-transparent"
        : "bg-white/70 text-[#0B3445]/70 ring-white/90 hover:bg-white hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10");

  return createPortal(
    <div className={cx("fixed inset-0 z-[9000] flex justify-end bg-[#0B3445]/35 backdrop-blur-md", JAKARTA)} onClick={onClose}>
      <aside role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className={cx(PANEL, "flex h-full w-full max-w-[580px] flex-col overflow-hidden shadow-[0_40px_90px_-30px_rgba(11,52,69,0.55)] sm:rounded-l-[32px]")}>
        <div className={cx("h-1.5 shrink-0 bg-gradient-to-r", T.band)} />

        <header className="shrink-0 border-b border-[#0B3445]/[0.07] px-6 py-5 dark:border-white/10">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className={EYEBROW}>{TYPE_LABEL[o.type]} · {o.university?.name}</p>
              <h2 className={cx("mt-1.5 text-[20px] font-extrabold leading-snug tracking-tight", INK)}>{o.title}</h2>
              {mine && <div className="mt-3"><MineBadge mine={mine} /></div>}
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3445]/5 text-[#0B3445] transition hover:bg-[#0B3445]/10 dark:bg-white/10 dark:text-white">
              <X size={17} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <DrawerSection title="Établissement">
            <div className="flex items-center gap-3">
              <Photo src={o.university?.logo_url} name={o.university?.name} size={44} round="rounded-full" />
              <div className="min-w-0">
                <p className={cx("truncate text-[14px] font-extrabold", INK)}>{o.university?.name}</p>
                <p className={cx("text-[12px] font-medium", MUTED)}>{o.university?.city || "Établissement vérifié"} · profils vérifiés par l'établissement</p>
              </div>
            </div>
            <dl className="mt-4 divide-y divide-[#0B3445]/[0.07] border-t border-[#0B3445]/[0.07] dark:divide-white/5 dark:border-white/5">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between py-2.5 last:pb-0">
                  <dt className={cx("text-[12px] font-medium", MUTED)}>{k}</dt>
                  <dd className={cx("text-[13px] font-bold", INK)}>{v}</dd>
                </div>
              ))}
            </dl>
          </DrawerSection>

          {o.description && (
            <DrawerSection title="Présentation">
              <p className={cx("whitespace-pre-line text-[13.5px] font-medium leading-7", SUB)}>{o.description}</p>
            </DrawerSection>
          )}

          {o.skills?.length > 0 && (
            <DrawerSection title="Compétences réunies">
              <div className="flex flex-wrap gap-1.5">
                {o.skills.map((s) => <span key={s} className={cx("rounded-full px-3 py-1 text-[12px] font-bold", T.chip)}>{s}</span>)}
              </div>
            </DrawerSection>
          )}

          <DrawerSection title="Les étudiants" aside={<span className={cx("text-[11px] font-bold normal-case tracking-normal", MUTED)}>{o.students_count}</span>}>
            <ul className="space-y-2">
              {(o.students || []).map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
                  <Photo src={s.avatar_url} name={s.name} size={44} round="rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className={cx("truncate text-[13px] font-extrabold", INK)}>{s.name}</p>
                    <p className={cx("truncate text-[11.5px] font-medium", MUTED)}>{[s.program, s.level].filter(Boolean).join(" · ") || "—"}</p>
                    {s.skills?.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {s.skills.slice(0, 3).map((k) => <span key={k} className="rounded-full bg-[#16B8B1]/10 px-2 py-0.5 text-[10.5px] font-bold text-[#0F9691] dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]">{k}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-[12px] font-bold text-[#0F9691] dark:text-[#5EE0DA]">
                    {s.user_id && <Link to={`/talents/${s.user_id}`} className="hover:underline">Profil</Link>}
                    {s.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="hover:underline">Portfolio</a>}
                  </div>
                </li>
              ))}
            </ul>
          </DrawerSection>

          {!o.my_interest && o.status === "published" && (
            <section className="space-y-4 rounded-[22px] bg-gradient-to-br from-[#A8EDE8]/50 via-white/70 to-[#BBDFFF]/40 p-4 ring-1 ring-[#16B8B1]/25 dark:from-[#16B8B1]/15 dark:via-white/[0.03] dark:to-[#4678D2]/10 dark:ring-[#16B8B1]/25">
              <h4 className={cx("text-[14px] font-extrabold tracking-tight", INK)}>Accueillir ces étudiants</h4>

              <div>
                <label className={cx("mb-1.5 block text-xs font-bold", SUB)}>Début souhaité</label>
                <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={FIELD} />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickStarts.map(([l, v]) => (
                    <button key={l} type="button" onClick={() => setStart(v)} className={quick(start === v)}>{l}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className={cx("mb-1.5 block text-xs font-bold", SUB)}>Message pour l'établissement <span className="font-medium">(facultatif)</span></label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {templates.map(([l, t]) => (
                    <button key={l} type="button" onClick={() => setMessage(t)} className={quick(false)}>{l}</button>
                  ))}
                </div>
                <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Choisissez un modèle ou rédigez votre message…" className={cx(FIELD, "resize-y leading-6")} />
                <p className={cx("mt-1 text-right text-[10.5px] font-medium", MUTED)}>{message.length}/1000</p>
              </div>
            </section>
          )}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#0B3445]/[0.07] px-5 py-3.5 dark:border-white/10">
          {o.my_interest === "pending" && (
            <>
              <span className={cx("text-[12.5px] font-medium", SUB)}>Votre demande est en attente de réponse</span>
              <button type="button" onClick={() => onWithdraw(o)} className={PILL_DANGER}>Retirer ma demande</button>
            </>
          )}
          {o.my_interest === "accepted" && (
            <>
              <span className="text-[12.5px] font-extrabold text-emerald-600 dark:text-emerald-300">Demande acceptée</span>
              {o.my_convention_id && <Link to={`/conventions/${o.my_convention_id}`} className={PILL_PRIMARY}>Voir la convention</Link>}
            </>
          )}
          {!o.my_interest && (
            <>
              <span className={cx("text-[12.5px] font-medium", MUTED)}>{o.status === "published" ? "L'établissement sera notifié." : "Cette ressource n'est plus ouverte."}</span>
              <button type="button" onClick={send} disabled={busy || o.status !== "published"} className={cx(PILL_PRIMARY, "px-5 py-2")}>
                {busy && <Loader2 size={14} className="animate-spin" />}
                Envoyer ma demande
              </button>
            </>
          )}
        </footer>
      </aside>
    </div>,
    document.body
  );
}

/* ---------- Onglet ---------- */
export default function CompanyUniversityResources() {
  useJakartaFont();

  const [sp, setSp] = useSearchParams();
  const { toast, show, close } = useToast();
  const [confirmNode, ask] = useUniConfirm();
  const [offers, setOffers] = useState(null);
  const [type, setType] = useState("");
  const [sort, setSort] = useState("recent");
  const [q, setQ] = useState("");
  const searchRef = useRef(null);
  const lastLoad = useRef(0);

  const load = useCallback(
    () =>
      api
        .get("/company/university-resources")
        .then((r) => setOffers(r.data.offers || []))
        .catch((e) => { setOffers((prev) => prev || []); show(errText(e), "error"); })
        .finally(() => { lastLoad.current = Date.now(); }),
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );
  useEffect(() => { load(); }, [load]);

  // Actualisation automatique au retour sur l'onglet + raccourci « / » pour chercher
  useEffect(() => {
    const onFocus = () => Date.now() - lastLoad.current > 60000 && load();
    const onKey = (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("focus", onFocus); window.removeEventListener("keydown", onKey); };
  }, [load]);

  const openId = Number(sp.get("uoffer")) || null;
  const open = (id) => setSp((p) => { const n = new URLSearchParams(p); n.set("uoffer", id); return n; });
  const closeDrawer = () => setSp((p) => { const n = new URLSearchParams(p); n.delete("uoffer"); return n; }, { replace: true });

  const withdraw = (o) =>
    ask({
      title: "Retirer votre demande ?",
      text: `${o.university?.name} ne verra plus votre demande pour « ${o.title} ».`,
      danger: true,
      confirmLabel: "Retirer ma demande",
      onYes: () =>
        api.delete(`/company/university-resources/${o.id}/interest`)
          .then(() => { show("Demande retirée.", "success"); load(); })
          .catch((e) => show(errText(e), "error")),
    });

  const counts = useMemo(() => {
    const c = {};
    (offers || []).forEach((o) => { c[o.type] = (c[o.type] || 0) + 1; });
    c[""] = (offers || []).length;
    return c;
  }, [offers]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = (offers || []).filter(
      (o) =>
        (!type || o.type === type) &&
        (!s ||
          `${o.title} ${o.university?.name || ""} ${(o.skills || []).join(" ")} ${(o.students || []).map((x) => x.name).join(" ")}`
            .toLowerCase()
            .includes(s))
    );
    return list.sort((a, b) => {
      if (sort === "students") return (b.students_count || 0) - (a.students_count || 0);
      if (sort === "deadline") {
        const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return da - db;
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
  }, [offers, type, q, sort]);

  const current = openId ? (offers || []).find((o) => o.id === openId) : null;

  return (
    <div className={cx("space-y-5", JAKARTA)}>
      {/* Barre d'outils : filtres en pastilles + recherche + tri */}
      <div className={cx(GLASS, "flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-2.5")}>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map(([k, l]) => (
            <button
              key={k || "all"}
              type="button"
              onClick={() => setType(k)}
              aria-pressed={type === k}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-bold transition",
                type === k
                  ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)]"
                  : "text-[#0B3445]/60 hover:bg-white/80 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              )}
            >
              {l}
              {counts[k] > 0 && <span className={cx("rounded-md px-1.5 text-[11px]", type === k ? "bg-white/40" : "bg-[#0B3445]/5 dark:bg-white/10")}>{counts[k]}</span>}
            </button>
          ))}
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher une ressource, un étudiant…"
              className={cx(FIELD, "rounded-xl py-2.5 pl-9 pr-9 text-[12.5px]")}
            />
            {q ? (
              <button type="button" onClick={() => setQ("")} aria-label="Effacer" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X size={13} /></button>
            ) : (
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-[#0B3445]/10 px-1.5 text-[10px] font-bold text-slate-400 dark:border-white/10">/</kbd>
            )}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Trier"
            className={cx(FIELD, "w-auto rounded-xl py-2.5 text-[12.5px]")}
          >
            {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>

      {offers === null ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-[380px] animate-pulse rounded-[26px] bg-white/60 dark:bg-white/5" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className={cx(INSET, "rounded-[26px] border border-dashed border-[#16B8B1]/35 px-6 py-14 text-center")}>
          <p className={cx("text-[14.5px] font-extrabold", INK)}>{offers.length ? "Aucune ressource ne correspond" : "Aucune ressource disponible pour l'instant"}</p>
          <p className={cx("mx-auto mt-1 max-w-sm text-[12.5px] font-medium leading-5", MUTED)}>
            {offers.length ? "Essayez d'autres mots-clés ou retirez le filtre." : "Les universités partenaires vous notifieront dès qu'elles proposent de nouveaux étudiants."}
          </p>
          {(q || type) && (
            <button type="button" onClick={() => { setQ(""); setType(""); }} className={cx(PILL_GHOST, "mt-4")}>
              Réinitialiser
            </button>
          )}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((o) => <Card key={o.id} o={o} onOpen={open} onWithdraw={withdraw} />)}
        </ul>
      )}

      {current && (
        <Drawer
          key={current.id}
          o={current}
          onClose={closeDrawer}
          notify={show}
          onWithdraw={withdraw}
          onSent={() => { show("Demande envoyée à l'établissement.", "success"); load(); }}
        />
      )}
      {confirmNode}
      {toast && createPortal(<div className="relative z-[10070]"><Toast message={toast.message} type={toast.type} onClose={close} /></div>, document.body)}
    </div>
  );
}
