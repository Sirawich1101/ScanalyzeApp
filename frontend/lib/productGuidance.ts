import type { MealLogEntry, ScanResponse, AnalysisResult } from "./types";
import type { ProductScoreData } from "./api";

// Released guidance is on by default; an explicit false keeps the legacy view.
export const productGuidanceEnabled = process.env.EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED !== "false";
export const guidancePreviewEnabled = productGuidanceEnabled && process.env.EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED === "true";
/** Cached web images can fire onLoad again; duplicate events must not rerender. */
export function rememberImage(previous: string[], barcode: string): string[] {
  return previous.includes(barcode) ? previous : [...previous, barcode];
}
export type ProductAlternative = {
  barcode: string; name: string; brand: string | null; imageUrl: string;
  nutriGrade: string; nutriVersion: string; nova: number | null; greenGrade: string | null;
  allergens: string[]; allergenDataKnown: boolean; sameMarket: boolean;
};
export type ProductGuidanceData = {
  scores: ProductScoreData;
  category: { tag: string; en: string; th: string } | null;
  status: "ready" | "no_better_match" | "unsupported_category" | "unknown_score" | "unavailable";
  alternatives: ProductAlternative[];
  checkedAt: string;
};
export function nutritionGrade(value: unknown): string | null {
  return typeof value === "string" && /^[a-e]$/i.test(value) ? value.toUpperCase() : null;
}
export function dailyNutritionContext(entries: Pick<MealLogEntry, "nutriScore">[]) {
  const grades = entries.map(entry => nutritionGrade(entry.nutriScore));
  return { lessFavorable: grades.filter(grade => grade === "D" || grade === "E").length,
    known: grades.filter(Boolean).length, unknown: grades.filter(grade => !grade).length, total: entries.length };
}
export type DailyNutritionContext = ReturnType<typeof dailyNutritionContext>;
export function filterForAllergies(alternatives: ProductAlternative[], allergens: string[] | null): ProductAlternative[] {
  if (!allergens?.length) return alternatives;
  const user = new Set(allergens.map(value => value.trim().toLowerCase()));
  return alternatives.filter(p => p.allergenDataKnown && !p.allergens.some(value => user.has(value.trim().toLowerCase())));
}
export function summaryCopy(scores: ProductScoreData | undefined, th: boolean) {
  const grade = nutritionGrade(scores?.nutriGrade);
  const nova = scores?.details?.nova;
  const favorableAndUpf = !!grade && "AB".includes(grade) && nova === 4;
  const headline = favorableAndUpf ? (th ? "โภชนาการดี · แปรรูปสูง" : "Good nutrition · ultra-processed")
    : !grade ? (th ? "ยังไม่มีคะแนนโภชนาการ" : "Nutrition rating unavailable")
    : "AB".includes(grade) ? (th ? "คะแนนโภชนาการดี" : "Favorable nutrition rating")
    : grade === "C" ? (th ? "โภชนาการระดับกลาง" : "Middle nutrition rating")
    : (th ? "ลองเทียบตัวเลือกอื่น" : "Compare another option");
  const brief = !grade ? (th ? "ข้อมูลยังไม่ครบ ดูฉลากประกอบ" : "Incomplete data. Check the label.")
    : favorableAndUpf ? (th ? "ดูปริมาณและอาหารโดยรวมประกอบ" : "Consider portions and your overall diet.")
    : "AB".includes(grade) ? (th ? "เลือกปริมาณให้เหมาะกับคุณ" : "Choose a portion that works for you.")
    : (th ? "เปรียบเทียบกับอาหารประเภทเดียวกัน" : "Compare within the same food category.");
  const nutrition = !grade ? (th ? "ข้อมูลไม่พอที่จะประเมินคุณภาพโภชนาการ ไม่ได้แปลว่าสินค้านี้ดีหรือไม่ดี" : "There is not enough rating data. This does not mean the product is good or bad.")
    : th ? `Nutri-Score ${grade} ใช้เปรียบเทียบคุณภาพโภชนาการของอาหารประเภทใกล้เคียง ไม่ใช่ปริมาณที่คุณกิน`
    : `Nutri-Score ${grade} compares nutritional quality within similar foods, not the amount you eat.`;
  const processing = nova === 4 ? (th ? "แปรรูปขั้นสูง (NOVA 4)" : "Ultra-processed (NOVA 4)")
    : nova === 3 ? (th ? "อาหารแปรรูป (NOVA 3)" : "Processed food (NOVA 3)")
    : nova === 2 ? (th ? "ส่วนประกอบอาหารแปรรูป (NOVA 2)" : "Processed culinary ingredient (NOVA 2)")
    : nova === 1 ? (th ? "แปรรูปน้อยหรือไม่แปรรูป (NOVA 1)" : "Minimally processed or unprocessed (NOVA 1)")
    : (th ? "ไม่มีข้อมูลการแปรรูป" : "Processing data unavailable");
  const green = scores?.greenGrade;
  const environment = green ? (th ? `สิ่งแวดล้อม: Green-Score ${green} · ไม่ใช่คะแนนสุขภาพ` : `Environment: Green-Score ${green} · not a health rating`)
    : (th ? "ไม่มีคะแนนสิ่งแวดล้อม" : "Environmental rating unavailable");
  const balance = favorableAndUpf ? (th ? "NOVA 4 ไม่ได้แปลว่าไม่มีคุณค่าทางโภชนาการ และคะแนน A/B ก็ไม่ได้ลบเรื่องการแปรรูป ควรดูปริมาณและอาหารโดยรวมประกอบ"
    : "NOVA 4 does not erase nutritional value, and A/B does not erase processing. Consider portion size and your overall eating pattern.") : null;
  return { headline, brief, nutrition, processing, environment, balance };
}
/** Opening a suggestion uses a fresh scan response, including allergy checks. */
export function alternativeAnalysis(res: ScanResponse): AnalysisResult | null {
  if (!res.found || !res.product) return null;
  const p = res.product;
  return { barcode: p.barcode, name: p.name, brand: p.brand ?? null, imageUrl: p.imageUrl,
    ingredients: p.ingredients, ingredientsEn: res.ingredientsEn ?? [], ingredientsTh: res.ingredientsTh ?? [],
    novaGroup: p.novaGroup, trafficLight: p.trafficLight, nutriscoreGrade: p.nutriscoreGrade ?? null,
    allergensInProduct: p.allergensInProduct, allergensVerified: p.allergensVerified,
    allergenCheckStatus: res.allergenCheckStatus ?? "not_logged_in", myAllergenMatches: res.myAllergenMatches ?? null,
    upfExplainerEn: res.upfExplainerEn ?? "", upfExplainerTh: res.upfExplainerTh ?? "",
    keyNotes: res.keyNotes ?? [], nutrimentsAvailable: res.nutrimentsAvailable ?? false };
}
