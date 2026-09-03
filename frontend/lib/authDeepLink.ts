/**
 * แกะลิงก์ยืนยันอีเมล/รีเซ็ตรหัสผ่านที่ Supabase ส่งมา (redirectTo/emailRedirectTo ที่ signup.tsx
 * และ forgot-password.tsx ตั้งไว้เป็น scanalyze://confirm-email และ scanalyze://reset-password)
 * แล้วสลับ session จริงจาก token ที่แนบมา — ไม่เคยมีของแบบนี้มาก่อน (PROMPT J.3 ต่อ signUp()/
 * resetPasswordForEmail() ตรงๆ โดยไม่ตั้ง redirect เลย ทำให้ตกไปที่ Site URL เริ่มต้นของโปรเจกต์
 * ซึ่งเป็นเว็บ ไม่ใช่แอปนี้ — ดู HANDOFF/TEAM_STATUS.md "Deep links don't work")
 *
 * รูปแบบ token ที่แนบมาไม่คงที่ตัวเดียว — เช็คจาก @supabase/auth-js's VerifyOtpParams/EmailOtpType
 * (node_modules ตรงๆ ไม่ใช่เดา) แล้วพบว่า type รองรับได้หลายค่าโดยตั้งใจ (แม้แต่ตัว SDK เองก็ไม่ปิด
 * ชุดค่าให้ตายตัว — EmailOtpType เปิดท้ายด้วย `| (string & {})`) จึงรองรับ 3 รูปแบบพร้อมกัน แทนที่
 * จะเดาว่ารูปแบบไหนจะมาจริงจากโปรเจกต์นี้:
 *   1. access_token + refresh_token ต่อท้าย fragment (implicit flow — ค่า default ของ supabase-js
 *      เมื่อไม่ได้ตั้ง flowType อะไรเลยแบบที่โปรเจกต์นี้เป็นอยู่)
 *   2. token_hash + type (GoTrue เวอร์ชันใหม่กว่าที่ส่งลิงก์แบบ /verify?token_hash=...)
 *   3. code (PKCE)
 * ไม่ fix ว่าตัวไหนจะมาจริงเพราะยืนยันจากภายนอกไม่ได้โดยไม่มีอีเมลจริง — ปล่อยให้ parse แล้วลองตาม
 * ลำดับ ตัวไหนมาก็ใช้ตัวนั้น
 */
import { Alert } from "react-native";

import { authErrorKey } from "./authErrors";
import type { TranslationKey } from "./i18n/translations";
import { clearCurrentUserCache } from "./profile";
import { getSupabase } from "./supabase";
import type { EmailOtpType } from "@supabase/supabase-js";

export interface ParsedAuthCallback {
  accessToken?: string;
  refreshToken?: string;
  tokenHash?: string;
  code?: string;
  type?: string;
  errorCode?: string;
}

/**
 * ลิงก์จาก Supabase ใส่ token ไว้ใน URL fragment (#access_token=...) ไม่ใช่ query string ธรรมดา
 * (ตาม OAuth2 implicit flow — Supabase เคยระบุตรงๆ ว่าไม่มีแผนจะเปลี่ยน) บาง email client/ตัวกลาง
 * relay ระหว่างทาง percent-encode "#" เป็น "%23" ไว้ด้วย (พบจากรายงานจริงในชุมชน Supabase) —
 * แทนที่เจาะจงจุดเดียว ไม่ decodeURIComponent ทั้ง URL เพราะค่าพารามิเตอร์เอง (เช่น token) อาจมี
 * %XX ที่ไม่ควรถูกถอดรหัสซ้ำ
 */
export function parseAuthCallbackUrl(rawUrl: string): ParsedAuthCallback | null {
  const url = rawUrl.replace(/%23/gi, "#");
  const hashIdx = url.indexOf("#");
  const queryIdx = url.indexOf("?");

  const params = new URLSearchParams();
  if (queryIdx !== -1) {
    const queryEnd = hashIdx !== -1 && hashIdx > queryIdx ? hashIdx : url.length;
    new URLSearchParams(url.slice(queryIdx + 1, queryEnd)).forEach((v, k) => params.set(k, v));
  }
  if (hashIdx !== -1) {
    new URLSearchParams(url.slice(hashIdx + 1)).forEach((v, k) => params.set(k, v));
  }

  const errorCode = params.get("error_code") ?? params.get("error") ?? undefined;
  const accessToken = params.get("access_token") ?? undefined;
  const tokenHash = params.get("token_hash") ?? undefined;
  const code = params.get("code") ?? undefined;

  // ไม่มีพารามิเตอร์ auth ตัวไหนเลย — ไม่ใช่ auth callback link (กันเคสเปิดจอนี้ตรงๆ โดยไม่ผ่านลิงก์)
  if (!errorCode && !accessToken && !tokenHash && !code) return null;

  return {
    accessToken,
    refreshToken: params.get("refresh_token") ?? undefined,
    tokenHash,
    code,
    type: params.get("type") ?? undefined,
    errorCode,
  };
}

export function isAuthCallbackUrl(url: string): boolean {
  return parseAuthCallbackUrl(url) !== null;
}

/** ตัดสินใจว่าลิงก์นี้ควรไปจอไหน จากตัว URL ตรงๆ (เราเป็นคนกำหนด "scanalyze://confirm-email"
 * กับ "scanalyze://reset-password" เองใน signup.tsx/forgot-password.tsx) ไม่ใช่จากพารามิเตอร์
 * "type" ที่ Supabase ส่งมา — @supabase/auth-js's EmailOtpType เปิดท้ายด้วย `| (string & {})`
 * เอง (เช็คจาก node_modules ตรงๆ) แปลว่าตัว SDK ก็ไม่ปิดชุดค่าตายตัว จะพึ่งค่านี้ตัดสินเส้นทาง
 * ไม่ได้แน่นอนเท่าพึ่ง path ที่เรากำหนดเอง */
export function authCallbackPathname(url: string): "/confirm-email" | "/reset-password" {
  return url.includes("reset-password") ? "/reset-password" : "/confirm-email";
}

/**
 * ผู้ใช้ขอ 5 สถานะที่แยกกันได้จริงและแต่ละอันต้องพูดความจริง: "ไม่มี token ในลิงก์",
 * "token ถูกใช้ไปแล้ว", "token หมดอายุ", "เปิดตอนล็อกอินอยู่คนละบัญชี", "network/server error"
 * — แยกได้จริง 4 อย่างเท่านั้น ไม่ใช่ 5: "ถูกใช้ไปแล้ว" กับ "หมดอายุ" ที่ Supabase คืนมาใช้
 * error code เดียวกันเป๊ะคือ "otp_expired" (ยืนยันจาก @supabase/auth-js's ErrorCode enum ตรงๆ
 * — ไม่มีโค้ดแยกให้ "ใช้ไปแล้ว" ต่างหากเลย) เขียนข้อความแยกสองสถานะนี้จะโกหกอย่างใดอย่างหนึ่งเสมอ
 * เพราะแอปเองก็ไม่รู้จริงว่าอันไหนคือสาเหตุ จึงรวมเป็นสถานะเดียวที่ยังจริงทั้งคู่ ("อาจหมดอายุ
 * หรือถูกใช้ไปแล้ว") แทนที่จะเสแสร้งว่าแยกได้
 */
export type AuthDeepLinkOutcome =
  | "established"
  | "cancelled"
  | "no_token"
  | "otp_expired"
  | "network_error"
  | "unexpected_error";

/** ไม่รู้อีเมลปลายทางล่วงหน้า (token_hash/code ยังไม่มีอะไรให้ decode ก่อนแลกจริง — การแลกคือ
 * การสลับ identity ไปแล้ว ย้อนกลับไม่ได้) จึงเตือนแบบทั่วไปที่เป็นจริงทุก shape แทน ไม่อ้างอีเมล
 * ปลายทางที่ยังไม่รู้จริง */
function confirmAccountSwitch(currentEmail: string, t: (key: TranslationKey) => string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t("authSwitchAccountTitle"),
      `${t("authSwitchAccountBodyPrefix")}${currentEmail}${t("authSwitchAccountBodySuffix")}`,
      [
        { text: t("cancel"), style: "cancel", onPress: () => resolve(false) },
        { text: t("continueAnyway"), style: "destructive", onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) }
    );
  });
}

/** จำแนก error ที่ setSession/verifyOtp/exchangeCodeForSession โยนออกมาจริง เป็นหนึ่งใน
 * AuthDeepLinkOutcome — เช็ค .code (AuthApiError's field เอง ไม่ใช่เดาจาก message) ก่อนเสมอ
 * ค่อย fallback ไปเช็ค authErrorKey's network-match สำหรับ error ที่ไม่มี .code ตรงๆ (เช่น
 * TypeError: Network request failed จาก fetch เอง ไม่ใช่ AuthApiError) */
function classifyExchangeError(err: unknown): AuthDeepLinkOutcome {
  const code = err && typeof err === "object" && "code" in err ? (err as { code?: unknown }).code : undefined;
  if (code === "otp_expired") return "otp_expired";

  const message = err instanceof Error ? err.message : String(err);
  if (authErrorKey(message) === "authNetworkError") return "network_error";
  return "unexpected_error";
}

export async function establishSessionFromDeepLink(
  rawUrl: string,
  t: (key: TranslationKey) => string
): Promise<AuthDeepLinkOutcome> {
  const parsed = parseAuthCallbackUrl(rawUrl);
  if (!parsed) return "no_token";
  // ลิงก์หมดอายุ/ถูกใช้ไปแล้ว/ถูกยกเลิก — Supabase ส่ง error_code/error มาใน URL ตรงๆ แทนที่จะมี token
  // (โค้ดเดียวเสมอ "otp_expired" ไม่ว่ากรณีไหน — ดูคอมเมนต์ที่ AuthDeepLinkOutcome ด้านบน)
  if (parsed.errorCode) return parsed.errorCode === "otp_expired" ? "otp_expired" : "unexpected_error";

  const supabase = getSupabase();

  // มี session อื่นค้างอยู่ก่อนแล้ว (คนละบัญชีหรือบัญชีเดียวกันก็ไม่รู้ล่วงหน้า) ต้องถามก่อนสลับเสมอ
  // ไม่ใช่สลับเงียบๆ — เจตนาเดียวกับ null-vs-empty discipline ของโปรเจกต์นี้: ไม่เดาแทนผู้ใช้
  const { data: currentSessionData } = await supabase.auth.getSession();
  const currentEmail = currentSessionData.session?.user.email;
  if (currentEmail) {
    const proceed = await confirmAccountSwitch(currentEmail, t);
    if (!proceed) return "cancelled";
  }

  try {
    if (parsed.accessToken && parsed.refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: parsed.accessToken,
        refresh_token: parsed.refreshToken,
      });
      if (error) throw error;
    } else if (parsed.tokenHash && parsed.type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: parsed.tokenHash,
        type: parsed.type as EmailOtpType,
      });
      if (error) throw error;
    } else if (parsed.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(parsed.code);
      if (error) throw error;
    } else {
      return "no_token";
    }
  } catch (err) {
    return classifyExchangeError(err);
  }

  // เพิ่งสลับ session จริง (อาจเป็นคนละบัญชีจากที่ cache ไว้) — เคลียร์ cache อีเมล/ชื่อของ
  // useCurrentUser() ไม่งั้น Home/Settings/Profile จะโชว์อีเมล/ชื่อของบัญชีเก่าค้างไว้ทันทีหลังสลับ
  // (บั๊กคลาสเดียวกับที่ sign-out เคยเจอ — ดู clearCurrentUserCache's comment ใน lib/profile.ts)
  clearCurrentUserCache();
  return "established";
}

/** ก็อปเดียวสำหรับ confirm-email.tsx/reset-password.tsx ทั้งคู่ — คืน null สำหรับ "established"/
 * "cancelled" (ไม่ใช่ error state ไม่ต้องมีข้อความ) มิฉะนั้นคืน title/body คู่ที่ตรงกับสถานะจริง
 * ห้ามใช้ authLinkExpiredTitle/Body เป็น catch-all ของทุกสถานะเหมือนตอนยังไม่แยก */
export function authDeepLinkErrorCopy(
  outcome: AuthDeepLinkOutcome,
  t: (key: TranslationKey) => string
): { title: string; body: string } | null {
  switch (outcome) {
    case "established":
    case "cancelled":
      return null;
    case "no_token":
      return { title: t("authLinkNoTokenTitle"), body: t("authLinkNoTokenBody") };
    case "otp_expired":
      return { title: t("authLinkExpiredTitle"), body: t("authLinkExpiredBody") };
    case "network_error":
      return { title: t("authLinkNetworkTitle"), body: t("authLinkNetworkBody") };
    case "unexpected_error":
      return { title: t("authLinkUnexpectedTitle"), body: t("authLinkUnexpectedBody") };
  }
}
