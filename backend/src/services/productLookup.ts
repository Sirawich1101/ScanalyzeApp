import { supabase } from "../lib/supabase";
import { normalizeAllergenTags } from "../lib/allergens";
import { Product, NovaGroup, novaGroupToTrafficLight } from "../types";

/**
 * ฟิลด์เพิ่มเติมของ schema ใหม่ (migration 004) ที่ `Product` ภายนอกไม่มี — API contract
 * (docs/API_CONTRACT.md) ไม่เปลี่ยน จึงไม่ใส่ฟิลด์พวกนี้เข้าไปใน `Product` ตรงๆ
 *
 * แทนที่จะนั้น ทั้ง `searchOpenFoodFacts` (ครบทุกฟิลด์) และ `searchSupabase` (เฉพาะ
 * additivesTags/nutriments — ดูคอมเมนต์ในฟังก์ชันนั้นว่าทำไมแค่ 2 ตัวนี้) คืน object เดียวที่มีทั้ง
 * `Product` และฟิลด์กลุ่มนี้ติดมาด้วย (ประกาศ type เป็น `Product & Partial<OffCatalogFields>`)
 * แล้วปล่อยให้ไหลผ่าน scan.ts ไปถึง `saveToSupabase` หรือ `buildUpfExplainer`/`buildKeyNotes`
 * เป็น object เดียวกัน — scan.ts เห็นแค่ `Product` (ไม่รู้จักฟิลด์พวกนี้เลย และไม่ต้องรู้จัก) แต่โค้ด
 * ที่อ่านฟิลด์เพิ่มได้เพราะเป็น object จริงตัวเดียวกันที่ลอยผ่านมา วิธีนี้ทำให้ไม่ต้องแก้ scan.ts
 * เลยแม้แต่บรรทัดเดียว ในขณะที่ยังเก็บ/คืนข้อมูลดิบของ OFF ได้ครบตาม schema ใหม่
 */
interface OffCatalogFields {
  nameEn: string | null;
  nameTh: string | null;
  brand: string | null;
  quantity: string | null;
  nutriscoreGrade: string | null;
  ecoscoreGrade: string | null;
  ingredientsTextEn: string | null;
  ingredientsTextTh: string | null;
  allergensTags: string[];
  categoriesTags: string[];
  additivesTags: string[];
  nutriments: Record<string, unknown> | null;
  /**
   * ตัวเลขปกติของ OFF เอง (เช่น 340 + "ml") ต่างจาก `quantity` ด้านบนที่เป็นข้อความอิสระตามที่
   * กรอกมา ("340 mL", "1 L", "6 x 200ml", ...) — เพิ่มมาสำหรับคำนวณ "ต่อบรรจุภัณฑ์" ใน meal log
   * (ดู mealLog.ts's computeNutritionBasis) ไม่ต้อง parse ข้อความอิสระเองเลย เพราะ OFF ให้ตัวเลข
   * normalize มาแล้วตรงๆ — ยืนยันจาก API จริง (บาร์โค้ด 8859473101316: product_quantity: 340,
   * product_quantity_unit: "ml") ไม่ใช่เดา — ไม่มีค่าเมื่อ OFF เองไม่มีข้อมูลนี้ให้ (พบได้จริงสำหรับ
   * สินค้าที่กรอกข้อมูลไม่ครบ) ต้องถือเป็น "ไม่รู้ขนาดบรรจุภัณฑ์" ไม่ใช่เดาเป็น 1 หรือ null แปลว่า 0
   */
  productQuantity: number | null;
  productQuantityUnit: string | null;
}

/**
 * ชื่อสินค้าที่จะแสดงจริง — ลำดับ fallback:
 *   1. name_th / name_en (มีภาษาที่ยืนยันได้จริง)
 *   2. brand (+ quantity ถ้ามี) — เชื่อถือได้เพราะเป็นชื่อทางการค้า/ตัวเลข ไม่ใช่ข้อความอิสระ
 *      จึงไม่มีความเสี่ยงเรื่องภาษาแบบฟิลด์ product_name ทั่วไปของ OFF (ดูคอมเมนต์ที่
 *      searchOpenFoodFacts ด้านล่างว่าทำไมถึงไม่ใช้ฟิลด์ทั่วไปนั้นเป็น fallback)
 *   3. ข้อความ "ไม่ทราบชื่อสินค้า" — เมื่อ OFF ไม่มีข้อมูลอะไรเลยที่ใช้ได้จริงๆ (พบได้จริง เช่น
 *      สินค้าน้ำดื่มบางยี่ห้อที่ OFF มีแค่ nova_group/nutriscore/brand แต่ไม่เคยมีใครกรอกชื่อ
 *      แบบมีภาษาไว้เลย — ยืนยันจากบาร์โค้ดจริงที่เจอระหว่างทดสอบ)
 */
export function fallbackName(
  nameTh: string | null,
  nameEn: string | null,
  brand: string | null,
  quantity: string | null
): string {
  if (nameTh) return nameTh;
  if (nameEn) return nameEn;
  if (brand) return quantity ? `${brand} ${quantity}` : brand;
  return "ไม่ทราบชื่อสินค้า";
}

/**
 * Open Food Facts' `brands` field is a comma-separated list of aliases (พบจริง: "Nestlé, เนสเล่"
 * — ชื่อเดียวกันคนละอักษร ไม่ใช่ยี่ห้อสองยี่ห้อ), ไม่ใช่ชื่อยี่ห้อเดี่ยวๆ — เอาตัวแรกพอ
 *
 * ใช้เฉพาะตอนสร้าง `name` ผ่าน fallbackName() เท่านั้น (name เป็นค่าคงที่ต่อ response ครั้งนั้น
 * ไม่จำเป็นต้องรู้ภาษา) — ⚠️ ฟิลด์ `brand` เปล่าๆ ที่ตอบกลับไปตรงๆ (searchSupabase/
 * searchOpenFoodFacts/mealLogSummary) ตั้งใจ "ไม่" เรียกฟังก์ชันนี้ ส่งค่าดิบทั้งก้อนไปแทน — การเลือก
 * ชื่อที่ตรงภาษาปัจจุบันสำหรับแสดงผลทำที่ frontend ณ เวลา render (lib/productDisplay.ts's
 * pickBrandAlias) เพราะ backend ไม่รู้ภาษาปัจจุบันของแอปเลย และต่อให้รู้ ค่าที่ตัดทิ้งไปแล้วตอน fetch
 * ก็ไม่มีทางเปลี่ยนสดตอนผู้ใช้สลับภาษาได้ ต้อง fetch ใหม่เท่านั้น
 */
export function firstBrandAlias(brand: string | null): string | null {
  if (!brand) return null;
  const first = brand.split(",")[0]?.trim();
  return first || null;
}

/**
 * แยกรายการส่วนผสมของ OFF (ingredients_text_th/_en) เป็นชิ้นๆ — ต้องแยกแค่จุลภาคระดับบนสุดเท่านั้น
 * ไม่ใช่ .split(",") ตรงๆ (บั๊กจริงที่พบ: "ผลิตจากโปรตีนนมเข้มข้น 9.1%, นมผงเต็มมันเนย 5%, และเวย์
 * โปรตีนเข้มข้น 1.1%)" ถูกตัดขาดกลางวงเล็บ เพราะจุลภาคข้างในก็โดนตัดไปด้วย — ยืนยันจากสินค้าจริง
 * บาร์โค้ด 8859473101316 "Sunshine Dairy" บัตเตอร์สก็อตช์)
 *
 * รองรับแค่วงเล็บกลม ASCII "()" เท่านั้น — ยังไม่เจอวงเล็บแบบอื่น (เช่นวงเล็บเต็มความกว้าง ｟｠/（）)
 * ในข้อมูลจริงของ OFF ที่ตรวจสอบมา ถ้าเจอค่อยเพิ่มเข้า OPEN/CLOSE ด้านล่าง — โครงสร้างฟังก์ชันรองรับ
 * หลายคู่วงเล็บพร้อมกันอยู่แล้ว
 *
 * depth ถูก clamp ไว้ที่ 0 เสมอ ไม่ปล่อยให้ติดลบ — ข้อมูลจริงมีวงเล็บไม่สมดุลได้ (บาร์โค้ดเดียวกันนี้
 * เอง ingredients_text_en ลงท้ายด้วย "...Artificial flavoring)" ที่มี ")" เกินมาไม่มีคู่เปิด) ถ้าไม่
 * clamp ตัวนับจะติดลบแล้วทำให้จุลภาคหลังจากนั้นถูกนับว่า "อยู่ในวงเล็บ" ทั้งที่จริงๆ ไม่มีวงเล็บเปิด
 * ค้างอยู่เลย
 */
const BRACKET_OPEN = "(";
const BRACKET_CLOSE = ")";

export function splitIngredientsText(text: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let current = "";

  for (const ch of text) {
    if (BRACKET_OPEN.includes(ch)) {
      depth += 1;
      current += ch;
    } else if (BRACKET_CLOSE.includes(ch)) {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === "," && depth === 0) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  const last = current.trim();
  if (last) result.push(last);

  return result.filter(Boolean);
}

// Layer 1: ค้นใน Supabase ก่อน (ข้อมูลที่เคยบันทึกไว้แล้ว)
export async function searchSupabase(
  barcode: string
): Promise<(Product & Partial<OffCatalogFields>) | null> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("barcode", barcode)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  // schema ใหม่ไม่มีคอลัมน์ traffic_light_color อีกต่อไป (migration 004) — คำนวณสดจาก nova_group
  // แทน ด้วยสูตรเดิมเป๊ะจากตอนที่ยังอ่านค่าที่ stored ไว้
  //
  // nova_group เป็น nullable ใน schema ใหม่ (ของเดิม not null) แต่โค้ดที่เขียนแถวนี้จริง
  // (searchOpenFoodFacts, seed-from-dump.ts) ไม่เคยเขียนค่า null ลงไปเลย — default เป็น 4
  // ที่นี่ไว้เผื่อแถวที่มาจากที่อื่นในอนาคตเท่านั้น ไม่ใช่ path ที่คาดว่าจะเกิดขึ้นจริงตอนนี้
  const novaGroup = [1, 2, 3, 4].includes(data.nova_group) ? data.nova_group as NovaGroup : null;
  const ingredientsText: string = data.ingredients_text_th || data.ingredients_text_en || "";
  const allergenTags: string[] = data.allergens_tags ?? [];
  // ⚠️ ingredients_text_th ของ OFF บางแถวมีภาษาอังกฤษปนอยู่ในตัวข้อความเองจริงๆ (ผู้กรอกข้อมูลใส่
  // คำแปลอังกฤษไว้ในวงเล็บถัดจากคำไทยทุกคำ — พบจริงจากบาร์โค้ด 8859473101316) ไม่ใช่ backend เอาสอง
  // ฟิลด์มาต่อกันเอง — ปล่อยผ่านตามข้อมูลจริง ไม่ตัดข้อความทิ้งเอง เสี่ยงทำส่วนผสมจริงหายไป
  // ⚠️ ใช้ firstBrandAlias() (ตัดเหลือชื่อแรก, ไม่รู้จักภาษา) แค่ตอนสร้างชื่อสินค้า — name เป็นค่า
  // คงที่ต่อ response ครั้งนี้ ไม่จำเป็นต้องขึ้นกับภาษา ต่างจากฟิลด์ brand เปล่าๆ ด้านล่างที่ต้องส่ง
  // ค่าดิบ (ทุกชื่อยี่ห้อคั่นด้วยจุลภาค) ต่อไปทั้งก้อน ให้ frontend เลือกชื่อที่ตรงภาษาปัจจุบันเอง ณ
  // เวลา render จริง (ดู lib/productDisplay.ts's pickBrandAlias) — ถ้าเลือกทิ้งไปที่นี่ก่อน สลับ
  // ภาษาที่หน้าจอจะไม่มีข้อมูลอีกชื่อให้เลือกใหม่เลย ต้อง fetch ใหม่ถึงจะเปลี่ยน (ผิดตามที่ต้องการ)
  const nameBrand = firstBrandAlias(data.brand);

  return {
    barcode: data.barcode,
    name: fallbackName(data.name_th, data.name_en, nameBrand, data.quantity),
    imageUrl: data.image_url,
    ingredients: ingredientsText ? splitIngredientsText(ingredientsText) : [],
    novaGroup,
    trafficLight: novaGroupToTrafficLight(novaGroup),
    // allergens_tags แถวที่มาจาก Gemini เป็นชื่อไทยตรงๆ ไม่ใช่ tag แบบ en:xxx ของ OFF (ดูหมายเหตุ
    // ใน saveToSupabase ด้านล่าง) — normalizeAllergenTags รับได้ทั้ง 2 แบบ เพราะถ้า tag ไม่ตรง
    // รูปแบบ en:xxx มันจะคืนค่าเดิมกลับมาเฉยๆ ไม่ throw ไม่ตัดข้อความทิ้ง
    allergensInProduct: normalizeAllergenTags(allergenTags),
    // อ่านค่าที่ "เขียนไว้ตรงๆ" ตอน saveToSupabase()/seed-from-dump.ts เท่านั้น — ไม่คำนวณจาก
    // allergens_tags.length ที่นี่อีกแล้ว (เคยทำแบบนั้นแล้วผิดสำหรับแถวจาก Gemini: ว่างของ Gemini
    // แปลว่า "ตรวจแล้วไม่พบจริง" แต่ว่างของ OFF แปลว่า "ไม่ได้ตรวจ" คำนวณจากความยาวอย่างเดียว
    // แยกสองเคสนี้ไม่ได้ ต้องให้ตัวเขียนเป็นคนบอกมาตรงๆ)
    allergensVerified: Boolean(data.allergens_verified),
    source: "supabase",

    // เพิ่มมาให้ scan.ts's cache-hit path ได้ upfExplainer/keyNotes คุณภาพเท่ากับที่มาจาก
    // searchOpenFoodFacts สดๆ — ก่อนหน้านี้แถวจาก cache ไม่มี 2 ฟิลด์นี้เลย ทำให้ upfExplainer
    // เป็น template เปล่าๆ (ไม่มีรายชื่อวัตถุเจือปนอาหาร) และ keyNotes เป็น [] เสมอ ทั้งที่ข้อมูลมีอยู่
    // ในตารางจริงแล้ว (เขียนไว้ตอน saveToSupabase()/seed-from-dump.ts เขียนแถวนี้ตั้งแต่แรก)
    additivesTags: data.additives_tags ?? [],
    nutriments: data.nutriments ?? null,

    // เพิ่มมาทีหลัง (พบจริงจากสแกนสินค้าจริงบนอุปกรณ์): แถวที่ไม่มี name_en/name_th เลยแต่มี
    // brand เก็บไว้ (เช่นน้ำดื่มบางยี่ห้อ) ก่อนหน้านี้ cache-hit ไม่คืน brand/nutriscore_grade
    // เลยแม้ตารางจะมีค่าจริงอยู่ ทำให้หน้าจอ Product Analysis โชว์ NutriScore เป็น "?" และหา
    // ชื่อสินค้าจาก fallbackName ไม่ได้ (ไม่มี brand ให้ fallback ไปด้วย) ทั้งที่ข้อมูลมีอยู่แล้วจริงๆ —
    // ตอนค้นสด (searchOpenFoodFacts) คืนฟิลด์พวกนี้อยู่แล้ว จุดนี้แค่ทำให้ cache-hit เท่ากัน
    nameEn: data.name_en ?? null,
    nameTh: data.name_th ?? null,
    // ดิบ ไม่ตัดเหลือชื่อเดียว — ดูหมายเหตุที่ nameBrand ด้านบนว่าทำไม
    brand: data.brand ?? null,
    quantity: data.quantity ?? null,
    nutriscoreGrade: data.nutriscore_grade ?? null,
    // เหตุผลเดียวกับ nameEn/nameTh ด้านบน (cache-hit เดิมไม่คืนเลยแม้ตารางจะมีค่าอยู่) — เพิ่มมาให้
    // scan.ts คำนวณ ingredientsEn/ingredientsTh (รายการส่วนผสมแยกภาษา) ได้จาก cache-hit เท่ากับที่
    // ค้นสด แทนที่จะมีแค่ ingredients ที่ยุบเหลือภาษาเดียวไปแล้ว
    ingredientsTextEn: data.ingredients_text_en ?? null,
    ingredientsTextTh: data.ingredients_text_th ?? null,
    // เพิ่มมาพร้อมการคำนวณ "ต่อบรรจุภัณฑ์" ใน meal log — แถวที่ cache ไว้ก่อนคอลัมน์นี้จะมีค่าเป็น
    // null ทั้งคู่จนกว่าจะถูกสแกนซ้ำ (Layer 2 ไปดึงจาก OFF สดใหม่แล้ว upsert ทับ) ไม่มี backfill
    // อัตโนมัติให้แถวเก่า — เป็นพฤติกรรมที่ตั้งใจ ดูคอมเมนต์ยาวใน migration 009
    productQuantity: data.product_quantity ?? null,
    productQuantityUnit: data.product_quantity_unit ?? null,
  };
}

// Layer 2: ถ้าไม่เจอใน Supabase ไปค้น Open Food Facts (ฟรี, มีสินค้าไทย)
export class ProductLookupUnavailable extends Error {
  constructor() { super("product_lookup_unavailable"); }
}

export async function searchOpenFoodFacts(
  barcode: string
): Promise<(Product & Partial<OffCatalogFields>) | null> {
  let json;
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode.trim())}.json`, {
      signal: AbortSignal.timeout(12000),
      headers: { "User-Agent": "Scanalyze/1.0 (https://github.com/Sirawich1101/ScanalyzeApp)", Accept: "application/json" },
    });
    if (!res.ok && res.status !== 404) throw new ProductLookupUnavailable();
    json = await res.json();
    // Only an explicit OFF not-found response is a missing product.
    if (json.status === 0) return null;
    if (!res.ok || json.status !== 1 || !json.product) throw new ProductLookupUnavailable();
  } catch {
    throw new ProductLookupUnavailable();
  }

  const p = json.product;
  const novaGroup = [1, 2, 3, 4].includes(p.nova_group) ? p.nova_group as NovaGroup : null;
  const allergenTags: string[] = p.allergens_tags ?? [];

  // Open Food Facts ไม่ได้แยกสารก่อภูมิแพ้จากฉลากไทยให้เกือบทุกครั้ง
  // ถ้า tags ว่าง ต้องถือว่า "ไม่ทราบ" ไม่ใช่ "ไม่มี" (ดู docs/PROJECT_STATE.md)
  const allergensVerified = allergenTags.length > 0;

  // ⚠️ ไม่ fallback ไปใช้ p.product_name/p.ingredients_text (ฟิลด์ทั่วไปไม่ระบุภาษา) เข้า
  // name_en/ingredients_text_en เหมือนที่ scripts/seed-from-dump.ts ทำกับ _th — ยืนยันจาก
  // ของจริงแล้วว่าฟิลด์ทั่วไปไม่ได้แปลว่าเป็นภาษาอังกฤษเสมอไป (ทดสอบ barcode 3017620422003,
  // Nutella: product_name ทั่วไป/ingredients_text ทั่วไปเป็นภาษาฝรั่งเศส ทั้งที่ product_name_en
  // มีค่าถูกต้องอยู่แล้วแยกต่างหาก) เส้นทางนี้รับบาร์โค้ดอะไรก็ได้จากผู้ใช้จริง ไม่ได้กรอง
  // countries_tags=thailand เหมือน seed script จึงเดาภาษาของฟิลด์ทั่วไปไม่ได้เลย
  // ยอมให้ name_en/ingredients_text_en เป็น null บ่อยกว่า ดีกว่าใส่ภาษาผิดเข้าไปแบบมั่นใจผิดๆ
  const nameTh: string | null = p.product_name_th || null;
  const nameEn: string | null = p.product_name_en || null;
  // brand ดิบ (อาจมีหลายชื่อคั่นด้วยจุลภาค เช่น "Nestlé, เนสเล่") ส่งต่อทั้งก้อน — nameBrand ตัดเหลือ
  // ชื่อแรกใช้แค่สร้าง name ด้านล่าง (ดูหมายเหตุยาวที่ nameBrand ใน searchSupabase ข้างบน เหตุผลเดียวกัน)
  const brand: string | null = p.brands || null;
  const nameBrand = firstBrandAlias(brand);
  const quantity: string | null = p.quantity || null;
  const ingredientsTextTh: string | null = p.ingredients_text_th || null;
  const ingredientsTextEn: string | null = p.ingredients_text_en || null;
  const ingredientsText = ingredientsTextTh || ingredientsTextEn || "";
  // ตัวเลข normalize ของ OFF เอง — บางแถวเก่าเป็น string ตัวเลขแทนที่จะเป็น number จริง (พบจาก
  // ข้อมูล OFF ที่กรอกมาไม่สม่ำเสมอ) เผื่อไว้ด้วย Number(...) เหมือน nutrimentPer100g ทำ
  const productQuantityRaw = typeof p.product_quantity === "number" ? p.product_quantity : Number(p.product_quantity);
  const productQuantity = Number.isFinite(productQuantityRaw) && productQuantityRaw > 0 ? productQuantityRaw : null;
  const productQuantityUnit: string | null = productQuantity !== null ? p.product_quantity_unit || null : null;

  return {
    barcode,
    name: fallbackName(nameTh, nameEn, nameBrand, quantity),
    imageUrl: p.image_url ?? null,
    ingredients: ingredientsText ? splitIngredientsText(ingredientsText) : [],
    novaGroup,
    trafficLight: novaGroupToTrafficLight(novaGroup),
    allergensInProduct: normalizeAllergenTags(allergenTags),
    allergensVerified,
    source: "openfoodfacts",

    // ฟิลด์ของ schema ใหม่ที่ Product เดิมไม่มี — ดูคอมเมนต์ที่ OffCatalogFields ด้านบน
    nameEn,
    nameTh,
    brand,
    quantity,
    nutriscoreGrade: p.nutriscore_grade ?? null,
    ecoscoreGrade: p.ecoscore_grade ?? null,
    ingredientsTextEn,
    ingredientsTextTh,
    allergensTags: allergenTags,
    categoriesTags: p.categories_tags ?? [],
    additivesTags: p.additives_tags ?? [],
    nutriments: p.nutriments ?? null,
    productQuantity,
    productQuantityUnit,
  };
}

// เมื่อเจอจาก Open Food Facts หรือ Gemini ให้แอบเซฟกลับเข้า Supabase เพื่อให้คนถัดไปได้ผลทันที
//
// รับ `Product & Partial<OffCatalogFields>` — เรียกจาก scan.ts ด้วยของที่ได้จาก
// searchOpenFoodFacts (มีฟิลด์ครบ) หรือจาก analyzeLabel.ts ด้วย object ที่มีแค่ฟิลด์ของ Product
// เฉยๆ (ฟิลด์ส่วนเกินเป็น undefined ทั้งหมด — ใช้ได้เพราะทุกฟิลด์ใน OffCatalogFields เป็น optional)
export async function saveToSupabase(product: Product & Partial<OffCatalogFields>): Promise<void> {
  // ⚠️ allergens_tags ตั้งใจเก็บชื่อไทยตรงๆ ตอน source เป็น gemini (ไม่ใช่ tag แบบ en:xxx ของ OFF)
  // แม้ชื่อคอลัมน์จะสื่อถึงรูปแบบของ OFF ก็ตาม — เหตุผล: ถ้าไม่เก็บอะไรเลย แถวนี้จะถูกอ่านย้อนกลับ
  // ตอนสแกนบาร์โค้ดเดิมซ้ำ (Layer 1 คือ searchSupabase) แล้วไม่มี tag ให้ normalizeAllergenTags
  // แปลงเป็นชื่อไทยกลับมาเลย ทั้งที่ Gemini อ่านฉลากจริงแล้วเจอสารก่อภูมิแพ้จริง — ยอมรับ column
  // ที่มี 2 รูปแบบปนกัน (en:xxx จาก OFF, ชื่อไทยจาก gemini) ดีกว่าเสี่ยงเรื่องนี้ —
  // normalizeAllergenTags ที่ searchSupabase เรียกอยู่แล้วรองรับทั้ง 2 แบบ (ถ้าไม่ขึ้นต้นด้วย
  // 2 ตัวอักษร+`:` มันคืนค่าเดิมกลับมาเฉยๆ ไม่ throw ไม่ตัดข้อความทิ้ง)
  const dbSource = product.source === "gemini" ? "gemini" : "off_live";
  const allergensTagsToWrite =
    product.allergensTags ?? (product.source === "gemini" ? product.allergensInProduct : null);

  // allergens_verified ตั้งใจให้ "ตัวเขียน" เป็นคนบอกมาตรงๆ ไม่ใช่คำนวณจากความยาว array ตอนอ่าน
  // (เคยทำแบบนั้นแล้วผิด — ดูรายละเอียดในคอมเมนต์ของคอลัมน์นี้ที่ migration 004):
  //   gemini            -> preserve explicit verification; AI is not proof of absence
  //   off_bulk/off_live -> ต้องมี allergens_tags อย่างน้อย 1 ตัวถึงจะเรียกว่าตรวจแล้ว (เกณฑ์เดิมของ 001)
  const allergensVerified =
    product.source === "gemini" ? product.allergensVerified === true : (allergensTagsToWrite ?? []).length > 0;

  const { error } = await supabase.from("products").upsert({
    barcode: product.barcode,
    name_en: product.nameEn ?? null,
    name_th: product.nameTh ?? (product.source === "gemini" ? product.name : null),
    brand: product.brand ?? null,
    quantity: product.quantity ?? null,
    nutriscore_grade: product.nutriscoreGrade ?? null,
    nova_group: product.novaGroup,
    ecoscore_grade: product.ecoscoreGrade ?? null,
    image_url: product.imageUrl,
    ingredients_text_en: product.ingredientsTextEn ?? null,
    ingredients_text_th:
      product.ingredientsTextTh ?? (product.source === "gemini" ? product.ingredients.join(", ") : null),
    allergens_tags: allergensTagsToWrite,
    allergens_verified: allergensVerified,
    categories_tags: product.categoriesTags ?? null,
    additives_tags: product.additivesTags ?? null,
    nutriments: product.nutriments ?? null,
    product_quantity: product.productQuantity ?? null,
    product_quantity_unit: product.productQuantityUnit ?? null,
    source: dbSource,
    off_last_synced_at: new Date().toISOString(),
  });

  if (error) throw error;
}
