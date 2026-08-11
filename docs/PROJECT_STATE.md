# สถานะโปรเจกต์ Scanalyze

> 📌 **กติกา: แก้ไฟล์นี้ทุกครั้งที่เปิด PR** — ใครทำอะไรเสร็จ/ติดตรงไหน อัปเดตที่นี่
> ไฟล์นี้คือ "ความจริงล่าสุด" ที่คนมาทำต่อ (หรือ AI) อ่านแล้วรู้ทันทีว่าถึงไหนแล้ว
> ไม่ต้องเขียนประวัติว่าใคร commit อะไร — `git log` มีอยู่แล้ว เขียนเฉพาะสิ่งที่ git บอกไม่ได้

**อัปเดตล่าสุด:** 11 สิงหาคม 2569

---

## 1. สรุป 10 วินาที

Backend มีโครงโค้ดครบและรันขึ้นได้ **แต่ยังต่อฐานข้อมูลไม่ได้จริง** (ยังไม่มีตาราง ยังไม่มี key)
Frontend **push ขึ้น GitHub แล้ว** (Expo + TypeScript, มี 5 หน้า: landing → login → about-you → health-goal → health-concerns)
⚠️ **แต่หน้า login ยังเป็น UI เปล่า ยังไม่ได้เรียก Supabase Auth จริง** — ที่เคยเขียนว่า "login เสร็จแล้ว" ในไฟล์นี้ไม่ตรงกับโค้ดที่ push มา
ยังไม่มีอะไร deploy ยังไม่มีแอปให้ดาวน์โหลด

**🔴 ตัวบล็อกใหญ่สุดตอนนี้:** Sirawich ยังไม่ได้เข้า Supabase project ของเพื่อน → Phase 1 เริ่มไม่ได้เลย

**🔴 ผลวัดจริงที่เปลี่ยนแผน (9 ส.ค.):** สแกนสินค้าไทยจริง 46 บาร์โค้ดจาก Open Food Facts
→ **มีแค่ 24% ที่ได้ NOVA group ใช้งานได้** แปลว่า **3 ใน 4 ครั้งที่ผู้ใช้สแกน ต้องตกไปที่ Gemini**
→ สมมติฐานใน master plan ที่ว่า Layer 2 แบกงานหลัก **ไม่จริง** ต้องสลับ Layer 3 ขึ้นมาเป็นทางหลัก (ดูหัวข้อ 4)

---

## 2. ตารางสถานะจริง (อย่าเชื่อคำว่า "เสร็จ" ถ้าไม่อยู่ในตารางนี้)

| ส่วน | สถานะ | หมายเหตุสำคัญ |
| :--- | :--- | :--- |
| โครงสร้าง repo + .gitignore | ✅ ใช้ได้ | |
| API Contract (`docs/API_CONTRACT.md`) | ✅ ตกลงแล้ว | frontend สร้าง UI ตามนี้ได้เลย |
| Backend: เซิร์ฟเวอร์ Express + TS | ✅ รันได้ | `npm run dev` → `/health` ตอบ `{"ok":true}` |
| Backend: `POST /api/scan` | ⚠️ โค้ดครบ แต่ยังใช้จริงไม่ได้ | เพราะ Supabase ยังไม่มีตาราง |
| Backend: `POST /api/analyze-label` | ⚠️ โค้ดครบ + prompt เขียนแล้ว แต่**ยังไม่เคยยิง Gemini จริง** | รอ `GEMINI_API_KEY` |
| Backend: prompt ของ Gemini | ✅ เขียนแล้ว ใช้เกณฑ์ NOVA สากลไปก่อน | `backend/src/services/geminiPrompt.ts` — พอได้เกณฑ์ UPF ของทีมแล้วแก้แค่ค่า `UPF_CRITERIA` ตัวเดียว มีทั้งแบบอ่านรูปและแบบอ่านข้อความ |
| Backend: สคริปต์ seed จาก data dump | ✅ เขียนแล้ว + ทดสอบแล้ว | `npm run seed -- --delta --dry-run` (รันได้เลยไม่ต้องมี key) |
| Backend: แปลงชื่อสารก่อภูมิแพ้เป็นไทย | ✅ เสร็จ + เทสต์แล้ว | `en:gluten` → `กลูเตน` |
| Backend: ตรวจ token + จับคู่สารที่ผู้ใช้แพ้ | ⚠️ **เขียนแล้ว ยังไม่เคยเทสต์กับ token จริง** | logic จับคู่เทสต์ผ่านแล้ว แต่ยังไม่เคยลองกับ Supabase JWT ของจริง (ยังเข้า project ไม่ได้) |
| **Supabase project** | ✅ มีแล้ว — **ของเพื่อน** | `Scanalyze Scan Lab` ref `ytpaxuguulttpromgmoa` |
| **Sirawich เข้า Supabase project** | ❌ **ยังไม่ได้เข้า — บล็อกทุกอย่าง** | ต้องได้สิทธิ์ **Owner/Administrator** (Developer ไม่พอ) |
| Frontend: โครง Expo + TypeScript | ✅ push แล้ว + ผ่าน typecheck/lint/expo-doctor | SDK 54, expo-router, strict TS, `npm run typecheck` และ `npm run lint` ผ่านทั้งคู่ |
| **Frontend: login ด้วย Supabase Auth** | 🔴 **ยังไม่ได้ทำจริง — มีแต่ช่องกรอกอีเมล** | กด Log In แล้วเด้งไปหน้าถัดไปเลย ไม่เคยเรียก `supabase.auth.*` ปุ่ม Google/Facebook/Apple ยังไม่ผูกอะไร → แปลว่าตอนนี้ยังไม่มี access token ส่งให้ backend ทุก scan จะได้ `not_logged_in` |
| Frontend: `lib/supabase.ts` อ่านค่าจาก `.env` | ✅ ย้ายแล้ว | เดิมฮาร์ดโค้ด URL + publishable key ไว้ในไฟล์ ตอนนี้ใช้ `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` และ throw ถ้าไม่มี |
| Frontend: types + ตัวเรียก API | ✅ มีแล้ว ยังไม่มีหน้าจอเรียกใช้ | `frontend/lib/types.ts` (ตรงกับ `docs/API_CONTRACT.md`) และ `frontend/lib/api.ts` (`scanBarcode`, `analyzeLabel` + แนบ Bearer token อัตโนมัติถ้าล็อกอินอยู่) |
| Frontend: ชื่อสารก่อภูมิแพ้ตรงกับ backend | ✅ แก้แล้ว | เดิมเก็บ `"Milk"`/`"Wheat"` ซึ่งไม่มีวันตรงกับ `"นม"`/`"กลูเตน"` ที่ backend ใช้ → ตอนนี้เก็บชื่อไทยตาม `frontend/lib/allergens.ts` |
| **Supabase: สร้างตารางจริง** | ❌ **ยังไม่ทำ** | `backend/supabase/schema.sql` เขียนไว้แล้วแต่**ยังไม่ได้รัน** ตาราง products/user_allergens/scan_history ยังไม่มี |
| **Backend: ไฟล์ `.env`** | ❌ **ยังไม่มี** | รอ `service_role` key จาก project เพื่อน |
| **Frontend: หน้าจอสแกน/แสดงผล** | ❌ ยังไม่มี | ยังไม่ได้ติดตั้ง `expo-camera` และยังไม่มีหน้าอ่านบาร์โค้ด/แสดงผล — จบ onboarding แล้วเด้งกลับหน้า landing (ยังไม่มีหน้า home) |
| Deploy backend ขึ้น cloud | ❌ ยังไม่ทำ | ตอนนี้เทสต์ได้เฉพาะ WiFi วงเดียวกัน |
| Build แอป iOS ติดตั้งจริง | ❌ ยังไม่ทำ | ต้องมี Apple Developer Account ก่อน |

---

## 3. งานถัดไป

**🔴 ก่อนอื่นเลย (บล็อกงาน backend ทั้งหมด):**
เพื่อนเชิญ Sirawich เข้า Supabase project → Dashboard → Organization → Members → สิทธิ์ **Owner หรือ Administrator**
แล้วส่ง `service_role` key + `anon` key ให้ Sirawich

**Sirawich (backend) — ✅ ทำได้เลยตอนนี้ ไม่ต้องรอ Supabase:**
→ **เช็คว่าสินค้าไทยจริงมีข้อมูลใน Open Food Facts ครบแค่ไหน** — เอาของในครัว/ร้านสะดวกซื้อมาสัก 20-30 ชิ้น พิมพ์บาร์โค้ดใส่:
```bash
cd backend && npm install
npm run check-barcodes -- 8851959131015 8850987130014 ...
```
เป็นการพิสูจน์สมมติฐานใหญ่สุดของ master plan (ที่ว่ามีสินค้าไทย 10,856+ รายการ) ถ้าตัวเลข NOVA ต่ำกว่า 20% แปลว่า Layer 3 (Gemini) คือหัวใจ ไม่ใช่ตัวสำรอง → ต้องสลับลำดับงานทั้งโปรเจกต์ **รู้ตอนนี้ดีกว่ารู้ตอน Phase 5**

**Sirawich (backend) — ทำได้หลังเข้า Supabase ได้แล้ว:**
→ รัน `backend/supabase/schema.sql` ใน SQL Editor สร้างตาราง
→ สร้าง `backend/.env` ใส่ key จริง → เทสต์ `/api/scan` ด้วยบาร์โค้ดสินค้าไทย
→ ส่ง IP เครื่องตัวเองให้เพื่อนใส่ `EXPO_PUBLIC_API_URL`

**เพื่อน (frontend) — ทำขนานได้เลย ไม่ต้องรอ:**
→ ~~push โค้ดขึ้น GitHub~~ ✅ ทำแล้ว
→ ~~ย้าย Supabase URL/key มาอ่านจาก `.env`~~ ✅ ทำแล้ว — **ต้องสร้าง `frontend/.env` เองก่อนรัน** (`cp .env.example .env` แล้วใส่ anon key) ไม่งั้นแอป throw ตั้งแต่เปิด
→ **ทำ login ให้เรียก Supabase Auth จริง** — ตอนนี้กด Log In แล้วเด้งไปเฉยๆ ยังไม่ได้ล็อกอิน
   ต้องตกลงก่อนว่าจะใช้วิธีไหน (magic link / รหัสผ่าน / OAuth) เพราะถ้าใช้ magic link ต้องตั้ง redirect URL ใน Supabase Dashboard ให้ตรงกับ scheme `scanalyze://` ด้วย
→ ทำหน้าสแกน + หน้าแสดงผล — เรียกผ่าน `frontend/lib/api.ts` ได้เลย (`scanBarcode` / `analyzeLabel`) types อยู่ใน `frontend/lib/types.ts`
   🔴 ตอนแสดงผล **ต้องเช็ก `allergenCheckStatus` ก่อนเสมอ** และ `myAllergenMatches === null` ห้ามแสดงว่าปลอดภัย
→ ติดตั้ง `expo-camera` สำหรับอ่านบาร์โค้ด (`npx expo install expo-camera`)

---

## 4. เรื่องที่ยังไม่ตัดสินใจ (ค้างอยู่)

| เรื่อง | สถานะ | ใครตัดสิน |
| :--- | :--- | :--- |
| ~~Supabase project ใช้ตัวไหน~~ | ✅ **ตกลงแล้ว** — ใช้ **project ของเพื่อน** `Scanalyze Scan Lab` (`ytpaxuguulttpromgmoa`) Sirawich เข้าไปเป็น member<br>⚠️ **กลับด้านกับที่เคยเขียนไว้ตอนแรก** (เดิมวางไว้ว่า Sirawich เป็นเจ้าของ) — **อย่าเปลี่ยนกลับ** | — |
| **หน้าตั้งค่า "ฉันแพ้อะไร" เขียนลงตารางยังไง** | ❗ **ยังไม่ตกลง — ค้างอยู่ที่เดิม** ตาราง `user_allergens` ยังไม่มีทางเขียนข้อมูลเข้าไป จะให้ frontend เขียนตรง (ขัดกฎ) หรือเพิ่ม API ใหม่<br>ระหว่างรอ: หน้า health-concerns เก็บลง AsyncStorage ในเครื่องไปก่อน (`frontend/lib/profile.ts`) และเก็บเป็น**ชื่อไทยตาม canonical แล้ว** → ตัดสินใจทางไหนก็ซิงก์ขึ้นได้เลยไม่ต้องแปลงข้อมูลใหม่<br>⚠️ ข้อมูลประกอบการตัดสินใจ: `backend/supabase/schema.sql` **ยังไม่มี RLS policy สักอัน** ถ้าเลือกให้ frontend เขียนตรงด้วย publishable key ใครถือ key ก็อ่าน/แก้แถวของคนอื่นได้ทั้งตาราง — ต้องเขียน RLS ก่อนเสมอ | Sirawich |
| ~~สลับลำดับ Layer 2 ↔ Layer 3~~ | ✅ **ทำแล้ว** — เขียน prompt ด้วยเกณฑ์ NOVA สากลไปก่อน ไม่รอเกณฑ์ UPF ของทีม พอได้เกณฑ์แล้วแก้แค่ `UPF_CRITERIA` | — |
| **เอา ingredients_text_th จาก OFF ส่งให้ Gemini อ่านเลยไหม** | ❗ เขียน `buildTextPrompt()` เตรียมไว้แล้วแต่**ยังไม่ได้ต่อเข้า `/api/scan`** — ถ้าต่อ ผู้ใช้จะได้คำตอบทันทีจากบาร์โค้ดโดยไม่ต้องถ่ายรูป ในกรณีที่ OFF มีข้อความส่วนผสมแต่ไม่มี allergens_tags (~75% ของสินค้าไทย) **แลกกับค่า API Gemini ต่อการสแกน** | Sirawich |
| **แหล่งข้อมูลสารก่อภูมิแพ้** | ❗ `allergens_tags` เชื่อไม่ได้กับสินค้าไทย → ต้องตัดสินว่าจะให้ Gemini อ่าน `ingredients_text_th` ที่ OFF มีอยู่แล้ว (ไม่ต้องให้ผู้ใช้ถ่ายรูป) หรือให้ผู้ใช้ถ่ายรูปเสมอ | Sirawich |
| **ODbL: เครดิต + share-alike** | ❗ ต้องใส่เครดิต Open Food Facts ในแอป (บังคับ) และ**ยังไม่ชัดว่าการ cache ลง Supabase เข้าข่าย derived database ที่ต้องเปิดเผยหรือไม่** ควรถาม OFF โดยตรงก่อนเปิดใช้จริง | Sirawich + อาจารย์ |
| เกณฑ์ UPF Score / prompt Gemini | รอผลงานวิจัยทีม | Sirawich + อาจารย์ |
| Apple Developer Account ($99/ปี) | ยังไม่สมัคร — จำเป็นถ้าจะให้คนอื่นติดตั้งแอปจริง สมัครยิ่งเร็วยิ่งดีเพราะรออนุมัติหลายวัน | Sirawich |
| Deploy backend ขึ้น cloud (Render/Railway ฟรี) | ยังไม่ทำ — ทำแล้วเพื่อนทำงานจากที่ไหนก็ได้ ไม่ต้องอยู่ WiFi วงเดียวกัน | Sirawich |

---

## 5. ข้อควรรู้ที่ทำให้เสียเวลาถ้าไม่รู้

- **`allergensInProduct` ≠ `myAllergenMatches`** — ตัวแรกคือสารทั้งหมดที่สินค้ามี ตัวหลังคือสารที่ผู้ใช้แพ้ **ใช้ตัวหลังเท่านั้นในการเตือน "คุณแพ้"** และ `null` (ยังไม่ล็อกอิน) ต้องไม่แสดงว่าปลอดภัย
- **ห้ามลบหรือ reset Supabase project ของเพื่อน** — บัญชีผู้ใช้จริงของทีมอยู่ในนั้น `user_allergens.user_id` อ้างไปที่ `auth.users` ของ project นี้
- ตัวแปร env ที่ตกลงกันแล้ว: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL` — ห้ามตั้งชื่อเอง
- `frontend/.env.example` มี IP ตัวอย่าง `192.168.1.23` เป็น**ค่าปลอม** ต้องขอ IP จริงจาก Sirawich
- ห้ามใช้ `localhost` ในแอปมือถือ เพราะมือถือกับ backend คนละเครื่อง ต้องใช้ IP ในวง LAN
- ล็อกอินเป็น **ทางเลือก** ไม่ล็อกอินก็สแกนดูข้อมูลสินค้าได้ แค่จะไม่รู้ว่าแพ้อะไร
### 📊 ผลวัดจริง Open Food Facts กับสินค้าไทย (9 ส.ค. 2569)

วิธีวัด: สุ่มบาร์โค้ดสินค้าไทยจากหน้ารายการของ th.openfoodfacts.org จำนวน **46 รายการ** แล้วยิง API ดูทีละตัว
(n=46 เป็นแนวโน้ม ไม่ใช่ตัวเลขชี้ขาด และกลุ่มตัวอย่างมาจาก "สินค้าที่เพิ่งถูกแก้ไข" ซึ่งน่าจะ**ดีกว่า**ค่าเฉลี่ยจริงด้วยซ้ำ)

| ตัวชี้วัด | ผล |
| :--- | :--- |
| สินค้าไทยในฐานข้อมูลทั้งหมด | **10,885 รายการ** (ตรงกับ master plan) |
| สแกนแล้วเจอในฐานข้อมูล | 24/46 = **52%** |
| เจอ **และ** มี NOVA group ใช้ได้ | 11/46 = **24%** ← ตัวเลขที่ผู้ใช้รู้สึกจริง |
| ในกลุ่มที่เจอ มี `allergens_tags` | 6/24 = **25%** |

**แปลผล:** ~76% ของการสแกนต้องตกไปที่ Layer 3 (Gemini อ่านฉลาก) → **Gemini คือทางหลัก ไม่ใช่ตัวสำรอง**

**ยืนยันซ้ำด้วยวิธีที่ 2:** รันสคริปต์ seed กับ data dump จริง (`npm run seed -- --delta --dry-run`)
ได้สินค้าไทย 16 รายการ ใช้ได้ 4 = **25%** — ตรงกับที่วัดผ่าน API (24%) ทั้งที่คนละวิธี

### 🔴 ช่องโหว่ความปลอดภัย: allergens_tags ของสินค้าไทยเชื่อไม่ได้

ตัวอย่างจริง — ซอส Maggi `8850124065407`:
- `ingredients_text_th` ระบุชัด: **"...แป้งสาลี, ผลิตภัณฑ์จากไข่, ผลิตภัณฑ์จากถั่วเหลือง และซัลไฟต์"**
- แต่ `allergens_tags` = `[]` และ `traces_tags` = `[]`
- ทั้งที่ `completeness` = 0.9875 (ดูเหมือนข้อมูลครบ 98.75%)
- ตัวแยกส่วนผสมของ OFF แยกข้อความไทยออกมาได้แค่ 2 ชิ้นที่ไม่มีความหมาย

**แก้แล้ว:** เพิ่มฟิลด์ `allergensVerified` + สถานะ `source_unreliable` ใน API contract
`myAllergenMatches` = `[]` แปลว่า "ตรวจแล้วไม่พบ" เท่านั้น กรณีตรวจไม่ได้คืน `null` เสมอ
ก่อนแก้: คนแพ้ถั่วเหลืองสแกนซอสถั่วเหลืองแล้วแอปจะบอกว่า "ไม่พบสารที่คุณแพ้"

- **Open Food Facts: endpoint ดึงสินค้าทีละชิ้นใช้ได้ปกติ แต่ endpoint ค้นหา/ดึงเป็นชุดถูกจำกัดอัตราหนัก** (เทสต์แล้ววันที่ 9 ส.ค. คืน HTML error ทั้ง `/api/v2/search` และ `/cgi/search.pl`)
  → **เงื่อนไขเขาระบุชัดว่า "1 API call = 1 real scan by a user" และห้าม scrape** ดังนั้น Phase 5.3 ที่วางไว้ว่าจะดึงสินค้าไทย 10,000 รายการล่วงหน้า **ผิดเงื่อนไขเขา** ต้องใช้ data dump รายคืนแทน (JSONL/Parquet ~0.9GB, CSV ~9GB, มี delta ย้อนหลัง 14 วัน)
- **สินค้าที่ "เจอ" ไม่ได้แปลว่า "ใช้ได้"** — เทสต์เจอสินค้าที่มีในฐานข้อมูลแต่ไม่มี NOVA group และไม่มีส่วนผสมเลย ต้องนับแยกเสมอ ตัวเลขที่มีความหมายคือ "เจอ **และ** มี NOVA"
