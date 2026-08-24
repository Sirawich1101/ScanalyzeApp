import { NovaGroup } from "../types";

/**
 * upfExplainer / keyNotes — ยังไม่ได้ต่อเข้า route หรือ API_CONTRACT.md ในรอบนี้
 * (ตั้งใจ: การเพิ่มฟิลด์ลง response จริงต้องแก้ docs/API_CONTRACT.md และแจ้ง frontend ก่อน
 * ตามกติกาที่เอกสารนั้นวางไว้เอง — นี่เป็นแค่ logic ล้วนๆ ให้รีวิว ยังไม่ผูกกับอะไร)
 *
 * upfExplainer:
 *   - มี novaReason อยู่แล้ว (มาจาก Gemini ตรงๆ ตอนวิเคราะห์รูปสด) -> ใช้ตรงๆ ไม่สร้างซ้ำ
 *     เพราะ geminiPrompt.ts's OUTPUT_FORMAT บังคับให้ Gemini อธิบายเหตุผลของ NOVA มาอยู่แล้ว
 *     (ถ้าเป็น NOVA 4 ต้องระบุตัวบ่งชี้ที่เจอด้วย) นี่แหละคือ explainer อยู่แล้ว
 *   - ไม่มี novaReason (แถวจาก OFF — ไม่เคยผ่าน Gemini เลย) -> เติมจาก template ตาม nova_group
 *     ผสมกับ additives_tags จริงของสินค้านั้น
 *
 * keyNotes: คำนวณได้เฉพาะตอนมี nutriments จริง (ในทางปฏิบัติคือแถวจาก OFF เท่านั้น — Gemini ไม่เคย
 * ให้ตัวเลขโภชนาการมาเลย ดู geminiPrompt.ts's OUTPUT_FORMAT) เทียบกับเกณฑ์ที่วัดได้จริงเท่านั้น
 * ไม่เดาโภชนาการที่ไม่มีข้อมูล
 */

const NOVA_TEMPLATES: Record<NovaGroup, string> = {
  1: "สินค้านี้จัดอยู่ใน NOVA 1 (อาหารไม่แปรรูปหรือแปรรูปน้อยมาก) ผ่านกระบวนการขั้นพื้นฐานเท่านั้น เช่น ล้าง ตัดแต่ง แช่แข็ง หรือพาสเจอไรซ์ โดยไม่มีการเติมน้ำตาล เกลือ น้ำมัน หรือวัตถุเจือปนอาหาร",
  2: "สินค้านี้จัดอยู่ใน NOVA 2 (วัตถุดิบปรุงอาหาร) เป็นวัตถุดิบที่สกัดจากธรรมชาติเพื่อใช้ปรุงอาหาร เช่น น้ำมัน เนย น้ำตาล หรือเกลือ ไม่ได้ออกแบบมาให้กินเดี่ยวๆ",
  3: "สินค้านี้จัดอยู่ใน NOVA 3 (อาหารแปรรูป) เกิดจากการนำอาหารพื้นฐานมาเติมน้ำตาล เกลือ หรือน้ำมันเพื่อถนอมอาหารหรือเพิ่มรสชาติ ส่วนผสมมักไม่เกิน 2-3 อย่าง",
  4: "สินค้านี้จัดอยู่ใน NOVA 4 (อาหารแปรรูปขั้นสูง) มีส่วนผสมที่ไม่มีใครใช้ทำอาหารที่บ้าน เช่น วัตถุปรุงแต่งรส สารกันเสีย หรืออิมัลซิไฟเออร์ ซึ่งเป็นตัวบ่งชี้ของกระบวนการแปรรูปขั้นสูง",
};

/** "en:e322", "en:e150c" -> "E322", "E150C" — ตัด prefix ภาษาแบบเดียวกับ normalizeAllergenTags */
function formatAdditiveCodes(tags?: string[] | null): string | null {
  if (!tags || tags.length === 0) return null;
  const codes = tags.map((t) => t.replace(/^[a-z]{2}:/i, "").toUpperCase()).filter(Boolean);
  return codes.length ? codes.join(", ") : null;
}

export function buildUpfExplainer(input: {
  novaGroup: NovaGroup;
  novaReason?: string | null;
  additivesTags?: string[] | null;
}): string {
  if (input.novaReason) return input.novaReason;

  const template = NOVA_TEMPLATES[input.novaGroup];
  const additives = formatAdditiveCodes(input.additivesTags);
  return additives ? `${template} พบวัตถุเจือปนอาหารในรายการส่วนผสม: ${additives}` : template;
}

/**
 * เกณฑ์ "สูง" ต่อ 100g — ใช้ threshold แบบ UK FSA front-of-pack traffic light labelling ตรงๆ
 * (ไม่ได้กะประมาณเอง) อ้างอิง:
 *   https://www.abdn.ac.uk/media/site/rowett/documents/Traffic_light_guide.pdf
 *   https://www.heartuk.org.uk/downloads/cholesterol-smart/cs-traffic-light-labelling-colour-dec2024.pdf
 * ชื่อ key ตรงกับที่ OFF ใช้จริงใน nutriments (ยืนยันจาก API จริง — "saturated-fat_100g" มีขีดกลาง
 * ไม่ใช่ขีดล่างเหมือน field อื่น)
 */
const HIGH_THRESHOLDS_PER_100G: { key: string; note: string; above: number }[] = [
  { key: "fat_100g", note: "ไขมันสูง", above: 17.5 },
  { key: "saturated-fat_100g", note: "ไขมันอิ่มตัวสูง", above: 5 },
  { key: "sugars_100g", note: "น้ำตาลสูง", above: 22.5 },
  { key: "salt_100g", note: "โซเดียม/เกลือสูง", above: 1.5 },
];

/**
 * ช่วงเลข E-number แบบมาตรฐาน (EU numbering system) — ไม่ได้เดาเอง เป็น convention สาธารณะ
 * ที่ใช้ทั่วไปในอุตสาหกรรมอาหาร ครอบคลุมกว้างพอที่จะไม่ต้องมีตาราง E-number ทีละตัว
 */
const ADDITIVE_CATEGORIES: { min: number; max: number; note: string }[] = [
  { min: 100, max: 199, note: "มีสีผสมอาหาร" },
  { min: 200, max: 299, note: "มีสารกันเสีย" },
  { min: 300, max: 399, note: "มีสารต้านอนุมูลอิสระ/สารควบคุมความเป็นกรด" },
  { min: 400, max: 499, note: "มีอิมัลซิไฟเออร์/สารเพิ่มความคงตัว" },
  { min: 500, max: 599, note: "มีสารควบคุมความเป็นกรด" },
  { min: 600, max: 699, note: "มีวัตถุปรุงแต่งรส" },
  { min: 900, max: 999, note: "มีสารให้ความหวาน/สารเคลือบผิว" },
];

export function buildKeyNotes(input: {
  nutriments?: Record<string, unknown> | null;
  additivesTags?: string[] | null;
}): string[] {
  const notes: string[] = [];

  // เฉพาะแถวที่มี nutriments จริง — ในทางปฏิบัติคือแถวจาก OFF เท่านั้น Gemini ไม่เคยให้ตัวเลข
  // โภชนาการมาเลย เทียบกับเกณฑ์ไม่ได้ก็อย่าเดา ปล่อยว่างไว้ดีกว่า
  if (input.nutriments) {
    for (const t of HIGH_THRESHOLDS_PER_100G) {
      const raw = input.nutriments[t.key];
      const value = typeof raw === "number" ? raw : Number(raw);
      if (Number.isFinite(value) && value > t.above) notes.push(t.note);
    }
  }

  const seenCategories = new Set<string>();
  for (const tag of input.additivesTags ?? []) {
    const num = parseInt(tag.replace(/^[a-z]{2}:e/i, ""), 10);
    if (!Number.isFinite(num)) continue;

    const category = ADDITIVE_CATEGORIES.find((c) => num >= c.min && num <= c.max);
    if (category && !seenCategories.has(category.note)) {
      seenCategories.add(category.note);
      notes.push(category.note);
    }
  }

  return notes;
}
