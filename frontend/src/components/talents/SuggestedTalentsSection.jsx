import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users, RefreshCw, BadgeCheck, MapPin } from "lucide-react";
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
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);
}

const AVATAR_GRADIENTS = [
  "from-[#7CF0E8] to-[#16B8B1] text-[#06303A]",
  "from-[#9CCBFF] to-[#4F9BF0] text-[#0A2A55]",
  "from-[#CFC6FF] to-[#8B7CF0] text-[#2A1F66]",
  "from-[#FFD479] to-[#F5A524] text-[#5A3500]",
  "from-[#2B6B88] to-[#0B3445] text-[#BFF6EF]",
];

function hashName(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function Avatar({ path, name }) {
  const [err, setErr] = useState(false);
  useEffect(() => setErr(false), [path]);

  const initials = (name || "?").split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  if (path && !err) {
    return (
      <img
        src={/^https?:/.test(path) ? path : `/storage/${path}`}
        alt={name || "Avatar"}
        onError={() => setErr(true)}
        className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-[0_10px_18px_-10px_rgba(11,52,69,0.55)] ring-2 ring-white"
      />
    );
  }

  const gradient = AVATAR_GRADIENTS[hashName(name) % AVATAR_GRADIENTS.length];
  return (
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-[13px] font-extrabold shadow-[0_10px_18px_-10px_rgba(11,52,69,0.55)] ring-2 ring-white`}>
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
    <div className="space-y-1 p-2" role="status" aria-label="Chargement des talents">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 p-2.5">
          <div className="h-12 w-12 rounded-2xl bg-[#0B3445]/[0.07]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded-full bg-[#0B3445]/[0.07]" />
            <div className="h-2.5 w-3/5 rounded-full bg-[#0B3445]/[0.07]" />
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
          const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];

          const filtered = list
            .filter((profile) => {
              const profileUser = profile.user || {};
              if (!profileUser.id || profileUser.id === user?.id) return false;
              return profileUser.role === "employee" || profileUser.role === "student";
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
    return () => { mounted.current = false; };
  }, [load]);

  // Actualisation automatique silencieuse quand l'utilisateur revient sur l'onglet (au plus 1 fois / minute)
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
        className="overflow-hidden rounded-[28px] border border-white/90 bg-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_22px_48px_-28px_rgba(11,52,69,0.35)] backdrop-blur-xl"
      >
        <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#A8EDE8]/60 via-white/30 to-[#E4DCFF]/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] text-[#06303A] shadow-[0_12px_22px_-12px_rgba(22,184,177,0.9)]">
              <Users size={17} />
            </span>
            <div>
              <h3 className="text-[14px] font-extrabold leading-tight text-[#0B3445]">Talents suggérés</h3>
              <p className="text-[11px] font-semibold text-[#0B3445]/50">Profils les plus complets</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing || loading}
            aria-label="Actualiser les talents suggérés"
            title="Actualiser"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 text-[#0B3445]/55 ring-1 ring-white transition hover:bg-white hover:text-[#0F9691] disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : talents.length === 0 ? (
          <div className="px-5 py-9 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C9F3F5] to-[#E4DCFF] text-[#0F9691]"><Users size={20} /></span>
            <p className="mt-3 text-[13px] font-extrabold text-[#0B3445]">Aucun talent à suggérer</p>
            <p className="mx-auto mt-1 max-w-[230px] text-xs leading-5 text-[#0B3445]/50">
              Les nouveaux profils apparaîtront ici dès qu’ils seront disponibles.
            </p>
          </div>
        ) : (
          <ul className="space-y-1 p-2.5">
            {talents.map((talent) => {
              const profileUser = talent.user || {};
              const name = profileUser.name || "Talent";
              const headline = talent.headline || "Profil talent";
              const avatar = talent.avatar_path || profileUser.avatar_path;
              const isStudent = talent.profile_type === "student" || profileUser.role === "student";
              const location = talent.city || talent.country || null;
              const skills = Array.isArray(talent.skills) ? talent.skills.slice(0, 2) : [];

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
                    aria-label={`Voir le profil de ${name}`}
                    className="group flex cursor-pointer items-center gap-3 rounded-[20px] bg-white/55 p-3 ring-1 ring-white outline-none transition duration-200 hover:-translate-y-px hover:bg-white/95 hover:shadow-[0_18px_30px_-20px_rgba(11,52,69,0.4)] focus-visible:ring-2 focus-visible:ring-[#16B8B1]"
                  >
                    <Avatar path={avatar} name={name} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-extrabold text-[#0B3445] transition group-hover:text-[#0F9691]">{name}</p>
                        {talent.is_verified && <BadgeCheck size={13} className="shrink-0 text-[#16B8B1]" aria-label="Profil vérifié" />}
                      </div>

                      <p className="truncate text-xs font-medium text-[#0B3445]/55">{headline}</p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${isStudent ? "bg-[#4F9BF0]/12 text-[#1F5FB0]" : "bg-[#16B8B1]/12 text-[#0B6F6B]"}`}>
                          {isStudent ? "Jeune talent" : "Professionnel"}
                        </span>
                        {skills.map((skill) => (
                          <span key={skill.id || skill.name} className="max-w-[90px] truncate rounded-md bg-[#0B3445]/[0.06] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B3445]/65">
                            {skill.name}
                          </span>
                        ))}
                        {location && (
                          <span className="inline-flex items-center gap-0.5 truncate text-[10px] font-medium text-[#0B3445]/40">
                            <MapPin size={9} /> {location}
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
                      className="shrink-0 rounded-xl bg-gradient-to-br from-[#7CF0E8] to-[#16B8B1] px-3.5 py-1.5 text-[11px] font-extrabold text-[#06303A] shadow-[0_10px_18px_-10px_rgba(22,184,177,0.85)] transition hover:-translate-y-px hover:brightness-105 active:scale-95"
                    >
                      Écrire
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="p-3 pt-1">
          <button
            type="button"
            onClick={() => navigate("/all-talents")}
            className="group flex w-full items-center justify-between rounded-2xl bg-white/80 px-4 py-3 text-xs font-extrabold text-[#0B3445] ring-1 ring-white transition hover:-translate-y-px hover:bg-white active:scale-[0.99]"
          >
            Découvrir tous les talents
            <ArrowRight size={15} className="text-[#16B8B1] transition group-hover:translate-x-1" />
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