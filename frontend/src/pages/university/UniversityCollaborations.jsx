import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronRight, LayoutGrid, List, Plus, RefreshCw, Search,
  Handshake, FileSignature, Megaphone, Clock, AlertTriangle,
} from "lucide-react";
import api from "../../services/api";
import { SuccessModal } from "./ui";
import { useUniConfirm } from "../../components/university/UniConfirm";
import { cx } from "../../components/university/uniShared";
import { Btn, Modal } from "../../components/university/uniKit";
import UniversityPartners, { META as PARTNERS } from "./UniversityPartners";
import UniversityConventions, { META as CONVENTIONS } from "./UniversityConventions";
import UniversityOpportunities, { META as OFFERS } from "./UniversityOpportunities";
import { DiffuseModal } from "./DiffuseModal";
import { InviteModal } from "./InviteModal";
import { ConventionFormModal } from "./ConventionFormModal";

/* src/pages/university/UniversityCollaborations.jsx */

const TABS = [
  { id: "partners", label: "Partenaires", key: "part", icon: Handshake, meta: PARTNERS, modal: "invite" },
  { id: "conventions", label: "Conventions", key: "conv", icon: FileSignature, meta: CONVENTIONS, modal: "conv" },
  { id: "offers", label: "Offres diffusées", key: "opp", icon: Megaphone, meta: OFFERS, modal: "diffuse" },
];

const GLASS =
  "rounded-3xl border border-white bg-white/80 shadow-[0_18px_44px_-30px_rgba(11,52,69,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.05]";

const TOOL =
  "rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/5";

const KPI = [
  { key: "part", label: "Partenaires actifs", icon: Handshake, tint: "bg-[#D9F5F3] text-[#0F9691] dark:bg-teal-400/10 dark:text-teal-300" },
  { key: "conv", label: "Conventions signées", icon: FileSignature, tint: "bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300" },
  { key: "opp", label: "Offres diffusées", icon: Megaphone, tint: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300" },
  { key: "pending", label: "Invitations à traiter", icon: Clock, tint: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300" },
];

export default function UniversityCollaborations() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [confirmNode, ask] = useUniConfirm();
  const searchRef = useRef(null);
  const [data, setData] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState(() => localStorage.getItem("uni_collab_view") || "pipeline");
  const [modal, setModal] = useState(null);
  const [done, setDone] = useState(null);
  const [notice, setNotice] = useState(null);

  const cur = TABS.find((t) => t.id === sp.get("tab")) || TABS[0];
  const { meta } = cur;

  const loadAll = useCallback(() => {
    setSyncing(true);
    const get = (url, k) =>
      api.get(url).then((r) => r.data[k] || []).catch(() => null);
    return Promise.all([
      get("/university/partnerships", "partnerships"),
      get("/university/conventions", "conventions"),
      get("/university/opportunities", "opportunities"),
    ])
      .then(([part, conv, opp]) =>
        setData((d) => ({
          part: part ?? d?.part ?? [],
          conv: conv ?? d?.conv ?? [],
          opp: opp ?? d?.opp ?? [],
        }))
      )
      .finally(() => setSyncing(false));
  }, []);

  useEffect(() => {
    loadAll();
    api
      .get("/university/me")
      .then((r) =>
        setCanWrite(
          ["owner", "admin", "internship_office"].includes(r.data?.role)
        )
      )
      .catch(() => {});
    window.addEventListener("focus", loadAll);
    const onKey = (e) => {
      if (
        e.key === "/" &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("focus", loadAll);
      window.removeEventListener("keydown", onKey);
    };
  }, [loadAll]);

  useEffect(() => localStorage.setItem("uni_collab_view", view), [view]);

  const mutate = (key) => (id, patch) =>
    setData((d) => ({
      ...d,
      [key]: d[key].map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));

  const changeTab = (id, f = "all") => {
    setSp({ tab: id });
    setFilter(f);
    setType("");
    setQ("");
  };

  const all = data?.[cur.key] || [];
  const ty = meta.types?.some(([v]) => v === type) ? type : "";
  const fl = meta.cols.some((c) => c.id === filter) ? filter : "all";
  const term = q.trim().toLowerCase();
  const base = all.filter(
    (i) =>
      (!term || meta.text(i).toLowerCase().includes(term)) &&
      (!ty || meta.type(i) === ty)
  );

  const stages = [
    { id: "all", label: "Toutes", dot: "bg-[#16B8B1]", count: base.length },
    ...meta.cols.map((c) => ({
      ...c,
      count: base.filter((i) => meta.status(i) === c.id).length,
    })),
  ];

  const urgent = data
    ? [
        ...data.conv
          .filter((c) => c.status === "signed" && c.company_id && !c.started_at)
          .map((c) => ({
            k: `c${c.id}`,
            tag: "Convention prête à démarrer",
            text: c.student?.full_name || c.title,
            go: () => nav(`/conventions/${c.id}`),
          })),
        ...data.part
          .filter((p) => p.status === "pending" && p.initiated_by === "company")
          .map((p) => ({
            k: `p${p.id}`,
            tag: "Invitation reçue",
            text: p.company?.name,
            go: () => changeTab("partners", "pending"),
          })),
      ]
    : [];

  const pendingInvites = data
    ? data.part.filter(
        (p) => p.status === "pending" && p.initiated_by === "company"
      ).length
    : 0;

  const kpiValues = {
    part: data?.part.filter((p) => p.status === "active").length ?? 0,
    conv: data?.conv.filter((c) => c.status === "signed").length ?? 0,
    opp: data?.opp.length ?? 0,
    pending: pendingInvites,
  };

  const kpiHints = {
    part: `${data?.part.length ?? 0} au total`,
    conv: `${data?.conv.filter((c) => c.status === "draft").length ?? 0} brouillon(s)`,
    opp: "Visibles par vos étudiants",
    pending: pendingInvites ? "Réponse attendue" : "Tout est à jour",
  };

  const create = () => setModal({ k: cur.modal, initial: {} });
  const close = () => setModal(null);
  const saved = (msg) => {
    close();
    loadAll();
    setDone(msg);
  };
  const notify = (msg) => setNotice(msg);
  const common = { items: base, filter: fl, view, canWrite, reload: loadAll, notify, ask };

  return (
    <div className="w-full space-y-5 font-['Plus_Jakarta_Sans',sans-serif] text-[#0B2235] antialiased dark:text-white">
      {/* Masquer la scrollbar des onglets */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* ===== Résumé : une seule barre, quatre repères ===== */}
      <div className={cx(GLASS, "grid grid-cols-2 divide-[#DCEAF2] overflow-hidden max-lg:divide-y lg:grid-cols-4 lg:divide-x dark:divide-white/10")}>
        {KPI.map(({ key, label, icon: Icon, tint }) => (
          <div key={key} className="flex items-center gap-3.5 px-5 py-4">
            <span className={cx("relative grid h-10 w-10 shrink-0 place-items-center rounded-full", tint)}>
              <Icon size={18} strokeWidth={2} />
              {key === "pending" && pendingInvites > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0E2A3D]" />
              )}
            </span>
            <div className="min-w-0">
              <p className="flex items-baseline gap-2">
                <span className="text-[22px] font-extrabold leading-none" tabular-nums>{kpiValues[key]}</span>
                <span className="truncate text-[13px] font-semibold">{label}</span>
              </p>
              <p className="mt-1 truncate text-[12px] text-slate-400">{kpiHints[key]}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ===== Carte principale ===== */}
      <section className={cx(GLASS, "overflow-hidden")}>
        <div className="flex flex-wrap items-center gap-3 px-5 pt-3">
          <nav className="no-scrollbar flex gap-7 overflow-x-auto">
            {TABS.map((t) => {
              const active = t.id === cur.id;
              const n = data?.[t.key].length ?? 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => changeTab(t.id)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative flex items-center gap-2 whitespace-nowrap pb-3 pt-2 text-[14px] font-extrabold transition",
                    active ? "text-[#0F7F7A] dark:text-[#65E2CB]" : "text-slate-400 hover:text-[#0F9691]"
                  )}
                >
                  {t.label}
                  <span className={cx("grid h-5 min-w-[22px] tabular-nums place-items-center rounded-full px-1.5 text-[12px] font-semibold", active ? "bg-[#16B8B1] text-white" : "bg-[#D9F5F3] text-[#0F9691] dark:bg-white/10 dark:text-slate-300")}>
                    {n}
                  </span>
                  {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#16B8B1]" />}
                </button>
              );
            })}
          </nav>

          {canWrite && (
            <button
              type="button"
              onClick={create}
              className="ml-auto mb-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#1CC7C0] to-[#0F9691] px-4 py-2 text-[13px] font-bold text-white shadow-[0_10px_20px_-10px_rgba(15,150,145,0.9)] transition hover:brightness-105 active:scale-[0.98]"
            >
              <Plus size={15} strokeWidth={2.4} />
              {meta.action}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#DCEAF2] px-5 py-3 dark:border-white/10">
          <label className={cx(TOOL, "flex min-w-[220px] flex-1 items-center gap-2 px-3 py-2 focus-within:ring-2 focus-within:ring-[#16B8B1] sm:max-w-xs")}>
            <Search size={15} className="text-slate-400" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={meta.searchHint}
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400"
            />
            <kbd className="rounded border border-slate-200 px-1.5 text-[11px] text-slate-400 dark:border-white/10">/</kbd>
          </label>

          {meta.types && (
            <select value={ty} onChange={(e) => setType(e.target.value)} className={cx(TOOL, "px-3 py-2 text-[13px] outline-none dark:bg-[#0B2234]")}>
              <option value="">Tous les types</option>
              {meta.types.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          )}

          <div className="ml-auto flex items-center gap-2">
            <div className={cx(TOOL, "flex p-1")}>
              {[
                ["pipeline", LayoutGrid, "Pipeline"],
                ["list", List, "Liste"],
              ].map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={view === id}
                  onClick={() => setView(id)}
                  className={cx("rounded-lg p-1.5 transition", view === id ? "bg-[#16B8B1] text-white shadow" : "text-slate-400 hover:text-[#0F9691]")}
                >
                  <Icon size={15} strokeWidth={2.2} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadAll}
              aria-label="Actualiser"
              title="Actualiser"
              className={cx(TOOL, "grid h-9 w-9 place-items-center text-slate-500 transition hover:text-[#0F9691]")}
            >
              <RefreshCw size={15} className={syncing ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* Filtres par statut : pastilles */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-[#DCEAF2] bg-[#F1F8FC]/60 px-5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
          {stages.map((s) => {
            const on = fl === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setFilter(s.id)}
                aria-pressed={on}
                className={cx(
                  "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-bold ring-1 transition",
                  on
                    ? "bg-[#D9F5F3] text-[#0F7F7A] ring-[#16B8B1]/40 dark:bg-[#16B8B1]/20 dark:text-[#5EE0DA]"
                    : "bg-white text-slate-500 ring-[#DCEAF2] hover:text-[#0F9691] dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                )}
              >
                <i className={cx("h-2 w-2 rounded-full", s.dot)} />
                {s.label}
                <span className={cx("rounded-full px-1.5 text-[12px]", on ? "bg-white/70 dark:bg-white/10" : "bg-[#F1F8FC] text-slate-400 dark:bg-white/10")}>{s.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ===== Alertes urgentes ===== */}
      {urgent.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-50 to-amber-50/60 p-2.5 shadow-sm dark:border-amber-400/30 dark:from-amber-400/10 dark:to-amber-400/5">
          <span className="flex shrink-0 items-center gap-1.5 px-2 text-[13px] font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle size={15} />
            À traiter ({urgent.length})
          </span>
          {urgent.map((u) => (
            <button
              key={u.k}
              type="button"
              onClick={u.go}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-[12.5px] font-semibold shadow-sm ring-1 ring-amber-200/70 transition hover:bg-amber-100 dark:bg-white/10 dark:ring-amber-400/20"
            >
              <span className="text-slate-500 dark:text-slate-400">{u.tag}</span>
              <span className="max-w-[200px] truncate font-bold text-[#0B2235] dark:text-white">
                {u.text}
              </span>
              <ChevronRight size={14} className="text-amber-600" />
            </button>
          ))}
        </div>
      )}

      {/* ===== Contenu de l'onglet actif ===== */}
      {data === null ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-3xl bg-white/70 dark:bg-white/5"
            />
          ))}
        </div>
      ) : (
        <>
          {cur.id === "partners" && (
            <UniversityPartners {...common} onDone={setDone} onCreate={create} />
          )}
          {cur.id === "conventions" && (
            <UniversityConventions
              {...common}
              mutate={mutate("conv")}
              onEdit={(c) => setModal({ k: "conv", initial: c })}
            />
          )}
          {cur.id === "offers" && (
            <UniversityOpportunities {...common} mutate={mutate("opp")} />
          )}
        </>
      )}

      {/* ===== Modales ===== */}
      {modal?.k === "invite" && (
        <InviteModal onClose={close} onDone={() => saved("Invitation envoyée")} />
      )}
      {modal?.k === "conv" && (
        <ConventionFormModal
          initial={modal.initial}
          notify={notify}
          onClose={close}
          onSaved={() => saved("Convention enregistrée")}
        />
      )}
      {modal?.k === "diffuse" && (
        <DiffuseModal
          notify={notify}
          onClose={close}
          onDone={() => saved("Offre diffusée")}
        />
      )}
      {notice && (
        <Modal
          open
          onClose={() => setNotice(null)}
          title="Information"
          footer={<Btn onClick={() => setNotice(null)}>Compris</Btn>}
        >
          <p className="text-[13px] font-bold">{notice}</p>
        </Modal>
      )}
      <SuccessModal
        open={!!done}
        title={done}
        onClose={() => setDone(null)}
        text={
          done === "Offre diffusée"
            ? "Vos étudiants concernés ont été notifiés."
            : done === "Invitation envoyée"
            ? "L'entreprise en sera notifiée."
            : "C'est fait."
        }
      />
      {confirmNode}
    </div>
  );
}