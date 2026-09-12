import { NovaGroup } from "../types";

/**
 * upfExplainer / keyNotes
 *
 * upfExplainer:
 *   - มี novaReason อยู่แล้ว (มาจาก Gemini ตรงๆ ตอนวิเคราะห์รูปสด) -> ใช้ตรงๆ ไม่สร้างซ้ำ
 *     เพราะ geminiPrompt.ts's OUTPUT_FORMAT บังคับให้ Gemini อธิบายเหตุผลของ NOVA มาอยู่แล้ว
 *     (ถ้าเป็น NOVA 4 ต้องระบุตัวบ่งชี้ที่เจอด้วย) นี่แหละคือ explainer อยู่แล้ว
 *   - ไม่มี novaReason (แถวจาก OFF — ไม่เคยผ่าน Gemini เลย) -> เติมจาก template ตาม nova_group
 *     ผสมกับ additives_tags จริงของสินค้านั้น
 *
 * ⚠️ ทั้งสองเส้นทางต้องเป็น "สองภาษา" เสมอ (พบบั๊กจริงบนอุปกรณ์: แอปตั้งเป็นอังกฤษ หัวข้อ/ป้ายการ์ด
 * เป็นอังกฤษหมด แต่ตัวข้อความอธิบายเป็นภาษาไทยล้วน — เพราะฟิลด์นี้เดิมเป็น string เดียว มาจาก
 * template ภาษาไทยตายตัว หรือจาก Gemini ที่ตอบเป็นไทยเสมอเพราะทั้ง prompt เป็นไทย) ส่งทั้งสองภาษา
 * กลับไปเสมอ ให้ frontend เลือกภาษาที่ตรงกับที่ผู้ใช้ตั้งไว้ ณ เวลา render (เหตุผลเดียวกับที่
 * productLookup.ts's brand ส่งดิบสองภาษาแล้วให้ frontend เลือกเอง — ค่าที่ backend เลือกทิ้งไปแล้ว
 * ตอน fetch ไม่มีทางเปลี่ยนสดตอนผู้ใช้สลับภาษาได้)
 *
 * keyNotes: คำนวณได้เฉพาะตอนมี nutriments จริง (ในทางปฏิบัติคือแถวจาก OFF เท่านั้น — Gemini ไม่เคย
 * ให้ตัวเลขโภชนาการมาเลย ดู geminiPrompt.ts's OUTPUT_FORMAT) เทียบกับเกณฑ์ที่วัดได้จริงเท่านั้น
 * ไม่เดาโภชนาการที่ไม่มีข้อมูล — คืนเป็น "รหัส" (translation key) ไม่ใช่ข้อความไทยสำเร็จรูป เพราะเป็น
 * ชุดคำศัพท์ปิด (fixed vocabulary) ไม่กี่แบบ ตรงกับที่ frontend/lib/i18n/translations.ts จัดการ
 * ข้อความ UI คงที่อื่นๆ ~60 จุดอยู่แล้วอยู่แล้ว (ต่างจาก upfExplainer ที่เป็นร้อยแก้วอิสระ โดยเฉพาะจาก
 * Gemini ที่ผูกกับส่วนผสมจริงของสินค้านั้นๆ แปลด้วยรหัสคงที่ไม่ได้)
 */

export interface BilingualText {
  en: string;
  th: string;
}

const NOVA_TEMPLATES_TH: Record<NovaGroup, string> = {
  1: "สินค้านี้จัดอยู่ใน NOVA 1 (อาหารไม่แปรรูปหรือแปรรูปน้อยมาก) ผ่านกระบวนการขั้นพื้นฐานเท่านั้น เช่น ล้าง ตัดแต่ง แช่แข็ง หรือพาสเจอไรซ์ โดยไม่มีการเติมน้ำตาล เกลือ น้ำมัน หรือวัตถุเจือปนอาหาร",
  2: "สินค้านี้จัดอยู่ใน NOVA 2 (วัตถุดิบปรุงอาหาร) เป็นวัตถุดิบที่สกัดจากธรรมชาติเพื่อใช้ปรุงอาหาร เช่น น้ำมัน เนย น้ำตาล หรือเกลือ ไม่ได้ออกแบบมาให้กินเดี่ยวๆ",
  3: "สินค้านี้จัดอยู่ใน NOVA 3 (อาหารแปรรูป) เกิดจากการนำอาหารพื้นฐานมาเติมน้ำตาล เกลือ หรือน้ำมันเพื่อถนอมอาหารหรือเพิ่มรสชาติ ส่วนผสมมักไม่เกิน 2-3 อย่าง",
  4: "สินค้านี้จัดอยู่ใน NOVA 4 (อาหารแปรรูปขั้นสูง) มีส่วนผสมที่ไม่มีใครใช้ทำอาหารที่บ้าน เช่น วัตถุปรุงแต่งรส สารกันเสีย หรืออิมัลซิไฟเออร์ ซึ่งเป็นตัวบ่งชี้ของกระบวนการแปรรูปขั้นสูง",
};

const NOVA_TEMPLATES_EN: Record<NovaGroup, string> = {
  1: "This product is NOVA 1 (unprocessed or minimally processed food) — only basic processes like washing, cutting, freezing, or pasteurizing, with no added sugar, salt, oil, or food additives.",
  2: "This product is NOVA 2 (processed culinary ingredient) — a substance extracted from nature for cooking, such as oil, butter, sugar, or salt, not meant to be eaten on its own.",
  3: "This product is NOVA 3 (processed food) — a basic food with sugar, salt, or oil added to preserve it or improve flavor, usually with no more than 2-3 ingredients.",
  4: "This product is NOVA 4 (ultra-processed food) — it contains ingredients no one would use to cook at home, such as flavoring agents, preservatives, or emulsifiers, which are markers of advanced industrial processing.",
};

/** "en:e322", "en:e150c" -> "E322", "E150C" — ตัด prefix ภาษาแบบเดียวกับ normalizeAllergenTags */
function formatAdditiveCodes(tags?: string[] | null): string | null {
  if (!tags || tags.length === 0) return null;
  const codes = tags.map((t) => t.replace(/^[a-z]{2}:/i, "").toUpperCase()).filter(Boolean);
  return codes.length ? codes.join(", ") : null;
}

export function buildUpfExplainer(input: {
  novaGroup: NovaGroup | null;
  /** ต้องมีทั้งสองภาษาถึงจะใช้ — ถ้า Gemini เผลอให้มาแค่ภาษาเดียว (ว่างอีกภาษา) ตกไปใช้ template
   * ทั้งคู่แทนที่จะผสมภาษาจริงกับ template อีกภาษาในคำตอบเดียวกัน */
  novaReason?: BilingualText | null;
  additivesTags?: string[] | null;
}): BilingualText {
  if (input.novaGroup === null) return { en: "NOVA classification is unavailable.", th: "ยังไม่มีข้อมูลระดับการแปรรูป NOVA" };
  if (input.novaReason && input.novaReason.en && input.novaReason.th) {
    return input.novaReason;
  }

  const additives = formatAdditiveCodes(input.additivesTags);
  const templateTh = NOVA_TEMPLATES_TH[input.novaGroup];
  const templateEn = NOVA_TEMPLATES_EN[input.novaGroup];

  return {
    th: additives ? `${templateTh} พบวัตถุเจือปนอาหารในรายการส่วนผสม: ${additives}` : templateTh,
    en: additives ? `${templateEn} Contains food additives in the ingredient list: ${additives}` : templateEn,
  };
}

/**
 * เกณฑ์ "สูง" ต่อ 100g — ใช้ threshold แบบ UK FSA front-of-pack traffic light labelling ตรงๆ
 * (ไม่ได้กะประมาณเอง) อ้างอิง:
 *   https://www.abdn.ac.uk/media/site/rowett/documents/Traffic_light_guide.pdf
 *   https://www.heartuk.org.uk/downloads/cholesterol-smart/cs-traffic-light-labelling-colour-dec2024.pdf
 * ชื่อ key ตรงกับที่ OFF ใช้จริงใน nutriments (ยืนยันจาก API จริง — "saturated-fat_100g" มีขีดกลาง
 * ไม่ใช่ขีดล่างเหมือน field อื่น)
 *
 * `code` คือ TranslationKey ฝั่ง frontend (frontend/lib/i18n/translations.ts) — เปลี่ยนที่นี่ต้อง
 * เปลี่ยนคู่กันทั้งสองฝั่ง ไม่งั้น frontend จะ t() รหัสที่ไม่มีจริงแล้วได้ key ดิบๆ กลับมาแสดงแทน
 */
const HIGH_THRESHOLDS_PER_100G: { key: string; code: string; above: number }[] = [
  { key: "fat_100g", code: "keyNoteHighFat", above: 17.5 },
  { key: "saturated-fat_100g", code: "keyNoteHighSaturatedFat", above: 5 },
  { key: "sugars_100g", code: "keyNoteHighSugar", above: 22.5 },
  { key: "salt_100g", code: "keyNoteHighSodium", above: 1.5 },
];

/**
 * ช่วงเลข E-number แบบมาตรฐาน (EU numbering system) — ไม่ได้เดาเอง เป็น convention สาธารณะ
 * ที่ใช้ทั่วไปในอุตสาหกรรมอาหาร ครอบคลุมกว้างพอที่จะไม่ต้องมีตาราง E-number ทีละตัว
 */
const ADDITIVE_CATEGORIES: { min: number; max: number; code: string }[] = [
  { min: 100, max: 199, code: "keyNoteAdditiveColorant" },
  { min: 200, max: 299, code: "keyNoteAdditivePreservative" },
  { min: 300, max: 399, code: "keyNoteAdditiveAntioxidant" },
  { min: 400, max: 499, code: "keyNoteAdditiveEmulsifier" },
  { min: 500, max: 599, code: "keyNoteAdditiveAcidityRegulator" },
  { min: 600, max: 699, code: "keyNoteAdditiveFlavorEnhancer" },
  { min: 900, max: 999, code: "keyNoteAdditiveSweetenerOrGlaze" },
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
      if (Number.isFinite(value) && value > t.above) notes.push(t.code);
    }
  }

  const seenCategories = new Set<string>();
  for (const tag of input.additivesTags ?? []) {
    const num = parseInt(tag.replace(/^[a-z]{2}:e/i, ""), 10);
    if (!Number.isFinite(num)) continue;

    const category = ADDITIVE_CATEGORIES.find((c) => num >= c.min && num <= c.max);
    if (category && !seenCategories.has(category.code)) {
      seenCategories.add(category.code);
      notes.push(category.code);
    }
  }

  return notes;
}
