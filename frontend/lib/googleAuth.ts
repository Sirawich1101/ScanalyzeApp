import type { ConfigureParams } from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

import { getMyProfile, putMyProfile } from "./api";
import { authErrorMessage } from "./authErrors";
import type { TranslationKey } from "./i18n/translations";
import {
  clearCurrentUserCache,
  resolveOnboardingDestination,
  type OnboardingDestination,
} from "./profile";
import { getSupabase, isSupabaseConfigured } from "./supabase";

const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
type GoogleSignInModule = typeof import("@react-native-google-signin/google-signin");

class GoogleAuthError extends Error {
  constructor(readonly translationKey: TranslationKey) {
    super(translationKey);
    this.name = "GoogleAuthError";
  }
}

let googleSignInConfigured = false;
let loadedGoogleModule: GoogleSignInModule | null = null;

function googleConfigureOptions(): ConfigureParams {
  if (Platform.OS === "web") throw new GoogleAuthError("googleNativeAppRequired");
  if (!googleWebClientId || (Platform.OS === "ios" && !googleIosClientId)) {
    throw new GoogleAuthError("googleAuthNotConfigured");
  }

  return Platform.OS === "ios"
    ? { webClientId: googleWebClientId, iosClientId: googleIosClientId }
    : { webClientId: googleWebClientId };
}

async function getGoogleModule(): Promise<GoogleSignInModule> {
  if (loadedGoogleModule) return loadedGoogleModule;
  try {
    const module = await import("@react-native-google-signin/google-signin");
    if (!module.GoogleSignin || typeof module.GoogleSignin.configure !== "function" || typeof module.GoogleSignin.signIn !== "function") {
      throw new GoogleAuthError("googleNativeRebuildRequired");
    }
    loadedGoogleModule = module;
    return loadedGoogleModule;
  } catch {
    // Loading uses TurboModuleRegistry.getEnforcing(), so an old development build without the
    // newly linked native module throws here. Keep both auth screens usable and explain the rebuild.
    throw new GoogleAuthError("googleNativeRebuildRequired");
  }
}

/**
 * Native Google Sign-In and email/password both finish with the same Supabase session and
 * onboarding resolver. Returning null means the user closed Google's account picker; it is not
 * an auth failure and should not leave an error behind on either auth screen.
 */
export async function signInWithGoogle(): Promise<OnboardingDestination | null> {
  if (!isSupabaseConfigured()) throw new GoogleAuthError("authNotConfigured");
  const configureOptions = googleConfigureOptions();
  const googleModule = await getGoogleModule();
  // A development client built before this native package can expose a partial JS module rather
  // than throw while importing it. Do not leak "configure of undefined" to the user in that case.
  if (!googleModule.GoogleSignin) throw new GoogleAuthError("googleNativeRebuildRequired");
  if (!googleSignInConfigured) {
    googleModule.GoogleSignin.configure(configureOptions);
    googleSignInConfigured = true;
  }

  let response;
  try {
    if (Platform.OS === "android") {
      await googleModule.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    response = await googleModule.GoogleSignin.signIn();
  } catch (err) {
    if (googleModule.isErrorWithCode(err) && err.code === googleModule.statusCodes.SIGN_IN_CANCELLED) return null;
    throw err;
  }

  if (!googleModule.isSuccessResponse(response)) return null;
  if (!response.data.idToken) throw new GoogleAuthError("googleIdTokenMissing");

  const { error } = await getSupabase().auth.signInWithIdToken({
    provider: "google",
    token: response.data.idToken,
  });
  if (error) throw error;

  // A Google session replaces the active Supabase user just like signInWithPassword(). Clear the
  // module cache now so Home/Settings/Profile cannot reuse the previous account's email or name.
  clearCurrentUserCache();

  let profile;
  try {
    profile = await getMyProfile();
  } catch (err) {
    // Preserve the existing login/bootstrap fallback when the backend cannot confirm onboarding.
    console.warn("[google-auth] เช็คสถานะ onboarding ไม่สำเร็จ ไปหน้า Home ตามปกติ", err);
    return "/home";
  }

  const googleDisplayName = response.data.user.name?.trim();
  if (googleDisplayName && !profile?.displayName) {
    try {
      // PUT creates the first user_profiles row when needed. The resolver still sends that row to
      // /health-goal because its goal/about-you/allergen fields remain unset.
      profile = await putMyProfile({ displayName: googleDisplayName });
    } catch (err) {
      // Sign-in and onboarding must remain usable if this optional profile enrichment cannot sync.
      // Keeping profile unchanged also keeps the honest generic fallback instead of inventing a name.
      console.warn("[google-auth] บันทึกชื่อจาก Google ไม่สำเร็จ", err);
    }
  }

  return resolveOnboardingDestination(profile);
}

export function googleAuthErrorMessage(t: (key: TranslationKey) => string, err: unknown): string {
  if (err instanceof GoogleAuthError) return `${t(err.translationKey)} [${err.translationKey}]`;

  const code = errorCode(err);
  if (code) {
    if (code === loadedGoogleModule?.statusCodes.IN_PROGRESS || code === "ASYNC_OP_IN_PROGRESS") {
      return t("googleSignInInProgress");
    }
    if (code === loadedGoogleModule?.statusCodes.PLAY_SERVICES_NOT_AVAILABLE || code === "PLAY_SERVICES_NOT_AVAILABLE") {
      return t("googlePlayServicesUnavailable");
    }
    if (code === "10") return t("googleClientConfigurationInvalid");
    if (code === "provider_disabled" || code === "oauth_provider_not_supported") {
      return t("googleProviderNotEnabled");
    }
    if (code === "email_exists" || code === "user_already_exists") {
      return t("googleEmailLinkFailed");
    }
    if (code === "identity_already_exists") return t("googleIdentityAlreadyLinked");
  }

  const raw = err instanceof Error ? err.message : String(err);
  const normalized = raw.toLowerCase();
  if (normalized.includes("provider is not enabled") || normalized.includes("unsupported provider")) {
    return t("googleProviderNotEnabled");
  }
  if (normalized.includes("rngooglesignin") || normalized.includes("native module")) {
    return t("googleNativeRebuildRequired");
  }
  if (normalized.includes("developer_error")) return t("googleClientConfigurationInvalid");

  return authErrorMessage(t, err);
}

function errorCode(err: unknown): string | null {
  if (typeof err !== "object" || err === null || !("code" in err)) return null;
  const code = err.code;
  return typeof code === "string" || typeof code === "number" ? String(code) : null;
}
