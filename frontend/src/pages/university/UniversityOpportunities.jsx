import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import api from "../../services/api";
import { LABELS, SuccessModal } from "./ui";
import { Photo, cx, daysLeft, errText, fmt } from "../../components/university/uniShared";
import { Btn, Chips, Field, Modal, PickGrid, Tag, inputCls } from "../../components/university/uniKit";

/* src/pages/university/UniversityOpportunities.jsx */

const EMPTY = {
  job_offer_id: "",
  title: "",
  type: "stage",
  company_id: "",
  program_id: "",
  description: "",
  deadline: "",
  location: "",
  duration: "",
  positions: "",
  contact_email: "",
  external_url: "",
};

const CARD =
  "rounded-2xl border border-white bg-white/85 shadow-[0_14px_34px_-24px_rgba(11,52,69,0.45)] backdrop-blur-sm transition hover:border-[#16B8B1]/70 dark:border-white/10 dark:bg-white/[0.06]";

const LINK = "text-[12px] font-bold text-[#0F9691] transition hover:text-[#0B6F6B]";
const errOf = (e) => Object.values(e?.response?.data?.errors || {})?.[0]?.[0] || errText(e);

export const META = {
  cols: [
    { id: "published", label: "Diffusées", dot: "bg-[#16B8B1]" },
    { id: "closed", label: "Clôturées", dot: "bg-slate-400" },
  ],
  status: (o) => (o.status === "published" ? "published" : "closed"),
  text: (o) =>
    `${o.title} ${o.company?.name || ""} ${o.program?.name || ""} ${o.location || ""}`,
  types: Object.entries(LABELS.oppType),
  type: (o) => o.type,
  desc: "Offres envoyées à vos étudiants",
  action: "Diffuser une offre",
  searchHint: "Rechercher une offre…",
};

function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

export function DiffuseModal({ onClose, onDone, notify }) {
  const [mode, setMode] = useState("offer");
  const [f, setF] = useState(EMPTY);
  const [skills, setSkills] = useState([]);
  const [skill, setSkill] = useState("");
  const [cover, setCover] = useState(null);
  const [attach, setAttach] = useState(null);
  const [cands, setCands] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [partners, setPartners] = useState(null);
  const [reach, setReach] = useState(null);
  const [busy, setBusy] = useState(false);
  const coverUrl = useObjectUrl(cover);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const input = (k, props) => (
    <input
      className={inputCls}
      value={f[k]}
      onChange={(e) => set(k)(e.target.value)}
      {...props}
    />
  );

  useEffect(() => {
    api.get("/university/opportunities/candidates")
      .then((r) => setCands(r.data.offers || []))
      .catch(() => setCands([]));
    api.get("/university/academic")
      .then((r) => setPrograms(r.data.programs || []))
      .catch(() => {});
    api.get("/university/partnerships", { params: { status: "active" } })
      .then((r) => setPartners((r.data.partnerships || []).filter((p) => p.company)))
      .catch(() => setPartners([]));
  }, []);

  useEffect(() => {
    api.get("/university/opportunities/reach", {
      params: f.program_id ? { program_id: f.program_id } : {},
    })
      .then((r) => setReach(r.data))
      .catch(() => setReach(null));
  }, [f.program_id]);

  const addSkill = () => {
    const v = skill.trim().replace(/,$/, "");
    if (v && !skills.includes(v) && skills.length < 12) setSkills([...skills, v]);
    setSkill("");
  };

  const pickCover = (file) => {
    if (!file) return;
    if (!/^image\//.test(file.type)) return notify("Choisissez une image (JPG, PNG ou WebP).");
    if (file.size > 4 * 1024 * 1024) return notify("L'image ne doit pas dépasser 4 Mo.");
    setCover(file);
  };

  const pickAttach = (file) => {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) return notify("Format accepté : PDF, DOC ou DOCX.");
    if (file.size > 8 * 1024 * 1024) return notify("Le fichier ne doit pas dépasser 8 Mo.");
    setAttach(file);
  };

  const inDays = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("en-CA");
  };

  const detected = f.description.match(/(\d+)\s*(étudiants?|stagiaires?|places?|postes?)/i)?.[1];
  const valid = mode === "offer" ? !!f.job_offer_id : f.title.trim().length > 2;

  const submit = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      const add = (k, v) => {
        if (v !== "" && v !== null && v !== undefined) fd.append(k, v);
      };
      if (mode === "offer") add("job_offer_id", f.job_offer_id);
      else {
        add("title", f.title.trim());
        add("type", f.type);
        add("company_id", f.company_id);
      }
      ["program_id", "description", "deadline", "location", "duration", "positions", "contact_email", "external_url"].forEach((k) =>
        add(k, typeof f[k] === "string" ? f[k].trim() : f[k])
      );
      if (skills.length) fd.append("skills", JSON.stringify(skills));
      if (cover) fd.append("cover", cover);
      if (attach) fd.append("attachment", attach);
      const res = await api.post("/university/opportunities", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onDone(res.data);
    } catch (e) {
      notify(errOf(e));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title="Diffuser une offre"
      subtitle="Vos étudiants vérifiés, ou ceux d'une filière, sont notifiés."
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn onClick={submit} loading={busy} disabled={!valid}>Diffuser</Btn>
        </>
      }
    >
      <Chips
        value={mode}
        onChange={setMode}
        options={[
          { value: "offer", label: "Offre d'un partenaire" },
          { value: "custom", label: "Rédiger une offre" },
        ]}
      />
      {mode === "offer" ? (
        <Field label="Offre de recrutement">
          <PickGrid
            items={(cands || []).map((o) => ({
              id: o.id,
              title: o.title,
              sub: o.company_name,
              img: o.company_logo_url || o.logo_url,
            }))}
            value={f.job_offer_id}
            onChange={set("job_offer_id")}
            loading={cands === null}
            round="rounded-xl"
            empty="Aucune offre disponible : invitez d'abord des entreprises partenaires."
          />
        </Field>
      ) : (
        <>
          <Field label="Intitulé">{input("title", { placeholder: "Stage de fin d'études" })}</Field>
          <Field label="Type d'offre">
            <Chips
              value={f.type}
              onChange={set("type")}
              options={Object.entries(LABELS.oppType).map(([value, label]) => ({ value, label }))}
            />
          </Field>
          <Field label="Entreprise partenaire">
            <PickGrid
              items={(partners || []).map((p) => ({
                id: p.company.id,
                title: p.company.name,
                sub: p.company.city,
                img: p.company.logo_url,
              }))}
              value={f.company_id}
              onChange={set("company_id")}
              loading={partners === null}
              noneLabel="Aucune"
              round="rounded-xl"
              empty="Aucun partenaire actif."
            />
          </Field>
        </>
      )}
      <Field label="Message aux étudiants">
        <textarea
          rows={3}
          className={inputCls}
          value={f.description}
          onChange={(e) => set("description")(e.target.value)}
          placeholder="Ex. : nous recherchons 5 étudiants…"
        />
        {detected && f.positions !== detected && (
          <button type="button" onClick={() => set("positions")(detected)} className={cx(LINK, "mt-1")}>
            Limiter à {detected} places
          </button>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Lieu">{input("location", { placeholder: "Antananarivo" })}</Field>
        <Field label="Durée">{input("duration", { placeholder: "3 mois" })}</Field>
        <Field label="Places">{input("positions", { type: "number", min: 1 })}</Field>
      </div>
      <Field label="Compétences recherchées">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {skills.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSkills(skills.filter((x) => x !== s))}
              className="flex items-center gap-1 rounded-full bg-[#D9F5F3] px-2.5 py-1 text-[12px] font-bold text-[#0F9691]"
            >
              {s}
              <X size={11} />
            </button>
          ))}
        </div>
        <input
          className={inputCls}
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          onBlur={addSkill}
          placeholder="Tapez puis Entrée"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addSkill();
            }
          }}
        />
      </Field>
      <Field label="Filière ciblée">
        <Chips
          value={f.program_id}
          onChange={set("program_id")}
          options={[
            { value: "", label: "Tous les étudiants" },
            ...programs.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date limite">
          {input("deadline", { type: "date" })}
          <div className="mt-1 flex gap-3">
            {[15, 30, 60].map((n) => (
              <button key={n} type="button" onClick={() => set("deadline")(inDays(n))} className={LINK}>
                +{n} j
              </button>
            ))}
          </div>
        </Field>
        <Field label="Email de contact">
          {input("contact_email", { type: "email", placeholder: "stages@ecole.mg" })}
        </Field>
      </div>
      <Field label="Lien externe">{input("external_url", { type: "url", placeholder: "https://" })}</Field>
      <Field label="Photo de couverture" hint="JPG, PNG ou WebP, 4 Mo maximum.">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickCover(e.dataTransfer.files?.[0]);
          }}
          className="rounded-2xl border border-dashed border-[#16B8B1]/50 p-3"
        >
          {coverUrl && <img src={coverUrl} alt="Aperçu" className="mb-2 h-32 w-full rounded-xl object-cover" />}
          <input
            type="file"
            accept="image/*"
            className="text-[12px]"
            onChange={(e) => {
              pickCover(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {cover && (
            <button type="button" onClick={() => setCover(null)} className={LINK}>
              Retirer
            </button>
          )}
        </div>
      </Field>
      <Field label="Pièce jointe" hint="PDF ou DOC, 8 Mo maximum.">
        {attach ? (
          <p className="flex justify-between text-[13px] font-semibold">
            <span className="truncate">{attach.name}</span>
            <button type="button" onClick={() => setAttach(null)} className={LINK}>Retirer</button>
          </p>
        ) : (
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            className="text-[12px]"
            onChange={(e) => {
              pickAttach(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        )}
      </Field>
      <p className="rounded-xl bg-[#D9F5F3]/70 p-3 text-[12.5px] font-bold text-[#0B2235]">
        {reach
          ? `${reach.students} étudiant(s) vérifié(s) et ${reach.companies} entreprise(s) partenaire(s) seront notifiés.`
          : "Calcul du public touché…"}
      </p>
    </Modal>
  );
}

const ST = {
  sent: ["Nouvelle", "amber"],
  viewed: ["Consultée", "blue"],
  shortlisted: ["Présélectionnée", "teal"],
  forwarded: ["Transmise", "blue"],
  accepted: ["Acceptée", "emerald"],
  rejected: ["Refusée", "rose"],
};

const match = (a, f) =>
  f === "all" || (f === "sent" ? ["sent", "viewed"].includes(a.status) : a.status === f);

function CandidatesModal({ offer, onClose, notify, canWrite, onDone }) {
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState({ accepted: 0, total: null, closed: false });
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);
  const [f, setF] = useState("all");

  useEffect(() => {
    api.get(`/university/opportunities/${offer.id}/applications`)
      .then((r) => {
        setRows(r.data.applications || []);
        const o = r.data.offer || {};
        setInfo({
          accepted: o.accepted_count || 0,
          total: o.places_total ?? null,
          closed: o.status === "closed",
        });
      })
      .catch((e) => {
        notify(errText(e));
        setRows([]);
      });
  }, [offer.id]);

  const full = !!info.total && info.accepted >= info.total;

  const act = (a, status) => {
    setBusy(`${a.id}${status}`);
    api.put(`/university/opportunities/${offer.id}/applications/${a.id}`, { status })
      .then((res) => {
        const rejected = res.data.auto_rejected_ids || [];
        const now = new Date().toISOString();
        setRows((rs) =>
          rs.map((x) =>
            x.id === a.id
              ? { ...x, status, decided_at: ["accepted", "rejected"].includes(status) ? now : x.decided_at }
              : rejected.includes(x.id)
              ? { ...x, status: "rejected", decided_at: now }
              : x
          )
        );
        setInfo((i) => ({
          accepted: res.data.accepted_count ?? i.accepted,
          total: res.data.places_total ?? i.total,
          closed: i.closed || !!res.data.offer_closed,
        }));
        onDone(`Candidature : ${ST[status][0].toLowerCase()}`);
      })
      .catch((e) => notify(errOf(e)))
      .finally(() => setBusy(null));
  };

  const shown = (rows || []).filter((a) => match(a, f));

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title="Candidatures"
      subtitle={offer.title}
      footer={<Btn variant="ghost" onClick={onClose}>Fermer</Btn>}
    >
      <p className="text-[13px] font-extrabold text-[#0F9691]">
        {info.total ? `${info.accepted} / ${info.total} acceptés` : `${info.accepted} accepté(s)`}
        {(info.closed || full) && ", offre clôturée"}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {[["all", "Toutes"], ["sent", "Nouvelles"], ["shortlisted", "Présélectionnées"], ["accepted", "Acceptées"], ["rejected", "Refusées"]].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setF(id)}
            className={cx(
              "rounded-xl px-3 py-1.5 text-[12px] font-bold transition",
              f === id
                ? "bg-[#16B8B1] text-white shadow-sm"
                : "bg-[#F1F8FC] text-slate-500 hover:text-[#0F9691] dark:bg-white/5"
            )}
          >
            {label} {(rows || []).filter((a) => match(a, id)).length}
          </button>
        ))}
      </div>
      {rows === null ? (
        <p className="py-8 text-center text-[13px] font-semibold text-slate-400">Chargement…</p>
      ) : !shown.length ? (
        <p className="py-8 text-center text-[13px] font-semibold text-slate-400">
          Aucune candidature dans cette catégorie.
        </p>
      ) : (
        shown.map((a) => (
          <article key={a.id} className={cx(CARD, "space-y-3 !border-[#DCEAF2] p-4 dark:!border-white/10")}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full ring-2 ring-white/90 dark:ring-white/10">
                <Photo src={a.student.avatar_url} name={a.student.name} size={44} round="rounded-full" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-extrabold text-[#0B2235] dark:text-white">
                  {a.student.name}
                </p>
                <p className="truncate text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                  {[a.student.program, a.student.level].filter(Boolean).join(", ") || "Filière non renseignée"}
                </p>
                {a.student.email && (
                  <a href={`mailto:${a.student.email}`} className={LINK}>{a.student.email}</a>
                )}
              </div>
              <div className="text-right text-[11px] font-semibold text-slate-400">
                <Tag tone={(ST[a.status] || ST.sent)[1]}>{(ST[a.status] || ST.sent)[0]}</Tag>
                <p className="mt-1">Reçue le {fmt(a.created_at)}</p>
                {a.decided_at && <p>Décision le {fmt(a.decided_at)}</p>}
              </div>
            </div>
            {a.cover_letter && (
              <button
                type="button"
                onClick={() => setOpen(open === a.id ? null : a.id)}
                className={cx(
                  "block w-full whitespace-pre-line rounded-xl bg-[#F1F8FC] p-3 text-left text-[12.5px] font-medium dark:bg-white/5",
                  open !== a.id && "line-clamp-3"
                )}
              >
                {a.cover_letter}
              </button>
            )}
            <div className="flex gap-4">
              {a.cv_url ? (
                <a href={a.cv_url} target="_blank" rel="noreferrer" className={LINK}>Voir le CV</a>
              ) : (
                <span className="text-[12px] font-medium text-slate-400">Pas de CV</span>
              )}
              {a.portfolio_slug ? (
                <a href={`/portfolio/${a.portfolio_slug}`} target="_blank" rel="noreferrer" className={LINK}>
                  Voir le portfolio
                </a>
              ) : (
                <span className="text-[12px] font-medium text-slate-400">Pas de portfolio</span>
              )}
            </div>
            {a.via_job_offer ? (
              <p className="text-[12px] font-semibold text-slate-400">
                Suivi directement par l'entreprise
              </p>
            ) : (
              canWrite &&
              !["accepted", "rejected"].includes(a.status) && (
                <div className="flex flex-wrap gap-2">
                  {!["shortlisted", "forwarded"].includes(a.status) && (
                    <Btn
                      size="sm"
                      variant="ghost"
                      loading={busy === `${a.id}shortlisted`}
                      onClick={() => act(a, "shortlisted")}
                    >
                      Présélectionner
                    </Btn>
                  )}
                  {offer.company && a.status !== "forwarded" && (
                    <Btn
                      size="sm"
                      variant="ghost"
                      loading={busy === `${a.id}forwarded`}
                      onClick={() => act(a, "forwarded")}
                    >
                      Transmettre à {offer.company.name}
                    </Btn>
                  )}
                  <Btn
                    size="sm"
                    disabled={full || info.closed}
                    loading={busy === `${a.id}accepted`}
                    onClick={() => act(a, "accepted")}
                  >
                    Accepter
                  </Btn>
                  <Btn
                    size="sm"
                    variant="danger"
                    loading={busy === `${a.id}rejected`}
                    onClick={() => act(a, "rejected")}
                  >
                    Refuser
                  </Btn>
                </div>
              )
            )}
          </article>
        ))
      )}
    </Modal>
  );
}

function PlacesModal({ offer, onClose, onSaved, notify }) {
  const [v, setV] = useState(offer.places_total ? String(offer.places_total) : "");
  const [busy, setBusy] = useState(false);
  const save = () => {
    setBusy(true);
    api.put(`/university/opportunities/${offer.id}`, { positions: v ? Number(v) : null })
      .then(onSaved)
      .catch((e) => {
        notify(errOf(e));
        setBusy(false);
      });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Nombre de places"
      subtitle={offer.title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn onClick={save} loading={busy}>Enregistrer</Btn>
        </>
      }
    >
      <Field
        label="Étudiants recherchés"
        hint={`${offer.accepted_count} déjà accepté(s). L'offre se clôture quand le nombre est atteint. Vide : sans limite.`}
      >
        <input
          type="number"
          min="1"
          className={inputCls}
          value={v}
          onChange={(e) => setV(e.target.value)}
        />
      </Field>
    </Modal>
  );
}

function OppCard({ o, row, canWrite, setStatus, remove, onCandidates, onPlaces }) {
  const on = o.status === "published";
  const d = daysLeft(o.deadline);
  const pct = o.places_total ? Math.min(100, (o.accepted_count / o.places_total) * 100) : 0;

  return (
    <article
      draggable={canWrite && !row}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(o.id))}
      className={cx(
        CARD,
        "p-4",
        row ? "grid items-center gap-4 lg:grid-cols-[1.3fr_1fr_auto]" : "space-y-3"
      )}
    >
      {!row && o.cover_url && (
        <img src={o.cover_url} alt="" className="h-28 w-full rounded-xl object-cover" />
      )}
      <div className="flex items-start gap-3">
        <span className="rounded-xl ring-2 ring-white/90 dark:ring-white/10">
          <Photo src={o.company?.logo_url} name={o.company?.name || "Université"} size={44} round="rounded-xl" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14.5px] font-extrabold leading-snug text-[#0B2235] dark:text-white">
            {o.title}
          </p>
          <p className="truncate text-[12px] font-semibold text-slate-500 dark:text-slate-400">
            {o.company?.name || "Offre de l'université"}, {LABELS.oppType[o.type] || o.type}
          </p>
          <p className="truncate text-[11.5px] font-medium text-slate-400">
            {[o.program?.name || "Tous les étudiants", o.location, o.duration].filter(Boolean).join(", ")}
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {!row && o.description && (
          <p className="line-clamp-2 text-[12.5px] font-medium text-slate-500 dark:text-slate-300">
            {o.description}
          </p>
        )}
        {o.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {o.skills.slice(0, 4).map((s) => (
              <span
                key={s}
                className="rounded-full bg-[#D9F5F3] px-2.5 py-0.5 text-[11px] font-bold text-[#0F9691] dark:bg-white/10 dark:text-teal-300"
              >
                {s}
              </span>
            ))}
            {o.skills.length > 4 && (
              <span className="text-[11px] font-bold text-slate-400">+{o.skills.length - 4}</span>
            )}
          </div>
        )}
        {o.places_total > 0 && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-[#DCEAF2] dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1CC7C0] to-[#16B8B1] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-1 text-[11.5px] font-bold text-slate-500 dark:text-slate-400">
              {o.accepted_count} / {o.places_total} places pourvues
            </p>
          </div>
        )}
        <p className="text-[11.5px] font-semibold text-slate-400">
          Limite : {o.deadline ? fmt(o.deadline) : "aucune"}
          {d !== null && on && (
            <span className={d <= 7 ? "font-bold text-amber-600" : "font-bold text-[#0F9691]"}>
              {" "}({d < 0 ? "échue" : `${d} j restants`})
            </span>
          )}
          , {o.views_count || 0} vue(s)
        </p>
        <div className="flex gap-3">
          {o.attachment_url && (
            <a href={o.attachment_url} target="_blank" rel="noreferrer" className={LINK}>Pièce jointe</a>
          )}
          {o.external_url && (
            <a href={o.external_url} target="_blank" rel="noreferrer" className={LINK}>Lien externe</a>
          )}
          {o.job_offer_id && (
            <Link to={`/job-offers/${o.job_offer_id}`} className={LINK}>Voir l'offre</Link>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Btn size="sm" onClick={() => onCandidates(o)}>
          {o.applications_count || 0} candidature(s)
          {o.new_applications_count > 0 && `, ${o.new_applications_count} nouvelle(s)`}
        </Btn>
        {canWrite && (
          <>
            <button
              type="button"
              className={LINK}
              onClick={() => setStatus(o, on ? "closed" : "published")}
            >
              {on ? "Clôturer" : "Republier"}
            </button>
            <button type="button" className={LINK} onClick={() => onPlaces(o)}>
              Places
            </button>
            <button
              type="button"
              className="ml-auto text-[12px] font-bold text-rose-500 hover:text-rose-600"
              onClick={() => remove(o)}
            >
              Supprimer
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default function UniversityOpportunities({ items, filter, view, canWrite, reload, mutate, notify, ask }) {
  const [cand, setCand] = useState(null);
  const [placesFor, setPlacesFor] = useState(null);
  const [done, setDone] = useState(null);

  const setStatus = (o, status) => {
    mutate(o.id, { status });
    api.put(`/university/opportunities/${o.id}`, { status })
      .then(() => setDone(status === "closed" ? "Offre clôturée" : "Offre republiée"))
      .catch((e) => {
        notify(errOf(e));
        reload();
      });
  };

  const remove = (o) =>
    ask({
      title: "Supprimer cette diffusion ?",
      text: o.title,
      danger: true,
      confirmLabel: "Supprimer",
      onYes: () =>
        api.delete(`/university/opportunities/${o.id}`)
          .then(() => {
            reload();
            setDone("Diffusion supprimée");
          })
          .catch((e) => notify(errText(e))),
    });

  const cols = META.cols.filter((c) => filter === "all" || c.id === filter);
  const shown = items.filter((o) => filter === "all" || META.status(o) === filter);
  const card = (o, row) => (
    <OppCard
      key={o.id}
      o={o}
      row={row}
      canWrite={canWrite}
      setStatus={setStatus}
      remove={remove}
      onCandidates={setCand}
      onPlaces={setPlacesFor}
    />
  );
  const drop = (status) => (e) => {
    e.preventDefault();
    const o = items.find((x) => String(x.id) === e.dataTransfer.getData("text/plain"));
    if (canWrite && o && META.status(o) !== status) setStatus(o, status);
  };

  return (
    <>
      {!shown.length ? (
        <div className={cx(CARD, "px-6 py-14 text-center")}>
          <p className="text-[15px] font-extrabold text-[#0B2235] dark:text-white">
            Aucune offre ici
          </p>
          <p className="mt-1 text-[13px] font-medium text-slate-400">
            Choisissez une offre d'un partenaire ou rédigez la vôtre avec « Diffuser une offre ».
          </p>
        </div>
      ) : view === "list" ? (
        <div className="space-y-2.5">{shown.map((o) => card(o, true))}</div>
      ) : (
        <div className={cx("grid items-start gap-4", cols.length > 1 && "lg:grid-cols-2")}>
          {cols.map((col) => (
            <section
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={drop(col.id)}
              className="rounded-3xl border border-white/70 bg-white/45 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/10 dark:bg-white/[0.03]"
            >
              <h3 className="flex items-center gap-2 px-2 py-2.5 text-[13px] font-extrabold text-[#0B2235] dark:text-white">
                <i className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />
                {col.label}
                <span className="ml-auto grid h-5 min-w-[22px] place-items-center rounded-full bg-white/80 px-1.5 text-[11px] font-black tabular-nums text-slate-500 shadow-sm dark:bg-white/10 dark:text-slate-300">
                  {shown.filter((o) => META.status(o) === col.id).length}
                </span>
              </h3>
              <div className={cx("grid gap-2.5", cols.length === 1 ? "md:grid-cols-2 xl:grid-cols-3" : "xl:grid-cols-2")}>
                {shown.filter((o) => META.status(o) === col.id).map((o) => card(o))}
              </div>
            </section>
          ))}
        </div>
      )}
      {cand && (
        <CandidatesModal
          key={cand.id}
          offer={cand}
          onClose={() => {
            setCand(null);
            reload();
          }}
          notify={notify}
          canWrite={canWrite}
          onDone={setDone}
        />
      )}
      {placesFor && (
        <PlacesModal
          key={placesFor.id}
          offer={placesFor}
          onClose={() => setPlacesFor(null)}
          notify={notify}
          onSaved={() => {
            setPlacesFor(null);
            reload();
            setDone("Places mises à jour");
          }}
        />
      )}
      <SuccessModal open={!!done} title={done} text="C'est fait." onClose={() => setDone(null)} />
    </>
  );
}