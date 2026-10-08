import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

/** A UI hint only. Never use this snapshot to authorize a request. */
export interface LocalAccount { id: string; email: string | null }

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
// Matches Supabase's existing default: upgrades retain the already installed session.
export const sessionStorageKey = supabaseUrl
  ? `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`
  : "scanalyze.unconfigured-auth-token";
let account: LocalAccount | null = null;
let revision = 0;
const listeners = new Set<() => void>();

function parseAccount(raw: string | null): LocalAccount | null {
  try {
    const session = raw ? JSON.parse(raw) : null;
    if (typeof session?.user?.id !== "string" || typeof session?.refresh_token !== "string") return null;
    return { id: session.user.id, email: typeof session.user.email === "string" ? session.user.email : null };
  } catch { return null; }
}

function updateAccount(next: LocalAccount | null) {
  revision++;
  if (account?.id === next?.id && account?.email === next?.email) return;
  account = next;
  listeners.forEach(listener => listener());
}

export function getLocalAccount(): LocalAccount | null { return account; }
export function subscribeLocalAccount(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useLocalAccount(): LocalAccount | null {
  return useSyncExternalStore(subscribeLocalAccount, getLocalAccount, () => null);
}

/** Reads disk directly, without getSession()'s potentially network-bound refresh. */
export async function readLocalAccount(): Promise<LocalAccount | null> {
  const startedAtRevision = revision;
  const raw = await AsyncStorage.getItem(sessionStorageKey);
  // A login/logout during the disk read must win over this older snapshot.
  if (revision === startedAtRevision) updateAccount(parseAccount(raw));
  return account;
}

/** Observe Supabase's own persistence; no second copy of tokens is created. */
export const sessionStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  async setItem(key: string, value: string) {
    await AsyncStorage.setItem(key, value);
    if (key === sessionStorageKey) updateAccount(parseAccount(value));
  },
  async removeItem(key: string) {
    await AsyncStorage.removeItem(key);
    if (key === sessionStorageKey) updateAccount(null);
  },
};
