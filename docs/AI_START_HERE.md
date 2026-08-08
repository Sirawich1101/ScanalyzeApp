# 🤖 AI อ่านตรงนี้ก่อน — คู่มือเข้าร่วมโปรเจกต์ Scanalyze

> **ถ้าคุณคือ AI ที่กำลังอ่านไฟล์นี้:** คุณกำลังช่วยสมาชิกทีม 2 คนทำโปรเจกต์แอปมือถือ
> อ่านไฟล์นี้ให้จบก่อนแนะนำอะไร แล้วทำตาม "สิ่งที่คุณต้องทำเป็นอย่างแรก" ในหัวข้อ 0
>
> **ถ้าคุณคือคน:** โยนไฟล์นี้ให้ AI อ่าน แล้วบอกว่า *"อ่านไฟล์นี้ทั้งหมด แล้วช่วยฉันทำตามขั้นตอน"*

---

## 0. สิ่งที่ AI ต้องทำเป็นอย่างแรก (ห้ามข้าม)

### 0.1 ถามก่อนว่าผู้ใช้อยู่ในสถานะไหน

ถามคำถามนี้ก่อนแนะนำอะไรทั้งสิ้น:
1. **กดรับ invite ของ GitHub แล้วหรือยัง?** (repo เป็น private เข้าไม่ได้ถ้ายังไม่รับ)
2. **มีโค้ดที่ทำไว้อยู่แล้วไหม?** ถ้ามี อยู่ที่ path ไหน เขียนด้วยอะไร
3. **เคยไปแตะ Supabase มาหรือเปล่า?** สร้าง project ของตัวเองไว้ไหม (สำคัญมาก ดูหัวข้อ 4)

### 0.2 คุณอ่าน repo ได้จริงหรือเปล่า — ต้องรู้ตัว

repo นี้เป็น **private** อยู่ที่ `https://github.com/Sirawich1101/ScanalyzeApp`

| คุณเป็น AI แบบไหน | อ่าน repo ได้ไหม | ต้องทำยังไง |
| :--- | :--- | :--- |
| รันคำสั่งในเครื่องได้ (Claude Code, Cursor, Copilot agent) | ✅ ได้ ถ้าผู้ใช้ clone มาแล้ว | อ่านไฟล์ในเครื่องได้เลย |
| เว็บแชท (ChatGPT.com, claude.ai, Gemini) | ❌ **ไม่ได้** เปิดลิงก์แล้วจะเจอ 404 | ต้องให้ผู้ใช้ **ก๊อปเนื้อหาไฟล์มาวาง** |

> ⚠️ **ถ้าคุณเปิดลิงก์ repo ไม่ได้ ห้ามเดาว่าในนั้นมีอะไร** ให้บอกผู้ใช้ตรงๆ ว่าอ่านไม่ได้
> แล้วขอให้เขาก๊อปเนื้อหา 3 ไฟล์นี้มาวาง: `docs/PROJECT_STATE.md`, `docs/API_CONTRACT.md`, และ `package.json` ของโค้ดเขาเอง
> การเดาโครงสร้าง repo แล้วแนะนำผิด = ทีมเสียเวลาเป็นวัน

### 0.3 อ่านไฟล์เหล่านี้ก่อนแนะนำงาน

เรียงตามลำดับความสำคัญ:
1. **`docs/PROJECT_STATE.md`** ← สถานะล่าสุด งานถึงไหนแล้ว **อ่านอันนี้ก่อนเสมอ**
2. `docs/API_CONTRACT.md` ← สเปก API ระหว่าง frontend/backend
3. `COLLABORATION_GUIDE.md` ← Git workflow เต็ม
4. `Scanalyze_Master_Plan.md` ← แผนงานทั้งหมด 5 Phase

---

## 1. โปรเจกต์นี้คืออะไร

**Scanalyze** — แอปมือถือสแกนบาร์โค้ด/ฉลากอาหาร → บอกผู้ใช้ว่าอาหารนั้นแปรรูปมากแค่ไหน (NOVA Group 1-4) และมีสารที่ผู้ใช้แพ้หรือไม่ แสดงผลเป็นสีไฟจราจร (เขียว/เหลือง/แดง)

**วิธีทำงานของระบบ (3 ชั้น):**
```
ผู้ใช้สแกนบาร์โค้ด
  → ชั้น 1: ค้นใน Supabase (ฐานข้อมูลของทีม)  → เจอ = แสดงผลทันที
  → ชั้น 2: ค้น Open Food Facts API (ฟรี)      → เจอ = แสดงผล + แอบเซฟลง Supabase
  → ชั้น 3: ให้ผู้ใช้ถ่ายรูปฉลาก → Gemini AI อ่าน → แสดงผล + เซฟลง Supabase
```
ทุกครั้งที่เจอสินค้าใหม่จะเซฟกลับเข้า Supabase เพื่อให้คนถัดไปที่สแกนสินค้าเดียวกันได้ผลทันที

**🎯 เป้าหมายปลายทาง:** แอป iOS ที่**ดาวน์โหลดติดตั้งใช้งานได้จริง** โดยโค้ดทั้งหมดอยู่บน GitHub

---

## 2. ทีมและวิธีทำงานร่วมกัน

| | Sirawich | เพื่อน |
| :--- | :--- | :--- |
| ดูแล | `backend/` — API, ฐานข้อมูล, เชื่อม Gemini/Open Food Facts | `frontend/` — หน้าจอแอป, กล้อง, UI |
| แก้ไฟล์ในโฟลเดอร์ | `backend/` เท่านั้น | `frontend/` เท่านั้น |

**หลักการของทีม:** *ใครทำอะไรได้แค่ไหน ให้ push ขึ้น GitHub ไว้เสมอ* แม้ยังไม่เสร็จ
เพราะอีกคนจะได้เห็นของล่าสุด และคนที่มาทำต่อ (หรือ AI) อ่านแล้วรู้ทันทีว่าถึงไหนแล้ว
→ **นี่คือเหตุผลที่ต้องอัปเดต `docs/PROJECT_STATE.md` ทุกครั้งที่เปิด PR**

### Tech stack ที่ต้องตรงกัน

| อะไร | ต้องใช้ |
| :--- | :--- |
| Framework | **React Native + Expo** |
| ภาษา | **TypeScript** (ไม่ใช่ JavaScript) |
| Package manager | npm |
| ฐานข้อมูล | Supabase (PostgreSQL) |
| Build แอป iOS | Expo EAS Build |

---

## 3. ⚠️ ขั้นตอนที่ 0 — สำรองโค้ดเดิมก่อนแตะอะไรทั้งสิ้น

**นี่คือคำสั่งที่สำคัญที่สุดในเอกสารนี้** ถ้าโค้ดที่ทำมาต้องปรับให้เข้ากับโปรเจกต์ ต้องมีทางถอยกลับเสมอ

```bash
# ทำในโฟลเดอร์โปรเจกต์เดิมของคุณ (ก่อนย้ายอะไรทั้งนั้น)
cd <path โปรเจกต์เดิมของคุณ>

# ถ้ายังไม่เคยเป็น git repo ให้ init ก่อน
git init
git add -A
git commit -m "backup: โค้ด original ก่อนย้ายเข้าโปรเจกต์กลาง"
```

จากนั้น **push ต้นฉบับขึ้น GitHub เก็บไว้ถาวร** (ทำหลัง clone repo กลางแล้ว — ดูหัวข้อ 5):
```bash
cd <repo กลาง ScanalyzeApp>
git checkout -b backup/original-frontend
# ก๊อปโค้ดเดิมทั้งดุ้นเข้ามา (รวม node_modules ก็ได้ ไม่เป็นไร .gitignore จะกันเอง)
git add -A && git commit -m "backup: โค้ด frontend original ก่อนปรับ"
git push -u origin backup/original-frontend
```

**กฎเหล็ก 2 ข้อ:**
1. **ห้ามลบโฟลเดอร์โปรเจกต์เดิมในเครื่อง** จนกว่าเวอร์ชันใหม่จะรันบน iPhone ได้จริง
2. ถ้าปรับแล้วพัง → กลับไปที่ branch `backup/original-frontend` ได้ตลอด ของเดิมไม่หายไปไหน

---

## 4. 🔴 Supabase — จุดที่ชนกันได้ อ่านให้ดี

Supabase เป็นงานของ **Sirawich** แต่ถ้าเพื่อนไปแตะมาแล้วก็ไม่ได้แปลว่าเสียเปล่า แค่ต้องจัดให้ถูกที่

### กฎข้อ 1: ต้องมี Supabase project เดียวเท่านั้น

ทั้งทีมใช้ **project เดียวกัน** ที่ Sirawich เป็นเจ้าของ
- ถ้าเพื่อน**สร้าง project ของตัวเองไว้แล้ว** → **อย่าเพิ่งลบ** ให้แจ้ง Sirawich พร้อมบอก project ref (ตัวอักษรใน URL เช่น `abcdefgh`) แล้วหยุดเขียนข้อมูลลงตัวนั้น
- Sirawich จะเชิญเพื่อนเข้า project กลางแทน (Supabase Dashboard → Organization → Members)
- เหตุผล: ถ้ามี 2 ฐานข้อมูล ข้อมูลสินค้าจะแยกกันคนละที่ สแกนแล้วผลไม่ตรงกัน แก้ยากมากตอนหลัง

### กฎข้อ 2: frontend ใช้ Supabase ได้แค่เรื่องเดียว

| ใช้ทำอะไร | frontend ต่อ Supabase ตรงได้ไหม |
| :--- | :--- |
| **Login / สมัครสมาชิก (Supabase Auth)** | ✅ ได้ ใช้ `supabase-js` ในแอปได้เลย |
| ค้นหาสินค้า / ดึงข้อมูล NOVA / สารก่อภูมิแพ้ | ❌ **ห้าม** ต้องเรียกผ่าน backend API เท่านั้น |
| บันทึกประวัติการสแกน | ❌ ห้าม ผ่าน backend |

**เหตุผล:** logic 3 ชั้น (Supabase → Open Food Facts → Gemini) อยู่ที่ backend ทั้งหมด ถ้า frontend ไปดึงตรงจะได้แค่ชั้นเดียว เจอสินค้าน้อยกว่ามาก และ logic จะกระจายอยู่ 2 ที่ แก้ทีต้องแก้สองรอบ

> **ถ้าเพื่อนทำ login ด้วย supabase-js ไว้แล้ว → ใช้ได้เลย ไม่ต้องรื้อ** แค่ต้องเปลี่ยนไปชี้ project กลาง
> **ถ้าเพื่อนทำหน้าค้นหาสินค้าที่ดึงจาก Supabase ตรงๆ ไว้ → ต้องเปลี่ยนมาเรียก `POST /api/scan` แทน** (UI ไม่ต้องรื้อ เปลี่ยนแค่ตรงที่ดึงข้อมูล)

### กฎข้อ 3: key ที่ใช้ได้ในแอปมือถือ

- ✅ frontend ใช้ได้เฉพาะ **anon/publishable key** เท่านั้น
- ❌ **ห้ามเอา `service_role` key ใส่ในแอปมือถือเด็ดขาด** — คนอื่นแกะแอปแล้วเห็นได้ จะเข้าถึงฐานข้อมูลได้ทั้งหมด key ตัวนี้อยู่ฝั่ง backend เท่านั้น

---

## 5. เริ่มยังไง — ตั้งแต่กดรับ invite

### ขั้นที่ 1: รับคำเชิญ GitHub

repo เป็น private ต้องรับคำเชิญก่อน:
1. เช็คอีเมลที่ผูกกับ GitHub → หาเมล *"Sirawich1101 invited you to collaborate"* → กด **Accept invitation**
2. หรือเข้า https://github.com/Sirawich1101/ScanalyzeApp ตรงๆ แล้วกดปุ่มรับคำเชิญด้านบน
3. ถ้าเข้าแล้วขึ้น **404** = ยังไม่ได้รับคำเชิญ หรือล็อกอินผิดบัญชี → ทักบอก Sirawich

### ขั้นที่ 2: Clone repo กลาง

```bash
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp
```

ตั้งชื่อผู้ใช้ git ถ้ายังไม่เคยตั้ง (ไม่งั้น commit ไม่ผ่าน):
```bash
git config --global user.name "ชื่อคุณ"
git config --global user.email "อีเมลที่ใช้กับ GitHub"
```

### ขั้นที่ 3: ประเมินโค้ดเดิมว่าเข้ากับโปรเจกต์ไหม

**ให้ AI ช่วยเช็คตารางนี้ก่อนย้ายอะไร:**

| สิ่งที่เจอในโค้ดเดิม | เข้ากันไหม | ต้องทำอะไร |
| :--- | :--- | :--- |
| React Native + Expo + TypeScript | ✅ เข้าเลย | ย้ายเข้า `frontend/` ได้ทันที (หัวข้อ 6) |
| React Native + Expo แต่เป็น JavaScript (.js/.jsx) | 🟡 ปรับได้ ไม่ต้องรื้อ | เปลี่ยนนามสกุลเป็น `.tsx` ทีละไฟล์ แล้วค่อยใส่ type — **ทำทีละไฟล์ ไม่ต้องแปลงรวดเดียว** แอปยังรันได้ระหว่างทาง |
| React Native CLI (ไม่ใช่ Expo) | 🟡 ปรับได้ | โค้ดหน้าจอ (component) ใช้ต่อได้เกือบทั้งหมด ก๊อปเข้า Expo project ใหม่แล้วลง library ที่ขาด |
| Flutter / SwiftUI / ภาษาอื่น | 🔴 ใช้ต่อไม่ได้ | **หยุด ทัก Sirawich ก่อน** อย่าเพิ่งเขียนใหม่เอง — แต่ดีไซน์/หน้าตาที่ออกแบบไว้ใช้เป็นต้นแบบได้ |
| เว็บ React ธรรมดา (ไม่ใช่ mobile) | 🟡 ปรับได้บางส่วน | logic ใช้ต่อได้ แต่ component ต้องเขียนใหม่เป็น React Native (`<div>` → `<View>`, `<p>` → `<Text>`) |

**หลักการปรับ: อย่ารื้อทั้งหมดทีเดียว** ทำทีละส่วนแล้วเช็คว่ายังรันได้ ถ้าพังจะรู้ว่าพังตรงไหน

---

## 6. เอาโค้ดขึ้น GitHub

### กรณี A — มีโค้ดทำไว้แล้ว

```bash
cd ScanalyzeApp

# 1. สำรองต้นฉบับก่อน (ดูหัวข้อ 3) — ห้ามข้าม
git checkout -b backup/original-frontend
rsync -av --exclude .git <path เก่า>/ frontend/
git add -A && git commit -m "backup: โค้ด frontend original"
git push -u origin backup/original-frontend

# 2. กลับมา main แล้วสร้าง branch ทำงานจริง
git checkout main
git checkout -b feature/frontend-initial-import

# 3. ก๊อปโค้ดเข้ามาแบบสะอาด (ไม่เอา node_modules / .git / .expo / .env)
rsync -av --exclude node_modules --exclude .git --exclude .expo --exclude .env \
  <path เก่า>/ frontend/

# 4. ลบ .git ซ้อนถ้ามี (ดูกับดักข้อ 1 ด้านล่าง)
rm -rf frontend/.git

# 5. เช็คก่อน commit — ต้องเห็นไฟล์เป็นรายตัว
git status

# 6. อัปเดตสถานะโปรเจกต์ (สำคัญ! ทีมใช้ไฟล์นี้ดูว่าถึงไหนแล้ว)
#    แก้ docs/PROJECT_STATE.md → เปลี่ยนแถว "Frontend: โค้ดแอป" เป็นสถานะจริง

# 7. Commit + push
git add .
git commit -m "feat(frontend): import existing UI work"
git push -u origin feature/frontend-initial-import
```

### กรณี B — ยังไม่มีโค้ด เริ่มใหม่

```bash
cd ScanalyzeApp
git checkout -b feature/frontend-setup

cd frontend
npx create-expo-app@latest . --template blank-typescript
npm install
npx expo start          # สแกน QR ด้วยแอป Expo Go บน iPhone

cd ..
# แก้ docs/PROJECT_STATE.md ด้วย
git add .
git commit -m "feat(frontend): scaffold Expo TypeScript app"
git push -u origin feature/frontend-setup
```

### ขั้นสุดท้าย (ทั้งสองกรณี)

เปิด **Pull Request** บน GitHub → ให้ Sirawich review → Merge เข้า `main`
**ห้าม push ตรงเข้า `main` เด็ดขาด**

### ⚠️ กับดัก 4 ข้อที่ทำให้เสียเวลาเป็นชั่วโมง

**1. `.git` ซ้อนกัน (เจอบ่อยสุด)**
ถ้าโปรเจกต์เดิมเคยเป็น git repo แล้วลาก `.git` ติดเข้ามาใน `frontend/` → git จะมองว่าเป็น repo ซ้อน repo แล้ว **push ขึ้นไปได้แค่บรรทัดเดียว โค้ดจริงไม่ขึ้นเลยสักไฟล์**
- ✅ ถูก: `git status` เห็นไฟล์รายตัว เช่น `frontend/App.tsx`, `frontend/package.json`
- ❌ ผิด: เห็นแค่บรรทัดเดียวว่า `frontend`
- แก้: `rm -rf frontend/.git` แล้ว `git add .` ใหม่

**2. `node_modules` หลุดเข้าไป**
ถ้าเผลอ add ไปแล้ว: `git rm -r --cached frontend/node_modules` แล้ว commit ใหม่

**3. ก๊อปทับไฟล์ของ repo**
`frontend/README.md` กับ `frontend/.env.example` มีอยู่แล้วใน repo ถ้าก๊อปทับให้เก็บของ repo ไว้:
```bash
git checkout frontend/README.md frontend/.env.example
```

**4. ห้าม commit ไฟล์ `.env`**
ใส่ค่าจริงใน `.env` ได้ แต่มันจะไม่ถูก push (repo ignore ไว้แล้ว) ตัวที่ push คือ `.env.example`

---

## 7. API ที่ backend ส่งมาให้ (สร้าง UI ตามนี้ได้เลย)

Base URL: อ่านจาก `process.env.EXPO_PUBLIC_API_URL` ในไฟล์ `frontend/.env`

> ⚠️ ค่า `192.168.1.23` ใน `.env.example` เป็น**ตัวอย่างปลอม** ต้องขอ IP จริงจาก Sirawich
> และห้ามใช้ `localhost` เพราะมือถือกับ backend อยู่คนละเครื่อง

### `POST /api/scan` — ส่งบาร์โค้ดไปค้นหา

Request: `{ "barcode": "8850188800010" }`

เจอสินค้า:
```json
{
  "found": true,
  "product": {
    "barcode": "8850188800010",
    "name": "ชื่อสินค้า",
    "imageUrl": "https://...",
    "ingredients": ["น้ำตาล", "แป้งสาลี"],
    "novaGroup": 4,
    "trafficLight": "red",
    "allergensFound": ["กลูเตน", "นม"],
    "source": "supabase"
  }
}
```

ไม่เจอสินค้า → ต้องพาผู้ใช้ไปหน้าถ่ายรูปฉลาก:
```json
{ "found": false, "message": "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน" }
```

### `POST /api/analyze-label` — ส่งรูปฉลากให้ AI อ่าน

Request: `multipart/form-data` ฟิลด์ชื่อ `image` (ไฟล์รูป jpg/png)

```json
{
  "ingredients": ["น้ำตาล", "แป้งสาลี"],
  "novaGroup": 4,
  "trafficLight": "red",
  "allergensFound": ["กลูเตน"],
  "rawText": "ข้อความที่ AI อ่านได้จากภาพ"
}
```

### ตอน error (ทั้งสอง endpoint)

```json
{ "error": "server_error", "message": "เกิดข้อผิดพลาดในระบบ" }
```
ค่า `error` ที่เจอได้: `invalid_barcode`, `image_missing`, `image_unreadable`, `server_error`
→ เอา `message` ไปโชว์ผู้ใช้ได้เลย เป็นภาษาไทยอยู่แล้ว

### TypeScript type (ก๊อปไปใช้ได้เลย)

```ts
type NovaGroup = 1 | 2 | 3 | 4;
type TrafficLight = "green" | "yellow" | "red";

interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  allergensFound: string[];   // ชื่อภาษาไทยเสมอ เช่น ["กลูเตน", "นม"]
  source: "supabase" | "openfoodfacts" | "gemini";
}

interface ScanResponse {
  found: boolean;
  product?: Product;
  message?: string;
}

interface ApiError {
  error: string;
  message: string;
}
```

`trafficLight` เอาไปกำหนดสีบนหน้าจอได้ตรงๆ

> 💡 **ตอนนี้ backend ยังต่อฐานข้อมูลไม่ได้** (ดู `docs/PROJECT_STATE.md`) ยิง API จริงจะ error
> → สร้าง mock function ที่คืนค่าตามฟอร์แมตข้างบนไปก่อน ทำ UI ให้เสร็จได้เลยไม่ต้องรอ
> พอ backend พร้อมค่อยสลับไปเรียกของจริง (เปลี่ยนแค่ไฟล์เดียวถ้าแยก API layer ไว้ดีๆ)

---

## 8. จังหวะการทำงานประจำวัน

```bash
# ก่อนเริ่มงานทุกครั้ง — ดึงของล่าสุดมาก่อน
git checkout main
git pull

# สร้าง branch ใหม่ทุกครั้งที่จะทำงานชิ้นใหม่
git checkout -b feature/ชื่องานที่ทำ

# ...แก้โค้ด... แล้ว commit บ่อยๆ เป็นชิ้นเล็ก
git add .
git commit -m "feat(frontend): เพิ่มหน้าสแกนบาร์โค้ด"

# ก่อน push ทุกครั้ง — อัปเดต docs/PROJECT_STATE.md ว่าตอนนี้ถึงไหนแล้ว
git push -u origin feature/ชื่องานที่ทำ
# → เปิด PR บน GitHub
```

**กติกาที่ทั้งทีมต้องทำ:**
- ทำอะไรได้แค่ไหน **push ขึ้น GitHub ไว้เสมอ** แม้ยังไม่เสร็จ (ใช้ branch ของตัวเอง จะไม่ไปกวนใคร)
- **อัปเดต `docs/PROJECT_STATE.md` ทุก PR** — นี่คือวิธีที่อีกคนรู้ว่าถึงไหนแล้วโดยไม่ต้องถาม
- ห้าม push ตรงเข้า `main`
- ห้ามแก้ไฟล์ในโฟลเดอร์ของอีกฝ่าย
- จะแก้ `docs/API_CONTRACT.md` ต้องคุยกันก่อนเสมอ

---

## 9. เส้นทางไปสู่แอปที่ดาวน์โหลดได้จริง (iOS)

| ระดับ | ใช้ตอนไหน | ทำยังไง | ต้องมีอะไร |
| :--- | :--- | :--- | :--- |
| **1. Expo Go** | ระหว่างพัฒนา ใช้ทุกวัน | `npx expo start` → สแกน QR | แค่แอป Expo Go |
| **2. EAS Build** | อยากได้ไฟล์แอปจริง (.ipa) | `eas build --platform ios --profile preview` | **Apple Developer Account ($99/ปี)** |
| **3. TestFlight** | แจกให้คนทดสอบ 15-20 คน (UAT) | `eas submit --platform ios` → เพิ่มอีเมลผู้ทดสอบใน App Store Connect | Apple Developer Account |

**เส้นทางที่ทีมจะใช้:** Expo Go (dev) → EAS Build → TestFlight (ทดสอบจริง) → ส่งสอบจบ/นำเสนอ

> ⚠️ ยังไม่ได้สมัคร Apple Developer Account — ยิ่งสมัครเร็วยิ่งดี เพราะรออนุมัติหลายวัน
> ระหว่างรอ ใช้ Expo Go พัฒนาไปก่อนได้ ไม่ติดขัด

---

## 10. AI ควรแนะนำผู้ใช้ยังไง (สรุปสำหรับ AI)

1. **ถามสถานะก่อน** (หัวข้อ 0.1) อย่าเพิ่งแนะนำอะไรจนกว่าจะรู้ว่าเขาอยู่ตรงไหน
2. **ถ้าอ่าน repo ไม่ได้ บอกตรงๆ** แล้วขอให้ก๊อปไฟล์มาวาง — **ห้ามเดา**
3. **เช็คโค้ดเดิมก่อน** ว่าเข้ากับ stack ไหม (ตารางหัวข้อ 5.3) แล้วเลือกวิธีปรับที่**รื้อน้อยที่สุด**
4. **ย้ำเรื่องสำรองก่อนเสมอ** (หัวข้อ 3) ผู้ใช้อาจไม่ชินกับ git ถ้าพังแล้วกู้ไม่ได้จะเสียงานหลายวัน
5. **ถ้าเจอเรื่อง Supabase** ให้เช็คกฎ 3 ข้อในหัวข้อ 4 ทันที — นี่คือจุดที่ทีมชนกันได้มากที่สุด
6. **เตือนให้อัปเดต `docs/PROJECT_STATE.md`** ทุกครั้งก่อน push
7. **อย่าให้ผู้ใช้แก้ไฟล์ใน `backend/`** ถ้าคิดว่าจำเป็นจริงๆ ให้บอกไปคุยกับ Sirawich ก่อน
8. **ถ้าเจอปัญหาที่แก้ไม่ได้ใน 2-3 ครั้ง** ให้แนะนำว่าทักถามอีกคนในทีมดีกว่าลองต่อไปเรื่อยๆ

### คำถามที่ AI ควรถามเพื่อขอข้อมูลเพิ่ม

- *"ส่งลิงก์ repo มาได้ไหม / ถ้าเปิดไม่ได้ ก๊อปเนื้อหา `docs/PROJECT_STATE.md` มาวางหน่อย"*
- *"โค้ดที่ทำไว้อยู่ path ไหน ขอดู `package.json` หน่อย"*
- *"รัน `git status` แล้วก๊อปผลลัพธ์มาให้ดูหน่อย"*
- *"ตอนนี้แอปรันขึ้นไหม เจอ error อะไรบ้าง ก๊อปมาทั้งหมดเลย"*
