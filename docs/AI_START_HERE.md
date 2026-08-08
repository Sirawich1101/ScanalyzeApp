# คู่มือทีม Scanalyze (ฉบับย่อ — สำหรับ Sirawich)

> 📘 **คู่มือเข้าโปรเจกต์ฉบับเต็มอยู่ที่ [`AI_START_HERE.en.md`](./AI_START_HERE.en.md) (ภาษาอังกฤษ)**
> นั่นคือไฟล์ที่ให้เพื่อน/คนใหม่โยนให้ AI อ่าน — มีครบตั้งแต่กดรับ invite, เอาโค้ดเดิมเข้า repo โดยไม่พัง, ไปจนถึง build แอป iOS
> ไฟล์นี้เก็บไว้เฉพาะสรุปสำหรับคนในทีมที่รู้บริบทอยู่แล้ว **เจตนาไม่เขียนซ้ำ** เพราะสองไฟล์ที่เนื้อหาเหมือนกันคนละภาษาจะขัดกันเองภายในไม่กี่วัน

---

## ลำดับไฟล์ที่ต้องอ่าน

| ไฟล์ | ใช้ตอบคำถามอะไร |
| :--- | :--- |
| [`PROJECT_STATE.md`](./PROJECT_STATE.md) | **งานถึงไหนแล้ว** อะไรใช้ได้จริง อะไรแค่เขียนไว้ — อ่านก่อนเสมอ |
| [`API_CONTRACT.md`](./API_CONTRACT.md) | สเปก API ระหว่าง frontend/backend (แหล่งความจริงเรื่อง technical) |
| [`AI_START_HERE.en.md`](./AI_START_HERE.en.md) | คู่มือเข้าโปรเจกต์ฉบับเต็ม (ให้เพื่อน) |
| [`../COLLABORATION_GUIDE.md`](../COLLABORATION_GUIDE.md) | Git workflow เต็ม |
| [`../Scanalyze_Master_Plan.md`](../Scanalyze_Master_Plan.md) | แผนงาน 5 Phase |

---

## กติกาทีม

- แก้ไฟล์เฉพาะโฟลเดอร์ตัวเอง — Sirawich = `backend/`, เพื่อน = `frontend/`
- ทำอะไรได้แค่ไหน **push ขึ้น GitHub เสมอ** แม้ยังไม่เสร็จ (ใช้ branch ตัวเอง)
- **อัปเดต `PROJECT_STATE.md` ทุก PR** — นี่คือวิธีที่อีกคนรู้สถานะโดยไม่ต้องถาม
- ห้าม push ตรงเข้า `main` เปิด PR เสมอ
- จะแก้ `API_CONTRACT.md` ต้องคุยกันก่อน

---

## Supabase — ยึด project ของเพื่อน

**`Scanalyze Scan Lab`** (ref `ytpaxuguulttpromgmoa`) เป็นของเพื่อน — Sirawich เข้าไปร่วมในฐานะ member

> ⚠️ **ข้อนี้กลับด้านกับที่เคยเขียนไว้ตอนแรก** (เดิมวางไว้ว่า Sirawich เป็นเจ้าของ) ตอนนี้ยึดของเพื่อนเป็นหลัก อย่าเปลี่ยนกลับ

**สิ่งที่ต้องได้จากเพื่อนก่อนเริ่ม Phase 1:**
1. คำเชิญเข้า Supabase ระดับ **Owner หรือ Administrator** (Developer ไม่พอ — ต้องใช้ SQL Editor และเข้า Settings → API)
2. `service_role` key → ใส่ใน `backend/.env`
3. `anon` key + Supabase URL → ส่งกลับให้เพื่อนยืนยันว่าตรงกัน

**ขอบเขต:** frontend ต่อ Supabase ตรงได้เฉพาะ **login** เท่านั้น ข้อมูลสินค้าทุกอย่างผ่าน backend API
