# Release review — 19 September 2026

**NOT APPROVED FOR TESTFLIGHT SUBMISSION.** Preparation is not device acceptance.

## Order and current evidence

1. Dependency remediation: frontend 19 findings reduced to 3 moderate; no high/critical findings. Backend production audit: 0. Tests listed below.
2. Configure paid Apple team, native capability, Supabase Apple provider and backend revocation key. Owner reports enrollment complete but no provider configuration yet. Membership activation has not been independently verified.
3. Prepare an isolated test environment/account; only then build/install the signed Release binary. Never delete the owner's live account.
4. Test login, cancellation, relaunch, revocation and deletion on the iPhone, then UI/iPad and privacy report.
5. Push preparation changes. A push does not authorize or constitute a release.

## Dependency review

| Root dependency | Reachability | Action |
| --- | --- | --- |
| image-size via Metro 0.84.4 | Build-time asset parsing; malicious repository assets can hang the bundler | Pin Metro, metro-config and metro-transform-worker to upstream 0.84.5. PNG smoke test and full iOS export passed. |
| uuid via xcode 3 | Native project generation, which calls `uuid.v4()` | Scoped override to 11.1.1 (still CommonJS-compatible). Test generates 100 unique 24-character Xcode IDs. |
| decode-uri-component via query-string 7 / Expo Router | Runtime URL parsing; malformed incoming links may cause denial of service | **Unresolved release blocker.** Three audit entries describe this one dependency chain. Fixed decoder 0.5 is ESM; old query-string requires a callable CommonJS export. Blind override can break navigation. Needs tested upstream-compatible patch/backport and malformed-link regression tests. |

Do not run `npm audit fix --force`; it proposes incompatible Expo/Router downgrades. Remove scoped overrides when SDK dependencies incorporate these fixes, with repeat compatibility tests.

Sources: [decoder advisory](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr), [decoder release](https://github.com/SamVerschueren/decode-uri-component/releases/tag/v0.5.0).

## Test evidence

- Backend typecheck and 156 unit/mock/route tests passed. Tests use mocks, not a real Apple account or database deletion.
- Frontend typecheck, lint, and two dependency compatibility tests passed.
- iOS production-mode JS/Hermes export completed after Metro patch; this is **not** a signed native Release build and uses local environment configuration.
- iPhone 11 available/paired. Physical iPad unavailable; no simulator booted during inventory.
- Apple login/deletion, Metro-off native launch, iPad visual review, and Archive privacy-manifest validation: **NOT RUN**. Apple setup and safe test identity/environment missing. No actual account deleted.

## App Privacy inventory (draft, not submitted)

Review against [Apple's definitions](https://developer.apple.com/app-store/app-privacy-details/) and the actual hosting/Gemini/Supabase plans before answering App Store Connect.

| Data observed in code | Candidate declaration / purpose | Evidence / remaining check |
| --- | --- | --- |
| Name, email, Apple/Google identity and Supabase user ID | Contact Info; Identifiers; linked to user; app functionality | `frontend/lib/appleAuth.ts`, `frontend/lib/supabase.ts` |
| Weight, height, allergies, nutrition/meal records, activity level and goals | Health & Fitness; linked to user; app functionality | Profile, allergens, meal-log routes and Supabase migrations |
| Age, gender | Review Other Data / Sensitive Info categories as applicable; linked to user | `user_profiles` migrations; select the exact questionnaire categories, not a generic "no data collected" answer |
| Scan history, saved analysis, meal snapshots, per-user AI quota | User Content / Product Interaction as applicable; linked to user | Scan-history, analyze-label and quota migration 011 |
| Label photographs sent to backend and Gemini after consent | Photos or Videos if provider retains beyond real-time request; app functionality | `analyzeLabel.ts`. Confirm provider retention and training policies; in-memory processing alone does not prove third-party non-collection. |
| HTTP failure/status/request IDs, provider access logs | Diagnostics / Other Data as applicable | `backend/src/index.ts`; inspect provider IP/log retention before submission |

No advertising/tracking SDK identified in reviewed package manifests; this is not a complete vendor certification. Verify transitive SDK privacy manifests in Xcode Archive's privacy report, including Google Sign-In, Expo/RN and storage. Camera purpose now mentions both barcode and label scans; unnecessary microphone permission disabled in the camera plugin. Native regeneration is required to apply permissions.

## Safe acceptance procedure

- Prefer a separate Supabase staging project + backend with no production user data. Confirm frontend URL/key and backend URL/service-role all point to staging before sign-in. A single Apple ID may then test a separate staging Scanalyze account; verify its user ID before deletion. Do not switch iCloud on the primary phone merely for testing.
- Alternatively use a separate Apple Account on a spare test device. An App Store purchase sandbox tester is not a substitute for native Sign in with Apple.
- Configure Apple following `APPLE_DEVELOPER_SETUP_TH.md`, enable native capability, and regenerate provisioning. Backend needs the revocation .p8 secret; never commit it or put it in EXPO_PUBLIC variables.
- Sign in, cancel once, sign in successfully, save disposable profile/allergy/scan/meal data, relaunch, sign out/in. Record only redacted evidence.
- Confirm the precise staging user ID; delete it through the app. Verify Auth plus profile/allergens/history/meal/quota rows removed and local session cleared. Retry login must not restore deleted records. Test failed revocation does not delete the account.
- For Release acceptance: use a public HTTPS backend, install the signed Release build, stop Metro, disconnect Mac, relaunch on Wi-Fi and cellular. Verify scan/log/overview/settings and offline errors. A LAN backend is not proof of standalone readiness.
- UI matrix: small iPhone + iPhone 11 + iPad; Thai/English, light/dark, enlarged system text and VoiceOver. Check settings/profile row containment, score accordion, keyboard/scroll, camera consent, safe areas and iPad sizing. Record build number, OS, screenshots and pass/fail for each; currently all pending.

## Owner's immediate next step (ไทย)

เปิด Apple Developer → Account → Membership ตรวจว่า Active และจด Team ID จากนั้น Identifiers → `com.scanalyze.app` → เปิด Sign in with Apple และ Save แล้วตั้ง Apple provider ใน Supabase ตามคู่มือ อย่าส่งรหัสผ่าน, OTP หรือไฟล์ .p8 ในแชท

ยังต้องเลือก/ตั้งค่า backend HTTPS, staging, migration 011, provider retention และ App Privacy ก่อนทดสอบขั้นสุดท้าย ไม่ต้องสมัคร Developer อีกบัญชีเพื่อทดสอบ
