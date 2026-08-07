# Scanalyze — Frontend

แอปมือถือ (React Native + Expo) — ดูแลโดยเพื่อน

## เริ่มต้น (ครั้งแรก)

```bash
cd frontend
npx create-expo-app@latest . --template blank-typescript
```

> ถ้ามีโปรเจกต์ Expo อยู่แล้ว ให้ก๊อปไฟล์มาวางในโฟลเดอร์นี้แทน

## รันระหว่างพัฒนา

```bash
cd frontend
npm install
npx expo start
```

สแกน QR ด้วยแอป **Expo Go** บน iPhone เพื่อทดสอบสด

## เชื่อมกับ Backend

ตั้งค่า URL ของ backend ใน `frontend/.env` (ก๊อปจาก `.env.example`) — ดูรายละเอียดที่ [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md)

## Build เป็นแอปติดตั้งได้จริง (iOS)

ดูขั้นตอนเต็มที่ [`../COLLABORATION_GUIDE.md`](../COLLABORATION_GUIDE.md#5-ทำแอปให้ดาวน์โหลดติดตั้งได้จริง-ios)
