# Scanalyze

แอปช่วยอ่านข้อมูลอาหารบรรจุภัณฑ์: สแกนบาร์โค้ด อ่านฉลากด้วย AI ดูระดับการแปรรูป **NOVA** ตรวจข้อมูลสารก่อภูมิแพ้ และบันทึกสารอาหารตามปริมาณที่กิน

**สถานะ:** อยู่ระหว่างพัฒนาและทดสอบ เน้น iOS Development Build ยังไม่ใช่เวอร์ชันพร้อมเผยแพร่ทั่วไป เอกสารนี้อธิบายโค้ดบน branch ที่กำลังเปิดดู ไม่ใช่การรับรองว่าทุกฟีเจอร์ผ่านการทดสอบบนทุกอุปกรณ์

## ฟีเจอร์ปัจจุบัน

| ส่วน | สิ่งที่ทำได้ |
| --- | --- |
| บัญชีและโปรไฟล์ | อีเมล/Google Sign-In เมื่อกำหนด OAuth และ native build ถูกต้อง, เป้าหมายและสารก่อภูมิแพ้ |
| สแกนบาร์โค้ด | EAN-13/EAN-8, ค้นสินค้า, แสดงผลวิเคราะห์และประวัติ |
| อ่านฉลากด้วย AI | ถ่ายส่วนผสมให้ Gemini อ่าน ประเมิน NOVA และระบุสารก่อภูมิแพ้ พร้อมสถานะรอและข้อผิดพลาด |
| บันทึกอาหาร | เลือกหน่วยบริโภคหรือ **“กินทั้งบรรจุภัณฑ์”**, ยืนยันขนาด และเก็บ nutrition snapshot |
| ภาพรวม | จำนวนรายการ ประเภทมื้อ สารอาหาร ความครบถ้วนของข้อมูล และรายการอาหารรายวัน อัปเดตเมื่อเปิดหน้า |
| UI | ภาษาไทย/อังกฤษ, Light/Dark mode, component และ theme กลาง |

### ข้อจำกัดที่ยังมี

- AI ปัจจุบัน **อ่านฉลากส่วนผสม** ไม่ใช่การประมาณแคลอรีจากภาพอาหารบนจาน และยังไม่สร้างข้อมูลโภชนาการจากภาพโดยตรง
- หน้าภาพรวมคำนวณจากบันทึกจริง **ไม่ใช่ Generative AI**
- การกรอกโภชนาการเองเมื่อสินค้าไม่มี serving metadata, แก้/ลบบันทึกย้อนหลัง, เลือกรูปจากคลัง, favorites และ subscriptions ยังไม่สมบูรณ์
- Apple Sign-In ยังไม่เปิดใน native configuration ปัจจุบัน
- Android/Web มีโครงสร้างรองรับ แต่ยังไม่ถือว่าผ่านการทดสอบเทียบเท่า iPhone

## โครงสร้างระบบ

```text
Expo / React Native app
├── Supabase Auth                 สมัครสมาชิกและเข้าสู่ระบบ
└── Express API
    ├── Supabase PostgreSQL       สินค้า โปรไฟล์ สารก่อภูมิแพ้ ประวัติ บันทึกอาหาร
    ├── Open Food Facts           ข้อมูลสินค้าและหน่วยบริโภค
    └── Google Gemini             อ่านภาพฉลากและวิเคราะห์ส่วนผสม
```

บาร์โค้ดค้น Supabase ก่อน แล้วค้น Open Food Facts เมื่อไม่พบสินค้า ผล OFF สามารถเก็บใน catalog ได้ แต่ผลอ่านภาพ AI **ไม่เขียนทับโภชนาการในฐานสินค้าร่วม** การบันทึกประวัติภาพขึ้นกับบาร์โค้ดที่ส่งมา

ข้อมูลสินค้าเข้าผ่าน backend แอปใช้ Supabase โดยตรงสำหรับ authentication และไม่ได้รับ service-role key

### หลักการความถูกต้อง

- `null` / `—` คือ **ไม่ทราบ** ไม่ใช่ศูนย์; NOVA ที่หายไปไม่ถูกตั้งเป็นกลุ่ม 4
- ไม่มีข้อมูลสารก่อภูมิแพ้ **ไม่ได้แปลว่าปลอดสารก่อภูมิแพ้** AI อาจอ่านไม่ครบ
- แยกค่าต่อ 100 กรัม/มล., ต่อหน่วยบริโภค และต่อบรรจุภัณฑ์ก่อนคำนวณ ห้ามใช้ตัวเลขโปรตีนหน้าขวดเป็นขนาดบรรจุภัณฑ์
- Serving workflow ใหม่เก็บ nutrition snapshot; ไม่แก้รายการเก่าที่ผิดย้อนหลังโดยอัตโนมัติ
- ยอดรวมสะท้อนเฉพาะข้อมูลที่บันทึก ไม่ใช่หลักฐานว่าได้รับสารอาหารครบทั้งวัน; UPF คิดเฉพาะรายการที่ทราบ NOVA

แอปเป็นเครื่องมือประกอบการอ่านฉลาก ไม่รับรองความปลอดภัยสำหรับผู้แพ้อาหาร และไม่ใช้แทนคำแนะนำจากผู้เชี่ยวชาญ

## Tech stack

| ส่วน | เทคโนโลยี |
| --- | --- |
| Mobile | Expo SDK 57, React Native 0.86, React 19, Expo Router, TypeScript |
| API | Node.js, Express 5, TypeScript |
| Database / Auth | Supabase PostgreSQL / Supabase Auth |
| AI | Google Gemini; เลือกโมเดลผ่าน `GEMINI_MODEL` |
| Product data | Open Food Facts |
| CI | GitHub Actions |

Types ของ backend/frontend อยู่คนละไฟล์ ต้องอัปเดตทั้งสองฝั่งเมื่อเปลี่ยน API ไม่ใช่ shared types package

## โครงสร้าง repository

```text
ScanalyzeApp/
├── frontend/
│   ├── app/                      Expo Router screens
│   │   ├── scan.tsx              บาร์โค้ด / ถ่ายฉลาก
│   │   ├── product-analysis.tsx  ผลวิเคราะห์
│   │   ├── add-to-meal-log.tsx   เลือกปริมาณและบันทึก
│   │   ├── meal-log.tsx          บันทึกอาหาร
│   │   └── overview.tsx          ภาพรวมรายวัน
│   ├── components/               UI ที่ใช้ร่วมกัน
│   ├── lib/                      API, auth, types, i18n, theme
│   ├── assets/                   รูปและฟอนต์
│   ├── app.json                  Native / Expo configuration
│   └── eas.json                  Development / preview / production profiles
├── backend/
│   ├── src/routes/               HTTP endpoints
│   ├── src/services/             Lookup, AI, serving, meal log, history
│   ├── src/lib/                  Auth และฐานข้อมูล
│   ├── src/config/               ตรวจ environment
│   ├── supabase/migrations/      SQL migrations 001–010
│   ├── tests/                    Automated tests
│   └── scripts/                  ตรวจบาร์โค้ดและนำเข้าข้อมูล
├── docs/
│   ├── design/                   Reskin, handoff, theme, แนวทางภาษาไทย
│   ├── API_CONTRACT.md            API specification
│   ├── HARDENING_STATUS.md        งานแก้ไขและ device checklist
│   └── SERVING_ROLLOUT.md         หน่วยบริโภคและ migration
└── .github/workflows/ci.yml       CI
```

## เริ่มพัฒนา

### 1. เตรียมเครื่อง

- Node.js ตาม [`.nvmrc`](.nvmrc) ปัจจุบันคือ major version **24** และ npm
- Supabase project และ Gemini API key สำหรับ backend
- iOS local build ต้องมี macOS, Xcode และ signing ที่เหมาะกับอุปกรณ์
- ใช้ **Development Build ไม่ใช่ Expo Go** สำหรับ native Google Sign-In

```bash
git clone https://github.com/Sirawich1101/ScanalyzeApp.git
cd ScanalyzeApp
nvm install
nvm use

cd backend
npm ci
cp .env.example .env

cd ../frontend
npm ci
cp .env.example .env
```

เลือก branch ให้ตรงกับงานของทีมก่อนแก้โค้ด ทั้งสองโฟลเดอร์มี `package.json` และ lockfile ของตัวเอง ไม่มีคำสั่งติดตั้งรวมที่ root

### 2. ตั้งค่า environment

| ไฟล์ | ตัวแปร | การใช้งาน |
| --- | --- | --- |
| `backend/.env` | `SUPABASE_URL` | URL ของ project |
| | `SUPABASE_SERVICE_ROLE_KEY` | **Secret: backend เท่านั้น** |
| | `GEMINI_API_KEY` | **Secret: backend เท่านั้น** |
| | `PORT` | ค่าเริ่มต้น `4000` |
| | `GEMINI_MODEL` | Optional; default ในโค้ด `gemini-3.6-flash` ต้องมีสิทธิ์ใช้ใน project |
| `frontend/.env` | `EXPO_PUBLIC_API_URL` | Backend URL ที่อุปกรณ์เข้าถึงได้ |
| | `EXPO_PUBLIC_SUPABASE_URL` | Project เดียวกับ backend |
| | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public anon/publishable key เท่านั้น |
| | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | OAuth client ID |
| | `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | ต้องตรง native URL scheme และ OAuth configuration |

ห้าม commit `.env`, tokens หรือ private keys ตัวแปร `EXPO_PUBLIC_*` ถูกส่งไปกับแอปและ **ไม่ใช่ที่เก็บ secret** Google login ต้องตั้ง provider ใน Supabase และ client IDs / URL scheme ให้ตรงกัน

### 3. เตรียมฐานข้อมูล

ใช้ [`backend/supabase/migrations/`](backend/supabase/migrations/) ไม่ใช้ `schema.sql` เก่าเป็น setup หลัก

- Project ใหม่: อ่านและรัน SQL ตามลำดับ `001` ถึง `010`
- Project ที่มีข้อมูล: ตรวจ migration ที่รันแล้ว สำรองข้อมูล และรันเฉพาะที่ขาด
- **004 มีการ DROP/recreate ตารางสินค้า ห้ามรันซ้ำโดยไม่ตรวจผลกระทบ** ข้อความเก่าบางส่วนใน migration README ที่ระบุว่าทุกไฟล์เป็น additive ไม่ครอบคลุมไฟล์นี้
- `010_serving_snapshot.sql` จำเป็นสำหรับ serving snapshot ดู [Serving rollout](docs/SERVING_ROLLOUT.md)

### 4. เปิด backend และแอป

Terminal แรก จาก root repository:

```bash
cd backend
npm run dev
# Health check: http://localhost:4000/health
```

Terminal ที่สอง จาก root repository:

```bash
cd frontend
npx expo start --dev-client --lan
```

เปิด development client ที่ติดตั้งไว้ ถ้ายังไม่มี build หรือเปลี่ยน native dependency/config ให้สร้างใหม่ เช่น `npm run ios` หรือ `npx expo run:ios --device` สำหรับ iPhone ที่ตั้ง signing แล้ว ตรวจ team/bundle configuration ก่อน build บนเครื่อง dev อีกคน

โทรศัพท์ต้องเข้าถึงทั้ง backend และ Metro: ใช้ IP ของ Mac บน LAN เดียวกัน เช่น `http://192.168.1.23:4000` ไม่ใช้ `localhost` บน iPhone การเปิด Metro tunnel **ไม่ได้เปิด tunnel ให้ backend ด้วย** หลังแก้ environment ให้ restart backend/Metro ตามฝั่งที่แก้

## ตรวจสอบก่อนส่งงาน

```bash
# จาก backend/
npm run typecheck
npm test
npm run build

# จาก frontend/
npm run typecheck
npm run lint
```

CI รันเมื่อ push/เปิด PR แต่ไม่แทนการตรวจกล้อง, login, keyboard, ภาษาไทย และ Dark mode บนอุปกรณ์จริง ดู [Device checklist](docs/HARDENING_STATUS.md)

## API ปัจจุบัน

| Endpoint | หน้าที่ | ต้องเข้าสู่ระบบ |
| --- | --- | --- |
| `GET /health` | ตรวจ backend | ไม่ |
| `POST /api/scan` | ค้นบาร์โค้ด | ไม่; token ใช้ตรวจสารก่อภูมิแพ้ส่วนตัว |
| `POST /api/analyze-label` | อ่าน multipart field `image` | ใช่ |
| `GET /api/me`, `PUT /api/me` | โปรไฟล์ | ใช่ |
| `GET /api/me/allergens`, `PUT /api/me/allergens` | สารก่อภูมิแพ้ | ใช่ |
| `GET /api/scan-history` | ประวัติสแกน | ใช่ |
| `GET /api/meal-log?date=YYYY-MM-DD` | รายการและยอดรายวัน เวลา Bangkok | ใช่ |
| `POST /api/meal-log` | บันทึกอาหาร | ใช่ |
| `GET /api/meal-log/serving-options/:barcode` | หน่วยบริโภคของสินค้าที่มีใน catalog | ไม่ |

ส่ง `Authorization: Bearer <Supabase access token>` ภาพ AI รับ JPEG/PNG/WebP ไม่เกิน 8 MB จำกัด 5 คำขอต่อผู้ใช้ต่อนาทีต่อ server process ผลบาร์โค้ดและภาพมี response คนละโครงสร้าง frontend แปลงเป็น `AnalysisResult` ก่อนแสดง

อ่าน [API contract](docs/API_CONTRACT.md) คู่กับ [Hardening status](docs/HARDENING_STATUS.md) และ [Serving rollout](docs/SERVING_ROLLOUT.md) สำหรับการเปลี่ยนล่าสุด

## Troubleshooting

| อาการ | จุดตรวจ |
| --- | --- |
| เข้า development server ไม่ได้ | Metro ยังเปิดหรือไม่, URL ปัจจุบัน, LAN/firewall |
| `RNGoogleSignin could not be found` | Native build มี Google module หรือไม่; reload JS ไม่ได้เพิ่ม native module |
| AI `unauthorized` | เข้าสู่ระบบและตรวจ session |
| AI configuration/quota error | Key, model access, quota/billing; อย่าส่ง key ลง issue |
| บันทึก serving ไม่สำเร็จ | Migration 010 และข้อมูลหน่วย/ขนาดจริง |
| โปรตีนไม่ตรงฉลาก | ตรวจต่อหน่วย/ทั้งขวดและข้อมูล OFF; อย่าใช้ตัวเลขโปรตีนเป็นขนาดขวด |

## ทำงานร่วมกันและดีไซน์

- แยก branch แล้วเปิด PR ระบุสิ่งที่เปลี่ยน วิธีทดสอบ และงานที่ยังไม่เสร็จ
- งาน UI แนบภาพก่อน/หลัง Light/Dark ตรวจภาษาไทย จอเล็ก และข้อความหลายบรรทัด
- เปลี่ยน Button/theme กลางต้องตรวจหน้าที่ใช้ร่วมกัน
- แก้บั๊ก layout ไม่จำเป็นต้องทำ reskin ใหม่ทั้งชุด แต่ถ้าเปลี่ยนดีไซน์ให้อัปเดต [Handoff](docs/design/HANDOFF.md) / [Reskin](docs/design/scanalyze-reskin.html) เฉพาะจุด
- เริ่มจาก [Contributor guide](docs/AI_START_HERE.th.md), [Project state](docs/PROJECT_STATE.md), [Hardening status](docs/HARDENING_STATUS.md) เอกสารแผนเก่าไม่ใช่หลักฐานว่าฟีเจอร์ทำเสร็จแล้ว

## ข้อมูลและสิทธิ์การใช้งาน

ข้อมูลสินค้าอ้างอิง [Open Food Facts](https://world.openfoodfacts.org/) ต้องรักษา attribution และตรวจเงื่อนไขข้อมูล/ภาพก่อนเผยแพร่ต่อ ความครบถ้วนต่างกันตามสินค้า จึงควรตรวจฉลากจริงเมื่อข้อมูลสำคัญไม่ตรงกัน

ยังไม่มี LICENSE ระดับ root ที่กำหนดสิทธิ์ของทั้ง repository ชัดเจน อย่าอนุมานสิทธิ์ทั้งโครงการจาก license field ของ package ย่อย ติดต่อผู้ดูแลก่อนนำโค้ดไปเผยแพร่หรือใช้ต่อ
