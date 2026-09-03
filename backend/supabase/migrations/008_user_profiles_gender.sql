-- 008 — เพิ่มคอลัมน์เพศทางชีวภาพ (gender) ให้ user_profiles
--
-- J.6b เคยตัดสินใจไม่เพิ่มคอลัมน์นี้ เพราะไม่มีอะไรในแอปอ่านค่านี้จริง — about-you.tsx เก็บ gender
-- ไว้แค่ AsyncStorage ไม่เคยส่งขึ้น backend เลย กลับคำตัดสินใจนั้นตอนนี้ (K.6) เพราะมีจุดใช้จริงแล้ว:
-- สูตร Mifflin-St Jeor สำหรับคำนวณ Daily Targets (ดู frontend/lib/nutritionTargets.ts) ต้องใช้เพศ
-- ทางชีวภาพเป็นค่าคงที่ในสมการโดยตรง ไม่ใช่แค่ personalization เฉยๆ เหมือนฟิลด์อื่นที่เคยถูกปฏิเสธไป
--
-- ค่าที่รับ: 'female' | 'male' | 'other' — ตรงกับ id ใน frontend/app/about-you.tsx's GENDERS เป๊ะๆ
-- 'other' ไม่ใช่ error แต่หมายถึง "คำตอบที่สูตรไม่มีสัมประสิทธิ์รองรับ" — Mifflin-St Jeor ตีพิมพ์
-- ค่าคงที่ไว้แค่สำหรับชาย/หญิงเท่านั้น คำนวณเป้าหมายส่วนบุคคลให้ไม่ได้จริงสำหรับคำตอบนี้ (ดูเหตุผล
-- เต็มใน nutritionTargets.ts ว่าทำไมถึงไม่เดาแทนด้วยการเฉลี่ยหรือเลือกค่าใดค่าหนึ่งให้เงียบๆ)
alter table user_profiles
  add column if not exists gender text check (gender in ('female', 'male', 'other'));
