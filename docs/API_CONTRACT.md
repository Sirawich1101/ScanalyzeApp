# API Contract — Scanalyze

> เอกสารนี้คือ "สัญญา" ระหว่าง Frontend กับ Backend
> ถ้าจะเปลี่ยนรูปแบบ request/response ต้องอัปเดตไฟล์นี้ก่อน แล้วแจ้งอีกฝ่ายใน PR — ห้ามเปลี่ยนเงียบๆ

Base URL (dev): `http://<backend-ip>:4000`
Base URL (prod): TBD หลัง deploy

---

## 1. `POST /api/scan` — ค้นหาสินค้าจากบาร์โค้ด

### Request
```json
{
  "barcode": "8850188800010"
}
```

### Response — เจอสินค้า (200)
```json
{
  "found": true,
  "product": {
    "barcode": "8850188800010",
    "name": "ชื่อสินค้า",
    "imageUrl": "https://...",
    "ingredients": ["น้ำตาล", "แป้งสาลี", "..."],
    "novaGroup": 4,
    "trafficLight": "red",
    "allergensFound": ["กลูเตน", "นม"],
    "source": "supabase"
  }
}
```
- `trafficLight`: `"green" | "yellow" | "red"`
- `novaGroup`: `1 | 2 | 3 | 4`
- `source`: `"supabase" | "openfoodfacts" | "gemini"`
- `allergensFound`: ชื่อภาษาไทยเสมอ (backend แปลง tag `en:gluten` ของ Open Food Facts เป็น "กลูเตน" ให้แล้ว — ดู `backend/src/lib/allergens.ts`)

### Response — ไม่เจอสินค้า (200)
```json
{
  "found": false,
  "message": "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน"
}
```
→ frontend ต้องพาผู้ใช้ไปหน้าถ่ายรูป (เรียก API ตัวที่ 2 ต่อ)

### Error (4xx/5xx)
```json
{ "error": "invalid_barcode", "message": "รูปแบบบาร์โค้ดไม่ถูกต้อง" }
```

---

## 2. `POST /api/analyze-label` — วิเคราะห์รูปฉลากด้วย AI

### Request
`multipart/form-data`
- `image`: ไฟล์รูป (jpg/png)
- `barcode` (optional): ถ้ามี จะบันทึกผลกลับเข้า Supabase ผูกกับบาร์โค้ดนี้

### Response (200)
```json
{
  "ingredients": ["น้ำตาล", "แป้งสาลี", "..."],
  "novaGroup": 4,
  "trafficLight": "red",
  "allergensFound": ["กลูเตน"],
  "rawText": "ข้อความที่ AI อ่านได้จากภาพ"
}
```

### Error (4xx/5xx)
```json
{ "error": "image_unreadable", "message": "อ่านภาพไม่ออก กรุณาถ่ายใหม่ให้ชัดขึ้น" }
```

---

## กติกาการแก้ contract นี้

1. เพิ่มฟิลด์ใหม่ → เพิ่มได้เลย (backward compatible) ไม่ต้องคุยก่อน
2. เปลี่ยนชื่อฟิลด์ / ลบฟิลด์ / เปลี่ยน type → ต้องแจ้งอีกฝ่ายก่อน แก้ไฟล์นี้ในคนละ PR แล้วแท็กกันใน PR description
3. Frontend สามารถ mock response ตามฟอร์แมตนี้ไปพัฒนา UI ได้เลยโดยไม่ต้องรอ backend เสร็จจริง
