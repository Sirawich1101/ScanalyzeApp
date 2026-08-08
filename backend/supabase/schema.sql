-- Scanalyze — Supabase schema (Phase 1 ใน Scanalyze_Master_Plan.md)
-- วิธีใช้: เปิด Supabase Dashboard → SQL Editor → วางไฟล์นี้ทั้งหมด → Run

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
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists user_allergens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  allergen_name text not null,
  created_at timestamptz default now()
);

create table if not exists scan_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  barcode text not null references products(barcode),
  scanned_at timestamptz default now(),
  result jsonb
);

create index if not exists idx_user_allergens_user_id on user_allergens(user_id);
create index if not exists idx_scan_history_user_id on scan_history(user_id);
