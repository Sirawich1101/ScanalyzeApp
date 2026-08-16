/**
 * กันเรื่องภาษาไปทำลายการจับคู่สารก่อภูมิแพ้
 *
 * 🔴 ความเสี่ยงที่เทสต์นี้กันไว้
 * ตอนนี้แอปสลับภาษาไทย/อังกฤษได้ ปุ่มสารก่อภูมิแพ้จึงแสดงคนละข้อความตามภาษาที่เลือก
 * ถ้าใครเผลอเอา "ข้อความที่แสดง" ไปเก็บแทน "ชื่อ canonical ภาษาไทย"
 * ผู้ใช้ที่เลือกภาษาอังกฤษจะไม่ได้รับการเตือนเลย เพราะ matchUserAllergens
 * เทียบข้อความตรงๆ กับชื่อไทยที่ backend คืนมา
 *
 * เคยเกิดมาแล้วครั้งหนึ่งตอนที่ frontend เก็บ "Milk" — เทสต์นี้กันไม่ให้ย้อนกลับไปอีก
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { matchUserAllergens } from "../src/lib/auth";

const FRONTEND_ALLERGENS = path.join(__dirname, "..", "..", "frontend", "lib", "allergens.ts");
const HEALTH_CONCERNS = path.join(__dirname, "..", "..", "frontend", "app", "health-concerns.tsx");

function source(file: string): string {
  return readFileSync(file, "utf8");
}

test("ชื่อที่เก็บลง storage ต้องมาจาก toCanonicalAllergens ไม่ใช่ข้อความที่แสดงบนจอ", () => {
  const screen = source(HEALTH_CONCERNS);

  // ต้องเก็บผ่านฟังก์ชันแปลง canonical เท่านั้น
  assert.match(
    screen,
    /allergens:\s*toCanonicalAllergens\(/,
    "หน้า health-concerns ต้องเก็บ allergens ผ่าน toCanonicalAllergens()"
  );

  // ห้ามเก็บ labelEn/labelTh ลง storage ตรงๆ
  assert.doesNotMatch(
    screen,
    /allergens:\s*[^,\n]*label(En|Th)/,
    "ห้ามเอาข้อความที่แสดงบนจอไปเก็บเป็นชื่อสารก่อภูมิแพ้"
  );
});

test("ตาราง canonical → อังกฤษ ครอบคลุมครบทั้ง 14 ชนิด", () => {
  const src = source(FRONTEND_ALLERGENS);

  const canonical = [
    ...src.slice(src.indexOf("export const CANONICAL_ALLERGENS = ["))
      .slice(0, src.slice(src.indexOf("export const CANONICAL_ALLERGENS = [")).indexOf("] as const;"))
      .matchAll(/"([^"]+)"/g),
  ].map((m) => m[1]);

  const mapBlock = src.slice(
    src.indexOf("const CANONICAL_EN: Record<CanonicalAllergen, string> = {"),
    src.indexOf("export function displayAllergen")
  );

  assert.equal(canonical.length, 14, "CANONICAL_ALLERGENS ควรมี 14 ชนิด");

  const missing = canonical.filter((name) => !mapBlock.includes(name));
  assert.deepEqual(missing, [], `ยังไม่มีคำแปลอังกฤษของ: ${missing.join(", ")}`);
});

test("ไม่ว่าผู้ใช้เลือกภาษาไหน การจับคู่ต้องได้ผลเหมือนกัน", () => {
  // จำลองสิ่งที่เก็บจริงเมื่อผู้ใช้กดปุ่ม Milk (หรือ "นม") — ค่าเดียวกันทั้งสองภาษา
  const stored = ["นม", "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)", "หอย"];
  const product = ["นม", "กลูเตน"];

  assert.deepEqual(matchUserAllergens(product, stored), ["นม"]);
});

test("ถ้าเผลอเก็บชื่ออังกฤษ การจับคู่จะพัง — ยืนยันว่าความเสี่ยงนี้มีจริง", () => {
  const storedWrong = ["Milk", "Shellfish"];
  const product = ["นม", "กลูเตน"];

  assert.deepEqual(
    matchUserAllergens(product, storedWrong),
    [],
    "ยืนยันว่าเก็บชื่ออังกฤษแล้วจับคู่ไม่เจอจริง — จึงต้องเก็บ canonical เสมอ"
  );
});
