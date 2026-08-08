# Scanalyze

แอปมือถือสแกนบาร์โค้ด/ฉลากอาหาร → บอกระดับการแปรรูป (NOVA Group) และสารก่อภูมิแพ้ ด้วยระบบไฟจราจร (เขียว/เหลือง/แดง)

**เป้าหมาย:** แอป iOS ที่ดาวน์โหลดติดตั้งใช้งานได้จริง โดยโค้ดทั้งหมดอยู่บน repo นี้

---

## 👋 เพิ่งเข้ามาใหม่? เริ่มที่นี่

| ถ้าคุณ... | อ่านไฟล์นี้ |
| :--- | :--- |
| **เพิ่งเข้าร่วมทีม / จะให้ AI ช่วยทำงาน** | [`docs/AI_START_HERE.en.md`](./docs/AI_START_HERE.en.md) ⭐ (English — ฉบับเต็ม)<br>[`docs/AI_START_HERE.md`](./docs/AI_START_HERE.md) (ไทย — ฉบับย่อ) |
| **อยากรู้ว่างานถึงไหนแล้ว** | [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md) |
| **จะเรียก API ของ backend** | [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) |
| **อยากรู้ Git workflow ของทีม** | [`COLLABORATION_GUIDE.md`](./COLLABORATION_GUIDE.md) |
| **อยากเห็นแผนงานทั้งหมด 5 Phase** | [`Scanalyze_Master_Plan.md`](./Scanalyze_Master_Plan.md) |

---

## โครงสร้างโปรเจกต์

```
frontend/   React Native + Expo (TypeScript) — ทีม UI/UX
backend/    Node.js + Express (TypeScript) — API, ฐานข้อมูล, AI
docs/       เอกสารทีม: สถานะงาน, สเปก API, คู่มือเริ่มต้น
```

## เริ่มต้นเร็ว

```bash
# Backend
cd backend && npm install && cp .env.example .env && npm run dev

# Frontend (เทอร์มินัลอีกอัน)
cd frontend && npm install && npx expo start
```

## กติกาทีม

- แก้ไฟล์เฉพาะโฟลเดอร์ของตัวเอง (`frontend/` หรือ `backend/`)
- ทำอะไรได้แค่ไหน **push ขึ้น GitHub เสมอ** แม้ยังไม่เสร็จ (ใช้ branch ของตัวเอง)
- **อัปเดต `docs/PROJECT_STATE.md` ทุก PR** เพื่อให้อีกคนรู้ว่าถึงไหนแล้ว
- ห้าม push ตรงเข้า `main` — เปิด Pull Request เสมอ
