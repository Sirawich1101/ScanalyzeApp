import { authCallbackPathname, isAuthCallbackUrl } from "./authDeepLink";
import { readLocalAccount } from "./localAccount";
import { resolveOnboardingDestination } from "./profile";
import { readCachedRead } from "./readCache";
import { markStartup } from "./startupMetrics";
import type { ProfileResponse } from "./types";

export async function withDeadline<T>(work: Promise<T>, fallback: T, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work.catch(() => fallback), new Promise<T>(resolve => {
    timer = setTimeout(() => resolve(fallback), timeoutMs);
  })]).finally(() => { if (timer) clearTimeout(timer); });
}

/** No getSession() or backend request is allowed in the launch critical path. */
export async function resolveLocalLaunch(getInitialUrl: () => Promise<string | null>) {
  const [initialUrl, account] = await Promise.all([
    withDeadline(getInitialUrl(), null, 1500),
    withDeadline(readLocalAccount(), null, 1500),
  ]);
  markStartup("local-account");
  // Keep recovery/confirmation callbacks ahead of a previously signed-in account.
  if (initialUrl && isAuthCallbackUrl(initialUrl)) {
    return { pathname: authCallbackPathname(initialUrl), params: { url: initialUrl } };
  }
  if (!account) return { pathname: "/" as const };
  const profile = await withDeadline(readCachedRead<ProfileResponse | null>("profile"), null, 500);
  markStartup("local-route");
  return { pathname: profile ? resolveOnboardingDestination(profile.value) : "/home" as const };
}
