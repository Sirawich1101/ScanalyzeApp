import assert from "node:assert/strict";
import { test } from "node:test";

import { fallbackName, firstBrandAlias, splitIngredientsText } from "../src/services/productLookup";

/**
 * ทดสอบ fallbackName() ตรงๆ — ฟังก์ชัน pure ล้วนๆ ไม่แตะ Supabase/fetch เลย จึงไม่ต้อง mock
 * อะไรทั้งสิ้น (searchSupabase/searchOpenFoodFacts ที่เรียกฟังก์ชันนี้ถูก mock ทั้งก้อนอยู่แล้วใน
 * scan.route.test.ts — ที่นั่นทดสอบว่า route ใช้ผลลัพธ์ถูก ไม่ใช่ทดสอบตรรกะ fallback นี้)
 *
 * เคสจริงที่ทำให้ต้องมีฟังก์ชันนี้: สินค้าน้ำดื่ม Nestlé ที่พบระหว่างทดสอบบนอุปกรณ์จริง —
 * OFF มี brand แต่ไม่มี name_th/name_en เลย เดิมจะได้ "ไม่ทราบชื่อสินค้า" ทั้งที่มีชื่อยี่ห้อจริงอยู่
 */
test("fallbackName: มี name_th → ใช้ name_th แม้จะมี name_en/brand ด้วยก็ตาม", () => {
  assert.equal(fallbackName("น้ำดื่มเนสท์เล่", "Nestlé Water", "Nestlé", "550ml"), "น้ำดื่มเนสท์เล่");
});

test("fallbackName: ไม่มี name_th แต่มี name_en → ใช้ name_en", () => {
  assert.equal(fallbackName(null, "Nestlé Water", "Nestlé", "550ml"), "Nestlé Water");
});

test("fallbackName: ไม่มีทั้ง name_th/name_en แต่มี brand+quantity → รวมกันเป็นชื่อ", () => {
  assert.equal(fallbackName(null, null, "Nestlé", "550ml"), "Nestlé 550ml");
});

test("fallbackName: มีแค่ brand ไม่มี quantity → ใช้ brand เดี่ยวๆ ไม่ต่อคำว่าง", () => {
  assert.equal(fallbackName(null, null, "Nestlé, เนสเล่", null), "Nestlé, เนสเล่");
});

test("fallbackName: ไม่มีข้อมูลอะไรเลยจริงๆ → ข้อความ fallback ตายตัว", () => {
  assert.equal(fallbackName(null, null, null, null), "ไม่ทราบชื่อสินค้า");
});

test("fallbackName: มี quantity แต่ไม่มี brand → ห้ามโผล่ quantity เดี่ยวๆ (ไม่มีความหมายถ้าไม่มียี่ห้อ)", () => {
  assert.equal(fallbackName(null, null, null, "550ml"), "ไม่ทราบชื่อสินค้า");
});

/**
 * เคสจริงที่ทำให้ต้องมีฟังก์ชันนี้: brand ของ OFF เป็น "Nestlé, เนสเล่" (ชื่อเดียวกันคนละอักษร
 * ไม่ใช่ยี่ห้อสองยี่ห้อ) — ก่อนหน้านี้ทั้ง fallbackName และหน้าจอที่โชว์ brand ตรงๆ ใช้ค่านี้ทั้งก้อน
 */
test("firstBrandAlias: มีหลายชื่อคั่นด้วยจุลภาค → เอาตัวแรกเท่านั้น", () => {
  assert.equal(firstBrandAlias("Nestlé, เนสเล่"), "Nestlé");
});

test("firstBrandAlias: มีชื่อเดียว ไม่มีจุลภาค → คืนค่าเดิม (ตัด whitespace หัวท้ายให้)", () => {
  assert.equal(firstBrandAlias(" Ferrero "), "Ferrero");
});

test("firstBrandAlias: null หรือค่าว่าง → null", () => {
  assert.equal(firstBrandAlias(null), null);
  assert.equal(firstBrandAlias(""), null);
});

/**
 * ข้อความจริงจาก Open Food Facts บาร์โค้ด 8859473101316 (Sunshine Dairy, Lactose Free Milk Butter
 * Scotch — ดึงสดจาก world.openfoodfacts.org/api/v2/product/8859473101316.json) ไม่ใช่ synthetic —
 * นี่คือเคสจริงที่ทำให้ต้องมีฟังก์ชันนี้: .split(",") ตรงๆ ตัด "ผลิตจากโปรตีนนมเข้มข้น 9.1%,
 * นมผงเต็มมันเนย 5%, และเวย์โปรตีนเข้มข้น 1.1%)" กลางวงเล็บ เพราะจุลภาคข้างในถูกตัดไปด้วย
 */
const REAL_INGREDIENTS_TEXT_TH_8859473101316 =
  "ผลิตภัณฑ์นมปราศจากน้ำตาลแลคโตส (Lactose Free Milk Product) (ผลิตจากโปรตีนนมเข้มข้น 9.1%, " +
  "นมผงเต็มมันเนย 5%, และเวย์โปรตีนเข้มข้น 1.1%) (Milk Protein Concentrate 9.1%, Whole milk " +
  "powder 5%, and Whey Protein Concentrate 1.1%) 98.0%, เกลือ (Salt) 0.04%, สารทำให้คงตัว " +
  "stabilizer (INS 460(i), INS 466), วัตถุที่ให้ความหวานแทนน้ำตาล sweetener (มัลติทอล ไซรัป, " +
  "แอซีซัลเฟมโพแทสเซียม, อีริทริทอล, ซูคราโลส, สตีวิออลไกลโคไซด์), แต่งกลิ่นเลียนธรรมชาติและกลิ่นสังเคราะห์";

/** ⚠️ จบด้วย ")" เกินมาไม่มีคู่เปิด — วงเล็บไม่สมดุลจริงในข้อมูลของ OFF เอง ไม่ใช่ตัวอย่างที่แต่งขึ้น */
const REAL_INGREDIENTS_TEXT_EN_8859473101316 =
  "Lactose Free Milk Product (Milk Protein Concentrate 9.1%, Whole milk powder 5%, and Whey " +
  "Protein Concentrate 1.1%) 98.0%, Salt 0.04%, Stabilizer (INS 460(i), INS 466), Sweetener " +
  "(Maltitol syrup, Acesulfame potassium, Erythitol, Sucralose, Steviol Glycoside), Nature " +
  "identical and Artificial flavoring)";

test("splitIngredientsText: ข้อความจริง (TH) มีวงเล็บซ้อนและจุลภาคข้างในวงเล็บ ต้องไม่ตัดกลางวงเล็บ", () => {
  const result = splitIngredientsText(REAL_INGREDIENTS_TEXT_TH_8859473101316);
  assert.equal(result.length, 5);
  // ทุกชิ้นต้องมีวงเล็บที่เปิด-ปิดครบคู่ในตัวเอง (นับจำนวน "(" กับ ")" ต้องเท่ากันทุกชิ้น)
  for (const chunk of result) {
    const opens = (chunk.match(/\(/g) ?? []).length;
    const closes = (chunk.match(/\)/g) ?? []).length;
    assert.equal(opens, closes, `วงเล็บไม่ครบคู่ใน: ${chunk}`);
  }
  assert.match(result[0], /^ผลิตภัณฑ์นมปราศจากน้ำตาลแลคโตส/);
  assert.match(result[0], /เวย์โปรตีนเข้มข้น 1\.1%\)/); // จุลภาคในวงเล็บไม่ถูกตัด
  assert.equal(result[4], "แต่งกลิ่นเลียนธรรมชาติและกลิ่นสังเคราะห์");
});

test("splitIngredientsText: ข้อความจริง (EN) มีวงเล็บไม่สมดุล (')' เกินมาไม่มีคู่เปิด) ต้อง clamp depth ไม่ติดลบ", () => {
  const result = splitIngredientsText(REAL_INGREDIENTS_TEXT_EN_8859473101316);
  assert.equal(result.length, 5);
  assert.equal(result[0], "Lactose Free Milk Product (Milk Protein Concentrate 9.1%, Whole milk powder 5%, and Whey Protein Concentrate 1.1%) 98.0%");
  assert.equal(result[1], "Salt 0.04%");
  assert.equal(result[2], "Stabilizer (INS 460(i), INS 466)");
  assert.equal(result[3], "Sweetener (Maltitol syrup, Acesulfame potassium, Erythitol, Sucralose, Steviol Glycoside)");
  // ")" เกินมาไม่มีคู่เปิด — เก็บไว้ตามต้นฉบับ ไม่ใช่หน้าที่ของ splitter ที่จะไปแก้ไขข้อมูลดิบ
  assert.equal(result[4], "Nature identical and Artificial flavoring)");
});

test("splitIngredientsText: ข้อความธรรมดาไม่มีวงเล็บ ยังตัดด้วยจุลภาคตามปกติ", () => {
  assert.deepEqual(splitIngredientsText("น้ำนมโค 100%, น้ำตาล, เกลือ"), ["น้ำนมโค 100%", "น้ำตาล", "เกลือ"]);
});

test("splitIngredientsText: string ว่าง → []", () => {
  assert.deepEqual(splitIngredientsText(""), []);
});
