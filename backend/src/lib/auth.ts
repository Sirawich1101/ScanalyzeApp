import { supabase } from "./supabase";
import { diffAllergenLists } from "./allergens";
import { getProfile } from "../services/profileStore";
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
 * ตารางตัดสินใจของ resolveAllergenCheck — แยกเป็นฟังก์ชันล้วน (pure ไม่มี I/O) ต่างหาก เหมือน
 * matchUserAllergens ด้านบน เพื่อทดสอบตรงๆ ได้ทุก branch โดยไม่ต้อง mock การเรียก Supabase — ตัว
 * resolveAllergenCheck เองเรียก getUserIdFromRequest/getUserAllergens ที่อยู่ไฟล์เดียวกัน ซึ่ง mock
 * ข้ามไม่ได้ (เป็นการเรียกตรงๆ ในไฟล์เดียวกัน ไม่ผ่าน module.exports เหมือนตอนถูกเรียกข้ามไฟล์)
 *
 * คืน matches เป็น [] ใน 2 กรณีเท่านั้น ทั้งคู่ถือเป็น "ตรวจแล้วจริง": (1) มีรายการสารก่อภูมิแพ้ตั้งไว้
 * จริงแล้วไม่พบ หรือ (2) เคยตอบคำถามสารก่อภูมิแพ้แล้วและยืนยันว่าไม่มีสารก่อภูมิแพ้เลย (ดู 007's
 * allergens_confirmed_at) กรณีอื่น (แหล่งข้อมูลไม่ระบุสารก่อภูมิแพ้ / ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย)
 * คืน null เสมอ เพื่อไม่ให้ frontend เผลอแสดงว่าปลอดภัยทั้งที่ยังไม่เคยตรวจอะไรจริงจัง
 *
 * ⚠️ เช็ค allergensVerified ก่อน userAllergens.length เสมอ ห้ามสลับลำดับ — สินค้าที่ข้อมูลไม่น่าเชื่อถือ
 * ต้องได้ "source_unreliable" (คำเตือนที่แรงกว่า "ยังไม่ได้ตั้งรายการ") ไม่ว่าผู้ใช้จะตั้งรายการไว้หรือไม่
 * ก็ตาม — ผู้ใช้ที่ไม่มีรายการสแกนสินค้าที่ข้อมูลก็ไม่น่าเชื่อถือด้วย ควรเห็นข้อความเรื่องข้อมูลสินค้า
 * ไม่ใช่เรื่องรายการของตัวเอง
 */
export function decideAllergenCheck(
  allergensInProduct: string[],
  allergensVerified: boolean,
  userAllergens: string[],
  allergensConfirmedAt: string | null
): AllergenCheck {
  if (!allergensVerified) return { status: "source_unreliable", matches: null };

  // ว่างเปล่าเกิดได้จาก 2 เหตุผลที่แยกกันไม่ได้จาก user_allergens อย่างเดียว: "ยังไม่เคยตอบคำถาม
  // สารก่อภูมิแพ้เลย" กับ "ตอบคำถามแล้ว ยืนยันว่าไม่มีสารก่อภูมิแพ้จริงๆ" — สองเคสนี้ต้องได้ผลลัพธ์
  // ต่างกัน (เคสแรกห้ามบอกว่าปลอดภัย เคสหลังคือ "ตรวจแล้วไม่พบ" ของจริง) allergensConfirmedAt (007)
  // คือสัญญาณที่แยกสองเคสนี้ ไม่ใช่ userAllergens เอง — ดู migrations/007_user_profiles_allergens_confirmed.sql
  // และ routes/me.ts's PUT /me/allergens ที่เป็นจุดเดียวที่ตั้งค่านี้
  if (userAllergens.length === 0 && !allergensConfirmedAt) {
    return { status: "no_allergen_profile", matches: null };
  }

  return { status: "checked", matches: matchUserAllergens(allergensInProduct, userAllergens) };
}

/** ตรวจว่าผู้ใช้แพ้อะไรในสินค้านี้บ้าง — ดึงข้อมูลที่ต้องใช้ (session, user_allergens, และ
 * allergens_confirmed_at เฉพาะตอนจำเป็น) แล้วส่งต่อให้ decideAllergenCheck ตัดสินใจ */
export async function resolveAllergenCheck(
  authHeader: string | undefined,
  allergensInProduct: string[],
  allergensVerified: boolean
): Promise<AllergenCheck> {
  const userId = await getUserIdFromRequest(authHeader);
  if (!userId) return { status: "not_logged_in", matches: null };

  if (!allergensVerified) return { status: "source_unreliable", matches: null };

  const userAllergens = await getUserAllergens(userId);

  // เช็ค allergens_confirmed_at เฉพาะตอนจำเป็น (list ว่างเปล่า) — ไม่ต้องอ่าน user_profiles เพิ่ม
  // ทุกครั้งที่มีรายการจริงอยู่แล้ว ซึ่งเป็นเคสส่วนใหญ่
  let allergensConfirmedAt: string | null = null;
  if (userAllergens.length === 0) {
    try {
      const profile = await getProfile(userId);
      allergensConfirmedAt = profile?.allergens_confirmed_at ?? null;
    } catch (err) {
      // อ่าน user_profiles ไม่ได้ (เช่น migration 007 ยังไม่ถูกรัน คอลัมน์นี้ยังไม่มีจริง) ต้องไม่ทำให้
      // POST /api/scan ทั้งเส้นพัง 500 เพราะจุดเสริมเรื่องสารก่อภูมิแพ้เพียงจุดเดียว — ตกไปทาง
      // "ยังไม่เคยตอบคำถาม" (null) เป็นทิศทางที่ปลอดภัยกว่าเสมอ (ได้ no_allergen_profile ไม่ใช่
      // checked ปลอมๆ) สอดคล้องกับหลักการเดิมทั้งไฟล์นี้: ไม่แน่ใจ = ห้ามบอกว่าปลอดภัย
      console.error("[resolveAllergenCheck] อ่าน allergens_confirmed_at ไม่สำเร็จ", err);
    }
  }

  return decideAllergenCheck(allergensInProduct, allergensVerified, userAllergens, allergensConfirmedAt);
}
