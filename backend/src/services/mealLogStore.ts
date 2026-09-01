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
  products: MealLogProductJoin | null;
}

export async function findProductByBarcode(barcode: string): Promise<{ barcode: string } | null> {
  const { data, error } = await supabase.from("products").select("barcode").eq("barcode", barcode).maybeSingle();
  if (error) throw error;
  return data;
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
  const { data, error } = await supabase
    .from("meal_log_entries")
    .select(
      "id, barcode, portions, meal_type, logged_at, products(name_en, name_th, brand, quantity, nova_group, nutriscore_grade, nutriments)"
    )
    .eq("user_id", userId)
    .gte("logged_at", startUTC.toISOString())
    .lt("logged_at", endUTC.toISOString())
    .order("logged_at", { ascending: false });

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

export async function insertMealLogEntry(
  userId: string,
  barcode: string,
  portions: number,
  mealType: string | null
): Promise<InsertedMealLogEntry> {
  const { data, error } = await supabase
    .from("meal_log_entries")
    .insert({ user_id: userId, barcode, portions, meal_type: mealType })
    .select("id, barcode, portions, meal_type, logged_at")
    .single();

  if (error) throw error;
  return data;
}
