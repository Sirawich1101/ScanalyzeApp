-- 003 — ประวัติการสแกนของผู้ใช้

create table if not exists scan_history (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references auth.users(id) on delete cascade,

  -- ⚠️ ของเดิมเป็น `references products(barcode)` ซึ่งจะพังในสถานการณ์จริง:
  -- ผู้ใช้สแกนสินค้าที่ไม่มีในฐานข้อมูล (76% ของการสแกนตาม docs/PROJECT_STATE.md)
  -- แล้วบันทึกประวัติไม่ได้เพราะยังไม่มีแถวใน products
  -- เก็บเป็นข้อความเปล่าแทน — ประวัติการสแกนควรบันทึกได้เสมอ
  barcode text not null,

  scanned_at timestamptz not null default now(),

  -- เก็บผลที่แสดงให้ผู้ใช้ตอนนั้นไว้ทั้งก้อน
  -- เพราะข้อมูลสินค้าอาจเปลี่ยนภายหลัง แต่ประวัติควรบอกว่า "ตอนนั้นเห็นอะไร"
  result jsonb
);

-- ดึงประวัติของผู้ใช้คนหนึ่ง เรียงใหม่ไปเก่า — เป็นคิวรีเดียวที่หน้าประวัติจะใช้
create index if not exists idx_scan_history_user_scanned
  on scan_history (user_id, scanned_at desc);

-- ── RLS ──
alter table scan_history enable row level security;

create policy "ผู้ใช้อ่านประวัติของตัวเองได้"
  on scan_history for select
  using (auth.uid() = user_id);

create policy "ผู้ใช้ลบประวัติของตัวเองได้"
  on scan_history for delete
  using (auth.uid() = user_id);

-- ไม่มี policy insert สำหรับผู้ใช้โดยตั้งใจ
-- ประวัติต้องถูกบันทึกโดย backend (service_role) หลังจากที่ตรวจสอบผลแล้วเท่านั้น
-- ถ้าให้แอปเขียนเองได้ ใครก็ยัดประวัติปลอมเข้ามาได้
