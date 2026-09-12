# Scanalyze — Frontend

แอปมือถือ (React Native + Expo) — ดูแลโดยเพื่อน

## เริ่มต้น (ครั้งแรก)

โปรเจกต์ Expo ถูก import เข้ามาแล้ว — ไม่ต้องสร้างใหม่

```bash
cd frontend
npm install
cp .env.example .env
```

**⚠️ อย่ารัน `npx create-expo-app` ในโฟลเดอร์นี้ มันจะทับแอปที่มีอยู่**

## รันระหว่างพัฒนา

```bash
cd frontend
npx expo start --dev-client
```

แอปนี้มี native modules จึงต้องเปิดผ่าน **custom development build** ไม่ใช่ Expo Go. หลังเพิ่มหรือแก้ native dependency/config plugin ให้ rebuild development build ก่อน แล้วจึงเชื่อมผ่านคำสั่งข้างต้น.

## เชื่อมกับ Backend

ตั้งค่า URL ของ backend ใน `frontend/.env` (ก๊อปจาก `.env.example`) — ดูรายละเอียดที่ [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md)

## Build เป็นแอปติดตั้งได้จริง (iOS)

ดูขั้นตอนเต็มที่ [`../docs/AI_START_HERE.md`](../docs/AI_START_HERE.md)
