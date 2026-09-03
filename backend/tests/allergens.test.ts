import assert from "node:assert/strict";
import { test } from "node:test";

import { diffAllergenLists, isCanonicalAllergen, normalizeAllergenTags } from "../src/lib/allergens";

test("แปลง tag ของ Open Food Facts เป็นชื่อไทย", () => {
  assert.deepEqual(normalizeAllergenTags(["en:milk"]), ["นม"]);
  assert.deepEqual(normalizeAllergenTags(["en:gluten", "en:soybeans"]), ["กลูเตน", "ถั่วเหลือง"]);
});

test("ตัด prefix ภาษาอื่นออกด้วย ไม่ใช่แค่ en:", () => {
  // Open Food Facts คืน tag เป็นภาษาของ locale ที่ขอ ไม่ได้เป็น en: เสมอ
  assert.deepEqual(normalizeAllergenTags(["fr:milk"]), ["นม"]);
  assert.deepEqual(normalizeAllergenTags(["th:peanuts"]), ["ถั่วลิสง"]);
});

test("สารที่ไม่รู้จักต้องอ่านออก ไม่ใช่ทิ้งหรือคืน slug ดิบ", () => {
  // ถ้า Open Food Facts เพิ่มชนิดใหม่ที่เรายังไม่ได้แปล ต้องไม่หายไปเฉยๆ
  // เพราะการทิ้งข้อมูลสารก่อภูมิแพ้อันตรายกว่าการแสดงคำที่ยังไม่ได้แปล
  assert.deepEqual(normalizeAllergenTags(["en:some-new-allergen"]), ["some new allergen"]);
});

test("ค่าที่ไม่ใช่ array ต้องได้ [] ไม่ใช่ throw", () => {
  // สินค้าที่ไม่มีฟิลด์ allergens_tags เลยเป็นเรื่องปกติมากสำหรับสินค้าไทย
  // (วัดจริงแล้วมีแค่ ~25% ที่มีฟิลด์นี้ — ดู docs/PROJECT_STATE.md)
  assert.deepEqual(normalizeAllergenTags(undefined), []);
  assert.deepEqual(normalizeAllergenTags(null), []);
  assert.deepEqual(normalizeAllergenTags("en:milk"), []);
  assert.deepEqual(normalizeAllergenTags([]), []);
});

test("ครอบคลุมสารก่อภูมิแพ้หลักครบทั้ง 14 ชนิด", () => {
  const tags = [
    "en:gluten", "en:milk", "en:eggs", "en:nuts", "en:peanuts", "en:soybeans", "en:fish",
    "en:crustaceans", "en:molluscs", "en:sesame-seeds", "en:sulphur-dioxide-and-sulphites",
    "en:celery", "en:mustard", "en:lupin",
  ];
  const result = normalizeAllergenTags(tags);

  assert.equal(result.length, 14);
  // ถ้ามีตัวไหนแปลไม่ออก มันจะหลุดมาเป็นข้อความมีขีดกลางหรือภาษาอังกฤษ
  const untranslated = result.filter((name) => /[a-z-]/i.test(name));
  assert.deepEqual(untranslated, [], `ยังแปลไม่ครบ: ${untranslated.join(", ")}`);
});

test("isCanonicalAllergen: รับชื่อไทยที่ถูกต้องตามทั้ง 14 ชนิด", () => {
  assert.equal(isCanonicalAllergen("นม"), true);
  assert.equal(isCanonicalAllergen("สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)"), true);
});

test("isCanonicalAllergen: ปฏิเสธชื่ออังกฤษ/พิมพ์ผิด — จุดตรวจที่ PUT /api/me/allergens พึ่งพา", () => {
  // เคสจริงที่เคยเกิด: frontend เก็บ "Milk" แทน "นม" แล้ว matching ล้มเหลวเงียบๆ
  // (ดู docs/DECISION_user_allergens.md) — ด่านนี้ต้องจับได้ตั้งแต่ก่อนเขียนลงตาราง
  assert.equal(isCanonicalAllergen("Milk"), false);
  assert.equal(isCanonicalAllergen("milk"), false);
  assert.equal(isCanonicalAllergen(""), false);
});

test("diffAllergenLists: ไม่มีอะไรเปลี่ยน ต้องไม่ลบหรือเพิ่มอะไรเลย", () => {
  const { toRemove, toAdd } = diffAllergenLists(["นม", "กลูเตน"], ["นม", "กลูเตน"]);
  assert.deepEqual(toRemove, []);
  assert.deepEqual(toAdd, []);
});

test("diffAllergenLists: เพิ่มใหม่อย่างเดียว ของเดิมต้องไม่ถูกแตะ (ไม่มีช่วงที่รายการว่างเปล่า)", () => {
  const { toRemove, toAdd } = diffAllergenLists(["นม"], ["นม", "กลูเตน"]);
  assert.deepEqual(toRemove, []);
  assert.deepEqual(toAdd, ["กลูเตน"]);
});

test("diffAllergenLists: ลบออกอย่างเดียว", () => {
  const { toRemove, toAdd } = diffAllergenLists(["นม", "กลูเตน"], ["นม"]);
  assert.deepEqual(toRemove, ["กลูเตน"]);
  assert.deepEqual(toAdd, []);
});

test("diffAllergenLists: แทนที่ทั้งชุดด้วยรายการใหม่ทั้งหมด", () => {
  const { toRemove, toAdd } = diffAllergenLists(["นม"], ["ไข่", "ปลา"]);
  assert.deepEqual(toRemove, ["นม"]);
  assert.deepEqual(toAdd, ["ไข่", "ปลา"]);
});

test("diffAllergenLists: ล้างทั้งหมด (incoming เป็น [])", () => {
  const { toRemove, toAdd } = diffAllergenLists(["นม", "กลูเตน"], []);
  assert.deepEqual(toRemove, ["นม", "กลูเตน"]);
  assert.deepEqual(toAdd, []);
});
