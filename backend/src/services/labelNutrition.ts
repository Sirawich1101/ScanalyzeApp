/** Only explicit label figures with a readable mass/volume basis are usable. */
export interface LabelNutrition {
  quantity: number;
  unit: "g" | "ml";
  confidence: "high" | "medium";
  nutrients: Record<string, number | null>;
  per100Nutrients: Record<string, number | null>;
}
export const LABEL_NUTRIENT_KEYS = ["energy-kcal_100g", "proteins_100g", "carbohydrates_100g", "fat_100g", "fiber_100g", "sugars_100g", "saturated-fat_100g", "salt_100g"] as const;

export function parseLabelNutrition(raw: unknown): LabelNutrition | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const n = raw as Record<string, any>;
  if (typeof n.quantity !== "number" || !Number.isFinite(n.quantity) || n.quantity <= 0 || n.quantity > 10000 ||
    !["g", "ml"].includes(n.unit) || !["high", "medium"].includes(n.confidence) ||
    !n.nutrients || typeof n.nutrients !== "object" || Array.isArray(n.nutrients)) return null;
  const nutrients: Record<string, number | null> = {};
  const per100Nutrients: Record<string, number | null> = {};
  for (const key of LABEL_NUTRIENT_KEYS) {
    const value = n.nutrients[key];
    // Reject impossible/ambiguous values, never turn a blank into a zero.
    const max = key === "energy-kcal_100g" ? 1000 : 100;
    const normalized = typeof value === "number" && Number.isFinite(value) && value >= 0 ? value * 100 / n.quantity : null;
    if (normalized !== null && normalized > max) return null;
    nutrients[key] = normalized === null ? null : value;
    per100Nutrients[key] = normalized;
  }
  if (!Object.values(nutrients).some(v => v !== null)) return null;
  return { quantity: n.quantity, unit: n.unit, confidence: n.confidence, nutrients, per100Nutrients };
}
