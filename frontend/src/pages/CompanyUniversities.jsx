import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CalendarDays, Clock, ExternalLink, GraduationCap, Inbox, MapPin, MessageCircle, Paperclip, Search, Sparkles, Users } from "lucide-react";
import AppShell from "../components/layout/AppShell";
import api from "../services/api";
import { Avatar, Btn, Empty, Input, LABELS, Modal, SuccessModal, cx, errMsg, fmtDate, useDebounced, useFetch, useToast } from "./university/ui";
import { useUniConfirm } from "../components/university/UniConfirm";

/* Emplacement : src/pages/CompanyUniversities.jsx
 * Page entreprise : invitations des universités (pipeline), partenaires actifs, offres diffusées.
 * Cible des notifications : /company/universities?highlight=ID  |  /company/universities?tab=offers&highlight=ID */

const COLS = [
  { id: "pending", label: "Invitations", dot: "bg-amber-400", top: "border-t-amber-400" },
  { id: "active", label: "Partenaires", dot: "bg-emerald-400", top: "border-t-emerald-400" },
  { id: "declined", label: "Refusées", dot: "bg-rose-400", top: "border-t-rose-400" },
  { id: "ended", label: "Terminées", dot: "bg-slate-300", top: "border-t-slate-300" },
];

const daysLeft = (d) => {
  if (!d) return null;
  const t = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  const n = new Date(); n.setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
};
const deadlineText = (dl) =>
  dl === null ? "Sans date limite" : dl < 0 ? "Clôturée" : dl === 0 ? "Dernier jour" : dl === 1 ? "Demain" : `${dl} jours restants`;

/* ---------- Progression Invitation → Partenaire → Terminé ---------- */
function Stepper({ status }) {
  const idx = status === "pending" ? 0 : status === "active" ? 1 : status === "ended" ? 2 : -1;
  const labels = ["Invitation", "Partenaire", "Terminé"];
  return (
    <div className="rounded-2xl bg-[#F3F6FC] p-3 dark:bg-white/5">
      <div className="grid grid-cols-3 gap-1.5">
        {labels.map((l, i) => (
          <span key={l} className={cx("h-1 rounded-full",
            status === "declined" ? (i === 0 ? "bg-rose-400" : "bg-slate-200 dark:bg-white/10") : i <= idx ? "bg-[#16B8B1]" : "bg-slate-200 dark:bg-white/10")} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 text-[11px]">
        {labels.map((l, i) => (
          <span key={l} className={cx(i === 0 ? "text-left" : i === 2 ? "text-right" : "text-center",
            i === idx ? "font-semibold text-[#0B1F33] dark:text-white" : "text-slate-400")}>{l}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Carte d'une collaboration ---------- */
function PartnerCard({ p, highlighted, busy, onAccept, onDecline, onEnd, onOffers }) {
  const u = p.university || {};
  const incoming = p.status === "pending" && p.initiated_by === "university";
  const top = COLS.find((c) => c.id === p.status)?.top || "";

  return (
    <article id={`partnership-${p.id}`}
      className={cx("overflow-hidden rounded-[22px] border border-t-[3px] bg-white shadow-[0_1px_2px_rgba(11,31,51,.04)] transition duration-500 dark:bg-[#131E47]", top,
        highlighted ? "border-[#16B8B1] shadow-[0_18px_40px_-18px_rgba(22,184,177,.55)] ring-4 ring-[#16B8B1]/20" : "border-[#E4EBF1] dark:border-white/10")}>
      <div className="space-y-3.5 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={u.name} src={u.logo_url} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold text-[#0B1F33] dark:text-white">{u.name || "Établissement"}</p>
            <p className="truncate text-[12px] text-slate-400">{u.city || "—"}</p>
          </div>
          {incoming && <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10.5px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">Vous invite</span>}
        </div>

        <Stepper status={p.status} />

        {p.message && (
          <p className="rounded-xl bg-[#F8FAFD] px-3.5 py-2.5 text-[12.5px] italic leading-relaxed text-[#526B83] dark:bg-white/5 dark:text-slate-300">« {p.message} »</p>
        )}

        <p className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400">
          <CalendarDays size={14} />
          {p.status === "active" && p.started_at ? `Partenaire depuis le ${fmtDate(p.started_at)}` : `Reçue le ${fmtDate(p.created_at)}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[#E4EBF1] px-4 py-3 dark:border-white/10">
        {incoming && (<>
          <Btn size="sm" loading={busy} onClick={() => onAccept(p)}>Accepter</Btn>
          <Btn size="sm" variant="danger" disabled={busy} onClick={() => onDecline(p)}>Refuser</Btn>
        </>)}
        {p.status === "pending" && !incoming && (<>
          <span className="text-[12px] text-slate-400">En attente de l'établissement</span>
          <Btn size="sm" variant="ghost" className="ml-auto" disabled={busy} onClick={() => onDecline(p)}>Annuler</Btn>
        </>)}
        {p.status === "active" && (<>
          <Btn size="sm" variant="soft" onClick={onOffers}>Voir les offres</Btn>
          <Btn size="sm" variant="ghost" disabled={busy} onClick={() => onEnd(p)}>Mettre fin</Btn>
        </>)}
        {["declined", "ended"].includes(p.status) && <span className="text-[12px] text-slate-400">{LABELS.partnership[p.status]}</span>}
      </div>
    </article>
  );
}

/* ---------- Carte d'une offre diffusée ---------- */
function OfferCard({ o, highlighted }) {
  const navigate = useNavigate();
  const dl = daysLeft(o.deadline);
  const urgent = dl !== null && dl >= 0 && dl <= 7;
  const chip = "inline-flex items-center gap-1.5 rounded-full bg-[#F3F6FC] px-3 py-1 text-[11.5px] font-semibold text-[#526B83] dark:bg-white/5 dark:text-slate-300";
  return (
    <article id={`offer-${o.id}`}
      className={cx("flex flex-col overflow-hidden rounded-[24px] border bg-white shadow-[0_1px_2px_rgba(11,31,51,.04)] transition duration-500 dark:bg-[#131E47]",
        highlighted ? "border-[#16B8B1] shadow-[0_18px_40px_-18px_rgba(22,184,177,.55)] ring-4 ring-[#16B8B1]/20" : "border-[#E4EBF1] dark:border-white/10")}>
      {o.cover_url && <img src={o.cover_url} alt="" className="h-32 w-full object-cover" />}
      <header className="flex items-center gap-3 border-b border-[#E4EBF1] bg-[#F8FAFD] px-4 py-3 dark:border-white/10 dark:bg-white/5">
        <Avatar name={o.university?.name} src={o.university?.logo_url} size={38} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-[#0B1F33] dark:text-white">{o.university?.name}</p>
          <p className="text-[11px] text-slate-400">Diffusée le {fmtDate(o.created_at)}</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#16B8B1]/12 px-2.5 py-1 text-[11px] font-bold text-[#0F9691] dark:text-[#16B8B1]">{LABELS.oppType[o.type] || "Autre"}</span>
      </header>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-[15.5px] font-extrabold leading-snug text-[#0B1F33] dark:text-white">{o.title}</h3>
        {o.description && <p className="line-clamp-3 text-[12.5px] leading-relaxed text-[#526B83] dark:text-slate-300">{o.description}</p>}

        {o.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{o.skills.slice(0, 4).map((s) => <span key={s} className="rounded-full bg-[#16B8B1]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F9691]">{s}</span>)}</div>
        )}

        <div className="flex flex-wrap gap-1.5">
          <span className={chip}><Users size={12} />{o.reach} étudiant{o.reach > 1 ? "s" : ""} touché{o.reach > 1 ? "s" : ""}</span>
          {o.location && <span className={chip}><MapPin size={12} />{o.location}</span>}
          {o.duration && <span className={chip}><Clock size={12} />{o.duration}</span>}
          {o.positions && <span className={chip}><Users size={12} />{o.positions} place{o.positions > 1 ? "s" : ""}</span>}
          {o.program && <span className={chip}><GraduationCap size={12} />{o.program}</span>}
          <span className={cx(chip, urgent && "!bg-amber-100 !text-amber-700")}><Clock size={12} />{deadlineText(dl)}</span>
          {o.scope === "mine" && <span className={cx(chip, "!bg-[#16B8B1]/12 !text-[#0F9691]")}><Sparkles size={12} />Pour votre entreprise</span>}
          {o.attachment_url && <a href={o.attachment_url} target="_blank" rel="noreferrer" className={cx(chip, "hover:!text-[#0F9691]")}><Paperclip size={12} />{o.attachment_name || "Document"}</a>}
          {o.external_url && <a href={o.external_url} target="_blank" rel="noreferrer" className={cx(chip, "hover:!text-[#0F9691]")}><ExternalLink size={12} />Lien</a>}
        </div>

        {o.forwarded?.length > 0 && (
          <div className="rounded-2xl bg-[#16B8B1]/[0.07] p-3">
            <p className="mb-2 text-[12px] font-bold text-[#0F9691]">Candidats recommandés par l'université · {o.forwarded.length}</p>
            <ul className="space-y-2">
              {o.forwarded.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 dark:bg-[#0A1230]">
                  <Avatar name={c.name} src={c.avatar_url} size={32} round="rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-bold text-[#0B1F33] dark:text-white">{c.name}</p>
                    {c.letter && <p className="line-clamp-1 text-[11px] text-slate-400">{c.letter}</p>}
                  </div>
                  {c.cv_url && <a href={c.cv_url} target="_blank" rel="noreferrer" className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#0F9691] hover:bg-[#16B8B1]/10">CV</a>}
                  <button type="button" onClick={() => navigate(`/messages?to=${c.user_id}`)} aria-label={`Contacter ${c.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16B8B1] text-[#0B1F33] transition hover:bg-[#0F9691] hover:text-white"><MessageCircle size={14} /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}

/* ---------- Recherche d'un établissement ---------- */
function FindModal({ open, onClose, known, onSent, notify }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const { data } = useFetch(open ? "/academic/directory" : null, { q: dq }, [open]);
  const [sending, setSending] = useState(null);

  const send = (id) => {
    setSending(id);
    api.post("/company/university-partnerships", { university_id: id })
      .then(() => { setQ(""); onSent(); })
      .catch((e) => notify(errMsg(e), "err"))
      .finally(() => setSending(null));
  };

  return (
    <Modal open={open} onClose={onClose} title="Trouver un établissement" subtitle="Envoyez une demande de partenariat." icon={Search}>
      <Input autoFocus placeholder="Nom ou ville" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-3 grid max-h-[50vh] gap-1.5 overflow-y-auto pr-1">
        {(data?.universities || []).length === 0 && (
          <p className="py-6 text-center text-[12.5px] text-slate-400">{dq ? "Aucun établissement ne correspond." : "Commencez à taper pour chercher."}</p>
        )}
        {(data?.universities || []).map((u) => {
          const st = known.get(u.id);
          return (
            <div key={u.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-[#E4EBF1] transition hover:ring-[#16B8B1]/40 dark:ring-white/10">
              <Avatar name={u.name} src={u.logo_path} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{u.name}</p>
                <p className="text-[11.5px] text-slate-400">{u.city}</p>
              </div>
              {st ? <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-500 dark:bg-white/10">{st === "active" ? "Déjà partenaire" : "Demande en cours"}</span>
                : <Btn size="sm" loading={sending === u.id} onClick={() => send(u.id)}>Demander</Btn>}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ---------- Page ---------- */
export default function CompanyUniversities() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") === "offers" ? "offers" : "collab";
  const highlight = sp.get("highlight");

  const [parts, setParts] = useState(null);
  const [offers, setOffers] = useState(null);
  const [filter, setFilter] = useState("all");
  const [find, setFind] = useState(false);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(null);
  const [flash, setFlash] = useState(null);
  const [toast, notify] = useToast();
  const [confirmNode, ask] = useUniConfirm();
  const scrolled = useRef(null);

  const load = useCallback(() => Promise.all([
    api.get("/company/university-partnerships").then((r) => r.data.partnerships || []).catch(() => null),
    api.get("/company/university-opportunities").then((r) => r.data.opportunities || []).catch(() => []),
  ]).then(([p, o]) => { setParts((prev) => p ?? prev ?? []); setOffers(o); }), []);

  // Mise à jour automatique : toutes les 20 s et au retour sur l'onglet
  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    const f = () => load();
    window.addEventListener("focus", f);
    return () => { clearInterval(t); window.removeEventListener("focus", f); };
  }, [load]);

  // Mise en évidence de l'élément ciblé par la notification
  useEffect(() => {
    if (!highlight || parts === null) return;
    const key = `${tab}-${highlight}`;
    if (scrolled.current === key) return;
    const el = document.getElementById(`${tab === "offers" ? "offer" : "partnership"}-${highlight}`);
    if (!el) return;
    scrolled.current = key;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(String(highlight));
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [highlight, parts, offers, tab]);

  const respond = (p, action) => {
    setBusy(p.id);
    return api.put(`/company/university-partnerships/${p.id}`, { action })
      .then(() => {
        load();
        if (action === "accept") setDone({ title: "Partenariat confirmé", text: `${p.university?.name} a été notifié. Ses offres diffusées apparaîtront dans l'onglet « Offres diffusées ».` });
        else notify(action === "decline" ? "Invitation déclinée" : "Partenariat terminé");
      })
      .catch((e) => notify(errMsg(e), "err"))
      .finally(() => setBusy(null));
  };
  const onDecline = (p) => ask({ title: "Refuser cette invitation ?", text: `${p.university?.name} en sera informé.`, danger: true, confirmLabel: "Confirmer", onYes: () => respond(p, "decline") });
  const onEnd = (p) => ask({ title: "Mettre fin au partenariat ?", text: `Vous ne recevrez plus les offres diffusées par ${p.university?.name}.`, danger: true, confirmLabel: "Mettre fin", onYes: () => respond(p, "end") });

  const list = parts || [];
  const toHandle = list.filter((p) => p.status === "pending" && p.initiated_by === "university");
  const activeCount = list.filter((p) => p.status === "active").length;
  const known = new Map(list.filter((p) => ["pending", "active"].includes(p.status)).map((p) => [p.university_id, p.status]));
  const byStatus = (s) => list.filter((p) => p.status === s);
  const visible = filter === "all" ? COLS : COLS.filter((c) => c.id === filter);
  const setTab = (t) => setSp(t === "offers" ? { tab: "offers" } : {});

  const stat = (value, label) => (
    <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur">
      <p className="text-[22px] font-extrabold leading-none tabular-nums">{value}</p>
      <p className="mt-1 text-[11px] font-medium text-white/70">{label}</p>
    </div>
  );

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1280px] space-y-5 px-3 py-5 font-['Plus_Jakarta_Sans',sans-serif] sm:px-5 lg:px-7">
        {/* En-tête */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0B1F33] via-[#0F3A4A] to-[#0E6B6B] p-6 text-white">
          <span className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-[#16B8B1]/30 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-[#7BE9D3]">Universités</p>
              <h1 className="mt-1 text-[24px] font-extrabold tracking-tight">Collaborations universitaires</h1>
              <p className="mt-1 max-w-xl text-[13px] text-white/70">Invitations des établissements, partenaires actifs et offres diffusées à leurs étudiants.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {stat(toHandle.length, "Invitations à traiter")}
              {stat(activeCount, "Partenaires actifs")}
              {stat((offers || []).length, "Offres diffusées")}
            </div>
          </div>
        </section>

        {/* Bandeau prioritaire */}
        {toHandle.length > 0 && tab === "collab" && (
          <section className="flex flex-wrap items-center gap-3 rounded-[22px] border border-amber-200/70 border-l-4 border-l-amber-400 bg-gradient-to-r from-amber-50 to-white p-4 dark:border-amber-400/20 dark:from-amber-400/10 dark:to-transparent">
            <AlertCircle size={18} className="text-amber-500" />
            <p className="flex-1 text-[13.5px] font-semibold text-[#0B1F33] dark:text-white">
              {toHandle.length} invitation{toHandle.length > 1 ? "s" : ""} en attente de votre réponse
            </p>
            <Btn size="sm" onClick={() => setFilter("pending")}>Voir les invitations</Btn>
          </section>
        )}

        {/* Barre d'outils */}
        <div className="flex flex-wrap items-center gap-3 rounded-[24px] border border-slate-200/80 bg-white p-3 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex rounded-full bg-[#F3F6FC] p-1 dark:bg-white/5">
            {[["collab", "Collaborations", list.length], ["offers", "Offres diffusées", (offers || []).length]].map(([id, label, n]) => (
              <button key={id} type="button" onClick={() => setTab(id)}
                className={cx("inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition",
                  tab === id ? "bg-[#0B1F33] text-white shadow-md dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "text-[#526B83] hover:text-[#0B1F33] dark:text-slate-400")}>
                {label}<span className={cx("rounded-full px-1.5 text-[10.5px] font-bold", tab === id ? "bg-white/20" : "bg-white dark:bg-white/10")}>{n}</span>
              </button>
            ))}
          </div>
          <span className="flex-1" />
          <Btn icon={Search} onClick={() => setFind(true)}>Trouver un établissement</Btn>
        </div>

        {parts === null ? (
          <p className="py-16 text-center text-sm text-slate-400">Chargement…</p>
        ) : tab === "collab" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {[{ id: "all", label: "Toutes", n: list.length }, ...COLS.map((c) => ({ ...c, n: byStatus(c.id).length }))].map((f) => (
                <button key={f.id} type="button" onClick={() => setFilter(f.id)}
                  className={cx("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12.5px] font-semibold transition",
                    filter === f.id ? "border-[#0B1F33] bg-[#0B1F33] text-white dark:border-[#16B8B1] dark:bg-[#16B8B1] dark:text-[#0B1F33]" : "border-[#E4EBF1] bg-white text-[#526B83] hover:border-[#16B8B1] dark:border-white/10 dark:bg-transparent dark:text-slate-300")}>
                  {f.dot && <span className={cx("h-2 w-2 rounded-full", f.dot)} />}{f.label}<span className="text-[11px] opacity-70">{f.n}</span>
                </button>
              ))}
            </div>

            {list.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-slate-300 bg-white dark:border-white/10 dark:bg-white/5">
                <Empty icon={GraduationCap} title="Aucune collaboration pour l'instant"
                  text="Les établissements peuvent vous inviter, ou vous pouvez les solliciter vous-même."
                  action={<Btn size="sm" onClick={() => setFind(true)}>Trouver un établissement</Btn>} />
              </div>
            ) : (
              <div className={cx("grid items-start gap-4", visible.length > 1 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-2 xl:grid-cols-3")}>
                {visible.map((col) => {
                  const rows = byStatus(col.id);
                  return (
                    <div key={col.id} className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <p className="flex items-center gap-2 text-[13px] font-bold text-[#0B1F33] dark:text-white"><span className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />{col.label}</p>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-[#E4EBF1] dark:bg-white/10 dark:ring-white/10">{rows.length}</span>
                      </div>
                      {rows.length === 0 ? (
                        <div className="rounded-[22px] border border-dashed border-slate-300 px-4 py-8 text-center text-[12.5px] text-slate-400 dark:border-white/10">Aucun élément</div>
                      ) : rows.map((p) => (
                        <PartnerCard key={p.id} p={p} busy={busy === p.id} highlighted={tab === "collab" && flash === String(p.id)}
                          onAccept={(x) => respond(x, "accept")} onDecline={onDecline} onEnd={onEnd} onOffers={() => setTab("offers")} />
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (offers || []).length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-slate-300 bg-white dark:border-white/10 dark:bg-white/5">
            <Empty icon={Inbox} title="Aucune offre diffusée"
              text="Quand un établissement partenaire diffuse une offre à ses étudiants, elle apparaît ici avec le nombre d'étudiants touchés." />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((o) => <OfferCard key={o.id} o={o} highlighted={tab === "offers" && flash === String(o.id)} />)}
          </div>
        )}
      </div>

      <FindModal open={find} onClose={() => setFind(false)} known={known} notify={notify}
        onSent={() => { setFind(false); load(); setDone({ title: "Demande envoyée", text: "L'établissement en sera notifié." }); }} />
      <SuccessModal open={!!done} title={done?.title} text={done?.text} onClose={() => setDone(null)} />
      {confirmNode}{toast}
    </AppShell>
  );
}