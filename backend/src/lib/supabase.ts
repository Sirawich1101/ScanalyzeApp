import { createClient } from "@supabase/supabase-js";

import { requireEnv } from "../config/env";

// throw ตอน import โดยตั้งใจ — โมดูลนี้ไม่มีประโยชน์เลยถ้าไม่มี key
// สคริปต์ที่ต้องรันโดยไม่มี .env (เช่น `npm run seed -- --dry-run`)
// จึงใช้ dynamic import โหลดไฟล์นี้เฉพาะตอนจะเขียนฐานข้อมูลจริง
const env = requireEnv(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
