import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { authFetch } from "./authFetch";
import { sessionStorage, sessionStorageKey } from "./localAccount";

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

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

let cachedClient: SupabaseClient | null = null;

/**
 * ⚠️ ห้ามสร้าง client ตอน import module เด็ดขาด — expo-router import ทุกไฟล์ใน app/ เพื่อสร้าง
 * route table ตอนเปิดแอป ถ้า throw ตรงนี้ (เช่นตอนไม่มี .env) แอปจะพังทั้งแอปตั้งแต่ก่อนเปิดจอไหน
 * เลย ไม่ใช่แค่จอที่ import ไฟล์นี้จริงๆ (เจอจริง: ต่อ Settings' Log Out เข้ากับไฟล์นี้แล้วแอป
 * crash ทันทีตอนเปิด ทั้งที่ไม่มีใครกด Log Out เลย) — ต้อง lazy และให้ผู้เรียก catch เอง
 */
export function getSupabase(): SupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "ไม่พบค่า EXPO_PUBLIC_SUPABASE_URL หรือ EXPO_PUBLIC_SUPABASE_ANON_KEY\n" +
        "วิธีแก้: cd frontend && cp .env.example .env แล้วใส่ค่าจริง จากนั้นรัน npx expo start --clear\n" +
        "(ขอ publishable/anon key ได้จาก Supabase Dashboard > Settings > API)"
    );
  }

  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { fetch: authFetch },
      auth: {
        storage: sessionStorage,
        storageKey: sessionStorageKey,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }

  return cachedClient;
}
