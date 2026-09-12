# Hardening handoff — 2026-09-09

## September 10 UX update
- Scanner shows the captured image, real elapsed wait time and clearer label/barcode instructions. Shutter/mode switching are guarded while processing. Late responses cannot navigate after leaving the screen.
- Removed overlapping gradient strips causing camera-overlay lines. Hidden unimplemented gallery control, respected bottom safe area, and added Settings action for permanently denied camera permission.
- Overview now includes localized dates, return-to-today, entry count, meal categories, data completeness, recorded-food list and warnings for legacy per-100 entries. Empty days no longer render five empty nutrient cards.
- Overview summaries are deterministic, refreshed on focus, and explicitly not AI-generated. Generative overview analysis/caching and measured AI latency optimization remain unimplemented.
- Frontend typecheck and lint pass. Simulator is at login; authenticated visual and real-camera acceptance checks remain required.

## Implemented in the working tree
- Label upload uses Expo File/Blob multipart transport, with a 60-second client timeout.
- AI endpoint requires sign-in, caps images at 8 MB (JPEG/PNG/WebP), and limits each user to five requests per minute per server process. Production multi-instance deployments still need a shared rate limiter.
- AI responses are structurally validated. Low-confidence/empty allergen results are not treated as verified absence. Image analysis no longer overwrites shared product nutrition.
- Missing NOVA stays unknown. UPF percentages include only records with known NOVA.
- Overview navigation opens a real daily nutrition summary with date navigation, retry, empty and session-expired states.
- Shared buttons can grow with wrapped text; dark tertiary text contrast and scanner sizing improved; serving sheet avoids the keyboard.
- Serving/package logging and nutrition snapshots: see SERVING_ROLLOUT.md.

## Device acceptance checks still required
1. Sign in, photograph a clear ingredients label using Read label with AI. Confirm a result, then try an unreadable image and retry.
2. Open Overview and compare today with Meal log; navigate to an empty previous day.
3. Log VITADAY: 240 ml serving = 17 g protein / 70 kcal; confirm 480 ml whole package = 34 g / 140 kcal according to the supplied nutrition panel. Do not infer bottle volume from the front-of-pack protein claim.
4. Test large text in Thai and English, light/dark themes, small-screen iPhone, and the keyboard in the package-size sheet.

## Configuration steps if AI still reports a configuration/quota error
1. In the backend environment only, set GEMINI_API_KEY to a key belonging to your Google AI project. Never put this key in an EXPO_PUBLIC variable or commit it.
2. Set GEMINI_MODEL to a model available to that project (the current default is gemini-3.6-flash). Check model access and quota/billing in that project's console if the endpoint reports ai_configuration or ai_quota.
3. Restart the backend. Set frontend EXPO_PUBLIC_API_URL to a reachable backend address, not localhost on a physical phone; restart Metro after changing it. LAN testing requires reachable local networking; production requires an HTTPS backend.
4. Sign in before reading labels. A new API key is not automatically necessary: diagnose the returned error first.

## Still not implemented / not claimed complete
- Recognizing arbitrary plated meals and estimating/logging their nutrition: this endpoint reads ingredient labels, not meals. The UI now names its actual function.
- Manual nutrition/serving entry for products without reliable serving metadata, editing/deleting historic meal logs, and image-library selection.
- Remaining placeholder features such as favorites, subscriptions, account deletion and legal pages need their own implementation and, where applicable, provider/content decisions.
- Production hosting, multi-device end-to-end QA and deployment are not completed by local type checks.
- Historical incorrect nutrition entries are not silently rewritten.
