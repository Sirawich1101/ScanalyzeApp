/**
 * Shared Nutri-Score grade parsing — used by product-analysis.tsx and meal-log.tsx so the
 * null-handling discipline (undefined/lowercase/unrecognized value → null, meaning "no badge",
 * never a guessed letter) lives in exactly one place instead of being re-implemented per screen.
 */
export type NutriGrade = "A" | "B" | "C" | "D" | "E";
export const NUTRI_GRADES: readonly NutriGrade[] = ["A", "B", "C", "D", "E"];

/** OFF/DB store grades lowercase ('a'-'e') — ScoreBadge's scoreColors.nutri keys are uppercase.
 * Also handles "unknown"/"not-applicable" (real OFF values, confirmed live) and the case where
 * the field is missing entirely — all fall through to null, meaning "no badge", never a guessed
 * letter. */
export function toNutriGrade(raw: string | null | undefined): NutriGrade | null {
  if (!raw) return null;
  const upper = raw.toUpperCase();
  return (NUTRI_GRADES as readonly string[]).includes(upper) ? (upper as NutriGrade) : null;
}
