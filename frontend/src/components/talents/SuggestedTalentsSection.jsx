import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import TalentProfileModal from "./TalentProfileModal";

const FONT = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';

function useJakartaFont() {
  useEffect(() => {
    if (document.getElementById("jakarta-font")) return;
    const link = document.createElement("link");
    link.id = "jakarta-font";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);
}

const AVATAR_GRADIENTS = [
  "from-[#16B8B1] to-[#0e8f98]",
  "from-[#3478E8] to-[#2a5fc0]",
  "from-[#163650] to-[#0B2235]",
  "from-teal-500 to-cyan-600",
  "from-[#16B8B1] to-[#3478E8]",
];

function hashName(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function Avatar({ path, name }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (path) {
    return (
      <img
        src={`/storage/${path}`}
        alt={name || "Avatar"}
        className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-white/10"
      />
    );
  }

  const gradient = AVATAR_GRADIENTS[hashName(name) % AVATAR_GRADIENTS.length];

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-[13px] font-semibold text-white`}
    >
      {initials}
    </div>
  );
}

function completeness(profile) {
  const skills = Array.isArray(profile.skills) ? profile.skills.length : 0;
  return (
    (profile.avatar_path || profile.user?.avatar_path ? 2 : 0) +
    (profile.headline ? 2 : 0) +
    (skills > 0 ? 1 : 0) +
    (profile.is_verified ? 2 : 0) +
    (profile.bio ? 1 : 0)
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-1 p-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 p-2.5">
          <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded-full bg-slate-100 dark:bg-white/10" />
            <div className="h-2.5 w-3/5 rounded-full bg-slate-100 dark:bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SuggestedTalentsSection() {
  useJakartaFont();

  const navigate = useNavigate();
  const { user } = useAuth();

  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTalent, setSelectedTalent] = useState(null);

  const lastLoad = useRef(0);
  const mounted = useRef(true);

  const load = useCallback(
    (silent = false) => {
      if (silent) setRefreshing(true);

      return api
        .get("/professional-profiles", { params: { per_page: 20 } })
        .then((res) => {
          const list = Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
              ? res.data
              : [];

          const filtered = list
            .filter((profile) => {
              const profileUser = profile.user || {};
              if (!profileUser.id || profileUser.id === user?.id) return false;
              return (
                profileUser.role === "employee" ||
                profileUser.role === "student"
              );
            })
            .sort((a, b) => completeness(b) - completeness(a))
            .slice(0, 5);

          if (mounted.current) setTalents(filtered);
        })
        .catch((err) => {
          console.error("Erreur chargement talents suggérés :", err);
          if (mounted.current && !silent) setTalents([]);
        })
        .finally(() => {
          lastLoad.current = Date.now();
          if (mounted.current) {
            setLoading(false);
            setRefreshing(false);
          }
        });
    },
    [user?.id]
  );

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  // Actualisation automatique quand l'utilisateur revient sur l'onglet
  useEffect(() => {
    const onFocus = () => {
      if (Date.now() - lastLoad.current > 60000) load(true);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const openMessage = (talent) => {
    const userId = talent.user?.id || talent.user_id;
    if (userId) navigate(`/messages?to=${userId}`);
  };

  return (
    <>
      <section
        style={{ fontFamily: FONT }}
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-[#0F2A40]"
      >
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-white">
            Talents suggérés
          </h3>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing || loading}
            className="text-[11px] font-medium text-slate-400 transition hover:text-teal-600 disabled:opacity-50"
          >
            {refreshing ? "Actualisation…" : "Actualiser"}
          </button>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : talents.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
              Aucun talent à suggérer
            </p>
            <p className="mx-auto mt-1 max-w-[220px] text-xs leading-5 text-slate-500 dark:text-slate-400">
              Les nouveaux profils apparaîtront ici dès qu’ils seront
              disponibles.
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5 p-2">
            {talents.map((talent) => {
              const profileUser = talent.user || {};
              const name = profileUser.name || "Talent";
              const headline = talent.headline || "Profil talent";
              const avatar = talent.avatar_path || profileUser.avatar_path;
              const isStudent =
                talent.profile_type === "student" ||
                profileUser.role === "student";
              const location = talent.city || talent.country || null;
              const skills = Array.isArray(talent.skills)
                ? talent.skills.slice(0, 2)
                : [];

              return (
                <li key={talent.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedTalent(talent)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedTalent(talent);
                      }
                    }}
                    className="group flex cursor-pointer items-center gap-3 rounded-xl p-2.5 outline-none transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-400/50 dark:hover:bg-white/5"
                  >
                    <Avatar path={avatar} name={name} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-semibold text-slate-800 transition group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                          {name}
                        </p>
                        {talent.is_verified && (
                          <span
                            title="Profil vérifié"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#16B8B1]"
                          />
                        )}
                      </div>

                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {headline}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                            isStudent
                              ? "bg-blue-50 text-[#3478E8] dark:bg-[#3478E8]/15 dark:text-blue-300"
                              : "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300"
                          }`}
                        >
                          {isStudent ? "Jeune talent" : "Professionnel"}
                        </span>

                        {skills.map((skill) => (
                          <span
                            key={skill.id || skill.name}
                            className="max-w-[90px] truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300"
                          >
                            {skill.name}
                          </span>
                        ))}

                        {location && (
                          <span className="truncate text-[10px] text-slate-400">
                            {location}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openMessage(talent);
                      }}
                      aria-label={`Envoyer un message à ${name}`}
                      className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 dark:border-white/10 dark:bg-transparent dark:text-slate-300"
                    >
                      Écrire
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-slate-100 px-3 py-2 dark:border-white/10">
          <button
            type="button"
            onClick={() => navigate("/explore-dashboard")}
            className="group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-teal-700 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Découvrir tous les talents
            <ArrowRight
              size={14}
              className="transition group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </section>

      {selectedTalent && (
        <TalentProfileModal
          profileId={selectedTalent.id}
          onClose={() => setSelectedTalent(null)}
          onMessage={(userId) => {
            setSelectedTalent(null);
            navigate(`/messages?to=${userId}`);
          }}
        />
      )}
    </>
  );
}