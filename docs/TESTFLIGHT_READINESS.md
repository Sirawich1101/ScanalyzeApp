# TestFlight release gate

Status: NOT ready to submit. Never treat a green unit-test run as store approval.

Delivery decision: continue the native mobile app toward TestFlight. No web/PWA migration is planned. Backend hosting is still undecided; the owner prefers a free option initially.

## Implemented in preparation

- Explicit consent before each AI label capture/upload; cancelling sends no photo.
- Authenticated DELETE /api/me. Server derives identity from validated token and requires confirmation. Uses Auth admin deletion and existing cascading foreign keys.
- In-app bilingual privacy/terms, accessible from Settings and authentication screens.
- Hidden nonfunctional Apple/Facebook sign-in buttons pending real implementation.
- Production config rejects local/non-HTTPS API destinations and missing environment values.
- Backend multi-stage Dockerfile, runs as a non-root user; secrets excluded from build context.
- Bounded OFF score cache (one hour for found products, one minute for missing products).
- Production AI daily quota uses atomic Postgres reservation (migration 011): defaults 20 calls/user and 200 globally per UTC day. Failed upstream calls still consume reservations to bound retries. Not a monetary/token budget. Migration has NOT been applied or integration-tested remotely.
- Paywall route now explains the free beta instead of offering nonfunctional purchase/restore buttons.

## Still required in code — do not submit yet

- Implement Sign in with Apple, nonce verification and Apple token revocation during deletion. Removing its placeholder does NOT satisfy Apple's social-login requirement.
- Audit remaining unfinished controls (including favorites, meal-log view switch and Deep Dive). Purchase/restore UI and profile account-edit placeholders have already been removed; notification/unit rows still need a final UX pass.
- Apply/test migration 011; add concurrency protection and provider billing alerts. Minute limit is still process-local; daily quota is shared.
- Add OFF abuse throttling and request coalescing.
- Synchronize public docs/privacy.html and docs/terms.html with new in-app documents and confirm provider retention terms.
- Crash/error monitoring with redaction, consent where needed and operational alerts.
- Verify all release metadata, privacy manifests, SDK privacy declarations and app privacy answers.

## Account and infrastructure setup (owner)

1. Enroll in Apple Developer Program or obtain authorized university team access. Do not share passwords/private signing keys in chat.
2. Register com.scanalyze.app and enable Sign in with Apple; configure Supabase provider after implementation.
3. Select hosting/budget. Deploy backend using backend/ as Docker build context. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY and the tested GEMINI_MODEL in the hosting secret manager. Never set service-role/Gemini secrets in EXPO_PUBLIC variables.
4. Assign public HTTPS API hostname. Configure EAS production variables: EXPO_PUBLIC_API_URL, EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, Google iOS/Web client IDs and APPLE_TEAM_ID. Do not put these in git-tracked local env files.
5. Verify Supabase migrations 001–011, RLS, backups, deletion cascades and cross-account access on a dedicated staging project. Do not delete the owner's real account to test. Migration 011 adds a service-role-only quota RPC and account-deletion cleanup trigger. Review it before applying.
6. Verify OAuth consent configuration, redirect allowlist, production email delivery and password recovery on new tester accounts.
7. Publish reviewed privacy/terms/support HTTPS pages and complete App Store Connect metadata and privacy questionnaire.

## Required device/release acceptance tests

- Install signed Release build on a clean device; quit Metro and disconnect the developer Mac. Test Wi-Fi and cellular.
- New account → onboarding → scan → serving/whole-package log → overview → relaunch.
- Login/cancel/logout; two accounts cannot access each other's profile/history/meals.
- AI consent decline/accept, permission denial, timeout, offline, quota exhausted and unreadable photo.
- Delete dedicated test account; verify Auth and all linked tables are gone. Check retry/error paths and local session cleanup.
- OFF unknown/missing nutrients remain unknown, not zero. Check no score invented.
- Small/large iPhones, enlarged text, Thai/English, dark/light, VoiceOver. iPad required while supportsTablet is true.
- Check TestFlight crash feedback, reviewer account and sample product barcodes.

After all gates pass, from frontend/: `eas build --platform ios --profile production`, then `eas submit --platform ios --profile production`. These commands may incur build costs and require owner credentials. They have NOT been run by this preparation task.
