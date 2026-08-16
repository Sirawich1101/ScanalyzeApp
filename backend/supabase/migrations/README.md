# Migrations — วิธีรันและข้อควรระวัง

## รันตามลำดับ

เปิด **Supabase Dashboard → SQL Editor** แล้ววางทีละไฟล์ตามลำดับเลข

```
001_products.sql        ตารางสินค้า + trigger updated_at + index + RLS
002_user_allergens.sql  สารก่อภูมิแพ้ของผู้ใช้ + RLS แยกตามเจ้าของ
003_scan_history.sql    ประวัติการสแกน + RLS
```

รันซ้ำได้ไม่พัง — ทุกไฟล์ใช้ `if not exists` และไม่มีคำสั่ง `drop table` เลย

> `../schema.sql` เป็นไฟล์เดิมที่ยังไม่เคยถูกรัน เก็บไว้อ้างอิงเฉยๆ
> **ให้ใช้ไฟล์ในโฟลเดอร์นี้แทน** เพราะแก้ข้อบกพร่องหลายจุดที่ไฟล์เดิมมี

---

## ⚠️ ปลอดภัยกับ project ที่เพื่อนใช้อยู่ไหม

**ปลอดภัย** — ทุกไฟล์เป็นการ "เพิ่ม" เท่านั้น:

- ไม่มี `drop` / `truncate` / `alter ... drop column` สักคำสั่งเดียว
- ไม่แตะ schema `auth` (ที่เก็บบัญชีผู้ใช้จริง) — อ้างถึงด้วย foreign key อย่างเดียว
- ถ้าตารางมีอยู่แล้ว `create table if not exists` จะข้ามไปเฉยๆ ไม่เขียนทับ

**สิ่งเดียวที่ต้องระวัง:** `create policy` ไม่มี `if not exists` ใน Postgres
ถ้ารันซ้ำจะขึ้น error ว่า policy ชื่อนี้มีอยู่แล้ว — **ไม่เป็นอันตราย** ข้ามได้เลย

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
-- ต้องได้ rowsecurity = true ทั้ง 3 ตาราง
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('products', 'user_allergens', 'scan_history');

-- ต้องเห็น policy 5 อัน (user_allergens 3, scan_history 2)
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

ถ้า `rowsecurity` เป็น `false` แถวไหน **อย่าเพิ่งใส่ข้อมูลจริงลงไป**
