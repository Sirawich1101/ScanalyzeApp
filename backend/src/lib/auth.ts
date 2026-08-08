import { supabase } from "./supabase";

/**
 * ดึง user id จาก Supabase access token ที่ frontend ส่งมาใน header
 *   Authorization: Bearer <access_token>
 *
 * คืน null ถ้าไม่ได้ส่ง token มา หรือ token ใช้ไม่ได้ — ไม่ throw
 * เพราะการล็อกอินเป็น "ทางเลือก": ไม่ล็อกอินก็สแกนดูข้อมูลสินค้าได้
 * แค่จะไม่รู้ว่าผู้ใช้แพ้อะไร
 *
 * หมายเหตุ: ต้องส่ง token เข้าไปตรงๆ เพราะ client ตัวนี้สร้างด้วย service_role
 * ถ้าเรียก getUser() เปล่าๆ จะได้ identity ผิดตัว
 */
export async function getUserIdFromRequest(authHeader?: string): Promise<string | null> {
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;

  return data.user.id;
}

/** ดึงรายการสารก่อภูมิแพ้ที่ผู้ใช้คนนี้บันทึกไว้ */
export async function getUserAllergens(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("user_allergens")
    .select("allergen_name")
    .eq("user_id", userId);

  if (error) throw error;
  return (data ?? []).map((row) => row.allergen_name);
}

/** หาว่าสารก่อภูมิแพ้ในสินค้า ตรงกับที่ผู้ใช้แพ้อันไหนบ้าง */
export function matchUserAllergens(allergensInProduct: string[], userAllergens: string[]): string[] {
  const normalize = (s: string) => s.trim().toLowerCase();
  const userSet = new Set(userAllergens.map(normalize));

  return allergensInProduct.filter((allergen) => userSet.has(normalize(allergen)));
}

/**
 * คืนรายการสารที่ผู้ใช้แพ้และพบในสินค้านี้
 * คืน null = ยังไม่ล็อกอิน จึง "ไม่ทราบ" (ต่างจาก [] ที่แปลว่า "ตรวจแล้ว ไม่พบ")
 */
export async function resolveMyAllergenMatches(
  authHeader: string | undefined,
  allergensInProduct: string[]
): Promise<string[] | null> {
  const userId = await getUserIdFromRequest(authHeader);
  if (!userId) return null;

  const userAllergens = await getUserAllergens(userId);
  return matchUserAllergens(allergensInProduct, userAllergens);
}
