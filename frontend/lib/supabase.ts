import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

/**
 * ค่าพวกนี้อ่านจาก `frontend/.env` (ก๊อปมาจาก `.env.example`)
 *
 * ⚠️ ห้ามฮาร์ดโค้ดกลับเข้ามาในไฟล์นี้ — เป็นกติกาที่ทีมตกลงกันไว้
 * (ดู `docs/PROJECT_STATE.md` หัวข้อ 3 และ 5) ชื่อตัวแปรก็ห้ามตั้งเอง ต้องใช้ 2 ชื่อนี้เท่านั้น
 *
 * หมายเหตุ: ตัวแปรที่ขึ้นต้นด้วย EXPO_PUBLIC_ จะถูกฝังลงใน bundle ตอน build
 * จึงใส่ได้เฉพาะ anon/publishable key เท่านั้น — ห้ามใส่ service_role key เด็ดขาด
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "ไม่พบค่า EXPO_PUBLIC_SUPABASE_URL หรือ EXPO_PUBLIC_SUPABASE_ANON_KEY\n" +
      "วิธีแก้: cd frontend && cp .env.example .env แล้วใส่ค่าจริง จากนั้นรัน npx expo start --clear\n" +
      "(ขอ publishable/anon key ได้จาก Supabase Dashboard > Settings > API)"
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
