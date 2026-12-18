import { useCallback, useMemo } from "react";
import { api } from "./api.js";
import { useQuery, prefetch, invalidate, reset } from "./cache.js";

const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== "" && v != null && v !== false)).toString();

export const requestsKey = (p) => "requests?" + qs(p);

export function useRequests(params = {}, opts = {}) {
  const query = useMemo(() => qs(params), [params.type, params.q, params.mine, params.limit, params.offset]);
  const key = useMemo(() => "requests?" + query, [query]);
  const fetcher = useCallback(() => api.get("/requests" + (query ? "?" + query : "")), [query]);
  return useQuery(key, fetcher, { interval: 20000, keepPrevious: true, ...opts });
}

export const prefetchRequests = (params = {}) => {
  const query = qs(params);
  const key = "requests?" + query;
  return prefetch(key, () => api.get("/requests" + (query ? "?" + query : "")));
};

export function useRequest(id) {
  const key = "request:" + id;
  const fetcher = useCallback(() => api.get("/requests/" + id).then((d) => d.request), [id]);
  return useQuery(key, fetcher);
}

export function useWallet(enabled) {
  const fetcher = useCallback(() => api.get("/wallet"), []);
  return useQuery("wallet", fetcher, { enabled });
}

export const refreshData = () => Promise.all([
  invalidate("request"),
  invalidate("requests"),
  invalidate("wallet"),
]);

export const onAuthChange = () => Promise.all([reset("request"), reset("wallet")]);

export const BROWSE_LIMIT = 100;
