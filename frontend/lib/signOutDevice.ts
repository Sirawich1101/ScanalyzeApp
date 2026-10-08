import { getSupabase } from "./supabase";
import { sessionStorage, sessionStorageKey } from "./localAccount";

/** Clear this device even when the remote revoke endpoint is unavailable. */
export async function signOutDevice() {
  try {
    const { error } = await getSupabase().auth.signOut({ scope: "local" });
    if (error) console.warn("[logout] remote revocation unavailable; removing local session");
  } catch {
    console.warn("[logout] offline; removing local session");
  }
  // A failed network logout must not silently restore the old account on next launch.
  // Let a disk failure reject: Settings must not claim success when tokens remain.
  await sessionStorage.removeItem(sessionStorageKey);
  await sessionStorage.removeItem(`${sessionStorageKey}-code-verifier`);
}
