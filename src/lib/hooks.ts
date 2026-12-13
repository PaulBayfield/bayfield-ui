import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "./api.ts";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

/** Phone-sized layout: drawer sidebar, stacked panels. */
export const MOBILE_QUERY = "(max-width: 760px)";

/** Responses by path, so going back to a page shows it at once while it refreshes. */
const cache = new Map<string, unknown>();

export interface Loaded<T> {
  data: T | undefined;
  /** The path `data` was loaded from: while the next path loads, the previous data stays on screen. */
  for: string | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
}

/** Loads `path` into the cache ahead of time (the days next to the one on screen), quietly. */
export function prefetch(path: string) {
  if (cache.has(path) || prefetching.has(path)) return;
  prefetching.add(path);
  api(path).then(
    (value) => cache.set(path, value),
    () => {},
  ).finally(() => prefetching.delete(path));
}
const prefetching = new Set<string>();

/** How often live data is refetched while the page is visible. */
/** Requests in flight: hooks asking for the same path at once (a dashboard's widgets) share one request. */
const pending = new Map<string, Promise<unknown>>();

function shared<T>(path: string): Promise<T> {
  let p = pending.get(path) as Promise<T> | undefined;
  if (!p) {
    p = api<T>(path).finally(() => pending.delete(path));
    pending.set(path, p);
  }
  return p;
}

let LIVE_INTERVAL = 60_000;

/** How often live data is refetched (default a minute): call once, before the app renders. */
export function setLiveInterval(ms: number) {
  LIVE_INTERVAL = ms;
}

/** One shared clock for every live hook, so they all refresh together. */
const liveListeners = new Set<() => void>();
let liveTimer: number | undefined;
let lastTick = Date.now();

function tick() {
  lastTick = Date.now();
  for (const listener of liveListeners) listener();
}

/** Refetches every live hook now (a refresh button). */
export function refreshLive() {
  tick();
}

// ---------- Requests in flight, for a refresh button's spinner ----------

let inFlight = 0;
const flightListeners = new Set<() => void>();
function setInFlight(delta: number) {
  inFlight += delta;
  for (const listener of flightListeners) listener();
}

/** Whether any useApi request is loading (background refreshes included). */
export function useFetching(): boolean {
  return useSyncExternalStore(
    (listener) => {
      flightListeners.add(listener);
      return () => flightListeners.delete(listener);
    },
    () => inFlight > 0,
  );
}

function onVisible() {
  // Catch up at once when coming back to a tab that was hidden for a while.
  if (document.visibilityState === "visible" && Date.now() - lastTick >= LIVE_INTERVAL) tick();
}

function subscribeLive(listener: () => void): () => void {
  liveListeners.add(listener);
  if (liveListeners.size === 1) {
    lastTick = Date.now();
    liveTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") tick();
    }, LIVE_INTERVAL);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    liveListeners.delete(listener);
    if (liveListeners.size === 0) {
      window.clearInterval(liveTimer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

/**
 * GETs `path` (null: nothing to load), keeping the previous data on screen while the next loads.
 * With `live`, it is also refetched in the background every minute while the page is visible.
 */
export function useApi<T>(path: string | null, live = false): Loaded<T> {
  const [data, setData] = useState<T | undefined>(() => (path ? (cache.get(path) as T | undefined) : undefined));
  const [dataFor, setDataFor] = useState<string | null>(() => (path && cache.has(path) ? path : null));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [nonce, setNonce] = useState(0);
  // Set for a background refresh, which shows no spinner and keeps the data if it fails.
  const quiet = useRef(false);

  useEffect(() => {
    if (!path || !live) return;
    return subscribeLive(() => {
      quiet.current = true;
      setNonce((n) => n + 1);
    });
  }, [path, live]);

  useEffect(() => {
    if (!path) return;
    let live = true;
    const silent = quiet.current;
    quiet.current = false;
    const hit = cache.get(path) as T | undefined;
    if (hit !== undefined) {
      setData(hit);
      setDataFor(path);
    }
    if (!silent) setLoading(true);
    setInFlight(1);
    shared<T>(path)
      .then(
      (value) => {
        cache.set(path, value);
        if (live) {
          setData(value);
          setDataFor(path);
          setError(null);
          setLoading(false);
        }
      },
      (e: Error) => {
        if (live && !silent) {
          setError(e.message);
          setLoading(false);
        }
      },
      )
      .finally(() => setInFlight(-1));
    return () => {
      live = false;
    };
  }, [path, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { data, for: dataFor, error, loading, reload };
}

/** Drops cached responses (after a change that affects stats). */
export function invalidate(prefix = "") {
  for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k);
}

/** Keeps a text field's value until submitted, with a "saved" flash. */
export function useFlash(): [string | null, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number>(undefined);
  const flash = useCallback((m: string) => {
    setMessage(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(null), 4000);
  }, []);
  return [message, flash];
}
