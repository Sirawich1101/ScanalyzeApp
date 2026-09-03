/**
 * ตัวเลือก gender/activityLevel ที่ about-you.tsx (onboarding) และ profile.tsx (แก้ทีหลัง) ต้องใช้
 * ชุดเดียวกันเป๊ะๆ — แยกออกมาจาก about-you.tsx (K.6) เพราะตอนนี้มี 2 จอที่ต้องเขียนค่าพวกนี้ (ก่อนหน้า
 * มีแค่ about-you.tsx จอเดียว เก็บ inline ในไฟล์นั้นก็พอ) เก็บ 2 ชุดแยกกันเสี่ยงหลุดไม่ตรงกัน (เช่น id
 * เดียวกันแปลคนละความหมาย) ซึ่งตรงนี้คือค่าคงที่ที่ป้อนเข้าสูตร Mifflin-St Jeor โดยตรง
 * (frontend/lib/nutritionTargets.ts) พลาดจุดนี้จุดเดียวคือเลขที่คำนวณผิดทันที
 */
import type { TranslationKey } from "@/lib/i18n/translations";

export const GENDERS: { id: string; labelKey: TranslationKey }[] = [
  { id: "female", labelKey: "genderFemale" },
  { id: "male", labelKey: "genderMale" },
  { id: "other", labelKey: "genderOther" },
];

// ตรงกับ frontend/lib/nutritionTargets.ts's ACTIVITY_MULTIPLIER 4 id เป๊ะๆ
export const ACTIVITY_LEVELS: { id: string; labelKey: TranslationKey; hintKey: TranslationKey }[] = [
  { id: "sedentary", labelKey: "activitySedentary", hintKey: "activitySedentaryHint" },
  { id: "light", labelKey: "activityLight", hintKey: "activityLightHint" },
  { id: "moderate", labelKey: "activityModerate", hintKey: "activityModerateHint" },
  { id: "very", labelKey: "activityVery", hintKey: "activityVeryHint" },
];
