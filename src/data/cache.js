// Reliable small client cache for CashHaiTo.
// This intentionally uses normal React state + subscriptions instead of
// useSyncExternalStore so route changes cannot leave the page visually blank.
import { useCallback, useEffect, useState } from "react";

const entries = new Map();
const listeners = new Map();
const inflight = new Map();
const fetchers = new Map();
const STALE_MS = 5000;

const notify = (key) => {
  const set = listeners.get(key);
  if (set) set.forEach((fn) => fn());
};

const isStale = (key, ms = STALE_MS) => {
  const e = entries.get(key);
  return !e || Date.now() - e.ts > ms;
};

const subscribe = (key, fn) => {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(fn);
  return () => {
    set.delete(fn);
    if (!set.size) listeners.delete(key);
  };
};

export function load(key, fetcher = fetchers.get(key)) {
  if (!fetcher) return Promise.resolve();
  if (inflight.has(key)) return inflight.get(key);

  const promise = Promise.resolve()
    .then(() => fetcher())
    .then((data) => {
      entries.set(key, { data, error: null, ts: Date.now() });
      notify(key);
      return data;
    })
    .catch((error) => {
      const old = entries.get(key);
      entries.set(key, { data: old?.data, error, ts: Date.now() });
      notify(key);
      return undefined;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

export const prefetch = (key, fetcher) => {
  fetchers.set(key, fetcher);
  if (isStale(key)) void load(key, fetcher);
};

export function invalidate(prefix) {
  const jobs = [];
  for (const key of entries.keys()) {
    if (!key.startsWith(prefix)) continue;
    const old = entries.get(key);
    entries.set(key, { ...old, ts: 0 });
    if (listeners.get(key)?.size) jobs.push(load(key, fetchers.get(key)));
  }
  return Promise.all(jobs);
}

export function reset(prefix) {
  const jobs = [];
  for (const key of [...entries.keys()]) {
    if (!key.startsWith(prefix)) continue;
    entries.delete(key);
    notify(key);
    if (listeners.get(key)?.size) jobs.push(load(key, fetchers.get(key)));
  }
  return Promise.all(jobs);
}

export function useQuery(key, fetcher, { interval = 0, enabled = true, keepPrevious = false } = {}) {
  const [snap, setSnap] = useState(() => entries.get(key));

  const refresh = useCallback(() => {
    fetchers.set(key, fetcher);
    return load(key, fetcher);
  }, [key, fetcher]);

  useEffect(() => {
    if (!enabled) return undefined;
    fetchers.set(key, fetcher);

    const sync = () => setSnap(entries.get(key));
    const unsubscribe = subscribe(key, sync);
    sync();

    if (isStale(key)) void load(key, fetcher);

    const onFocus = () => {
      if (document.visibilityState === "visible" && isStale(key, 2000)) void load(key, fetcher);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    const timer = interval
      ? window.setInterval(() => {
          if (document.visibilityState === "visible" && isStale(key, interval - 500)) void load(key, fetcher);
        }, interval)
      : 0;

    return () => {
      unsubscribe();
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      if (timer) window.clearInterval(timer);
    };
  }, [key, fetcher, enabled, interval]);

  const data = snap?.data !== undefined ? snap.data : keepPrevious ? snap?.data : undefined;
  return {
    data,
    error: snap?.error,
    loading: enabled && data === undefined && !snap?.error,
    refetch: refresh,
  };
}
