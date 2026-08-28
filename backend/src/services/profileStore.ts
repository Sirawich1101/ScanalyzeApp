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
}

const PROFILE_COLUMNS = "display_name, age, height_cm, weight_kg, target_weight_kg, goal, activity_level, concerns";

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
