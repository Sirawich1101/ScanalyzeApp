# คู่มือทำงานร่วมกัน — Scanalyze (Frontend x Backend)

ทีม 2 คน: Sirawich (Backend/ระบบหลังบ้าน) + เพื่อน (Frontend/UI) ทำงานแยกเครื่อง แยกโฟลเดอร์ แต่ push เข้า GitHub repo เดียวกัน

---

## 1. ภาพรวม: ทำงานแยกกันยังไงไม่ให้ชนกัน

```
GitHub repo: ScanalyzeApp (repo เดียว)
├── frontend/   ← เพื่อนแก้เฉพาะโฟลเดอร์นี้
├── backend/    ← Sirawich แก้เฉพาะโฟลเดอร์นี้
└── docs/API_CONTRACT.md   ← จุดเชื่อมของทั้งสองฝั่ง (แก้ร่วมกัน)
```

แต่ละคน `git clone` repo เดียวกันมาที่เครื่องตัวเอง เปิดด้วย VS Code ของตัวเอง เพราะคนละคนแก้คนละโฟลเดอร์ **โอกาสไฟล์ชนกัน (merge conflict) แทบไม่มี** ยกเว้นตอนแก้ `docs/API_CONTRACT.md` ร่วมกัน ซึ่งควรคุยกันก่อนแก้เสมอ

**หลักการทำงานร่วมกันแบบไม่งง:** ทั้งสองฝั่งคุยกันแล้ว "ตกลงรูปแบบ API" ไว้ล่วงหน้าใน `docs/API_CONTRACT.md` ก่อนเริ่มเขียนโค้ดจริง — เพื่อนสร้างหน้าจอโดย mock ข้อมูลตาม spec นั้นไปก่อนได้เลย ไม่ต้องรอ backend เสร็จ พอ backend พร้อมค่อยสลับจาก mock เป็นของจริง

---

## 2. ตั้งค่าเริ่มต้น (ทำครั้งเดียว)

### 2.1 สร้าง repo บน GitHub
1. สร้าง repo ใหม่ชื่อ `ScanalyzeApp` (private แนะนำ เพราะมี business logic)
2. เพิ่มเพื่อนเป็น Collaborator: Settings → Collaborators → Add people

### 2.2 push โค้ดที่มีอยู่ตอนนี้ขึ้น GitHub (ฝั่ง Sirawich ทำ)
```bash
git add .
git commit -m "chore: initial project structure"
git branch -M main
git remote add origin <URL ของ repo บน GitHub>
git push -u origin main
```

### 2.3 เพื่อน clone ลงเครื่อง
```bash
git clone <URL ของ repo>
cd ScanalyzeApp
code .   # เปิดด้วย VS Code
```

---

## 3. Workflow ประจำวัน (ทั้งสองคนทำเหมือนกัน)

```bash
# 1. ก่อนเริ่มงานทุกครั้ง ดึงของล่าสุดมาก่อน
git checkout main
git pull

# 2. สร้าง branch ของตัวเอง (ตั้งชื่อให้รู้ว่าใครทำอะไร)
git checkout -b feature/backend-scan-api      # ตัวอย่างฝั่ง Sirawich
git checkout -b feature/frontend-scan-screen  # ตัวอย่างฝั่งเพื่อน

# 3. แก้โค้ด แล้ว commit เป็นชิ้นเล็กๆ บ่อยๆ
git add .
git commit -m "feat: add barcode scan API endpoint"

# 4. push branch ตัวเองขึ้น GitHub
git push -u origin feature/backend-scan-api

# 5. เปิด Pull Request บน GitHub → ให้อีกฝ่าย review คร่าวๆ → Merge เข้า main
```

**กติกา:** ห้าม push ตรงเข้า `main` — ผ่าน Pull Request เสมอ แม้จะรีวิวกันแบบเร็วๆ ก็ตาม เพราะช่วยให้อีกฝ่ายเห็นว่ามีอะไรเปลี่ยนบ้างโดยไม่ต้องถามปากเปล่า

---

## 4. Frontend ↔ Backend คุยกันยังไงตอน dev (บนเครื่องจริง)

นี่คือจุดที่มักงงที่สุด เพราะ **แอปมือถือกับ backend อยู่คนละเครื่อง**

```
[iPhone เพื่อน]  --- WiFi วงเดียวกัน ---  [เครื่อง Sirawich รัน backend :4000]
   Expo Go app                                Supabase / Gemini API
        │                                            │
        └──────────── HTTP request ─────────────────┘
              ผ่าน IP เครื่อง Sirawich เช่น 192.168.1.23:4000
```

ขั้นตอน:
1. Sirawich รัน backend เครื่องตัวเอง: `cd backend && npm run dev` → ได้ยินที่ port `4000`
2. Sirawich หา IP เครื่องตัวเองในวง WiFi เดียวกัน (macOS: System Settings → WiFi → Details → IP Address)
3. เพื่อนตั้งค่า `frontend/.env` → `EXPO_PUBLIC_API_URL=http://<IP ของ Sirawich>:4000`
4. ทั้งคู่ต้องต่อ **WiFi วงเดียวกัน** ตอนทดสอบสด (คนละที่ใช้ไม่ได้ ต้องอยู่ห้องเดียวกันหรือใช้ tunnel เช่น `ngrok`)
5. เพื่อนรัน `npx expo start` → สแกน QR ด้วย Expo Go → แอปยิง request ไปที่เครื่อง Sirawich ได้จริง

> ถ้าไม่สะดวกอยู่ห้องเดียวกันบ่อยๆ ให้ deploy backend ขึ้น cloud ฟรีๆ ก่อน (เช่น Render / Railway) แล้วใช้ URL นั้นแทน จะสะดวกกว่ามากในระยะยาว — แนะนำให้ทำตั้งแต่ Phase 2 เสร็จ

---

## 5. ทำแอปให้ดาวน์โหลดติดตั้งได้จริง (iOS)

เป้าหมายปลายทาง = คนอื่นกดติดตั้งแอปบน iPhone ได้โดยไม่ต้องเปิด Expo Go ผ่าน 3 ระดับ:

### ระดับ 1 — ทดสอบระหว่างพัฒนา (ใช้ตลอดทั้งโปรเจกต์)
- เปิดแอป **Expo Go** บน iPhone → สแกน QR จาก `npx expo start`
- เร็ว ไม่ต้อง build ใหม่ทุกครั้ง แต่ **ไม่ใช่แอปจริง** ต้องเปิดผ่าน Expo Go เสมอ

### ระดับ 2 — สร้างไฟล์แอปจริง (.ipa) ด้วย Expo EAS Build
```bash
cd frontend
npm install -g eas-cli
eas login
eas build:configure
eas build --platform ios --profile preview
```
- Build บน cloud ของ Expo (ไม่ต้องมี Mac)
- **ต้องมี Apple Developer Account** (ปีละ $99) เพื่อ sign แอปให้ติดตั้งบนเครื่องจริงได้ — สมัครที่ developer.apple.com

### ระดับ 3 — แจกให้คนอื่นติดตั้ง มี 2 ทาง
| ทาง | เหมาะกับ | ขั้นตอน |
| :--- | :--- | :--- |
| **TestFlight** | ทดสอบกับผู้ใช้ 15-20 คน (ตรงกับ UAT ใน master plan) | `eas submit --platform ios` → เพิ่มอีเมลผู้ทดสอบใน App Store Connect → ผู้ทดสอบโหลดแอป TestFlight มาติดตั้ง |
| **Ad Hoc / Internal** | แจกไฟล์ .ipa ตรงๆ ให้เครื่องที่ลงทะเบียน UDID ไว้ | `eas build --profile preview` แล้วส่งลิงก์ติดตั้งให้ตรง |

**สรุป path แนะนำสำหรับสอบจบ/เดโม:** Expo Go (dev) → EAS Build (preview) → TestFlight (UAT กับผู้ใช้จริง 15-20 คน ตาม Phase 5 ใน master plan)

---

## 6. Checklist ก่อนเริ่มเขียนโค้ดจริง

- [ ] Repo อยู่บน GitHub แล้ว ทั้งคู่ push/pull ได้
- [ ] อ่าน `docs/API_CONTRACT.md` ตรงกันทั้งสองคน
- [ ] Sirawich ตั้งค่า Supabase + ได้ Gemini API Key แล้ว (ดู `Scanalyze_Master_Plan.md` Phase 0-1)
- [ ] เพื่อน scaffold Expo project ใน `frontend/` แล้ว (ดู `frontend/README.md`)
- [ ] ทดสอบยิง request จากมือถือเพื่อนไปเครื่อง Sirawich สำเร็จ (หัวข้อ 4 ด้านบน)
