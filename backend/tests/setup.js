// รันก่อนไฟล์เทสต์ทุกไฟล์
//
// src/lib/supabase.ts throw ทันทีตอน import ถ้าไม่มี env
// ซึ่งถูกต้องแล้วสำหรับตอนรันจริง แต่ทำให้เทสต์ที่ import อะไรก็ตามที่แตะ supabase
// พังตั้งแต่ยังไม่เริ่มทดสอบ
//
// ค่าพวกนี้เป็นค่าปลอมล้วน เทสต์ที่มีอยู่ไม่ได้ยิงเน็ตจริงสักตัว
// (ทดสอบเฉพาะฟังก์ชัน pure ที่ไม่แตะฐานข้อมูล)
process.env.SUPABASE_URL ??= "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY ??= "test-service-role-key";
process.env.OPENAI_API_KEY ??= "test-openai-key";
