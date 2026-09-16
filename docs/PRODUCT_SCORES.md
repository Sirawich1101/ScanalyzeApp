# OFF product scores

## In-app details update
The full-screen modal has been replaced by an inline accordion: tap the active score to collapse, another score to switch, or use the bottom Collapse button. Only the parent product screen scrolls. No separate navigation or modal safe-area is involved.

Badge fills are sourced from OFF's `html/images/attributes/src/` SVGs (NOVA, nutriscore, green-score) rather than a shared darkened palette. D is orange; NOVA 4 is red. Text uses black/white based on luminance for contrast; the circular app badges are not reproductions of official logos. Unknown grades use neutral theme colors.

The three scores now share one tappable row. Each opens a full-screen modal subpage with tabs for the same product and Back to product. No external OFF button is rendered; attribution remains text. The API additionally provides NOVA, additive IDs, current Nutri-Score components and category-based AGRIBALYSE carbon data with missing packaging/origins indicators. Unknowns stay unknown. No raw HTML or WebView is used. Packaging/origin breakdowns beyond missing-data indicators and ingredient taxonomy translations are not yet displayed. Device visual QA remains required.

`GET /api/product-scores/:barcode` reads `ecoscore_grade` (Green-Score) and `nutriscore_grade` directly from Open Food Facts v2. No AI scoring, nutrition-based reconstruction, database migration or catalog overwrite is involved. The result screen loads these independently, including for cached/history products, with an eight-second upstream timeout and a distinct retry state for network failures.

Green-Score accepts A+, A–F; Nutri-Score accepts A–E. Unknown/missing/not-applicable/invalid values display no data, never zero or a fabricated grade. Photo results without a barcode cannot be matched. The existing cached Nutri-Score badge is hidden for barcode results to avoid contradicting the freshly fetched grade. NOVA and other product fields still use the existing scan pipeline; this change does not refresh every catalog field.

Sources:
- https://openfoodfacts.github.io/documentation/docs/Product-Opener/v3/products/get-api-v3-product-code/
- https://forum.openfoodfacts.org/t/eco-score-update-with-2-new-letters/677

Live verification on 2026-09-15:
- 8859473101309: Green-Score D, Nutri-Score D.
- 8859015707532: Green-Score unknown, Nutri-Score A.

These are point-in-time checks, not verification of every OFF product. OFF data may be incomplete and country/methodology dependent. Carbon footprints and individual Nutri-Score components are not implemented or inferred from screenshots. Device visual QA remains required. No scores are changed at OFF.
