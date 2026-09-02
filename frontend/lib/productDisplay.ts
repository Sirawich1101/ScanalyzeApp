import type { Language } from "@/lib/i18n";

/**
 * OFF's `brands` field (and this app's own `products.brand` column, copied from it) is a
 * comma-separated list of aliases — e.g. "Nestlé, เนสเล่" (the same brand in two scripts, not two
 * different brands). Every place that reads a raw brand string works from this same split.
 */
function splitBrandAliases(rawBrand: string): string[] {
  return rawBrand
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const THAI_SCRIPT = /[\u0E00-\u0E7F]/;
const LATIN_SCRIPT = /[A-Za-z]/;

/**
 * Picks the alias matching the app's current language for DISPLAY — Thai script in Thai mode,
 * Latin script in English mode — falling back to whichever alias came first when neither script
 * matches, so a single-alias brand (or one in some third script) never comes back empty.
 *
 * Deliberately resolved here, not server-side: the backend has no concept of the app's current
 * language at all (no Accept-Language header, no per-request locale anywhere in this codebase),
 * and even if it did, a value baked into an already-fetched API response can't react to the user
 * toggling language live — it would only change on the next fetch. This runs at render time
 * inside a component that already calls useLanguage(), so a live toggle re-renders it for free —
 * that's why productLookup.ts's `brand` field is sent raw (uncollapsed) rather than pre-picked.
 */
export function pickBrandAlias(rawBrand: string | null, language: Language): string | null {
  if (!rawBrand) return null;
  const aliases = splitBrandAliases(rawBrand);
  if (aliases.length === 0) return null;

  const scriptMatch = language === "th" ? THAI_SCRIPT : LATIN_SCRIPT;
  return aliases.find((alias) => scriptMatch.test(alias)) ?? aliases[0];
}

/**
 * Backend's fallbackName() (productLookup.ts, shared by /api/scan, /api/analyze-label, and
 * /api/meal-log) can return the brand string itself — specifically firstBrandAlias(rawBrand), the
 * first comma-separated entry — when a product has no name_th/name_en at all. Showing brand again
 * underneath a name built THIS way just repeats text the user already read as the title (real
 * case: a Nestlé water bottle with no name_th/name_en, title "Nestlé" / a brand line reading
 * "Nestlé, เนสเล่" or "เนสเล่" directly under it, depending on which alias language picked).
 *
 * Checks `name` against EVERY alias in rawBrand, not just the first — the display-picked alias
 * (pickBrandAlias, language-aware) and the name-derived alias (backend's firstBrandAlias, always
 * the first entry) can legitimately be different aliases of the same brand, and both must still
 * be recognised as "the name IS the brand," not shown as if they were two different facts.
 *
 * Exact equality per alias only — deliberately NOT a `name.startsWith(alias)` check. fallbackName's
 * other brand-derived shape is `"${brand} ${quantity}"`, but a prefix match is strictly broader
 * than that: it also matches completely unrelated real names that happen to start with the brand
 * (e.g. name_th "Nestlé Pure Life" with brand "Nestlé", or "Coca-Cola Zero"/"Coca-Cola") — those
 * are real, independently-sourced product names, not a repeated brand, and a prefix match would
 * wrongly hide their brand line. That's the common OFF shape, not an edge case.
 */
export function isBrandDerivedName(name: string, rawBrand: string): boolean {
  return splitBrandAliases(rawBrand).includes(name);
}
