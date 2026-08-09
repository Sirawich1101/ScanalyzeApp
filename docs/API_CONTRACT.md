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
| ✅ ส่ง (token ใช้ได้) | `allergenCheckStatus` เป็น `"checked"` หรือ `"source_unreliable"` |
| ❌ ไม่ส่ง / token หมดอายุ | `allergenCheckStatus` เป็น `"not_logged_in"` — ข้อมูลสินค้ายังได้ครบเหมือนเดิม |

**backend ไม่เคยรับ `user_id` จาก request body** — ตัวตนผู้ใช้มาจาก token เท่านั้น ไม่งั้นใครก็อ้างเป็นใครก็ได้

---

## ⚠️ สองฟิลด์นี้คนละความหมาย อย่าสับสน

| ฟิลด์ | ความหมาย | ใช้ทำอะไร |
| :--- | :--- | :--- |
| `allergensInProduct` | สารก่อภูมิแพ้ **ทั้งหมดที่สินค้านี้มี** (มีเสมอ ไม่ต้องล็อกอิน) | แสดงเป็นข้อมูลบนฉลาก |
| `myAllergenMatches` | สารที่ **ผู้ใช้คนนี้แพ้** และพบในสินค้านี้ | ⚠️ **ใช้ตัวนี้เท่านั้นในการเตือน "คุณแพ้"** |

**ให้ดู `allergenCheckStatus` ก่อนเสมอ** แล้วค่อยใช้ `myAllergenMatches`:

| `allergenCheckStatus` | `myAllergenMatches` | แปลว่า | ต้องแสดง |
| :--- | :--- | :--- | :--- |
| `"checked"` | `[]` | ตรวจแล้วจริง ไม่พบ | ✅ "ไม่พบสารที่คุณแพ้" |
| `"checked"` | `["กลูเตน"]` | ตรวจแล้ว พบ | ⚠️ "คุณแพ้: กลูเตน" |
| `"not_logged_in"` | `null` | ยังไม่ล็อกอิน | "เข้าสู่ระบบเพื่อตรวจสารที่คุณแพ้" — **ห้ามบอกว่าปลอดภัย** |
| `"source_unreliable"` | `null` | แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ | ⚠️ "ระบบตรวจสารก่อภูมิแพ้ให้ไม่ได้ กรุณาถ่ายรูปฉลาก" — **ห้ามบอกว่าปลอดภัย** |

> 🔴 **ทำไมต้องมี `source_unreliable`** — วัดจริงจากสินค้าไทย 46 รายการพบว่า Open Food Facts มี `allergens_tags`
> แค่ราว 25% ของที่เจอ ตัวอย่างจริง: ซอส Maggi (`8850124065407`) ฉลากไทยระบุ **แป้งสาลี ไข่ ถั่วเหลือง ซัลไฟต์**
> ชัดเจน แต่ `allergens_tags` เป็น `[]`
> ถ้าไม่แยกสถานะนี้ แอปจะบอกคนแพ้ถั่วเหลืองว่าซอสถั่วเหลืองปลอดภัย
> `[]` จึงต้องแปลว่า "ตรวจแล้วไม่พบ" **เท่านั้น** กรณีตรวจไม่ได้ backend คืน `null` เสมอ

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
    "allergensVerified": true,
    "source": "supabase"
  },
  "allergenCheckStatus": "checked",
  "myAllergenMatches": ["กลูเตน"]
}
```
- `trafficLight`: `"green" | "yellow" | "red"`
- `novaGroup`: `1 | 2 | 3 | 4`
- `source`: `"supabase" | "openfoodfacts" | "gemini"`
- `allergensInProduct`: ชื่อภาษาไทยเสมอ (backend แปลง tag `en:gluten` ของ Open Food Facts เป็น "กลูเตน" ให้แล้ว — ดู `backend/src/lib/allergens.ts`)
- `allergensVerified`: `false` = แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ → `allergensInProduct` ที่ว่าง **ไม่ได้แปลว่าไม่มี**
- `allergenCheckStatus` / `myAllergenMatches`: อยู่นอก `product` เพราะเป็นข้อมูล "ของผู้ใช้" ไม่ใช่ของสินค้า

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
  "allergensVerified": true,
  "allergenCheckStatus": "checked",
  "myAllergenMatches": ["กลูเตน"],
  "novaReason": "พบวัตถุปรุงแต่งรส INS621 และสารแต่งกลิ่น",
  "confidence": "high",
  "rawText": "ข้อความที่ AI อ่านได้จากภาพ"
}
```
- `novaReason`: เหตุผลที่ AI จัดกลุ่มนี้ — เอาไปแสดงให้ผู้ใช้เข้าใจได้ว่าทำไมถึงแดง
- `confidence`: `"high" | "medium" | "low"` — ถ้า `"low"` **ควรบอกผู้ใช้ให้ถ่ายใหม่ให้ชัดขึ้น** อย่าแสดงผลเหมือนมั่นใจเต็มที่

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
  allergensVerified: boolean;     // false = ว่างไม่ได้แปลว่าไม่มี
  source: "supabase" | "openfoodfacts" | "gemini";
}

type AllergenCheckStatus = "checked" | "not_logged_in" | "source_unreliable";

interface ScanResponse {
  found: boolean;
  product?: Product;
  allergenCheckStatus?: AllergenCheckStatus;
  myAllergenMatches?: string[] | null;  // null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย
  message?: string;
}

interface AnalyzeLabelResponse {
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  novaReason: string;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  myAllergenMatches: string[] | null;
  confidence: "high" | "medium" | "low";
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


---

## 📄 ข้อกำหนดการใช้ข้อมูล Open Food Facts (ODbL)

ข้อมูลสินค้าส่วนหนึ่งมาจาก Open Food Facts ซึ่งอยู่ภายใต้ **Open Database License (ODbL)** รูปภาพอยู่ภายใต้ **CC BY-SA**

**สิ่งที่ต้องทำในแอป (บังคับ):**
1. **แสดงเครดิต** พร้อมลิงก์ไป https://openfoodfacts.org — ใส่ในหน้าผลลัพธ์หรือหน้า About
2. เมื่อแสดงข้อมูลสินค้าเฉพาะชิ้น ควรลิงก์ไปหน้าสินค้านั้นบน Open Food Facts ด้วย
3. ระบุว่าข้อมูลอยู่ภายใต้ ODbL

**สิ่งที่ห้าม:**
- ❌ **ห้ามดึงข้อมูลเป็นชุด (scrape) ผ่าน API** — เงื่อนไขเขาระบุว่า *"1 API call = 1 real scan by a user"*
  → แผนดึงสินค้าไทย 10,000 รายการล่วงหน้า **ต้องใช้ data dump รายคืน** (JSONL/Parquet/CSV) ไม่ใช่ยิง API

**ยังไม่ชัดเจน:** การเก็บสำเนาข้อมูลลง Supabase ของเราแล้วให้บริการผู้ใช้ เข้าข่าย "derived database" ที่ต้องเปิดเผยตาม share-alike หรือไม่ — **ควรถาม Open Food Facts โดยตรงก่อนเปิดใช้จริง** (ดู `docs/PROJECT_STATE.md` หัวข้อ 4)
