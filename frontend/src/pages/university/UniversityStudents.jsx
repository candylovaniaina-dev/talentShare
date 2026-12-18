import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileUp, LayoutGrid, List, Search, UserPlus, X } from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Empty, ErrorState, LABELS, LEVEL_OPTIONS, Input, Modal, PageHead, Select, Spinner, SuccessModal,
  errMsg, fmtDate, placeTone, useDebounced, useFetch, useToast, verifTone,
} from "./ui";
import UniversityBroadcast from "./UniversityBroadcast";
import StudentDrawer from "./StudentDrawer";
import StudentAddModal from "./StudentAddModal";

export default function UniversityStudents() {
  const [sp] = useSearchParams();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [filters, setFilters] = useState({ verification_status: sp.get("verification_status") || "", placement_status: "", program_id: "", level: "" });
  const [page, setPage] = useState(1);
  const [view, setView] = useState("cards");
  const params = { search: q || undefined, page, per_page: 12, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
  const { data, loading, error, reload } = useFetch("/university/students", params);
  const { data: acad } = useFetch("/university/academic");
  const { data: me } = useFetch("/university/me");
  const canWrite = ["owner", "admin", "internship_office"].includes(me?.role);
  const programs = acad?.programs || [];

  const [open, setOpen] = useState(null); // "add" | "import"
  const [selected, setSelected] = useState(null);
  const [toast, notify] = useToast();
  const [done, setDone] = useState(null); // { title, text }
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  const [fileName, setFileName] = useState("");
  const [report, setReport] = useState(null);

  useEffect(() => setPage(1), [q, filters]);
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  const importCsv = async () => {
    const f = fileRef.current?.files?.[0]; if (!f) return;
    const fd = new FormData(); fd.append("file", f); setBusy(true);
    try {
      const { data: r } = await api.post("/university/students/import", fd);
      setReport(r);
      reload();
      // Sans erreur : on confirme dans une fenêtre de succès ; sinon le détail reste affiché
      if (!r.errors?.length) {
        setOpen(null);
        setDone({ title: "Import terminé", text: `${r.created} étudiant(s) importé(s), ${r.skipped} ignoré(s) (déjà référencés).` });
      }
    } catch (e) { notify(errMsg(e), "err"); } finally { setBusy(false); }
  };

  const rows = data?.data || [];
  const total = data?.total ?? 0;
  const active = !!search || Object.values(filters).some(Boolean);
  const reset = () => { setSearch(""); setFilters({ verification_status: "", placement_status: "", program_id: "", level: "" }); };
  const open_ = (id) => (e) => { if (e.type === "click" || e.key === "Enter") setSelected(id); };
  const identity = (s, size) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={s.full_name} src={s.user?.avatar_path} size={size} round="rounded-2xl" />
      <div className="min-w-0">
        <p className="truncate font-semibold text-[#0B2235] dark:text-white">{s.full_name}</p>
        <p className="truncate text-[11.5px] text-[#7890A8]">{s.email || s.student_number || "—"}</p>
      </div>
    </div>
  );
  const verif = (s) => <Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge>;
  const place = (s) => <Badge tone={placeTone[s.placement_status]}>{LABELS.placement[s.placement_status]}</Badge>;
  const surface = "border border-[#DCEAF2] bg-white/90 shadow-[0_10px_30px_-18px_rgba(11,34,53,0.25)] dark:border-white/10 dark:bg-white/5";
  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <PageHead title="Étudiants" subtitle="Référencez vos étudiants, certifiez leur statut et suivez leur insertion."
        actions={canWrite && <><UniversityBroadcast programs={programs} /><Btn variant="ghost" icon={FileUp} onClick={() => { setReport(null); setFileName(""); setOpen("import"); }}>Importer un CSV</Btn><Btn icon={UserPlus} onClick={() => setOpen("add")}>Ajouter des étudiants</Btn></>} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 overflow-x-auto border-b border-[#DCEAF2] dark:border-white/10">
          {[["", "Tous"], ...Object.entries(LABELS.verification)].map(([k, v]) => (
            <button key={k} type="button" onClick={() => setFilters((f) => ({ ...f, verification_status: k }))}
              className={`whitespace-nowrap border-b-2 px-3 py-2 text-[12.5px] font-semibold transition ${filters.verification_status === k ? "border-[#16B8B1] text-[#0B2235] dark:text-white" : "border-transparent text-[#7890A8] hover:text-[#16324F]"}`}>{v}</button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[12px] text-[#7890A8]">{total} étudiant{total > 1 ? "s" : ""}</span>
          <div className="flex rounded-xl border border-[#DCEAF2] bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
            {[["cards", LayoutGrid, "Vue cartes"], ["table", List, "Vue tableau"]].map(([k, Icon, label]) => (
              <button key={k} type="button" aria-label={label} aria-pressed={view === k} onClick={() => setView(k)}
                className={`rounded-lg p-1.5 ${view === k ? "bg-[#D9F5F3] text-[#0F9691]" : "text-[#7890A8]"}`}><Icon size={15} /></button>
            ))}
          </div>
        </div>
      </div>

      <div className={`mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl p-2.5 ${surface}`}>
        <div className="relative w-full sm:flex-1">
          <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7890A8]" />
          <Input placeholder="Rechercher un nom, un e-mail, un matricule" value={search} onChange={(e) => setSearch(e.target.value)} className="!w-full !pl-9" />
        </div>
        {programs.length > 0 && <Select value={filters.program_id} onChange={setF("program_id")} className="!w-auto"><option value="">Toutes les filières</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}
        <Select value={filters.level} onChange={setF("level")} className="!w-auto"><option value="">Tous les niveaux</option>{LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}</Select>
        <Select value={filters.placement_status} onChange={setF("placement_status")} className="!w-auto"><option value="">Toute insertion</option>{Object.entries(LABELS.placement).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        {active && <Btn size="sm" variant="ghost" icon={X} onClick={reset}>Effacer</Btn>}
      </div>

      {loading && !data ? <Spinner /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
        <div className={`rounded-2xl ${surface}`}>
          {active
            ? <Empty compact title="Aucun résultat" text="Aucun étudiant ne correspond à ces critères." action={<Btn size="sm" variant="ghost" onClick={reset}>Effacer les filtres</Btn>} />
            : <Empty compact title="Aucun étudiant" text="Ajoutez les étudiants de votre établissement pour constituer votre vivier." action={canWrite && <Btn size="sm" icon={UserPlus} onClick={() => setOpen("add")}>Ajouter des étudiants</Btn>} />}
        </div>
      ) : view === "cards" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((s) => (
            <div key={s.id} role="button" tabIndex={0} onClick={open_(s.id)} onKeyDown={open_(s.id)}
              className={`cursor-pointer rounded-2xl p-4 text-[13px] transition hover:-translate-y-0.5 hover:border-[#16B8B1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#16B8B1] ${surface}`}>
              {identity(s, 44)}
              <p className="mt-3 truncate text-[#16324F] dark:text-slate-200">{s.program?.name || "Filière non renseignée"}{s.level && <span className="text-[#7890A8]"> · {s.level}</span>}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{verif(s)}{place(s)}</div>
              <div className="mt-3 flex justify-between gap-2 border-t border-[#DCEAF2] pt-2.5 text-[11.5px] text-[#7890A8] dark:border-white/10">
                <span className="truncate">{s.placement_company_name || (s.user_id ? "Compte TalentShare" : "Sans compte TalentShare")}</span>
                <span className="shrink-0">{fmtDate(s.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`overflow-x-auto rounded-2xl ${surface}`}>
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#DCEAF2] bg-[#F1F8FC] text-[11.5px] text-[#7890A8] dark:border-white/10 dark:bg-white/5">
                {["Étudiant", "Filière", "Statut", "Insertion", "Référencé"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} tabIndex={0} onClick={open_(s.id)} onKeyDown={open_(s.id)} className="cursor-pointer border-b border-[#DCEAF2] last:border-0 hover:bg-[#EAF5FC] dark:border-white/10 dark:hover:bg-white/5">
                  <td className="px-4 py-3">{identity(s, 36)}</td>
                  <td className="px-4 py-3 text-[#16324F] dark:text-slate-300">{s.program?.name || "—"}{s.level && ` · ${s.level}`}</td>
                  <td className="px-4 py-3">{verif(s)}</td>
                  <td className="px-4 py-3">{place(s)}{s.placement_company_name && <span className="ml-2 text-[11.5px] text-[#7890A8]">{s.placement_company_name}</span>}</td>
                  <td className="px-4 py-3 text-[12px] text-[#7890A8]">{fmtDate(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.last_page > 1 && (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[12px] text-[#7890A8]">Page {data.current_page} sur {data.last_page}</span>
          <div className="flex gap-2"><Btn size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Précédent</Btn><Btn size="sm" variant="ghost" disabled={page >= data.last_page} onClick={() => setPage((p) => p + 1)}>Suivant</Btn></div>
        </div>
      )}

      <Modal open={open === "import"} onClose={() => setOpen(null)} icon={FileUp} title="Importer des étudiants" subtitle="Fichier CSV (virgule ou point-virgule), 1 000 lignes maximum."
        footer={<><Btn variant="ghost" onClick={() => setOpen(null)}>Fermer</Btn><Btn icon={FileUp} onClick={importCsv} loading={busy}>Importer</Btn></>}>
        <div className="font-['Plus_Jakarta_Sans',sans-serif]">
          <p className="mb-3 rounded-2xl bg-white/60 p-3.5 font-mono text-[11.5px] text-[#0B2235]/60 dark:bg-white/5 dark:text-slate-300">full_name;email;student_number;program;level;academic_year</p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-[#16B8B1]/40 bg-[#16B8B1]/[0.04] px-5 py-8 text-center transition hover:border-[#16B8B1] hover:bg-[#16B8B1]/10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#0F9691]"><FileUp size={22} /></span>
            <span className="text-[13.5px] font-bold text-[#0B2235] dark:text-white">{fileName || "Choisir un fichier CSV"}</span>
            <span className="text-[12px] text-slate-400">{fileName ? "Cliquez pour en choisir un autre" : "Cliquez ici pour parcourir vos fichiers"}</span>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name || "")} />
          </label>
          {report && (
            <div className="mt-4 rounded-2xl bg-[#16B8B1]/10 p-4 text-[13px] text-[#0B2235] dark:text-white">
              <p className="font-semibold">{report.created} étudiant(s) importé(s), {report.skipped} ignoré(s) (déjà référencés).</p>
              {report.errors?.length > 0 && <ul className="mt-2 list-disc pl-5 text-[12px] text-rose-600">{report.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
            </div>
          )}
        </div>
      </Modal>

      {selected && <StudentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} canWrite={canWrite} programs={programs} />}
      <SuccessModal open={!!done} title={done?.title} text={done?.text} onClose={() => setDone(null)} />
      {open === "add" && (
        <StudentAddModal
          open={open === "add"}
          onClose={() => setOpen(null)}
          programs={programs}
          universityName={me?.university?.name}
          onDone={(msg) => { setOpen(null); setDone({ title: "Étudiants rattachés", text: msg }); reload(); }}
        />
      )}
      {toast}
    </div>
  );
}