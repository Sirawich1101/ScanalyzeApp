import { supabase } from "./supabase";
import { AllergenCheckStatus } from "../types";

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

export interface AllergenCheck {
  status: AllergenCheckStatus;
  /** null เมื่อตรวจไม่ได้ — frontend ห้ามแสดงว่าปลอดภัยเมื่อเป็น null */
  matches: string[] | null;
}

/**
 * ตรวจว่าผู้ใช้แพ้อะไรในสินค้านี้บ้าง
 *
 * คืน matches เป็น [] เฉพาะกรณีที่ "ตรวจแล้วจริงๆ และไม่พบ" เท่านั้น
 * กรณีอื่น (ไม่ได้ล็อกอิน / แหล่งข้อมูลไม่ระบุสารก่อภูมิแพ้) คืน null เสมอ
 * เพื่อไม่ให้ frontend เผลอแสดงว่าปลอดภัยทั้งที่ยังไม่เคยตรวจ
 */
export async function resolveAllergenCheck(
  authHeader: string | undefined,
  allergensInProduct: string[],
  allergensVerified: boolean
): Promise<AllergenCheck> {
  const userId = await getUserIdFromRequest(authHeader);
  if (!userId) return { status: "not_logged_in", matches: null };

  if (!allergensVerified) return { status: "source_unreliable", matches: null };

  const userAllergens = await getUserAllergens(userId);
  return { status: "checked", matches: matchUserAllergens(allergensInProduct, userAllergens) };
}
