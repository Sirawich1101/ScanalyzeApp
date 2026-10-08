/**
 * Prompt สำหรับให้ Gemini อ่านฉลากอาหารไทย → สกัดส่วนผสม → จัด NOVA group → หาสารก่อภูมิแพ้
 *
 * ทำไมชั้นนี้สำคัญกว่าที่แผนเดิมคิด:
 * วัดจริงแล้วสินค้าไทยใน Open Food Facts มีแค่ ~24% ที่ได้ NOVA group ใช้งานได้
 * และมีแค่ ~25% ที่ระบุสารก่อภูมิแพ้ไว้ → Gemini คือทางหลัก ไม่ใช่ตัวสำรอง
 * (ดู docs/PROJECT_STATE.md หัวข้อ 5)
 *
 * ⚠️ เกณฑ์ NOVA ด้านล่างเป็นเกณฑ์มาตรฐานสากล (Monteiro et al.) ใช้ไปก่อนได้
 * เมื่อทีมสรุปเกณฑ์ UPF Score ของงานวิจัยแล้ว ให้แก้เฉพาะค่าคงที่ UPF_CRITERIA
 * ไม่ต้องแก้ส่วนอื่นของ prompt (master plan 3.3)
 */

/** เกณฑ์จัดกลุ่ม NOVA — จุดเดียวที่ต้องแก้เมื่อได้เกณฑ์ของทีม */
const UPF_CRITERIA = `
NOVA 1 = อาหารไม่แปรรูปหรือแปรรูปน้อยมาก
  ผัก ผลไม้ เนื้อสัตว์ ไข่ นมสด ข้าว ธัญพืช ที่ผ่านแค่การล้าง ตัดแต่ง แช่แข็ง ต้ม พาสเจอไรซ์
  ไม่มีการเติมน้ำตาล เกลือ น้ำมัน หรือวัตถุเจือปนใดๆ

NOVA 2 = วัตถุดิบปรุงอาหาร
  น้ำมันพืช เนย น้ำตาล เกลือ น้ำส้มสายชู ที่สกัดจากธรรมชาติเพื่อใช้ปรุงอาหาร (ไม่กินเดี่ยวๆ)

NOVA 3 = อาหารแปรรูป
  เอา NOVA 1 มาเติมน้ำตาล/เกลือ/น้ำมัน (NOVA 2) เพื่อถนอมอาหารหรือเพิ่มรส
  เช่น ผักดอง ปลากระป๋อง ชีส ขนมปังธรรมดา ถั่วอบเกลือ
  ส่วนผสมมักไม่เกิน 2-3 อย่าง และเป็นของที่มีในครัวบ้าน

NOVA 4 = อาหารแปรรูปขั้นสูง (Ultra-processed)
  มี "ตัวบ่งชี้" อย่างน้อย 1 อย่างที่ไม่มีใครใช้ทำอาหารที่บ้าน:
  - วัตถุปรุงแต่งรส / ผงชูรส / โมโนโซเดียมกลูตาเมต / ไดโซเดียมไอโนซิเนต / ไรโบนิวคลีโอไทด์
  - สารแต่งกลิ่น / แต่งกลิ่นเลียนธรรมชาติ / กลิ่นสังเคราะห์
  - สี / สีผสมอาหาร / สีสังเคราะห์
  - วัตถุกันเสีย / สารกันบูด / สารกันหืน
  - อิมัลซิไฟเออร์ / สารทำให้คงตัว / สารให้ความข้นเหนียว / สารควบคุมความเป็นกรด
  - สารให้ความหวานแทนน้ำตาล (แอสปาร์แตม ซูคราโลส อะเซซัลเฟม)
  - น้ำมันเติมไฮโดรเจน / ไขมันทรานส์
  - โปรตีนสกัด / เวย์โปรตีนไอโซเลต / กลูเตนสกัด / น้ำเชื่อมฟรุกโตสสูง / มอลโตเด็กซ์ทริน
  - เลขวัตถุเจือปนอาหาร INS หรือ E ใดๆ (เช่น INS621, INS150c, E260)
`.trim();

const OUTPUT_FORMAT = `
ตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่น ห้ามใส่ \`\`\` ครอบ:
{
  "ingredients": string[],          // ส่วนผสมแต่ละอย่าง แยกเป็นรายการ ตามที่เขียนบนฉลาก
  "novaGroup": 1 | 2 | 3 | 4 | null, // null ถ้าอ่านส่วนผสมไม่ครบ ห้ามเดาจากชื่อหรือโภชนาการ
  "novaReasonTh": string,           // อธิบายสั้นๆ เป็นภาษาไทยว่าตัดสินจากอะไร ถ้าเป็น NOVA 4 ต้องระบุตัวบ่งชี้ที่เจอ
  "novaReasonEn": string,           // แปล novaReasonTh เป็นภาษาอังกฤษ ความหมายเดียวกันเป๊ะ — แอปนี้เป็นแอปสองภาษา (ไทย/อังกฤษ) ห้ามตอบเป็นภาษาไทยแม้ข้อความอื่นในคำสั่งนี้จะเป็นภาษาไทยทั้งหมดก็ตาม
  "allergensInProduct": string[],   // ชื่อภาษาไทย เช่น ["กลูเตน","นม","ไข่","ถั่วเหลือง","ถั่วลิสง","งา","ปลา","กุ้ง","หอย","ซัลไฟต์"]
  "confidence": "high" | "medium" | "low",
  "rawText": string,                // ข้อความบนฉลากที่อ่านได้ ตามต้นฉบับ
  "productName": string | null,     // ชื่อที่อ่านได้จริง ไม่ใช่ข้อความส่วนผสม ไม่เดาจากบรรจุภัณฑ์
  "brand": string | null,
  "nutrition": null | {
    "quantity": number,            // ฐานตัวเลขบนฉลาก เช่น ต่อ 100 ml หรือหนึ่งหน่วย 250 ml
    "unit": "g" | "ml",           // ต้องอ่านหน่วยได้ ห้ามแปลง g เป็น ml หรือเดาความหนาแน่น
    "confidence": "high" | "medium" | "low",
    "nutrients": {                 // คีย์อ้างอิงแบบ OFF แต่ค่าคือปริมาณต่อ quantity ด้านบน
      "energy-kcal_100g": number | null, "proteins_100g": number | null,
      "carbohydrates_100g": number | null, "fat_100g": number | null,
      "fiber_100g": number | null, "sugars_100g": number | null,
      "saturated-fat_100g": number | null, "salt_100g": number | null
    }
  }
}
อ่านได้ทั้งไทย อังกฤษ จีน และภาษาอื่นบนฉลาก ไม่ต้องแปลชื่อสินค้า
อ่านตัวเลขจากตารางโภชนาการเท่านั้น ไม่ประมาณจากส่วนผสม/ภาพ/ความรู้ทั่วไป
เลือกคอลัมน์เดียวพร้อมฐานปริมาณที่ชัดเจน ไม่ใช้ %NRV หรือ %DV เป็นปริมาณ
พลังงานใช้ kcal; ถ้ามีเฉพาะ kJ ให้หาร 4.184 ไม่ถือว่า kJ คือ kcal
สารอาหารใช้กรัม; mg ต้องหาร 1000 เกลือไม่ใช่โซเดียม ถ้ามีแค่โซเดียมให้ salt เป็น null
ค่าที่ไม่เห็น/ไม่ชัดเป็น null ไม่ใช่ 0; ไม่เห็นฐาน/หน่วย/ตารางให้ nutrition เป็น null
ไม่มีส่วนผสมแต่เห็นโภชนาการให้ ingredients=[] และ novaGroup=null
`.trim();

const ALLERGEN_RULES = `
กฎการหาสารก่อภูมิแพ้ (สำคัญมาก เพราะมีคนแพ้อาหารใช้แอปนี้):
- อ่านทั้งรายการส่วนผสม และข้อความเตือนแบบ "ข้อมูลสำหรับผู้แพ้อาหาร" / "อาจมี..." / "ผลิตในโรงงานที่..."
- ตีความส่วนผสมที่ "มี" สารก่อภูมิแพ้ด้วย ไม่ใช่แค่ที่เขียนตรงๆ เช่น
  ซอสถั่วเหลือง/เต้าเจี้ยว/มิโสะ → ถั่วเหลือง | แป้งสาลี/เส้นบะหมี่/ขนมปัง → กลูเตน
  เวย์/เคซีน/นมผง/เนย → นม | ไข่ขาว/ไข่แดง/มายองเนส → ไข่ | น้ำปลา → ปลา | กะปิ → กุ้ง
- ถ้าอ่านฉลากไม่ชัดหรือไม่แน่ใจ ให้ใส่ confidence เป็น "low" — **ห้ามเดาว่าไม่มี**
- การตอบว่าไม่มีสารก่อภูมิแพ้ทั้งที่จริงมี เป็นความผิดพลาดที่ร้ายแรงที่สุด
`.trim();

/** prompt สำหรับอ่านจาก "รูปถ่ายฉลาก" */
export function buildImagePrompt(): string {
  return `คุณคือผู้เชี่ยวชาญด้านฉลากโภชนาการอาหารไทย
อ่านภาพฉลากอาหารนี้ (ข้อความส่วนใหญ่เป็นภาษาไทย) แล้ววิเคราะห์ตามเกณฑ์ด้านล่าง

${UPF_CRITERIA}

${ALLERGEN_RULES}

${OUTPUT_FORMAT}`;
}

/**
 * prompt สำหรับอ่านจาก "ข้อความส่วนผสม" ที่มีอยู่แล้ว
 *
 * ใช้กับกรณีที่ Open Food Facts มี ingredients_text_th แต่ไม่ได้แยก allergens_tags ไว้
 * (เจอบ่อยมาก ~75% ของสินค้าไทย) → ผู้ใช้ได้คำตอบทันทีจากการสแกนบาร์โค้ด ไม่ต้องถ่ายรูป
 */
export function buildTextPrompt(ingredientsText: string): string {
  return `คุณคือผู้เชี่ยวชาญด้านฉลากโภชนาการอาหารไทย
วิเคราะห์รายการส่วนผสมต่อไปนี้ตามเกณฑ์ด้านล่าง

รายการส่วนผสม:
"""
${ingredientsText}
"""

${UPF_CRITERIA}

${ALLERGEN_RULES}

${OUTPUT_FORMAT}`;
}

import { parseLabelNutrition, type LabelNutrition } from "./labelNutrition";

export interface GeminiLabelResult {
  ingredients: string[];
  novaGroup: 1 | 2 | 3 | 4 | null;
  novaReasonTh: string;
  novaReasonEn: string;
  allergensInProduct: string[];
  confidence: "high" | "medium" | "low";
  rawText: string;
  productName: string | null;
  brand: string | null;
  nutrition: LabelNutrition | null;
}

/**
 * แกะ JSON จากคำตอบของ Gemini
 * บางครั้งมันครอบด้วย ```json ทั้งที่สั่งห้ามไว้ จึงต้องเผื่อไว้
 */
export function parseGeminiResponse(text: string): GeminiLabelResult {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const parsed = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid AI response");
  for (const field of ["ingredients", "allergensInProduct"]) {
    if (!Array.isArray(parsed[field]) || parsed[field].some((item: unknown) => typeof item !== "string" || !item.trim())) {
      throw new Error(`Invalid AI field: ${field}`);
    }
  }
  const nutrition = parseLabelNutrition(parsed.nutrition);
  if (typeof parsed.rawText !== "string" || !parsed.rawText.trim() || (!parsed.ingredients.length && !nutrition)) {
    throw new Error("Label text is incomplete");
  }
  for (const field of ["novaReasonTh", "novaReasonEn"]) {
    if (parsed[field] != null && typeof parsed[field] !== "string") throw new Error(`Invalid AI field: ${field}`);
  }

  const nova = parsed.novaGroup === null ? null : Number(parsed.novaGroup);
  if (nova !== null && ![1, 2, 3, 4].includes(nova)) {
    throw new Error(`novaGroup ไม่ถูกต้อง: ${parsed.novaGroup}`);
  }

  return {
    ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
    novaGroup: parsed.ingredients.length ? nova as 1 | 2 | 3 | 4 | null : null,
    novaReasonTh: parsed.novaReasonTh ?? "",
    novaReasonEn: parsed.novaReasonEn ?? "",
    allergensInProduct: Array.isArray(parsed.allergensInProduct) ? parsed.allergensInProduct : [],
    confidence: ["high", "medium", "low"].includes(parsed.confidence) ? parsed.confidence : "low",
    rawText: parsed.rawText ?? "",
    productName: typeof parsed.productName === "string" && parsed.productName.trim() ? parsed.productName.trim().slice(0, 160) : null,
    brand: typeof parsed.brand === "string" && parsed.brand.trim() ? parsed.brand.trim().slice(0, 100) : null,
    nutrition,
  };
}
