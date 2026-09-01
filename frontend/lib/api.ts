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
import type { AnalyzeLabelResponse, ApiError, MealLogResponse, MealType, ProfileResponse, ScanResponse } from "./types";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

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

  const { data } = await getSupabase().auth.getSession();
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
    "ต่อกับเซิร์ฟเวอร์ไม่ได้ — เช็กว่ามือถือกับ backend อยู่ WiFi วงเดียวกัน และ EXPO_PUBLIC_API_URL เป็น IP ของเครื่อง (ห้ามใช้ localhost)"
  );
}

/** `POST /api/scan` — ค้นหาสินค้าจากบาร์โค้ด */
export async function scanBarcode(barcode: string): Promise<ScanResponse> {
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ barcode }),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);

  // found: false ก็มาทางนี้ ปล่อยให้หน้าจอตัดสินใจเอง
  return (await response.json()) as ScanResponse;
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
 * @param barcode ใส่ถ้ามี — backend จะบันทึกผลกลับเข้า Supabase ผูกกับบาร์โค้ดนี้
 */
export async function analyzeLabel(
  image: LabelImage,
  barcode?: string
): Promise<AnalyzeLabelResponse> {
  const baseUrl = requireApiUrl();

  const form = new FormData();
  // ชื่อฟิลด์ต้องเป็น "image" เป๊ะๆ เพราะ backend ใช้ multer.single("image")
  form.append("image", {
    uri: image.uri,
    name: image.name ?? "label.jpg",
    type: image.type ?? "image/jpeg",
  } as unknown as Blob);

  if (barcode) form.append("barcode", barcode);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/analyze-label`, {
      method: "POST",
      // ห้ามตั้ง Content-Type เอง ต้องปล่อยให้ fetch ใส่ boundary ของ multipart ให้
      headers: await authHeaders(),
      body: form,
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);

  return (await response.json()) as AnalyzeLabelResponse;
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
export async function getMyProfile(): Promise<ProfileResponse | null> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();
  if (!headers.Authorization) return null;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/me`, { headers });
  } catch (err) {
    toNetworkError(err);
  }

  if (response.status === 404) return null;
  if (!response.ok) await readError(response);

  return (await response.json()) as ProfileResponse;
}

/**
 * `GET /api/meal-log` — บันทึกการกินของ "วันนี้ตามเวลาไทย" (backend เป็นคน default วันที่ให้เอง
 * ไม่ต้องคำนวณ Bangkok time ฝั่งนี้ซ้ำ) ต้องล็อกอินเสมอ (ต่างจาก getMyProfile ที่ยอมให้ไม่ล็อกอิน
 * แล้วคืน null) — ไม่ล็อกอินคือ 401 จริง ให้ throw ออกไปให้ผู้เรียกจัดการเป็น error state ตรงๆ
 * เพราะ "บันทึกการกินของฉัน" ไม่มีความหมายเป็น fallback เงียบๆ แบบ Goal Match การ์ด
 */
export async function getMealLog(): Promise<MealLogResponse> {
  const baseUrl = requireApiUrl();
  const headers = await authHeaders();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/meal-log`, { headers });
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
}): Promise<void> {
  const baseUrl = requireApiUrl();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(input),
    });
  } catch (err) {
    toNetworkError(err);
  }

  if (!response.ok) await readError(response);
}
