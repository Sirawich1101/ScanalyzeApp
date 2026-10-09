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
export type SummaryRatings = {
  nutriGrade?: unknown; greenGrade?: unknown; details?: { nova?: unknown };
};
/** Describe each supplied rating independently; never infer a missing score. */
export function summaryCopy(scores: SummaryRatings | undefined, th: boolean) {
  const grade = nutritionGrade(scores?.nutriGrade);
  const rawNova = scores?.details?.nova;
  const nova = typeof rawNova === "number" && Number.isInteger(rawNova) && rawNova >= 1 && rawNova <= 4 ? rawNova : null;
  const rawGreen = scores?.greenGrade;
  const green = typeof rawGreen === "string" && /^(a\+|[a-f])$/i.test(rawGreen) ? rawGreen.toUpperCase() : null;
  const lines: { key: "nutrition" | "processing" | "environment"; text: string }[] = [];
  if (grade) {
    const quality = (th ? { A: "ดีมาก", B: "ดี", C: "ปานกลาง", D: "ต่ำ", E: "ต่ำมาก" }
      : { A: "Very good", B: "Good", C: "Moderate", D: "Low", E: "Very low" })[grade as "A" | "B" | "C" | "D" | "E"];
    lines.push({ key: "nutrition", text: th ? `คุณภาพโภชนาการระดับ${quality}` : `${quality} nutritional quality` });
  }
  if (nova) {
    const processing = th ? ["", "อาหารไม่แปรรูปหรือแปรรูปน้อย", "ส่วนประกอบอาหารผ่านการแปรรูป", "อาหารผ่านการแปรรูป", "อาหารผ่านการแปรรูปขั้นสูง"]
      : ["", "Unprocessed or minimally processed", "Processed culinary ingredient", "Processed food", "Ultra-processed food"];
    lines.push({ key: "processing", text: processing[nova] });
  }
  if (green) {
    const impact = (th ? { "A+": "ต่ำมาก", A: "ต่ำ", B: "ค่อนข้างต่ำ", C: "ปานกลาง", D: "ค่อนข้างสูง", E: "สูง", F: "สูงมาก" }
      : { "A+": "Very low", A: "Low", B: "Fairly low", C: "Moderate", D: "Fairly high", E: "High", F: "Very high" })[green as "A+" | "A" | "B" | "C" | "D" | "E" | "F"];
    lines.push({ key: "environment", text: th ? `ผลกระทบต่อสิ่งแวดล้อม${impact}` : `${impact} environmental impact` });
  }
  const favorableAndUpf = !!grade && "AB".includes(grade) && nova === 4;
  const nutrition = grade ? (th ? `Nutri-Score ${grade} ใช้เปรียบเทียบคุณภาพโภชนาการของอาหารประเภทใกล้เคียง ไม่ใช่ปริมาณที่คุณกิน`
    : `Nutri-Score ${grade} compares nutritional quality within similar foods, not the amount you eat.`) : null;
  const processing = nova === 4 ? (th ? "แปรรูปขั้นสูง (NOVA 4)" : "Ultra-processed (NOVA 4)")
    : nova === 3 ? (th ? "อาหารแปรรูป (NOVA 3)" : "Processed food (NOVA 3)")
    : nova === 2 ? (th ? "ส่วนประกอบอาหารแปรรูป (NOVA 2)" : "Processed culinary ingredient (NOVA 2)")
    : nova === 1 ? (th ? "แปรรูปน้อยหรือไม่แปรรูป (NOVA 1)" : "Minimally processed or unprocessed (NOVA 1)")
    : null;
  const environment = green ? (th ? `สิ่งแวดล้อม: Green-Score ${green} · ไม่ใช่คะแนนสุขภาพ` : `Environment: Green-Score ${green} · not a health rating`)
    : null;
  const balance = favorableAndUpf ? (th ? "NOVA 4 ไม่ได้แปลว่าไม่มีคุณค่าทางโภชนาการ และคะแนน A/B ก็ไม่ได้ลบเรื่องการแปรรูป ควรดูปริมาณและอาหารโดยรวมประกอบ"
    : "NOVA 4 does not erase nutritional value, and A/B does not erase processing. Consider portion size and your overall eating pattern.") : null;
  return { lines, empty: th ? "ยังไม่มีข้อมูลคะแนนของสินค้านี้" : "No rating data for this product yet.", nutrition, processing, environment, balance };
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
