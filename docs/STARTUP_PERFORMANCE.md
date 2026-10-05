# Scanalyze launch performance — TestFlight build 4

## Changes

- Launch routing reads the existing Supabase session **from local storage**, not from a network refresh. The snapshot is a UI hint, never proof of authentication. All protected requests still use Supabase authentication and backend authorization.
- The navigator mounts immediately. The native splash waits only for local routing and bundled fonts, with bounded storage/font fallbacks. Confirmation and recovery deep links keep priority.
- Profile, Bangkok-day meal totals and recent scan history use account-scoped persisted read caches. Home, Adjust Goals and Goal Overview identify background refreshes/saved data with the last successful update time. An offline first launch has no invented totals.
- Concurrent reads share a request; successful results are reused for 30 seconds. Focus/resume triggers refresh, and successful profile/allergen/meal/scan mutations invalidate the affected snapshots. Logout/account changes purge the previous owner's read cache, including in-flight results.
- Daily totals are keyed by the backend's Bangkok date. Yesterday's numbers never masquerade as today's. Missing nutrient values remain `null`, not zero.
- Cache entries older than seven days, corrupt entries and wrong-owner entries are ignored. Allergen checks and scan analysis are **not** served from this cache. A confirmed 401 removes stale display data and shows the existing sign-in notice.
- Splash and iOS app icon now use the exact vector from `components/ui/Logo.tsx`, in Scanalyze's theme colors. The asset generator is deterministic, not an AI recreation.

## Free-tier limits remain

This does not upgrade Render or migrate the database. A sleeping free backend may still take time to answer the first API request. It no longer blocks revealing the application. If the first attempt times out, wait briefly and press Retry; saved data remains labeled. Scanning, login and writes still require connectivity. No keep-alive job or paid service was added.

## Diagnostics and testing

`[Scanalyze startup]` logs local-account, local-route, fonts and ui-visible timing from JS initialization. `[Scanalyze API]` logs a fixed endpoint category, HTTP status and elapsed milliseconds. `[Scanalyze auth]` logs status/duration only. No tokens, email, request bodies or full URLs are recorded. These are developer console diagnostics, not uploaded analytics. JS timing excludes native process initialization, so it is not a complete tap-to-interactive measurement.

Run `npm run typecheck`, `npm run lint`, `npm run test:startup`, `node --test scripts/apple-auth.test.cjs`, and `npm run test:security-compat` in `frontend`.

On a device, compare cold starts on Wi-Fi and cellular after force quitting. After one successful Home load, try airplane mode: the app should open and label saved data, with no false successful write/scan. Sign out and use a second account: no previous name, totals or history should appear. Test after Bangkok midnight and with an expired session. Confirm email/password-recovery links still open their callback screens. Render cold-start time and regional network restrictions are not guaranteed away by caching.
