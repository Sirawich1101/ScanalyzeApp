-- 009 — คำนวณโภชนาการ "ต่อบรรจุภัณฑ์" แทนที่จะยึด 100 กรัมเสมอ + บันทึกฐานการคำนวณไว้ที่แถว
--
-- ปัญหาที่พบจริง: Product Analysis เคยแสดงตัวเลขจากฉลากขวด (Sunshine Dairy บาร์โค้ด 8859473101316,
-- โปรตีน 33 กรัม/ขวด) แต่ Meal Log แสดง 9.7 กรัม เพราะ mealLogSummary.ts คูณค่า nutriments ต่อ
-- 100 กรัม/มล. กับ portions ตรงๆ เสมอ (ดู docs/API_CONTRACT.md หัวข้อ 7 เดิม — บันทึกไว้เป็น known
-- gap แล้วตั้งแต่แรกว่า schema ไม่มีข้อมูลขนาดบรรจุภัณฑ์) ขวดนี้ 340 mL ทั้งขวดคือ "1 หน่วยบริโภค"
-- ตามข้อมูลจริงของ OFF เอง (serving_quantity: 340, serving_quantity_unit: "ml" — ยืนยันจาก API
-- ตรงๆ) การคูณด้วย 100 กรัมจึงคลาดเคลื่อนไป 3.4 เท่าเทียบกับตัวเลขบนฉลากจริง
--
-- product_quantity/product_quantity_unit (ตัวเลข normalize ของ OFF เอง เช่น 340 + "ml") ต่างจาก
-- quantity เดิม (ข้อความอิสระ "340 mL") — ไม่ต้อง parse ข้อความเองเลย ยืนยันจาก API จริงว่า OFF
-- มีให้ตรงๆ (backend/src/services/productLookup.ts's searchOpenFoodFacts ดึงมาจาก raw response
-- ที่ fetch อยู่แล้ว ไม่ใช่เรียก API เพิ่ม)
--
-- ⚠️ แถวที่ cache ไว้ใน products "ก่อน" migration นี้จะมี product_quantity/unit เป็น null ทั้งคู่ —
-- ไม่มี backfill อัตโนมัติ ต้องสแกนซ้ำ (Layer 2 ไปดึงจาก OFF สดแล้ว upsert ทับแถวเดิม) ถึงจะได้ค่า
-- แถวที่ไม่เคยสแกนซ้ำจะตกไปใช้ per_100g fallback ต่อไปเรื่อยๆ ไม่ใช่บั๊ก — เป็นพฤติกรรมที่ตั้งใจ
-- (ดู PROMPT ที่แก้รอบนี้ ข้อ 1 "cache trap": ทีมต้อง purge แถวที่ cache ไว้ก่อนหน้านี้เองด้วยมือ
-- ครั้งเดียว ไม่ใช่ auto-refetch อัตโนมัติ — เคสทั่วไปของ "cache hit ที่ null เพราะยังไม่เคยดึง" กับ
-- "OFF เองไม่มีข้อมูลนี้จริงๆ" แยกกันไม่ออกจากข้อมูลที่มีตอนนี้ ตั้งใจไม่แก้เป็นส่วนหนึ่งของรอบนี้)
alter table products
  add column if not exists product_quantity numeric,
  add column if not exists product_quantity_unit text;

-- meal_log_entries เดิม (006) ไม่มีฟิลด์บอกว่า "ตอนบันทึกแถวนี้ คำนวณโดยยึดฐานอะไร" เลย — จำเป็น
-- เพราะ mealLogSummary.ts คำนวณค่าทุกอย่าง "ตอนอ่าน" จาก products.nutriments สดๆ ทุกครั้ง (ไม่ได้
-- เก็บตัวเลขที่คำนวณแล้วไว้ที่แถว) ถ้าเปลี่ยนสูตรคำนวณ (ตามที่ทำในรอบนี้) แล้วไม่มีฟิลด์นี้ แถวเก่าที่
-- เคยบันทึกไว้ตอน "portions คูณ 100 กรัมเสมอ" จะถูกตีความใหม่แบบเงียบๆ เป็น "portions คูณบรรจุภัณฑ์"
-- ทันทีที่มีคนเปิดดู — ตัวเลขเปลี่ยนโดยไม่มีใครแก้ไขอะไรเลย (พิสูจน์แล้วจากข้อมูลทดสอบจริง: แถว
-- portions=1 ของบาร์โค้ดนี้จะกระโดดจาก 74 kcal เป็น 250 kcal ถ้าไม่กันไว้)
--
-- เก็บ 3 คอลัมน์ ไม่ใช่แค่ enum เดียว เพราะแค่ธง 'package' อย่างเดียวไม่พอ — ตอนอ่านย้อนหลังต้องรู้
-- ด้วยว่าตัวคูณคือเท่าไหร่ ถ้าอิงจาก products.product_quantity สดๆ ตอนอ่าน จะพึ่งพาข้อมูลที่ (ก)
-- ยังไม่มีครบทุกแถวตอนนี้ (บรรทัดบน) และ (ข) อาจถูก sync ทับด้วยค่าใหม่ทีหลังได้ (off_last_synced_at)
-- ทำให้ประวัติที่เคยบันทึกไว้ขึ้นอยู่กับสถานะปัจจุบันของ products แทนที่จะเป็นค่าคงที่ ณ ตอนบันทึกจริง
-- — เก็บขนาดบรรจุภัณฑ์ที่ "ใช้จริงตอนบันทึก" ไว้ที่แถวเอง ทำให้แถวอธิบายตัวเองได้ครบ ไม่ต้องพึ่ง
-- สถานะปัจจุบันของตารางอื่นเลย
--
-- ตั้งใจไม่ใส่ not null ตอน add column (ตารางมีข้อมูลอยู่แล้ว 2 แถวจากก่อนคอลัมน์นี้มีอยู่) —
-- backfill ก่อนเป็น 'per_100g' (คือฐานจริงที่แถวเหล่านั้นถูกบันทึกไว้ตอนนั้น ไม่ใช่การเดา) แล้วค่อย
-- บังคับ not null ทีหลัง เพื่อให้แถวใหม่ต่อจากนี้ต้องระบุฐานมาเสมอ — null บนแถวใหม่ต่อจากนี้ถือเป็น
-- บั๊ก ไม่ใช่สถานะที่ยอมรับได้ (เขียนที่ backend/src/routes/mealLog.ts's computeNutritionBasis
-- เสมอ ไม่มี code path ไหนที่ insert แถวใหม่โดยไม่ผ่านฟังก์ชันนี้)
alter table meal_log_entries
  add column if not exists nutrition_basis text,
  add column if not exists basis_quantity numeric,
  add column if not exists basis_quantity_unit text;

update meal_log_entries set nutrition_basis = 'per_100g' where nutrition_basis is null;

alter table meal_log_entries
  alter column nutrition_basis set not null;

-- drop-then-add แทน "add constraint" เฉยๆ — Postgres ไม่รองรับ "add constraint if not exists"
-- (ต่างจาก "add column if not exists" ที่ใช้ได้) รันไฟล์นี้ซ้ำโดยไม่ทำแบบนี้จะขึ้น error ว่า
-- constraint ชื่อนี้มีอยู่แล้ว ผิดธรรมเนียมเดิมของโฟลเดอร์นี้ที่ตั้งใจให้ทุกไฟล์รันซ้ำได้ปลอดภัย
alter table meal_log_entries
  drop constraint if exists meal_log_entries_nutrition_basis_check;
alter table meal_log_entries
  add constraint meal_log_entries_nutrition_basis_check
    check (nutrition_basis in ('per_100g', 'package'));

-- basis_quantity/basis_quantity_unit เป็น null พร้อมกันได้เฉพาะแถว per_100g เท่านั้น (null ที่นี่
-- แปลว่า "ไม่มีตัวคูณให้ใช้จริงๆ" ไม่ใช่ "ไม่รู้ค่า" — per_100g ไม่ต้องมีตัวคูณอยู่แล้วโดยนิยาม) แถว
-- package ต้องมีทั้งคู่เสมอ กันเคสตัวคูณครึ่งเดียว (มี quantity แต่ไม่มี unit หรือกลับกัน) ซึ่งจะทำให้
-- คำนวณผิดแบบเงียบๆ ตอนอ่าน
alter table meal_log_entries
  drop constraint if exists meal_log_entries_basis_quantity_consistency;
alter table meal_log_entries
  add constraint meal_log_entries_basis_quantity_consistency check (
    (nutrition_basis = 'per_100g' and basis_quantity is null and basis_quantity_unit is null)
    or
    (nutrition_basis = 'package' and basis_quantity is not null and basis_quantity_unit is not null)
  );
