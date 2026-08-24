-- 005 — โปรไฟล์ผู้ใช้ (แทนที่ mock data "Jules / 28 / 170cm / 72kg" ในหน้า Settings/Profile ของแอป)
--
-- ⚠️ ไม่มีคอลัมน์ allergens ในตารางนี้ (ตัดออกหลัง recon) — user_allergens (002) เป็นแหล่งข้อมูล
-- สารก่อภูมิแพ้ตัวจริงตัวเดียวอยู่แล้ว (normalized, unique constraint กันซ้ำ, RLS แยกตามเจ้าของ,
-- backend/src/lib/allergens.ts มี matchUserAllergens() พึ่งพา schema นั้นอยู่) เพิ่ม text[] อีก
-- ชุดในตารางนี้จะกลายเป็นแหล่งข้อมูลที่สองที่ไม่มีอะไรอ่านจริง — ส่วนที่ยังขาดจริงๆ คือ
-- endpoint GET/PUT /api/me/allergens (ตามที่ docs/DECISION_user_allergens.md เลือกไว้แล้วว่าจะทำ
-- ทางเลือก B) ให้ frontend เขียนเข้า user_allergens ได้จริง — ยังไม่มี route นี้ในโค้ดปัจจุบัน
-- เป็นงานที่ต้องทำแยกต่างหาก ไม่ใช่ส่วนของ migration นี้

create table if not exists user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  age smallint,
  height_cm numeric,
  weight_kg numeric,
  target_weight_kg numeric,
  -- ค่าจริงจาก frontend/lib/goals.ts (GOALS[].id) — ไม่ใช่ Title Case ที่ระบุมาตอนแรก
  -- ("Lose Weight" ฯลฯ) ยืนยันจากไฟล์จริงแล้วว่าแอปใช้ id แบบ snake_case พวกนี้
  goal text check (goal in (
    'lose_weight', 'build_muscle', 'maintain_health',
    'improve_energy', 'better_sleep', 'disease_prevention'
  )),
  activity_level text,
  concerns text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_profiles_set_updated_at on user_profiles;
create trigger user_profiles_set_updated_at
  before update on user_profiles
  for each row
  execute function set_updated_at();

-- ── RLS ──
alter table user_profiles enable row level security;

create policy "ผู้ใช้อ่านโปรไฟล์ของตัวเองได้"
  on user_profiles for select
  using (auth.uid() = user_id);

create policy "ผู้ใช้สร้างโปรไฟล์ของตัวเองได้"
  on user_profiles for insert
  with check (auth.uid() = user_id);

create policy "ผู้ใช้แก้โปรไฟล์ของตัวเองได้"
  on user_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ไม่มี policy delete โดยตั้งใจ — ปุ่ม "Delete Account" ใน Settings ยังเป็นแค่ placeholder
-- "not available yet" ตอนนี้ ยังไม่มีอะไรต้องลบแถวนี้จริง
