import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, X } from "lucide-react";
import api from "../../services/api";
import Toast from "../ui/Toast";
import { useToast } from "../../hooks/useToast";
import { useUniConfirm } from "./UniConfirm";
import {
  Photo, PhotoStack, TYPE_LABEL, TYPE_STYLE, cx, daysLeft, deadlineText, errText, fmt, plural,
} from "./uniShared";

/* Emplacement : src/components/university/CompanyUniversityResources.jsx (remplace l'ancien fichier)
 * Onglet « Universités » de la page Ressources disponibles (entreprise). */

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const l = document.createElement("link");
    l.id = "jakarta-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);
}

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
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#16B8B1]/40 hover:shadow-[0_18px_40px_-24px_rgba(11,31,51,0.45)] dark:border-white/10 dark:bg-[#0F2A40]">
        <div className={cx("h-1 bg-gradient-to-r", T.band)} />

        <button type="button" onClick={() => onOpen(o.id)} className="flex flex-1 flex-col gap-3.5 p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#0F9691]">{TYPE_LABEL[o.type] || "Ressource"}</span>
            {mine && (
              <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium", mine[2])}>
                <span className={cx("h-1.5 w-1.5 rounded-full", mine[1])} />
                {mine[0]}
              </span>
            )}
          </div>

          <div>
            <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-[#0B1F33] dark:text-white">{o.title}</h3>
            {o.description && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">{o.description}</p>}
          </div>

          <div className="flex items-center gap-2.5">
            <Photo src={o.university?.logo_url} name={o.university?.name} size={30} round="rounded-full" className="ring-1 ring-slate-200 dark:ring-white/10" />
            <p className="min-w-0 truncate text-[12.5px] text-slate-600 dark:text-slate-300">
              <span className="font-medium text-[#0B1F33] dark:text-white">{o.university?.name}</span>
              {o.university?.city && <span className="text-slate-400"> · {o.university.city}</span>}
            </p>
          </div>

          <p className="text-[12px] text-slate-500 dark:text-slate-400">{facts.join(" · ")}</p>

          {o.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {o.skills.slice(0, 4).map((s) => (
                <span key={s} className={cx("rounded-full px-2.5 py-1 text-[11px] font-medium", T.chip)}>{s}</span>
              ))}
              {o.skills.length > 4 && <span className="self-center text-[11px] text-slate-400">+{o.skills.length - 4}</span>}
            </div>
          )}

          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-white/5">
            <PhotoStack people={o.students} total={o.students_count} size={30} />
            <p className="min-w-0 flex-1 truncate text-[12px] text-slate-500 dark:text-slate-300">
              {names}
              {o.students_count > 2 && ` et ${o.students_count - 2} autre${o.students_count - 2 > 1 ? "s" : ""}`}
            </p>
          </div>

          {o.deadline && o.status === "published" && (
            <div className="mt-auto pt-1">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                <span className="text-slate-400">Réponse avant le {fmt(o.deadline)}</span>
                <span className={cx("font-medium", dl < 0 ? "text-rose-500" : urgent ? "text-amber-600" : "text-[#0F9691]")}>{deadlineText(dl)}</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className={cx("h-full rounded-full", dl < 0 ? "bg-rose-400" : urgent ? "bg-amber-400" : "bg-gradient-to-r from-[#7BE9D3] to-[#16B8B1]")}
                  style={{ width: `${progress(o.created_at, o.deadline)}%` }}
                />
              </div>
            </div>
          )}
        </button>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 dark:border-white/10">
          {o.my_interest === "pending" && (
            <button type="button" onClick={() => onWithdraw(o)} className="px-2 py-1 text-[12px] font-medium text-rose-600 hover:underline">
              Retirer
            </button>
          )}
          {o.my_convention_id && (
            <Link to={`/conventions/${o.my_convention_id}`} className="rounded-full bg-[#16B8B1] px-3.5 py-1.5 text-[12px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white">
              Voir la convention
            </Link>
          )}
          <button
            type="button"
            onClick={() => onOpen(o.id)}
            className="rounded-full border border-slate-200 px-4 py-1.5 text-[12px] font-medium text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:text-slate-200"
          >
            Ouvrir
          </button>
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

  return createPortal(
    <div className="fixed inset-0 z-[9000] flex justify-end bg-[#06141F]/55 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-[3px]" onClick={onClose}>
      <aside role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[580px] flex-col overflow-hidden border-l border-white/10 bg-[#F6F9FC] shadow-2xl dark:bg-[#0D192D]">
        <div className={cx("h-1 shrink-0 bg-gradient-to-r", T.band)} />

        <header className="shrink-0 border-b border-slate-200/70 bg-white px-6 py-5 dark:border-white/10 dark:bg-[#0D192D]">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#0F9691]">{TYPE_LABEL[o.type]} · {o.university?.name}</p>
              <h2 className="mt-1.5 text-[19px] font-semibold leading-snug text-[#0B1F33] dark:text-white">{o.title}</h2>
              {mine && (
                <span className={cx("mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium", mine[2])}>
                  <span className={cx("h-1.5 w-1.5 rounded-full", mine[1])} />
                  {mine[0]}
                </span>
              )}
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <section className="rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Établissement</h4>
            <div className="flex items-center gap-3">
              <Photo src={o.university?.logo_url} name={o.university?.name} size={44} round="rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-[#0B1F33] dark:text-white">{o.university?.name}</p>
                <p className="text-[12px] text-slate-400">{o.university?.city || "Établissement vérifié"} · profils vérifiés par l'établissement</p>
              </div>
            </div>
            <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100 dark:divide-white/5 dark:border-white/5">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between py-2.5 last:pb-0">
                  <dt className="text-[12px] text-slate-400">{k}</dt>
                  <dd className="text-[13px] font-medium text-[#0B1F33] dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {o.description && (
            <section className="rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Présentation</h4>
              <p className="whitespace-pre-line text-[13.5px] leading-7 text-slate-600 dark:text-slate-300">{o.description}</p>
            </section>
          )}

          {o.skills?.length > 0 && (
            <section className="rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Compétences réunies</h4>
              <div className="flex flex-wrap gap-1.5">
                {o.skills.map((s) => <span key={s} className={cx("rounded-full px-3 py-1 text-[12px] font-medium", T.chip)}>{s}</span>)}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200/70 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
            <h4 className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Les étudiants<span className="text-slate-400">{o.students_count}</span>
            </h4>
            <ul className="space-y-2">
              {(o.students || []).map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/60 dark:bg-white/5 dark:ring-white/10">
                  <Photo src={s.avatar_url} name={s.name} size={44} round="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{s.name}</p>
                    <p className="truncate text-[11.5px] text-slate-400">{[s.program, s.level].filter(Boolean).join(" · ") || "—"}</p>
                    {s.skills?.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {s.skills.slice(0, 3).map((k) => <span key={k} className="rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#0F9691] ring-1 ring-slate-200 dark:bg-white/10 dark:ring-white/10">{k}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-[12px] font-medium text-[#0F9691]">
                    {s.user_id && <Link to={`/talents/${s.user_id}`} className="hover:underline">Profil</Link>}
                    {s.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="hover:underline">Portfolio</a>}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {!o.my_interest && o.status === "published" && (
            <section className="space-y-4 rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 to-white p-4 dark:border-teal-500/20 dark:from-teal-500/[0.08] dark:to-transparent">
              <h4 className="text-[13px] font-semibold text-[#0B1F33] dark:text-white">Accueillir ces étudiants</h4>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Début souhaité</label>
                <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white" />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickStarts.map(([l, v]) => (
                    <button key={l} type="button" onClick={() => setStart(v)} className={cx("rounded-full px-3 py-1 text-[11px] font-medium ring-1 transition", start === v ? "bg-[#16B8B1] text-[#0B1F33] ring-[#16B8B1]" : "bg-white text-slate-600 ring-slate-200 hover:ring-[#16B8B1] dark:bg-transparent dark:text-slate-300 dark:ring-white/10")}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Message pour l'établissement <span className="font-normal">(facultatif)</span></label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {templates.map(([l, t]) => (
                    <button key={l} type="button" onClick={() => setMessage(t)} className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 transition hover:text-[#0F9691] hover:ring-[#16B8B1] dark:bg-transparent dark:text-slate-300 dark:ring-white/10">
                      {l}
                    </button>
                  ))}
                </div>
                <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Choisissez un modèle ou rédigez votre message…" className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white" />
                <p className="mt-1 text-right text-[10.5px] text-slate-400">{message.length}/1000</p>
              </div>
            </section>
          )}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#0D192D]">
          {o.my_interest === "pending" && (
            <>
              <span className="text-[12.5px] text-slate-500">Votre demande est en attente de réponse</span>
              <button type="button" onClick={() => onWithdraw(o)} className="rounded-full border border-slate-200 px-4 py-2 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50 dark:border-white/10">Retirer ma demande</button>
            </>
          )}
          {o.my_interest === "accepted" && (
            <>
              <span className="text-[12.5px] font-medium text-emerald-600">Demande acceptée</span>
              {o.my_convention_id && <Link to={`/conventions/${o.my_convention_id}`} className="rounded-full bg-[#16B8B1] px-4 py-2 text-[12.5px] font-semibold text-[#0B1F33] hover:bg-[#0F9691] hover:text-white">Voir la convention</Link>}
            </>
          )}
          {!o.my_interest && (
            <>
              <span className="text-[12.5px] text-slate-400">{o.status === "published" ? "L'établissement sera notifié." : "Cette ressource n'est plus ouverte."}</span>
              <button type="button" onClick={send} disabled={busy || o.status !== "published"} className="inline-flex items-center gap-2 rounded-full bg-[#16B8B1] px-5 py-2 text-[12.5px] font-semibold text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white disabled:opacity-50">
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
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Barre d'outils : onglets soulignés + recherche + tri */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-slate-200 dark:border-white/10">
        <div className="flex flex-wrap gap-x-5">
          {FILTERS.map(([k, l]) => (
            <button
              key={k || "all"}
              type="button"
              onClick={() => setType(k)}
              aria-pressed={type === k}
              className={cx(
                "-mb-px border-b-2 pb-3 text-[13px] font-medium transition",
                type === k ? "border-[#16B8B1] text-[#0B1F33] dark:text-white" : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              )}
            >
              {l}
              {counts[k] > 0 && <span className="ml-1.5 text-[11px] text-slate-400">{counts[k]}</span>}
            </button>
          ))}
        </div>

        <div className="mb-2.5 flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher une ressource, un étudiant…"
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-4 pr-9 text-[12.5px] outline-none focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-transparent dark:text-white"
            />
            {q ? (
              <button type="button" onClick={() => setQ("")} aria-label="Effacer" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X size={13} /></button>
            ) : (
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 px-1.5 text-[10px] text-slate-400 dark:border-white/10">/</kbd>
            )}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Trier"
            className="rounded-full border border-slate-200 bg-white px-3 py-2 text-[12.5px] text-slate-600 outline-none focus:border-[#16B8B1] dark:border-white/10 dark:bg-transparent dark:text-slate-300"
          >
            {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>

      {offers === null ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-[380px] animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-white/[0.03]">
          <p className="text-[14px] font-medium text-[#0B1F33] dark:text-white">{offers.length ? "Aucune ressource ne correspond" : "Aucune ressource disponible pour l'instant"}</p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-5 text-slate-400">
            {offers.length ? "Essayez d'autres mots-clés ou retirez le filtre." : "Les universités partenaires vous notifieront dès qu'elles proposent de nouveaux étudiants."}
          </p>
          {(q || type) && (
            <button type="button" onClick={() => { setQ(""); setType(""); }} className="mt-4 rounded-full border border-slate-200 px-4 py-1.5 text-[12px] font-medium text-slate-600 hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:text-slate-300">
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