# Scanalyze

แอปมือถือสแกนบาร์โค้ด/ฉลากอาหาร → บอกระดับการแปรรูป (NOVA Group) และสารก่อภูมิแพ้ ด้วยระบบไฟจราจร (เขียว/เหลือง/แดง)

รายละเอียดแผนงานทั้งหมด: [`Scanalyze_Master_Plan.md`](./Scanalyze_Master_Plan.md)

## โครงสร้างโปรเจกต์

```
frontend/   React Native + Expo — ทีม UI/UX
backend/    Node.js + TypeScript — ระบบหลังบ้าน, API, ฐานข้อมูล
docs/       API Contract ระหว่าง frontend/backend
```

## ทำงานร่วมกันยังไง

อ่าน [`COLLABORATION_GUIDE.md`](./COLLABORATION_GUIDE.md) — ครอบคลุมตั้งแต่ Git workflow, การเชื่อม frontend กับ backend ตอน dev, ไปจนถึงการ build แอปให้ดาวน์โหลดติดตั้งบน iOS ได้จริง

## เริ่มต้นเร็ว

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend (เทอร์มินัลอีกอัน)
cd frontend && npm install && npx expo start
```
