import type { Language } from "./i18n";
import type { TranslationKey } from "./i18n/translations";

/**
 * ตัวย่อหน่วยที่อ่านง่ายกว่าของ Open Food Facts เอง (ตัวพิมพ์เล็กเสมอ "ml"/"g"/"kg"/"l") — ไม่รู้จัก
 * หน่วยไหนก็ส่งค่าดิบกลับไปตรงๆ ไม่ใช่ซ่อนไว้ (ดีกว่าโชว์อะไรผิดๆ แบบมั่นใจผิด)
 */
const UNIT_LABELS: Record<string, { en: string; th: string }> = {
  ml: { en: "mL", th: "มล." },
  l: { en: "L", th: "ล." },
  g: { en: "g", th: "ก." },
  kg: { en: "kg", th: "กก." },
};

function formatUnit(unit: string, language: Language): string {
  const known = UNIT_LABELS[unit.toLowerCase()];
  return known ? known[language] : unit;
}

export interface NutritionBasisFields {
  nutritionBasis: "per_100g" | "package" | "serving";
  basisQuantity: number | null;
  basisQuantityUnit: string | null;
}

/**
 * ป้ายกำกับฐานของ "เอนทรีนี้โดยเฉพาะ" — ต้องติดไปกับตัวเลขเสมอ (ดู PROMPT ที่แก้ "โปรตีน 33 บนขวด
 * แต่ Meal Log บอก 9.7") ไม่มี interpolation ในระบบ i18n นี้ (t(key) คืน string ตรงๆ ไม่รับ
 * พารามิเตอร์ เหมือน relativeTime.ts) จึงต่อคำนำหน้า+ตัวเลข+หน่วยเอาเองแทนที่จะยัดทั้งประโยคเป็น
 * key เดียว (ทำไม่ได้จริงเพราะขนาดบรรจุภัณฑ์ไม่คงที่ต่อสินค้า)
 */
export function formatNutritionBasisLabel(
  entry: NutritionBasisFields,
  t: (key: TranslationKey) => string,
  language: Language
): string {
  if (entry.nutritionBasis === "serving" && entry.basisQuantity != null && entry.basisQuantityUnit) {
    return `${language === "th" ? "ต่อหน่วยบริโภค" : "per serving"} (${entry.basisQuantity} ${formatUnit(entry.basisQuantityUnit, language)})`;
  }
  if (entry.nutritionBasis === "package" && entry.basisQuantity != null && entry.basisQuantityUnit) {
    const unit = formatUnit(entry.basisQuantityUnit, language);
    return `${t("perPackageLabel")} (${entry.basisQuantity} ${unit})`;
  }
  return t("per100gLabel");
}
