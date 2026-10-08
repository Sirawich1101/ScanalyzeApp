/**
 * ชนิดข้อมูลของ API — คัดลอกมาจาก `docs/API_CONTRACT.md` ตรงๆ
 *
 * ⚠️ ไฟล์นี้ต้องตรงกับ `backend/src/types.ts` เสมอ
 * ถ้า backend เปลี่ยนรูปแบบ response ต้องแก้ `docs/API_CONTRACT.md` ก่อน แล้วค่อยแก้ไฟล์นี้
 * (ดูกติกาการแก้ contract ในท้ายไฟล์ `docs/API_CONTRACT.md`)
 */

export type NovaGroup = 1 | 2 | 3 | 4 | null;
export type TrafficLight = "green" | "yellow" | "red";

/**
 * ผลการตรวจสารก่อภูมิแพ้ให้ผู้ใช้
 *
 * 🔴 ต้องอ่านค่านี้ "ก่อนเสมอ" แล้วค่อยดู myAllergenMatches
 * - "checked"             → ตรวจแล้วจริง (ผู้ใช้มีรายการสารก่อภูมิแพ้ตั้งไว้จริง) เชื่อ myAllergenMatches ได้
 * - "not_logged_in"       → ยังไม่ล็อกอิน จึงไม่รู้ว่าผู้ใช้แพ้อะไร — ห้ามบอกว่าปลอดภัย
 * - "no_allergen_profile" → ล็อกอินแล้ว แต่ยังไม่เคยตั้งรายการสารก่อภูมิแพ้เลย — ห้ามบอกว่าปลอดภัย
 *   (เทียบสินค้ากับรายการว่างเปล่าได้ [] เสมอโดยไม่มีความหมายอะไรเลย ต่างจาก "checked" ที่แปลว่าเทียบ
 *   กับรายการจริง — เคสจริงที่พบ: สินค้านม (นมโปรตีนเข้มข้น/เวย์โปรตีน) กับผู้ใช้ที่ยังไม่ตั้งรายการ
 *   เคยขึ้น "ไม่พบสารก่อภูมิแพ้" สีเขียวทั้งที่สินค้ามีนมชัดเจน)
 * - "source_unreliable"   → แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ — ห้ามบอกว่าปลอดภัย
 */
export type AllergenCheckStatus = "checked" | "not_logged_in" | "no_allergen_profile" | "source_unreliable";

export interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  /** ⚠️ ยุบเหลือภาษาเดียวเสมอ (เลือก th ก่อน en) เก็บไว้เพื่อ contract เดิม/path จาก Gemini เท่านั้น —
   * จอ Ingredient Breakdown แสดงผลจาก ScanResponse.ingredientsEn/Th (แยกภาษาจริง) แทน ไม่ใช่ฟิลด์นี้
   * (เหมือน AnalyzeLabelResponse.novaReasonEn/Th ที่ยังอยู่ใน contract แต่ไม่มีจอไหนอ่านตรงๆ แล้ว) */
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight | null;
  /** สารก่อภูมิแพ้ที่ "สินค้า" มี — ไม่ใช่สารที่ผู้ใช้แพ้ */
  allergensInProduct: string[];
  /** false = แหล่งข้อมูลไม่ได้ระบุ → ว่างไม่ได้แปลว่าไม่มี */
  allergensVerified: boolean;
  source: "supabase" | "openfoodfacts" | "gemini";
  /**
   * ⚠️ ไม่ได้อยู่ใน API_CONTRACT.md อย่างเป็นทางการ — ride along จาก backend's OffCatalogFields
   * (backend/src/services/productLookup.ts) เฉพาะบาง path เท่านั้น:
   *   - source: "openfoodfacts" (ค้นสด) → มีเสมอถ้า OFF มีข้อมูลนี้จริง
   *   - source: "supabase" (cache hit)  → มีได้เหมือนกัน **ถ้าแถวที่บันทึกไว้มีค่านี้จริง**
   *     (แก้แล้วจากเดิมที่ searchSupabase() ไม่คืนฟิลด์นี้เลยแม้ตารางจะมีค่าอยู่ — พบเป็นบั๊กจริง
   *     ตอนสแกนสินค้าน้ำดื่มบนอุปกรณ์จริงแล้ว NutriScore ขึ้น "?" ทั้งที่ DB มีเกรดเก็บไว้)
   *   - source: "gemini"                → ไม่มีเลย (Gemini ไม่ให้ nutriscore มา)
   * แปลว่า undefined/null ที่นี่ "ไม่ได้แปลว่าไม่มี Nutri-Score จริงๆ" อาจแค่แปลว่าสินค้านี้ไม่มี
   * ข้อมูลนี้อยู่ที่แหล่งข้อมูลต้นทางเลย — ต้องแสดงเป็น "ไม่มีข้อมูล" ไม่ใช่เดาเป็นเกรดใดเกรดหนึ่ง
   * ห้ามสมมติว่าไม่มีค่านี้แปลว่าแย่ที่สุด
   */
  nutriscoreGrade?: string | null;
  /** เหตุผลเดียวกับ nutriscoreGrade ด้านบน */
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
  /**
   * มีเฉพาะตอน found: true — ดู docs/API_CONTRACT.md หัวข้อ 1
   * 🔴 เดิมเป็นฟิลด์เดียว (upfExplainer) ภาษาไทยตายตัว — พบบั๊กจริง: แอปตั้งเป็นอังกฤษ แต่ย่อหน้า
   * อธิบายเป็นไทยล้วน แยกสองภาษาให้ frontend เลือกเองตอน render (เหมือน MealLogEntry.brand)
   */
  upfExplainerEn?: string;
  upfExplainerTh?: string;
  /**
   * 🔴 ไม่ใช่ product.ingredients (ฟิลด์เดิม ยุบเหลือภาษาเดียวเสมอ เก็บไว้เพื่อความเข้ากันได้ย้อนหลัง
   * เท่านั้น — ดูหมายเหตุที่ Product.ingredients) — สองฟิลด์นี้แยกภาษาจริง ใช้แสดงผลแทน เหตุผลเดียวกับ
   * upfExplainerEn/Th: ingredients_text_th ของ OFF บางแถวมีคำแปลอังกฤษปนอยู่ในเนื้อข้อความเอง (พบจริง
   * บาร์โค้ด 8859473101316 — "ผลิตภัณฑ์นมปราศจากน้ำตาลแลคโตส (Lactose Free Milk Product)...") ไม่ใช่
   * backend เอาสองภาษามาต่อกันเอง — เป็น [] เมื่อ OFF ไม่มีข้อความภาษานั้นเลย ไม่ใช่ null
   */
  ingredientsEn?: string[];
  ingredientsTh?: string[];
  /** รหัส (ตรงกับ TranslationKey) ไม่ใช่ข้อความไทยสำเร็จรูป — t() เองฝั่ง frontend */
  keyNotes?: string[];
  /**
   * 🔴 ต้องเช็คก่อนแปลความหมาย keyNotes: [] เสมอ — [] เกิดได้ทั้งจาก "ตรวจแล้วไม่พบอะไรน่ากังวล"
   * (nutrimentsAvailable: true) และ "ไม่มี nutriments ให้ตรวจเลย" (false) ห้ามเดาจาก barcode !== null
   * เพราะสินค้าที่มี barcode ก็ยังมี nutriments เป็น null ได้จริง (ดู docs/API_CONTRACT.md หัวข้อ 1)
   */
  nutrimentsAvailable?: boolean;
}

export interface AnalyzeLabelResponse {
  productName?: string | null;
  brand?: string | null;
  labelLogToken?: string;
  labelNutrition?: LabelNutrition | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight | null;
  /** เดิมเป็นฟิลด์เดียว (novaReason) — Gemini ตอบเป็นไทยเสมอเพราะทั้ง prompt เป็นไทย แยกสองภาษา
   * ให้ Gemini ตอบทั้งคู่มาในคำตอบ JSON เดียวกัน (ดู backend's geminiPrompt.ts) */
  novaReasonEn: string;
  novaReasonTh: string;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  /** ⚠️ null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย — และห้ามแปลงเป็น [] */
  myAllergenMatches: string[] | null;
  /** ถ้าเป็น "low" ควรบอกผู้ใช้ให้ถ่ายใหม่ให้ชัดขึ้น */
  confidence: "high" | "medium" | "low";
  rawText: string;
  /** เท่ากับ novaReasonEn/Th เป๊ะๆ เสมอ — ใส่ไว้ให้ชื่อฟิลด์ตรงกับ ScanResponse */
  upfExplainerEn: string;
  upfExplainerTh: string;
  /** Translation keys derived only from readable label nutrition; empty when unavailable. */
  keyNotes: string[];
  /** Whether a readable nutrition panel was returned, not a guarantee of OCR accuracy. */
  nutrimentsAvailable: boolean;
}

/**
 * ผลวิเคราะห์แบบเดียว รวมทั้ง 2 ที่มา (ScanResponse.product กับ AnalyzeLabelResponse ที่แบนกว่า
 * ไม่มี product ห่อ) ให้ app/product-analysis.tsx จัดการแค่รูปแบบเดียว — สร้างจาก app/scan.tsx
 * ตอนได้ response จริงกลับมา ไม่ใช่ shape ที่ backend ส่งมาตรงๆ
 */
export interface AnalysisResult {
  source?: "barcode" | "label";
  labelLogToken?: string;
  labelNutrition?: LabelNutrition | null;
  /** null สำหรับผลจาก /api/analyze-label ที่ไม่ได้ผูกกับบาร์โค้ด (โหมด AI Meal Scan ล้วนๆ) */
  barcode: string | null;
  /** Readable label name, retained barcode identity, or an explicit unknown-name fallback. */
  name: string;
  brand: string | null;
  imageUrl: string | null;
  /** ⚠️ ไม่มีจอไหนอ่านฟิลด์นี้แล้ว (ดูหมายเหตุที่ Product.ingredients) — เก็บไว้เพราะยังอยู่ใน
   * ScanResponse/AnalyzeLabelResponse contract ใช้ ingredientsEn/Th ด้านล่างแสดงผลแทน */
  ingredients: string[];
  /** สองภาษาเสมอ — เลือกภาษาที่ตรงกับ useLanguage() ปัจจุบัน ณ เวลา render (แบบเดียวกับ upfExplainer)
   * ผลจาก /api/analyze-label (Gemini) ไม่มีคำแปลสองภาษาให้จริง จึงใส่ ingredients ตัวเดียวกันทั้งคู่ —
   * ยังคงพฤติกรรมเดิมของ path นั้นไว้ (ยังไม่ใช่สิ่งที่รายงานนี้ขอให้แก้) */
  ingredientsEn: string[];
  ingredientsTh: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight | null;
  /** ดูหมายเหตุที่ Product.nutriscoreGrade — undefined/null ไม่ได้แปลว่า "แย่ที่สุด" */
  nutriscoreGrade: string | null;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  myAllergenMatches: string[] | null;
  /** สองภาษาเสมอ — เลือกภาษาที่ตรงกับ useLanguage() ปัจจุบัน ณ เวลา render (reactive ตอนสลับภาษา
   * แบบเดียวกับ brand/pickBrandAlias — ดูหมายเหตุที่ ScanResponse.upfExplainerEn/Th) */
  upfExplainerEn: string;
  upfExplainerTh: string;
  /** รหัส (TranslationKey) ไม่ใช่ข้อความไทยสำเร็จรูป — t() เองตอน render */
  keyNotes: string[];
  /** ต้องเช็คก่อนแปลความหมาย keyNotes: [] เสมอ — ดู docs/API_CONTRACT.md หัวข้อ 1 */
  nutrimentsAvailable: boolean;
  /** เฉพาะผลจาก /api/analyze-label — ข้อความดิบที่ AI อ่านได้จากฉลาก */
  rawText?: string;
  /** เฉพาะผลจาก /api/analyze-label — "low" ควรเตือนให้ถ่ายใหม่ (ตาม API_CONTRACT.md) */
  confidence?: "high" | "medium" | "low";
}

/** ค่า mealType ที่ frontend ส่ง/แสดง — backend ไม่ validate (ดู API_CONTRACT.md หัวข้อ 8) แต่
 * ฝั่งนี้ยึดชุดค่าตายตัวนี้เพื่อให้ตรงกับ Meal Type ที่ HANDOFF screen 12/13 สเปกไว้จริง */
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface LabelNutrition {
  quantity: number;
  unit: "g" | "ml";
  confidence: "high" | "medium";
  nutrients: Record<string, number | null>;
  per100Nutrients: Record<string, number | null>;
}

/** `GET /api/meal-log` entries[] — คัดลอกจาก docs/API_CONTRACT.md หัวข้อ 7 */
export interface MealLogEntry {
  source?: "label";
  id: string;
  barcode: string | null;
  product: string | null;
  brand: string | null;
  time: string;
  portions: number;
  mealType: string | null;
  nova: NovaGroup | null;
  nutriScore: string | null;
  /**
   * 🔴 null = สินค้านี้ไม่มี nutriments ให้คำนวณเลย (เช่นบันทึกจากรูปถ่ายที่ผ่าน Gemini) —
   * ห้ามแสดงเป็น 0 เด็ดขาด (0 แปลว่า "มีข้อมูลแล้วบังเอิญเป็นศูนย์") และไม่ถูกนับรวมใน summary
   * ด้านล่างเลย (ดู docs/API_CONTRACT.md หัวข้อ 7 — เป็น decision ที่บันทึกไว้แล้ว ไม่ใช่ของใหม่)
   */
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  /** เพิ่มทีหลัง (K.6) — เดิม buildMealLogResponse ไม่รวมใยอาหารเลย ตอนนี้ Home's Fiber ProgressBar
   * ต้องมีค่า "กินไปแล้ววันนี้" จริงถึงจะโชว์ progress ได้ ไม่ใช่ mock — คีย์ OFF ยืนยันจาก products
   * table จริงแล้วว่าเป็น "fiber_100g" (เหมือน cal/protein/carbs/fat ด้านบน) */
  fiber: number | null;
  /**
   * เพิ่มพร้อมแก้ "โปรตีน 33 บนขวดแต่ Meal Log บอก 9.7" (ดู docs/API_CONTRACT.md หัวข้อ 8) —
   * "package" = รู้ขนาดบรรจุภัณฑ์จริงตอนบันทึก ตัวเลข cal/protein/carbs/fat/fiber ด้านบนคือค่าต่อ
   * บรรจุภัณฑ์นั้น (basisQuantity/basisQuantityUnit บอกขนาด เช่น 340 + "ml") — "per_100g" = ไม่รู้
   * ขนาด ตัวเลขเป็นค่าต่อ 100 กรัม/มล.ตรงๆ (พฤติกรรมเดิม, basisQuantity/Unit เป็น null เสมอ)
   * ต้องอ่านค่านี้ "ต่อเอนทรี" ก่อนเลือกข้อความป้ายกำกับ ("ต่อบรรจุภัณฑ์ (340 มล.)" vs "ต่อ 100 ก.")
   * — เอนทรีเก่ากับใหม่ในวันเดียวกันมีฐานคนละอย่างกันได้จริง (ดู MealLogResponse.summary.basis)
   */
  nutritionBasis: "per_100g" | "package" | "serving";
  basisQuantity: number | null;
  basisQuantityUnit: string | null;
}

/** `GET /api/meal-log` — คัดลอกจาก docs/API_CONTRACT.md หัวข้อ 7 */
export interface MealLogResponse {
  date: string;
  entries: MealLogEntry[];
  summary: {
    /**
     * 🔴 null = ไม่มีเอนทรีไหนเลยในวันนี้ที่มีค่านี้จริง (นับแยกทีละ macro — เอนทรีหนึ่งอาจมี cal
     * แต่ไม่มี protein) ห้ามแสดงเป็น 0 เด็ดขาด เหตุผลเดียวกับที่ MealLogEntry ด้านบนแยก null จาก 0
     * แค่ยกขึ้นมาอีกชั้น: "ไม่มีอะไรมารวมเลย" ไม่ใช่ "รวมแล้วได้ศูนย์จริง"
     */
    cal: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
    /** เดียวกับด้านบน — ดู MealLogEntry.fiber */
    fiber: number | null;
    /** % ของเอนทรีที่เป็น NOVA 4 — นับจาก nova_group เสมอ ไม่ใช่จาก nutriments จึงนับได้ครบ
     * ทุกเอนทรีแม้บางเอนทรีจะไม่มีข้อมูลโภชนาการเลยก็ตาม (ต่างจาก cal/protein/carbs/fat ด้านบน)
     * null เมื่อไม่มีเอนทรีเลยในวันนั้น (0/0 หา % ไม่ได้จริง ไม่ใช่ 0% ที่วัดได้) */
    upfPercent: number | null;
    /** "mixed" = วันนั้นมีทั้งเอนทรี per_100g และ package ปนกัน (เช่นเอนทรีเก่าก่อนแก้รอบนี้อยู่วัน
     * เดียวกับเอนทรีใหม่) — ยอดรวมด้านบนถูกต้องเสมอไม่ว่าจะ mixed ไหม (แต่ละเอนทรีคูณด้วยฐานของ
     * ตัวเองก่อนรวม) แต่ข้อความ disclaimer ใต้ยอดรวมต้องอ่านค่านี้ก่อนพูด ห้ามเลือกพูดฐานใดฐานหนึ่ง
     * เฉยๆ ตอน mixed — null เมื่อไม่มีเอนทรีเลยในวันนั้น */
    basis: "per_100g" | "package" | "serving" | "mixed" | null;
  };
}

/** `GET /api/scan-history` entries[] — คัดลอกจาก docs/API_CONTRACT.md หัวข้อ 9 (K.6) */
export interface ScanHistoryEntry {
  id: string;
  barcode: string;
  scannedAt: string;
  /** ผ่าน fallbackName() มาแล้วเสมอฝั่ง backend — อาจเป็นยี่ห้อล้วนๆ ถ้าสินค้าไม่มีชื่อจริง */
  name: string;
  /** null เมื่อไม่มีข้อมูลยี่ห้อแยกเลย (แถวจาก /api/analyze-label) — ใช้คู่กับ pickBrandAlias/
   * isBrandDerivedName (lib/productDisplay.ts) เดียวกับที่ MealLogEntry.brand ใช้อยู่แล้ว เพื่อไม่ให้
   * ยี่ห้อซ้ำกับ name เวลา name เองก็มาจากยี่ห้อ (เคสสินค้าที่ไม่มี name_th/name_en เลย) */
  brand: string | null;
  novaGroup: NovaGroup;
}

/** `GET /api/scan-history` — คัดลอกจาก docs/API_CONTRACT.md หัวข้อ 9 */
export interface ScanHistoryResponse {
  /** สูงสุด 2 แถว, dedupe ตาม barcode แล้วจาก backend — frontend ไม่ต้อง dedupe ซ้ำอีก */
  scans: ScanHistoryEntry[];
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
  /** null = ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย (ต่างจาก allergens ว่างเพราะ "ตอบแล้วว่าไม่มี") —
   * ใช้ใน lib/profile.ts's resolveOnboardingDestination() เพื่อรู้ว่า session นี้ทำ onboarding
   * ค้างอยู่ตรงไหน ไม่ใช่แค่สัญญาณภายในของ resolveAllergenCheck ฝั่ง backend เท่านั้น */
  allergensConfirmedAt: string | null;
  /** 'female' | 'male' | 'other' | null (ยังไม่เคยตอบ) — ใช้เป็นค่าคงที่ในสูตร Mifflin-St Jeor
   * (lib/nutritionTargets.ts) เท่านั้น 'other' ไม่ใช่ error แต่สูตรไม่มีสัมประสิทธิ์รองรับค่านี้ */
  gender: string | null;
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
