import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { useLocalAccount } from "./localAccount";
import { invalidateReadCache, peekCachedRead, readCachedRead } from "./readCache";

interface ResourceState<T> {
  ownerId?: string;
  resource: string;
  data: T | undefined;
  status: "loading" | "error" | "ready";
  refreshing: boolean;
  errorInfo: { code: string; message: string } | null;
  savedAt: number | null;
}

/** Cache is for read-only display, not for allergen checks or authorizing writes. */
export function useCachedResource<T>(resource: string, loader: () => Promise<T>) {
  const account = useLocalAccount();
  const ownerId = account?.id;
  const initial = peekCachedRead<T>(resource);
  const [state, setState] = useState<ResourceState<T>>({
    ownerId, resource, data: initial?.value, status: initial ? "ready" : "loading",
    refreshing: false, errorInfo: null, savedAt: initial?.savedAt ?? null,
  });
  const sequence = useRef(0);
  const load = useCallback(() => {
    const attempt = ++sequence.current;
    let networkDone = false;
    setState(previous => previous.ownerId === ownerId && previous.resource === resource
      ? { ...previous, refreshing: true, errorInfo: null }
      : { ownerId, resource, data: undefined, status: "loading", refreshing: true, errorInfo: null, savedAt: null });
    const cached = readCachedRead<T>(resource);
    void cached.then(entry => {
      if (!entry || networkDone || sequence.current !== attempt) return;
      setState({ ownerId, resource, data: entry.value, status: "ready", refreshing: true, errorInfo: null, savedAt: entry.savedAt });
    });
    void loader().then(data => {
      networkDone = true;
      if (sequence.current !== attempt) return;
      setState({ ownerId, resource, data, status: "ready", refreshing: false, errorInfo: null,
        savedAt: peekCachedRead<T>(resource)?.savedAt ?? Date.now() });
    }).catch(async error => {
      networkDone = true;
      const entry = await cached;
      if (sequence.current !== attempt) return;
      const code = typeof error?.code === "string" ? error.code : "network_error";
      if (code === "unauthorized") void invalidateReadCache(resource, ownerId);
      setState(previous => {
        const previousData = previous.ownerId === ownerId && previous.resource === resource ? previous.data : undefined;
        const fallback = previousData !== undefined ? previousData : entry?.value;
        const hasCache = fallback !== undefined && code !== "unauthorized";
        return { ownerId, resource, data: hasCache ? fallback : undefined,
          status: hasCache ? "ready" : "error", refreshing: false,
          errorInfo: { code, message: error instanceof Error ? error.message : String(error) },
          savedAt: hasCache ? previous.savedAt ?? entry?.savedAt ?? null : null };
      });
    });
  }, [loader, ownerId, resource]);

  useFocusEffect(useCallback(() => {
    load();
    const subscription = AppState.addEventListener("change", next => { if (next === "active") load(); });
    return () => { sequence.current++; subscription.remove(); };
  }, [load]));

  // Account changes must hide old data during render, before effects can run.
  const current = state.ownerId === ownerId && state.resource === resource ? state : {
    ownerId, resource, data: undefined, status: "loading" as const, refreshing: true, errorInfo: null, savedAt: null,
  };
  return { ...current, reload: load };
}
