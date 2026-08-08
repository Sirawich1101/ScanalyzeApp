# Scanalyze — คู่มือส่งต่องาน Frontend เข้าโปรเจกต์กลาง

> **ไฟล์นี้เขียนไว้ให้ "โยนเข้า AI"** เพื่อขอความช่วยเหลือได้ทันที มีบริบทครบในตัวเอง
> บอก AI ว่า: *"อ่านไฟล์นี้ทั้งหมด แล้วช่วยฉันทำตามขั้นตอนทีละข้อ"*

> ⚠️ **สำคัญ — AI ที่คุณใช้เป็นแบบไหน**
> - **AI ที่รันคำสั่งในเครื่องได้** (Claude Code, Cursor, Copilot agent) → **แนะนำแบบนี้** มันรันคำสั่ง git ให้ได้จริง ลื่นที่สุด
> - **AI แบบเว็บแชท** (ChatGPT.com, claude.ai) → มันแตะไฟล์ในเครื่องคุณไม่ได้ ทำได้แค่บอกคำสั่ง **คุณต้องพิมพ์รันเองทุกบรรทัดใน Terminal แล้วก๊อปผลลัพธ์กลับไปให้มันดู**

---

## 1. โปรเจกต์นี้คืออะไร

**Scanalyze** — แอปมือถือสแกนบาร์โค้ด/ฉลากอาหาร → บอกผู้ใช้ว่าอาหารนั้นแปรรูปมากแค่ไหน (NOVA Group 1-4) และมีสารที่ผู้ใช้แพ้หรือเปล่า แสดงผลเป็นสีไฟจราจร (เขียว/เหลือง/แดง)

ทีมมี 2 คน:
- **Sirawich** — ดูแล backend ทั้งหมด (API, ฐานข้อมูล Supabase, เชื่อม Open Food Facts + Gemini AI)
- **คุณ (เพื่อน)** — ดูแล frontend/UI ทั้งหมด (หน้าจอแอป, ปุ่มกด, กล้องสแกน, Animation)

เป้าหมายปลายทาง: **แอป iOS ที่ติดตั้งได้จริงบนเครื่อง** (ผ่าน TestFlight ไม่ใช่แค่รันใน Expo Go)

---

## 2. Repo กลาง

```
https://github.com/Sirawich1101/ScanalyzeApp
```

**repo นี้เป็น private** — ต้องกดรับคำเชิญก่อน ไม่งั้น clone ไม่ผ่าน:
1. เช็คอีเมลที่ผูกกับ GitHub → หาเมลหัวข้อ *"Sirawich1101 invited you to collaborate"* → กด **Accept invitation**
2. หรือเข้า https://github.com/Sirawich1101/ScanalyzeApp ตรงๆ แล้วกดปุ่มรับคำเชิญที่ขึ้นด้านบน
3. ถ้าเข้าแล้วขึ้น **404** = ยังไม่ได้รับคำเชิญ หรือล็อกอินผิดบัญชี → ทักบอก Sirawich

โครงสร้าง repo:
```
ScanalyzeApp/
├── frontend/    ← ส่วนของคุณทั้งหมดต้องอยู่ในนี้
├── backend/     ← ของ Sirawich ห้ามแตะ
├── docs/API_CONTRACT.md    ← สเปก API (สรุปไว้ในหัวข้อ 4 แล้ว)
└── COLLABORATION_GUIDE.md  ← คู่มือ Git workflow เต็ม
```

**กติกา:** แก้ไฟล์เฉพาะใน `frontend/` เท่านั้น

---

## 3. Tech stack ที่ต้อง "ตรงกัน" กับทีม

| อะไร | ต้องใช้ |
| :--- | :--- |
| Framework | **React Native + Expo** |
| ภาษา | **TypeScript** (ไม่ใช่ JavaScript) — เพราะ backend ก็ TypeScript ทำให้ type ของข้อมูลตรงกันทั้งสองฝั่ง |
| Package manager | npm |

### ถ้าโค้ดที่ทำมาแล้วไม่ตรงสเปก ต้องแก้อะไร

- **เขียนเป็น JavaScript (.js/.jsx)** → เปลี่ยนไฟล์เป็น `.ts`/`.tsx` แล้วใส่ type โดยเฉพาะข้อมูลที่ได้จาก API (ก๊อป interface จากหัวข้อ 4 ไปใช้ได้เลย)
- **ไม่ได้ใช้ Expo (React Native CLI เปล่า)** → ต้องย้ายมา Expo เพราะทีม build iOS ด้วย Expo EAS Build
- **ใช้ framework อื่นไปเลย (Flutter, SwiftUI)** → ต้องเขียนใหม่ด้วย React Native — **ทักบอก Sirawich ก่อน อย่าตัดสินใจเอง**
- **ยังไม่ได้เริ่มเขียนอะไรเลย** → ข้ามไปหัวข้อ 5 กรณี B

---

## 4. API Contract — backend ส่งอะไรมาให้บ้าง

Base URL ตอน dev: backend รันอยู่ที่เครื่อง Sirawich เช่น `http://192.168.1.23:4000`
(Sirawich จะส่ง IP จริงให้ → เอาไปใส่ในไฟล์ `frontend/.env` เป็น `EXPO_PUBLIC_API_URL`)

### `POST /api/scan` — ส่งบาร์โค้ดไปค้นหาสินค้า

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

ไม่เจอสินค้า:
```json
{ "found": false, "message": "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน" }
```
→ ต้องพาผู้ใช้ไปหน้าถ่ายรูป แล้วเรียก endpoint ถัดไป

### `POST /api/analyze-label` — ส่งรูปฉลากให้ AI อ่าน

Request: `multipart/form-data` ฟิลด์ชื่อ `image` (ไฟล์รูป jpg/png)

Response:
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

HTTP 4xx/5xx จะได้หน้าตาแบบนี้เสมอ — ต้องทำ UI รองรับด้วย:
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

`trafficLight` เอาไปกำหนดสีบนหน้าจอได้ตรงๆ — เขียว/เหลือง/แดง

---

## 5. เอาโค้ดเข้า repo กลาง + push ขึ้น GitHub

### กรณี A — มีโค้ด frontend ทำไว้แล้ว

```bash
# 1. Clone repo กลาง (ต้องรับคำเชิญตามหัวข้อ 2 ก่อน)
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp

# 2. สร้าง branch ของตัวเองก่อนแตะอะไร
git checkout -b feature/frontend-initial-import

# 3. ก๊อปโค้ดเก่าเข้ามา (rsync จะไม่ลาก node_modules / .git / .expo / .env มาด้วย)
#    เปลี่ยน <path เก่า> เป็น path จริงของโปรเจกต์คุณ และอย่าลืม / ท้าย path
rsync -av --exclude node_modules --exclude .git --exclude .expo --exclude .env \
  <path เก่า>/ frontend/

# 4. ⚠️ เช็คว่าไม่มี .git ซ้อน (ดูคำอธิบายกับดักด้านล่าง)
rm -rf frontend/.git

# 5. ดูว่ากำลังจะ commit อะไรบ้าง — ต้องเห็นไฟล์เป็นรายตัว
git status

# 6. Commit + push
git add frontend/
git commit -m "feat(frontend): import existing UI work"
git push -u origin feature/frontend-initial-import
```

### กรณี B — ยังไม่ได้เริ่มเขียน เริ่มใหม่จากศูนย์

```bash
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp
git checkout -b feature/frontend-setup

cd frontend
npx create-expo-app@latest . --template blank-typescript
npm install
npx expo start        # สแกน QR ด้วย Expo Go บน iPhone เช็คว่ารันได้

cd ..
git add frontend/
git commit -m "feat(frontend): scaffold Expo TypeScript app"
git push -u origin feature/frontend-setup
```

### ขั้นสุดท้าย (ทั้งสองกรณี)

เปิด **Pull Request** บน GitHub → ให้ Sirawich review → Merge เข้า `main`
**ห้าม push ตรงเข้า `main` เด็ดขาด**

---

### ⚠️ กับดักที่ทำให้เสียเวลาเป็นชั่วโมง — อ่านให้จบ

**1. `.git` ซ้อนกัน (เจอบ่อยที่สุด)**
ถ้าโปรเจกต์เก่าของคุณเคยเป็น git repo ของตัวเอง แล้วลาก `.git` ติดเข้ามาใน `frontend/` → git จะมองว่าเป็น "repo ซ้อน repo" แล้ว **push ขึ้นไปได้แค่บรรทัดเดียว โค้ดจริงไม่ขึ้นเลยสักไฟล์**

*วิธีตรวจ:* รัน `git status` แล้วดูผลลัพธ์
- ✅ ถูกต้อง → เห็นไฟล์เป็นรายตัว เช่น `frontend/App.tsx`, `frontend/package.json`
- ❌ ผิด → เห็นแค่บรรทัดเดียวว่า `frontend` เฉยๆ

*วิธีแก้:* `rm -rf frontend/.git` แล้ว `git add frontend/` ใหม่

**2. ห้ามลาก `node_modules` เข้ามา**
ถ้าเผลอ add ไปแล้ว: `git rm -r --cached frontend/node_modules` แล้ว commit ใหม่

**3. ไฟล์ `README.md` กับ `.env.example` ใน `frontend/`**
repo มีให้อยู่แล้ว 2 ไฟล์นี้ ถ้าก๊อปทับไปให้ **เก็บของ repo ไว้** (มันมีข้อมูลที่ทีมต้องใช้) ถ้าเผลอทับแล้วกู้คืนด้วย:
```bash
git checkout frontend/README.md frontend/.env.example
```

**4. ห้าม commit ไฟล์ `.env`**
ใส่ค่าจริงใน `.env` ได้ แต่มันจะไม่ถูก push (repo กัน ignore ไว้แล้ว) ตัวที่ push คือ `.env.example` ที่ไม่มีค่าจริง

---

## 6. Checklist ก่อนบอกว่า "เสร็จแล้ว"

- [ ] รับคำเชิญ GitHub แล้ว clone ได้
- [ ] โค้ดเป็น TypeScript + Expo
- [ ] อยู่ในโฟลเดอร์ `frontend/` ของ repo กลาง ไม่ใช่ repo แยก
- [ ] `git status` เห็นไฟล์รายตัว ไม่ใช่บรรทัดเดียวว่า `frontend`
- [ ] ไม่มี `node_modules/`, `.env` ติดไปใน commit
- [ ] เรียก API จริงตามหัวข้อ 4 (mock ไปก่อนได้ถ้า backend ยังไม่พร้อม แต่อย่า hardcode ถาวร)
- [ ] ทดสอบเปิดผ่าน Expo Go บน **iPhone** ได้จริง (ทีมโฟกัส iOS)
- [ ] Push เป็น branch แยก + เปิด PR ไม่ push ตรง `main`

---

## 7. ถ้าไม่แน่ใจ

| เรื่อง | ทำยังไง |
| :--- | :--- |
| API / ข้อมูลที่ backend ส่งกลับ | อ่านหัวข้อ 4 ก่อน ยังไม่ชัดให้ถาม Sirawich — **อย่าเดา** |
| UI / UX / flow ของแอป | ตัดสินใจเองได้เลย |
| จะเปลี่ยน stack หรือทิศทางใหญ่ | คุยกับ Sirawich ก่อนเสมอ |
| git พัง / conflict / push ไม่ขึ้น | ก๊อป error ทั้งหมดให้ AI ดู อย่าลบโฟลเดอร์ทิ้งแล้วเริ่มใหม่ |
