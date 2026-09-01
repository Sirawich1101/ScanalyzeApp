import assert from "node:assert/strict";
import { test } from "node:test";

import { fallbackName, firstBrandAlias } from "../src/services/productLookup";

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
