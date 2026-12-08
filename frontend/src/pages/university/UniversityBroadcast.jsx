import React, { useState } from "react";
import { Megaphone } from "lucide-react";
import api from "../../services/api";
import { Btn, Field, Input, Modal, Select, SuccessModal, Textarea, cx, useToast } from "./ui";

const TYPES = [
  ["stage", "Stage"],
  ["alternance", "Alternance"],
  ["premier_emploi", "Premier emploi"],
  ["autre", "Autre"],
];

export default function UniversityBroadcast({ programs = [] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, notify] = useToast();

  const [form, setForm] = useState({
    title: "",
    type: "stage",
    program_id: "",
    description: "",
    deadline: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title) return notify("Le titre est obligatoire.", "err");

    setSaving(true);
    try {
      // On envoie la requête vers la route qu'on a ajoutée dans api.php
      await api.post("/university/broadcasts", form);
      setOpen(false);
      setForm({ title: "", type: "stage", program_id: "", description: "", deadline: "" });
      setDone(true);
    } catch (err) {
      notify(err.response?.data?.message || "Erreur lors de la diffusion", "err");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="font-['Plus_Jakarta_Sans',sans-serif]">
      <Btn variant="dark" onClick={() => setOpen(true)}>
        <Megaphone size={15} className="mr-2" />
        Diffuser une offre
      </Btn>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Diffuser une offre"
        subtitle="Envoyez une offre à tous vos étudiants ou à une filière spécifique."
        footer={
          <>
            <Btn variant="ghost" onClick={() => setOpen(false)}>Annuler</Btn>
            <Btn onClick={handleSubmit} loading={saving}>Diffuser l'offre</Btn>
          </>
        }
      >
        <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
          <Field label="Titre de l'offre *">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: Stage en développement web"
            />
          </Field>

          <div>
            <p className="mb-2 text-[12.5px] font-semibold tracking-tight text-slate-600 dark:text-slate-300">Type d'offre</p>
            <div role="radiogroup" aria-label="Type d'offre" className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
              {TYPES.map(([value, label]) => {
                const active = form.type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setForm({ ...form, type: value })}
                    className={cx(
                      "rounded-2xl border px-4 py-2.5 text-[13px] font-semibold transition",
                      active
                        ? "border-[#16B8B1] bg-[#16B8B1]/10 text-[#0F9691] ring-4 ring-[#16B8B1]/10 dark:text-[#5EE0DA]"
                        : "border-[#0B3445]/10 bg-white/75 text-slate-600 hover:border-[#0B3445]/15 dark:border-white/10 dark:bg-transparent dark:text-slate-300"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Filière ciblée (optionnel)">
              <Select
                value={form.program_id}
                onChange={(e) => setForm({ ...form, program_id: e.target.value })}
              >
                <option value="">Toutes les filières</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </Field>

            <Field label="Date limite (optionnel)">
              <Input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Description de l'offre">
            <Textarea
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Décrivez la mission, les compétences recherchées..."
            />
          </Field>
        </div>
      </Modal>

      <SuccessModal
        open={done}
        title="Offre diffusée"
        text="Votre offre a bien été envoyée aux étudiants concernés."
        onClose={() => setDone(false)}
      />
      {toast}
    </div>
  );
}