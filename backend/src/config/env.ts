/**
 * จุดเดียวที่อ่านค่า environment ของ backend
 *
 * ทำไมต้องมี:
 * เดิม `GEMINI_API_KEY` ถูกอ่านแบบ `process.env.GEMINI_API_KEY ?? ""` แปลว่าลืมใส่ key
 * เซิร์ฟเวอร์ก็ยัง start ขึ้นปกติ แล้วไปพังตอนผู้ใช้ถ่ายรูปฉลากจริง
 * เป็น error จาก Google ที่อ่านไม่รู้เรื่องและดูเหมือนภาพมีปัญหา ทั้งที่ต้นเหตุคือลืมตั้งค่า
 *
 * ⚠️ ข้อควรระวังสำคัญของไฟล์นี้:
 * ห้าม throw ตอน import (module scope) เด็ดขาด
 * เพราะสคริปต์บางตัวตั้งใจให้รันได้โดยไม่ต้องมี .env เลย
 *   - `npm run check-barcodes` ยิง Open Food Facts อย่างเดียว ไม่ต้องใช้ key
 *   - `npm run seed -- --dry-run` โหลด Supabase แบบ dynamic import เฉพาะตอนเขียนจริง
 * ถ้าไฟล์นี้ throw ทันทีที่ถูก import ของพวกนั้นจะพังทันที
 * การตรวจจึงเกิดเมื่อ "ถูกเรียก" เท่านั้น
 */
import "dotenv/config";

/** ตัวแปรที่เซิร์ฟเวอร์ต้องมีครบก่อนเริ่มรับ request */
export const SERVER_REQUIRED_ENV = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GEMINI_API_KEY",
] as const;

/** บอกว่าแต่ละตัวเอามาจากไหน — แก้ได้เลยโดยไม่ต้องไปเปิดเอกสาร */
const WHERE_TO_GET: Record<string, string> = {
  SUPABASE_URL: "Supabase Dashboard > Settings > API > Project URL",
  SUPABASE_SERVICE_ROLE_KEY:
    "Supabase Dashboard > Settings > API > service_role (⚠️ ห้ามเอาไปใส่ในแอปมือถือ)",
  GEMINI_API_KEY: "Google AI Studio > Get API key",
};

/**
 * ตรวจ "รูปแบบ" ของค่าที่ใส่มาผิดบ่อย
 * มีค่าแต่ผิดรูปแบบ อันตรายกว่าไม่มีค่า เพราะ error ที่ได้จะชี้ไปผิดที่
 * (เช่นใส่ SUPABASE_URL เป็น project ref เฉยๆ แล้วไปเจอ error จาก supabase-js แทน)
 */
const FORMAT: Record<string, { ok: (value: string) => boolean; must: string }> = {
  SUPABASE_URL: {
    // http:// ยอมให้เฉพาะเครื่องตัวเอง เพราะ Supabase local stack (`supabase start`)
    // เสิร์ฟที่ http://127.0.0.1:54321 — ถ้าบังคับ https หมดจะพัฒนาแบบ local ไม่ได้
    ok: (value) => /^https:\/\/\S+$/.test(value) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(value),
    must:
      "ต้องเป็น URL เต็มที่ขึ้นต้นด้วย https:// เช่น https://abcdefg.supabase.co " +
      "(ใช้ http:// ได้เฉพาะ localhost/127.0.0.1 สำหรับ Supabase local)",
  },
  SUPABASE_SERVICE_ROLE_KEY: {
    // publishable/anon key ขึ้นต้นด้วย sb_publishable_ — ใส่สลับกันแล้วจะได้ permission error ที่งงมาก
    ok: (value) => !value.startsWith("sb_publishable_"),
    must: "ต้องเป็น service_role key ไม่ใช่ publishable/anon key (ตัวที่ขึ้นต้นด้วย sb_publishable_)",
  },
};

export class EnvError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(
      `ตั้งค่า environment ไม่ถูกต้อง ${problems.length} จุด:\n${problems.join("\n")}\n\n` +
        `วิธีแก้: cd backend && cp .env.example .env แล้วใส่ค่าจริง`
    );

    this.name = "EnvError";
    this.problems = problems;
  }
}

/** ค่าที่เป็นช่องว่างล้วนถือว่าไม่ได้ตั้ง — กันเคส `GEMINI_API_KEY=` ที่ก๊อปมาแล้วลืมเติม */
function readValue(name: string): string | undefined {
  const raw = process.env[name];
  return raw && raw.trim() !== "" ? raw.trim() : undefined;
}

/**
 * อ่านค่าที่ "ต้องมี" — ผิดตรงไหนบอกครบทุกจุดในครั้งเดียว
 * ไม่ใช่บอกทีละตัวให้ต้องรันใหม่หลายรอบกว่าจะครบ
 */
export function requireEnv<T extends string>(names: readonly T[]): Record<T, string> {
  const problems: string[] = [];

  for (const name of names) {
    const value = readValue(name);

    if (value === undefined) {
      problems.push(`  - ${name} — ไม่ได้ตั้งค่า (${WHERE_TO_GET[name] ?? "ดู backend/.env.example"})`);
      continue;
    }

    const format = FORMAT[name];
    if (format && !format.ok(value)) {
      problems.push(`  - ${name} — ${format.must}`);
    }
  }

  if (problems.length > 0) throw new EnvError(problems);

  return Object.fromEntries(names.map((name) => [name, readValue(name)!])) as Record<T, string>;
}

/**
 * ตรวจว่าเซิร์ฟเวอร์มี env ครบและถูกต้องไหม — เรียกตอน start ก่อนเปิดรับ request
 * ให้พังตั้งแต่ตอน start ดีกว่าไปพังตอนผู้ใช้กดใช้งานจริง
 */
export function assertServerEnv(): void {
  requireEnv(SERVER_REQUIRED_ENV);
  serverPort(); // ตรวจ PORT ไปพร้อมกันเลย จะได้ไม่ไปพังทีหลังตอน listen
  if (process.env.NODE_ENV === "production") {
    requireEnv(["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "GEMINI_MODEL"]);
  }
  if (process.env.TRUST_PROXY_HOPS && !/^[0-3]$/.test(process.env.TRUST_PROXY_HOPS)) {
    throw new EnvError(["TRUST_PROXY_HOPS must be an integer from 0 to 3 matching the real proxy topology"]);
  }
}

/** พอร์ตที่เซิร์ฟเวอร์ฟัง — ไม่บังคับ มีค่าเริ่มต้น */
export function serverPort(): number {
  const raw = readValue("PORT");
  if (raw === undefined) return 4000;

  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new EnvError([`  - PORT — ต้องเป็นเลขพอร์ต 1-65535 แต่ได้ "${raw}"`]);
  }

  return port;
}
