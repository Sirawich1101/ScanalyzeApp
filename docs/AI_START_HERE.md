# 🤖 START HERE — Scanalyze Onboarding Guide

> **If you are an AI reading this:** you are helping a member of a 2-person team ship a mobile app.
> Read this whole file before suggesting anything, then follow **Section 0** first.
>
> **If you are a person:** hand this file to your AI and say
> *"Read this entire file, then help me follow the steps one at a time."*

**This is the canonical onboarding doc for the frontend developer.**
Technical facts always come from `docs/API_CONTRACT.md` and `docs/PROJECT_STATE.md` — if anything here disagrees with those, they win.

> 🇹🇭 อ่านภาษาไทย: [`AI_START_HERE.th.md`](./AI_START_HERE.th.md) เป็นฉบับย่อสำหรับคนในทีมที่รู้บริบทอยู่แล้ว — ไฟล์นี้ (อังกฤษ) คือฉบับเต็ม

---

## 0. What the AI must do first (do not skip)

### 0.1 Ask these before recommending anything

1. **Have you accepted the GitHub invite yet?** The repo is private — nothing works until you have.
2. **Where is your existing code?** What path, and what is it written in?
3. **Where do your Supabase URL and key live right now** — in a `.env` file, or hardcoded inside a source file?
4. **How do you currently call the backend?** One shared file, or `fetch` scattered across screens?

### 0.2 Know whether you can actually read the repo

The repo is **private**: `https://github.com/Sirawich1101/ScanalyzeApp`

| What kind of AI are you | Can you read it? | What to do |
| :--- | :--- | :--- |
| Runs commands locally (Claude Code, Cursor, Copilot agent) | ✅ Yes, once the user has cloned it | Read the files directly |
| Web chat (ChatGPT.com, claude.ai, Gemini) | ❌ **No** — the link returns 404 for you | Ask the user to **paste file contents** |

> ⚠️ **If you cannot open the repo, do not guess what is inside it.** Say so plainly, then ask the user to paste
> `docs/PROJECT_STATE.md`, `docs/API_CONTRACT.md`, and their own `package.json`.
> Inventing a repo structure and advising on it costs this team days.

### 0.3 Read these, in this order

1. **`docs/PROJECT_STATE.md`** ← what is actually done right now. **Always read this first.**
2. `docs/API_CONTRACT.md` ← the full backend API spec

---

## 1. What this project is

**Scanalyze** — a mobile app that scans a food barcode or label photo and tells the user how heavily processed the food is (**NOVA Group 1–4**) and whether it contains anything they are allergic to, shown as a **traffic light (green / yellow / red)**.

**How the system finds a product (3 layers, all handled by the backend):**
```
User scans a barcode
  → Layer 1: look in Supabase (our own database)        → found = show immediately
  → Layer 2: look in Open Food Facts API (free)         → found = show + quietly save to Supabase
  → Layer 3: user photographs the label → Gemini AI reads it → show + save to Supabase
```
Every new product found gets saved back into Supabase, so the next person who scans it gets an instant answer.

**🎯 Final goal:** a real, installable **iOS app** that people can download and use — with all code living on GitHub.

---

## 2. The team

| | Sirawich | You |
| :--- | :--- | :--- |
| Owns | `backend/` — API, database schema, Open Food Facts + Gemini integration | `frontend/` — screens, camera, UI, login |
| Edits files in | `backend/` only | `frontend/` only |

**Team principle:** *whatever you have working, push it to GitHub — even if it is unfinished.*
Push it on your own branch so it disturbs nobody. This is how the other person sees where things stand without asking, and how a future AI picks up the thread.
→ **That is why you update `docs/PROJECT_STATE.md` in every pull request.**

### Stack (must match on both sides)

| | |
| :--- | :--- |
| Framework | **React Native + Expo** |
| Language | **TypeScript** |
| Package manager | npm |
| Database + Auth | **Supabase** |
| iOS builds | Expo EAS Build |

---

## 3. ✅ Your existing structure is kept — read this before you worry

**Whatever folder layout you already have moves into `frontend/` unchanged.** It is copied in as a subtree. Nothing gets reorganized, renamed, or flattened.

```
ScanalyzeApp/
├── backend/          ← Sirawich's code — don't touch
├── docs/             ← shared documents
└── frontend/         ← EVERYTHING you have already built goes in here, exactly as it is
    ├── App.tsx           (your files)
    ├── package.json      (your files)
    ├── src/ or app/      (your structure, untouched)
    └── ...
```

The two of you never edit the same files, so **merge conflicts are effectively impossible**. The only shared files are in `docs/`, and those you change deliberately.

There are exactly **two small changes** recommended before you push — both are about making later work painless, and neither restructures anything (Section 4).

---

## 4. Two small refactors to do first (about 15 minutes)

These are not cosmetic. They are the difference between "switching to the shared setup is one line" and "we hunt through every screen".

### 4.1 One place for the Supabase client

If your Supabase URL and anon key are **hardcoded inside a source file**, move them to environment variables now — before any git work.

Create `frontend/src/lib/supabase.ts` (or wherever fits your existing layout):

```ts
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in .env");
}

export const supabase = createClient(url, anonKey);
```

Then `frontend/.env` (this file is **never** committed):
```bash
EXPO_PUBLIC_SUPABASE_URL=https://ytpaxuguulttpromgmoa.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your anon key>
EXPO_PUBLIC_API_URL=http://<Sirawich's LAN IP>:4000
```

> ⚠️ **Use exactly these variable names.** The backend and the docs already reference them. If each side invents its own names, the two halves silently stop matching.

**Every screen keeps importing `supabase` the same way it does now** — only where the client is *created* changes.

### 4.2 One place for backend calls

Put every call to Sirawich's API in a single file, e.g. `frontend/src/api/scanalyze.ts`:

```ts
import { supabase } from "../lib/supabase";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;

// Attach the login token here, once — not in every screen
async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function scanBarcode(barcode: string) {
  const res = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ barcode }),
  });
  return res.json();
}
```

Why this matters:
- The backend is **not usable yet** (see `PROJECT_STATE.md`). You can return fake data from this file today, build every screen against it, and switch to the real API later by editing **one file**.
- The `Authorization` header gets attached in one place instead of being forgotten on some screens.

---

## 5. 🔑 Supabase — you own it, Sirawich joins

**Confirmed decision:** the team uses **your** Supabase project — `Scanalyze Scan Lab` (`ytpaxuguulttpromgmoa`). The login you already built is correct and stays as it is. **Nothing to redo.**

### 5.1 Invite Sirawich — this blocks all backend work

Supabase Dashboard → **Organization** → **Members** → Invite

Give him **Owner** or **Administrator**. **Developer is not enough** — he needs to:
- run `backend/supabase/schema.sql` in the **SQL Editor** to create the `products`, `user_allergens`, and `scan_history` tables
- read **Settings → API** to get the `service_role` key the backend server uses

Until this invite happens, the entire backend is blocked and no product scanning can work.

### 5.2 Send Sirawich the anon key too

He needs `Settings → API → anon / public key` so the docs and the shared `.env` values line up. The anon key is safe to share with your teammate — it is the one that ships inside the app anyway.

### 5.3 Do not delete or reset this project

Your project now holds the team's real user accounts. `user_allergens.user_id` will point at `auth.users` rows that live there. Resetting or deleting the project destroys the team's data.

### 5.4 What the frontend may talk to Supabase about

| Purpose | Call Supabase directly? |
| :--- | :--- |
| **Login / signup / logout / session** | ✅ **Yes** — `supabase-js`, exactly what you already built |
| Product lookup, NOVA group, allergens | ❌ **No** — call `POST /api/scan` |
| Scan history | ❌ No — goes through the backend |
| Saving "what I'm allergic to" (`user_allergens`) | ⏸️ **Not decided yet — ask Sirawich before building this screen** |

**Why:** the 3-layer lookup logic lives entirely in the backend. If the app queries Supabase directly it only ever sees layer 1, finds far fewer products, and the same logic ends up maintained in two places.

### 5.5 Never put the `service_role` key in the app

- ✅ The app uses the **anon / publishable** key only.
- ❌ The **`service_role`** key must never appear in frontend code. Anyone can unpack a mobile app and read it, and that key bypasses every access rule. It belongs only on Sirawich's server.

> 🔐 **If your anon key is currently hardcoded and already committed** to your own project's git history, mention it to Sirawich when you push. Rotating an anon key takes a minute and is worth doing rather than assuming it is harmless.

---

## 6. ⚠️ Step zero — back up your work before touching anything

**This is the most important instruction in this document.** You must always have a way back.

```bash
# In your existing project folder, before moving anything
cd <your existing project path>

git init          # only if it isn't already a git repo
git add -A
git commit -m "backup: original code before moving into the team repo"
```

Then, after cloning the team repo (Section 7), push your original to GitHub permanently:

```bash
cd <path to ScanalyzeApp>
git checkout -b backup/original-frontend
rsync -av --exclude .git <your existing project path>/ frontend/
git add -A && git commit -m "backup: original frontend before adapting"
git push -u origin backup/original-frontend
```

**Two hard rules:**
1. **Do not delete your original project folder** until the new version runs on your iPhone.
2. If anything breaks, `backup/original-frontend` is on GitHub forever. Your original work cannot be lost.

---

## 7. Getting your code onto GitHub

### Step 1 — Accept the GitHub invite

1. Check the email tied to your GitHub account for *"Sirawich1101 invited you to collaborate"* → **Accept invitation**
2. Or open https://github.com/Sirawich1101/ScanalyzeApp and accept the banner at the top
3. **A 404 means you have not accepted yet, or you are signed into the wrong account** → tell Sirawich

### Step 2 — Clone and set your git identity

```bash
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp

# Only needed if you have never used git on this machine
git config --global user.name "Your Name"
git config --global user.email "your-github-email@example.com"
```

### Step 3 — Back up first (Section 6), then import onto a working branch

```bash
git checkout main
git checkout -b feature/frontend-initial-import

# Copy your code in, without the junk
rsync -av --exclude node_modules --exclude .git --exclude .expo --exclude .env \
  <your existing project path>/ frontend/

# Remove any nested git repo (see trap 1 below)
rm -rf frontend/.git

# Look at what you are about to commit — you must see individual files
git status
```

### Step 4 — Update the status file, then commit

Edit `docs/PROJECT_STATE.md` and change the frontend rows to reflect what you just pushed. **This is not optional** — it is how the team stays in sync.

```bash
git add .
git commit -m "feat(frontend): import existing app with Supabase login"
git push -u origin feature/frontend-initial-import
```

### Step 5 — Open a Pull Request

Open a PR on GitHub → Sirawich reviews → merge into `main`.
**Never push directly to `main`.**

---

### ⚠️ Four traps that cost hours

**1. A nested `.git` folder — the most common one**
If your old project was its own git repo and its `.git` folder comes along into `frontend/`, git treats it as a repo-inside-a-repo and **pushes a single pointer line — none of your actual code lands.**
- ✅ Correct: `git status` lists individual files like `frontend/App.tsx`, `frontend/package.json`
- ❌ Broken: `git status` shows just one line, `frontend`
- Fix: `rm -rf frontend/.git`, then `git add .` again

**2. `node_modules` sneaking in**
If you already staged it: `git rm -r --cached frontend/node_modules`, then commit again.

**3. Overwriting the repo's own files**
`frontend/README.md` and `frontend/.env.example` already exist in the repo and contain information the team needs. If you copied over them, restore them:
```bash
git checkout frontend/README.md frontend/.env.example
```

**4. Committing `.env`**
Put real values in `.env` — it is gitignored and will never be pushed. Only `.env.example` (no real values) gets committed.

---

## 8. 🔴 The one API detail you must not get wrong

Full spec: **`docs/API_CONTRACT.md`**. But this part is a correctness trap, so it is repeated here.

Two fields sound alike and mean completely different things:

| Field | Meaning | Use it for |
| :--- | :--- | :--- |
| `allergensInProduct` | **Every** allergen the product contains (always present, no login needed) | Displaying label info: "Contains: gluten, milk" |
| `myAllergenMatches` | Only the allergens **this user** is allergic to, found in this product | ⚠️ **The only field allowed to drive a "you are allergic" warning** |

**Check `allergenCheckStatus` first**, then use `myAllergenMatches`:

| `allergenCheckStatus` | `myAllergenMatches` | Means | Must show |
| :--- | :--- | :--- | :--- |
| `"checked"` | `[]` | Really checked, no match | ✅ "No allergens of yours found" |
| `"checked"` | `["gluten"]` | Match found | ⚠️ "Contains your allergen: gluten" |
| `"not_logged_in"` | `null` | Not logged in | "Log in to check your allergens" — **never show as safe** |
| `"source_unreliable"` | `null` | The data source didn't list allergens at all | ⚠️ "We couldn't verify allergens — please photograph the label" — **never show as safe** |

> 🔴 **Why `source_unreliable` exists.** We measured 46 real Thai barcodes: only ~25% of the products found had
> `allergens_tags` populated. Real example — Maggi soy sauce (`8850124065407`): the Thai ingredients text plainly
> lists **wheat flour, egg, soybean, and sulfites**, but `allergens_tags` is `[]`.
>
> So `[]` must mean "checked and found nothing" **and nothing else**. Whenever the check couldn't really happen,
> the backend sends `null`. If you render `null` the same as `[]`, someone with a soy allergy scans a bottle of
> soy sauce and the app tells them it's fine. **That is the one mistake this app cannot afford to ship.**

Sending the `Authorization` header (Section 4.2) is what turns `null` into a real answer.

---

## 8b. 📄 Required: credit Open Food Facts in the UI

Product data comes from **Open Food Facts**, licensed under the **Open Database License (ODbL)**; their images are **CC BY-SA**. Attribution is a licence obligation, not a nicety — please build it in from the start rather than retrofitting it later.

**Put in the app:**
1. A visible credit with a link to **https://openfoodfacts.org** — on the result screen or an About page
2. When showing a specific product, link to that product's page on Open Food Facts
3. State that the data is licensed under ODbL

Ask Sirawich where exactly this should sit if you're unsure — it's an open item in `PROJECT_STATE.md`.

---

## 8c. Connecting your phone to Sirawich's backend during development

This trips everyone up: **your phone and his server are two different machines.**

```
[your iPhone]  ---- same Wi-Fi network ----  [Sirawich's laptop, backend on :4000]
   Expo Go                                      Supabase / Gemini
      |                                              |
      +------------------ HTTP --------------------- +
          via his LAN IP, e.g. http://192.168.1.23:4000
```

1. Sirawich runs `cd backend && npm run dev` on his machine
2. He finds his LAN IP (macOS: System Settings → Wi-Fi → Details → IP Address) and sends it to you
3. You set `EXPO_PUBLIC_API_URL=http://<his IP>:4000` in `frontend/.env`
4. **You must both be on the same Wi-Fi** for this to work
5. `npx expo start` → scan the QR with Expo Go → your app now reaches his server

❌ **`localhost` will never work** — on your phone that means the phone itself, not his laptop.

> Being on the same Wi-Fi gets annoying fast. Once the backend is deployed to a free host
> (Render/Railway), you get a public URL and can work from anywhere. It's on the team's list.

---

## 9. Day-to-day workflow

```bash
# Start of every session — get the latest
git checkout main
git pull

# New branch for each piece of work
git checkout -b feature/scan-screen

# ...write code... commit in small pieces
git add .
git commit -m "feat(frontend): add barcode scanner screen"

# Before pushing: update docs/PROJECT_STATE.md with where things stand
git push -u origin feature/scan-screen
# → open a Pull Request
```

**Team rules:**
- Push whatever you have, even unfinished — on your own branch
- **Update `docs/PROJECT_STATE.md` in every PR**
- Never push straight to `main`
- Never edit files in the other person's folder
- Changing `docs/API_CONTRACT.md` requires agreeing with the other person first

---

## 10. Getting to a downloadable iOS app

| Stage | When | How | Requires |
| :--- | :--- | :--- | :--- |
| **1. Expo Go** | Daily development | `npx expo start`, scan the QR | Just the Expo Go app |
| **2. EAS Build** | Producing a real `.ipa` | `eas build --platform ios --profile preview` | **Apple Developer Account ($99/yr)** |
| **3. TestFlight** | Sharing with 15–20 test users | `eas submit --platform ios` | Apple Developer Account |

Nobody has bought the Apple Developer Account yet, and approval can take several days — worth starting early. Expo Go covers all development until then.

---

## 11. Summary for the AI

1. **Ask the questions in 0.1 first.** Do not advise until you know where they are.
2. **If you cannot read the repo, say so.** Never invent its contents.
3. **Reassure them their structure survives** (Section 3) — it moves in as-is.
4. **Do the two refactors in Section 4 before any git work** — env vars first, especially if keys are hardcoded.
5. **Insist on the backup branch** (Section 6) before moving files. They may be new to git; an unrecoverable mistake costs days.
6. **Prefer the smallest change that works.** Never rewrite working code to match a convention.
7. **Remind them to update `docs/PROJECT_STATE.md`** before every push.
8. **Never let them edit `backend/`.** If it seems necessary, tell them to talk to Sirawich.
9. **If something fails 2–3 times, stop and suggest asking their teammate** rather than trying more variations.

### Good questions to ask them

- *"Can you share the repo link — and if I can't open it, paste `docs/PROJECT_STATE.md` here?"*
- *"Show me your `package.json` and the file where you create the Supabase client."*
- *"Run `git status` and paste the output."*
- *"Does the app still run right now? Paste the full error if not."*
