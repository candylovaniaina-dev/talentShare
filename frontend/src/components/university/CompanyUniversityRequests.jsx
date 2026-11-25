import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api from "../../services/api";
import { Avatar, Badge, Btn, Empty, Input, Modal, errMsg, partnerTone, LABELS, useDebounced, useFetch, useToast } from "../../pages/university/ui";

/** Panneau entreprise : accepter / demander un partenariat avec un établissement.
 *  À placer dans CompanyProfile.jsx ou Collaborations.jsx.
 *  Emplacement : src/components/university/CompanyUniversityRequests.jsx */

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

const uniId = (p) => p.university?.id ?? p.university_id;
/* L'API des partenariats renvoie `logo_url` (URL complète) ; l'annuaire renvoie `logo_path` (chemin relatif). */
const uniLogo = (u) => u?.logo_url || u?.logo_path || null;

function Group({ title, hint, count, children }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{title}</h4>
        <span className="text-[11px] text-slate-400">{hint || count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

export default function CompanyUniversityRequests() {
  useJakartaFont();

  const { data, reload } = useFetch("/company/university-partnerships");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const { data: dir } = useFetch(open ? "/academic/directory" : null, { q: dq }, [open]);
  const [toast, notify] = useToast();
  const [endingId, setEndingId] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const respond = (id, action) =>
    api
      .put(`/company/university-partnerships/${id}`, { action })
      .then(() => {
        reload();
        notify(action === "accept" ? "Partenariat accepté" : action === "decline" ? "Demande refusée" : "Partenariat terminé");
      })
      .catch((e) => notify(errMsg(e), "err"));

  const request = (university_id) =>
    api
      .post("/company/university-partnerships", { university_id })
      .then(() => { setOpen(false); setQ(""); reload(); notify("Demande envoyée"); })
      .catch((e) => notify(errMsg(e), "err"));

  // Confirmation en deux temps, sans fenêtre du navigateur
  const askEnd = (id) => {
    if (endingId === id) {
      clearTimeout(timer.current);
      setEndingId(null);
      respond(id, "end");
      return;
    }
    setEndingId(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setEndingId(null), 4000);
  };

  const rows = data?.partnerships || [];

  // Regroupement automatique par ce qu'il faut faire
  const groups = useMemo(() => {
    const toHandle = rows.filter((p) => p.status === "pending" && p.initiated_by === "university");
    const waiting = rows.filter((p) => p.status === "pending" && p.initiated_by !== "university");
    const active = rows.filter((p) => p.status === "active");
    const others = rows.filter((p) => !["pending", "active"].includes(p.status));
    return { toHandle, waiting, active, others };
  }, [rows]);

  const known = useMemo(
    () => new Map(rows.filter((p) => ["pending", "active"].includes(p.status)).map((p) => [uniId(p), p.status])),
    [rows]
  );

  const Row = ({ p, children, highlight }) => (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-3 ring-1 transition ${
        highlight
          ? "bg-amber-50/70 ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/20"
          : "bg-white ring-slate-200/70 hover:ring-[#16B8B1]/40 dark:bg-white/[0.04] dark:ring-white/10"
      }`}
    >
      <Avatar name={p.university?.name} src={uniLogo(p.university)} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{p.university?.name}</p>
        <p className="text-[11.5px] text-slate-400">{p.university?.city || "—"}</p>
      </div>
      {children}
    </div>
  );

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5 font-['Plus_Jakarta_Sans',sans-serif] dark:border-white/10 dark:bg-[#0F2A40]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[#0B1F33] dark:text-white">Universités partenaires</h3>
          <p className="mt-0.5 text-[12px] text-slate-400">Accueillez des stagiaires et recrutez des jeunes diplômés.</p>
        </div>
        <Btn size="sm" variant="ghost" onClick={() => setOpen(true)}>Trouver un établissement</Btn>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4">
          <Empty title="Aucun partenariat" text="Les établissements peuvent vous inviter, ou vous pouvez les solliciter." />
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {groups.toHandle.length > 0 && (
            <Group title="À traiter" hint="Réponse attendue">
              {groups.toHandle.map((p) => (
                <Row key={p.id} p={p} highlight>
                  <span className="text-[11.5px] font-medium text-amber-700 dark:text-amber-300">Vous invite</span>
                  <Btn size="sm" onClick={() => respond(p.id, "accept")}>Accepter</Btn>
                  <Btn size="sm" variant="danger" onClick={() => respond(p.id, "decline")}>Refuser</Btn>
                </Row>
              ))}
            </Group>
          )}

          {groups.active.length > 0 && (
            <Group title="Partenaires actifs" count={groups.active.length}>
              {groups.active.map((p) => (
                <Row key={p.id} p={p}>
                  <Badge tone={partnerTone[p.status]}>{LABELS.partnership[p.status]}</Badge>
                  <button
                    type="button"
                    onClick={() => askEnd(p.id)}
                    className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
                      endingId === p.id ? "bg-rose-600 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-white/5"
                    }`}
                  >
                    {endingId === p.id ? "Confirmer la fin ?" : "Mettre fin"}
                  </button>
                </Row>
              ))}
            </Group>
          )}

          {groups.waiting.length > 0 && (
            <Group title="Demandes envoyées" count={groups.waiting.length}>
              {groups.waiting.map((p) => (
                <Row key={p.id} p={p}>
                  <Badge tone={partnerTone[p.status]}>{LABELS.partnership[p.status]}</Badge>
                  <span className="text-[11.5px] text-slate-400">En attente de l'établissement</span>
                </Row>
              ))}
            </Group>
          )}

          {groups.others.length > 0 && (
            <Group title="Historique" count={groups.others.length}>
              {groups.others.map((p) => (
                <Row key={p.id} p={p}>
                  <Badge tone={partnerTone[p.status]}>{LABELS.partnership[p.status]}</Badge>
                </Row>
              ))}
            </Group>
          )}
        </div>
      )}

      {/* Accès à la page complète (pipeline, offres diffusées) */}
      <Link to="/company/universities"
        className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[12px] font-semibold text-[#0F9691] transition hover:text-[#0B1F33] dark:border-white/10 dark:text-[#16B8B1] dark:hover:text-white">
        Ouvrir les collaborations universitaires <ArrowRight size={14} />
      </Link>

      <Modal open={open} onClose={() => { setOpen(false); setQ(""); }} title="Trouver un établissement" subtitle="Envoyez une demande de partenariat.">
        <Input autoFocus placeholder="Nom ou ville" value={q} onChange={(e) => setQ(e.target.value)} />

        <div className="mt-3 grid max-h-[50vh] gap-1.5 overflow-y-auto pr-1">
          {(dir?.universities || []).length === 0 && (
            <p className="py-6 text-center text-[12.5px] text-slate-400">
              {dq ? "Aucun établissement ne correspond à cette recherche." : "Commencez à taper pour chercher."}
            </p>
          )}
          {(dir?.universities || []).map((u) => {
            const state = known.get(u.id);
            return (
              <div key={u.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-[#E4EBF1] transition hover:ring-[#16B8B1]/40 dark:ring-white/10">
                <Avatar name={u.name} src={uniLogo(u)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#0B1F33] dark:text-white">{u.name}</p>
                  <p className="text-[11.5px] text-slate-400">{u.city}</p>
                </div>
                {state ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-300">
                    {state === "active" ? "Déjà partenaire" : "Demande en cours"}
                  </span>
                ) : (
                  <Btn size="sm" onClick={() => request(u.id)}>Demander</Btn>
                )}
              </div>
            );
          })}
        </div>
      </Modal>
      {toast}
    </section>
  );
}