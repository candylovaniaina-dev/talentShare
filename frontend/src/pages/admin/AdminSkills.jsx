import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Layers, Plus, Pencil, Trash2, FolderPlus, X,  Tag, LayoutGrid } from "lucide-react";
import api from "../../services/api";
import {
  AdminPage, Badge, Button, Card, CardHeader, EmptyState, ErrorBanner, FAINT, Field, INK, MUTED, Modal, ProgressBar, SearchInput, Skeleton,
  Toolbar, apiError, cx, fieldErrors, fmtNumber, inputCls, inputErrCls, useAdminFeedback,
} from "./adminUi";

/* ============================================================
   Emplacement : src/pages/admin/AdminSkills.jsx
   Route       : /admin/skills
   Référentiel : catégories (rail) + compétences (panneau) — CRUD complet
============================================================ */

export default function AdminSkills() {
  const fb = useAdminFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState("all"); // "all" | id | "none"
  const [skillModal, setSkillModal] = useState(null); // { skill?, categoryId? }
  const [catModal, setCatModal] = useState(null); // { category? }

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get("/admin/skills");
      setData(res.data);
    } catch (e) {
      setError(apiError(e, "Impossible de charger le référentiel."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const groups = useMemo(() => {
    if (!data) return [];
    return [
      ...data.categories.map((c) => ({ ...c, skills: c.skills || [] })),
      ...(data.uncategorized?.length ? [{ id: null, name: "Sans catégorie", skills: data.uncategorized }] : []),
    ];
  }, [data]);

  const keyOf = (g) => g.id ?? "none";
  const activeKey = groups.some((g) => String(keyOf(g)) === String(active)) ? active : "all";

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    let gs = activeKey === "all" ? groups : groups.filter((g) => String(keyOf(g)) === String(activeKey));
    if (term) {
      gs = gs
        .map((g) => ({ ...g, skills: g.skills.filter((s) => s.name.toLowerCase().includes(term)) }))
        .filter((g) => g.skills.length > 0 || g.name.toLowerCase().includes(term));
    }
    return gs;
  }, [groups, q, activeKey]);

  const topSkills = useMemo(
    () =>
      groups
        .flatMap((g) => g.skills)
        .filter((s) => s.profiles_count > 0)
        .sort((a, b) => b.profiles_count - a.profiles_count)
        .slice(0, 6),
    [groups]
  );
  const maxUse = topSkills[0]?.profiles_count || 1;

  const activeGroup = activeKey === "all" ? null : groups.find((g) => String(keyOf(g)) === String(activeKey));

  const removeSkill = async (skill) => {
    const ok = await fb.confirm({
      title: `Supprimer « ${skill.name} » ?`,
      description: skill.profiles_count > 0 ? `Utilisée par ${skill.profiles_count} profil(s) : elle sera retirée de ces profils.` : "Cette compétence n'est utilisée par aucun profil.",
      confirmText: "Supprimer",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/skills/${skill.id}`, { params: { force: 1 } });
      await load();
      fb.done("Compétence supprimée", skill.name);
    } catch (e) {
      fb.fail(e);
    }
  };

  const removeCategory = async (cat) => {
    const ok = await fb.confirm({ title: `Supprimer la catégorie « ${cat.name} » ?`, description: "Possible uniquement si elle est vide.", confirmText: "Supprimer", variant: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/admin/skill-categories/${cat.id}`);
      await load();
      setActive("all");
      fb.done("Catégorie supprimée", cat.name);
    } catch (e) {
      fb.fail(e);
    }
  };

  const railBtn = (isActive) =>
    cx(
      "flex shrink-0 items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-[13px] font-bold transition duration-200 xl:w-full",
      isActive
        ? "bg-gradient-to-br from-[#6BE7E0] to-[#16B8B1] text-[#05303A] shadow-[0_10px_20px_-12px_rgba(22,184,177,.9)]"
        : "text-[#27495C] hover:bg-[#16B8B1]/10 dark:text-slate-300 dark:hover:bg-white/5"
    );

  return (
    <AdminPage>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher une compétence ou une catégorie…" />
        {data && (
          <span className={cx("px-1 text-[12px] font-semibold", FAINT)}>
            {fmtNumber(data.totals.skills)} compétences · {fmtNumber(data.totals.categories)} catégories
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setCatModal({})}>
            <FolderPlus size={15} aria-hidden="true" />
            Nouvelle catégorie
          </Button>
          <Button onClick={() => setSkillModal({ categoryId: activeGroup?.id ?? undefined })}>
            <Plus size={15} aria-hidden="true" />
            Nouvelle compétence
          </Button>
        </div>
      </Toolbar>

      <ErrorBanner message={error} onRetry={load} />

      {!data && !error && (
        <div className="grid gap-4 xl:grid-cols-12">
          <Skeleton className="h-72 !rounded-[26px] xl:col-span-3" />
          <Skeleton className="h-72 !rounded-[26px] xl:col-span-9" />
        </div>
      )}

      {data && (
        <div className="grid items-start gap-4 xl:grid-cols-12">
          {/* Rail des catégories */}
          <Card className="min-w-0 p-2.5 xl:sticky xl:top-[110px] xl:col-span-3">
            <nav aria-label="Catégories de compétences" className="flex gap-1.5 overflow-x-auto pb-0.5 xl:flex-col xl:overflow-visible xl:pb-0">
              <button type="button" onClick={() => setActive("all")} aria-current={activeKey === "all" ? "true" : undefined} className={railBtn(activeKey === "all")}>
                <span className="flex items-center gap-2.5">
                  <LayoutGrid size={15} aria-hidden="true" />
                  Toutes
                </span>
                <span className="text-[11px] font-extrabold tabular-nums opacity-80">{data.totals.skills}</span>
              </button>
              {groups.map((g) => (
                <button key={keyOf(g)} type="button" onClick={() => setActive(keyOf(g))} aria-current={String(activeKey) === String(keyOf(g)) ? "true" : undefined} className={railBtn(String(activeKey) === String(keyOf(g)))}>
                  <span className="truncate">{g.name}</span>
                  <span className="text-[11px] font-extrabold tabular-nums opacity-80">{g.skills.length}</span>
                </button>
              ))}
            </nav>
          </Card>

          {/* Contenu */}
          <div className="min-w-0 space-y-4 xl:col-span-9">
            {activeKey === "all" && !q && topSkills.length > 0 && (
              <Card className="p-5 sm:p-6">
                <CardHeader  title="Les plus utilisées" hint="Nombre de profils par compétence" />
                <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {topSkills.map((s) => (
                    <li key={s.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-[12.5px]">
                        <button type="button" onClick={() => setSkillModal({ skill: s })} className={cx("truncate font-bold hover:underline", INK)}>{s.name}</button>
                        <span className={cx("shrink-0 font-extrabold tabular-nums", MUTED)}>{s.profiles_count}</span>
                      </div>
                      <ProgressBar value={(s.profiles_count / maxUse) * 100} />
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {activeGroup && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div className="min-w-0">
                  <h2 className={cx("truncate text-[18px] font-extrabold tracking-tight", INK)}>{activeGroup.name}</h2>
                  <p className={cx("text-[12px] font-semibold", FAINT)}>{activeGroup.skills.length} compétence(s)</p>
                </div>
                {activeGroup.id && (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="soft" onClick={() => setSkillModal({ categoryId: activeGroup.id })}>
                      <Plus size={13} aria-hidden="true" />
                      Ajouter
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setCatModal({ category: activeGroup })}>
                      <Pencil size={13} aria-hidden="true" />
                      Renommer
                    </Button>
                    <Button size="sm" variant="dangerSoft" onClick={() => removeCategory(activeGroup)}>
                      <Trash2 size={13} aria-hidden="true" />
                      Supprimer
                    </Button>
                  </div>
                )}
              </div>
            )}

            {visible.length === 0 ? (
              <Card>
                <EmptyState icon={Tag} title="Aucune compétence trouvée" text={q ? "Aucun résultat pour cette recherche." : "Cette catégorie est vide. Ajoutez une première compétence."} />
              </Card>
            ) : (
              visible.map((g) => (
                <Card key={keyOf(g)} className="p-5">
                  {activeKey === "all" && (
                    <div className="mb-3.5 flex items-center justify-between gap-2">
                      <h3 className={cx("truncate text-[14px] font-extrabold", INK)}>
                        {g.name} <span className={cx("ml-1 text-[12px] font-semibold", FAINT)}>{g.skills.length}</span>
                      </h3>
                      {g.id && (
                        <Button size="xs" variant="soft" onClick={() => setSkillModal({ categoryId: g.id })}>
                          <Plus size={12} aria-hidden="true" />
                          Ajouter
                        </Button>
                      )}
                    </div>
                  )}
                  {g.skills.length === 0 ? (
                    <p className={cx("py-2 text-[12.5px] font-semibold", FAINT)}>Aucune compétence.</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {g.skills.map((s) => (
                        <li key={s.id} className="group flex items-center gap-1 rounded-2xl bg-[#0B3445]/[0.05] py-1 pl-3.5 pr-1.5 text-[12.5px] font-bold text-[#27495C] ring-1 ring-transparent transition hover:bg-[#16B8B1]/10 hover:ring-[#16B8B1]/30 dark:bg-white/[0.07] dark:text-slate-200">
                          <button type="button" onClick={() => setSkillModal({ skill: s })} className="rounded-lg py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16B8B1]" title="Modifier">
                            {s.name}
                          </button>
                          {s.profiles_count > 0 && <Badge tone="teal" dot={false}>{s.profiles_count}</Badge>}
                          <button
                            type="button"
                            aria-label={`Supprimer ${s.name}`}
                            onClick={() => removeSkill(s)}
                            className="flex h-6 w-6 items-center justify-center rounded-full text-[#7B93A1] transition hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20"
                          >
                            <X size={13} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      <SkillModal state={skillModal} categories={data?.categories || []} onClose={() => setSkillModal(null)} onSaved={(t) => { setSkillModal(null); load(); fb.done(t); }} fb={fb} />
      <CategoryModal state={catModal} onClose={() => setCatModal(null)} onSaved={(t) => { setCatModal(null); load(); fb.done(t); }} fb={fb} />
      {fb.ui}
    </AdminPage>
  );
}

/* ============================================================ Modales */

function SkillModal({ state, categories, onClose, onSaved, fb }) {
  const [form, setForm] = useState({ name: "", skill_category_id: "", description: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const editing = !!state?.skill;

  useEffect(() => {
    if (!state) return;
    setErrors({});
    setForm({
      name: state.skill?.name || "",
      skill_category_id: state.skill?.skill_category_id ?? state.categoryId ?? "",
      description: state.skill?.description || "",
    });
  }, [state]);

  const submit = async () => {
    setSaving(true);
    setErrors({});
    const payload = { ...form, skill_category_id: form.skill_category_id || null };
    try {
      if (editing) await api.put(`/admin/skills/${state.skill.id}`, payload);
      else await api.post("/admin/skills", payload);
      onSaved(editing ? "Compétence modifiée" : "Compétence créée");
    } catch (e) {
      const fe = fieldErrors(e);
      if (Object.keys(fe).length) setErrors(fe);
      else fb.fail(apiError(e), "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      busy={saving}
      size="md"
      icon={Layers}
      title={editing ? "Modifier la compétence" : "Nouvelle compétence"}
      subtitle="Elle sera proposée dans les profils et les publications."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button onClick={submit} disabled={!form.name.trim()} loading={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nom" required error={errors.name}>
          <input className={cx(inputCls, errors.name && inputErrCls)} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex. : React, Gestion de projet…" data-autofocus />
        </Field>
        <Field label="Catégorie" error={errors.skill_category_id}>
          <select className={cx(inputCls, errors.skill_category_id && inputErrCls)} value={form.skill_category_id} onChange={(e) => setForm({ ...form, skill_category_id: e.target.value })}>
            <option value="">Sans catégorie</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Description" hint="Optionnelle." error={errors.description}>
          <textarea rows={3} className={cx(inputCls, "resize-none", errors.description && inputErrCls)} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Une phrase pour préciser le périmètre de cette compétence." />
        </Field>
      </div>
    </Modal>
  );
}

function CategoryModal({ state, onClose, onSaved, fb }) {
  const [name, setName] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const editing = !!state?.category;

  useEffect(() => {
    if (state) {
      setName(state.category?.name || "");
      setErrors({});
    }
  }, [state]);

  const submit = async () => {
    setSaving(true);
    setErrors({});
    try {
      if (editing) await api.put(`/admin/skill-categories/${state.category.id}`, { name });
      else await api.post("/admin/skill-categories", { name });
      onSaved(editing ? "Catégorie modifiée" : "Catégorie créée");
    } catch (e) {
      const fe = fieldErrors(e);
      if (Object.keys(fe).length) setErrors(fe);
      else fb.fail(apiError(e), "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      busy={saving}
      size="sm"
      icon={FolderPlus}
      title={editing ? "Renommer la catégorie" : "Nouvelle catégorie"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button onClick={submit} disabled={!name.trim()} loading={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
        </>
      }
    >
      <Field label="Nom" required error={errors.name}>
        <input className={cx(inputCls, errors.name && inputErrCls)} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : Développement, Design…" data-autofocus />
      </Field>
    </Modal>
  );
}