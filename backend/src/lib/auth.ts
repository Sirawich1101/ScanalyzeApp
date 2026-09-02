import { supabase } from "./supabase";
import { diffAllergenLists } from "./allergens";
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

/**
 * แทนที่รายการสารก่อภูมิแพ้ของผู้ใช้ทั้งชุด (PUT /api/me/allergens — full replace ไม่ใช่ merge)
 * ผู้เรียกต้องตรวจ canonical name และ dedupe มาก่อนแล้ว (ดู lib/allergens.ts's isCanonicalAllergen)
 *
 * ทำงานแบบ diff (ลบเฉพาะที่หายไป เพิ่มเฉพาะที่ใหม่) ไม่ใช่ "ลบทั้งหมดแล้วใส่ใหม่ทั้งหมด" —
 * เหตุผลอยู่ที่คอมเมนต์ของ diffAllergenLists ใน lib/allergens.ts ไม่ต้องอยู่ใน transaction
 * เดียวกันก็ปลอดภัย เพราะไม่มีขั้นตอนไหนที่ทำให้รายการทั้งหมดว่างเปล่าไปชั่วขณะเลย
 */
export async function replaceUserAllergens(userId: string, allergenNames: string[]): Promise<void> {
  const existing = await getUserAllergens(userId);
  const { toRemove, toAdd } = diffAllergenLists(existing, allergenNames);

  if (toRemove.length > 0) {
    const { error: deleteError } = await supabase
      .from("user_allergens")
      .delete()
      .eq("user_id", userId)
      .in("allergen_name", toRemove);
    if (deleteError) throw deleteError;
  }

  if (toAdd.length > 0) {
    const { error: insertError } = await supabase
      .from("user_allergens")
      .insert(toAdd.map((allergen_name) => ({ user_id: userId, allergen_name })));
    if (insertError) throw insertError;
  }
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
 * คืน matches เป็น [] เฉพาะกรณีที่ "ตรวจแล้วจริงๆ กับรายการที่ผู้ใช้ตั้งไว้จริง และไม่พบ" เท่านั้น
 * กรณีอื่น (ไม่ได้ล็อกอิน / ไม่เคยตั้งรายการสารก่อภูมิแพ้เลย / แหล่งข้อมูลไม่ระบุสารก่อภูมิแพ้) คืน
 * null เสมอ เพื่อไม่ให้ frontend เผลอแสดงว่าปลอดภัยทั้งที่ยังไม่เคยตรวจอะไรจริงจัง
 *
 * ⚠️ เช็ค allergensVerified ก่อน userAllergens.length เสมอ ห้ามสลับลำดับ — สินค้าที่ข้อมูลไม่น่าเชื่อถือ
 * ต้องได้ "source_unreliable" (คำเตือนที่แรงกว่า "ยังไม่ได้ตั้งรายการ") ไม่ว่าผู้ใช้จะตั้งรายการไว้หรือไม่
 * ก็ตาม — ผู้ใช้ที่ไม่มีรายการสแกนสินค้าที่ข้อมูลก็ไม่น่าเชื่อถือด้วย ควรเห็นข้อความเรื่องข้อมูลสินค้า
 * ไม่ใช่เรื่องรายการของตัวเอง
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
  // ว่าง = ยังไม่เคยตั้งรายการเลย (onboarding ยังเขียนแค่ AsyncStorage ไม่เคยเขียนขึ้นตารางนี้จริง —
  // ตอนนี้จึงเป็นผู้ใช้ทุกคน) เทียบสินค้ากับรายการว่างเปล่าได้ [] เสมอโดยไม่มีความหมายอะไรเลย ต้องแยก
  // ออกจาก "checked" ก่อนจะเรียก matchUserAllergens — ดู AllergenCheckStatus's no_allergen_profile
  if (userAllergens.length === 0) return { status: "no_allergen_profile", matches: null };

  return { status: "checked", matches: matchUserAllergens(allergensInProduct, userAllergens) };
}
