import type { MealLogRow } from "./mealLogStore";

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
}

export interface MealLogResponse {
  date: string;
  entries: MealLogEntryResponse[];
  summary: {
    cal: number;
    protein: number;
    carbs: number;
    fat: number;
    upfPercent: number;
  };
}

/**
 * รวมยอดโภชนาการทั้งวัน — เอนทรีที่สินค้าไม่มี nutriments (เช่นมาจาก Gemini ที่ไม่เคยได้ข้อมูล
 * โภชนาการ) จะมี cal/protein/carbs/fat เป็น null ในรายการเอนทรีเดี่ยว (ต่างจาก 0 ที่แปลว่า
 * "มีข้อมูลแล้วบังเอิญเป็นศูนย์") และไม่ถูกนับเข้ายอดรวมของวันนั้นเลย — ไม่ใช่นับเป็น 0 ที่จะทำให้
 * ยอดรวมดูต่ำกว่าความจริงแบบเงียบๆ
 */
export function buildMealLogResponse(date: string, rows: MealLogRow[]): MealLogResponse {
  let totalCal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let novaFourCount = 0;

  const entries = rows.map((row) => {
    const product = row.products;
    const nutriments = product?.nutriments;
    const portions = Number(row.portions) || 0;

    const per100Cal = nutrimentPer100g(nutriments, "energy-kcal_100g");
    const per100Protein = nutrimentPer100g(nutriments, "proteins_100g");
    const per100Carbs = nutrimentPer100g(nutriments, "carbohydrates_100g");
    const per100Fat = nutrimentPer100g(nutriments, "fat_100g");

    if (per100Cal !== null) totalCal += per100Cal * portions;
    if (per100Protein !== null) totalProtein += per100Protein * portions;
    if (per100Carbs !== null) totalCarbs += per100Carbs * portions;
    if (per100Fat !== null) totalFat += per100Fat * portions;

    const novaGroup = product?.nova_group ?? null;
    if (novaGroup === 4) novaFourCount += 1;

    return {
      id: row.id,
      barcode: row.barcode,
      product: product?.name_th || product?.name_en || null,
      brand: product?.brand ?? null,
      time: row.logged_at,
      portions: row.portions,
      mealType: row.meal_type,
      nova: novaGroup,
      nutriScore: product?.nutriscore_grade ?? null,
      cal: per100Cal !== null ? per100Cal * portions : null,
      protein: per100Protein !== null ? per100Protein * portions : null,
      carbs: per100Carbs !== null ? per100Carbs * portions : null,
      fat: per100Fat !== null ? per100Fat * portions : null,
    };
  });

  // เปอร์เซ็นต์ของเอนทรีที่เป็น NOVA 4 (อาหารแปรรูปขั้นสูง) — ไม่มีเอนทรีเลยถือเป็น 0% ไม่ใช่ NaN (0/0)
  const upfPercent = entries.length > 0 ? Math.round((novaFourCount / entries.length) * 100) : 0;

  return {
    date,
    entries,
    summary: {
      cal: Math.round(totalCal),
      protein: Math.round(totalProtein * 10) / 10,
      carbs: Math.round(totalCarbs * 10) / 10,
      fat: Math.round(totalFat * 10) / 10,
      upfPercent,
    },
  };
}
