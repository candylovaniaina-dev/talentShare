import { useEffect, useRef } from "react";

/**
 * Rafraîchit périodiquement un callback (ex: load()) tant que l'onglet est visible.
 *
 * - Appelle immédiatement le callback au montage.
 * - Rafraîchit aussi au retour sur l'onglet (window focus / visibilitychange).
 * - Nettoie proprement l'intervalle et les listeners.
 *
 * @param {Function} cb   fonction à exécuter (souvent un useCallback)
 * @param {number}   ms   intervalle en millisecondes (par défaut 20000)
 */
export default function useLiveRefresh(cb, ms = 20000) {
  const cbRef = useRef(cb);
  cbRef.current = cb;

  useEffect(() => {
    if (typeof cbRef.current !== "function") return;

    // Premier appel immédiat
    try { cbRef.current(); } catch { /* silencieux */ }

    const tick = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try { cbRef.current(); } catch { /* silencieux */ }
    };

    const interval = setInterval(tick, ms);

    const onVisible = () => {
      if (!document.hidden) tick();
    };

    const onFocus = () => tick();

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ms]);
}