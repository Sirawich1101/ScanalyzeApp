# Team Status — Scanalyze (frontend redesign, `redesign/v2`)

> Written for someone who has never seen this repo. Everything in here was verified against the
> actual current code and a live query of the real database on 2026-09-02 — not reconstructed
> from memory, from older docs, or from any chat log. Where an older doc (`PROJECT_STATE.md`,
> `AI_START_HERE.md`, `MASTER_PLAN.md`) disagrees with this file, **this file is more current** —
> those were written in the project's first two weeks and describe a much earlier state (pre-auth,
> pre-scanning, pre-redesign). They're still useful for historical decisions (see §5), just not for
> "what's built right now."

---

## 1. What exists right now, screen by screen

The frontend lives entirely in `frontend/app/` (Expo Router — one file per route). Every screen
below was confirmed by reading its actual file, not inferred from a spec.

### Built and wired to the real backend

| # | Screen | File | Notes |
|---|---|---|---|
| 01 | Welcome | `index.tsx` | |
| 02 | Log In | `login.tsx` | Real Supabase Auth (email/password). Google/Facebook/Apple buttons exist but aren't wired — Apple specifically **can't** be until the Apple Developer account is upgraded (see §2). |
| 03 | Create an Account | `signup.tsx` | Real `auth.signUp()`. No `emailRedirectTo` set and no deep-link handler exists anywhere in the app — see the confirm-email caveat below. |
| 07 | Home | `home.tsx` | |
| 08 | Adjust Goals | `adjust-goals.tsx` | |
| 09 | Scanner | `scan.tsx` | Barcode + AI Meal Scan (photo) modes, both call the real backend. |
| 10/11 | Product Analysis (Simple/Explain) | `product-analysis.tsx` | One route, two segments. This is the most complex screen in the app — read its own header comment before touching it. |
| 12 | Add to Meal Log | `add-to-meal-log.tsx` | Sheet over screen 10/11. |
| 13 | Meal Log | `meal-log.tsx` | |
| 18/19 | Forgot Password / Confirmation | `forgot-password.tsx` | Real `resetPasswordForEmail()`. Same deep-link caveat as signup — see below. |

### Built, but saves locally only (onboarding)

| # | Screen | File | Notes |
|---|---|---|---|
| 04 | Health Goal | `health-goal.tsx` | Writes to `AsyncStorage` only — see §1's onboarding note below. |
| 05 | Tell us about yourself | `about-you.tsx` | Same. |
| 06 | Health Concerns (allergies) | `health-concerns.tsx` | Same — this is the important one, see §4's null-vs-empty example. |

**Not built at all:** Screen 14, "Goal Overview" (a detail view for a single health goal — 6-tile
targets, progress bars, recommended foods). No file exists for it. If you're asked to build a new
screen, this is the one HANDOFF (`docs/design/HANDOFF.md` §4, row 14) already specifies.

### Built, wired, but with no design spec anywhere

| # | Screen | File |
|---|---|---|
| 15 | Settings | `settings.tsx` |
| 16 | Profile / Account | `profile.tsx` |
| 17 | Upgrade / Paywall | `upgrade.tsx` |

`docs/design/HANDOFF.md` documents screens 01–14 only. `docs/design/scanalyze-reskin.html` (the
visual reference/artboard export) was searched exhaustively for markers of screens 15–19 (titles,
row labels in both languages, known copy strings) — **zero matches for any of them.** These five
screens were built without a spec to match, by inferring layout from the app's own established
components and conventions instead. That's directly relevant to your role — see §3.

### Onboarding is local-only — the single biggest "looks done, isn't wired" gap

`about-you.tsx`, `health-goal.tsx`, and `health-concerns.tsx` all write through
`frontend/lib/profile.ts`'s `saveProfile()`, which writes to **`AsyncStorage` only.** Nothing in
onboarding calls the backend. Concretely, right now:

- `PUT /api/me` exists, works, and is fully documented in `API_CONTRACT.md` §4 — nothing on the
  frontend ever calls it. A live query of the `user_profiles` table (2026-09-02) shows **0 rows.**
- `PUT /api/me/allergens` exists, works, and is documented in §6 — same story. A live query of
  `user_allergens` shows **0 rows.** Every single account in the database has an empty allergen
  list today, not because anyone chose "no allergies," but because the screen that asks the
  question never sends the answer anywhere durable.

If your polish work touches onboarding, know that the "Continue" buttons already save something —
just not anywhere the backend, or a second device, will ever see it.

### Database reality check (live, 2026-09-02)

| Table | Row count | What that means |
|---|---:|---|
| `products` | 3 | The catalog is almost empty. Nearly every scan hits Open Food Facts live or falls through to Gemini — there is no meaningful local seed data to develop against. |
| `user_profiles` | 0 | Confirms the onboarding gap above. |
| `user_allergens` | 0 | Same. |
| `meal_log_entries` | 3 | Some real manual testing has happened; still not seed data. |
| `scan_history` | 0 | No route reads from or writes to this table today. |

### Deep links (confirm-email / reset-password) — fixed, unverified on-device

Was: password reset (`forgot-password.tsx`) and email confirmation (`signup.tsx`) both called the
real Supabase method with no `redirectTo`/`emailRedirectTo`, and there was no `Linking`/deep-link
handler anywhere in the app for the `scanalyze://` scheme — the request-sending half worked, but
tapping the link in the email didn't land anywhere useful.

Now: `signUp()` sets `emailRedirectTo: "scanalyze://confirm-email"`, `resetPasswordForEmail()` sets
`redirectTo: "scanalyze://reset-password"`. Two new screens (`app/confirm-email.tsx`,
`app/reset-password.tsx`) catch the incoming link via `expo-linking`'s `useLinkingURL()`, parse the
token via `lib/authDeepLink.ts` (handles all 3 shapes Supabase can send: fragment
access_token/refresh_token, token_hash+type, or a PKCE code — deliberately not assuming which one
this project's GoTrue actually issues), and establish the session. Confirm-email continues into
onboarding/Home via `resolveCurrentDestination()`; reset-password lands on the new
`app/new-password.tsx` screen (didn't exist before — screens 18/19 were request-and-confirmation
only). `_layout.tsx`'s cold-start bootstrap defers to these screens instead of racing them with its
own `router.replace()`.

**Requires a Supabase Dashboard change to actually work**: `scanalyze://**` must be added to
Authentication → URL Configuration → Redirect URLs, or both links keep falling back to Site URL
exactly as before. See the PROMPT that introduced this fix for the exact dashboard values and the
list of what could/couldn't be verified without a real device + real email.

App-not-installed is not fixable within the app as configured — there's no universal link /
associated domain, only the custom `scanalyze://` scheme (confirmed via `app.json`), so a link
opened where the app isn't installed has no app-side catch. Fixing that would mean adding iOS
Associated Domains + Android App Links (a real HTTPS domain + hosted `apple-app-site-association`/
`assetlinks.json`), out of scope here.

---

## 2. Running it locally

**Backend** (`backend/.env` — see `backend/.env.example` for the exact keys, values only from
Sirawich, never share them outside the team):
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — from the shared Supabase project
- `GEMINI_API_KEY` — from Google AI Studio
- `PORT` — optional, defaults to 4000

`cd backend && npm install && npm run dev` — starts on `http://<your-ip>:4000` with hot reload.

**Frontend** (`frontend/.env` — see `frontend/.env.example`):
- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` — anon/publishable key only, never
  the service role key
- `EXPO_PUBLIC_API_URL` — **the LAN IP of whoever is running the backend, not `localhost`.** Your
  phone and the backend are different devices on the same Wi-Fi; `localhost` on your phone means
  your phone, not the laptop running `npm run dev`. Ask Sirawich for the current IP — it changes
  whenever their machine reconnects to Wi-Fi. After changing `.env`, restart with
  `npx expo start --clear` — `EXPO_PUBLIC_*` values are baked in at build time, not read live.

**You cannot use plain Expo Go.** The app depends on native modules Expo Go doesn't ship
(`expo-glass-effect` for the Liquid Glass chrome, `expo-apple-authentication`), so it needs a
**custom dev client** (`expo-dev-client` is already a dependency; `eas.json`'s `development`
profile is already configured). Ask to be added to the EAS project
(`f2e61a3a-d282-415e-844d-f82129079e92`), then `eas build --profile development --platform ios`.

⚠️ **The project currently signs with a free/Personal Apple Developer Team**
(`app.json`'s `appleTeamId`, with its own comment explaining why). Two consequences:
- A dev-client build installed this way **expires after 7 days** and has to be rebuilt/reinstalled
  — this is a hard Apple platform limit on free accounts, not something in our control.
- `expo-apple-authentication` is explicitly excluded from native autolinking
  (`frontend/package.json`'s `expo.autolinking`) because Sign In with Apple's entitlement can't be
  signed by a free account at all. Don't spend time debugging why Apple sign-in doesn't build —
  it's excluded on purpose until the account is upgraded.

---

## 3. Your role

You're joining as a **frontend UI polish collaborator**: font-size consistency, button placement,
spacing, alignment, and general visual refinement across the existing screens. This is explicitly
**refinement of what's already built, on top of what's on GitHub — not a rewrite, and not a
parallel implementation.**

**Your existing branch stack (`feature/overview-tab` and its siblings on `origin/`) is not the
base for this work.** It was verified against Expo SDK `~54.0.35`; the current `redesign/v2`
frontend is on SDK `57.0.13` — three major versions later — and its merge-base with `redesign/v2`
is a commit from 2026-08-11, well before the redesign. It's a separate, earlier line of work built
on the pre-redesign frontend. Don't merge it in, cherry-pick from it, or use it as a starting point
— branch fresh off `redesign/v2` instead (see §5).

Given §1's findings, one natural place to start: the pencil-icon/section-spacing kind of polish on
screens 15–17 (no spec to conflict with, just the app's own conventions — see §4). Ask
Sirawich/BOM which screen is the priority before picking.

---

## 4. Conventions — and why

Every one of these is enforced somewhere already (a type, a test, or a lint-adjacent pattern), not
just a style preference:

**Every value comes from `frontend/lib/theme/tokens.ts` — no hardcoded colors, sizes, or radii.**
Why: this app ships in four renderings (English/Thai × light/dark), and a hardcoded hex color or
font size is a value that silently doesn't adapt when the theme or language changes. `colors.*`
resolves per-appearance automatically; `type()` resolves per-language automatically (Thai and
Latin type scales genuinely differ — see `tokens.ts`'s `latinType`/`thaiType`). A hardcoded value
bypasses both. Note: small one-off geometry that matches an exact artboard pixel value (e.g. a
64×64 avatar circle, a 2px grabber height) is fine as a literal — the token system exists for
values that recur or that must react to theme/language, not for every single number in the file.

**Every user-facing string goes through the i18n system, in both languages.**
`frontend/lib/i18n/translations.ts` exports `en`/`th` — TypeScript enforces that every key in `en`
has a matching key in `th` (see that file's own header comment), so a forgotten translation is a
type error, not a runtime surprise. The one place this contract *isn't* enforced by the type
system: strings passed as `TranslationKey` via a cast from backend-supplied data (e.g. `keyNotes`
codes) — those are checked by a dedicated cross-package test instead
(`backend/tests/keyNotesTranslationContract.test.ts`), because a backend string literal and a
frontend translation key can drift out of sync with nothing catching it otherwise.

**No dead buttons.** Every interactive element either does something real, or shows an explicit
"not available yet" state (`t("notAvailableYet")`, usually via `Alert.alert`) — never a button
that's visually present and tappable but silently does nothing. A chevron or "Coming Soon" tag
implies the row is interactive; if it is, wire up at least the placeholder alert, don't leave it
inert. (A real example of getting this wrong and then fixing it: `settings.tsx`'s Notifications
row had a chevron and tag but no `onPress` at all, while every other placeholder row — Units,
Privacy, Terms — had one.)

**The null-vs-empty discipline.** This is the single most repeated bug shape in this codebase's
history — **five separate confirmed instances**, all the same mistake: treating "we don't have
data" as if it were "we checked, and there's nothing there." An empty list and a missing check are
not the same fact, and displaying them identically tells the user something false.

1. Meal Log entry rows showed `0g` protein/carbs/fat for products that had *some* nutrition fields
   but not others — the row's null-check gated on `cal` alone, so a real null value for protein got
   rendered as a fabricated zero.
2. The Meal Log daily summary showed literal `0 / 0g / 0g / 0g / 0%` when every entry that day
   happened to be excluded from nutrition totals — instead of a genuine "no data" state.
3. `keyNotes: []` from `/api/scan` is ambiguous on its own — it means either "we checked the
   nutrition data and found nothing concerning" or "there was no nutrition data to check at all."
   The API added a separate `nutrimentsAvailable` flag specifically so the frontend never has to
   guess which one it is from an empty array alone.
4. A product's `allergensInProduct: []` doesn't mean "verified allergen-free" — Open Food Facts'
   Thai-market allergen tagging is unreliable enough (measured ~25% coverage) that an empty list
   usually means "nobody filled this in," not "nothing's there." `allergensVerified` /
   `allergenCheckStatus: "source_unreliable"` exist so the app can say "we can't verify this"
   instead of a false-confidence green checkmark.
5. **The newest one, found this session:** a logged-in user with no allergen list configured (see
   §1 — currently *every* user, since onboarding never syncs to the backend) would scan a real
   milk product and see a green checkmark reading "No allergens detected." What actually happened:
   the product's allergen data was fine (`milk` was correctly tagged), but the user's own allergen
   list was empty, so comparing the two trivially produced an empty match list — which the existing
   UI, correctly following its own contract, rendered as "checked, all clear." The fix added a
   fourth `allergenCheckStatus` value, `"no_allergen_profile"`, so an empty *user* list is
   distinguished from a genuine "checked and nothing matched" result.

The pattern to internalize: **before treating an empty array or a zero as meaningful, ask whether
it could instead mean "we don't actually know."** If there's any path where the answer is yes, that
path needs its own explicit state — not a shared fallback with the real "checked, all good" case.

---

## 5. Workflow

- Branch off `redesign/v2` (not `main`, not your old `feature/overview-tab` line) for any new work:
  `git checkout redesign/v2 && git pull && git checkout -b your-branch-name`.
- Keep commits scoped — one logical change per commit, with a message that says *why*, not just
  *what* (the existing commit history on `redesign/v2` is a good model for this).
- Open a PR into `redesign/v2` rather than pushing directly to it, whether or not branch protection
  is turned on for it — a PR is what makes conflicts and review visible before they become actual
  merge conflicts, regardless of what GitHub would technically allow.
- Update `docs/PROJECT_STATE.md` in your PR if you touch something it claims is in a different
  state than reality (it's currently quite stale — see the note at the top of this file).

**Files actively touched today (2026-09-02), so pull `redesign/v2` fresh before starting rather
than branching from a stale local copy:** `frontend/app/profile.tsx`, `frontend/app/settings.tsx`,
`frontend/app/product-analysis.tsx`, `frontend/app/scan.tsx`, `frontend/lib/types.ts`,
`frontend/lib/i18n/translations.ts`, `frontend/components/ui/Icon.tsx`, and several files under
`backend/src/`. If your first task is polish on screens 15–17 (profile/settings/upgrade), you're
working in files that were just edited — check `git log` on them before assuming their current
shape.
