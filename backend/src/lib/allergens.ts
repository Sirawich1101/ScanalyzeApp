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
