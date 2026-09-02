/**
 * รายการสารก่อภูมิแพ้ฝั่งแอป
 *
 * 🔴 ทำไมต้องมีไฟล์นี้
 * backend จับคู่สารที่ผู้ใช้แพ้ด้วยการเทียบ "ข้อความตรงๆ" (ดู matchUserAllergens ใน
 * `backend/src/lib/auth.ts` — ทำแค่ trim().toLowerCase() ไม่ได้แปลภาษาให้)
 * และ backend แปลง tag ของ Open Food Facts เป็น "ชื่อภาษาไทย" เสมอ
 * (ดู `backend/src/lib/allergens.ts`)
 *
 * แปลว่าถ้าแอปเก็บคำว่า "Milk" ไว้ มันจะไม่มีวันตรงกับ "นม" ที่สินค้ามี
 * → ผู้ใช้ที่แพ้นมจะไม่ได้รับการเตือน ทั้งที่ตั้งค่าไว้แล้ว
 *
 * ดังนั้น: **แสดงผลเป็นภาษาอะไรก็ได้ แต่ค่าที่เก็บ/ส่งให้ backend ต้องเป็นชื่อไทยใน CANONICAL_ALLERGENS เท่านั้น**
 */

/**
 * ชื่อสารก่อภูมิแพ้มาตรฐานทั้ง 14 ชนิด
 * ⚠️ ต้องตรงกับค่าใน ALLERGEN_TH ของ `backend/src/lib/allergens.ts` แบบเป๊ะๆ ทุกตัวอักษร
 * (รวมวงเล็บและช่องว่าง) ห้ามพิมพ์ใหม่เอง ให้คัดลอกมาเท่านั้น
 */
export const CANONICAL_ALLERGENS = [
  "กลูเตน",
  "นม",
  "ไข่",
  "ถั่วเปลือกแข็ง",
  "ถั่วลิสง",
  "ถั่วเหลือง",
  "ปลา",
  "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)",
  "หอย",
  "งา",
  "ซัลไฟต์",
  "ขึ้นฉ่าย",
  "มัสตาร์ด",
  "ลูพิน",
] as const;

export type CanonicalAllergen = (typeof CANONICAL_ALLERGENS)[number];

/**
 * ตัวเลือกที่แสดงบนหน้าจอ
 * ปุ่ม 1 ปุ่มอาจครอบคลุมชื่อ canonical มากกว่า 1 ชื่อ (เช่น Shellfish = ทั้งกุ้ง/ปู และหอย)
 * จึงต้องเป็น array ไม่ใช่ string เดี่ยว
 */
export interface AllergenOption {
  id: string;
  labelEn: string;
  labelTh: string;
  /** ชื่อที่ backend ใช้จริง — ค่านี้คือสิ่งที่เก็บลง storage และส่งให้ backend */
  canonical: CanonicalAllergen[];
}

/**
 * ตัวเลือกที่แสดงในหน้า "Health Concerns"
 *
 * 📌 ยังไม่ครบทั้ง 14 ชนิด — ที่ยังไม่มีปุ่มคือ
 * งา / ซัลไฟต์ / ขึ้นฉ่าย / มัสตาร์ด / ลูพิน
 * ถ้าจะเพิ่ม แค่ใส่ entry ในลิสต์นี้ หน้าจอจะขึ้นให้เอง
 * (ซัลไฟต์เป็นตัวที่เจอบ่อยในสินค้าไทย — ดูเคสซอส Maggi ใน `docs/PROJECT_STATE.md`)
 */
export const ALLERGEN_OPTIONS: AllergenOption[] = [
  { id: "milk", labelEn: "Milk", labelTh: "นม", canonical: ["นม"] },
  { id: "eggs", labelEn: "Eggs", labelTh: "ไข่", canonical: ["ไข่"] },
  { id: "fish", labelEn: "Fish", labelTh: "ปลา", canonical: ["ปลา"] },
  {
    id: "shellfish",
    labelEn: "Shellfish",
    // เดิมเป็น "กุ้ง/ปู/หอย" (บอก mapping ตรงๆ) เปลี่ยนตาม thai-copy-glossary.md ที่ล็อกไว้แล้ว —
    // ยังครอบคลุม canonical ทั้ง 2 ชนิดเหมือนเดิม แค่ป้ายที่เห็นเปลี่ยน ไม่ใช่ตัว matching
    labelTh: "สัตว์น้ำมีเปลือกแข็ง",
    // backend แยกเป็น 2 ชนิด ปุ่มเดียวจึงต้องครอบคลุมทั้งคู่ ไม่งั้น "หอย" จะหลุด
    canonical: ["สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)", "หอย"],
  },
  { id: "tree_nuts", labelEn: "Tree Nuts", labelTh: "ถั่วเปลือกแข็ง", canonical: ["ถั่วเปลือกแข็ง"] },
  { id: "peanuts", labelEn: "Peanuts", labelTh: "ถั่วลิสง", canonical: ["ถั่วลิสง"] },
  {
    id: "wheat",
    labelEn: "Wheat",
    // เดิมเป็น "ข้าวสาลี (กลูเตน)" (บอก mapping ตรงๆ) เปลี่ยนตาม thai-copy-glossary.md —
    // คำเตือนเรื่อง mapping ไปกลูเตนยังอยู่ในคอมเมนต์ข้างล่าง แค่ไม่ได้ขึ้นบนตัวชิปอีกต่อไป
    labelTh: "ข้าวสาลี",
    // ⚠️ backend ไม่มีชนิด "ข้าวสาลี" แยกต่างหาก — Open Food Facts จัดข้าวสาลีอยู่ใต้ "กลูเตน"
    // ป้ายจึงเขียนกำกับไว้ เพื่อไม่ให้ผู้ใช้เข้าใจว่าเลือกอันนี้แล้วจะเตือนเฉพาะข้าวสาลี
    canonical: ["กลูเตน"],
  },
  { id: "soy", labelEn: "Soy", labelTh: "ถั่วเหลือง", canonical: ["ถั่วเหลือง"] },
];

/** แปลงรายการ id ที่ผู้ใช้เลือก → ชื่อไทยที่ backend เข้าใจ (ไม่ซ้ำ) */
export function toCanonicalAllergens(selectedIds: string[]): CanonicalAllergen[] {
  const names = ALLERGEN_OPTIONS.filter((option) => selectedIds.includes(option.id)).flatMap(
    (option) => option.canonical
  );

  return Array.from(new Set(names));
}

/**
 * ทิศทางกลับของ toCanonicalAllergens — ใช้ตอนต้องพรีฟิลปุ่มที่เคยเลือกไว้แล้วจากชื่อไทยที่ backend
 * คืนมา (เช่น GET /api/me/allergens ตอนเปิดหน้า Health Concerns ซ้ำ) ไม่ให้ผู้ใช้เห็นปุ่มว่างเปล่า
 * ทั้งที่มีรายการจริงอยู่แล้วฝั่งเซิร์ฟเวอร์
 */
export function fromCanonicalAllergens(names: string[]): string[] {
  const nameSet = new Set(names);
  return ALLERGEN_OPTIONS.filter((option) => option.canonical.some((c) => nameSet.has(c))).map((option) => option.id);
}

/**
 * ชื่ออังกฤษของสารก่อภูมิแพ้ทั้ง 14 ชนิด
 *
 * ใช้ตอนผู้ใช้เลือกภาษาอังกฤษแล้วต้องแสดงผลที่ backend คืนมา
 * (backend คืนชื่อไทยเสมอ — ดู docs/API_CONTRACT.md)
 *
 * ⚠️ ใช้ "แสดงผล" เท่านั้น ห้ามเอาไปเก็บหรือส่งกลับให้ backend
 * เพราะ matchUserAllergens() ฝั่ง backend เทียบข้อความไทยตรงๆ
 */
const CANONICAL_EN: Record<CanonicalAllergen, string> = {
  กลูเตน: "Gluten",
  นม: "Milk",
  ไข่: "Eggs",
  ถั่วเปลือกแข็ง: "Tree Nuts",
  ถั่วลิสง: "Peanuts",
  ถั่วเหลือง: "Soy",
  ปลา: "Fish",
  "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)": "Crustaceans",
  หอย: "Molluscs",
  งา: "Sesame",
  ซัลไฟต์: "Sulphites",
  ขึ้นฉ่าย: "Celery",
  มัสตาร์ด: "Mustard",
  ลูพิน: "Lupin",
};

/**
 * แปลงชื่อสารก่อภูมิแพ้ที่ backend คืนมา ให้ตรงกับภาษาที่ผู้ใช้เลือก
 *
 * ชื่อที่ไม่รู้จัก (เช่นผู้ใช้พิมพ์เอง หรือ Gemini อ่านได้ชื่อนอกรายการ)
 * จะคืนค่าเดิมกลับไป — ดีกว่าทิ้งข้อมูลสารก่อภูมิแพ้ทิ้ง
 */
export function displayAllergen(name: string, language: "en" | "th"): string {
  if (language === "th") return name;

  return CANONICAL_EN[name as CanonicalAllergen] ?? name;
}
