import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeEmbeddedProduct } from "../src/services/mealLogStore";

/**
 * ไม่มีการทดสอบ PostgREST embed จริงในเซสชันนี้ (ไม่มี service-role key ที่ต่อ Supabase จริงได้)
 * จึงไม่รู้แน่ชัดว่า `products(...)` embed คืน object เดี่ยวหรือ array 1 ตัว สำหรับความสัมพันธ์
 * many-to-one แบบนี้ (meal_log_entries.barcode -> products.barcode) — เทสต์นี้อย่างน้อยยืนยันว่า
 * normalizeEmbeddedProduct รองรับได้ทั้งสองแบบ ไม่ใช่พังเงียบๆ ถ้าเดารูปแบบผิด
 */
test("normalizeEmbeddedProduct: รับ object เดี่ยวได้ตรงๆ", () => {
  const product = { name_en: "Test", name_th: null, brand: null, nova_group: 1, nutriscore_grade: "a", nutriments: null };
  assert.deepEqual(normalizeEmbeddedProduct(product), product);
});

test("normalizeEmbeddedProduct: รับ array 1 ตัว ต้องดึงตัวแรกออกมา", () => {
  const product = { name_en: "Test", name_th: null, brand: null, nova_group: 1, nutriscore_grade: "a", nutriments: null };
  assert.deepEqual(normalizeEmbeddedProduct([product]), product);
});

test("normalizeEmbeddedProduct: array ว่าง หรือ null/undefined ต้องได้ null ไม่ใช่ throw", () => {
  assert.equal(normalizeEmbeddedProduct([]), null);
  assert.equal(normalizeEmbeddedProduct(null), null);
  assert.equal(normalizeEmbeddedProduct(undefined), null);
});
