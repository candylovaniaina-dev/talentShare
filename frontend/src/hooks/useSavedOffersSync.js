import { useEffect, useState, useCallback } from "react";

// 👇 On met le code directement ici pour éviter le bug d'import Docker
export const getSavedOffersKey = (userId) =>
  `talentshare_saved_offers_${userId || "guest"}`;

const emitSavedOffersUpdate = (userId, ids) => {
  window.dispatchEvent(
    new CustomEvent("savedOffersUpdated", { detail: { userId, ids } })
  );
};

const readSavedOffers = (userId) => {
  try {
    const raw = localStorage.getItem(getSavedOffersKey(userId));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSavedOffers = (userId, ids) => {
  localStorage.setItem(getSavedOffersKey(userId), JSON.stringify(ids));
  emitSavedOffersUpdate(userId, ids);
};
// 👆 Fin du code copié

export function useSavedOffersSync(userId) {
  const [ids, setIds] = useState(() => readSavedOffers(userId));

  useEffect(() => {
    const onUpdate = (e) => {
      if (String(e.detail.userId) === String(userId)) {
        setIds(e.detail.ids);
      }
    };
    window.addEventListener("savedOffersUpdated", onUpdate);
    return () => window.removeEventListener("savedOffersUpdated", onUpdate);
  }, [userId]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === getSavedOffersKey(userId)) {
        setIds(readSavedOffers(userId));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [userId]);

  useEffect(() => {
    setIds(readSavedOffers(userId));
  }, [userId]);

  const toggle = useCallback(
    (id) => {
      const current = readSavedOffers(userId);
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      writeSavedOffers(userId, next);
      setIds(next);
    },
    [userId]
  );

  return [ids, toggle];
}