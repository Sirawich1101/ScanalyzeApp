# Build 7: concise Scanalyze UX

## Design rule

Show the decision and next action first. Keep secondary explanations behind a
44-point accessible, reversible disclosure. Do not hide actionable allergy
alerts, uncertain values, label confirmation, AI consent or destructive warnings.
English and Thai use the same hierarchy. No new paid services or schema changes.

## Route audit

| Area / routes | Result |
| --- | --- |
| Welcome (`index`) | Clear entry actions; fictional guidance demo requires a separate local-only flag. |
| Account (`login`, `signup`, `forgot-password`, `confirm-email`, `reset-password`, `new-password`) | Shared translated errors and reset-email instructions shortened to practical next actions; validation and authentication unchanged. |
| Onboarding (`about-you`, `health-goal`, `health-concerns`) | Shorter purpose/goal/allergen hints; formula scope, incomplete allergy coverage and local-only sync failure remain explicit. |
| Profile / settings | Short translated hints and action labels; existing selectable controls and irreversible delete confirmation preserved. |
| Home / adjust-goals / goal-overview | Target-source explanation moved into one shared disclosure; profile estimates versus general fiber/water guidance visible upfront. |
| Scan | Shorter informed AI-photo consent, naming OpenAI and warning about uncertainty and personal information. Camera/barcode workflow unchanged. |
| Product analysis | One headline and one brief line; score explanations and recommendation limitations expandable. Allergens remain above guidance. Fixed bottom Log food action, secondary Scan another. No duplicate NOVA card or NOVA-only binary goal verdict when guidance is enabled. |
| Add to meal log | Compact serving/package/amount chips; specific quantity prompt; only the next missing step shown. Portion math, units, label check, keyboard handling and save guards retained. |
| Meal log | Existing concise daily meal list retained; shared empty/unknown copy shortened without counting missing data as zero. |
| Overview | Short empty state; completeness details expandable. Logged-food-only scope and unknown/per-100-g qualifications remain available. |
| Beta (`upgrade`) | Concise free-beta explanation; no payments or unavailable premium functionality implied. |
| Legal | Full policy/terms retained in readable headed paragraphs; recommendation data flow disclosed. |
| Development (`showcase`, `guidance-preview`) | Showcase is not a redesigned user journey. Demo-only product/log fixtures cannot be enabled by the production guidance flag alone. |
| Router (`_layout`) | Existing startup/authentication gates retained; no network dependency added to first paint. |

## Product guidance safeguards

- The three ratings are never blended into a fictional health score.
- NOVA 4 does not imply no nutritional value; A/B does not erase processing.
- Daily D/E counts refer to today's saved entries, not a safe consumption limit.
- Same supported food family, same known Nutri-Score version, strictly better
  grade, genuine product name and real photo; at most four candidates.
- Missing/broken photos are not shown. Known allergen/traces conflicts are
  filtered; insufficient allergen data withholds personalized suggestions.
- Original food logging never waits for recommendations. OFF failures show an
  honest unavailable state; demo records never become live fallbacks.
- Source attribution remains visible. Nearby retail availability is unverified.

## Verification scope

Frontend typecheck/lint and 56 regression checks passed. Backend typecheck and
179 tests passed, including the new guidance route/service. Web preview checks
exercise concise copy and disclosure interactions; they do not replace testing
on a physical iPhone, especially native keyboard, camera and sign-in flows.
OFF search returned HTTP 503 during local testing on 2026-10-08, while direct
product reads worked. Suggestions may remain temporarily unavailable.

Release configuration: iOS 1.0.0 (7), guidance enabled, fictional demo disabled,
existing staging HTTPS API and Apple signing team. Git push, archive upload,
server deployment and TestFlight distribution require separate verification;
passing tests alone does not establish successful distribution.
