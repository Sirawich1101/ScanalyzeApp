import type { MealLogRow } from "./mealLogStore";
import { fallbackName, firstBrandAlias } from "./productLookup";

/**
 * "วันนี้" เทียบเวลาไทย (Asia/Bangkok, UTC+7 คงที่ ไม่มี DST) ไม่ใช่ UTC — ผู้ใช้แอปนี้อยู่ไทย
 * ทั้งหมด ถ้าใช้ UTC ตรงๆ มื้อดึกๆ (20:00-23:59 ไทย = หลังเที่ยงคืน UTC) จะถูกนับเป็นวันถัดไปผิด
 */
const BANGKOK_OFFSET_HOURS = 7;

export function todayInBangkok(): string {
  const shifted = new Date(Date.now() + BANGKOK_OFFSET_HOURS * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/** แปลง "YYYY-MM-DD" (ตามเวลาไทย) เป็นช่วงเวลา UTC สำหรับ query — null ถ้ารูปแบบหรือวันที่ไม่ถูกต้อง */
export function parseDateParam(dateStr: string): { startUTC: Date; endUTC: Date } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  // เช็กว่าเป็นวันที่จริง (เช่น 2024-02-30 ต้องไม่ผ่าน) — Date.UTC normalize ค่าเกินให้เอง
  // ถ้า normalize แล้วค่าไม่ตรงกับที่กรอกมา แปลว่าวันที่ไม่มีจริง
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }

  // เที่ยงคืนตามเวลาไทยของวันนี้ = 17:00 UTC ของวันก่อนหน้า (ใช้ชั่วโมงติดลบให้ Date.UTC
  // คำนวณข้ามวันให้เองแทนการต่อ string ตำแหน่ง timezone เอง)
  const startUTC = new Date(Date.UTC(year, month - 1, day, -BANGKOK_OFFSET_HOURS, 0, 0, 0));
  const endUTC = new Date(startUTC.getTime() + 24 * 60 * 60 * 1000);
  return { startUTC, endUTC };
}

/** ดึงค่า number จาก nutriments (คีย์ OFF เช่น "energy-kcal_100g") — null ถ้าไม่มีค่าจริง ไม่ใช่ NaN */
function nutrimentPer100g(nutriments: Record<string, unknown> | null | undefined, key: string): number | null {
  if (!nutriments) return null;
  const raw = nutriments[key];
  const value = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(value) ? value : null;
}

export interface MealLogEntryResponse {
  id: string;
  barcode: string | null;
  product: string | null;
  brand: string | null;
  time: string;
  portions: number;
  mealType: string | null;
  nova: number | null;
  nutriScore: string | null;
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  /** เพิ่มทีหลัง (K.6) — ยืนยันจาก products table จริงแล้วว่า OFF เก็บคีย์นี้เป็น "fiber_100g"
   * (เหมือน cal/protein/carbs/fat ด้านบน) ใยอาหารที่กินไปวันนี้ต้องเป็นค่าจริงถึงจะโชว์ Fiber
   * ProgressBar บน Home ได้ — ก่อนหน้านี้ไม่มีใครอ่านคีย์นี้เลยทั้งที่ข้อมูลมีอยู่แล้วจริง */
  fiber: number | null;
}

export interface MealLogResponse {
  date: string;
  entries: MealLogEntryResponse[];
  summary: {
    /**
     * null = ไม่มีเอนทรีไหนเลยที่มีค่านี้จริง (ไม่มีเอนทรีเลย หรือมีแต่ทุกเอนทรีมี nutriments เป็น
     * null) — ต่างจาก 0 ที่แปลว่า "รวมแล้วได้ศูนย์จริงๆ จากเอนทรีที่มีข้อมูล" เช่นเดียวกับที่
     * MealLogEntryResponse ข้างบนแยก null จาก 0 ในระดับเอนทรีเดี่ยว ปัญหาเดิมคือระดับสรุปยอด
     * เคยกลับไปทำเป็น 0 เสมอ (0/0 → 0) ซึ่งอ่านเหมือน "วัดแล้วได้ศูนย์" ทั้งที่ไม่มีอะไรให้วัดเลย
     */
    cal: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
    /** เดียวกับด้านบน — ดู MealLogEntryResponse.fiber */
    fiber: number | null;
    /** เช่นเดียวกับข้างบน — null เมื่อไม่มีเอนทรีเลยในวันนั้น (0/0 หา % ไม่ได้จริง ไม่ใช่ 0%) */
    upfPercent: number | null;
  };
}

/**
 * รวมยอดโภชนาการทั้งวัน — เอนทรีที่สินค้าไม่มี nutriments (เช่นมาจาก Gemini ที่ไม่เคยได้ข้อมูล
 * โภชนาการ) จะมี cal/protein/carbs/fat เป็น null ในรายการเอนทรีเดี่ยว (ต่างจาก 0 ที่แปลว่า
 * "มีข้อมูลแล้วบังเอิญเป็นศูนย์") และไม่ถูกนับเข้ายอดรวมของวันนั้นเลย — ไม่ใช่นับเป็น 0 ที่จะทำให้
 * ยอดรวมดูต่ำกว่าความจริงแบบเงียบๆ
 *
 * แต่ละ macro นับเอนทรีที่ "มีข้อมูลจริง" (qualifying) แยกกัน เพราะเอนทรีหนึ่งอาจมี cal แต่ไม่มี
 * protein (nutriments ของ OFF มักไม่ครบทุกคีย์) — ถ้าไม่มีเอนทรีไหนมีข้อมูลของ macro นั้นเลย
 * (qualifying count เป็น 0) summary ของ macro นั้นเป็น null ไม่ใช่ 0 เหตุผลเดียวกับที่เอนทรีเดี่ยว
 * แยก null จาก 0 — "ไม่มีอะไรมารวมเลย" ไม่เหมือน "รวมแล้วได้ศูนย์"
 */
export function buildMealLogResponse(date: string, rows: MealLogRow[]): MealLogResponse {
  let totalCal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;
  let calCount = 0;
  let proteinCount = 0;
  let carbsCount = 0;
  let fatCount = 0;
  let fiberCount = 0;
  let novaFourCount = 0;

  const entries = rows.map((row) => {
    const product = row.products;
    const nutriments = product?.nutriments;
    const portions = Number(row.portions) || 0;
    // brand ที่ส่งกลับไปเป็นค่าดิบ (อาจมีหลายชื่อคั่นด้วยจุลภาค) ไม่ตัดเหลือชื่อเดียวที่นี่ —
    // frontend เลือกชื่อที่ตรงภาษาปัจจุบันเอง ณ เวลา render (lib/productDisplay.ts's
    // pickBrandAlias) ถ้าตัดทิ้งไปก่อนตรงนี้ สลับภาษาที่จอจะไม่มีอีกชื่อให้เลือกใหม่เลย ต้อง
    // fetch ใหม่ถึงจะเปลี่ยน — nameBrand ด้านล่างใช้แค่สร้าง product name ที่เป็นค่าคงที่ต่อ
    // response นี้อยู่แล้ว ไม่จำเป็นต้องรู้ภาษา
    const rawBrand = product?.brand ?? null;
    const nameBrand = firstBrandAlias(rawBrand);

    const per100Cal = nutrimentPer100g(nutriments, "energy-kcal_100g");
    const per100Protein = nutrimentPer100g(nutriments, "proteins_100g");
    const per100Carbs = nutrimentPer100g(nutriments, "carbohydrates_100g");
    const per100Fat = nutrimentPer100g(nutriments, "fat_100g");
    const per100Fiber = nutrimentPer100g(nutriments, "fiber_100g");

    if (per100Cal !== null) {
      totalCal += per100Cal * portions;
      calCount += 1;
    }
    if (per100Protein !== null) {
      totalProtein += per100Protein * portions;
      proteinCount += 1;
    }
    if (per100Carbs !== null) {
      totalCarbs += per100Carbs * portions;
      carbsCount += 1;
    }
    if (per100Fat !== null) {
      totalFat += per100Fat * portions;
      fatCount += 1;
    }
    if (per100Fiber !== null) {
      totalFiber += per100Fiber * portions;
      fiberCount += 1;
    }

    const novaGroup = product?.nova_group ?? null;
    if (novaGroup === 4) novaFourCount += 1;

    return {
      id: row.id,
      barcode: row.barcode,
      // ใช้ fallbackName เดียวกับ productLookup.ts (product-analysis.tsx ก็อ่านชื่อจากที่เดียวกัน
      // นี้) — ก่อนหน้านี้จอนี้อ่านแค่ name_th || name_en เอง ไม่ fallback ไป brand เหมือนที่อื่น
      // ทำให้สินค้าเดียวกัน (เช่นน้ำดื่มที่ไม่มี name_th/name_en แต่มี brand) โชว์ชื่อคนละอย่างกัน
      // ระหว่างจอ Product Analysis กับจอ Meal Log — แต่ต้องมี `product` (แถว join) อยู่จริงก่อน
      // ไม่งั้น fallbackName(null,null,null,null) จะได้ "ไม่ทราบชื่อสินค้า" ทั้งที่ไม่มีสินค้าให้ join
      // เจอเลยตั้งแต่แรก (ต่างจากเคส "มีสินค้าแต่ไม่มีชื่อ") — เคสนั้นควรยังเป็น null เหมือนเดิม
      product: product ? fallbackName(product.name_th, product.name_en, nameBrand, product.quantity) : null,
      brand: rawBrand,
      time: row.logged_at,
      portions: row.portions,
      mealType: row.meal_type,
      nova: novaGroup,
      nutriScore: product?.nutriscore_grade ?? null,
      cal: per100Cal !== null ? per100Cal * portions : null,
      protein: per100Protein !== null ? per100Protein * portions : null,
      carbs: per100Carbs !== null ? per100Carbs * portions : null,
      fat: per100Fat !== null ? per100Fat * portions : null,
      fiber: per100Fiber !== null ? per100Fiber * portions : null,
    };
  });

  // เปอร์เซ็นต์ของเอนทรีที่เป็น NOVA 4 (อาหารแปรรูปขั้นสูง) — ไม่มีเอนทรีเลย หา % ไม่ได้จริง (0/0)
  // ต่างจาก "มีเอนทรีแล้วไม่มีสักอันเป็น NOVA 4" ซึ่งเป็น 0% ที่วัดได้จริง
  const upfPercent = entries.length > 0 ? Math.round((novaFourCount / entries.length) * 100) : null;

  return {
    date,
    entries,
    summary: {
      cal: calCount > 0 ? Math.round(totalCal) : null,
      protein: proteinCount > 0 ? Math.round(totalProtein * 10) / 10 : null,
      carbs: carbsCount > 0 ? Math.round(totalCarbs * 10) / 10 : null,
      fat: fatCount > 0 ? Math.round(totalFat * 10) / 10 : null,
      fiber: fiberCount > 0 ? Math.round(totalFiber * 10) / 10 : null,
      upfPercent,
    },
  };
}
