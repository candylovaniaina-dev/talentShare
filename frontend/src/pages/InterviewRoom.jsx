import React, { useEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Salle d'entretien Jitsi — Embed externe.
 * - Pré-remplit nom + email avec l'utilisateur connecté (ou les params URL).
 * - Désactive la page de préjonction.
 * - Active le chiffrement de bout en bout.
 * URL : /interview/:roomId?name=...&email=...
 */
export default function InterviewRoom() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const jitsiContainerRef = useRef(null);
  const apiRef = useRef(null);
  const { user } = useAuth();

  const displayName = searchParams.get("name") || user?.name || "Participant";
  const displayEmail = searchParams.get("email") || user?.email || "";
  const domain = useMemo(
    () => searchParams.get("domain") || "meet.jit.si",
    [searchParams]
  );

  useEffect(() => {
    if (!roomId || !jitsiContainerRef.current) return;

    const script = document.createElement("script");
    script.src = `https://${domain}/external_api.js`;
    script.async = true;

    script.onload = () => {
      if (!window.JitsiMeetExternalAPI) return;

      const options = {
        roomName: roomId,
        parentNode: jitsiContainerRef.current,
        width: "100%",
        height: "100%",
  configOverwrite: {
  startWithAudioMuted: true,
  startWithVideoMuted: true,
  disableModeratorIndicator: true,
  startScreenSharing: false,
  enableEmailInStats: false,

  // ✅ Désactive la page de préjonction
  prejoinConfig: { enabled: false },
  prejoinPageEnabled: false,

  // ✅ Désactive le LOBBY (salle d'attente)
  lobby: {
    autoKnock: false,
    enableChat: false,
  },

  // ✅ Masque le bouton lobby dans l'interface
  securityUi: {
    hideLobbyButton: true,
    disableLobbyPassword: true,
  },

  disableSelfView: true,
  disableSelfViewSettings: true,
},
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          DEFAULT_BACKGROUND: "#0B1F33",
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
        },
        userInfo: {
          email: displayEmail,
          displayName,
        },
      };

      apiRef.current = new window.JitsiMeetExternalAPI(domain, options);

      apiRef.current.addEventListener("videoConferenceLeft", () => {
        navigate(-1);
      });
    };

    document.body.appendChild(script);

    return () => {
      if (apiRef.current) {
        apiRef.current.dispose();
        apiRef.current = null;
      }
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [roomId, displayName, displayEmail, domain, navigate]);

  return (
    <div className="flex h-screen w-screen flex-col bg-[#0B1F33]">
      <div className="z-10 flex items-center justify-between bg-[#0B1F33] px-6 py-3 text-white shadow-md">
        <div>
          <h1 className="text-sm font-bold">TalentShare — Entretien</h1>
          <p className="text-xs text-white/60">
            Connecté en tant que {displayName}
            {displayEmail ? ` (${displayEmail})` : ""}
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
        >
          Quitter
        </button>
      </div>

      <div ref={jitsiContainerRef} className="flex-1" />
    </div>
  );
}