import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronDown, Inbox, LayoutGrid, List, Loader2, Plus, Search, Zap } from "lucide-react";
import api from "../../services/api";
import { SuccessModal, useToast } from "./ui";
import { useUniConfirm } from "../../components/university/UniConfirm";
import { cx } from "../../components/university/uniShared";
import { Btn, DistBar, FilterPills, Segmented, Tag } from "../../components/university/uniKit";
import UniversityPartners, { InviteModal, META as PARTNERS } from "./UniversityPartners";
import UniversityConventions, { ConventionFormModal, META as CONVENTIONS } from "./UniversityConventions";
import UniversityOpportunities, { DiffuseModal, META as OFFERS } from "./UniversityOpportunities";

/* Emplacement : src/pages/university/UniversityCollaborations.jsx (remplace l'ancien fichier)
 * Même structure que l'espace entreprise : bandeau prioritaire, barre d'outils, pastilles de statut,
 * barre de répartition, puis Pipeline ou Liste. */

const TABS = [
  { id: "partners", label: "Partenaires", key: "part", meta: PARTNERS },
  { id: "conventions", label: "Conventions", key: "conv", meta: CONVENTIONS },
  { id: "offers", label: "Offres diffusées", key: "opp", meta: OFFERS },
];

export default function UniversityCollaborations() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [toast, notify] = useToast();
  const [confirmNode, ask] = useUniConfirm();

  const [data, setData] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("pipeline");
  const [modal, setModal] = useState(null);
  const [done, setDone] = useState(null);

  const tabId = TABS.some((t) => t.id === sp.get("tab")) ? sp.get("tab") : "partners";
  const cur = TABS.find((t) => t.id === tabId);
  const { meta } = cur;

  const loadAll = useCallback(() => {
    setSyncing(true);
    const get = (url, k) => api.get(url).then((r) => r.data[k] || []).catch(() => []);
    return Promise.all([get("/university/partnerships", "partnerships"), get("/university/conventions", "conventions"), get("/university/opportunities", "opportunities")])
      .then(([part, conv, opp]) => setData({ part, conv, opp }))
      .finally(() => setSyncing(false));
  }, []);

  useEffect(() => {
    loadAll();
    api.get("/university/me").then((r) => setCanWrite(["owner", "admin", "internship_office"].includes(r.data?.role))).catch(() => {});
  }, [loadAll]);

  const mutate = (key) => (id, patch) => setData((d) => ({ ...d, [key]: d[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const changeTab = (id, f = "all") => { setSp({ tab: id }); setFilter(f); setType(""); setQ(""); };

  /* --- Données filtrées (recherche + type), puis statut --- */
  const all = data?.[cur.key] || [];
  const ty = meta.types?.some(([v]) => v === type) ? type : "";
  const fl = meta.cols.some((c) => c.id === filter) ? filter : "all";
  const term = q.trim().toLowerCase();
  const base = all.filter((i) => (!term || meta.text(i).toLowerCase().includes(term)) && (!ty || meta.type(i) === ty));
  const counts = Object.fromEntries(meta.cols.map((c) => [c.id, base.filter((i) => meta.status(i) === c.id).length]));
  const total = fl === "all" ? base.length : counts[fl];

  /* --- À traiter en priorité --- */
  const urgent = data ? [
    ...data.conv.filter((c) => c.status === "signed" && c.company_id && !c.started_at)
      .map((c) => ({ k: `c${c.id}`, tag: "Prête à démarrer", text: c.title, go: () => nav(`/conventions/${c.id}`) })),
    ...data.part.filter((p) => p.status === "pending" && p.initiated_by === "company")
      .map((p) => ({ k: `p${p.id}`, tag: "Invitation reçue", text: p.company?.name, go: () => changeTab("partners", "pending") })),
  ] : [];

  const open = () => setModal({ k: tabId === "partners" ? "invite" : tabId === "conventions" ? "conv" : "diffuse", initial: {} });
  const close = () => setModal(null);
  const saved = (msg) => { close(); loadAll(); if (msg) setDone(msg); };

  const common = { items: base, filter: fl, view, canWrite, reload: loadAll, notify, ask };

  return (
    <div className="mx-auto w-full space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Bandeau prioritaire */}
      {urgent.length > 0 && (
        <section className="rounded-[22px] border border-amber-200/70 border-l-4 border-l-amber-400 bg-gradient-to-r from-amber-50 to-white p-5 dark:border-amber-400/20 dark:border-l-amber-400 dark:from-amber-400/10 dark:to-transparent">
          <h2 className="flex items-center gap-2 text-[14px] font-bold text-[#0B3445] dark:text-white">
            <Zap size={16} className="text-amber-500" />À traiter en priorité
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#0B3445]">{urgent.length}</span>
          </h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {urgent.slice(0, 6).map((u) => (
              <button key={u.k} type="button" onClick={u.go} className="flex max-w-xs items-center gap-2.5 rounded-2xl border-0 bg-white/80 ring-1 ring-[#0B3445]/10 px-3 py-2 text-left transition hover:shadow-md dark:border-white/10 dark:bg-white/[0.06]">
                <Tag tone="blue">{u.tag}</Tag>
                <span className="truncate text-[13px] font-semibold text-[#0B3445] dark:text-white">{u.text}</span>
                <ArrowRight size={14} className="shrink-0 text-slate-300" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center gap-3 rounded-[24px] border border-[#0B3445]/10/80 bg-white/75 p-3 dark:border-white/10 dark:bg-white/[0.03]">
        <Segmented value={tabId} onChange={(id) => changeTab(id)}
          options={TABS.map((t) => ({ id: t.id, label: t.label, count: (data?.[t.key] || []).length }))} />

        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={meta.searchHint}
            className="w-full rounded-2xl border border-[#0B3445]/10 bg-white/75 py-3 pl-10 pr-4 text-[13px] outline-none transition focus:border-[#16B8B1] focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white" />
        </div>

        {meta.types && (
          <div className="relative">
            <select value={ty} onChange={(e) => setType(e.target.value)}
              className="appearance-none rounded-2xl border border-[#0B3445]/10 bg-white/75 py-3 pl-4 pr-10 text-[13px] font-medium text-slate-600 outline-none focus:border-[#16B8B1] dark:border-white/10 dark:bg-[#0E1738] dark:text-slate-200">
              <option value="">Tous les types</option>
              {meta.types.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        )}

        <Segmented value={view} onChange={setView} options={[{ id: "pipeline", label: "Pipeline", icon: LayoutGrid }, { id: "list", label: "Liste", icon: List }]} />

        {canWrite && <Btn onClick={open} className="rounded-2xl px-5 py-3"><Plus size={16} />{meta.action}</Btn>}
      </div>

      {/* Pastilles de statut + répartition */}
      <FilterPills value={fl} onChange={setFilter}
        options={[{ id: "all", label: "Toutes", count: base.length }, ...meta.cols.map((c) => ({ id: c.id, label: c.label, count: counts[c.id], dot: c.dot }))]} />
      <DistBar segments={meta.cols.map((c) => ({ id: c.id, dot: c.dot, count: counts[c.id] }))} />

      <div className="flex items-center justify-between gap-3 text-[13px]">
        <p className="flex items-center gap-2 text-slate-400"><Inbox size={14} /><b className="text-[#0B3445] dark:text-white">{total} résultat{total > 1 ? "s" : ""}</b>{meta.desc}</p>
        {syncing && <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400"><Loader2 size={13} className="animate-spin text-[#16B8B1]" />Actualisation…</span>}
      </div>

      {/* Contenu */}
      {data === null ? (
        <p className="py-16 text-center text-sm text-slate-400">Chargement…</p>
      ) : (
        <>
          {tabId === "partners" && <UniversityPartners {...common} onDone={setDone} />}
          {tabId === "conventions" && <UniversityConventions {...common} mutate={mutate("conv")} onEdit={(c) => setModal({ k: "conv", initial: c })} />}
          {tabId === "offers" && <UniversityOpportunities {...common} mutate={mutate("opp")} />}
        </>
      )}

      {/* Modales */}
      {modal?.k === "invite" && <InviteModal onClose={close} onDone={() => saved("Invitation envoyée")} />}
      {modal?.k === "conv" && <ConventionFormModal initial={modal.initial} notify={notify} onClose={close} onSaved={() => saved()} />}
      {modal?.k === "diffuse" && <DiffuseModal notify={notify} onClose={close} onDone={() => saved("Offre diffusée")} />}
      <SuccessModal open={!!done} title={done}
        text={done === "Offre diffusée" ? "Vos étudiants concernés ont été notifiés." : done === "Invitation envoyée" ? "L'entreprise en sera notifiée." : "C'est fait."}
        onClose={() => setDone(null)} />
      {confirmNode}{toast}
    </div>
  );
}