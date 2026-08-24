/**
 * เก็บคำตอบจากหน้า onboarding ไว้ในเครื่อง (AsyncStorage)
 *
 * ทำไมยังเก็บแค่ในเครื่อง:
 * ทีมยัง "ยังไม่ตกลง" ว่าหน้าตั้งค่าสารก่อภูมิแพ้จะเขียนลงตาราง user_allergens ยังไง
 * — จะให้ frontend เขียนตรงเข้า Supabase (ขัดกฎที่ว่าข้อมูลต้องผ่าน backend) หรือเพิ่ม API ใหม่
 * ดู `docs/PROJECT_STATE.md` หัวข้อ 4 — คนตัดสินคือ Sirawich
 *
 * ไฟล์นี้จึงทำหน้าที่แค่ "ไม่ให้ข้อมูลที่ผู้ใช้กรอกหายไปเฉยๆ" และเก็บสารก่อภูมิแพ้
 * เป็นชื่อไทยตาม CANONICAL_ALLERGENS ไว้แล้ว ตัดสินใจทางไหนก็ซิงก์ขึ้นเซิร์ฟเวอร์ได้ทันที
 * โดยไม่ต้องแปลงข้อมูลใหม่
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CanonicalAllergen } from "./allergens";

const STORAGE_KEY = "scanalyze.profile.v1";

// Mock persona — no real auth/user profile yet (screen 07 Home's "J" avatar and the
// login screen both reference this same identity). Shared here so Settings/Profile
// (screens 15/16) show the exact same name and email rather than two invented copies.
export const MOCK_USER_NAME = "Jules";
export const MOCK_USER_EMAIL = "jules@scanalyze.app";

export interface UserProfile {
  age?: string;
  gender?: string;
  heightCm?: string;
  currentWeightKg?: string;
  targetWeightKg?: string;
  activityLevel?: string;
  /** id จาก GOALS ในหน้า health-goal เช่น "lose_weight" — เลือกได้หลายอัน */
  healthGoals?: string[];
  /** @deprecated ของเดิมที่เลือกได้อันเดียว เก็บไว้อ่านข้อมูลเก่าเท่านั้น */
  healthGoal?: string;
  /** id จาก ALLERGEN_OPTIONS — ใช้ตอน render ว่าปุ่มไหนถูกเลือกไว้ */
  allergenIds?: string[];
  /** ⚠️ ชื่อไทยที่ backend ใช้จับคู่จริง — ตัวนี้คือตัวที่ต้องส่งขึ้นเซิร์ฟเวอร์ */
  allergens?: CanonicalAllergen[];
  /**
   * สารก่อภูมิแพ้ที่ผู้ใช้พิมพ์เอง (ไม่มีในรายการมาตรฐาน)
   *
   * ⚠️ ตัวนี้ backend จับคู่ได้เฉพาะตอนที่ชื่อตรงกับที่ Gemini อ่านได้จากฉลากเป๊ะๆ
   * เพราะ matchUserAllergens เทียบข้อความตรงๆ ไม่ได้เข้าใจความหมาย
   * เช่นพิมพ์ "งาดำ" จะไม่ตรงกับ "งา" — ควรบอกผู้ใช้ให้พิมพ์สั้นๆ ตรงๆ
   */
  customAllergens?: string[];
  /** เช่น "reduce_upf" | "avoid_sugar" | "weight_calories" */
  preferences?: string[];
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : {};
  } catch {
    // อ่านไม่ได้/ข้อมูลเสีย — เริ่มใหม่ดีกว่าทำแอปพัง
    return {};
  }
}

/** บันทึกทับเฉพาะฟิลด์ที่ส่งมา ฟิลด์อื่นคงเดิม */
export async function saveProfile(patch: UserProfile): Promise<void> {
  const current = await loadProfile();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...patch }));
}

export async function clearProfile(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
