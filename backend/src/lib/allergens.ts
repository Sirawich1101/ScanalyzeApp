// Open Food Facts คืน allergens_tags เป็นรูปแบบ ["en:gluten", "en:milk"]
// แปลงเป็นชื่อภาษาไทยให้ตรงกับที่ Gemini คืนมา เพื่อให้ frontend เจอฟอร์แมตเดียวเสมอ
// (รายการอ้างอิงจากสารก่อภูมิแพ้หลัก 14 ชนิดที่ Open Food Facts ใช้)
const ALLERGEN_TH: Record<string, string> = {
  gluten: "กลูเตน",
  milk: "นม",
  eggs: "ไข่",
  nuts: "ถั่วเปลือกแข็ง",
  peanuts: "ถั่วลิสง",
  soybeans: "ถั่วเหลือง",
  fish: "ปลา",
  crustaceans: "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)",
  molluscs: "หอย",
  "sesame-seeds": "งา",
  "sulphur-dioxide-and-sulphites": "ซัลไฟต์",
  celery: "ขึ้นฉ่าย",
  mustard: "มัสตาร์ด",
  lupin: "ลูพิน",
};

export function normalizeAllergenTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];

  return tags.map((tag) => {
    const slug = String(tag).replace(/^[a-z]{2}:/, "");
    return ALLERGEN_TH[slug] ?? slug.replace(/-/g, " ");
  });
}

/**
 * ชื่อไทยมาตรฐานทั้ง 14 ชนิด — มาจากค่าฝั่งขวาของ ALLERGEN_TH ด้านบน (ต้องตรงกับ
 * frontend/lib/allergens.ts's CANONICAL_ALLERGENS แบบเป๊ะๆ ทุกตัวอักษร ดู
 * backend/tests/allergen-contract.test.ts ที่เฝ้าไว้ให้)
 *
 * ใช้ตรวจก่อนเขียนลง user_allergens (PUT /api/me/allergens) — ตามที่ตัดสินใจไว้ใน
 * docs/DECISION_user_allergens.md (ทางเลือก B): ต้องกันชื่อผิดรูปแบบ (เช่น "Milk") ตั้งแต่
 * ชั้นเซิร์ฟเวอร์ ไม่ปล่อยให้หลุดลงฐานข้อมูลเงียบๆ เพราะ column ไม่มี check constraint จำกัดค่า
 */
export const CANONICAL_ALLERGEN_NAMES: readonly string[] = Object.freeze(Object.values(ALLERGEN_TH));

export function isCanonicalAllergen(name: string): boolean {
  return CANONICAL_ALLERGEN_NAMES.includes(name);
}

/**
 * คำนวณว่าจะต้องลบ/เพิ่มชื่อไหนบ้างเพื่อให้ได้ผลลัพธ์เหมือน "แทนที่ทั้งชุด" (full replace)
 * โดยไม่ต้องลบทั้งหมดแล้วค่อยใส่ใหม่ทั้งหมด — แยกออกมาเป็นฟังก์ชัน pure เพื่อเทสต์ตรงๆ ได้
 * โดยไม่ต้อง mock Supabase (ดู lib/auth.ts's replaceUserAllergens ที่เรียกใช้ตัวนี้)
 *
 * เหตุผลที่ต้อง diff แทนการลบแล้วเขียนใหม่ทั้งหมด: ถ้าลบสำเร็จแต่ insert พังกลางทาง (เช่น
 * connection หลุด) รายการสารก่อภูมิแพ้ของผู้ใช้จะกลายเป็นค่าว่างจริง ไม่ใช่แค่ error กลับไป —
 * แล้ว allergensVerified: true จากสแกนครั้งถัดไปจะรายงานว่า "ตรวจแล้ว ไม่พบสารที่แพ้" ทั้งที่
 * ไม่ได้ตรวจอะไรเลย นี่คือช่องโหว่แบบเดียวกับที่ null-vs-[] discipline ทั้งระบบพยายามกันไว้
 * แค่โผล่มาจากฝั่งเขียนแทนฝั่งอ่าน — diff แล้วลบ/เพิ่มเฉพาะส่วนต่าง ไม่มีช่วงที่รายการว่างเปล่าเลย
 */
export function diffAllergenLists(
  existing: string[],
  incoming: string[]
): { toRemove: string[]; toAdd: string[] } {
  const existingSet = new Set(existing);
  const incomingSet = new Set(incoming);

  return {
    toRemove: existing.filter((name) => !incomingSet.has(name)),
    toAdd: incoming.filter((name) => !existingSet.has(name)),
  };
}
