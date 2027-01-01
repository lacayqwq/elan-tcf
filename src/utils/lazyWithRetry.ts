import React from 'react';

const RELOAD_GUARD_KEY = 'elan_tcf_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const name = err instanceof Error ? err.name : '';
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : String(err);
  const haystack = `${name} ${message}`;
  return (
    /Failed to fetch dynamically imported module/i.test(haystack) ||
    /Importing a module script failed/i.test(haystack) ||
    /Loading chunk/i.test(haystack) ||
    /ChunkLoadError/i.test(haystack) ||
    /error loading dynamically imported module/i.test(haystack)
  );
}

export function attemptOnceReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    const lastAt = raw ? Number(raw) : 0;
    const now = Date.now();
    if (Number.isFinite(lastAt) && lastAt > 0 && now - lastAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
  } catch {
    return false;
  }

  const doReload = () => window.location.reload();
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .catch(() => {})
      .finally(doReload);
  } else {
    doReload();
  }
  return true;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await factory();
    } catch (firstErr) {
      await delay(250);
      try {
        return await factory();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr) || isChunkLoadError(firstErr)) {
          if (attemptOnceReload()) {
            return new Promise<{ default: T }>(() => {});
          }
        }
        throw secondErr;
      }
    }
  });
}
