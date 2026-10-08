import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocalAccount, subscribeLocalAccount } from "./localAccount";

const PREFIX = "scanalyze.read-cache.v1.";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const FRESH_MS = 30_000;
export interface CachedRead<T> { value: T; savedAt: number; ownerId: string }
const memory = new Map<string, CachedRead<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();
const versions = new Map<string, number>();
const ownerEpochs = new Map<string, number>();
// Serial writes/removals prevent a slow old write from resurrecting a cleared cache.
let diskQueue: Promise<unknown> = Promise.resolve();
function diskOperation(work: () => Promise<unknown>): Promise<void> {
  const operation = diskQueue.then(work).catch(() => { /* cache must never break the app */ });
  diskQueue = operation;
  return operation.then(() => {});
}
function storageKey(ownerId: string, resource: string) { return `${PREFIX}${ownerId}.${resource}`; }
function usable(entry: CachedRead<unknown>, ownerId: string) {
  const age = Date.now() - entry.savedAt;
  return entry.ownerId === ownerId && Number.isFinite(entry.savedAt) && age >= 0 && age <= MAX_AGE_MS;
}

/** Matches the backend's Bangkok calendar day. Yesterday's totals are never today's cache. */
export function mealLogResource(date?: string): string {
  const day = date ?? new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return `meal-log.${day}`;
}

export function peekCachedRead<T>(resource: string): CachedRead<T> | null {
  const ownerId = getLocalAccount()?.id;
  if (!ownerId) return null;
  const entry = memory.get(storageKey(ownerId, resource));
  return entry && usable(entry, ownerId) ? entry as CachedRead<T> : null;
}

export async function readCachedRead<T>(resource: string): Promise<CachedRead<T> | null> {
  const ownerId = getLocalAccount()?.id;
  if (!ownerId) return null;
  const hot = peekCachedRead<T>(resource);
  if (hot) return hot;
  const key = storageKey(ownerId, resource);
  const version = versions.get(key) ?? 0;
  const epoch = ownerEpochs.get(ownerId) ?? 0;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw || getLocalAccount()?.id !== ownerId || (versions.get(key) ?? 0) !== version || (ownerEpochs.get(ownerId) ?? 0) !== epoch) return null;
    const entry = JSON.parse(raw) as CachedRead<T>;
    if (!entry || !("value" in entry) || !usable(entry, ownerId)) return null;
    memory.set(key, entry);
    return entry;
  } catch { return null; }
}

export async function writeCachedRead<T>(resource: string, value: T, ownerId: string): Promise<void> {
  if (getLocalAccount()?.id !== ownerId) return;
  const key = storageKey(ownerId, resource);
  const entry: CachedRead<T> = { value, ownerId, savedAt: Date.now() };
  memory.set(key, entry);
  await diskOperation(() => getLocalAccount()?.id === ownerId
    ? AsyncStorage.setItem(key, JSON.stringify(entry)) : Promise.resolve());
}

/** Concurrent readers share one request. Only successful responses get cached. */
export async function fetchCachedRead<T>(resource: string, loader: () => Promise<T>): Promise<T> {
  const ownerId = getLocalAccount()?.id;
  if (!ownerId) return loader(); // Never create anonymous personal-data caches.
  const key = storageKey(ownerId, resource);
  const hot = peekCachedRead<T>(resource);
  if (hot && Date.now() - hot.savedAt < FRESH_MS) return hot.value;
  const pending = inFlight.get(key);
  if (pending) return pending as Promise<T>;
  const version = versions.get(key) ?? 0;
  const epoch = ownerEpochs.get(ownerId) ?? 0;
  const request = loader().then(async value => {
    // A mutation/account switch invalidates even responses already on the wire.
    if (getLocalAccount()?.id === ownerId && (versions.get(key) ?? 0) === version && (ownerEpochs.get(ownerId) ?? 0) === epoch) {
      await writeCachedRead(resource, value, ownerId);
    }
    return value;
  }).finally(() => { if (inFlight.get(key) === request) inFlight.delete(key); });
  inFlight.set(key, request);
  return request;
}

export async function invalidateReadCache(resourcePrefix: string, ownerId = getLocalAccount()?.id): Promise<void> {
  if (!ownerId) return;
  const prefix = storageKey(ownerId, resourcePrefix);
  ownerEpochs.set(ownerId, (ownerEpochs.get(ownerId) ?? 0) + 1);
  // Also cover disk reads which have not populated memory yet.
  versions.set(prefix, (versions.get(prefix) ?? 0) + 1);
  for (const key of new Set([...memory.keys(), ...inFlight.keys(), ...versions.keys()])) {
    if (key.startsWith(prefix)) {
      versions.set(key, (versions.get(key) ?? 0) + 1);
      memory.delete(key);
      inFlight.delete(key);
    }
  }
  await diskOperation(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  });
}

let previousOwner = getLocalAccount()?.id;
subscribeLocalAccount(() => {
  const nextOwner = getLocalAccount()?.id;
  if (previousOwner && previousOwner !== nextOwner) void invalidateReadCache("", previousOwner);
  previousOwner = nextOwner;
});
