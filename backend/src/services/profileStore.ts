import { supabase } from "../lib/supabase";

export interface ProfileRow {
  display_name: string | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  target_weight_kg: number | null;
  goal: string | null;
  activity_level: string | null;
  concerns: string[] | null;
  /** 'female' | 'male' | 'other' | null (ยังไม่เคยตอบ) — ดู migrations/008_user_profiles_gender.sql
   * ใช้เป็นค่าคงที่ในสูตร Mifflin-St Jeor (frontend/lib/nutritionTargets.ts) เท่านั้น 'other' ไม่ใช่
   * ค่าผิดพลาด แต่สูตรไม่มีสัมประสิทธิ์รองรับ — ฝั่ง frontend ต้องรู้ค่าจริง (ไม่ใช่แค่ true/false ว่า
   * "คำนวณได้ไหม") ถึงจะเลือกข้อความอธิบายที่ตรงเหตุผลได้ (ต่างจาก "ยังไม่ตอบ" ที่ควรให้กรอกเพิ่ม) */
  gender: string | null;
  /** null = ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย (ต่างจาก user_allergens ว่างเพราะ "ตอบแล้วว่าไม่มี")
   * เขียนเฉพาะจาก PUT /api/me/allergens (ดู routes/me.ts) — ใช้ทั้งภายใน resolveAllergenCheck
   * (lib/auth.ts) และส่งออกใน GET /api/me (allergensConfirmedAt) ให้ frontend ตัดสินใจได้ว่าจะพา
   * session ที่ล็อกอินอยู่ไปหน้าไหนต่อ (onboarding ขั้นที่ยังไม่เสร็จ vs. Home) — ดู
   * migrations/007_user_profiles_allergens_confirmed.sql และ lib/profile.ts's resolveOnboardingDestination */
  allergens_confirmed_at: string | null;
}

const PROFILE_COLUMNS =
  "display_name, age, height_cm, weight_kg, target_weight_kg, goal, activity_level, concerns, allergens_confirmed_at, gender";

/** คืน null ถ้าผู้ใช้ยังไม่เคยบันทึกโปรไฟล์เลย (ยังไม่ทำ onboarding) — ไม่ใช่ error */
export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select(PROFILE_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Insert ถ้ายังไม่มีแถว, update ถ้ามีแล้ว — เฉพาะคอลัมน์ที่อยู่ใน patch เท่านั้นที่ถูกเขียน
 * (Supabase upsert สร้าง "on conflict (user_id) do update set" เฉพาะคีย์ที่ส่งเข้ามา คอลัมน์อื่น
 * ของแถวเดิมจะไม่ถูกแตะ) ผู้เรียกต้องกรอง key ที่ผู้ใช้ไม่ได้ส่งมาออกไปก่อนแล้ว
 */
export async function upsertProfile(
  userId: string,
  patch: Record<string, unknown>
): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from("user_profiles")
    .upsert({ ...patch, user_id: userId }, { onConflict: "user_id" })
    .select(PROFILE_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}
