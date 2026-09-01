/**
 * Backend's fallbackName() (productLookup.ts, shared by /api/scan, /api/analyze-label, and
 * /api/meal-log) can return the brand string itself when a product has no name_th/name_en at
 * all. Showing brand again underneath a name built THIS way just repeats the exact text the user
 * already read as the title (real case: a Nestlé water bottle with no name_th/name_en, title
 * "Nestlé, เนสเล่" / subtitle "Nestlé, เนสเล่" directly under it).
 *
 * Exact equality only — deliberately NOT a `name.startsWith(brand)` check. fallbackName's other
 * brand-derived shape is `"${brand} ${quantity}"`, but a prefix match is strictly broader than
 * that: it also matches completely unrelated real names that happen to start with the brand
 * (e.g. name_th "Nestlé Pure Life" with brand "Nestlé", or "Coca-Cola Zero"/"Coca-Cola") — those
 * are real, independently-sourced product names, not a repeated brand, and a prefix match would
 * wrongly hide their brand line. That's the common OFF shape, not an edge case.
 */
export function isBrandDerivedName(name: string, brand: string): boolean {
  return name === brand;
}
