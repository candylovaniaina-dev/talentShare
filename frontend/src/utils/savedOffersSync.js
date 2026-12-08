export const getSavedOffersKey = (userId) =>
  `talentshare_saved_offers_${userId || "guest"}`;

export const emitSavedOffersUpdate = (userId, ids) => {
  window.dispatchEvent(
    new CustomEvent("savedOffersUpdated", { detail: { userId, ids } })
  );
};

export const readSavedOffers = (userId) => {
  try {
    const raw = localStorage.getItem(getSavedOffersKey(userId));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const writeSavedOffers = (userId, ids) => {
  localStorage.setItem(getSavedOffersKey(userId), JSON.stringify(ids));
  emitSavedOffersUpdate(userId, ids);
};