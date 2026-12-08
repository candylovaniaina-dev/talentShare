import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileUp, Search, UserPlus } from "lucide-react";
import api from "../../services/api";
import {
  Avatar, Badge, Btn, Card, Empty, ErrorState, LABELS, LEVEL_OPTIONS, Input, Modal, PageHead, Select, Spinner, SuccessModal,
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
  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <PageHead title="Étudiants" subtitle="Référencez vos étudiants, certifiez leur statut et suivez leur insertion."
        actions={canWrite && <><UniversityBroadcast programs={programs} /><Btn variant="ghost" icon={FileUp} onClick={() => { setReport(null); setFileName(""); setOpen("import"); }}>Importer un CSV</Btn><Btn icon={UserPlus} onClick={() => setOpen("add")}>Ajouter des étudiants</Btn></>} />

      <Card className="mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative w-full sm:w-80">
          <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Rechercher un nom, un e-mail, un matricule" value={search} onChange={(e) => setSearch(e.target.value)} className="!w-full !pl-9" />
        </div>
        <Select value={filters.verification_status} onChange={setF("verification_status")} className="!w-auto"><option value="">Tous les statuts</option>{Object.entries(LABELS.verification).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select value={filters.level} onChange={setF("level")} className="!w-auto"><option value="">Tous les niveaux</option>{LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}</Select>
        <Select value={filters.placement_status} onChange={setF("placement_status")} className="!w-auto"><option value="">Toute insertion</option>{Object.entries(LABELS.placement).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        {programs.length > 0 && <Select value={filters.program_id} onChange={setF("program_id")} className="!w-auto"><option value="">Toutes les filières</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}
        <span className="ml-auto rounded-full bg-white/60 px-3 py-1 text-[12px] font-semibold text-[#0B3445]/60 dark:bg-white/10 dark:text-slate-300">{total} résultat{total > 1 ? "s" : ""}</span>
      </Card>

      <Card className="overflow-hidden">
        {loading && !data ? <Spinner /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
          <Empty title="Aucun étudiant" text="Les étudiants de votre établissement inscrits sur TalentShare sont détectés automatiquement : cliquez sur « Ajouter des étudiants »." action={canWrite && <Btn size="sm" icon={UserPlus} onClick={() => setOpen("add")}>Ajouter des étudiants</Btn>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#0B3445]/10 bg-white/50 text-[11.5px] font-semibold text-slate-400 dark:border-white/10 dark:bg-white/[0.03]">
                  <th className="px-5 py-3.5">Étudiant</th><th className="px-3 py-3.5">Filière</th><th className="px-3 py-3.5">Statut</th><th className="px-3 py-3.5">Insertion</th><th className="px-5 py-3.5 text-right">Référencé</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} onClick={() => setSelected(s.id)} className="cursor-pointer border-b border-[#0B3445]/10 transition last:border-0 hover:bg-white/90 dark:border-white/10 dark:hover:bg-white/5">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {/* On utilise l'avatar de l'utilisateur s'il existe, sinon les initiales */}
                        <Avatar name={s.full_name} src={s.user?.avatar_path} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0B3445] dark:text-white">{s.full_name}</p>
                          <p className="truncate text-[11.5px] text-slate-400">{s.email || s.student_number || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[#0B3445]/60 dark:text-slate-300">{s.program?.name || "—"}{s.level && <span className="ml-1 text-slate-400">· {s.level}</span>}</td>
                    <td className="px-3 py-3.5"><Badge tone={verifTone[s.verification_status]}>{LABELS.verification[s.verification_status]}</Badge></td>
                    <td className="px-3 py-3.5"><Badge tone={placeTone[s.placement_status]}>{LABELS.placement[s.placement_status]}</Badge>{s.placement_company_name && <span className="ml-2 text-[11.5px] text-slate-400">{s.placement_company_name}</span>}</td>
                    <td className="px-5 py-3.5 text-right text-[12px] text-slate-400">{fmtDate(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data?.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-[#0B3445]/10 px-5 py-3 dark:border-white/10">
            <span className="text-[12px] font-medium text-slate-400">Page {data.current_page} sur {data.last_page}</span>
            <div className="flex gap-2"><Btn size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Précédent</Btn><Btn size="sm" variant="ghost" disabled={page >= data.last_page} onClick={() => setPage((p) => p + 1)}>Suivant</Btn></div>
          </div>
        )}
      </Card>

      <Modal open={open === "import"} onClose={() => setOpen(null)} icon={FileUp} title="Importer des étudiants" subtitle="Fichier CSV (virgule ou point-virgule), 1 000 lignes maximum."
        footer={<><Btn variant="ghost" onClick={() => setOpen(null)}>Fermer</Btn><Btn icon={FileUp} onClick={importCsv} loading={busy}>Importer</Btn></>}>
        <div className="font-['Plus_Jakarta_Sans',sans-serif]">
          <p className="mb-3 rounded-2xl bg-white/60 p-3.5 font-mono text-[11.5px] text-[#0B3445]/60 dark:bg-white/5 dark:text-slate-300">full_name;email;student_number;program;level;academic_year</p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-[#16B8B1]/40 bg-[#16B8B1]/[0.04] px-5 py-8 text-center transition hover:border-[#16B8B1] hover:bg-[#16B8B1]/10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16B8B1]/15 text-[#0F9691]"><FileUp size={22} /></span>
            <span className="text-[13.5px] font-bold text-[#0B3445] dark:text-white">{fileName || "Choisir un fichier CSV"}</span>
            <span className="text-[12px] text-slate-400">{fileName ? "Cliquez pour en choisir un autre" : "Cliquez ici pour parcourir vos fichiers"}</span>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name || "")} />
          </label>
          {report && (
            <div className="mt-4 rounded-2xl bg-[#16B8B1]/10 p-4 text-[13px] text-[#0B3445] dark:text-white">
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