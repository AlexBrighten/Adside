'use client';

import { useCallback, useSyncExternalStore } from 'react';

const ADSIDE_STORAGE_EVENT = 'adside-local-storage-change';

const parsedCache = new Map<string, { raw: string | null; value: unknown }>();

function subscribeStorage(key: string, onStoreChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === key) {
      onStoreChange();
    }
  };
  const onCustom = (e: Event) => {
    const custom = e as CustomEvent<string>;
    if (!custom.detail || custom.detail === key) {
      onStoreChange();
    }
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener(ADSIDE_STORAGE_EVENT, onCustom);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(ADSIDE_STORAGE_EVENT, onCustom);
  };
}

export function useLocalStorageJson<T>(key: string, fallback: T): [T, (next: T | null) => void] {
  const subscribe = useCallback((cb: () => void) => subscribeStorage(key, cb), [key]);

  const getSnapshot = useCallback((): T => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const cached = parsedCache.get(key);
      if (cached && cached.raw === raw) {
        return cached.value as T;
      }
      const parsed = JSON.parse(raw) as T;
      parsedCache.set(key, { raw, value: parsed });
      return parsed;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T | null) => {
      try {
        if (next === null) {
          window.localStorage.removeItem(key);
          parsedCache.delete(key);
        } else {
          const raw = JSON.stringify(next);
          window.localStorage.setItem(key, raw);
          parsedCache.set(key, { raw, value: next });
        }
        window.dispatchEvent(new CustomEvent(ADSIDE_STORAGE_EVENT, { detail: key }));
      } catch {
        // Ignore storage quota errors
      }
    },
    [key]
  );

  return [value, setValue];
}

export function useLocalStorageString(
  key: string,
  fallback: string
): [string, (next: string) => void] {
  const subscribe = useCallback((cb: () => void) => subscribeStorage(key, cb), [key]);

  const getSnapshot = useCallback((): string => {
    try {
      return window.localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const getServerSnapshot = useCallback((): string => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: string) => {
      try {
        window.localStorage.setItem(key, next);
        window.dispatchEvent(new CustomEvent(ADSIDE_STORAGE_EVENT, { detail: key }));
      } catch {
        // Ignore storage quota errors
      }
    },
    [key]
  );

  return [value, setValue];
}
