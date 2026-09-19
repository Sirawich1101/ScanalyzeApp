# TestFlight release gate

Status: NOT ready to submit. Never treat a green unit-test run as store approval.

Latest review: [19 September release review](RELEASE_REVIEW_2026-09-19.md). Owner has enrolled in Apple Developer; provider configuration and activation verification remain pending. Frontend audit reduced from 19 to 3 moderate (decoder/Router chain); no high findings remain. Native device acceptance is still blocked, not passed.

Delivery decision: continue the native mobile app toward TestFlight. No web/PWA migration is planned. Backend hosting is still undecided; the owner prefers a free option initially.

## Implemented in preparation

- Explicit consent before each AI label capture/upload; cancelling sends no photo.
- Authenticated DELETE /api/me. Server derives identity from validated token and requires confirmation. Uses Auth admin deletion and existing cascading foreign keys.
- In-app bilingual privacy/terms, accessible from Settings and authentication screens.
- Removed nonfunctional Facebook button; Apple native sign-in implemented and shown only when the capability is enabled.
- Production config rejects local/non-HTTPS API destinations and missing environment values.
- Backend multi-stage Dockerfile, runs as a non-root user; secrets excluded from build context.
- Bounded OFF score cache (one hour for found products, one minute for missing products).
- Production AI daily quota uses atomic Postgres reservation (migration 011): defaults 20 calls/user and 200 globally per UTC day. Failed upstream calls still consume reservations to bound retries. Not a monetary/token budget. Migration has NOT been applied or integration-tested remotely.
- Paywall route now explains the free beta instead of offering nonfunctional purchase/restore buttons.

## Still required in code — do not submit yet

- Apple login now implemented with random nonce + SHA-256 and Supabase token verification. Native button is conditional on configured capability. Account deletion exchanges a fresh authorization code, checks Apple's returned subject against the verified account, revokes then deletes. Requires real Apple/Supabase configuration and physical-device tests; mock tests are not provider verification.
- Favorites, meal-log switch and Deep Dive controls removed; notification placeholder removed and units displayed read-only. Perform final visual review.
- Apply/test migration 011 and configure provider billing alerts. AI concurrency capped at 3 per instance; minute/burst limit is process-local, daily quota is shared.
- OFF concurrent lookups coalesce by barcode, with bounded cache and global API burst protection. Verify proxy configuration for accurate client IPs and distributed limits before scaling beyond one instance.
- Public privacy/terms updated for consent/deletion and Apple authorization. Owner must review provider retention and hosting-log policies before publishing.
- Basic sanitized HTTP failure events and request IDs added. Still configure external uptime/native crash monitoring and operational alerts on the chosen provider; do not log secrets or label images.
- Verify all release metadata, privacy manifests, SDK privacy declarations and app privacy answers.

## Verification on 2026-09-17

- Backend typecheck/build and 156 mock/unit/route tests passed.
- Frontend typecheck/lint passed; iOS JavaScript/Hermes export succeeded (not a signed Release build).
- Compatible dependency security updates applied. Backend audit reports zero vulnerabilities. Frontend audit still reports 19 (15 moderate / 4 high), including Metro image-size, decode-uri-component/query-string and xcode/uuid chains. Do not use audit --force: npm suggests incompatible SDK downgrades. Resolve or document reachability/mitigations with SDK-compatible patches before public release.
- No live account was deleted; migration 011 not applied; no backend deployed; no signing, store submission or payment performed.
- Enrollment and environment steps: [APPLE_DEVELOPER_SETUP_TH.md](APPLE_DEVELOPER_SETUP_TH.md).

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
