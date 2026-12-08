import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, LoaderCircle, UserRound, ArrowUpRight, MessageSquareText, Send, UserCheck } from "lucide-react";
import {
  Avatar, CARD, EYEBROW, FONT, INK, INSET, MUTED, SUB, BTN_PRIMARY, BTN_QUIET, Pill, RequestStyle, cx, fileUrl,
} from "./RequestKit";

/* Emplacement : src/components/requests/ProposalsList.jsx
 * Propositions d'une demande : candidatures reçues + talents proposés. */

const STATUS_META = {
  sent: { label: "À traiter", tone: "amber", bar: "bg-amber-400" },
  pending: { label: "À traiter", tone: "amber", bar: "bg-amber-400" },
  viewed: { label: "Consultée", tone: "sky", bar: "bg-sky-400" },
  accepted: { label: "Acceptée", tone: "emerald", bar: "bg-emerald-400" },
  rejected: { label: "Refusée", tone: "rose", bar: "bg-rose-400" },
  declined: { label: "Refusée", tone: "rose", bar: "bg-rose-400" },
  withdrawn: { label: "Retirée", tone: "slate", bar: "bg-slate-300" },
};

const groupOf = (status) => {
  const s = String(status || "").toLowerCase();
  if (["sent", "pending", "viewed"].includes(s)) return "todo";
  if (s === "accepted") return "accepted";
  return "closed";
};

const FILTERS = [
  { key: "all", label: "Toutes" },
  { key: "todo", label: "À traiter", dot: "bg-amber-400" },
  { key: "accepted", label: "Acceptées", dot: "bg-emerald-400" },
  { key: "closed", label: "Terminées", dot: "bg-slate-400" },
];

const sentDate = (p) => {
  const raw = p.created_at || p.sent_at;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

export default function ProposalsList({ received = [], sent = [], loading }) {
  const [filter, setFilter] = useState("all");

  const rows = useMemo(
    () => [
      ...received.map((p) => ({ ...p, _dir: "applied" })),
      ...sent.map((p) => ({ ...p, _dir: "proposed" })),
    ],
    [received, sent]
  );

  const visible = rows.filter((p) => filter === "all" || groupOf(p.status) === filter);

  const counts = useMemo(
    () => ({
      all: rows.length,
      todo: rows.filter((p) => groupOf(p.status) === "todo").length,
      accepted: rows.filter((p) => groupOf(p.status) === "accepted").length,
      closed: rows.filter((p) => groupOf(p.status) === "closed").length,
    }),
    [rows]
  );

  if (loading) {
    return (
      <div className={cx("flex flex-col items-center justify-center py-16", FONT)} role="status">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] ring-1 ring-white/90">
          <LoaderCircle className="animate-spin text-[#0F9691]" size={26} />
        </div>
        <p className={cx("mt-3 text-sm font-bold", SUB)}>Chargement des propositions…</p>
      </div>
    );
  }

  return (
    <div className={FONT}>
      <RequestStyle />

      {/* EN-TÊTE : titre + répartition */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={EYEBROW}>Suivi</p>
          <h3 className={cx("mt-0.5 text-[18px] font-extrabold tracking-tight", INK)}>Mes propositions</h3>
          <p className={cx("mt-0.5 text-xs font-medium", SUB)}>Suivez les candidatures et les talents proposés.</p>
        </div>
        <div className={cx(INSET, "flex items-baseline gap-1.5 px-4 py-2")}>
          <span className={cx("text-xl font-extrabold leading-none tabular-nums", INK)}>{rows.length}</span>
          <span className={cx("text-xs font-semibold", SUB)}>proposition{rows.length > 1 ? "s" : ""}</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className={cx(INSET, "rounded-3xl border border-dashed border-[#16B8B1]/35 px-5 py-14 text-center")}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A8EDE8] to-[#BBDFFF] text-[#0B3445] ring-1 ring-white/90">
            <Inbox size={26} />
          </div>
          <h3 className={cx("mt-4 text-base font-extrabold", INK)}>Aucune proposition pour le moment</h3>
          <p className={cx("mx-auto mt-2 max-w-sm text-[13px] font-medium leading-6", SUB)}>
            Les candidatures reçues et les talents auxquels vous envoyez des propositions apparaîtront ici.
          </p>
        </div>
      ) : (
        <>
          {/* FILTRES */}
          <div className="mb-4 overflow-x-auto pb-1">
            <div role="tablist" className="inline-flex min-w-max gap-1 rounded-2xl bg-white/60 p-1.5 ring-1 ring-white/90 dark:bg-white/5 dark:ring-white/10">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(f.key)}
                    className={cx(
                      "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#16B8B1]/30",
                      active
                        ? "bg-gradient-to-br from-[#35E0D6] to-[#16B8B1] text-[#0B1F33] shadow-[0_10px_20px_-12px_rgba(22,184,177,0.9)]"
                        : "text-[#0B3445]/60 hover:bg-white/80 hover:text-[#0F9691] dark:text-slate-400 dark:hover:bg-white/10"
                    )}
                  >
                    {f.dot && !active && <span className={cx("h-2 w-2 rounded-full", f.dot)} />}
                    {f.label}
                    <span className={cx("rounded-md px-1.5 text-[10px] font-extrabold", active ? "bg-white/40" : "bg-[#0B3445]/5 dark:bg-white/10")}>{counts[f.key]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {visible.length === 0 ? (
            <div className={cx(INSET, "rounded-2xl border border-dashed border-[#16B8B1]/35 py-12 text-center")}>
              <Inbox size={25} className="mx-auto text-[#0B3445]/25" />
              <p className={cx("mt-3 text-sm font-bold", SUB)}>Aucun résultat dans cette catégorie</p>
              <button type="button" onClick={() => setFilter("all")} className="mt-3 text-xs font-extrabold text-[#0F9691] hover:underline">
                Voir toutes les propositions
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {visible.map((prop, i) => {
                const status = STATUS_META[String(prop.status || "").toLowerCase()] || STATUS_META.sent;
                const profileId = prop.professional_profile_id ?? prop.profile_id ?? prop.profile?.id;
                const avatar = prop.profile?.user?.avatar_path;
                const name = prop.profile?.user?.name || "Talent";
                const headline = prop.profile?.headline || "Candidat";
                const isApplied = prop._dir === "applied";
                const date = sentDate(prop);

                return (
                  <article
                    key={`${prop._dir}-${prop.id}`}
                    style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                    className={cx(CARD, "rq-rise group relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:ring-[#16B8B1]/40")}
                  >
                    <span className={cx("absolute inset-y-0 left-0 w-1.5", status.bar)} />

                    <div className="p-4 pl-6">
                      {/* Identité + statut */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar src={fileUrl(avatar)} name={name} size={48} icon={UserRound} />
                          <div className="min-w-0">
                            <h4 className={cx("truncate text-sm font-extrabold", INK)}>{name}</h4>
                            <p className={cx("mt-0.5 truncate text-xs font-medium", MUTED)}>{headline}</p>
                          </div>
                        </div>
                        <Pill tone={status.tone} dot className="shrink-0">{status.label}</Pill>
                      </div>

                      {/* Origine + date */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Pill tone={isApplied ? "sky" : "teal"}>
                          {isApplied ? <UserCheck size={12} /> : <Send size={12} />}
                          {isApplied ? "Candidature reçue" : "Talent proposé"}
                        </Pill>
                        {date && <span className={cx("text-[11px] font-semibold", MUTED)}>{isApplied ? "reçue" : "envoyée"} le {date}</span>}
                      </div>

                      {prop.message && (
                        <div className={cx(INSET, "mt-3 flex items-start gap-2.5 px-3.5 py-3")}>
                          <MessageSquareText size={15} className="mt-0.5 shrink-0 text-[#16B8B1]" />
                          <p className={cx("line-clamp-2 text-xs font-medium leading-relaxed", SUB)}>{prop.message}</p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        {profileId ? (
                          <Link to={`/talents/${profileId}`} className={BTN_QUIET}>Voir le profil</Link>
                        ) : (
                          <span />
                        )}
                        <Link to={`/proposals/${prop.id}`} className={cx(BTN_PRIMARY, "min-h-9 px-4 py-2 text-xs")}>
                          Ouvrir la proposition
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
