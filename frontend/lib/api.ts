/**
 * ตัวเรียก API ของ backend — ทำตาม `docs/API_CONTRACT.md`
 *
 * กติกาสำคัญ 2 ข้อที่ห้ามพลาด
 * 1. `myAllergenMatches` เป็น null ได้ และ null ≠ [] — ห้ามแปลงเป็น [] ตรงไหนก็ตาม
 *    เพราะ [] แปลว่า "ตรวจแล้วไม่พบ" ส่วน null แปลว่า "ตรวจไม่ได้"
 *    ถ้าแปลง แอปจะบอกคนแพ้ถั่วเหลืองว่าซอสถั่วเหลืองปลอดภัย (เคสจริง ดู docs/PROJECT_STATE.md)
 * 2. `found: false` ไม่ใช่ error — เป็น response 200 ปกติ ให้เอา message ไปแสดงแล้วพาไปหน้าถ่ายรูป
 */
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { File } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";

export type ProductScoreData = { found: boolean; greenGrade: string | null; nutriGrade: string | null; checkedAt: string; details?: { nova: number | null; additives: string[]; negative: ScoreComponent[]; positive: ScoreComponent[]; co2PerKg: number | null; category: string | null; packagingMissing: boolean; originsMissing: boolean } };
export async function getProductScores(barcode: string): Promise<ProductScoreData> {
  const response = await apiFetch(`${requireApiUrl()}/api/product-scores/${encodeURIComponent(barcode)}`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("scores_unavailable");
  return await response.json() as ProductScoreData;
}
export async function getProductGuidance(barcode: string): Promise<import("./productGuidance").ProductGuidanceData> {
  // Public category search; never transmit the user's food log or allergies.
  const response = await apiFetch(`${requireApiUrl()}/api/product-guidance/${encodeURIComponent(barcode)}`, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("guidance_unavailable");
  return await response.json();
}
export type ScoreComponent = { id: string; points: number | null; max: number | null; value: number | null; unit: string };
import type {
  AnalyzeLabelResponse,
  ApiError,
  MealLogResponse,
  MealType,
  ProfileResponse,
  ScanHistoryResponse,
  ScanResponse,
} from "./types";

import { getLocalAccount } from "./localAccount";
import { fetchCachedRead, invalidateReadCache, mealLogResource, writeCachedRead } from "./readCache";
import { apiFetch } from "./startupMetrics";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export async function deleteMyAccount(appleAuthorizationCode?: string): Promise<void> {
  const ownerId = getLocalAccount()?.id;
  const response = await apiFetch(`${requireApiUrl()}/api/me`, {
    method: "DELETE",
    headers: { ...await authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation: "DELETE_MY_ACCOUNT", appleAuthorizationCode }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) await readError(response);
  await invalidateReadCache("", ownerId);
}

/** error ที่มาจาก backend — message เป็นภาษาไทยพร้อมแสดงผลอยู่แล้ว */
export class ApiRequestError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
  }
}

function requireApiUrl(): string {
  if (!API_URL) {
    throw new ApiRequestError(
      "missing_api_url",
      "ยังไม่ได้ตั้งค่า EXPO_PUBLIC_API_URL — ก๊อป frontend/.env.example เป็น .env แล้วใส่ IP ของเครื่อง backend"
    );
  }

  return API_URL.replace(/\/+$/, "");
}

/**
 * ใส่ token ให้เฉพาะตอนที่ล็อกอินอยู่
 * ไม่ล็อกอินก็เรียก API ได้ปกติ backend จะคืน allergenCheckStatus เป็น "not_logged_in"
 */
async function authHeaders(): Promise<Record<string, string>> {
  // ไม่ได้ตั้งค่า Supabase เลย (เช่น dev ที่ยังไม่มี .env) ก็ถือเหมือน "ไม่ล็อกอิน" — ไม่ throw
  if (!isSupabaseConfigured()) return {};

  // Session refresh can also stall before the backend request starts.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sessionRequest = getSupabase().auth.getSession();
  const { data, error } = await Promise.race([
    sessionRequest,
    new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new ApiRequestError("network_error", "ตรวจสอบการเข้าสู่ระบบนานเกินไป กรุณาลองใหม่")), 15000);
    }),
  ]).finally(() => { if (timer) clearTimeout(timer); });
  if (error) throw new ApiRequestError("network_error", "ตรวจสอบการเข้าสู่ระบบไม่ได้ กรุณาลองใหม่");
  const token = data.session?.access_token;

  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readError(response: Response): Promise<never> {
  let body: Partial<ApiError> = {};
  try {
    body = (await response.json()) as Partial<ApiError>;
  } catch {
    // backend ตอบไม่ใช่ JSON (เช่นโดน proxy คั่น) — ใช้ข้อความสำรอง
  }

  throw new ApiRequestError(
    body.error ?? "server_error",
    body.message ?? `เกิดข้อผิดพลาดในระบบ (HTTP ${response.status})`
  );
}

/** แปลง error ตอนต่อเน็ตไม่ติดให้เป็นข้อความที่ผู้ใช้อ่านรู้เรื่อง */
function toNetworkError(err: unknown): never {
  if (err instanceof ApiRequestError) throw err;

  throw new ApiRequestError(
    "network_error",
    "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้หรือเซิร์ฟเวอร์ยังเริ่มทำงานอยู่ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่"
  );
}

/** `POST /api/scan` — ค้นหาสินค้าจากบาร์โค้ด */
export async function scanBarcode(barcode: string): Promise<ScanResponse> {
  const ownerId = getLocalAccount()?.id;
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ barcode }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);

  // found: false is a valid result; only successful scans invalidate history.
  const result = (await response.json()) as ScanResponse;
  if (result.found) await invalidateReadCache("scan-history", ownerId);
  return result;
}

export interface LabelImage {
  /** uri ที่ได้จากกล้องหรือคลังรูป */
  uri: string;
  /** ชื่อไฟล์ เช่น "label.jpg" */
  name?: string;
  /** mime type เช่น "image/jpeg" */
  type?: string;
}

/**
 * `POST /api/analyze-label` — ส่งรูปฉลากให้ AI อ่าน
 * @param barcode ใส่ถ้ามี — ผูกประวัติการสแกน โดยไม่เขียนทับฐานข้อมูลสินค้าร่วม
 */
export async function analyzeLabel(
  image: LabelImage,
  barcode?: string
): Promise<AnalyzeLabelResponse> {
  const ownerId = getLocalAccount()?.id;
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    const form = new FormData();
    // Expo fetch expects a Blob/File, not React Native's legacy { uri } object.
    const file = Platform.OS === "web"
      ? await (await fetch(image.uri)).blob()
      : new File(image.uri);
    form.append("image", file, image.name ?? "label.jpg");
    if (barcode) form.append("barcode", barcode);
    response = await expoFetch(`${baseUrl}/api/analyze-label`, {
      method: "POST",
      // ห้ามตั้ง Content-Type เอง ต้องปล่อยให้ fetch ใส่ boundary ของ multipart ให้
      headers: await authHeaders(),
      body: form,
      signal: AbortSignal.timeout(60000),
    });
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new ApiRequestError("ai_timeout", "ส่งภาพหรือวิเคราะห์นานเกินไป กรุณาลองใหม่");
    }
    throw new ApiRequestError("image_upload_failed", "ส่งภาพไม่สำเร็จ กรุณาลองถ่ายใหม่และตรวจการเชื่อมต่ออินเทอร์เน็ต");
  }

  if (!response.ok) await readError(response);

  const result = (await response.json()) as AnalyzeLabelResponse;
  await invalidateReadCache("scan-history", ownerId);
  return result;
}

/**
 * `GET /api/me` — โปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่
 *
 * คืน `null` ทั้งกรณี "ไม่ได้ล็อกอิน" (ไม่มี token ให้ส่ง) และกรณี "ล็อกอินแล้วแต่ยังไม่เคยทำ
 * onboarding" (backend ตอบ 404 — ดู docs/API_CONTRACT.md หัวข้อ 3) เพราะผู้เรียกตอนนี้ (Goal
 * Match การ์ดในหน้า Product Analysis) สนใจแค่ "มีเป้าหมายให้เทียบไหม" ไม่ได้ต้องแยกสองเคสนี้
 * ออกจากกัน — ถ้ามีจุดอื่นในอนาคตที่ต้องแยก ("ไปหน้า Log In" vs "ไปหน้า onboarding") ค่อยเพิ่ม
 * เป็นฟังก์ชันใหม่ตอนนั้น ไม่ใช่ทำให้ฟังก์ชันนี้คืน error แยกตั้งแต่ตอนที่ยังไม่มีใครใช้
 */
export function getMyProfile(): Promise<ProfileResponse | null> {
  return fetchCachedRead("profile", fetchMyProfile);
}
async function fetchMyProfile(): Promise<ProfileResponse | null> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();
  if (!headers.Authorization) return null;

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/me`, { headers, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    toNetworkError(err);
  }

  if (response.status === 404) return null;
  if (!response.ok) await readError(response);

  return (await response.json()) as ProfileResponse;
}

/**
 * `PUT /api/me` — partial update ของโปรไฟล์ (ดู docs/API_CONTRACT.md หัวข้อ 4)
 *
 * เรียกใช้ตอนมี session อยู่แล้วเสมอ (onboarding เรียกทันทีหลัง signUp() ที่ได้ session มา) —
 * ไม่ล็อกอินจะได้ 401 ธรรมดา ปล่อยให้ throw ออกไปให้ผู้เรียกจัดการเป็น sync failure เหมือน error อื่น
 *
 * ⚠️ backend ไม่แปลงชนิดข้อมูลให้เลย (ดู me.ts) ส่ง field ตัวเลขต้องเป็น number จริง ไม่ใช่ string
 * ว่างหรือ NaN — ผู้เรียกต้องกรองเองก่อนเรียกฟังก์ชันนี้ ไม่ใช่หน้าที่ของ helper ตัวนี้
 */
export interface ProfilePatch {
  displayName?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  goal?: string;
  activityLevel?: string;
  concerns?: string[];
  gender?: string;
}

export async function putMyProfile(patch: ProfilePatch): Promise<ProfileResponse> {
  const ownerId = getLocalAccount()?.id;
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/me`, {
      method: "PUT",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(patch),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  const profile = (await response.json()) as ProfileResponse;
  await invalidateReadCache("profile", ownerId);
  if (ownerId) await writeCachedRead("profile", profile, ownerId);
  return profile;
}

/**
 * `GET /api/me/allergens` — ดึงรายการสารก่อภูมิแพ้ปัจจุบันของผู้ใช้ (ดู docs/API_CONTRACT.md หัวข้อ 5)
 *
 * คืน null เฉพาะ "ไม่ล็อกอิน" (เหมือน getMyProfile) — ต่างจาก [] ที่แปลว่า "ล็อกอินแล้ว เช็คแล้ว
 * ไม่มีรายการ" ผู้เรียก (health-concerns.tsx) ต้องแยกสองเคสนี้ออกจากกัน เพราะ [] คือค่าที่ต้องเอาไป
 * ใช้จริง (พรีฟิลปุ่ม) ส่วน null คือ "ยังไม่รู้เลย"
 */
export async function getMyAllergens(): Promise<string[] | null> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();
  if (!headers.Authorization) return null;

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/me/allergens`, { headers, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  const body = (await response.json()) as { allergens: string[] };
  return body.allergens;
}

/** `PUT /api/me/allergens` — full replace ไม่ใช่ merge (ดู docs/API_CONTRACT.md หัวข้อ 6) */
export async function putMyAllergens(allergens: string[]): Promise<string[]> {
  const ownerId = getLocalAccount()?.id;
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ allergens }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  const body = (await response.json()) as { allergens: string[] };
  await invalidateReadCache("profile", ownerId);
  return body.allergens;
}

/**
 * `GET /api/meal-log` — บันทึกการกินของ "วันนี้ตามเวลาไทย" (backend เป็นคน default วันที่ให้เอง
 * ไม่ต้องคำนวณ Bangkok time ฝั่งนี้ซ้ำ) ต้องล็อกอินเสมอ (ต่างจาก getMyProfile ที่ยอมให้ไม่ล็อกอิน
 * แล้วคืน null) — ไม่ล็อกอินคือ 401 จริง ให้ throw ออกไปให้ผู้เรียกจัดการเป็น error state ตรงๆ
 * เพราะ "บันทึกการกินของฉัน" ไม่มีความหมายเป็น fallback เงียบๆ แบบ Goal Match การ์ด
 */
export function getMealLog(date?: string): Promise<MealLogResponse> {
  return fetchCachedRead(mealLogResource(date), () => fetchMealLog(date));
}
async function fetchMealLog(date?: string): Promise<MealLogResponse> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/meal-log${date ? `?date=${encodeURIComponent(date)}` : ""}`, { headers, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  return (await response.json()) as MealLogResponse;
}

/** `POST /api/meal-log` — เพิ่มบันทึกการกิน 1 รายการ (ดู docs/API_CONTRACT.md หัวข้อ 8) */
export async function postMealLog(input: {
  barcode: string;
  portions: number;
  mealType: MealType | null;
  servingMode?: "serving" | "package" | "amount";
  packageQuantity?: number;
  servingVersion?: string;
  amountQuantity?: number;
  amountUnit?: "g" | "ml";
  requestId?: string;
}): Promise<void> {
  const ownerId = getLocalAccount()?.id;
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  await invalidateReadCache("meal-log.", ownerId);
}

export interface ServingOptions {
  servingQuantity: number | null;
  unit: "g" | "ml" | null;
  packageQuantity: number | null;
  nutrients: Record<string, number | null>;
  source: "open_food_facts" | "catalog";
  version: string;
  per100Nutrients?: Record<string, number | null>;
  nutritionUnit?: "g" | "ml" | null;
}

export async function postLabelMealLog(input: {
  labelLogToken: string; name: string; amountQuantity: number; amountUnit: "g" | "ml";
  mealType: MealType; requestId: string; confirmed: true;
}): Promise<void> {
  const ownerId = getLocalAccount()?.id;
  let response: Response;
  try {
    response = await apiFetch(`${requireApiUrl()}/api/meal-log/label`, {
      method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
  } catch (error) { toNetworkError(error); }
  if (!response.ok) await readError(response);
  await invalidateReadCache("meal-log.", ownerId);
}

export async function getServingOptions(barcode: string): Promise<ServingOptions> {
  let response: Response;
  try {
    // Free-host cold starts can exceed 50 seconds; the screen keeps Retry/Cancel visible.
    response = await apiFetch(`${requireApiUrl()}/api/meal-log/serving-options/${encodeURIComponent(barcode)}`, { signal: AbortSignal.timeout(60000) });
  } catch (error) { toNetworkError(error); }
  if (!response.ok) await readError(response);
  return response.json();
}

/**
 * `GET /api/scan-history` — ประวัติการสแกนล่าสุด (สำหรับ Home's "recent scans", ดู
 * docs/API_CONTRACT.md หัวข้อ 9) ต้องล็อกอินเสมอ (เหมือน getMealLog ด้านบน) — ไม่ล็อกอินคือ 401 จริง
 * ให้ throw ออกไปให้ผู้เรียกจัดการ ไม่ใช่ fallback เงียบๆ เหมือน getMyProfile
 */
export function getScanHistory(): Promise<ScanHistoryResponse> {
  return fetchCachedRead("scan-history", fetchScanHistory);
}
async function fetchScanHistory(): Promise<ScanHistoryResponse> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();

  let response: Response;
  try {
    response = await apiFetch(`${baseUrl}/api/scan-history`, { headers, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
  return (await response.json()) as ScanHistoryResponse;
}
