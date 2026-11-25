import React, { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import api from "../services/api";
import { SuccessModal, ErrorModal } from "./ui/ConfirmModal";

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

const Dot = ({ ok, optional }) => (
  <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-[#16B8B1]" : optional ? "bg-slate-300 dark:bg-white/20" : "bg-amber-400"}`} />
);

export default function ApplyModal({ offer, onClose, onSuccess }) {
  useJakartaFont();

  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [cvFile, setCvFile] = useState(null);
  const [useExistingCv, setUseExistingCv] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null); // { title, text }
  const [done, setDone] = useState(false);

  const fail = (text, title = "Candidature non envoyée") => setError({ title, text });

  useEffect(() => {
    Promise.all([
      api.get("/profile/me").catch(() => ({ data: null })),
      api.get("/portfolio/my").catch(() => ({ data: null })),
    ])
      .then(([profileRes, portfolioRes]) => {
        setProfile(profileRes.data);

        const p = portfolioRes.data;
        const hasPortfolio = p?.public_slug && (p?.title || p?.id);
        setPortfolio(hasPortfolio ? p : null);
      })
      .catch(() => fail("Impossible de charger vos informations.", "Chargement impossible"))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (coverLetter.trim().length < 50) {
      fail("La lettre de motivation doit faire au moins 50 caractères.", "Lettre trop courte");
      return;
    }

    if (coverLetter.length > 5000) {
      fail("La lettre de motivation ne peut pas dépasser 5 000 caractères.", "Lettre trop longue");
      return;
    }

    if (!useExistingCv && cvFile) {
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];

      const validExtension = /\.(pdf|doc|docx)$/i.test(cvFile.name);

      if (!validExtension || (cvFile.type && !allowedTypes.includes(cvFile.type))) {
        fail("Format invalide. Choisissez un fichier PDF, DOC ou DOCX.", "CV non valide");
        return;
      }

      if (cvFile.size > 5 * 1024 * 1024) {
        fail("Le CV ne doit pas dépasser 5 Mo.", "CV trop volumineux");
        return;
      }
    }

    setSending(true);

    try {
      const formData = new FormData();
      formData.append("job_offer_id", offer.id);
      formData.append("cover_letter", coverLetter);

      if (portfolio?.id) {
        formData.append("portfolio_id", portfolio.id);
      }

      if (!useExistingCv && cvFile) {
        formData.append("cv", cvFile);
      }

      await api.post("/applications", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setDone(true);
    } catch (err) {
      if (err.response?.status === 409) {
        fail("Vous avez déjà postulé à cette offre.", "Déjà postulé");
      } else {
        fail(err.response?.data?.message || "Erreur lors de l'envoi.");
      }
    } finally {
      setSending(false);
    }
  };

  const finish = () => {
    setDone(false);
    onClose();
    onSuccess?.();
  };

  const hasCv = !!profile?.cv_path;
  const letterLen = coverLetter.trim().length;
  const letterOk = letterLen >= 50 && coverLetter.length <= 5000;
  const cvOk = useExistingCv ? hasCv : !!cvFile;

  const canSubmit = letterOk && !sending && !loading;

  // Brouillon généré automatiquement à partir de l'offre
  const generateDraft = () => {
    const name = profile?.user?.name || profile?.name || "";
    const company = offer.company?.name ? ` au sein de ${offer.company.name}` : "";
    setCoverLetter(
      `Madame, Monsieur,\n\nJe souhaite vous proposer ma candidature pour le poste « ${offer.title} »${company}. Mon parcours et mes compétences correspondent aux missions décrites, et je suis motivé(e) à les mettre au service de votre équipe.\n\nJe serais ravi(e) de vous rencontrer pour échanger plus en détail sur ma candidature.\n\nCordialement,${name ? `\n${name}` : ""}`
    );
  };

  const sectionTitle = "text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400";
  const selectedOption = "border-[#16B8B1] bg-[#16B8B1]/[0.06] ring-2 ring-[#16B8B1]/15";
  const normalOption = "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-transparent dark:hover:border-white/20";

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06141F]/65 p-4 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-2xl dark:bg-[#0F2A40]">
          <Loader2 className="animate-spin text-[#16B8B1]" size={20} />
          <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">Préparation de votre candidature…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#06141F]/65 p-3 font-['Plus_Jakarta_Sans',sans-serif] backdrop-blur-sm sm:p-6"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
          className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_28px_100px_rgba(6,20,31,0.35)] dark:bg-[#0F2A40]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1 shrink-0 bg-gradient-to-r from-[#7BE9D3] via-[#16B8B1] to-[#3478E8]" />

          {/* En-tête compact */}
          <header className="shrink-0 border-b border-slate-100 px-5 py-4 sm:px-7 dark:border-white/10">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#0F9691]">Candidature</p>
                <h2 id="apply-modal-title" className="mt-1 truncate text-[18px] font-semibold tracking-tight text-[#0B2235] dark:text-white">
                  {offer.title}
                </h2>
                {offer.company?.name && <p className="mt-0.5 truncate text-[12.5px] text-slate-500 dark:text-slate-400">{offer.company.name}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>

            {/* Suivi de préparation */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Dot ok={!!portfolio} optional />Portfolio {portfolio ? "joint" : "(facultatif)"}</span>
              <span className="inline-flex items-center gap-1.5"><Dot ok={cvOk} optional />CV {cvOk ? "prêt" : "(facultatif)"}</span>
              <span className="inline-flex items-center gap-1.5"><Dot ok={letterOk} />Lettre {letterOk ? "prête" : "à rédiger"}</span>
            </div>
          </header>

          {/* Formulaire */}
          <form id="application-form" onSubmit={submit} className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
            {/* Portfolio */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className={sectionTitle}>Portfolio</h3>
                <span className="text-[11px] text-slate-400">Facultatif</span>
              </div>

              {portfolio ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#16B8B1] bg-[#16B8B1]/[0.06] p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-[#0B2235] dark:text-white">{portfolio.title || "Mon portfolio"}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">Votre portfolio sera associé à cette candidature.</p>
                  </div>
                  <a
                    href={`/portfolio/${portfolio.public_slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-full border border-[#16B8B1]/50 bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#0F9691] transition hover:bg-[#16B8B1]/10 dark:bg-transparent"
                  >
                    Voir
                  </a>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/70 p-4 dark:border-amber-400/20 dark:bg-amber-400/10">
                  <p className="text-[13px] font-semibold text-[#0B2235] dark:text-white">Aucun portfolio disponible</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-600 dark:text-slate-300">
                    Vous pouvez tout de même envoyer votre candidature sans portfolio.
                  </p>
                  <a href="/profile" className="mt-2.5 inline-block text-[12px] font-medium text-[#0F9691] hover:underline">
                    Créer mon portfolio
                  </a>
                </div>
              )}
            </section>

            {/* CV */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className={sectionTitle}>Curriculum vitæ</h3>
                <span className="text-[11px] text-slate-400">PDF, DOC, DOCX</span>
              </div>

              <div className="space-y-2.5">
                {hasCv && (
                  <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${useExistingCv ? selectedOption : normalOption}`}>
                    <input type="radio" name="cv-choice" checked={useExistingCv} onChange={() => setUseExistingCv(true)} className="mt-1 h-4 w-4 accent-[#16B8B1]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-[#0B2235] dark:text-white">Utiliser mon CV actuel</p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">Le document déjà enregistré dans votre profil.</p>
                    </div>
                  </label>
                )}

                <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${!useExistingCv ? selectedOption : normalOption}`}>
                  <input type="radio" name="cv-choice" checked={!useExistingCv} onChange={() => setUseExistingCv(false)} className="mt-1 h-4 w-4 accent-[#16B8B1]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-[#0B2235] dark:text-white">Utiliser un autre CV</p>
                    <p className="mt-0.5 break-words text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {cvFile ? cvFile.name : "Choisissez un fichier sur votre appareil (5 Mo maximum)."}
                    </p>

                    {!useExistingCv && (
                      <label className="mt-3 inline-flex cursor-pointer items-center rounded-full border border-[#16B8B1]/50 bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#0F9691] transition hover:bg-[#16B8B1]/10 dark:bg-transparent">
                        {cvFile ? "Changer de fichier" : "Choisir un fichier"}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setCvFile(file);
                              setError(null);
                            }
                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                  </div>
                </label>

                {!hasCv && <p className="text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">Aucun CV n'est enregistré dans votre profil.</p>}
              </div>
            </section>

            {/* Lettre de motivation */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <label htmlFor="cover-letter" className={sectionTitle}>
                  Lettre de motivation <span className="text-rose-500">*</span>
                </label>
                {coverLetter.trim().length === 0 ? (
                  <button type="button" onClick={generateDraft} className="text-[11.5px] font-medium text-[#0F9691] hover:underline">
                    Générer un brouillon
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Obligatoire</span>
                )}
              </div>

              <textarea
                id="cover-letter"
                required
                rows={7}
                maxLength={5000}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Présentez votre intérêt pour cette offre, vos compétences et ce que vous pourriez apporter à l'équipe…"
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-4 text-[13.5px] leading-6 text-[#0B2235] outline-none transition placeholder:text-slate-400 focus:border-[#16B8B1] focus:bg-white focus:ring-4 focus:ring-[#16B8B1]/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-transparent"
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className={`text-[12px] font-medium ${letterLen < 50 ? "text-amber-600" : "text-[#0F9691]"}`}>
                  {letterLen < 50 ? `Encore ${50 - letterLen} caractères minimum` : "Votre lettre est prête"}
                </span>
                <span className={`text-[12px] tabular-nums ${coverLetter.length >= 5000 ? "font-semibold text-rose-600" : "text-slate-400"}`}>
                  {coverLetter.length.toLocaleString("fr-FR")} / 5 000
                </span>
              </div>
            </section>
          </form>

          {/* Pied de fenêtre */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7 dark:border-white/10 dark:bg-[#0F2A40]">
            <p className="hidden text-[12px] text-slate-400 sm:block">Vérifiez vos informations avant l'envoi.</p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-[12.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#0B2235] dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Annuler
              </button>

              <button
                type="submit"
                form="application-form"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16B8B1] px-6 py-2.5 text-[12.5px] font-semibold text-[#0B2235] transition hover:bg-[#0F9691] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                {sending ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Envoi en cours…
                  </>
                ) : (
                  "Envoyer ma candidature"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <ErrorModal open={!!error} title={error?.title} text={error?.text} onClose={() => setError(null)} />

      <SuccessModal
        open={done}
        title="Candidature envoyée"
        text={`Votre candidature pour « ${offer.title} »${offer.company?.name ? ` chez ${offer.company.name}` : ""} a bien été transmise. Vous serez notifié dès que le recruteur l'aura consultée.`}
        primaryLabel="Terminer"
        onClose={finish}
      />
    </>
  );
}