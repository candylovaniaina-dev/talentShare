import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, LoaderCircle, UserRound, ArrowUpRight, MessageSquareText } from "lucide-react";
import api from "../../services/api";

const BASE_URL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

const fileUrl = (p) =>
  !p ? null : /^https?:/.test(p) ? p : `${BASE_URL}/storage/${p}`;

const STATUS_META = {
  sent: { label: "À traiter", text: "text-amber-700 dark:text-amber-300", bg: "bg-amber-50 dark:bg-amber-400/10", dot: "bg-amber-500", bar: "bg-amber-400" },
  pending: { label: "À traiter", text: "text-amber-700 dark:text-amber-300", bg: "bg-amber-50 dark:bg-amber-400/10", dot: "bg-amber-500", bar: "bg-amber-400" },
  viewed: { label: "Consultée", text: "text-sky-700 dark:text-sky-300", bg: "bg-sky-50 dark:bg-sky-400/10", dot: "bg-sky-500", bar: "bg-sky-400" },
  accepted: { label: "Acceptée", text: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-400/10", dot: "bg-emerald-500", bar: "bg-emerald-400" },
  rejected: { label: "Refusée", text: "text-rose-700 dark:text-rose-300", bg: "bg-rose-50 dark:bg-rose-400/10", dot: "bg-rose-500", bar: "bg-rose-400" },
  declined: { label: "Refusée", text: "text-rose-700 dark:text-rose-300", bg: "bg-rose-50 dark:bg-rose-400/10", dot: "bg-rose-500", bar: "bg-rose-400" },
  withdrawn: { label: "Retirée", text: "text-slate-600 dark:text-slate-300", bg: "bg-slate-100 dark:bg-white/10", dot: "bg-slate-400", bar: "bg-slate-300" },
};

const groupOf = (status) => {
  const s = String(status || "").toLowerCase();
  if (["sent", "pending", "viewed"].includes(s)) return "todo";
  if (s === "accepted") return "accepted";
  return "closed";
};

const FILTERS = [
  { key: "all", label: "Toutes" },
  { key: "todo", label: "À traiter" },
  { key: "accepted", label: "Acceptées" },
  { key: "closed", label: "Terminées" },
];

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
      <div className="flex flex-col items-center justify-center py-16 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F8F7] dark:bg-[#16B8B1]/10">
          <LoaderCircle className="animate-spin text-[#16B8B1]" size={26} />
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-500">Chargement des propositions…</p>
      </div>
    );
  }

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      {/* EN-TÊTE */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-[#0B1F33] dark:text-white">
            Mes propositions
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Suivez les candidatures et les talents proposés.
          </p>
        </div>

        <div className="flex items-baseline gap-1.5 rounded-2xl bg-[#0B1F33] px-4 py-2 text-white dark:bg-[#16B8B1] dark:text-[#0B1F33]">
          <span className="text-xl font-extrabold leading-none">{rows.length}</span>
          <span className="text-xs font-semibold opacity-80">
            proposition{rows.length > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-5 py-14 text-center dark:border-white/10 dark:bg-white/[0.02]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F8F7] text-[#0F9691] dark:bg-[#16B8B1]/10 dark:text-[#16B8B1]">
            <Inbox size={26} />
          </div>
          <h3 className="mt-4 text-base font-extrabold text-[#0B1F33] dark:text-white">
            Aucune proposition pour le moment
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
            Les candidatures reçues et les talents auxquels vous envoyez des propositions apparaîtront ici.
          </p>
        </div>
      ) : (
        <>
          {/* FILTRES */}
          <div className="mb-4 overflow-x-auto pb-1">
            <div className="flex min-w-max items-center gap-2">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1] ${
                      active
                        ? "border-[#0B1F33] bg-[#0B1F33] text-white dark:border-[#16B8B1] dark:bg-[#16B8B1] dark:text-[#0B1F33]"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#16B8B1]/50 hover:text-[#0B1F33] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    {f.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white/20" : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                      }`}
                    >
                      {counts[f.key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center dark:border-white/10 dark:bg-transparent">
              <Inbox size={25} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                Aucun résultat dans cette catégorie
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-3 text-xs font-bold text-[#0F9691] hover:underline"
              >
                Voir toutes les propositions
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {visible.map((prop) => {
                const status =
                  STATUS_META[String(prop.status || "").toLowerCase()] || STATUS_META.sent;

                const profileId =
                  prop.professional_profile_id ?? prop.profile_id ?? prop.profile?.id;

                const avatar = prop.profile?.user?.avatar_path;
                const name = prop.profile?.user?.name || "Talent";
                const headline = prop.profile?.headline || "Candidat";
                const isApplied = prop._dir === "applied";

                return (
                  <article
                    key={`${prop._dir}-${prop.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-shadow duration-200 hover:shadow-[0_10px_30px_-12px_rgba(11,31,51,0.18)] dark:border-white/10 dark:bg-[#0F2536]"
                  >
                    <span className={`absolute inset-y-0 left-0 w-1 ${status.bar}`} />

                    <div className="p-4 pl-5">
                      {/* Ligne 1 : identité + statut */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-white/10">
                            {avatar ? (
                              <img src={fileUrl(avatar)} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <UserRound size={22} className="text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-extrabold text-[#0B1F33] dark:text-white">{name}</h4>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{headline}</p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${status.bg} ${status.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      </div>

                      {/* Ligne 2 : type + message */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isApplied
                              ? "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
                              : "bg-[#E8F8F7] text-[#0B6F6B] dark:bg-[#16B8B1]/10 dark:text-[#7CF0EA]"
                          }`}
                        >
                          {isApplied ? "Candidature reçue" : "Talent proposé"}
                        </span>
                      </div>

                      {prop.message && (
                        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-white/[0.04]">
                          <MessageSquareText size={15} className="mt-0.5 shrink-0 text-slate-400" />
                          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {prop.message}
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        {profileId ? (
                          <Link
                            to={`/talents/${profileId}`}
                            className="inline-flex items-center rounded-xl px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F9691] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-[#16B8B1]"
                          >
                            Voir le profil
                          </Link>
                        ) : (
                          <span />
                        )}

                        <Link
                          to={`/proposals/${prop.id}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F33] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#123A50] dark:bg-[#16B8B1] dark:text-[#0B1F33] dark:hover:bg-[#36D0C8]"
                        >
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