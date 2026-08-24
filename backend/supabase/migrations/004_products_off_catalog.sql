-- 004 — แทนที่ตาราง products เดิม (001) ด้วย schema แบบ OFF-catalog (bulk-synced)
--
-- ⚠️ ไฟล์นี้ DROP ตาราง products เดิมทิ้งทั้งหมด — ต่างจาก 001-003 ที่ตั้งใจไม่มี drop เลย
-- เหตุผล: schema เดิม (name, traffic_light_color, allergens_in_product, allergens_verified,
-- source แบบ 'supabase'/'openfoodfacts'/'gemini' — ออกแบบไว้สำหรับค้นทีละบาร์โค้ดแบบ
-- lookup-then-cache) กับ schema ใหม่ (คอลัมน์ตาม OFF ตรงๆ, source แบบ 'off_bulk'/'off_live' —
-- ออกแบบไว้สำหรับ sync ทั้งแคตตาล็อกล่วงหน้า) คนละแนวคิดกันเลย ไม่มีทาง map คอลัมน์ข้ามกันได้
--
-- ผลกระทบที่แก้แล้ว (reconcile รอบนี้):
-- backend/src/services/productLookup.ts เดิมอ่าน/เขียนคอลัมน์ของ schema เก่าตรงๆ
-- (traffic_light_color, allergens_in_product, allergens_verified) — อัปเดตให้เข้ากับ schema
-- ใหม่ในไฟล์นี้แล้ว (searchSupabase/saveToSupabase คำนวณ trafficLight จาก nova_group แทนที่จะ
-- อ่านคอลัมน์ที่ไม่มีแล้ว) เช่นเดียวกับ scripts/seed-from-dump.ts
--
-- ปลอดภัยกับข้อมูลจริงไหม: ถ้า products ยังไม่เคย seed ข้อมูลจริงเข้าไปเลย (ตามที่ prompt นี้บอกว่า
-- "ยังไม่ seed ในขั้นนี้") ก็ไม่มีอะไรเสีย — แต่ถ้าตารางมีแถวจริงอยู่แล้วไฟล์นี้จะลบทิ้งหมด
-- เช็คก่อนรันจริงด้วย `select count(*) from products;`
--
-- ⚠️ ถ้ารันไฟล์นี้ซ้ำ "หลังจาก" 006_meal_log_entries.sql รันไปแล้ว: `drop ... cascade` ลบ
-- FK constraint ของ meal_log_entries.barcode ทิ้งไปด้วย (มันลบ constraint ที่ต้องพึ่ง products
-- แต่ไม่ได้ลบตาราง meal_log_entries เอง) ผลคือ meal_log_entries เหลืออยู่แต่ไม่มี FK ผูกกับ
-- products อีกต่อไป แบบเงียบๆ ไม่มี error เตือน — ถ้าเผลอรัน 004 ซ้ำ ต้องรัน 006 ซ้ำตามด้วยเสมอ

drop table if exists products cascade;

create table products (
  barcode text primary key,
  name_en text,
  name_th text,
  brand text,
  -- ข้อความอิสระตามที่ OFF ให้มาเอง เช่น "600 mL", "350 ml" — ไม่ได้แยก unit ออกมาต่างหาก
  quantity text,
  -- OFF ไม่ได้ให้แค่ a-e จริงๆ — ยืนยันจากของจริง (barcode 3017620422003, Nutella): ecoscore_grade
  -- มาเป็น 'unknown' ตรงๆ (ecoscore เพิ่งมีจริงจังฝั่งยุโรป สินค้าไทยส่วนใหญ่จะเป็น unknown/
  -- not-applicable) ต้องเผื่อ 2 ค่านี้ไว้ ไม่งั้น seed script รอบถัดไปจะ insert พังทันทีที่เจอสินค้า
  -- ที่ไม่มีคะแนนจริง (คือส่วนใหญ่)
  nutriscore_grade text check (nutriscore_grade in ('a', 'b', 'c', 'd', 'e', 'unknown', 'not-applicable')),
  nova_group smallint check (nova_group between 1 and 4),
  -- "Green Score" ใน OFF UI ปัจจุบัน แต่ field เดิมของ OFF ยังชื่อ ecoscore
  ecoscore_grade text check (ecoscore_grade in ('a', 'b', 'c', 'd', 'e', 'unknown', 'not-applicable')),
  -- ลิงก์ไปรูปที่ OFF โฮสต์เอง ไม่เอามาโฮสต์ซ้ำใน Storage ของเรา
  image_url text,
  ingredients_text_en text,
  ingredients_text_th text,
  -- สไตล์ tag ของ OFF ตรงๆ เช่น en:milk, en:eggs (แถวที่ source='gemini' เป็นข้อยกเว้น — เก็บชื่อไทย
  -- ตรงๆ แทน ดูคอมเมนต์ยาวใน productLookup.ts's saveToSupabase() ว่าทำไม)
  allergens_tags text[] default '{}',
  -- กลับมาแล้วหลัง reconcile รอบที่ 2 — ของเดิม (001) มีคอลัมน์นี้แต่ตอนออกแบบ schema ใหม่รอบแรก
  -- ตัดออกไปเฉยๆ แล้วให้ productLookup.ts คำนวณจาก "allergens_tags ว่างไหม" ตอนอ่านแทน ซึ่งผิด
  -- สำหรับแถวจาก Gemini: Gemini ตรวจฉลากจริงแล้ว ว่าง = ไม่มีจริง (เชื่อถือได้) แต่ตอนนั้นคำนวณ
  -- เหมือนกับแถวจาก OFF ที่ว่าง = ไม่ได้ตรวจ (เชื่อถือไม่ได้) ทำให้สินค้าที่ Gemini ยืนยันแล้วว่า
  -- ไม่มีสารก่อภูมิแพ้ พอถูกแคชแล้วสแกนซ้ำจะกลายเป็น "ตรวจไม่ได้" แทนที่จะเป็น "ตรวจแล้วไม่พบ"
  --
  -- ตอนนี้เป็น boolean ที่ตั้งค่า "ตอนเขียน" ตรงๆ ใน saveToSupabase()/seed-from-dump.ts เท่านั้น
  -- (ไม่มีการคำนวณจากอย่างอื่นตอนอ่านอีกแล้ว) ตามกติกา:
  --   source = 'gemini'              -> true เสมอ (ตรวจฉลากจริงแล้ว ว่างก็เชื่อถือได้)
  --   source = 'off_bulk'/'off_live' -> allergens_tags ไม่ว่างเท่านั้นถึงจะ true (เกณฑ์เดิมของ 001)
  allergens_verified boolean not null default false,
  categories_tags text[] default '{}',
  additives_tags text[] default '{}',
  -- ต่อ 100g ดิบจาก OFF (energy_kcal, proteins, carbohydrates, fat, fiber, sugars, salt, sodium ฯลฯ)
  -- เก็บเป็น jsonb แทนคอลัมน์แยกทีละสารอาหาร เพราะ field ที่ OFF ให้มาไม่เท่ากันทุกสินค้า
  -- เก็บแบบนี้ไม่ต้อง migrate schema ทุกครั้งที่เจอ nutrient ใหม่หรือสินค้าที่ขาดบาง field
  nutriments jsonb,
  -- 'gemini' เพิ่มเข้ามาตอน reconcile กับ productLookup.ts จริง (ไม่ได้อยู่ในสเปกตั้งต้นของไฟล์นี้):
  -- analyzeLabel.ts เรียก saveToSupabase() พร้อม source: "gemini" อยู่แล้วตอนแคชผลจากรูปถ่ายฉลาก
  -- กลับเข้าตารางนี้ ถ้าไม่เผื่อค่านี้ไว้ insert จะชน check constraint แล้ว throw กลางคัน
  -- ทำให้ POST /api/analyze-label ทั้ง endpoint พังเป็น 500 ทุกครั้งที่ผู้ใช้ส่ง barcode มาด้วย
  -- (ดูรายละเอียดเต็มในรายงานที่ส่งกลับ — ไม่ได้อยู่ในคำขอ 7 ข้อเดิม แต่จำเป็นเพื่อไม่ให้ฟีเจอร์ที่ใช้งาน
  -- ได้จริงอยู่แล้วพังไปเงียบๆ)
  source text not null default 'off_bulk' check (source in ('off_bulk', 'off_live', 'gemini')),
  off_last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── ให้ updated_at ขยับจริงตอนแก้ข้อมูล (default now() ทำงานแค่ตอน insert) ──
-- ฟังก์ชันเดิมจาก 001 — create or replace ทำให้รันซ้ำได้ไม่พัง ไม่ว่า 001 จะเคยรันมาก่อนหรือไม่
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
  before update on products
  for each row
  execute function set_updated_at();

-- ── extensions ──
-- ส่วนขยายมาตรฐาน ควรมีอยู่แล้วในทุก Supabase project แต่ enable ซ้ำแบบ idempotent ให้ชัวร์
-- ใส่ `with schema extensions` ตามธรรมเนียมของ Supabase ตรงๆ — ถ้าใช้ฟอร์มเปล่า (ไม่ระบุ schema)
-- ตัว extension จะไปติดตั้งใน schema แรกใน search_path ของ SQL Editor แทน (มักจะเป็น public
-- อยู่ดีก็จริง แต่ไม่ควรพึ่ง default ที่ตั้งค่าไว้ที่อื่น) ระบุ schema ให้ gin_trgm_ops
-- ในทั้ง 2 index ด้านล่างด้วยเหตุผลเดียวกัน กัน "operator class ไม่มีอยู่จริง" ตอนรัน
create extension if not exists pg_trgm with schema extensions;

-- ── index ──
create index if not exists idx_products_updated_at on products (updated_at desc);
create index if not exists idx_products_source on products (source);

-- ค้นชื่อสินค้าแบบ fuzzy/พิมพ์ผิดได้ในอนาคต — gin + trgm กัน full table scan ตอน ILIKE '%...%'
create index if not exists idx_products_name_en_trgm on products using gin (name_en extensions.gin_trgm_ops);
create index if not exists idx_products_name_th_trgm on products using gin (name_th extensions.gin_trgm_ops);

-- ── RLS ──
-- แก้กลับให้ตรงกับ 001 หลัง recon พบว่า frontend ไม่เคยอ่านตาราง products ตรงๆ เลยสักที่
-- (grep ทั้ง frontend/ ไม่เจอ .from("products") ที่ไหนเลย) ทุก request ไปทาง backend's service_role
-- ผ่าน POST /api/scan เท่านั้น ตามกติกาที่ AI_START_HERE.md หัวข้อ 5.4 วางไว้ตั้งแต่แรก
--
-- เดิม (ก่อน reconcile) ไฟล์นี้เปิด SELECT ให้ anon + authenticated เพราะตอนเขียนยังไม่รู้ว่า
-- แอปมีสถาปัตยกรรม "อ่านผ่าน backend เท่านั้น" อยู่แล้ว — นั่นคือ default ที่ไม่ควรใส่เข้ามาเงียบๆ
-- ถ้าจะให้แอปอ่านตรงในอนาคตจริงๆ (ข้าม backend) เป็นการเปลี่ยนสถาปัตยกรรมที่ต้องตัดสินใจแยกต่างหาก
-- ไม่ใช่ผลพลอยได้จาก migration นี้
--
-- service_role (ที่ seed script กับ productLookup.ts ใช้) ข้าม RLS อยู่แล้ว จึงอ่าน/เขียนได้ปกติ
-- ไม่มี policy ให้ anon หรือ authenticated เลยแม้แต่ SELECT เดียว — เหมือน 001 ทุกประการ
alter table products enable row level security;
