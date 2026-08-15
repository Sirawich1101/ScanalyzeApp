-- 001 — ตารางสินค้า
--
-- ปลอดภัยกับ project ที่เพื่อนใช้อยู่: ใช้ if not exists ทุกคำสั่ง ไม่มี drop
-- ไม่แตะ schema auth และไม่แตะตารางอื่นที่มีอยู่แล้ว
--
-- วิธีรัน: Supabase Dashboard → SQL Editor → วางไฟล์นี้ → Run
-- รันซ้ำได้ไม่พัง

create table if not exists products (
  barcode text primary key,
  name text not null,
  image_url text,
  ingredients text[] default '{}',
  nova_group smallint not null check (nova_group between 1 and 4),
  traffic_light_color text not null check (traffic_light_color in ('green', 'yellow', 'red')),
  allergens_in_product text[] default '{}',
  -- false = แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ ห้ามตีความว่าไม่มี
  allergens_verified boolean not null default false,
  source text not null check (source in ('supabase', 'openfoodfacts', 'gemini')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── ให้ updated_at ขยับจริงตอนแก้ข้อมูล ──
-- default now() ทำงานแค่ตอน insert เท่านั้น
-- สคริปต์ seed ใช้ upsert ถ้าไม่มี trigger นี้ updated_at จะค้างที่เวลาที่สร้างครั้งแรกตลอด
-- แล้วจะหา "อะไรเปลี่ยนไปตั้งแต่ seed รอบก่อน" ไม่ได้เลย
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on products;
create trigger products_set_updated_at
  before update on products
  for each row
  execute function set_updated_at();

-- ── index ──
-- barcode เป็น primary key อยู่แล้ว จึงครอบคลุมการค้นหาหลัก (where barcode = ?)
-- ที่เพิ่มด้านล่างมีเหตุผลเฉพาะเจาะจง ไม่ได้ใส่เผื่อไว้เฉยๆ
--
-- 📌 หมายเหตุตามตรง: ข้อมูลหมื่นกว่ารายการถือว่า "เล็กมาก" สำหรับ Postgres
-- การเพิ่ม index เกินจำเป็นจะทำให้ตอน seed ช้าลงโดยไม่ได้อะไรกลับมา
-- ถ้าวันหลังมีคิวรีที่ช้าจริง ค่อยดู EXPLAIN ANALYZE แล้วเพิ่มตามที่วัดได้

-- ใช้ตอน seed รอบถัดไป: ดึงเฉพาะที่เปลี่ยนหลังจากรอบก่อน
create index if not exists idx_products_updated_at on products (updated_at desc);

-- ใช้ตอบคำถามที่โปรเจกต์นี้สนใจจริง: ข้อมูลมาจาก Open Food Facts กี่ %, จาก Gemini กี่ %
create index if not exists idx_products_source on products (source);

-- ── RLS ──
-- เปิด RLS แล้ว "ไม่สร้าง policy ให้ anon เลย" โดยตั้งใจ
--
-- ผลคือแอปมือถือ (ที่ถือ publishable key) อ่านตารางนี้ตรงๆ ไม่ได้
-- ต้องผ่าน POST /api/scan เท่านั้น — ซึ่งเป็นกติกาที่ทีมตกลงกันไว้
-- (docs/AI_START_HERE.md หัวข้อ 5.4) ตอนนี้กติกาถูกบังคับโดยฐานข้อมูล
-- ไม่ใช่แค่เขียนไว้ในเอกสารแล้วหวังว่าจะไม่มีใครลืม
--
-- backend ใช้ service_role ซึ่งข้าม RLS อยู่แล้ว จึงอ่าน/เขียนได้ตามปกติ
alter table products enable row level security;
