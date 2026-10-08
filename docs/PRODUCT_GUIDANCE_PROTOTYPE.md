# Product guidance — beta implementation

The beta implementation adds concise product summaries and optional alternatives.
No new paid service, AI call, database migration or subscription is required.
Guidance is enabled by default; `EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED=false`
disables it at bundle time. The fictional visual demo is independently gated
and is excluded from release builds.

## Try the visual demo

From `frontend`:

```sh
EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED=true EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED=true npx expo start --web --port 8083 --clear
```

Open `http://localhost:8083/guidance-preview`, or choose **Try product guidance ·
Local preview** on the welcome screen. No login is needed. Try the English/Thai switch, missing
ratings, unavailable search and simulated soy allergy states. Product records
and photos in this demo were individually checked against production Open Food
Facts on 2026-10-08. The **three D/E entries are explicitly fictional demo log
data**, not a result observed in any user's account. Demo product buttons open
OFF's source pages; they do not save or modify meal logs.

## Try real scans locally

Start `backend` with its existing private environment file and `npm run dev`.
Run the frontend with guidance enabled and `EXPO_PUBLIC_API_URL` pointing to that
local backend (Mac LAN IP for an iPhone; localhost for the web). Do not upload
the environment file. Scan a supported product normally. Recommendations load
automatically but never block the original scan or meal logging. Viewing a
suggestion performs a fresh scan, including the existing allergy checks.

## Interpretation and safeguards

- Nutri-Score describes nutritional quality, NOVA processing, Green-Score
  environmental impact. There is no invented combined health score.
- Candidates must share a supported food family, have a genuine name and OFF
  image URL, have a strictly better A–E nutrition grade, and use the same known
  scoring algorithm version. Current product and duplicate barcodes are removed.
- Known matching allergens and traces are filtered using the signed-in user's
  fresh allergy list. With allergies, candidates with insufficient allergen
  data are withheld. This is **not a guarantee of allergy safety**; always
  check the physical label. Network failures withhold personalized suggestions.
- Broken images remove their recommendation cards, not replace them with a
  generic product image. Four candidates maximum. Cards identify nutrition
  rating improvement rather than imply all three dimensions improve.
- Daily context counts today's saved log entries with valid D/E grades, not
  scans, package counts, portions or a nutritional/medical daily limit. Unknown
  grades are shown separately. Existing catalog grades are not immutable
  historical nutrition snapshots; this is descriptive context, not diet advice.
- Data/photos attributed to OFF (ODbL / CC BY-SA); local shop availability is
  unverified. These examples are not claims of Thai retail availability.
- Public candidate cache contains no personal log/allergy data. Bounded cache,
  in-flight deduplication, timeouts and rate budgets avoid repeated OFF traffic.

## Current limits / next decision

The production OFF structured search returned HTTP 503 during testing on
2026-10-08, while individual product reads worked. The live integration shows
an honest unavailable state and waits at least a minute before another upstream
search after failure. The fixed demo is **not** a silent fallback for real scans.
No test-server (.net) product records are used in the displayed demo or app.
The Dutch Mill example (8853002305367) is also available as a demo state:
Nutri-Score B / NOVA 4 / Green-Score A. Its processing level does not cancel
its favorable nutritional rating, and that rating does not erase processing.
No claim is made about a safe consumption frequency. In this implementation,
the old NOVA-only binary Goal Match verdict is hidden to avoid contradictory
advice; portion size and overall dietary pattern cannot be judged from NOVA alone.

Coverage initially includes soy/almond/oat drinks, milk, yogurt, breakfast
cereals, biscuits, chocolate, potato crisps, bread, fruit juice, cola and canned
tuna. Unsupported or poorly categorized products have no alternatives; never
fall back to broad categories such as all beverages. Only the first 30 source
matches are sampled, so absence of a suggestion is not proof none exist.

The live feature remains dependent on OFF search availability. An unavailable
search never substitutes the demo records or blocks meal logging. A maintained
catalog/data-dump approach would require a separate design and authorization.
Expand verified food-family coverage only with regression tests. Keep source
and photo attribution visible, including its licensing links.

References: [OFF structured search](https://openfoodfacts.github.io/documentation/docs/Product-Opener/v2/search/get-search/),
[three separate scores](https://support.openfoodfacts.org/help/en-gb/19-about-the-scores/4-why-three-different-scores-the-eco-score-the-nutri-score-and-the-nova-group-isn-t-this-a-source-of-confusion-for-the-consumer),
[updated Nutri-Score](https://blog.openfoodfacts.org/en/news/open-food-facts-computes-the-new-nutri-score-on-3-million-products).

## Verification

Backend/frontend type checks and frontend lint passed locally. Regression tests
cover category/score-version matching, photo requirements, allergies, concise
copy, collapsible details and isolation of fictional demo data from release.
See [the UX change log](UX_SIMPLIFICATION_2026-10-08.md) for the build-7 audit.
Automated checks are not a claim of exhaustive physical-device validation or
reliable upstream search availability.
