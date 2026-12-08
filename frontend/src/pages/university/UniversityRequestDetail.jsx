import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, ArrowUpRight, Check, FolderOpen,
  Handshake, Loader2, MapPin, X,
} from "lucide-react";
import api from "../../services/api";
import { useUniConfirm, UniDone } from "../../components/university/UniConfirm";
import {
  CONV_STATUS, Photo, REQ_STATUS, TYPE_LABEL, TYPE_STYLE, cx, errText, fmt, plural,
} from "../../components/university/uniShared";

/* Emplacement : src/pages/university/UniversityRequestDetail.jsx
 * Route : /university/resources/requests/:id (enveloppée dans <UniPage>)
 * Même logique qu'avant ; mise en page totalement refaite en 3 panneaux :
 *   1. Demandeur (entreprise + message)   2. Ressource (détails + étudiants)   3. Décision (actions + suivi) */

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.ts-font,.ts-font *{font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
@keyframes ts-pop{0%{opacity:0;transform:scale(.92) translateY(8px)}100%{opacity:1;transform:none}}
@keyframes ts-fade{from{opacity:0}to{opacity:1}}
@keyframes ts-pulse{0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,.55)}50%{box-shadow:0 0 0 7px rgba(245,158,11,0)}}
.ts-pop{animation:ts-pop .28s cubic-bezier(.2,.9,.3,1.2) both}
.ts-fade{animation:ts-fade .2s ease both}
.ts-wait{animation:ts-pulse 1.8s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.ts-pop,.ts-fade,.ts-wait{animation:none}}
`;

const panel = "rounded-[24px] border border-[#0B3445]/10/80 bg-white/75 dark:border-white/10 dark:bg-[#12364D]";
const eyebrow = "text-[11px] font-bold text-slate-400";
const btnMain = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#16B8B1] px-5 py-3 text-[13px] font-bold text-[#0B3445] transition hover:bg-[#2BD0C9]";
const btnSoft = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B3445]/10 px-4 py-3 text-[13px] font-semibold text-slate-700 transition hover:border-[#16B8B1] hover:text-[#0F9691] dark:border-white/10 dark:text-slate-200";

function ErrorDialog({ text, onClose }) {
  return (
    <div className="ts-font ts-fade fixed inset-0 z-[90] flex items-center justify-center bg-[#0B3445]/70 p-4 backdrop-blur-sm"
      role="dialog" aria-modal="true" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="ts-pop w-full max-w-sm rounded-3xl border border-[#0B3445]/10/70 bg-white/75 p-7 text-center shadow-2xl dark:border-white/10 dark:bg-[#12364D]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500"><AlertTriangle size={26} /></span>
        <h3 className="mt-5 text-lg font-extrabold text-[#0B3445] dark:text-white">Action impossible</h3>
        <p className="mt-2 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{text}</p>
        <button type="button" onClick={onClose} className={`${btnMain} mt-6 w-full`}>Compris</button>
      </div>
    </div>
  );
}

export default function UniversityRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirmNode, ask] = useUniConfirm();

  const [req, setReq] = useState(null);
  const [canWrite, setCanWrite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [done, setDone] = useState(null);
  const [declined, setDeclined] = useState(false);
  const [failure, setFailure] = useState(null);

  const load = useCallback(async () => {
    try {
      const [r, me] = await Promise.all([
        api.get(`/university/resources/requests/${id}`),
        api.get("/university/me").catch(() => ({ data: {} })),
      ]);
      setReq(r.data.request);
      setCanWrite(["owner", "admin", "internship_office"].includes(me.data?.role));
    } catch { setMissing(true); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="animate-spin text-[#16B8B1]" size={28} /></div>;

  if (missing || !req) {
    return (
      <div className="ts-font mx-auto max-w-md py-24 text-center">
        <style>{FONT_CSS}</style>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/10"><Handshake size={26} /></span>
        <h1 className="mt-4 text-lg font-extrabold tracking-tight text-[#0B3445] dark:text-white">Demande introuvable</h1>
        <p className="mt-1 text-sm text-slate-400">Elle est supprimée ou ne concerne pas votre établissement.</p>
        <Link to="/university/resources?tab=requests" className={`${btnMain} mt-6`}><ArrowLeft size={15} />Retour aux demandes</Link>
      </div>
    );
  }

  const offer = req.offer_full;
  const T = TYPE_STYLE[offer?.type] || TYPE_STYLE.autre;
  const [label, cls] = REQ_STATUS[req.status] || REQ_STATUS.declined;
  const students = offer?.students || [];
  const pending = req.status === "pending";
  const showActions = pending && canWrite;
  const accepted = req.status === "accepted";

  const accept = () => ask({
    title: `Accepter la demande de ${req.company?.name} ?`,
    text: `Automatiquement : le partenariat est activé, les ${offer.students_count} étudiant(s) sont placés, des conventions en brouillon sont créées, et chacun est notifié.`,
    confirmLabel: "Accepter et lancer le processus",
    onYes: () => api.put(`/university/resources/requests/${req.id}`, { action: "accept" })
      .then((res) => { setDone(res.data.summary); load(); })
      .catch((e) => setFailure(errText(e))),
  });

  const decline = () => ask({
    title: "Refuser cette demande ?", text: `${req.company?.name} sera informée.`, danger: true, confirmLabel: "Refuser",
    onYes: () => api.put(`/university/resources/requests/${req.id}`, { action: "decline" })
      .then(() => { load(); setDeclined(true); }).catch((e) => setFailure(errText(e))),
  });

  const studentName = (sid) => students.find((s) => s.id === sid)?.name || "Étudiant";

  /* Lignes de détail de la ressource (liste de définitions, pas de tuiles) */
  const details = [
    ["Type", TYPE_LABEL[offer?.type] || "—"],
    ["Étudiants", plural(offer?.students_count || 0, "étudiant", "étudiants")],
    ["Durée", offer?.duration_months ? `${offer.duration_months} mois` : "Non précisée"],
    ["Début souhaité", req.start_date ? fmt(req.start_date) : "Non précisé"],
  ];

  return (
    // 👇 AJOUT DU FOND VERT CLAIR ICI (bg-[#E6F7F6]) + padding
    <div className={cx("ts-font min-h-screen bg-[#E6F7F6] p-4 sm:p-6 dark:bg-[#0B2235]", showActions && "pb-24 xl:pb-6")}>
      <style>{FONT_CSS}</style>

      {/* Fil d'Ariane minimal */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to="/university/resources?tab=requests"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-500 transition hover:text-[#0F9691] dark:text-slate-400">
          <ArrowLeft size={14} />Toutes les demandes
        </Link>
        <span className={cx("inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ring-1", cls)}>{label}</span>
      </div>

      {/* ───────── TROIS PANNEAUX ───────── */}
      <div className="grid items-start gap-4 xl:grid-cols-[290px_minmax(0,1fr)_310px]">

        {/* ═══ PANNEAU 1 : le demandeur ═══ */}
        <div className="space-y-4 xl:sticky xl:top-5">
          <section className={cx(panel, "p-5 text-center")}>
            <p className={eyebrow}>Demandeur</p>
            <div className="mt-4 flex justify-center">
              <Photo src={req.company?.logo_url} name={req.company?.name} size={84} round="rounded-3xl" />
            </div>
            <h2 className="mt-3 text-[16px] font-extrabold text-[#0B3445] dark:text-white">{req.company?.name}</h2>
            <p className="text-[12.5px] text-slate-400">{req.company?.sector || "Entreprise"}</p>
            {req.company?.city && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-500 dark:bg-white/5 dark:text-slate-300">
                <MapPin size={12} />{req.company.city}
              </p>
            )}
            {req.company?.id && (
              <Link to={`/entreprises/${req.company.id}`} className={`${btnSoft} mt-4 w-full !py-2.5 !text-[12.5px]`}>
                Voir le profil public<ArrowUpRight size={13} />
              </Link>
            )}
          </section>

          {/* Message façon bulle de conversation */}
          <section className={cx(panel, "p-5")}>
            <p className={eyebrow}>Son message</p>
            {req.message ? (
              <div className="relative mt-3 rounded-2xl rounded-tl-sm bg-[#16B8B1]/10 p-4 text-[13px] leading-relaxed text-[#0B3445] dark:bg-[#16B8B1]/15 dark:text-slate-100">
                <p className="whitespace-pre-line">{req.message}</p>
                <p className="mt-2 text-[11px] font-medium text-slate-400">{fmt(req.created_at)}</p>
              </div>
            ) : (
              <p className="mt-3 text-[13px] text-slate-400">L'entreprise n'a laissé aucun message.</p>
            )}
          </section>
        </div>

        {/* ═══ PANNEAU 2 : la ressource demandée ═══ */}
        <section className={cx(panel, "min-w-0 overflow-hidden")}>
          <div className="border-b border-[#0B3445]/[0.07] p-5 sm:p-6 dark:border-white/10">
            <p className={eyebrow}>Ressource demandée</p>
            <h1 className="mt-1.5 text-[20px] font-extrabold leading-snug tracking-tight text-[#0B3445] sm:text-[22px] dark:text-white">
              {offer?.title}
            </h1>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
              {req.company?.name} souhaite accueillir {plural(offer?.students_count || 0, "étudiant", "étudiants")}.
            </p>

            <dl className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-6 gap-y-4">
              {details.map(([k, v]) => (
                <div key={k} className="border-l-2 border-[#16B8B1]/40 pl-3">
                  <dt className="text-[11.5px] font-medium text-slate-400">{k}</dt>
                  <dd className="mt-0.5 text-[14px] font-bold text-[#0B3445] dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>

            {offer?.skills?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {offer.skills.map((s) => <span key={s} className={cx("rounded-full px-3 py-1 text-[12px] font-semibold", T.chip)}>{s}</span>)}
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13.5px] font-extrabold text-[#0B3445] dark:text-white">Étudiants concernés</p>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-white/10 dark:text-slate-300">{students.length}</span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-white/10">
              {students.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                  <Photo src={s.avatar_url} name={s.name} size={52} round="rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold text-[#0B3445] dark:text-white">{s.name}</p>
                    <p className="truncate text-[12.5px] text-slate-400">{[s.program, s.level].filter(Boolean).join(" · ") || "—"}</p>
                  </div>
                  <div className="flex gap-2">
                    {s.user_id && <Link to={`/talents/${s.user_id}`} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600 transition hover:bg-[#16B8B1]/15 hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200">Profil<ArrowUpRight size={12} /></Link>}
                    {s.portfolio_slug && <a href={`/portfolio/${s.portfolio_slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600 transition hover:bg-[#16B8B1]/15 hover:text-[#0F9691] dark:bg-white/10 dark:text-slate-200"><FolderOpen size={12} />Portfolio</a>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ═══ PANNEAU 3 : la décision ═══ */}
        <div className="space-y-4 xl:sticky xl:top-5">
          <section className="overflow-hidden rounded-[24px] bg-[#0B2235] p-5 text-white">
            <p className="text-[11px] font-bold text-[#5EE0DA]">Décision</p>

            {pending ? (
              <>
                <p className="mt-3 flex items-center gap-2 text-[15px] font-extrabold">
                  <span className="ts-wait h-2.5 w-2.5 rounded-full bg-amber-400" />Votre réponse est attendue
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">
                  {canWrite
                    ? "Accepter lance tout le processus automatiquement : partenariat, placement des étudiants et conventions."
                    : "Seuls le propriétaire, un administrateur ou le bureau des stages peuvent répondre."}
                </p>
                {showActions && (
                  <div className="mt-4 hidden flex-col gap-2 xl:flex">
                    <button type="button" onClick={accept} className={`${btnMain} w-full`}><Check size={15} />Accepter la demande</button>
                    <button type="button" onClick={decline} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-[13px] font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/20"><X size={15} />Refuser</button>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="mt-3 text-[15px] font-extrabold">{label}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">
                  {accepted ? "La collaboration est lancée. Retrouvez les conventions ci-dessous." : `${req.company?.name} a été informée de la décision.`}
                </p>
              </>
            )}
          </section>

          <section className={cx(panel, "p-5")}>
            <p className={eyebrow}>Suivi</p>
            <ol className="mt-4 space-y-5 border-l-2 border-[#0B3445]/[0.07] pl-5 text-[13px] dark:border-white/10">
              <li className="relative">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-[#16B8B1] ring-4 ring-white dark:ring-[#12364D]" />
                <p className="font-semibold text-[#0B3445] dark:text-white">Demande reçue</p>
                <p className="text-[12px] text-slate-400">{fmt(req.created_at)}</p>
              </li>
              {req.responded_at && (
                <li className="relative">
                  <span className={cx("absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-[#12364D]", accepted ? "bg-[#16B8B1]" : "bg-slate-300")} />
                  <p className="font-semibold text-[#0B3445] dark:text-white">{label}</p>
                  <p className="text-[12px] text-slate-400">{fmt(req.responded_at)}</p>
                </li>
              )}
              {pending && (
                <li className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-amber-400 ring-4 ring-white dark:ring-[#12364D]" />
                  <p className="font-semibold text-amber-600 dark:text-amber-300">En attente de réponse</p>
                </li>
              )}
            </ol>
          </section>

          {accepted && req.conventions?.length > 0 && (
            <section className={cx(panel, "p-5")}>
              <p className={eyebrow}>Collaborations lancées</p>
              <ul className="mt-3 space-y-2">
                {req.conventions.map((c) => {
                  const [cl, cc] = CONV_STATUS[c.status] || CONV_STATUS.draft;
                  return (
                    <li key={c.id}>
                      <Link to={`/conventions/${c.id}`} className="block rounded-xl border border-[#0B3445]/10/80 p-3 transition hover:border-[#16B8B1]/60 hover:bg-[#16B8B1]/[0.04] dark:border-white/10">
                        <span className="block truncate text-[13px] font-bold text-[#0B3445] dark:text-white">{studentName(c.student_id)}</span>
                        <span className="mt-1.5 flex items-center justify-between gap-2">
                          <span className={cx("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", c.started_at ? "bg-teal-50 text-teal-700" : cc)}>{c.started_at ? "En cours" : cl}</span>
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0F9691] dark:text-[#5EE0DA]">Ouvrir<ArrowUpRight size={12} /></span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Barre d'actions : écrans sans le 3e panneau fixe */}
      {showActions && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-[#0B3445]/10 bg-white/95 px-3 py-3 backdrop-blur xl:hidden dark:border-white/10 dark:bg-[#0B2235]/95">
          <button type="button" onClick={decline} className={`${btnSoft} flex-1`}><X size={14} />Refuser</button>
          <button type="button" onClick={accept} className={`${btnMain} flex-1`}><Check size={14} />Accepter</button>
        </div>
      )}

      {confirmNode}
      {failure && <ErrorDialog text={failure} onClose={() => setFailure(null)} />}

      <UniDone open={!!done} title="Collaboration lancée" text={`Votre accord avec ${req.company?.name} est enregistré.`}
        onClose={() => setDone(null)} closeLabel="Rester ici"
        primary={done?.convention_ids?.[0] ? { label: "Ouvrir la convention", onClick: () => navigate(`/conventions/${done.convention_ids[0]}`) } : undefined}>
        {done && (
          <ul className="space-y-2 rounded-2xl bg-white/50 p-4 text-[13px] text-[#0B3445] dark:bg-white/5 dark:text-white">
            <li>✓ {plural(done.students, "étudiant placé", "étudiants placés")}</li>
            <li>✓ {plural(done.conventions, "convention en brouillon créée", "conventions en brouillon créées")}</li>
            <li>✓ {done.partnership_created ? "Partenariat activé" : "Partenariat déjà actif"}</li>
          </ul>
        )}
      </UniDone>

      <UniDone open={declined} title="Demande refusée" text={`${req.company?.name} a été informée de votre décision.`}
        onClose={() => setDeclined(false)} closeLabel="Fermer" />
    </div>
  );
}