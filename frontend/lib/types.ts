/**
 * ชนิดข้อมูลของ API — คัดลอกมาจาก `docs/API_CONTRACT.md` ตรงๆ
 *
 * ⚠️ ไฟล์นี้ต้องตรงกับ `backend/src/types.ts` เสมอ
 * ถ้า backend เปลี่ยนรูปแบบ response ต้องแก้ `docs/API_CONTRACT.md` ก่อน แล้วค่อยแก้ไฟล์นี้
 * (ดูกติกาการแก้ contract ในท้ายไฟล์ `docs/API_CONTRACT.md`)
 */

export type NovaGroup = 1 | 2 | 3 | 4;
export type TrafficLight = "green" | "yellow" | "red";

/**
 * ผลการตรวจสารก่อภูมิแพ้ให้ผู้ใช้
 *
 * 🔴 ต้องอ่านค่านี้ "ก่อนเสมอ" แล้วค่อยดู myAllergenMatches
 * - "checked"           → ตรวจแล้วจริง เชื่อ myAllergenMatches ได้
 * - "not_logged_in"     → ยังไม่ล็อกอิน จึงไม่รู้ว่าผู้ใช้แพ้อะไร — ห้ามบอกว่าปลอดภัย
 * - "source_unreliable" → แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ — ห้ามบอกว่าปลอดภัย
 */
export type AllergenCheckStatus = "checked" | "not_logged_in" | "source_unreliable";

export interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  /** สารก่อภูมิแพ้ที่ "สินค้า" มี — ไม่ใช่สารที่ผู้ใช้แพ้ */
  allergensInProduct: string[];
  /** false = แหล่งข้อมูลไม่ได้ระบุ → ว่างไม่ได้แปลว่าไม่มี */
  allergensVerified: boolean;
  source: "supabase" | "openfoodfacts" | "gemini";
}

export interface ScanResponse {
  found: boolean;
  product?: Product;
  allergenCheckStatus?: AllergenCheckStatus;
  /** ⚠️ null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย — และห้ามแปลงเป็น [] */
  myAllergenMatches?: string[] | null;
  /** ข้อความภาษาไทยพร้อมแสดงผล ใช้ตอน found === false */
  message?: string;
}

export interface AnalyzeLabelResponse {
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  novaReason: string;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  /** ⚠️ null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย — และห้ามแปลงเป็น [] */
  myAllergenMatches: string[] | null;
  /** ถ้าเป็น "low" ควรบอกผู้ใช้ให้ถ่ายใหม่ให้ชัดขึ้น */
  confidence: "high" | "medium" | "low";
  rawText: string;
}

/** ค่า error ที่ backend คืนได้ทั้งหมด */
export type ApiErrorCode =
  | "invalid_barcode"
  | "image_missing"
  | "image_unreadable"
  | "server_error";

export interface ApiError {
  error: string;
  /** ภาษาไทยอยู่แล้ว เอาไปโชว์ผู้ใช้ได้เลย */
  message: string;
}
