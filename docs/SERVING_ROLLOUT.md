# Serving-based meal logging

Apply `backend/supabase/migrations/010_serving_snapshot.sql` before accepting new serving-based entries. It is transactional and does not modify existing rows, permissions, or catalog data. Do not rerun migration 009 after 010 (009's constraints do not allow serving entries).

New UI defaults to one serving. Whole-package mode requires an explicit size in the serving's unit and label confirmation. Inconsistent or unknown package sizes are never auto-selected. Missing serving metadata blocks this workflow rather than silently assuming 100 g or one bottle. Users may enter a package size but cannot yet edit nutrient amounts or define an unknown serving; label OCR and manual nutrition editing remain separate work.

GET `/api/meal-log/serving-options/:barcode` reads the public Open Food Facts serving fields with an 8-second timeout. No upstream/catalog writes. Explicit g/mL serving sizes are supported; ambiguous units fail closed. POST `/api/meal-log` accepts `servingMode`, `packageQuantity` (only whole-package mode), `servingVersion`, and positive `portions` up to 20. A changed upstream version returns 409 so the user must review again. Legacy requests without servingMode retain their original behavior.

The snapshot stores normalized nutrient values at save time. New history uses this snapshot; old entries retain their previous catalog-based semantics and are not relabeled or recalculated automatically. Missing nutrient values remain null, not zero. Whole-package confirmation is per entry, not a global catalog correction.

Acceptance checks:
- VITADAY 8859015707532: 240 mL serving, 70 kcal, 17 g protein. Erroneous OFF package 33 g is rejected. Enter and confirm 480 mL: 140 kcal and 34 g protein.
- Half a serving: 35 kcal, 8.5 g protein.
- Missing serving information: no silent fallback and Save disabled.
- Changing catalog nutrients after saving does not change snapshot-based totals.
- Existing history remains readable before rollout; new serving saves require migration 010.

This change does not implement the AI meal recognition or Overview screens.
