import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { EnvError, requireEnv, serverPort } from "../src/config/env";

const saved = { ...process.env };

afterEach(() => {
  // คืนค่า env เดิมทุกครั้ง ไม่งั้นเทสต์ตัวหนึ่งจะไปกวนอีกตัว
  process.env = { ...saved };
});

test("อ่านค่าที่มีครบได้ปกติ", () => {
  process.env.THING_A = "a";
  process.env.THING_B = "b";

  assert.deepEqual(requireEnv(["THING_A", "THING_B"]), { THING_A: "a", THING_B: "b" });
});

test("ตัดช่องว่างหัวท้ายให้", () => {
  process.env.THING_A = "  ค่าจริง  ";

  assert.equal(requireEnv(["THING_A"]).THING_A, "ค่าจริง");
});

test("ค่าว่างหรือช่องว่างล้วน ถือว่าไม่ได้ตั้ง", () => {
  // เคสจริง: ก๊อป .env.example มาแล้วลืมเติมค่าหลังเครื่องหมาย =
  process.env.THING_A = "";
  process.env.THING_B = "   ";

  assert.throws(() => requireEnv(["THING_A"]), EnvError);
  assert.throws(() => requireEnv(["THING_B"]), EnvError);
});

test("ขาดหลายตัว ต้องบอกครบในครั้งเดียว ไม่ใช่ทีละตัว", () => {
  delete process.env.THING_A;
  delete process.env.THING_B;
  delete process.env.THING_C;

  try {
    requireEnv(["THING_A", "THING_B", "THING_C"]);
    assert.fail("ควร throw");
  } catch (err) {
    assert.ok(err instanceof EnvError);
    assert.equal(err.problems.length, 3);
    assert.match(err.message, /THING_A/);
    assert.match(err.message, /THING_B/);
    assert.match(err.message, /THING_C/);
  }
});

test("ข้อความ error บอกวิธีแก้ ไม่ใช่แค่บอกว่าผิด", () => {
  delete process.env.GEMINI_API_KEY;

  try {
    requireEnv(["GEMINI_API_KEY"]);
    assert.fail("ควร throw");
  } catch (err) {
    assert.ok(err instanceof EnvError);
    assert.match(err.message, /Google AI Studio/);
    assert.match(err.message, /cp \.env\.example \.env/);
  }
});

test("SUPABASE_URL ที่ไม่ใช่ URL เต็ม ต้องถูกจับได้", () => {
  // มีค่าแต่ผิดรูปแบบ อันตรายกว่าไม่มีค่า เพราะ error ที่ได้จะชี้ไปผิดที่
  // (เดิมจะไปโผล่เป็น stack trace จาก supabase-js แทน)
  process.env.SUPABASE_URL = "abcdefg";

  assert.throws(() => requireEnv(["SUPABASE_URL"]), /https:\/\//);
});

test("SUPABASE_URL ที่ถูกต้องต้องผ่าน", () => {
  process.env.SUPABASE_URL = "https://ytpaxuguulttpromgmoa.supabase.co";

  assert.equal(
    requireEnv(["SUPABASE_URL"]).SUPABASE_URL,
    "https://ytpaxuguulttpromgmoa.supabase.co"
  );
});

test("http:// ใช้ได้เฉพาะ localhost — Supabase local stack ต้องพัฒนาต่อได้", () => {
  // `supabase start` เสิร์ฟที่ http://127.0.0.1:54321
  // ถ้าบังคับ https ทั้งหมด จะพัฒนาแบบ local ไม่ได้เลย
  for (const local of ["http://localhost:54321", "http://127.0.0.1:54321", "http://localhost"]) {
    process.env.SUPABASE_URL = local;
    assert.equal(requireEnv(["SUPABASE_URL"]).SUPABASE_URL, local);
  }

  // แต่ http:// ไปเครื่องอื่นยังต้องถูกปฏิเสธ — service_role key ห้ามวิ่งผ่านเน็ตแบบไม่เข้ารหัส
  process.env.SUPABASE_URL = "http://ytpaxuguulttpromgmoa.supabase.co";
  assert.throws(() => requireEnv(["SUPABASE_URL"]), EnvError);
});

test("เอา publishable key มาใส่ช่อง service_role ต้องถูกจับได้", () => {
  // สลับ key กันเป็นเรื่องที่เกิดง่ายมาก และ error ที่ได้ตามปกติคือ permission denied
  // ซึ่งไม่มีอะไรบอกเลยว่าต้นเหตุคือใส่ key ผิดตัว
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_publishable_NJBLCfZMF-SsYAb2Ig3Ovw";

  assert.throws(() => requireEnv(["SUPABASE_SERVICE_ROLE_KEY"]), /service_role/);
});

test("PORT ไม่ตั้งค่า ใช้ 4000", () => {
  delete process.env.PORT;

  assert.equal(serverPort(), 4000);
});

test("PORT ที่ตั้งค่าถูกต้อง", () => {
  process.env.PORT = "8080";

  assert.equal(serverPort(), 8080);
});

test("PORT ที่ใช้ไม่ได้ ต้อง throw ตั้งแต่ตอน start", () => {
  for (const bad of ["abc", "0", "99999", "-1", "80.5"]) {
    process.env.PORT = bad;
    assert.throws(() => serverPort(), EnvError, `PORT="${bad}" ควรถูกปฏิเสธ`);
  }
});
