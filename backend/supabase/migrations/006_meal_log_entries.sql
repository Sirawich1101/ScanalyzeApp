-- 006 — บันทึกการกินอาหาร (แทนที่ mock Meal Log data ในแอป)

create table if not exists meal_log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- อ้างถึง products.barcode ตรงๆ ตามสเปก — ต่างจาก scan_history (003) ที่ตั้งใจไม่ทำ FK
  -- เพราะสแกนไม่เจอสินค้าบ่อย ที่นี่ยึดตามที่ระบุมา: บันทึกมื้ออาหารต้องมีสินค้าอยู่ในแคตตาล็อกแล้ว
  barcode text references products(barcode),
  portions numeric not null default 1,
  -- ไม่ใส่ check constraint: ยังไม่มีหน้า "Add to Meal Log" ที่สร้างจริงในแอป (มีแค่ชื่อพาดพิงถึง
  -- ใน components/ui/Sheet.tsx comment) จึงยังไม่ชัดว่าค่าจริงจะเป็น "breakfast" หรือ "Breakfast"
  meal_type text,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- คิวรีที่คาดว่าจะใช้จริง: "บันทึกของฉัน เรียงใหม่ไปเก่า" — ตามแบบ idx_scan_history_user_scanned ใน 003
create index if not exists idx_meal_log_entries_user_logged
  on meal_log_entries (user_id, logged_at desc);

-- ── RLS ──
alter table meal_log_entries enable row level security;

create policy "ผู้ใช้อ่านบันทึกการกินของตัวเองได้"
  on meal_log_entries for select
  using (auth.uid() = user_id);

create policy "ผู้ใช้เพิ่มบันทึกการกินของตัวเองได้"
  on meal_log_entries for insert
  with check (auth.uid() = user_id);

create policy "ผู้ใช้แก้บันทึกการกินของตัวเองได้"
  on meal_log_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "ผู้ใช้ลบบันทึกการกินของตัวเองได้"
  on meal_log_entries for delete
  using (auth.uid() = user_id);
