/**
 * โมดูลนี้ไม่ export อะไร — มีไว้ให้ import เฉยๆ เพื่อให้โค้ดข้างในทำงาน
 *
 * ⚠️ ต้องเป็น import "อันแรกสุด" ของ src/index.ts (ถัดจาก dotenv)
 *
 * เหตุผล: JavaScript รัน import ทุกตัวให้เสร็จก่อนโค้ดบรรทัดแรกใน body
 * ถ้าเอาการตรวจไปไว้ใน body ของ index.ts มันจะสายไปแล้ว —
 * `import { scanRouter }` จะลากไปถึง lib/supabase.ts ซึ่ง throw ตั้งแต่ตอนโหลด
 * ผู้ใช้จะเห็น stack trace ดิบๆ แทนข้อความที่บอกว่าขาด env ตัวไหน
 */
import { assertServerEnv, EnvError } from "./env";

try {
  assertServerEnv();
} catch (err) {
  if (err instanceof EnvError) {
    console.error(`\n❌ เริ่มเซิร์ฟเวอร์ไม่ได้\n\n${err.message}\n`);
    process.exit(1);
  }

  throw err;
}
