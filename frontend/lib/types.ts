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
  /**
   * ⚠️ ไม่ได้อยู่ใน API_CONTRACT.md อย่างเป็นทางการ — ride along จาก backend's OffCatalogFields
   * (backend/src/services/productLookup.ts) เฉพาะบาง path เท่านั้น:
   *   - source: "openfoodfacts" (ค้นสด) → มีเสมอ
   *   - source: "supabase" (cache hit)  → **ไม่มีเลย** (ยืนยันจากโค้ดจริง — searchSupabase()
   *     ไม่ได้ query คอลัมน์นี้ตั้งใจ เพราะตอนเขียนฟังก์ชันนั้นยังไม่มีอะไรต้องใช้ค่านี้)
   *   - source: "gemini"                → ไม่มีเลย (Gemini ไม่ให้ nutriscore มา)
   * แปลว่า undefined ที่นี่ "ไม่ได้แปลว่าไม่มี Nutri-Score จริงๆ" อาจแค่แปลว่า cache hit —
   * ต้องแสดงเป็น "ไม่มีข้อมูล" ไม่ใช่เดาเป็นเกรดใดเกรดหนึ่ง ห้ามสมมติว่าไม่มีค่านี้แปลว่าแย่ที่สุด
   */
  nutriscoreGrade?: string | null;
  /** เหตุผลเดียวกับ nutriscoreGrade ด้านบน — มีเฉพาะ source: "openfoodfacts" เท่านั้น */
  brand?: string | null;
}

export interface ScanResponse {
  found: boolean;
  product?: Product;
  allergenCheckStatus?: AllergenCheckStatus;
  /** ⚠️ null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย — และห้ามแปลงเป็น [] */
  myAllergenMatches?: string[] | null;
  /** ข้อความภาษาไทยพร้อมแสดงผล ใช้ตอน found === false */
  message?: string;
  /** มีเฉพาะตอน found: true — ดู docs/API_CONTRACT.md หัวข้อ 1 */
  upfExplainer?: string;
  keyNotes?: string[];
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
  upfExplainer: string;
  /** เป็น [] เสมอ — Gemini ไม่มี nutriments ให้คำนวณ */
  keyNotes: string[];
}

/**
 * ผลวิเคราะห์แบบเดียว รวมทั้ง 2 ที่มา (ScanResponse.product กับ AnalyzeLabelResponse ที่แบนกว่า
 * ไม่มี product ห่อ) ให้ app/product-analysis.tsx จัดการแค่รูปแบบเดียว — สร้างจาก app/scan.tsx
 * ตอนได้ response จริงกลับมา ไม่ใช่ shape ที่ backend ส่งมาตรงๆ
 */
export interface AnalysisResult {
  /** null สำหรับผลจาก /api/analyze-label ที่ไม่ได้ผูกกับบาร์โค้ด (โหมด AI Meal Scan ล้วนๆ) */
  barcode: string | null;
  /**
   * /api/analyze-label ไม่คืนชื่อสินค้ามาเลย (Gemini ไม่ได้ถูกขอให้อ่านชื่อ) — กรณีนั้นใช้ข้อความ
   * เดียวกับที่ backend เขียนไว้ตอน saveToSupabase ("ไม่ทราบชื่อสินค้า (จากภาพถ่าย)") เพื่อให้
   * สอดคล้องกับสิ่งที่จะถูกบันทึกจริงถ้าสแกนบาร์โค้ดเดิมซ้ำอีกครั้งในอนาคต
   */
  name: string;
  brand: string | null;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  /** ดูหมายเหตุที่ Product.nutriscoreGrade — undefined/null ไม่ได้แปลว่า "แย่ที่สุด" */
  nutriscoreGrade: string | null;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  myAllergenMatches: string[] | null;
  upfExplainer: string;
  keyNotes: string[];
  /** เฉพาะผลจาก /api/analyze-label — ข้อความดิบที่ AI อ่านได้จากฉลาก */
  rawText?: string;
  /** เฉพาะผลจาก /api/analyze-label — "low" ควรเตือนให้ถ่ายใหม่ (ตาม API_CONTRACT.md) */
  confidence?: "high" | "medium" | "low";
}

/** `GET /api/me` — คัดลอกจาก docs/API_CONTRACT.md */
export interface ProfileResponse {
  displayName: string | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  goal: string | null;
  activityLevel: string | null;
  concerns: string[] | null;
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
