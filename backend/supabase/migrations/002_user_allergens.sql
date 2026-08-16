-- 002 — สารก่อภูมิแพ้ที่ผู้ใช้แต่ละคนบันทึกไว้
--
-- 🔴 ตารางนี้อ่อนไหวที่สุดในระบบ ข้อมูลสุขภาพของผู้ใช้จริง
-- อ่านหมายเหตุเรื่อง RLS ท้ายไฟล์ก่อนแก้อะไร

create table if not exists user_allergens (
  id uuid primary key default gen_random_uuid(),

  -- ผูกกับ auth.users จริง ไม่ใช่ uuid ลอยๆ
  -- ของเดิมใน schema.sql เป็น `user_id uuid not null` เฉยๆ ซึ่งมีปัญหา 2 อย่าง:
  --   1. ใส่ uuid มั่วๆ ที่ไม่มีผู้ใช้จริงก็ได้
  --   2. ลบผู้ใช้ทิ้งแล้วแถวสารก่อภูมิแพ้ยังค้างอยู่ตลอดไป
  -- on delete cascade ทำให้ข้อมูลสุขภาพหายไปพร้อมบัญชี ตามที่ควรเป็น
  user_id uuid not null references auth.users(id) on delete cascade,

  -- ⚠️ ต้องเป็นชื่อไทยตาม canonical เท่านั้น (ดู backend/src/lib/allergens.ts)
  -- เพราะ matchUserAllergens() เทียบข้อความตรงๆ ไม่ได้แปลภาษาให้
  allergen_name text not null check (length(trim(allergen_name)) > 0),

  created_at timestamptz not null default now(),

  -- กันบันทึกซ้ำ — ไม่งั้นกดปุ่มรัวๆ แล้วได้ "นม" 5 แถว
  -- และ myAllergenMatches จะคืนชื่อซ้ำไปให้ผู้ใช้เห็น
  unique (user_id, allergen_name)
);

create index if not exists idx_user_allergens_user_id on user_allergens (user_id);

-- ── RLS ──
alter table user_allergens enable row level security;

-- policy พวกนี้ทำให้ "ผู้ใช้เห็นและแก้ได้เฉพาะแถวของตัวเอง" ในระดับฐานข้อมูล
-- ไม่ใช่ระดับโค้ดแอปที่ลืมเช็คแล้วรั่วได้
--
-- 📌 เรื่องนี้ปลดล็อกการตัดสินใจที่ค้างมาตั้งแต่ 9 ส.ค.
-- (docs/PROJECT_STATE.md หัวข้อ 4 — "หน้าตั้งค่าฉันแพ้อะไรเขียนลงตารางยังไง")
-- เดิมที่กังวลว่า "ให้ frontend เขียนตรงแล้วใครถือ key ก็แก้ของคนอื่นได้"
-- หมดไปเมื่อมี policy พวกนี้ เพราะ auth.uid() มาจาก JWT ปลอมไม่ได้
--
-- ถึงอย่างนั้นก็ยัง **ไม่ได้แปลว่าต้องให้ frontend เขียนตรง**
-- ดูข้อดี-ข้อเสียของทั้งสองทางใน docs/DECISION_user_allergens.md

create policy "ผู้ใช้อ่านสารก่อภูมิแพ้ของตัวเองได้"
  on user_allergens for select
  using (auth.uid() = user_id);

create policy "ผู้ใช้เพิ่มสารก่อภูมิแพ้ของตัวเองได้"
  on user_allergens for insert
  with check (auth.uid() = user_id);

create policy "ผู้ใช้ลบสารก่อภูมิแพ้ของตัวเองได้"
  on user_allergens for delete
  using (auth.uid() = user_id);

-- ไม่มี policy สำหรับ update โดยตั้งใจ
-- การ "แก้ชื่อสารที่แพ้" ไม่มีความหมาย — มีแค่เพิ่มกับลบ
-- ยิ่งเปิดสิทธิ์น้อย ยิ่งพลาดยาก
