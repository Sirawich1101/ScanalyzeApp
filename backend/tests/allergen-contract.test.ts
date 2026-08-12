/**
 * กันชื่อสารก่อภูมิแพ้สองฝั่งหลุดจากกัน
 *
 * 🔴 ทำไมเทสต์นี้ถึงสำคัญกว่าที่เห็น
 * matchUserAllergens() เทียบ "ข้อความตรงๆ" (trim + toLowerCase) ไม่ได้เข้าใจความหมาย
 * และ backend คืนชื่อสารก่อภูมิแพ้เป็นภาษาไทยเสมอ
 * ถ้า frontend เก็บชื่อคนละแบบ (เช่นเก็บ "Milk" ขณะที่สินค้ามี "นม")
 * การจับคู่จะล้มเหลว "เงียบๆ" — ไม่มี error ไม่มีอะไรฟ้อง
 * ผู้ใช้ที่ตั้งค่าว่าแพ้นมไว้จะไม่ได้รับการเตือนเลยสักครั้ง
 *
 * เคยเกิดขึ้นจริงมาแล้ว เทสต์นี้จึงกันไม่ให้เกิดซ้ำ
 *
 * อ่านไฟล์เป็นข้อความแทนการ import เพราะ frontend เป็นคนละ package
 * (คนละ tsconfig คนละ node_modules) — การอ่านข้อความไม่ต้องพึ่ง build ของอีกฝั่ง
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const BACKEND_ALLERGENS = path.join(__dirname, "..", "src", "lib", "allergens.ts");
const FRONTEND_ALLERGENS = path.join(__dirname, "..", "..", "frontend", "lib", "allergens.ts");

/** ตัดเอาเนื้อในระหว่าง marker สองตัว */
function sliceBetween(source: string, start: string, end: string, label: string): string {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `หา "${start}" ใน ${label} ไม่เจอ — โครงสร้างไฟล์เปลี่ยนไป ต้องแก้เทสต์นี้ด้วย`);

  const to = source.indexOf(end, from + start.length);
  assert.notEqual(to, -1, `หา "${end}" ใน ${label} ไม่เจอ — โครงสร้างไฟล์เปลี่ยนไป ต้องแก้เทสต์นี้ด้วย`);

  return source.slice(from + start.length, to);
}

/** ชื่อไทยทั้งหมดที่ backend ใช้ (ค่าฝั่งขวาของ ALLERGEN_TH) */
function backendNames(): string[] {
  const block = sliceBetween(
    readFileSync(BACKEND_ALLERGENS, "utf8"),
    "const ALLERGEN_TH: Record<string, string> = {",
    "\n};",
    "backend/src/lib/allergens.ts"
  );

  return [...block.matchAll(/:\s*"([^"]+)"/g)].map((m) => m[1]);
}

/** ชื่อใน CANONICAL_ALLERGENS ของ frontend */
function frontendCanonical(): string[] {
  const block = sliceBetween(
    readFileSync(FRONTEND_ALLERGENS, "utf8"),
    "export const CANONICAL_ALLERGENS = [",
    "] as const;",
    "frontend/lib/allergens.ts"
  );

  return [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** ชื่อที่ปุ่มบนหน้าจอ frontend อ้างถึงจริง (ฟิลด์ canonical ของแต่ละตัวเลือก) */
function frontendOptionNames(): string[] {
  const source = readFileSync(FRONTEND_ALLERGENS, "utf8");

  return [...source.matchAll(/canonical:\s*\[([^\]]*)\]/g)].flatMap((m) =>
    [...m[1].matchAll(/"([^"]+)"/g)].map((s) => s[1])
  );
}

test("CANONICAL_ALLERGENS ของ frontend ตรงกับ backend ครบทุกชื่อ", () => {
  const backend = backendNames();
  const frontend = frontendCanonical();

  assert.ok(backend.length > 0, "อ่านชื่อจาก backend ไม่ได้เลย");
  assert.deepEqual(
    [...frontend].sort(),
    [...backend].sort(),
    "รายชื่อสองฝั่งไม่ตรงกัน — แก้ฝั่งใดฝั่งหนึ่งแล้วลืมอีกฝั่ง"
  );
});

test("ทุกชื่อที่ปุ่มบนหน้าจออ้างถึง ต้องมีอยู่จริงใน backend", () => {
  const backend = new Set(backendNames());
  const missing = frontendOptionNames().filter((name) => !backend.has(name));

  assert.deepEqual(
    missing,
    [],
    `ALLERGEN_OPTIONS อ้างชื่อที่ backend ไม่รู้จัก: ${missing.join(", ")} → ผู้ใช้จะไม่ได้รับการเตือน`
  );
});

test("ปุ่ม Shellfish ต้องครอบทั้งกุ้ง/ปู และหอย", () => {
  // ปุ่มเดียวบนหน้าจอตรงกับสารก่อภูมิแพ้ 2 ชนิดของ backend
  // ถ้าใครแก้เป็นจับคู่แบบ 1:1 ชนิด "หอย" จะหายไปเงียบๆ
  const names = frontendOptionNames();

  assert.ok(names.includes("สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)"), "ขาดชนิดกุ้ง/ปู");
  assert.ok(names.includes("หอย"), "ขาดชนิดหอย — ปุ่ม Shellfish ต้องครอบ 2 ชนิด");
});

test("ไม่มีชื่อซ้ำในรายการทั้งสองฝั่ง", () => {
  // ชื่อซ้ำแปลว่ามีคนเพิ่มชนิดใหม่โดยพิมพ์ทับของเดิม
  // ฝั่ง backend เป็น object key จะทับกันเงียบๆ ยิ่งมองไม่เห็น
  const backend = backendNames();
  const frontend = frontendCanonical();

  assert.equal(new Set(backend).size, backend.length, "backend มีชื่อไทยซ้ำ");
  assert.equal(new Set(frontend).size, frontend.length, "frontend มีชื่อซ้ำใน CANONICAL_ALLERGENS");
});
