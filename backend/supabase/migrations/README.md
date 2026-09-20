# Migrations — วิธีรันและข้อควรระวัง

## รันตามลำดับ

เปิด **Supabase Dashboard → SQL Editor** แล้ววางทีละไฟล์ตามลำดับเลข

```
001_products.sql              ตารางสินค้า + trigger updated_at + index + RLS
002_user_allergens.sql        สารก่อภูมิแพ้ของผู้ใช้ + RLS แยกตามเจ้าของ
003_scan_history.sql          ประวัติการสแกน + RLS
004_products_off_catalog.sql  ⚠️ DROP ตาราง products (001) ทิ้ง แล้วสร้างใหม่เป็น OFF-catalog
005_user_profiles.sql         โปรไฟล์ผู้ใช้ (แทน mock "Jules") + RLS แยกตามเจ้าของ
006_meal_log_entries.sql      บันทึกการกินอาหาร + RLS แยกตามเจ้าของ
007_user_profiles_allergens_confirmed.sql   เพิ่มคอลัมน์ allergens_confirmed_at ให้ user_profiles
008_user_profiles_gender.sql  เพิ่มคอลัมน์ gender ให้ user_profiles (Mifflin-St Jeor ต้องใช้)
009_nutrition_basis.sql       product_quantity(_unit) ใน products + nutrition_basis/basis_quantity(_unit) ใน meal_log_entries — คำนวณ "ต่อบรรจุภัณฑ์" แทน 100g เสมอ
010_serving_snapshot.sql      เก็บสารอาหาร ณ วันที่บันทึก และรองรับหน่วยบริโภค
011_ai_daily_quota.sql        quota AI + trigger ล้าง quota เมื่อบัญชีถูกลบ
```

อย่าเหมารวมว่าทุกไฟล์รันซ้ำได้: policy/constraint/trigger อาจมีอยู่แล้ว ต้องตรวจสถานะก่อน โดยเฉพาะ **004 ลบตารางสินค้าเดิม**
ดูหัวข้อ "⚠️ 004 เปลี่ยนสถาปัตยกรรม products" ด้านล่างก่อนรัน

> `../schema.sql` เป็นไฟล์เดิมที่ยังไม่เคยถูกรัน เก็บไว้อ้างอิงเฉยๆ
> **ให้ใช้ไฟล์ในโฟลเดอร์นี้แทน** เพราะแก้ข้อบกพร่องหลายจุดที่ไฟล์เดิมมี

---

## ⚠️ ปลอดภัยกับ project ที่เพื่อนใช้อยู่ไหม

**ห้ามรันทั้งหมดซ้ำบนฐานข้อมูลที่มีข้อมูลจริงโดยไม่ตรวจสอบ**

- 004 ลบและสร้างตาราง `products` ใหม่ ข้อมูลเดิมสูญหายได้
- 010 เปลี่ยน constraints และ 011 เพิ่ม trigger บน `auth.users`
- `if not exists` ไม่ใช่หลักประกันว่า schema ทั้งไฟล์ตรงกับสถานะปัจจุบัน
- หากเกิด error ให้หยุดและตรวจ ไม่ข้าม error แล้วรันไฟล์ต่อไป
- สำหรับ staging ใหม่ ให้ยืนยันชื่อและ project ref พร้อมตรวจว่าไม่มีตารางแอป/บัญชีผู้ใช้ก่อนรัน 001–011 ตามลำดับ
- เนื้อหาการเปรียบเทียบ schema ด้านล่างเป็นประวัติการออกแบบ ไม่ใช่หลักฐานว่า migration ถูกติดตั้งแล้ว

---

## แก้อะไรจาก `schema.sql` เดิมบ้าง

| จุด | ของเดิม | แก้เป็น | ทำไม |
| :--- | :--- | :--- | :--- |
| **RLS** | ไม่มีเลยสักตาราง | เปิดครบ 3 ตาราง | ใครถือ publishable key ก็อ่าน/แก้ข้อมูลสารก่อภูมิแพ้ของคนอื่นได้ทั้งตาราง |
| `user_allergens.user_id` | `uuid not null` ลอยๆ | `references auth.users(id) on delete cascade` | ใส่ uuid มั่วก็ได้ และลบผู้ใช้แล้วข้อมูลสุขภาพค้างตลอดไป |
| ซ้ำใน `user_allergens` | ไม่กัน | `unique (user_id, allergen_name)` | กดรัวๆ แล้วได้ "นม" หลายแถว → เตือนซ้ำ |
| `updated_at` | `default now()` | เพิ่ม trigger | default ทำงานแค่ตอน insert → upsert แล้วค่าค้าง → หา "อะไรเปลี่ยนตั้งแต่ seed รอบก่อน" ไม่ได้ |
| `scan_history.barcode` | `references products(barcode)` | ข้อความเปล่า | ~76% ของการสแกนไม่เจอสินค้าในฐานข้อมูล → บันทึกประวัติไม่ได้เลย |
| index ประวัติ | `(user_id)` | `(user_id, scanned_at desc)` | คิวรีจริงคือ "ประวัติของฉัน เรียงใหม่ไปเก่า" |

---

## ⚠️ 004 เปลี่ยนสถาปัตยกรรม products — อ่านก่อนรัน

`004_products_off_catalog.sql` **DROP ตาราง `products` เดิมทิ้งทั้งหมด** แล้วสร้างใหม่
ด้วยคอลัมน์ตาม Open Food Facts ตรงๆ (name_en/th, nutriscore_grade, ecoscore_grade,
nutriments jsonb ฯลฯ) แทนที่ schema เดิมของ 001 (name, traffic_light_color,
allergens_in_product, allergens_verified) — สองแบบนี้ map คอลัมน์ข้ามกันไม่ได้เลย
คนละแนวคิด (lookup-then-cache ทีละบาร์โค้ด เทียบกับ bulk-sync ทั้งแคตตาล็อกล่วงหน้า)

**ก่อนรัน 004 ให้เช็คว่า `products` มีข้อมูลจริงอยู่หรือยัง:**

```sql
select count(*) from products;
```

ถ้ามีแถวจริงอยู่ (ไม่ใช่ศูนย์) ให้หยุดและพิจารณาสำรองข้อมูลก่อน — 004 ลบทิ้งไม่ถามอะไรทั้งนั้น

**อัปเดตหลัง recon (แก้แล้ว ไม่ใช่ของค้าง):**

- `backend/src/services/productLookup.ts` (`searchSupabase`/`saveToSupabase`) และ
  `backend/scripts/seed-from-dump.ts` อัปเดตให้อ่าน/เขียน schema ใหม่แล้ว — `trafficLight`
  ที่เคยอ่านจากคอลัมน์ `traffic_light_color` (ตัดออกไปแล้ว) ตอนนี้คำนวณจาก `nova_group` แทน
  ที่จุดอ่านข้อมูล ด้วยสูตรเดิมเป๊ะ (`novaGroupToTrafficLight` ใน `backend/src/types.ts`:
  nova 1 → เขียว, nova 2 → เหลือง, nova 3-4 → แดง) ไม่ใช่มาจาก `nutriscore_grade`
  ตามที่เคยเดาไว้ตอนเขียนไฟล์นี้ครั้งแรก
- **RLS ของ `products` แก้กลับให้เหมือน 001 ทุกประการ** — ไม่มี policy ให้ anon/authenticated
  เลยแม้แต่ SELECT เดียว หลัง recon พบว่า frontend ไม่เคยอ่านตารางนี้ตรงๆ เลย (เข้าทาง
  `POST /api/scan` ผ่าน backend's service_role เท่านั้น) เวอร์ชันก่อนหน้าที่เปิด anon SELECT
  ไว้เป็นการเผลอใส่สถาปัตยกรรมใหม่เข้ามาโดยไม่รู้ตัว ไม่ใช่การตัดสินใจ
- **`source` เพิ่มค่า `'gemini'`** เข้าไปด้วย (จากเดิมที่ตั้งใจไว้แค่ `'off_bulk'`/`'off_live'`) —
  `analyzeLabel.ts` เรียก `saveToSupabase()` พร้อม `source: "gemini"` อยู่แล้วตอนแคชผลจาก
  รูปถ่ายฉลากกลับเข้าตารางนี้ ถ้าไม่เผื่อไว้ endpoint นั้นจะพังเป็น 500 ทุกครั้งที่ผู้ใช้แนบ barcode
- **`user_profiles.allergens` ถูกตัดออกจาก 005 แล้ว** (ไม่ใช่แค่ "ซ้อนทับ" อีกต่อไป) —
  `user_allergens` (002) เป็นแหล่งข้อมูลจริงตัวเดียว ส่วนที่ยังขาดคือ endpoint
  `GET/PUT /api/me/allergens` ให้ frontend เขียนเข้า `user_allergens` ได้ (ตาม
  `docs/DECISION_user_allergens.md`) — เป็นงานที่ต้องทำแยกต่างหาก
- **`user_profiles.goal` มี CHECK constraint แล้ว** ใช้ค่าจริงจาก `frontend/lib/goals.ts`
  (`lose_weight`, `build_muscle`, `maintain_health`, `improve_energy`, `better_sleep`,
  `disease_prevention`) ไม่ใช่ Title Case ที่เดาไว้ตอนแรก
- **`allergens_verified boolean` กลับมาแล้วใน `products`** (รอบแรกตัดออกไปเฉยๆ ตอนออกแบบ schema
  ใหม่ ให้คำนวณจาก `allergens_tags` ว่างไหมตอนอ่านแทน ซึ่งผิดสำหรับแถวจาก Gemini — ว่างของ Gemini
  แปลว่า "ตรวจแล้วไม่พบจริง" ว่างของ OFF แปลว่า "ไม่ได้ตรวจ" คำนวณจากความยาว array อย่างเดียว
  แยกสองเคสนี้ไม่ได้) ตอนนี้เป็นค่าที่ `saveToSupabase()`/`seed-from-dump.ts` ตั้งตรงๆ ตอนเขียน:
  `source='gemini'` → `true` เสมอ, `source='off_bulk'/'off_live'` → ต้องมี `allergens_tags`
  อย่างน้อย 1 ตัว (เกณฑ์เดิมของ 001)

---

## เรื่อง index กับข้อมูลหมื่นกว่ารายการ

**พูดตรงๆ: หมื่นแถวถือว่าเล็กมากสำหรับ Postgres** primary key บน `barcode`
ครอบคลุมคิวรีหลัก (`where barcode = ?`) ซึ่งเป็นสิ่งที่แอปทำ 99% ของเวลา

index ที่เพิ่มมามีเหตุผลเฉพาะ ไม่ได้ใส่เผื่อ:

- `idx_products_updated_at` — seed รอบถัดไป ดึงเฉพาะที่เปลี่ยน
- `idx_products_source` — ตอบว่าข้อมูลมาจาก Open Food Facts กี่ % จาก Gemini กี่ %

**การใส่ index เกินจำเป็นทำให้ตอน seed หมื่นแถวช้าลงโดยไม่ได้อะไรกลับมา**
ถ้าวันหลังมีคิวรีที่ช้าจริง ให้ดู `EXPLAIN ANALYZE` แล้วเพิ่มตามที่วัดได้

---

## หลังรันเสร็จ ตรวจว่าถูกต้องด้วยคิวรีนี้

```sql
-- ต้องได้ rowsecurity = true ทั้ง 5 ตาราง
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'products', 'user_allergens', 'scan_history',
    'user_profiles', 'meal_log_entries'
  );

-- ต้องเห็น policy 12 อัน: products 0 (ไม่มีเลยโดยตั้งใจ), user_allergens 3, scan_history 2,
-- user_profiles 3, meal_log_entries 4
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- เช็คเฉพาะ 004: pg_trgm ต้อง enable แล้ว และมี index trigram บน products
select extname from pg_extension where extname = 'pg_trgm';
select indexname from pg_indexes
where schemaname = 'public' and tablename = 'products' and indexname like '%trgm%';
```

ถ้า `rowsecurity` เป็น `false` แถวไหน **อย่าเพิ่งใส่ข้อมูลจริงลงไป**

**อีกจุดที่คิวรีข้างบนพิสูจน์ไม่ได้:** `rowsecurity = true` ไม่ได้แปลว่า anon อ่านไม่ได้จริง —
ต้องทดสอบด้วย role จริงแยกต่างหาก โดยเฉพาะ `products` ที่ตอนนี้ตั้งใจไม่มี policy ให้ anon
เลยแม้แต่อันเดียว (แก้กลับให้เหมือน 001 แล้ว หลัง recon พบว่า frontend อ่านผ่าน backend
เท่านั้น ไม่เคยอ่านตารางนี้ตรงๆ)

⚠️ **แก้คำอธิบายจากรอบก่อน:** SELECT กับ INSERT ไม่ได้ "ถูกปฏิเสธเหมือนกันทั้งคู่" — พฤติกรรมจริง
ของ Postgres RLS ต่างกัน: ตาราง `public.*` ใน Supabase ปกติมี GRANT SELECT/INSERT ให้ `anon` ไว้
ที่ระดับตารางอยู่แล้ว (RLS เป็นชั้นกรองที่ตั้งใจให้เป็นตัวบังคับจริง ไม่ใช่ GRANT) เมื่อไม่มี policy
ตรงกับ command นั้น: **SELECT ไม่ error — สำเร็จแต่คืน 0 แถวเสมอ** (RLS กรองทุกแถวออกเงียบๆ)
ส่วน **INSERT/UPDATE/DELETE ต้อง error ชัดเจน** ("new row violates row-level security policy")
เพราะ RLS ปฏิเสธการเขียนแบบมี policy ไม่ครบ ไม่ใช่แค่กรองแถวออกแบบ SELECT

```sql
-- ต้องสำเร็จ — คืน count = 0 เสมอไม่ว่าตารางจะมีข้อมูลจริงกี่แถวก็ตาม (ไม่ใช่ permission error)
-- ถ้า error ขึ้นมาแทน แปลว่า anon ไม่มี GRANT SELECT ระดับตารางเลย (ผิดปกติสำหรับ Supabase)
set role anon;
select count(*) from products;
reset role;

-- ต้องถูกปฏิเสธด้วย error "new row violates row-level security policy" — ถ้า insert นี้สำเร็จ
-- แปลว่ามี policy insert หลุดมาจากที่ไหนสักที่ (หรือรัน 004 เวอร์ชันเก่าที่ยังมี policy อยู่)
set role anon;
insert into products (barcode) values ('__rls_test__');
reset role;
```
