# Scanalyze — Backend

ระบบหลังบ้าน (Node.js + TypeScript) — ดูแลโดย Sirawich

หน้าที่: รับ request จาก frontend → ค้นหา/วิเคราะห์สินค้า (Supabase → Open Food Facts → Gemini AI) → ส่งผลกลับ
ดูรายละเอียด flow เต็มที่ [`../Scanalyze_Master_Plan.md`](../Scanalyze_Master_Plan.md)

## เริ่มต้น (ครั้งแรก)

```bash
cd backend
npm init -y
npm install express cors dotenv @supabase/supabase-js
npm install -D typescript ts-node-dev @types/express @types/node @types/cors
npx tsc --init
```

## รันระหว่างพัฒนา

```bash
cd backend
cp .env.example .env   # แล้วใส่ค่าจริง (Supabase URL/Key, Gemini API Key)
npm run dev
```

## API ที่ต้องส่งมอบให้ frontend

ดู spec เต็มที่ [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md)

1. `POST /api/scan` — ค้นหาจากบาร์โค้ด
2. `POST /api/analyze-label` — วิเคราะห์รูปฉลากด้วย AI
