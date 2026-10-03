import type { TranslationKey } from "./i18n/translations";

/**
 * Supabase Auth (GoTrue) คืน error message เป็นภาษาอังกฤษเสมอ ไม่มี localization ให้ตั้งค่า
 * ฝั่ง server แปลงข้อความที่รู้จักให้เป็น key ที่มีคำแปลไทย/อังกฤษพร้อมอยู่แล้ว
 *
 * ข้อความที่ไม่เข้าเงื่อนไขไหนเลยคืน null — ผู้เรียกควรแสดง err.message ดิบแทน
 * (ภาษาอังกฤษแต่ยังอ่านได้) ดีกว่าซ่อน error ไว้เฉยๆ ไม่ให้ผู้ใช้เห็นอะไรเลย
 */
export function authErrorKey(message: string): TranslationKey | null {
  const m = message.toLowerCase();

  if (m.includes("invalid login credentials")) return "authInvalidCredentials";
  if (
    m.includes("email_address_invalid") ||
    m.includes("invalid email") ||
    (m.includes("email address") && (m.includes("invalid") || m.includes("not valid")))
  ) {
    return "authInvalidEmail";
  }
  if (m.includes("already registered") || m.includes("already exists")) return "authEmailAlreadyRegistered";
  // แคบเฉพาะข้อความ weak-password จริงๆ ของ Supabase — "password" เฉยๆ กว้างเกินไป
  // (error อื่นที่ไม่เกี่ยวก็มีคำว่า password ปนอยู่ได้ เช่นข้อความเกี่ยว reset link)
  if (m.includes("should be at least") || m.includes("weak")) return "authWeakPassword";
  if (m.includes("email rate limit")) {
    return "authEmailRateLimited";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) return "authRequestRateLimited";
  if (m.includes("network") || m.includes("failed to fetch") || m.includes("abort") || m.includes("timed out") || m.includes("timeout")) return "authNetworkError";

  return null;
}

export function authErrorMessage(t: (key: TranslationKey) => string, err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const code = authErrorCode(err);
  if (code === "email_address_invalid") return t("authInvalidEmail");
  if (code === "over_email_send_rate_limit") return t("authEmailRateLimited");
  if (code === "over_request_rate_limit") return t("authRequestRateLimited");
  const key = authErrorKey(raw);
  return key ? t(key) : raw;
}

function authErrorCode(err: unknown): string | null {
  if (typeof err !== "object" || err === null || !("code" in err)) return null;
  return typeof err.code === "string" ? err.code : null;
}
