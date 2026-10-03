import { getSupabase } from "./supabase";
import { getMyProfile, putMyProfile } from "./api";
import { clearCurrentUserCache, resolveOnboardingDestination } from "./profile";

export async function appleCredential() {
  const Crypto = await import("expo-crypto");
  const apple = await import("expo-apple-authentication");
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  const credential = await apple.signInAsync({ nonce: hashed, requestedScopes: [apple.AppleAuthenticationScope.FULL_NAME, apple.AppleAuthenticationScope.EMAIL] });
  return { credential, nonce };
}

export async function signInWithApple() {
  const { credential, nonce } = await appleCredential();
  if (!credential.identityToken) throw new Error("apple_token_missing");
  const { error } = await getSupabase().auth.signInWithIdToken({ provider: "apple", token: credential.identityToken, nonce });
  if (error) throw error;
  clearCurrentUserCache();
  const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(" ").trim();
  // Authentication has already succeeded. Optional profile enrichment must not
  // turn a cold/unreachable backend into a misleading Apple sign-in failure.
  let profile;
  try { profile = await getMyProfile(); }
  catch { return "/home" as const; }
  if (name && !profile?.displayName) {
    try { profile = await putMyProfile({ displayName: name }); }
    catch { /* Keep the session and continue onboarding without a display name. */ }
  }
  return resolveOnboardingDestination(profile);
}
