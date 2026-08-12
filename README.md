# Scanalyze

> Scan a Thai food product and know, in about a second, how heavily processed it is — and whether it contains anything **you** are allergic to.

Scanalyze is a mobile app for shoppers in Thailand. Point the camera at a barcode and it answers two questions a nutrition label makes surprisingly hard: *how processed is this?* and *can I eat it?* The answer comes back as a traffic light — green, yellow, or red — based on the **NOVA** food-processing classification and matched against the allergens you've registered.

**Status:** in development. The backend and database schema are written; the iOS app is being built now. Not yet released.

---

## The problem

Thai packaged-food labels are dense, printed in small type, and use additive code numbers (`INS621`, `INS150c`) that mean nothing to most shoppers. Someone with a soy or wheat allergy has to read a paragraph of fine print for every product they pick up — and the degree of processing, which is what a growing body of nutrition research points at, isn't printed anywhere at all.

Existing food databases solve this well for European labels. For Thai ones, they mostly don't.

## How it works

A scan falls through three layers until one of them can answer:

```
User scans a barcode
  │
  ├─ Layer 1  Our Supabase cache ─────────────► instant answer
  │           (anything anyone has scanned before)
  │
  ├─ Layer 2  Open Food Facts API ────────────► answer, then cached for the next person
  │           (10,885 Thai products)
  │
  └─ Layer 3  User photographs the label ─────► Gemini reads the Thai text,
              extracts ingredients, classifies NOVA, finds allergens
              → cached, so nobody has to photograph that product again
```

Everything resolved by layer 2 or 3 is written back into layer 1, so the database gets faster and more complete the more the app is used.

## Why not just use Open Food Facts?

We do use it — it is a genuinely excellent open database, and it is where layer 2 comes from. But we measured what it actually returns for Thai products, and that gap is the reason this project exists:

| Measured across 46 real Thai barcodes | Result |
| :--- | :--- |
| Thai products in the database | **10,885** |
| Scans that find a product at all | 52% |
| Scans that return a usable **NOVA group** | **24%** |
| Found products that list allergens | 25% |

*Independently reproduced against their nightly data dump — 25% usable, via a completely different code path.*

So roughly **three out of four scans cannot be answered from the database alone.** And the failure mode is worse than an empty result. Take Maggi soy sauce (`8850124065407`): its Thai ingredient text plainly lists **wheat flour, egg, soybean, and sulfites**, yet the structured `allergens_tags` field is empty while the record's completeness score reads 0.9875. An app that trusts that field tells a soy-allergic user that soy sauce is safe.

The raw Thai text is there, and it is good. What is missing is the parsing. **That gap is what Scanalyze fills** — Gemini reads the Thai label directly, and the app never renders "unverified" as "safe".

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Mobile app | React Native + Expo, **TypeScript** |
| Backend API | Node.js + Express, **TypeScript** |
| Database + Auth | Supabase (PostgreSQL) |
| Label understanding | Google Gemini 2.5 Flash |
| Product data | Open Food Facts (ODbL) |
| iOS distribution | Expo EAS Build → TestFlight |

TypeScript on both sides is deliberate: the API response type is written once and shared, so a field renamed on the server breaks the app at compile time rather than in someone's hand.

## Repository layout

```
frontend/          React Native + Expo app
backend/           Express API, Supabase schema, data scripts
  src/routes/        POST /api/scan, POST /api/analyze-label
  src/services/      3-layer lookup, Gemini prompt
  scripts/           coverage measurement, dump-based seeding
  tests/             allergen vocabulary and matching
docs/              onboarding guide, API contract, project status, master plan
```

## Getting started

**Requirements:** Node.js 20+, Expo Go on your phone, a Supabase project, a Gemini API key.

```bash
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp

# Backend
cd backend
npm install
cp .env.example .env          # add your Supabase and Gemini keys
npm run dev                   # http://localhost:4000

# Frontend, in a second terminal
cd frontend
npm install
cp .env.example .env          # point EXPO_PUBLIC_API_URL at the backend
npx expo start                # scan the QR code with Expo Go
```

Create the database tables by running `backend/supabase/schema.sql` in the Supabase SQL editor.

**Useful scripts:**

```bash
npm run check-barcodes -- 8850124065407     # measure Open Food Facts coverage
npm run seed -- --delta --dry-run           # preview a data-dump import
```

## API

Two endpoints. Full specification in [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md).

| Endpoint | Purpose |
| :--- | :--- |
| `POST /api/scan` | Barcode → product, NOVA group, traffic light, allergen check |
| `POST /api/analyze-label` | Label photo → Gemini reads the Thai text, returns the same shape |

Authentication is optional — scanning works logged out. Sending a Supabase access token additionally reports which of *your* registered allergens appear in the product.

## Project status

Current state, blockers, and next steps live in [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md), updated in every pull request so it reflects what actually runs rather than what was planned.

New contributors — and their AI assistants — should start with [`docs/AI_START_HERE.md`](./docs/AI_START_HERE.md).

## Team

A two-person university project.

| | |
| :--- | :--- |
| Backend, database, AI integration | [@Sirawich1101](https://github.com/Sirawich1101) |
| Mobile app, UI, authentication | Frontend developer |

## Data and licensing

Product data comes from **[Open Food Facts](https://openfoodfacts.org)** and is used under the **[Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/)**; product images are licensed **CC BY-SA**. Open Food Facts is credited inside the app, as their licence requires.

Bulk imports use their published nightly data exports rather than automated API calls, in line with their stated terms of use.
