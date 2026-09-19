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
  if (name) await getSupabase().auth.updateUser({ data: { full_name: name } });
  const profile = await getMyProfile();
  if (name && !profile?.displayName) return resolveOnboardingDestination(await putMyProfile({ displayName: name }));
  return resolveOnboardingDestination(profile);
}
