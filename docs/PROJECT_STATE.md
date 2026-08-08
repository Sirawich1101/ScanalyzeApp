# สถานะโปรเจกต์ Scanalyze

> 📌 **กติกา: แก้ไฟล์นี้ทุกครั้งที่เปิด PR** — ใครทำอะไรเสร็จ/ติดตรงไหน อัปเดตที่นี่
> ไฟล์นี้คือ "ความจริงล่าสุด" ที่คนมาทำต่อ (หรือ AI) อ่านแล้วรู้ทันทีว่าถึงไหนแล้ว
> ไม่ต้องเขียนประวัติว่าใคร commit อะไร — `git log` มีอยู่แล้ว เขียนเฉพาะสิ่งที่ git บอกไม่ได้

**อัปเดตล่าสุด:** 9 สิงหาคม 2569

---

## 1. สรุป 10 วินาที

Backend มีโครงโค้ดครบและรันขึ้นได้ **แต่ยังต่อฐานข้อมูลไม่ได้จริง** (ยังไม่มีตาราง ยังไม่มี key)
Frontend เพื่อนทำ **login เชื่อม Supabase เสร็จแล้ว** แต่ยังอยู่ในเครื่องเพื่อน **ยังไม่ push ขึ้น GitHub**
ยังไม่มีอะไร deploy ยังไม่มีแอปให้ดาวน์โหลด

**🔴 ตัวบล็อกใหญ่สุดตอนนี้:** Sirawich ยังไม่ได้เข้า Supabase project ของเพื่อน → Phase 1 เริ่มไม่ได้เลย

---

## 2. ตารางสถานะจริง (อย่าเชื่อคำว่า "เสร็จ" ถ้าไม่อยู่ในตารางนี้)

| ส่วน | สถานะ | หมายเหตุสำคัญ |
| :--- | :--- | :--- |
| โครงสร้าง repo + .gitignore | ✅ ใช้ได้ | |
| API Contract (`docs/API_CONTRACT.md`) | ✅ ตกลงแล้ว | frontend สร้าง UI ตามนี้ได้เลย |
| Backend: เซิร์ฟเวอร์ Express + TS | ✅ รันได้ | `npm run dev` → `/health` ตอบ `{"ok":true}` |
| Backend: `POST /api/scan` | ⚠️ โค้ดครบ แต่ยังใช้จริงไม่ได้ | เพราะ Supabase ยังไม่มีตาราง |
| Backend: `POST /api/analyze-label` | ⚠️ โค้ดครบ แต่ยังใช้จริงไม่ได้ | **prompt ของ Gemini ยังเป็น TODO** ต้องรอเกณฑ์ UPF Score จากงานวิจัยทีม (master plan 3.3) |
| Backend: แปลงชื่อสารก่อภูมิแพ้เป็นไทย | ✅ เสร็จ + เทสต์แล้ว | `en:gluten` → `กลูเตน` |
| Backend: ตรวจ token + จับคู่สารที่ผู้ใช้แพ้ | ⚠️ **เขียนแล้ว ยังไม่เคยเทสต์กับ token จริง** | logic จับคู่เทสต์ผ่านแล้ว แต่ยังไม่เคยลองกับ Supabase JWT ของจริง (ยังเข้า project ไม่ได้) |
| **Supabase project** | ✅ มีแล้ว — **ของเพื่อน** | `Scanalyze Scan Lab` ref `ytpaxuguulttpromgmoa` |
| **Sirawich เข้า Supabase project** | ❌ **ยังไม่ได้เข้า — บล็อกทุกอย่าง** | ต้องได้สิทธิ์ **Owner/Administrator** (Developer ไม่พอ) |
| **Frontend: login ด้วย Supabase Auth** | 🟡 **เพื่อนทำเสร็จแล้ว แต่ยังอยู่ในเครื่อง ยังไม่ push** | ต้อง push ขึ้น branch + เปิด PR |
| **Supabase: สร้างตารางจริง** | ❌ **ยังไม่ทำ** | `backend/supabase/schema.sql` เขียนไว้แล้วแต่**ยังไม่ได้รัน** ตาราง products/user_allergens/scan_history ยังไม่มี |
| **Backend: ไฟล์ `.env`** | ❌ **ยังไม่มี** | รอ `service_role` key จาก project เพื่อน |
| **Frontend: หน้าจอสแกน/แสดงผล** | ❌ ยังไม่มี | ตอนนี้มีแค่ login |
| Deploy backend ขึ้น cloud | ❌ ยังไม่ทำ | ตอนนี้เทสต์ได้เฉพาะ WiFi วงเดียวกัน |
| Build แอป iOS ติดตั้งจริง | ❌ ยังไม่ทำ | ต้องมี Apple Developer Account ก่อน |

---

## 3. งานถัดไป

**🔴 ก่อนอื่นเลย (บล็อกงาน backend ทั้งหมด):**
เพื่อนเชิญ Sirawich เข้า Supabase project → Dashboard → Organization → Members → สิทธิ์ **Owner หรือ Administrator**
แล้วส่ง `service_role` key + `anon` key ให้ Sirawich

**Sirawich (backend) — ทำได้หลังเข้า Supabase ได้แล้ว:**
→ รัน `backend/supabase/schema.sql` ใน SQL Editor สร้างตาราง
→ สร้าง `backend/.env` ใส่ key จริง → เทสต์ `/api/scan` ด้วยบาร์โค้ดสินค้าไทย
→ ส่ง IP เครื่องตัวเองให้เพื่อนใส่ `EXPO_PUBLIC_API_URL`

**เพื่อน (frontend) — ทำขนานได้เลย ไม่ต้องรอ:**
→ **push โค้ด login ที่ทำไว้ขึ้น GitHub** (ตาม `docs/AI_START_HERE.en.md`) อย่าเก็บไว้ในเครื่อง
→ ย้าย Supabase URL/key มาอ่านจาก `.env` ถ้ายังฮาร์ดโค้ดอยู่
→ ทำหน้าสแกน + หน้าแสดงผล โดย mock ข้อมูลตาม `docs/API_CONTRACT.md` ไปก่อน

---

## 4. เรื่องที่ยังไม่ตัดสินใจ (ค้างอยู่)

| เรื่อง | สถานะ | ใครตัดสิน |
| :--- | :--- | :--- |
| ~~Supabase project ใช้ตัวไหน~~ | ✅ **ตกลงแล้ว** — ใช้ **project ของเพื่อน** `Scanalyze Scan Lab` (`ytpaxuguulttpromgmoa`) Sirawich เข้าไปเป็น member<br>⚠️ **กลับด้านกับที่เคยเขียนไว้ตอนแรก** (เดิมวางไว้ว่า Sirawich เป็นเจ้าของ) — **อย่าเปลี่ยนกลับ** | — |
| **หน้าตั้งค่า "ฉันแพ้อะไร" เขียนลงตารางยังไง** | ❗ ยังไม่ตกลง — ตาราง `user_allergens` ยังไม่มีทางเขียนข้อมูลเข้าไป จะให้ frontend เขียนตรง (ขัดกฎ) หรือเพิ่ม API ใหม่ **ต้องเคลียร์ก่อนเพื่อนทำหน้านี้** | Sirawich |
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
