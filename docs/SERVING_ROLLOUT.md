# Serving-based meal logging

Apply `backend/supabase/migrations/010_serving_snapshot.sql` before accepting new serving-based entries. It is transactional and does not modify existing rows, permissions, or catalog data. Do not rerun migration 009 after 010 (009's constraints do not allow serving entries).

The UI respects the locally stored default (whole package or serving). Whole-package mode requires an explicit size in the serving's unit and label confirmation. Inconsistent or unknown package sizes are never auto-selected. Build 6 also permits an explicitly measured amount when per-100 nutrition is available but serving size is missing. Users must enter the amount eaten and confirm the nutrition label's unit; no automatic 100 g, bottle or serving assumption is made. Nutrient editing remains separate work.

GET `/api/meal-log/serving-options/:barcode` reads public Open Food Facts serving fields with an 8-second upstream timeout. An absent catalog entry is recovered from OFF and persisted before logging (the original scan's best-effort cache write may have failed). Usable options are cached for ten minutes, deduplicated, and bounded to 500 products; empty results are not cached. Catalog `nutriments` are the outage fallback. The client permits 60 seconds for Render free-tier cold starts, with a visible waiting/cancel state.

POST accepts `servingMode` (`serving`, `package`, or `amount`), `packageQuantity` for package mode, `amountQuantity`/`amountUnit` for measured amount, `servingVersion`, positive `portions` up to 20, and an optional UUID-v4 `requestId`. g/mL cannot be interchanged when the source unit is known. The server checks the reviewed version and freezes nutrients; stale versions return 409 for re-review. A measured amount is stored as a user-defined `serving` with its actual quantity and per-100 snapshot. Legacy requests without servingMode retain their original behavior.

Build 6 uses the existing entry UUID primary key for idempotent retries, scoped by authenticated user, without another migration. Identical retries return the existing receipt; reusing the ID for a different payload returns 409. Existing historical entries are unchanged.

The snapshot stores normalized nutrient values at save time. New history uses this snapshot; old entries retain their previous catalog-based semantics and are not relabeled or recalculated automatically. Missing nutrient values remain null, not zero. Whole-package confirmation is per entry, not a global catalog correction.

Acceptance checks:
- VITADAY 8859015707532: 240 mL serving, 70 kcal, 17 g protein. Erroneous OFF package 33 g is rejected. Enter and confirm 480 mL: 140 kcal and 34 g protein.
- Half a serving: 35 kcal, 8.5 g protein.
- Missing serving information with known per-100 nutrition: measured g/mL amount and label confirmation permit saving. Absent nutrients still block Save; missing values are never fabricated.
- Changing catalog nutrients after saving does not change snapshot-based totals.
- Existing history remains readable before rollout; new serving saves require migration 010.

This change does not implement the AI meal recognition or Overview screens.
