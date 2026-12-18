import { useEffect, useState } from "react";
import api from "../services/api.js";

function usePoll(enabled, hidden, load, key) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    if (hidden) { setN(0); return; }
    let off = false;
    const run = () => load().then((v) => !off && setN(v || 0)).catch(() => {});
    run();
    const id = setInterval(run, 60000);
    return () => { off = true; clearInterval(id); };
  }, [enabled, hidden, key]);
  return [n, setN];
}

function useSeen(on, url, reset, key) {
  useEffect(() => {
    if (on) api.post(url).then(() => reset(0)).catch(() => reset(0));
  }, [on, key]);
}

export default function useShellCounts(user, path) {
  const id = user?.id;
  const at = (...p) => p.some((x) => path.startsWith(x));
  const key = `${id}|${path}`;
  const get = (url, field = "count", cfg) => () => api.get(url, cfg).then((r) => r.data?.[field]);
  const onOffers = at("/job-offers", "/explorer");
  const onReqs = at("/browse-requests", "/explorer");
  const onProps = at("/my-activity", "/company", "/collaborations");

  const [messages] = usePoll(true, at("/messages"), get("/conversations/unread-count", "unread_count"), id);
  const [offers, setOffers] = usePoll(!!id, onOffers, get("/job-offers/count-new"), key);
  const [requests, setRequests] = usePoll(!!id, onReqs, get("/resource-requests/count-new"), key);
  const [proposals, setProposals] = usePoll(!!id, onProps, get("/proposals/count-new"), key);
  const [admin] = usePoll(!!id && user?.role === "admin", false, () =>
    api.get("/admin/verification-requests", { params: { status: "pending", per_page: 5 } })
      .then((r) => r.data?.counts?.pending), key);
  usePoll(!!id && ["student", "employee"].includes(user?.role), at("/opportunites"), () => {
    const since = localStorage.getItem(`talentshare_radar_seen_${id}`);
    return get("/radar/count-new", "count", { params: since ? { since } : {} })();
  }, key);

  useSeen(!!id && onOffers, "/job-offers/mark-seen", setOffers, key);
  useSeen(!!id && onReqs, "/resource-requests/mark-seen", setRequests, key);
  useSeen(!!id && onProps, "/proposals/mark-seen", setProposals, key);

  return { messages, newProposals: proposals, newExplorer: offers + requests, adminPending: admin };
}
