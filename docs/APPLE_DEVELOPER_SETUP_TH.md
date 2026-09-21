# สมัคร Apple Developer และเตรียม Scanalyze

ตรวจเอกสาร Apple วันที่ 17 กันยายน 2026 — ยังไม่มีการสมัครหรือชำระเงินจากงานนี้

## สมัคร

1. ใช้ Apple Account ของเจ้าของแอป เปิด two-factor authentication และใช้ชื่อจริงตามเอกสาร
2. ไป https://developer.apple.com/programs/enroll/ หรือแอป Apple Developer → Account → Enroll Now
3. ถ้าจดในนามบุคคล เลือก Individual: ชื่อจริงจะเป็นชื่อผู้ขายบน Store ชื่อแอปยังใช้ Scanalyze ได้
4. ถ้าต้องการชื่อบริษัทเป็นผู้ขาย ให้สมัคร Organization ซึ่งต้องมีนิติบุคคล อำนาจลงนาม และ D-U-N-S ตามข้อกำหนด Apple อย่าใช้ชื่อแบรนด์แทนชื่อจริงใน Individual
5. กรอกที่อยู่ โทรศัพท์ อีเมล และยืนยันตัวตนตามขั้นตอนที่ Apple แสดง
6. อ่านข้อตกลงและชำระค่าสมาชิก $99 ต่อปี หรือราคาสกุลเงินท้องถิ่นที่แสดง ตรวจการต่ออายุอัตโนมัติ
7. รอให้สถานะสมาชิก Active ไม่กำหนดเวลารับรองการอนุมัติ

ไม่ต้องส่งรหัสผ่าน, OTP, recovery code, private key หรือข้อมูลบัตรให้ผู้ช่วย

## หลังสมาชิก Active

1. จด Team ID จาก Membership และตรวจว่า Bundle ID `com.scanalyze.app` ใช้ได้ในทีมนี้ก่อนเปลี่ยน ถ้าต้องเปลี่ยนต้องแก้ Google iOS OAuth ด้วย
2. Certificates, Identifiers & Profiles → Identifiers: ลงทะเบียน App ID และเปิด Sign in with Apple
3. สร้าง Sign in with Apple key ที่ผูกกับ App ID ดาวน์โหลด .p8 เก็บใน secret manager (ดาวน์โหลดได้ครั้งเดียว) และจด Key ID
4. Supabase → Authentication → Providers → Apple: เปิด provider และกำหนด native Bundle ID เป็น allowed client ID ตามเอกสาร Supabase รุ่นปัจจุบัน ปิด skip nonce verification
5. Backend secrets: `APPLE_CLIENT_ID=com.scanalyze.app`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (.p8) ใช้สำหรับแลก authorization code และ revoke ก่อนลบบัญชี ห้ามใช้ EXPO_PUBLIC กับค่าลับเหล่านี้
6. EAS production environment: ตั้งค่า API HTTPS, public Supabase URL/anon key, Google client IDs และ APPLE_TEAM_ID ตัว production จะเปิด Apple entitlement อัตโนมัติ สำหรับ development หลังสมัครใช้ `APPLE_SIGN_IN_ENABLED=true` และ APPLE_TEAM_ID
7. ต้อง rebuild native app (การ Reload JS ไม่พอ): Apple module และ Expo Crypto เป็น dependency ใหม่ งานนี้ยังไม่ได้ prebuild/แทนที่แอปในมือถือ
8. ทดสอบ Apple login ครั้งแรก/ครั้งถัดไป/ซ่อนอีเมล/ยกเลิก และลบบัญชีเฉพาะกิจจริง หาก revoke หรือ delete ล้มเหลวต้องแสดง error ไม่บอกว่าลบสำเร็จ
9. App Store Connect → My Apps → New App: เลือก iOS, Bundle ID, ชื่อและภาษาหลัก กรอก Privacy/Support URL, App Privacy, age rating, screenshots, review account และตัวอย่างบาร์โค้ด
10. เมื่อ release checklist ผ่าน: `eas build --platform ios --profile production` แล้ว `eas submit --platform ios --profile production` จาก frontend/ จากนั้นเพิ่ม TestFlight group และส่ง beta review สำหรับคนนอก

## Backend ฟรีสำหรับทดลอง (ยังไม่ได้ deploy)

ทางเลือก: Render Free Web Service → เชื่อม GitHub repo → เลือก branch ที่มีงานล่าสุด → Root Directory `backend` → Runtime Docker → Dockerfile `./Dockerfile` → Free plan

ตั้ง secrets จาก backend/.env.example และ `NODE_ENV=production` เลือก OPENAI_MODEL ที่ใช้ได้จริง รัน migrations 001–011 ใน staging หลังตรวจทาน ตั้ง Health Check `/health` และใช้ HTTPS URL ที่ได้ใน EAS production environment

Free service อาจพักและใช้เวลาปลุก ส่งผลให้ request แรก timeout ได้ เหมาะกับกลุ่มทดสอบเล็ก ไม่ใช่ SLA สำหรับใช้งานทั่วไป ยืนยัน proxy topology ก่อนตั้ง TRUST_PROXY_HOPS ไม่ตั้งเป็น true แบบเชื่อทุก proxy

## ยังต้องยืนยันนอกเครื่อง

- migration 011 / RLS / cascade และลบบัญชีจริง
- งบและ alert ของ OpenAI, retention/การใช้ข้อมูลของ tier ที่เลือก
- production emails, OAuth settings และการ login ของคนที่ไม่ได้อยู่ในทีม
- Release บนอุปกรณ์จริงโดยปิด Metro, iPad, dark mode, text scaling
- App Privacy/SDK manifests และรายงานช่องโหว่ dependency คงค้าง

แหล่งอ้างอิง: https://developer.apple.com/programs/enroll/ และ https://supabase.com/docs/guides/auth/social-login/auth-apple
