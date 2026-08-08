# API Contract — Scanalyze

> เอกสารนี้คือ "สัญญา" ระหว่าง Frontend กับ Backend
> ถ้าจะเปลี่ยนรูปแบบ request/response ต้องอัปเดตไฟล์นี้ก่อน แล้วแจ้งอีกฝ่ายใน PR — ห้ามเปลี่ยนเงียบๆ

Base URL (dev): `http://<backend-ip>:4000`
Base URL (prod): TBD หลัง deploy

---

## 🔑 การล็อกอิน (ทางเลือก — ไม่ล็อกอินก็ใช้แอปได้)

frontend ล็อกอินผ่าน **Supabase Auth** (`supabase-js`) แล้วส่ง access token มากับทุก request:

```
Authorization: Bearer <supabase_access_token>
```

ฝั่ง frontend ดึง token แบบนี้:
```ts
const { data } = await supabase.auth.getSession();
const token = data.session?.access_token;
// แล้วใส่ใน header ถ้ามี
```

| ส่ง token มาไหม | ผลที่ได้ |
| :--- | :--- |
| ✅ ส่ง (token ใช้ได้) | ได้ `myAllergenMatches` เป็น array — รู้ว่าผู้ใช้แพ้อะไรในสินค้านี้บ้าง |
| ❌ ไม่ส่ง / token หมดอายุ | ได้ `myAllergenMatches` เป็น `null` — ข้อมูลสินค้ายังได้ครบเหมือนเดิม |

**backend ไม่เคยรับ `user_id` จาก request body** — ตัวตนผู้ใช้มาจาก token เท่านั้น ไม่งั้นใครก็อ้างเป็นใครก็ได้

---

## ⚠️ สองฟิลด์นี้คนละความหมาย อย่าสับสน

| ฟิลด์ | ความหมาย | ใช้ทำอะไร |
| :--- | :--- | :--- |
| `allergensInProduct` | สารก่อภูมิแพ้ **ทั้งหมดที่สินค้านี้มี** (มีเสมอ ไม่ต้องล็อกอิน) | แสดงเป็นข้อมูลบนฉลาก |
| `myAllergenMatches` | สารที่ **ผู้ใช้คนนี้แพ้** และพบในสินค้านี้ | ⚠️ **ใช้ตัวนี้เท่านั้นในการเตือน "คุณแพ้"** |

`myAllergenMatches` มี 3 สถานะ ต้องแยก UI ให้ถูก:

| ค่า | แปลว่า | ควรแสดง |
| :--- | :--- | :--- |
| `null` | ยังไม่ล็อกอิน = **ไม่ทราบ** | "เข้าสู่ระบบเพื่อตรวจสารที่คุณแพ้" — **ห้ามบอกว่าปลอดภัย** |
| `[]` | ตรวจแล้ว ไม่พบสารที่แพ้ | ✅ "ไม่พบสารที่คุณแพ้" |
| `["กลูเตน"]` | พบสารที่แพ้ | ⚠️ "คุณแพ้: กลูเตน" |

---

## 1. `POST /api/scan` — ค้นหาสินค้าจากบาร์โค้ด

### Request
```json
{ "barcode": "8850188800010" }
```
Header (ถ้าล็อกอินแล้ว): `Authorization: Bearer <access_token>`

### Response — เจอสินค้า (200)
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
    "allergensInProduct": ["กลูเตน", "นม"],
    "source": "supabase"
  },
  "myAllergenMatches": ["กลูเตน"]
}
```
- `trafficLight`: `"green" | "yellow" | "red"`
- `novaGroup`: `1 | 2 | 3 | 4`
- `source`: `"supabase" | "openfoodfacts" | "gemini"`
- `allergensInProduct`: ชื่อภาษาไทยเสมอ (backend แปลง tag `en:gluten` ของ Open Food Facts เป็น "กลูเตน" ให้แล้ว — ดู `backend/src/lib/allergens.ts`)
- `myAllergenMatches`: `string[] | null` — อยู่นอก `product` เพราะเป็นข้อมูล "ของผู้ใช้" ไม่ใช่ของสินค้า

### Response — ไม่เจอสินค้า (200)
```json
{ "found": false, "message": "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน" }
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

Header (ถ้าล็อกอินแล้ว): `Authorization: Bearer <access_token>`

### Response (200)
```json
{
  "ingredients": ["น้ำตาล", "แป้งสาลี"],
  "novaGroup": 4,
  "trafficLight": "red",
  "allergensInProduct": ["กลูเตน"],
  "myAllergenMatches": ["กลูเตน"],
  "rawText": "ข้อความที่ AI อ่านได้จากภาพ"
}
```

### Error (4xx/5xx)
```json
{ "error": "image_unreadable", "message": "อ่านภาพไม่ออก กรุณาถ่ายใหม่ให้ชัดขึ้น" }
```

ค่า `error` ที่เจอได้ทั้งหมด: `invalid_barcode`, `image_missing`, `image_unreadable`, `server_error`
→ เอา `message` ไปโชว์ผู้ใช้ได้เลย เป็นภาษาไทยอยู่แล้ว

---

## TypeScript types (ก๊อปไปใช้ในฝั่ง frontend ได้เลย)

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
  allergensInProduct: string[];   // สารที่ "สินค้า" มี — ไม่ใช่สารที่ผู้ใช้แพ้
  source: "supabase" | "openfoodfacts" | "gemini";
}

interface ScanResponse {
  found: boolean;
  product?: Product;
  myAllergenMatches?: string[] | null;  // null = ยังไม่ล็อกอิน
  message?: string;
}

interface AnalyzeLabelResponse {
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  allergensInProduct: string[];
  myAllergenMatches: string[] | null;
  rawText: string;
}

interface ApiError {
  error: string;
  message: string;
}
```

---

## กติกาการแก้ contract นี้

1. เพิ่มฟิลด์ใหม่ → เพิ่มได้เลย (backward compatible) ไม่ต้องคุยก่อน
2. เปลี่ยนชื่อฟิลด์ / ลบฟิลด์ / เปลี่ยน type → ต้องแจ้งอีกฝ่ายก่อน แก้ไฟล์นี้ในคนละ PR แล้วแท็กกันใน PR description
3. Frontend สามารถ mock response ตามฟอร์แมตนี้ไปพัฒนา UI ได้เลยโดยไม่ต้องรอ backend เสร็จจริง
