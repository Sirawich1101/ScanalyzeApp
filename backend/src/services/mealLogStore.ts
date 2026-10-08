import { supabase } from "../lib/supabase";

export interface MealLogProductJoin {
  name_en: string | null;
  name_th: string | null;
  brand: string | null;
  quantity: string | null;
  nova_group: number | null;
  nutriscore_grade: string | null;
  nutriments: Record<string, unknown> | null;
}

export interface MealLogRow {
  id: string;
  barcode: string | null;
  portions: number;
  meal_type: string | null;
  logged_at: string;
  /** ฐานการคำนวณ "ตอนบันทึกแถวนี้จริง" — เก็บที่แถวเอง ไม่ใช่อิงจาก products.product_quantity
   * สดๆ ตอนอ่าน (ดูเหตุผลยาวใน migration 009) mealLogSummary.ts อ่าน 3 ฟิลด์นี้ตรงๆ ไม่ต้อง
   * join อะไรเพิ่ม */
  nutrition_basis: "per_100g" | "package" | "serving";
  nutrition_snapshot?: Record<string, unknown> | null;
  basis_quantity: number | null;
  basis_quantity_unit: string | null;
  products: MealLogProductJoin | null;
}

export interface ProductForMealLog {
  barcode: string;
  product_quantity: number | null;
  product_quantity_unit: string | null;
  nutriments?: Record<string, unknown> | null;
}

export async function findProductByBarcode(barcode: string): Promise<ProductForMealLog | null> {
  const { data, error } = await supabase
    .from("products")
    .select("barcode, product_quantity, product_quantity_unit, nutriments")
    .eq("barcode", barcode)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export interface NutritionBasisFields {
  nutritionBasis: "per_100g" | "package" | "serving";
  nutritionSnapshot?: Record<string, unknown>;
  basisQuantity: number | null;
  basisQuantityUnit: string | null;
}

/**
 * ตัดสินใจฐานการคำนวณ "ตอนบันทึกแถวนี้จริง" — เรียกครั้งเดียวตรงนี้ที่จุดเดียว (POST /meal-log)
 * แล้วเก็บผลไว้ที่แถวเอง (migration 009) ไม่ใช่คำนวณซ้ำตอนอ่านทุกครั้ง
 *
 * return type จำกัดไว้แค่ 2 ค่าตายตัวด้วยตัว TypeScript union เอง ('per_100g' | 'package') —
 * ไม่มีทาง return ค่าอื่นได้เลยแม้แต่ทางเดียว จึงไม่ต้องมี runtime check แบบ VALID_GOALS ใน
 * me.ts (ที่นั่นต้องเช็คเพราะรับค่าจาก client ตรงๆ ผ่าน req.body — ที่นี่ไม่มี input จากภายนอกเลย
 * ทั้งหมดมาจาก products row ที่ query เองในโค้ดนี้)
 *
 * ไม่รู้ขนาดบรรจุภัณฑ์ (product_quantity เป็น null — พบได้จริงทั้งจากแถวที่ cache ไว้ก่อน
 * migration 009 และจากสินค้าที่ OFF เองไม่มีข้อมูลนี้) ตกไปที่ per_100g เสมอ ไม่เดาเป็น 1
 * หรือค่าอื่นใดทั้งสิ้น
 */
export function computeNutritionBasis(product: ProductForMealLog | null): NutritionBasisFields {
  if (product?.product_quantity != null && product.product_quantity_unit) {
    return {
      nutritionBasis: "package",
      basisQuantity: product.product_quantity,
      basisQuantityUnit: product.product_quantity_unit,
    };
  }
  return { nutritionBasis: "per_100g", basisQuantity: null, basisQuantityUnit: null };
}

/**
 * PostgREST embeds a to-one relationship (many meal_log_entries → one products row, via the
 * barcode FK) as a single object — but this hasn't been exercised against a real PostgREST in
 * this session (no service-role creds here; every test mocks this module, not the DB call
 * itself), so a wrong assumption here would fail silently: every entry would just look like it
 * has no product data (product/nova/nutriScore/cal all null) instead of erroring. Normalizing
 * defensively costs nothing and removes the doubt either way — see also the same silent-null
 * class of bug this codebase already guards against elsewhere (allergensVerified, myAllergenMatches).
 */
export function normalizeEmbeddedProduct(raw: unknown): MealLogProductJoin | null {
  if (Array.isArray(raw)) return (raw[0] as MealLogProductJoin | undefined) ?? null;
  return (raw as MealLogProductJoin | null) ?? null;
}

/** ดึงรายการมื้ออาหารของผู้ใช้ในช่วงเวลาที่กำหนด พร้อม join ข้อมูลสินค้า เรียงใหม่ไปเก่า */
export async function getMealLogEntriesForRange(
  userId: string,
  startUTC: Date,
  endUTC: Date
): Promise<MealLogRow[]> {
  const query = (snapshot: boolean) => supabase.from("meal_log_entries").select(
      `id, barcode, portions, meal_type, logged_at, nutrition_basis, basis_quantity, basis_quantity_unit, ${snapshot ? "nutrition_snapshot," : ""} products(name_en, name_th, brand, quantity, nova_group, nutriscore_grade, nutriments)`
    )
    .eq("user_id", userId)
    .gte("logged_at", startUTC.toISOString())
    .lt("logged_at", endUTC.toISOString())
    .order("logged_at", { ascending: false });

  let { data, error } = await query(true);
  // During rollout keep existing history readable until migration 010 is applied.
  if (error?.code === "42703" && error.message.includes("nutrition_snapshot")) {
    ({ data, error } = await query(false));
  }

  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    ...row,
    products: normalizeEmbeddedProduct(row.products),
  })) as MealLogRow[];
}

export interface InsertedMealLogEntry {
  id: string;
  barcode: string | null;
  portions: number;
  meal_type: string | null;
  logged_at: string;
}

export async function findMealLogRequest(userId: string, requestId: string) {
  const { data, error } = await supabase.from("meal_log_entries")
    .select("id, barcode, portions, meal_type, logged_at, nutrition_basis, basis_quantity, basis_quantity_unit, nutrition_snapshot")
    .eq("id", requestId).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertMealLogEntry(
  userId: string,
  barcode: string | null,
  portions: number,
  mealType: string | null,
  basis: NutritionBasisFields,
  requestId?: string
): Promise<InsertedMealLogEntry> {
  const { data, error } = await supabase
    .from("meal_log_entries")
    .insert({
      ...(requestId ? { id: requestId } : {}),
      user_id: userId,
      barcode,
      portions,
      meal_type: mealType,
      nutrition_basis: basis.nutritionBasis,
      basis_quantity: basis.basisQuantity,
      basis_quantity_unit: basis.basisQuantityUnit,
      ...(basis.nutritionSnapshot ? { nutrition_snapshot: basis.nutritionSnapshot } : {}),
    })
    .select("id, barcode, portions, meal_type, logged_at")
    .single();

  if (error) throw error;
  return data;
}
