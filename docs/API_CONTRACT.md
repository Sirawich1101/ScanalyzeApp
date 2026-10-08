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
| ✅ ส่ง (token ใช้ได้) | `allergenCheckStatus` เป็น `"checked"`, `"no_allergen_profile"`, หรือ `"source_unreliable"` |
| ❌ ไม่ส่ง / token หมดอายุ | `allergenCheckStatus` เป็น `"not_logged_in"` — ข้อมูลสินค้ายังได้ครบเหมือนเดิม |

**backend ไม่เคยรับ `user_id` จาก request body** — ตัวตนผู้ใช้มาจาก token เท่านั้น ไม่งั้นใครก็อ้างเป็นใครก็ได้

> ⚠️ ตารางด้านบนใช้กับ `/api/scan` และ `/api/analyze-label` เท่านั้น — endpoint ตั้งแต่หัวข้อ 3
> เป็นต้นไป (`/api/me`, `/api/me/allergens`, `/api/meal-log`) เป็นข้อมูล **ส่วนตัวของผู้ใช้คนนั้น
> โดยตรง** จึง**บังคับล็อกอิน** ไม่ใช่ทางเลือก — ไม่ส่ง token หรือ token หมดอายุ ได้ `401` เสมอ

---

## ⚠️ สองฟิลด์นี้คนละความหมาย อย่าสับสน

| ฟิลด์ | ความหมาย | ใช้ทำอะไร |
| :--- | :--- | :--- |
| `allergensInProduct` | สารก่อภูมิแพ้ **ทั้งหมดที่สินค้านี้มี** (มีเสมอ ไม่ต้องล็อกอิน) | แสดงเป็นข้อมูลบนฉลาก |
| `myAllergenMatches` | สารที่ **ผู้ใช้คนนี้แพ้** และพบในสินค้านี้ | ⚠️ **ใช้ตัวนี้เท่านั้นในการเตือน "คุณแพ้"** |

**ให้ดู `allergenCheckStatus` ก่อนเสมอ** แล้วค่อยใช้ `myAllergenMatches`:

| `allergenCheckStatus` | `myAllergenMatches` | แปลว่า | ต้องแสดง |
| :--- | :--- | :--- | :--- |
| `"checked"` | `[]` | ตรวจแล้วจริง ไม่พบ — ผู้ใช้มีรายการสารก่อภูมิแพ้จริง **หรือ** เคยตอบคำถามแล้วยืนยันว่าไม่มีสารก่อภูมิแพ้เลย (ดู `allergens_confirmed_at` ด้านล่าง) | ✅ "ไม่พบสารที่คุณแพ้" |
| `"checked"` | `["กลูเตน"]` | ตรวจแล้ว พบ | ⚠️ "คุณแพ้: กลูเตน" |
| `"not_logged_in"` | `null` | ยังไม่ล็อกอิน | "เข้าสู่ระบบเพื่อตรวจสารที่คุณแพ้" — **ห้ามบอกว่าปลอดภัย** |
| `"no_allergen_profile"` | `null` | ล็อกอินแล้ว แต่ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย (0 แถวใน `user_allergens` **และ** `user_profiles.allergens_confirmed_at` เป็น `null`) | "ยังไม่ได้ตั้งค่ารายการสารก่อภูมิแพ้ ตั้งค่าเพื่อให้เราตรวจสอบให้คุณได้" — **ห้ามบอกว่าปลอดภัย** |
| `"source_unreliable"` | `null` | แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ | ⚠️ "ระบบตรวจสารก่อภูมิแพ้ให้ไม่ได้ กรุณาถ่ายรูปฉลาก" — **ห้ามบอกว่าปลอดภัย** |

> 🔴 **ทำไมต้องมี `source_unreliable`** — วัดจริงจากสินค้าไทย 46 รายการพบว่า Open Food Facts มี `allergens_tags`
> แค่ราว 25% ของที่เจอ ตัวอย่างจริง: ซอส Maggi (`8850124065407`) ฉลากไทยระบุ **แป้งสาลี ไข่ ถั่วเหลือง ซัลไฟต์**
> ชัดเจน แต่ `allergens_tags` เป็น `[]`
> ถ้าไม่แยกสถานะนี้ แอปจะบอกคนแพ้ถั่วเหลืองว่าซอสถั่วเหลืองปลอดภัย
> `[]` จึงต้องแปลว่า "ตรวจแล้วไม่พบ" **เท่านั้น** กรณีตรวจไม่ได้ backend คืน `null` เสมอ
>
> 🔴 **ทำไมต้องมี `no_allergen_profile`** — ก่อนหน้านี้ผู้ใช้ที่ล็อกอินแล้วแต่ไม่เคยตั้งรายการสารก่อภูมิแพ้เลย
> (ตอนนั้นเป็นผู้ใช้ **ทุกคน** เพราะหน้า onboarding ยังเขียนแค่ AsyncStorage ไม่เคยเขียนขึ้นตาราง
> `user_allergens` จริงเลย) จะได้ `status: "checked", matches: []` — เทียบรายการสินค้ากับรายการผู้ใช้ที่
> ว่างเปล่า ก็ได้ `[]` เสมอโดยไม่มีความหมายอะไรเลย แต่หน้าจอที่ยึดตาราง "checked = เชื่อได้" ตรงนี้ก็โชว์
> เครื่องหมายถูกสีเขียว "ไม่พบสารก่อภูมิแพ้" ทั้งที่ไม่เคยตรวจอะไรจริงจังเลย — เคสจริงที่พบ: สินค้านม
> (บาร์โค้ด `8859473101316`, `allergensInProduct` มี "นม" จริง) กับผู้ใช้ที่ยังไม่ตั้งรายการ ก่อนแก้จะขึ้น
> "ไม่พบสารก่อภูมิแพ้" ทั้งที่สินค้ามีนมชัดเจน — เทียบว่างกับว่าง ไม่ใช่ใบรับรองว่าปลอดภัย
> (`backend/src/lib/auth.ts`'s `resolveAllergenCheck`)
>
> 🔴 **ทำไมต้องมี `allergens_confirmed_at`** — หลังต่อ onboarding เข้า `PUT /api/me/allergens` จริง (J.7)
> `no_allergen_profile` เกิดบั๊กที่ 6 ในตระกูลเดียวกัน: `user_allergens` มี 0 แถวทั้งกรณี "ยังไม่เคยถูก
> ถามเลย" และกรณี "ถูกถามแล้ว ตอบว่าไม่มีสารก่อภูมิแพ้เลยจริงๆ" — สองสถานะนี้แยกจากกันไม่ได้ถ้าดูแค่
> จำนวนแถวใน `user_allergens` ผลคือผู้ใช้ที่เพิ่งตอบคำถามอย่างซื่อสัตย์ว่า "ไม่มี" จะเห็น "ยังไม่ได้ตั้งค่า
> รายการ" ตลอดไป ทั้งที่ตอบไปแล้วจริง แก้โดยเพิ่มคอลัมน์ `user_profiles.allergens_confirmed_at`
> (timestamptz, null = ยังไม่เคยตอบ) เขียนโดย `PUT /api/me/allergens` ทุกครั้งที่เรียกสำเร็จไม่ว่าส่ง
> รายการว่างหรือมีจริง — `resolveAllergenCheck` เช็คคอลัมน์นี้เฉพาะตอน `user_allergens` ว่างเปล่าเท่านั้น
> (ดู `migrations/007_user_profiles_allergens_confirmed.sql`)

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
    "source": "supabase",
    "brand": "Nestlé, เนสเล่",
    "nutriscoreGrade": "a"
  },
  "allergenCheckStatus": "checked",
  "myAllergenMatches": ["กลูเตน"],
  "upfExplainerEn": "This product is NOVA 4 (ultra-processed food) — it contains ingredients no one would use to cook at home, such as flavoring agents, preservatives, or emulsifiers, which are markers of advanced industrial processing. Contains food additives in the ingredient list: E322, E471",
  "upfExplainerTh": "สินค้านี้จัดอยู่ใน NOVA 4 (อาหารแปรรูปขั้นสูง) มีส่วนผสมที่ไม่มีใครใช้ทำอาหารที่บ้าน เช่น วัตถุปรุงแต่งรส สารกันเสีย หรืออิมัลซิไฟเออร์ ซึ่งเป็นตัวบ่งชี้ของกระบวนการแปรรูปขั้นสูง พบวัตถุเจือปนอาหารในรายการส่วนผสม: E322, E471",
  "ingredientsEn": ["Sugar", "Wheat flour"],
  "ingredientsTh": ["น้ำตาล", "แป้งสาลี"],
  "keyNotes": ["keyNoteHighSugar", "keyNoteAdditiveEmulsifier"],
  "nutrimentsAvailable": true
}
```
- `trafficLight`: `"green" | "yellow" | "red"`
- `novaGroup`: `1 | 2 | 3 | 4`
- `source`: `"supabase" | "openfoodfacts" | "gemini"`
- `allergensInProduct`: ชื่อภาษาไทยเสมอ (backend แปลง tag `en:gluten` ของ Open Food Facts เป็น "กลูเตน" ให้แล้ว — ดู `backend/src/lib/allergens.ts`)
- `allergensVerified`: `false` = แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ → `allergensInProduct` ที่ว่าง **ไม่ได้แปลว่าไม่มี**
- `allergenCheckStatus` / `myAllergenMatches`: อยู่นอก `product` เพราะเป็นข้อมูล "ของผู้ใช้" ไม่ใช่ของสินค้า
- `upfExplainerEn` / `upfExplainerTh` (string): คำอธิบายว่าทำไมสินค้านี้ถึงจัดอยู่ใน NOVA group นี้ — สินค้าจาก `source: "supabase"`/`"openfoodfacts"` ไม่เคยผ่าน Gemini เลย จึงมาจาก **template ตายตัว 4 แบบต่อภาษา (keyed ตาม `novaGroup`)** เติมด้วยรายชื่อ `additives_tags` จริงของสินค้านั้น — ไม่ใช่คำอธิบายที่ AI สร้างเฉพาะสินค้าชิ้นนี้ (ดู `backend/src/services/productExplainer.ts`)
  — 🔴 **เดิมเป็นฟิลด์เดียว (`upfExplainer: string`) ภาษาไทยตายตัว** พบบั๊กจริงบนอุปกรณ์: แอปตั้งเป็นอังกฤษ หัวข้อ/ป้ายเป็นอังกฤษหมด แต่ข้อความอธิบายเป็นไทยล้วน — แยกเป็นสองฟิลด์เพื่อให้ frontend เลือกภาษาที่ตรงกับที่ผู้ใช้ตั้งไว้ ณ เวลา render ได้ (เหตุผลเดียวกับที่ `brand` ในหัวข้อ 7 ส่งดิบสองภาษาแล้วให้ frontend เลือกเอง — backend ไม่รู้ภาษาปัจจุบันของแอป และค่าที่เลือกทิ้งไปแล้วตอน fetch ไม่มีทางเปลี่ยนสดตอนผู้ใช้สลับภาษาได้)
- `ingredientsEn` / `ingredientsTh` (string[]): รายการส่วนผสม แยกภาษาจริง แทนที่ `product.ingredients` (ฟิลด์เดิม ยุบเหลือภาษาเดียวเสมอ — ยังอยู่ใน `product` เพื่อความเข้ากันได้ย้อนหลัง แต่ไม่มีจอไหนอ่านโดยตรงแล้ว) เป็น `[]` เมื่อ Open Food Facts ไม่มีข้อความภาษานั้นเลย ไม่ใช่ `null` — 🔴 **แยกส่วนผสมโดย respect วงเล็บ** ไม่ใช่ `.split(",")` ตรงๆ — วัตถุดิบผสม เช่น `"ผลิตจากโปรตีนนมเข้มข้น 9.1%, นมผงเต็มมันเนย 5%"` เขียนอยู่ในวงเล็บเดียวกัน คั่นด้วยจุลภาคข้างในเอง `.split(",")` ตรงๆ จะตัดกลางวงเล็บ ได้ชิ้นส่วนที่วงเล็บไม่ครบคู่ (พบจริงบนอุปกรณ์ บาร์โค้ด `8859473101316`) ดู `splitIngredientsText()` ใน `backend/src/services/productLookup.ts` — ⚠️ `ingredients_text_th` ของ OFF บางแถวมีคำแปลอังกฤษปนอยู่ในเนื้อข้อความไทยเอง (พบจริงบาร์โค้ดเดียวกันนี้: `"ผลิตภัณฑ์นมปราศจากน้ำตาลแลคโตส (Lactose Free Milk Product)..."`) เป็นคุณภาพข้อมูลของ OFF เอง **ไม่ใช่** backend เอาสองฟิลด์มาต่อกัน — `ingredients_text_en` ของแถวเดียวกันนี้สะอาดเป็นอังกฤษล้วน ไม่มีปัญหานี้ ถ้าเจอปัญหานี้ในโหมดไทย ให้รู้ว่าเป็นข้อจำกัดของข้อมูลต้นทาง ไม่ต้องพยายามตัดข้อความทิ้งเอง (เสี่ยงทำส่วนผสมจริงหายไป)
- `keyNotes` (string[]): **รหัส** (ตรงกับ `TranslationKey` ฝั่ง frontend, `frontend/lib/i18n/translations.ts`) ไม่ใช่ข้อความไทยสำเร็จรูปเหมือนเดิม — มาจากเกณฑ์ UK FSA front-of-pack ต่อ nutriments (`keyNoteHighFat` / `keyNoteHighSaturatedFat` / `keyNoteHighSugar` / `keyNoteHighSodium`) กับหมวด E-number ของ `additives_tags` (`keyNoteAdditiveColorant` / `keyNoteAdditivePreservative` / `keyNoteAdditiveAntioxidant` / `keyNoteAdditiveEmulsifier` / `keyNoteAdditiveAcidityRegulator` / `keyNoteAdditiveFlavorEnhancer` / `keyNoteAdditiveSweetenerOrGlaze`) — เป็นชุดคำศัพท์ปิดไม่กี่แบบ จึงให้ frontend แปลเองแบบเดียวกับข้อความ UI คงที่อื่นๆ แทนที่จะส่งข้อความสำเร็จรูปทีละภาษาแบบ `upfExplainer` ด้านบน (ซึ่งเป็นร้อยแก้วอิสระ แปลด้วยรหัสคงที่ไม่ได้)
- `nutrimentsAvailable` (boolean): 🔴 **ต้องเช็คก่อนแปลความหมายของ `keyNotes: []`** — `keyNotes` ว่างได้จาก 2 สาเหตุที่ต่างกันสิ้นเชิง: "ตรวจแล้วจริงๆ ไม่พบอะไรน่ากังวล" (`nutrimentsAvailable: true`) กับ "สินค้านี้ไม่มีข้อมูล nutriments ให้ตรวจเลย" (`nutrimentsAvailable: false` — เกิดขึ้นจริงกับสินค้าบางชิ้นที่ OFF มี nova_group/nutriscore แต่ไม่มี nutriments ตัวเลข) ห้ามแสดง `keyNotes: []` เป็น "ไม่มีข้อควรระวัง" เมื่อ `nutrimentsAvailable` เป็น `false` — จะกลายเป็นการบอกว่าปลอดภัยทั้งที่ไม่เคยตรวจ (เคสจริงที่เจอกับสินค้าน้ำดื่ม Nestlé ระหว่างทดสอบบนอุปกรณ์จริง)
- `product.brand` / `product.nutriscoreGrade` (ทั้งคู่ optional): มีอยู่ในการตอบจริงมาตั้งแต่แรก แต่ไม่เคยอยู่ใน `Product` interface ที่นี่อย่างเป็นทางการมาก่อน (K.6 เพิ่มเข้ามาเพราะ `GET /api/scan-history`, หัวข้อ 9, ใช้ `brand` ตัดสินใจว่าจะโชว์บรรทัดยี่ห้อแยกจากชื่อไหม — เหตุผลเดียวกับ `brand` ในหัวข้อ 7) `brand` เป็นค่าดิบ (คั่นด้วยจุลภาคถ้ามีหลายชื่อ เช่น `"Nestlé, เนสเล่"`) ไม่ตัดเหลือชื่อเดียว — เลือกใช้เองตอน render (`lib/productDisplay.ts`'s `pickBrandAlias`) เหตุผลเดียวกับที่ `upfExplainerEn/Th` แยกสองภาษาไว้ด้านบน — `undefined`/ไม่มีฟิลด์นี้เลย ≠ "ไม่มียี่ห้อจริง" อาจแค่แหล่งข้อมูลไม่ได้ให้มา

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

**Build 8 update:** This endpoint now returns optional product name/brand,
nullable `labelNutrition`, and an account-bound `labelLogToken`. Nutrition-only
labels may return `novaGroup: null`. Photo results can be saved privately through
`POST /api/meal-log/label`, including an explicitly acknowledged unknown-nutrition
entry. They never overwrite the shared product catalog. The earlier ingredient-only
and barcode-required limitations below are historical; the current schema,
request fields and validation are in [Label logging](LABEL_LOGGING_2026-10-09.md).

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
  "novaReasonEn": "Contains MSG (INS621) and flavoring agents",
  "novaReasonTh": "พบวัตถุปรุงแต่งรส INS621 และสารแต่งกลิ่น",
  "confidence": "high",
  "rawText": "ข้อความที่ AI อ่านได้จากภาพ",
  "upfExplainerEn": "Contains MSG (INS621) and flavoring agents",
  "upfExplainerTh": "พบวัตถุปรุงแต่งรส INS621 และสารแต่งกลิ่น",
  "keyNotes": [],
  "nutrimentsAvailable": false
}
```
- `novaReasonEn` / `novaReasonTh`: เหตุผลที่ AI จัดกลุ่มนี้ — เอาไปแสดงให้ผู้ใช้เข้าใจได้ว่าทำไมถึงแดง — 🔴 **เดิมเป็นฟิลด์เดียว (`novaReason: string`)** Gemini ตอบเป็นภาษาไทยเสมอเพราะทั้ง prompt เป็นไทย (`geminiPrompt.ts`) ทำให้แอปตั้งเป็นอังกฤษแต่ยังเห็นย่อหน้าอธิบายเป็นภาษาไทย (บั๊กจริงที่พบบนอุปกรณ์) — prompt เปลี่ยนไปสั่ง Gemini ให้ตอบทั้งสองภาษาในคำตอบ JSON เดียวกันแทน (ดู `geminiPrompt.ts`'s `OUTPUT_FORMAT`) ไม่ใช่เรียก Gemini ซ้ำสองครั้งหรือส่ง `lang` แนบไปกับ request (ค่าที่ backend เลือกทิ้งไปแล้วตอน fetch ไม่มีทางเปลี่ยนสดตอนผู้ใช้สลับภาษาได้ — เหตุผลเดียวกับ `brand` หัวข้อ 7 และ `upfExplainer` หัวข้อ 1)
- `confidence`: `"high" | "medium" | "low"` — ถ้า `"low"` **ควรบอกผู้ใช้ให้ถ่ายใหม่ให้ชัดขึ้น** อย่าแสดงผลเหมือนมั่นใจเต็มที่
- `allergenCheckStatus`: ใช้ `resolveAllergenCheck()` ตัวเดียวกับ `POST /api/scan` (หัวข้อ 1) จึงเป็น `"no_allergen_profile"` ได้เหมือนกันเมื่อผู้ใช้ล็อกอินแล้วแต่ยังไม่เคยตั้งรายการสารก่อภูมิแพ้เลย — endpoint นี้ตั้ง `allergensVerified: true` เสมอ (Gemini อ่านฉลากจริง เชื่อถือได้) ดังนั้นจะไม่มีวันได้ `"source_unreliable"` เลย ต่างจาก `POST /api/scan`
- `upfExplainerEn` / `upfExplainerTh`: endpoint นี้เท่ากับ `novaReasonEn` / `novaReasonTh` ตามลำดับเสมอ **เป๊ะๆ ทุกตัวอักษร** — Gemini อธิบายเหตุผลของ NOVA group มาให้อยู่แล้วในตัวทั้งสองภาษา จึงใช้ตรงๆ ไม่มี template มาทับ (ต่างจาก `POST /api/scan` ที่ไม่มี `novaReason` ให้ใช้เลย — ดูฟิลด์นี้ในเอกสารของ endpoint นั้นด้านบน) ใส่ไว้เพื่อให้ frontend อ่านฟิลด์ชื่อเดียวกัน (`upfExplainerEn`/`upfExplainerTh`) ได้ไม่ว่าผลจะมาจาก endpoint ไหน — ⚠️ ถ้า Gemini เผลอตอบมาแค่ภาษาเดียว (อีกภาษาว่าง) `buildUpfExplainer()` ทิ้งทั้งคู่แล้วเติม template ทั้งสองภาษาแทน ไม่ผสมข้อความจริงภาษาหนึ่งกับ template อีกภาษาในคำตอบเดียวกัน
- `keyNotes` / `nutrimentsAvailable`: เป็น `[]` / `false` เสมอสำหรับ endpoint นี้ — Gemini ไม่เคยให้ตัวเลขโภชนาการ (nutriments) หรือ `additives_tags` กลับมา (อ่านฉลากได้แค่ ingredients/NOVA/allergens/confidence) จึงไม่มีข้อมูลให้คำนวณโน้ตแบบเดียวกับ `POST /api/scan` — ส่ง `nutrimentsAvailable: false` มาตรงๆ เพื่อให้ frontend ใช้กติกาเดียวกับ `POST /api/scan` ได้โดยไม่ต้องจำแยกกฎของ 2 endpoint (ดูคำอธิบายเต็มที่หัวข้อ 1 — `keyNotes` เป็นรหัส/`TranslationKey` เหมือนกัน แม้ endpoint นี้จะได้ `[]` เสมอก็ตาม)

### Error (4xx/5xx)
```json
{ "error": "image_unreadable", "message": "อ่านภาพไม่ออก กรุณาถ่ายใหม่ให้ชัดขึ้น" }
```

ค่า `error` ที่เจอได้ทั้งหมด: `invalid_barcode`, `image_missing`, `image_unreadable`, `server_error`
→ เอา `message` ไปโชว์ผู้ใช้ได้เลย เป็นภาษาไทยอยู่แล้ว

---

## 3. `GET /api/me` — ดึงโปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่

Header (บังคับ): `Authorization: Bearer <access_token>`

### Response — มีโปรไฟล์แล้ว (200)
```json
{
  "displayName": "จูลส์",
  "age": 28,
  "heightCm": 170,
  "weightKg": 72,
  "targetWeightKg": 65,
  "goal": "lose_weight",
  "activityLevel": "moderate",
  "concerns": ["reduce_upf"],
  "allergensConfirmedAt": "2026-08-30T10:00:00.000Z",
  "gender": "female"
}
```
ฟิลด์ไหนที่ผู้ใช้ยังไม่เคยกรอกจะเป็น `null` (ไม่ใช่หายไปจาก response)

`allergensConfirmedAt` เป็น `null` หมายถึง **ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย** (ต่างจาก
`user_allergens` ว่างเพราะ "ตอบแล้วว่าไม่มี") เขียนเฉพาะจาก `PUT /api/me/allergens` (§6) —
frontend's `resolveOnboardingDestination()` (`frontend/lib/profile.ts`) ใช้ค่านี้ตัดสินใจว่า
session ที่ล็อกอินอยู่ควรกลับไปทำ onboarding ขั้นไหนต่อ ไม่ใช่แค่สัญญาณภายใน `resolveAllergenCheck`
ฝั่ง backend เท่านั้น

`gender` เป็นหนึ่งใน `"female"` `"male"` `"other"` หรือ `null` (ยังไม่เคยตอบ) — ดู
`migrations/008_user_profiles_gender.sql` เก็บไว้เพื่อใช้เป็นค่าคงที่ในสูตร Mifflin-St Jeor
(`frontend/lib/nutritionTargets.ts`) เท่านั้น — `"other"` ไม่ใช่ error แต่สูตรตีพิมพ์ค่าคงที่ไว้แค่
สำหรับ female/male เท่านั้น ผู้เรียกต้องเช็คค่านี้ก่อนคำนวณ ไม่ใช่เดาแทนด้วยการเฉลี่ยหรือเลือกค่าใด
ค่าหนึ่งให้เงียบๆ

### Response — ยังไม่เคยบันทึกโปรไฟล์เลย (404)
```json
{ "error": "profile_not_found", "message": "ยังไม่มีโปรไฟล์ผู้ใช้นี้" }
```
> ⚠️ **สำคัญ**: `404` ที่นี่แปลว่า **"ผู้ใช้คนนี้ยังไม่เคยทำ onboarding"** ไม่ใช่ error ทั่วไป — นี่คือ
> สัญญาณที่ frontend ใช้แยก "ล็อกอินสำเร็จแต่โปรไฟล์ยังไม่มี" ออกจาก "โปรไฟล์มีอยู่แล้ว" ทั้ง
> `login.tsx` และ cold-start bootstrap (`app/_layout.tsx`) เรียก endpoint นี้แล้วส่งผลลัพธ์เข้า
> `resolveOnboardingDestination()` เพื่อตัดสินว่าจะพา session ไปหน้าไหนต่อ (onboarding ขั้นที่ยัง
> ไม่เสร็จ vs. Home) แทนที่จะสมมติว่ามีบัญชี = onboarding เสร็จแล้วเสมอเหมือนก่อนหน้านี้

### Error
```json
{ "error": "unauthorized", "message": "กรุณาเข้าสู่ระบบก่อนใช้งาน" }
```

---

## 4. `PUT /api/me` — สร้าง/แก้ไขโปรไฟล์ (partial update)

Header (บังคับ): `Authorization: Bearer <access_token>`

### Request
ส่งเฉพาะฟิลด์ที่ต้องการแก้ — ฟิลด์ที่ไม่ส่งมาจะไม่ถูกแตะเลย (ไม่ใช่ถูกเขียนทับด้วย `null`)
```json
{ "age": 29, "goal": "build_muscle" }
```
ฟิลด์ที่รับได้ทั้งหมด: `displayName`, `age`, `heightCm`, `weightKg`, `targetWeightKg`, `goal`, `activityLevel`, `concerns` (string[]), `gender`

`goal` ต้องเป็นหนึ่งใน 6 ค่านี้เท่านั้น (ตรงกับ `frontend/lib/goals.ts` และ CHECK constraint ของ migration 005):
`lose_weight` `build_muscle` `maintain_health` `improve_energy` `better_sleep` `disease_prevention`

`gender` ต้องเป็นหนึ่งใน `female` `male` `other` เท่านั้น (ตรงกับ `frontend/app/about-you.tsx`'s
`GENDERS` และ CHECK constraint ของ migration 008)

### Response (200)
เหมือน `GET /api/me` เป๊ะๆ — คืนโปรไฟล์เต็มหลังบันทึก (insert ถ้ายังไม่มีแถว, update ถ้ามีแล้ว)

### Error
```json
{ "error": "invalid_goal", "message": "goal ต้องเป็นหนึ่งใน: lose_weight, build_muscle, ..." }
```
```json
{ "error": "invalid_gender", "message": "gender ต้องเป็นหนึ่งใน: female, male, other" }
```
```json
{ "error": "empty_patch", "message": "ต้องส่งอย่างน้อย 1 ฟิลด์: displayName, age, ..." }
```
`empty_patch`: กัน body ว่างหรือพิมพ์ผิด (เช่นส่ง `display_name` แบบ snake_case แทน `displayName`)
ไม่ให้ผ่านไปสร้างแถวโปรไฟล์เปล่าๆ เงียบๆ — ถ้าเกิดขึ้นจริง `GET /api/me` จะคืน `200` (มีแถวแล้ว)
ทั้งที่ผู้ใช้ไม่เคยกรอกอะไรเลย ทำให้ signal "onboarding แล้วหรือยัง" ใช้ไม่ได้

---

## 5. `GET /api/me/allergens` — ดึงรายการสารก่อภูมิแพ้ของผู้ใช้

Header (บังคับ): `Authorization: Bearer <access_token>`

### Response (200)
```json
{ "allergens": ["นม", "กลูเตน"] }
```
ชื่อไทยตาม canonical เท่านั้น (14 ชนิด — ดู `backend/src/lib/allergens.ts`) ไม่มีข้อมูลเลยคืน `{ "allergens": [] }`

---

## 6. `PUT /api/me/allergens` — แทนที่รายการสารก่อภูมิแพ้ทั้งชุด

> ตามการตัดสินใจใน `docs/DECISION_user_allergens.md` (ทางเลือก B) — endpoint นี้คือด่านตรวจ
> canonical name ฝั่งเซิร์ฟเวอร์ ที่เอกสารนั้นระบุว่าเป็นเหตุผลหลักที่เลือกทำ endpoint แทนให้ frontend
> เขียนตรงเข้า Supabase

Header (บังคับ): `Authorization: Bearer <access_token>`

### Request
**Full replace ไม่ใช่ merge** — ส่งรายการทั้งหมดที่ต้องการให้เป็นผลลัพธ์สุดท้าย ไม่ใช่แค่รายการที่เพิ่ม
```json
{ "allergens": ["นม", "กลูเตน"] }
```
ล้างรายการทั้งหมด: ส่ง `{ "allergens": [] }`

### Response (200)
```json
{ "allergens": ["นม", "กลูเตน"] }
```
(หลัง dedupe ถ้าส่งชื่อซ้ำมา)

**ผลข้างเคียง (สำคัญ):** เรียกสำเร็จ (200) ทุกครั้ง ไม่ว่า `allergens` จะว่างเปล่าหรือมีรายการจริง จะตั้ง
`user_profiles.allergens_confirmed_at = now()` ด้วยเสมอ — เป็นสัญญาณ "ตอบคำถามข้อนี้แล้ว" ที่แยกจาก
ค่าที่ตอบ ใช้โดย `resolveAllergenCheck` (ดูหัวข้อ "ทำไมต้องมี `allergens_confirmed_at`" ด้านบน) ไม่มี
endpoint แยกให้อ่าน/ล้างค่านี้ตรงๆ — อ่านได้ทางเดียวคือผ่าน `GET /api/me`'s `allergensConfirmedAt`
(§3) ซึ่งใช้ทั้งภายใน `resolveAllergenCheck` และภายนอกโดย frontend's `resolveOnboardingDestination()`

### Error
```json
{ "error": "invalid_allergens", "message": "allergens ต้องเป็น array ของชื่อสารก่อภูมิแพ้ (string[])" }
```
```json
{ "error": "invalid_allergens", "message": "ไม่รู้จักสารก่อภูมิแพ้: Milk — ต้องเป็นชื่อไทยตาม canonical เท่านั้น" }
```
ชื่อที่ไม่ตรง canonical (เช่น `"Milk"` แทน `"นม"`) ถูกปฏิเสธที่นี่ **ก่อน**เขียนลงฐานข้อมูล — นี่คือจุด
ป้องกันบั๊กจริงที่เคยเกิด (ดู `DECISION_user_allergens.md`) ที่ frontend เก็บชื่อผิดรูปแบบแล้ว
`matchUserAllergens()` จับคู่ไม่เจอเงียบๆ (validate ไม่ผ่านก็ไม่ตั้ง `allergens_confirmed_at` เช่นกัน)

---

## 7. `GET /api/meal-log?date=YYYY-MM-DD` — ดึงบันทึกการกินของวันนั้น

Header (บังคับ): `Authorization: Bearer <access_token>`

`date` เป็น optional — ไม่ส่งมา default เป็น **วันนี้ตามเวลาไทย (Asia/Bangkok, UTC+7 คงที่ ไม่มี DST)**
ไม่ใช่ UTC — เลือกเพราะผู้ใช้ทั้งหมดอยู่ไทย ถ้าใช้ UTC ตรงๆ มื้อดึกๆ (20:00-23:59 ไทย = หลังเที่ยงคืน
UTC) จะถูกนับเป็นวันถัดไปผิด

### Response (200)
```json
{
  "date": "2026-08-28",
  "entries": [
    {
      "id": "a1b2c3...",
      "barcode": "3017620422003",
      "product": "Nutella",
      "brand": "Ferrero",
      "time": "2026-08-28T02:00:00.000Z",
      "portions": 2,
      "mealType": "breakfast",
      "nova": 4,
      "nutriScore": "e",
      "cal": 1078,
      "protein": 12.6,
      "carbs": 115,
      "fat": 61.8,
      "fiber": 7.2,
      "nutritionBasis": "per_100g",
      "basisQuantity": null,
      "basisQuantityUnit": null
    }
  ],
  "summary": {
    "cal": 1078,
    "protein": 12.6,
    "carbs": 115,
    "fat": 61.8,
    "fiber": 7.2,
    "upfPercent": 100,
    "basis": "per_100g"
  }
}
```
- `fiber` (เพิ่ม K.6) ทำงานเหมือน `cal`/`protein`/`carbs`/`fat` ทุกประการ (คีย์ OFF ยืนยันจาก
  `products` table จริงแล้วว่าเป็น `fiber_100g`) — ใช้เป็น "กินไปแล้ววันนี้" จริงของ Home's Fiber
  ProgressBar (`frontend/app/home.tsx`) แทนเลข mock เดิม
- `cal`/`protein`/`carbs`/`fat`/`fiber` ต่อเอนทรี **(แก้ไขจากเดิม — was known gap)**: ค่า nutriments
  ต่อ 100 กรัม/มล. **คูณด้วย `portions` และตัวคูณฐานของแถวนั้น** ไม่ใช่คูณ `portions` ตรงๆ เสมอเหมือนก่อน
  migration 009 — สาเหตุที่แก้: สินค้า Sunshine Dairy (บาร์โค้ด 8859473101316) แสดงโปรตีน 33 กรัมบน
  ฉลากขวด 340 มล. แต่ Meal Log เคยแสดง 9.7 กรัม (ค่าต่อ 100 มล. ตรงๆ) เพราะไม่มีข้อมูลขนาดบรรจุภัณฑ์
  ให้คำนวณเป็น "ต่อบรรจุภัณฑ์" ได้เลย
  - `nutritionBasis: "package"` — รู้ขนาดบรรจุภัณฑ์จริง (`products.product_quantity` ตอนบันทึก) ตัวคูณ
    คือ `basisQuantity / 100` (เช่น 340/100 = 3.4) `basisQuantity`/`basisQuantityUnit` คือขนาด **ที่ใช้
    จริงตอนบันทึกแถวนี้** ไม่ใช่ค่าปัจจุบันของ `products` (ซึ่งอาจถูก sync ทับด้วยค่าใหม่ทีหลังได้) —
    เก็บไว้ที่แถวเองเพื่อให้ประวัติไม่เปลี่ยนความหมายย้อนหลังถ้า `products` เปลี่ยน
  - `nutritionBasis: "per_100g"` — ไม่รู้ขนาดบรรจุภัณฑ์ (พบได้ทั้งจากแถวที่บันทึกก่อน migration 009
    และสินค้าที่ Open Food Facts เองไม่มี `product_quantity`) ตัวคูณคือ `portions` ตรงๆ (พฤติกรรมเดิม
    ก่อนรอบนี้) `basisQuantity`/`basisQuantityUnit` เป็น `null` เสมอในกรณีนี้ — **frontend ต้องแสดง
    ป้ายตามฐานของแต่ละเอนทรีเอง** ("ต่อบรรจุภัณฑ์ (340 มล.)" หรือ "ต่อ 100 ก.") ไม่ใช่สมมติว่าทุกแถว
    ในวันเดียวกันใช้ฐานเดียวกัน — แถวเก่ากับแถวใหม่ในวันเดียวกันมีฐานคนละอย่างกันได้จริง
  - `summary.basis` = `"per_100g" | "package" | "mixed" | null` — ผลรวมตัวเลข (`cal`/`protein`/...)
    ถูกต้องเสมอไม่ว่าฐานจะผสมกันไหม (แต่ละเอนทรีคูณด้วยฐานของตัวเองก่อนรวม) แต่ข้อความอธิบายใต้ยอดรวม
    ต้องอ่านค่านี้ก่อนเลือกคำพูด — `"mixed"` ต้องบอกว่าผสมกัน ไม่ใช่เลือกพูดฐานใดฐานหนึ่งเฉยๆ ซึ่งจะเป็น
    การโกหกอีกครึ่งของยอดรวม `null` เมื่อไม่มีเอนทรีเลยในวันนั้น
  - ไม่มีการแก้ไข mL-vs-g density: nutriments เป็น "ต่อ 100 กรัม" เสมอไม่ว่าสินค้าจะวัดเป็นน้ำหนักหรือ
    ปริมาตร ตัวคูณด้านบนถือว่าตัวเลขปริมาณ (เช่น 340 ml) เทียบเท่ากับ 340 หน่วยของฐาน 100 กรัม
    ตรงๆ โดยไม่ปรับด้วยความหนาแน่น — ตั้งใจ ไม่ใช่มองข้าม: Open Food Facts เองก็ไม่ปรับความหนาแน่น
    ตอนคำนวณค่า `_serving` จาก `_100g` (ยืนยันจาก API จริงของบาร์โค้ดนี้ — `nutrition_data_per:
    "serving"` แปลว่าตัวเลขที่ผู้ผลิตพิมพ์บนฉลากจริงคือค่าต่อหน่วยบริโภค แล้ว OFF หารด้วย 3.4 เพื่อได้
    `_100g` เอง ไม่ใช่กลับกัน — คูณกลับด้วย 3.4 จึงได้ตัวเลขบนฉลากจริงเป๊ะ ไม่ใช่แค่ประมาณ) สำหรับนม
    (ความหนาแน่น ≈1.03 g/mL) ความคลาดเคลื่อนจากการไม่ปรับนี้อยู่ที่ ~3% ซึ่งหายไปในความละเอียดที่แอป
    แสดงผล (ทศนิยม 1 ตำแหน่ง)
- ถ้าสินค้าของเอนทรีนั้นไม่มี `nutriments` เลย (เช่นบันทึกจากรูปถ่ายที่ผ่าน Gemini) `cal`/`protein`/
  `carbs`/`fat`/`fiber` ของเอนทรีนั้นเป็น **`null`** (ไม่ใช่ `0` — `0` แปลว่า "มีข้อมูลแล้วบังเอิญเป็นศูนย์")
  และ**ไม่ถูกนับเข้า `summary` เลย** ไม่ใช่นับเป็น 0 ที่จะทำให้ยอดรวมของวันดูต่ำกว่าความจริงแบบเงียบๆ
- `summary.cal`/`protein`/`carbs`/`fat`/`fiber` เป็น `number | null` แต่ละตัวแยกกัน: **`null`** = ไม่มีเอนทรีไหน
  เลยในวันนั้นที่มีค่านั้นจริง (ไม่มีเอนทรีเลย หรือมีแต่ทุกเอนทรีขาดค่านั้น — เอนทรีหนึ่งอาจมี `cal` แต่ไม่มี
  `protein` เพราะ nutriments ของ OFF มักไม่ครบทุกคีย์ จึงนับแยกทีละ macro) — ต่างจาก `0` ที่แปลว่า
  "รวมจากเอนทรีที่มีข้อมูลจริงแล้วได้ศูนย์" เหตุผลเดียวกับ null-vs-0 ระดับเอนทรีเดี่ยวด้านบน แค่ยกขึ้นมา
  อีกชั้นหนึ่ง — ห้ามแสดง `null` เป็น "วันนี้กินไป 0 แคล"
- `summary.upfPercent` = เปอร์เซ็นต์ของเอนทรีที่เป็น `nova === 4` จากเอนทรีทั้งหมดของวันนั้น (นับจาก
  `nova_group` ไม่ใช่จาก `nutriments` จึงยังนับได้แม้เอนทรีนั้นไม่มีข้อมูลโภชนาการ) เป็น `number | null` —
  **`null`** เมื่อไม่มีเอนทรีเลยในวันนั้น (0/0 หา % ไม่ได้จริง ไม่ใช่ `0%` ที่วัดได้) ต่างจาก "มีเอนทรีแล้ว
  ไม่มีสักอันเป็น NOVA 4" ซึ่งเป็น `0%` ที่วัดได้จริง
- `product`: ใช้ `fallbackName()` เดียวกับ `POST /api/scan` (`backend/src/services/productLookup.ts`)
  — `name_th` ถ้ามี ไม่งั้น `name_en` ไม่งั้น brand (+ quantity ถ้ามี, ตัดเหลือชื่อแรกด้วย
  `firstBrandAlias()` ก่อนเสมอ) ไม่งั้นข้อความ "ไม่ทราบชื่อสินค้า" ตายตัว — **แต่เฉพาะตอนมีแถวสินค้า
  join ได้จริงเท่านั้น**; ถ้า join ไม่เจอสินค้าเลย (เช่น barcode เป็น null) `product` ยังเป็น `null`
  เหมือนเดิม ไม่ใช่ข้อความ fallback ตายตัว — คนละเคสกับ "มีสินค้าแต่ไม่มีชื่อ"
- `brand`: `products.brand` **ดิบ ไม่ตัดทิ้ง** — เป็นรายการชื่อเรียงคั่นด้วยจุลภาคของ Open Food Facts
  ตามที่เก็บไว้จริง (เช่น `"Nestlé, เนสเล่"` — ชื่อเดียวกันคนละอักษร ไม่ใช่ยี่ห้อสองยี่ห้อ) ทั้งที่นี่และ
  `POST /api/scan` — ⚠️ ต่างจาก `product` ด้านบนที่ผ่าน `firstBrandAlias()` แล้ว: ฟิลด์ `brand`
  ตั้งใจส่งดิบทั้งก้อนโดยเฉพาะ เพราะการเลือกชื่อที่ตรงภาษา (ไทย vs อังกฤษ) ต้องทำฝั่ง frontend ณ
  เวลา render (ขึ้นกับภาษาที่เลือกอยู่ตอนนั้น ไม่ใช่ตอน fetch) — ดู `frontend/lib/productDisplay.ts`
  `pickBrandAlias()` — ถ้า backend ตัดทิ้งเหลือชื่อเดียวก่อนส่งมา สลับภาษาที่จอจะไม่มีชื่ออีกแบบให้เลือก
  เลยจนกว่าจะ fetch ใหม่

### Error
```json
{ "error": "invalid_date", "message": "date ต้องอยู่ในรูปแบบ YYYY-MM-DD" }
```
(รวมถึงวันที่ที่ไม่มีจริงในปฏิทิน เช่น `2024-02-30`)

---

## 8. `POST /api/meal-log` — เพิ่มบันทึกการกิน 1 รายการ

Header (บังคับ): `Authorization: Bearer <access_token>`

### Request
```json
{ "barcode": "3017620422003", "portions": 2, "mealType": "breakfast" }
```
- `barcode` (บังคับ): ต้องมีอยู่ใน `products` แล้วเท่านั้น (สแกนหรือถ่ายรูปฉลากให้บันทึกลงแคตตาล็อกก่อน)
- `portions` (optional, default `1`)
- `mealType` (optional, default `null`) — **ยังไม่มี validation ค่าที่รับได้** ตั้งใจตามที่ migration 006
  ระบุไว้ว่ายังไม่มีหน้า "Add to Meal Log" จริงจึงยังไม่ชัดว่าค่าจะเป็น `"breakfast"` หรือ `"Breakfast"`
- `logged_at` **ไม่มีในนี้เลย** — ใช้เวลา `now()` ของฐานข้อมูลเสมอ แม้ว่า HANDOFF สเปกของหน้า "Add to
  Meal Log" (screen 12) จะมีช่อง "Time" ให้ผู้ใช้เลือกเวลาย้อนหลังได้ — ยังไม่ทำในรอบนี้เพราะ prompt
  นี้กำหนด request shape ไว้แค่ 3 ฟิลด์นี้ ถ้าต้องให้เลือกเวลาเองจริง ต้องเพิ่ม field แยกต่างหากทีหลัง
  (schema เองก็ไม่มีคอลัมน์ `notes` ที่ screen 12 สเปกไว้เหมือนกัน — known gap เดียวกัน)

### Response (201)
```json
{
  "id": "a1b2c3...",
  "barcode": "3017620422003",
  "portions": 2,
  "mealType": "breakfast",
  "time": "2026-08-28T02:00:00.000Z"
}
```

### Error
```json
{ "error": "invalid_barcode", "message": "รูปแบบบาร์โค้ดไม่ถูกต้อง" }
```
```json
{ "error": "product_not_found", "message": "ไม่พบสินค้านี้ในระบบ — ต้องสแกนหรือถ่ายรูปฉลากให้บันทึกลงแคตตาล็อกก่อน" }
```

### ⚠️ ก่อนเพิ่มส่วนแสดงโภชนาการ (macros) ใน Product Analysis (screen 10/11)

**ยังไม่มีใครสร้างส่วนนี้** — `POST /api/scan`/`POST /api/analyze-label` ไม่คืนตัวเลข cal/protein/
carbs/fat เลย และ `product-analysis.tsx`/`add-to-meal-log.tsx` ไม่อ่าน `nutriments` เลยสักบรรทัด
(ยืนยันจากโค้ดจริงตรงๆ ตอนไล่หาว่า "โปรตีน 33" ที่เห็นบนขวดมาจากไหน — คำตอบคือฉลากสินค้าเอง ไม่ใช่จอนี้)
คงเป็นแบบนี้มาตั้งแต่ reskin เริ่มต้น (HANDOFF.md แถว screen 10/11 ไม่มีส่วนนี้ในสเปกเลย ทั้งข้อความ
และ artboard จริงใน scanalyze-reskin.html) ไม่ใช่ของที่เคยมีแล้วถูกตัดออกไป

ตอนนี้กฎ "สินค้าเดียวไม่ควรขึ้นคนละตัวเลขในสองจอ" เป็นจริงอยู่ **เพราะจอนี้ยังไม่แสดงตัวเลขอะไรเลย**
ไม่ใช่เพราะมีกลไกอะไรบังคับไว้ — ถ้าใครเพิ่มส่วนโภชนาการเข้าไปในอนาคตโดยไม่ทำตามนี้ กฎข้อนี้จะพังทันที:

1. ต้องใช้สูตรเดียวกับ `POST /api/meal-log` เป๊ะ (§8 ด้านบน): ต่อบรรจุภัณฑ์เมื่อรู้ขนาดจริง
   (`products.product_quantity`/`product_quantity_unit`) ไม่งั้นตกไปที่ต่อ 100 กรัม — ห้ามอ่าน
   `nutriments['xxx_serving']` ของ Open Food Facts ตรงๆ มาโชว์เฉยๆ (ค่านั้นอาจเป็นสัดส่วนย่อยของ
   บรรจุภัณฑ์จริงสำหรับสินค้าบางชนิด ไม่ใช่ทั้งบรรจุภัณฑ์เสมอไปแบบที่บาร์โค้ดนี้บังเอิญเป็น)
2. ต้องมีป้ายกำกับฐานติดไปกับตัวเลขเสมอ ("ต่อบรรจุภัณฑ์ (340 มล.)" หรือ "ต่อ 100 ก.") แบบเดียวกับที่
   Meal Log ใช้ — ห้ามโชว์ตัวเลขเปล่าๆ โดยไม่บอกว่าเป็นค่าต่ออะไร

---

## 9. `GET /api/scan-history` — ประวัติการสแกนล่าสุด (สำหรับ Home's "recent scans")

Header (บังคับ): `Authorization: Bearer <access_token>`

`scan_history` (migration 003) มีมาตั้งแต่ก่อนหน้านี้แล้วแต่ไม่มี route ไหนอ่าน/เขียนเลยจนถึง K.6 —
เขียนได้จาก `POST /api/scan` และ `POST /api/analyze-label` เท่านั้น (service_role, ไม่มี insert policy
ให้ผู้ใช้เขียนเอง — กันยัดประวัติปลอม) เขียนเฉพาะตอนล็อกอินอยู่และ lookup สำเร็จจริงเท่านั้น
(`found: true` ของ `/api/scan`, หรือมี `barcode` ของ `/api/analyze-label`) — เขียนล้มเหลว (เช่น
migration ยังไม่ apply) ถูก log แล้วกลืนไว้ ไม่ทำให้ request หลักพังตาม (ผลสแกน/วิเคราะห์ต้องถึงผู้ใช้เสมอ)

### Response (200)
```json
{
  "scans": [
    { "id": "a1b2...", "barcode": "8850188800010", "scannedAt": "2026-09-03T10:00:00.000Z", "name": "ชื่อสินค้า", "brand": "ยี่ห้อ, Brand", "novaGroup": 4 },
    { "id": "c3d4...", "barcode": "8850124003829", "scannedAt": "2026-09-02T15:00:00.000Z", "name": "Nestlé", "brand": null, "novaGroup": 1 }
  ]
}
```
- คืนสูงสุด **2 แถว** (HANDOFF screen 07's "2 recent scan rows" — ค่าคงที่ตาม layout ไม่ใช่ query param)
- **dedupe ตาม `barcode`**: สแกนสินค้าเดิมซ้ำๆ กันไม่ทำให้ list เต็มไปด้วยสินค้าเดียวกัน — เก็บครั้งล่าสุด
  ของแต่ละบาร์โค้ดเท่านั้น `scan_history` เองยังเก็บทุกแถวแยกกันเหมือนเดิม การยุบนี้เกิดตอนสร้าง
  response สำหรับ endpoint นี้เท่านั้น
- `name` / `brand` / `novaGroup`: อ่านมาจาก snapshot ที่บันทึกไว้ตอนสแกน (`result` column) ไม่ใช่ join
  สดกับ `products` — 🔴 **เก็บ snapshot โดยตั้งใจ** (ตามที่ 003 ระบุไว้แต่แรก: ข้อมูลสินค้าอาจเปลี่ยน
  ภายหลัง แต่ประวัติควรบอกว่า "ตอนนั้นเห็นอะไร") `scan_history.barcode` ไม่มี FK ไป `products` เลย —
  join สดจะไม่มีทาง fallback ที่สมเหตุสมผลถ้าแถวนั้นหายไปจาก `products`
- `brand`: `null` เมื่อไม่มีข้อมูลยี่ห้อแยกเลย (แถวจาก `/api/analyze-label` ที่ไม่มี `product.brand` ให้
  ใช้) — frontend ใช้ตัดสินใจว่าจะโชว์บรรทัดยี่ห้อแยกจาก `name` ไหม (เดียวกับ `isBrandDerivedName` ที่
  `MealLogEntry.brand` ใช้อยู่แล้ว, หัวข้อ 7) — `name` เองผ่าน `fallbackName()` มาแล้วเสมอ จึงอาจเป็น
  ยี่ห้อล้วนๆ อยู่แล้วสำหรับสินค้าที่ไม่มีชื่อ (เช่นน้ำดื่มที่มีแค่ยี่ห้อ)

### Error
```json
{ "error": "unauthorized", "message": "กรุณาเข้าสู่ระบบก่อนใช้งาน" }
```

---

## TypeScript types (ก๊อปไปใช้ในฝั่ง frontend ได้เลย)

```ts
type NovaGroup = 1 | 2 | 3 | 4;
type TrafficLight = "green" | "yellow" | "red";

interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[]; // ⚠️ ยุบเหลือภาษาเดียวเสมอ (th ก่อน en) — ไม่มีจอไหนอ่านตรงๆ แล้ว ใช้ ScanResponse.ingredientsEn/Th แทน (ดูหัวข้อ 1)
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  allergensInProduct: string[];   // สารที่ "สินค้า" มี — ไม่ใช่สารที่ผู้ใช้แพ้
  allergensVerified: boolean;     // false = ว่างไม่ได้แปลว่าไม่มี
  source: "supabase" | "openfoodfacts" | "gemini";
  brand?: string | null;          // ดิบ ไม่ตัดเหลือชื่อเดียว — ดูหัวข้อ 1
  nutriscoreGrade?: string | null;
}

type AllergenCheckStatus = "checked" | "not_logged_in" | "no_allergen_profile" | "source_unreliable";

interface ScanResponse {
  found: boolean;
  product?: Product;
  allergenCheckStatus?: AllergenCheckStatus;
  myAllergenMatches?: string[] | null;  // null = ตรวจไม่ได้ ห้ามแสดงว่าปลอดภัย
  message?: string;
  // มีเฉพาะตอน found: true — ดูคำอธิบายเต็มที่หัวข้อ 1 ด้านบน
  // upfExplainerEn/Th: เดิมเป็นฟิลด์เดียว (upfExplainer) ภาษาไทยตายตัว — แยกสองภาษาให้ frontend
  // เลือกเองตอน render (เหตุผลเดียวกับ brand ใน MealLogEntry ด้านล่าง)
  upfExplainerEn?: string;
  upfExplainerTh?: string;
  // รายการส่วนผสมแยกภาษาจริง (ไม่ใช่ product.ingredients ด้านบน) — [] เมื่อ OFF ไม่มีข้อความภาษานั้น
  // ดูหัวข้อ 1 เรื่อง splitIngredientsText() และคุณภาพข้อมูล ingredients_text_th ของ OFF
  ingredientsEn?: string[];
  ingredientsTh?: string[];
  keyNotes?: string[]; // รหัส (TranslationKey ฝั่ง frontend) ไม่ใช่ข้อความไทยสำเร็จรูป — ดูหัวข้อ 1
  nutrimentsAvailable?: boolean; // ต้องเช็คก่อนแปลความหมาย keyNotes: [] — ดูหัวข้อ 1
}

interface AnalyzeLabelResponse {
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  // เดิมเป็นฟิลด์เดียว (novaReason) — Gemini ตอบเป็นไทยเสมอเพราะทั้ง prompt เป็นไทย แยกสองภาษา
  // ให้ Gemini ตอบทั้งคู่มาในคำตอบ JSON เดียวกันแทน (ดูคำอธิบายเต็มที่หัวข้อ 2 ด้านบน)
  novaReasonEn: string;
  novaReasonTh: string;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus;
  myAllergenMatches: string[] | null;
  confidence: "high" | "medium" | "low";
  rawText: string;
  upfExplainerEn: string;  // เท่ากับ novaReasonEn เป๊ะๆ เสมอ — ดูหัวข้อ 2 ด้านบน
  upfExplainerTh: string;  // เท่ากับ novaReasonTh เป๊ะๆ เสมอ
  keyNotes: string[];    // เป็น [] เสมอ — Gemini ไม่มี nutriments ให้คำนวณ (รหัส เหมือน ScanResponse ด้านบน)
  nutrimentsAvailable: boolean; // เป็น false เสมอ — เหตุผลเดียวกับ keyNotes
}

interface ApiError {
  error: string;
  message: string;
}

// ── /api/me, /api/me/allergens, /api/meal-log — ทั้งหมดบังคับล็อกอิน (401 ถ้าไม่มี/หมดอายุ token)

type Goal =
  | "lose_weight"
  | "build_muscle"
  | "maintain_health"
  | "improve_energy"
  | "better_sleep"
  | "disease_prevention";

interface ProfileResponse {
  displayName: string | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  goal: Goal | null;
  activityLevel: string | null;
  concerns: string[] | null;
  allergensConfirmedAt: string | null; // null = ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย
  gender: "female" | "male" | "other" | null;
}

interface AllergensResponse {
  allergens: string[]; // ชื่อไทย canonical เท่านั้น
}

interface MealLogEntry {
  id: string;
  barcode: string | null;
  product: string | null;
  brand: string | null;
  time: string; // ISO 8601
  portions: number;
  mealType: string | null;
  nova: NovaGroup | null;
  nutriScore: string | null;
  // null = สินค้าไม่มีข้อมูลโภชนาการ (ไม่นับเข้า summary) — ไม่ใช่ 0
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
}

interface MealLogResponse {
  date: string; // YYYY-MM-DD ตามเวลาไทย
  entries: MealLogEntry[];
  summary: {
    // null = ไม่มีเอนทรีไหนเลยมีค่านี้จริง (นับแยกทีละ macro) — ไม่ใช่ 0 ที่แปลว่า "รวมแล้วได้ศูนย์จริง"
    cal: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
    fiber: number | null;
    upfPercent: number | null; // % ของเอนทรีที่เป็น NOVA 4 — null ถ้าไม่มีเอนทรีเลย ไม่ใช่ 0% หรือ NaN
  };
}

interface ScanHistoryEntry {
  id: string;
  barcode: string;
  scannedAt: string; // ISO 8601
  name: string;       // จาก snapshot ตอนสแกน — ดูหัวข้อ 9
  brand: string | null;
  novaGroup: NovaGroup;
}

interface ScanHistoryResponse {
  scans: ScanHistoryEntry[]; // สูงสุด 2 แถว, dedupe ตาม barcode แล้ว — ดูหัวข้อ 9
}
```

---

## กติกาการแก้ contract นี้

### Experimental product guidance (local prototype; not released)

`GET /api/product-guidance/:barcode` is a public, read-only endpoint. It returns
`{ scores, category, status, alternatives, checkedAt }`. `scores` is the existing
product-scores response. `category` is `{ tag, en, th }` or null. `status` is
`ready | no_better_match | unsupported_category | unknown_score | unavailable`.
Each alternative contains `barcode, name, brand, imageUrl, nutriGrade,
nutriVersion, nova, greenGrade, allergens, allergenDataKnown, sameMarket`.
Only named, pictured products in the same supported food family with a strictly
better Nutri-Score under the same known algorithm version qualify. NOVA and
Green-Score are not ranking factors. Availability and allergy safety are not
guaranteed. A failed search returns `unavailable` without hiding current scores.
No personalized data is sent to OFF or stored in the public candidate cache.
Frontend filters known allergen/trace matches using a freshly loaded profile;
it withholds candidates while a signed-in user's allergy profile is unavailable.
Daily guidance counts today's saved meal-log entries rated D/E, not scans,
packages, servings or a medical risk threshold. Unknown grades remain unknown.
The frontend feature is opt-in via `EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED=true`.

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
