# Barcode → label → private food log (build 8)

An incomplete or missing Open Food Facts record is no longer a dead end. The
scanner keeps the failed barcode, and Product Analysis offers **Scan label**.
The label scanner also works without a barcode. Existing product identity/image
is retained; unverified AI results never update the shared `products` table.

## What is saved

- Readable name (editable), meal type, and explicitly entered amount in g or mL.
- When a nutrition panel and its basis are readable, the single existing vision
  request reads numbers. The UI shows the original basis and scaled amount before
  confirmation. Different mass/volume units are never silently converted.
- Ingredients-only photos can still be logged with an explicit **nutrition
  unknown** acknowledgement. Missing energy/macros remain null, not zero. Daily
  completeness indicators continue to reflect these entries.
- NOVA is an AI estimate, not a certified product rating. Low-confidence NOVA is
  not counted in the log; nutrition-only photos do not infer processing from
  nutrients. No Nutri-Score or Green-Score is generated from photos.

## API and storage

`POST /api/analyze-label` adds `productName`, `brand`, `labelNutrition` and
`labelLogToken`. Nutrition is nullable; its quantity/unit describes the visible
label column. `nutrients` holds the values at that basis despite OFF-shaped keys;
`per100Nutrients` is the normalized snapshot. Invalid/low-confidence panels are
discarded rather than guessed. `novaGroup` may now be null.

`POST /api/meal-log/label` takes `labelLogToken`, a reviewed `name`, `mealType`,
`amountQuantity`, `amountUnit`, `confirmed: true`, and UUID-v4 `requestId`.
Authentication and an account-bound, HMAC-signed analysis receipt are mandatory.
Receipts last 24 hours and survive backend cold starts/redeploys; service-key
rotation invalidates outstanding receipts. No new secret/configuration is needed:
the signing key is domain-separated via HKDF from existing backend configuration.
Retrying the same save is idempotent, including recovery of an already saved meal
after receipt expiry. Changed payloads cannot reuse a request UUID.

Private entries use the already-nullable barcode column and existing migration
010 `nutrition_snapshot`. `_labelProduct` contains name, original barcode, source,
analysis ID, confidence and estimated NOVA. **No new SQL migration** is required.
The GET meal-log response exposes `source: "label"`, displays a user-confirmed
label source, and keeps the original public catalog independent of these meals.
Deletion follows existing account cascade/RLS. Image files are not stored.

## Verification / limits

Tests cover private save, no catalog lookup/write, tampered/other-account receipts,
expiry, retries, unknown vs zero, Chinese text, nutrition-only labels, matching
units, amount scaling, form confirmation and double-tap locks. Mock providers are
used in automated tests; they do not establish OCR accuracy on the tester's exact
can or physical iPhone. The local guidance preview includes a clearly marked label
form fixture with an invalid receipt so it cannot persist a meal. It is disabled
in release builds with `EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED=false`.

Same existing model, one request per captured label, same quotas: no second AI
call, new provider, paid hosting tier or subscription is introduced. Actual image
calls still consume the project's existing OpenAI usage allowance.
