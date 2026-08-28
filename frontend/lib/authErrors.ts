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
  if (m.includes("already registered") || m.includes("already exists")) return "authEmailAlreadyRegistered";
  // แคบเฉพาะข้อความ weak-password จริงๆ ของ Supabase — "password" เฉยๆ กว้างเกินไป
  // (error อื่นที่ไม่เกี่ยวก็มีคำว่า password ปนอยู่ได้ เช่นข้อความเกี่ยว reset link)
  if (m.includes("should be at least") || m.includes("weak")) return "authWeakPassword";
  if (m.includes("network") || m.includes("failed to fetch")) return "authNetworkError";

  return null;
}

export function authErrorMessage(t: (key: TranslationKey) => string, err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const key = authErrorKey(raw);
  return key ? t(key) : raw;
}
