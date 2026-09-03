import assert from "node:assert/strict";
import { test } from "node:test";

import { buildMealLogResponse, parseDateParam, todayInBangkok } from "../src/services/mealLogSummary";

test("parseDateParam: รูปแบบผิด (ไม่ใช่ YYYY-MM-DD) ต้องได้ null", () => {
  assert.equal(parseDateParam("28-08-2026"), null);
  assert.equal(parseDateParam("2026/08/28"), null);
  assert.equal(parseDateParam("not-a-date"), null);
  assert.equal(parseDateParam(""), null);
});

test("parseDateParam: วันที่ไม่มีจริงในปฏิทิน (เช่น 30 กุมภาพันธ์) ต้องได้ null ไม่ใช่ normalize ข้ามเดือนไปเงียบๆ", () => {
  assert.equal(parseDateParam("2024-02-30"), null);
  assert.equal(parseDateParam("2026-13-01"), null);
  assert.equal(parseDateParam("2026-00-15"), null);
});

test("parseDateParam: เที่ยงคืนตามเวลาไทยของวันที่ระบุ ต้องตรงกับ 17:00 UTC ของวันก่อนหน้า (UTC+7)", () => {
  const range = parseDateParam("2026-08-28");
  assert.ok(range);
  assert.equal(range!.startUTC.toISOString(), "2026-08-27T17:00:00.000Z");
  assert.equal(range!.endUTC.toISOString(), "2026-08-28T17:00:00.000Z");
});

test("todayInBangkok: คืนรูปแบบ YYYY-MM-DD เสมอ", () => {
  assert.match(todayInBangkok(), /^\d{4}-\d{2}-\d{2}$/);
});

test("buildMealLogResponse: ไม่มีเอนทรีเลย ต้องได้ summary เป็น null ทั้งหมด (0/0 หาค่าไม่ได้จริง) ไม่ใช่ NaN และไม่ใช่ 0 ที่แปลว่า 'วัดแล้วได้ศูนย์'", () => {
  const result = buildMealLogResponse("2026-08-28", []);

  assert.deepEqual(result.entries, []);
  assert.equal(result.summary.cal, null);
  assert.equal(result.summary.protein, null);
  assert.equal(result.summary.carbs, null);
  assert.equal(result.summary.fat, null);
  assert.equal(result.summary.fiber, null);
  assert.equal(result.summary.upfPercent, null);
});

test("buildMealLogResponse: คูณค่า nutriments ต่อ 100g ด้วย portions แล้วรวมยอด", () => {
  const result = buildMealLogResponse("2026-08-28", [
    {
      id: "e1",
      barcode: "111",
      portions: 2,
      meal_type: "breakfast",
      logged_at: "2026-08-28T02:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: {
        name_en: "Test Product",
        name_th: null,
        brand: null,
        quantity: null,
        nova_group: 3,
        nutriscore_grade: "c",
        nutriments: {
          "energy-kcal_100g": 100,
          proteins_100g: 10,
          carbohydrates_100g: 20,
          fat_100g: 5,
          fiber_100g: 3,
        },
      },
    },
  ]);

  assert.equal(result.entries[0].cal, 200);
  assert.equal(result.entries[0].protein, 20);
  assert.equal(result.entries[0].carbs, 40);
  assert.equal(result.entries[0].fat, 10);
  assert.equal(result.entries[0].fiber, 6);
  assert.equal(result.summary.cal, 200);
  assert.equal(result.summary.fiber, 6);
  assert.equal(result.summary.upfPercent, 0); // NOVA 3 ไม่ใช่ 4
});

test("buildMealLogResponse: ไม่มี nutriments (products เป็น null ทั้งก้อน หรือ nutriments เป็น null) ต้องได้ null ไม่ใช่ NaN และไม่ถูกนับเข้ายอดรวม", () => {
  const result = buildMealLogResponse("2026-08-28", [
    {
      id: "e1",
      barcode: "111",
      portions: 1,
      meal_type: null,
      logged_at: "2026-08-28T02:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: {
        name_en: null,
        name_th: "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)",
        brand: null,
        quantity: null,
        nova_group: 4,
        nutriscore_grade: null,
        nutriments: null,
      },
    },
    {
      id: "e2",
      barcode: null,
      portions: 1,
      meal_type: null,
      logged_at: "2026-08-28T03:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: null,
    },
  ]);

  assert.equal(result.entries[0].cal, null);
  assert.equal(result.entries[0].fiber, null);
  assert.equal(result.entries[1].product, null);
  assert.equal(result.entries[1].nova, null);
  // ไม่มีเอนทรีไหนมี nutriments เลยสักตัว (qualifying count เป็น 0) → null ไม่ใช่ 0 ที่แปลว่า
  // "รวมแล้วได้ศูนย์จริง" — ต่างจาก upfPercent ด้านล่างที่นับจาก nova_group ซึ่ง e1 มีอยู่จริง
  assert.equal(result.summary.cal, null);
  // e1 เป็น NOVA 4, e2 ไม่มีสินค้าเลยจึง nova เป็น null (ไม่นับเป็น NOVA 4) → 1 ใน 2 = 50%
  assert.equal(result.summary.upfPercent, 50);
});

test("buildMealLogResponse: ชื่อสินค้าใช้ name_th ก่อน name_en เสมอ (ตาม pattern เดียวกับ productLookup.ts)", () => {
  const result = buildMealLogResponse("2026-08-28", [
    {
      id: "e1",
      barcode: "111",
      portions: 1,
      meal_type: null,
      logged_at: "2026-08-28T02:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: {
        name_en: "English Name",
        name_th: "ชื่อไทย",
        brand: null,
        quantity: null,
        nova_group: 1,
        nutriscore_grade: null,
        nutriments: null,
      },
    },
  ]);

  assert.equal(result.entries[0].product, "ชื่อไทย");
});

test("buildMealLogResponse: ไม่มี name_th/name_en เลยแต่มี brand → ใช้ fallbackName ตกไปที่ brand เดียวกับ productLookup.ts (แก้บั๊กที่จอ Product Analysis กับจอ Meal Log เคยโชว์ชื่อสินค้าเดียวกันไม่ตรงกัน)", () => {
  const result = buildMealLogResponse("2026-08-28", [
    {
      id: "e1",
      barcode: "8850124003829",
      portions: 1,
      meal_type: null,
      logged_at: "2026-08-28T02:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: {
        name_en: null,
        name_th: null,
        brand: "Nestlé, เนสเล่",
        quantity: null,
        nova_group: 1,
        nutriscore_grade: "a",
        nutriments: null,
      },
    },
  ]);

  // product: firstBrandAlias ตัดเหลือตัวแรกก่อนเข้า fallbackName (name เป็นค่าคงที่ต่อ response
  // ไม่จำเป็นต้องรู้ภาษา) — แต่ brand ที่ส่งกลับต้องเป็นค่าดิบทั้งก้อน ไม่ตัดทิ้ง ให้ frontend เลือก
  // ชื่อที่ตรงภาษาปัจจุบันเอง ณ เวลา render (เปลี่ยนภาษาแล้วไม่ต้อง fetch ใหม่ถึงจะเห็นชื่ออีกแบบ)
  assert.equal(result.entries[0].product, "Nestlé");
  assert.equal(result.entries[0].brand, "Nestlé, เนสเล่");
});

test("buildMealLogResponse: nutrition_basis='package' คูณด้วย basis_quantity/100 ไม่ใช่ 100 กรัมตรงๆ (บาร์โค้ดจริง 8859473101316 — โปรตีน 33g/ขวด 340 มล. ไม่ใช่ 9.7g)", () => {
  const result = buildMealLogResponse("2026-09-04", [
    {
      id: "e1",
      barcode: "8859473101316",
      portions: 1,
      meal_type: "breakfast",
      logged_at: "2026-09-04T02:00:00.000Z",
      nutrition_basis: "package",
      basis_quantity: 340,
      basis_quantity_unit: "ml",
      products: {
        name_en: "Lactose Free Milk Butter Scotch",
        name_th: null,
        brand: "Sunshine Dairy",
        quantity: "340 mL",
        nova_group: 4,
        nutriscore_grade: "c",
        nutriments: {
          "energy-kcal_100g": 73.5294117647059,
          proteins_100g: 9.70588235294118,
          carbohydrates_100g: 5.58823529411765,
          fat_100g: 1.47058823529412,
        },
      },
    },
  ]);

  // 9.70588... * (340/100) = 33.0 พอดี (ค่าจริงบนฉลากขวด) ไม่ใช่ 9.7 ที่ portions*1 เดิมจะให้
  assert.equal(Math.round(result.entries[0].protein! * 10) / 10, 33);
  assert.equal(Math.round(result.entries[0].cal!), 250);
  assert.equal(result.entries[0].nutritionBasis, "package");
  assert.equal(result.entries[0].basisQuantity, 340);
  assert.equal(result.entries[0].basisQuantityUnit, "ml");
  assert.equal(result.summary.basis, "package");
});

test("buildMealLogResponse: summary.basis เป็น 'mixed' เมื่อวันเดียวกันมีทั้งเอนทรีเก่า (per_100g) และใหม่ (package) ปนกัน — ต้องไม่เลือกพูดฐานใดฐานหนึ่งเฉยๆ", () => {
  const result = buildMealLogResponse("2026-09-04", [
    {
      id: "e1",
      barcode: "111",
      portions: 1,
      meal_type: null,
      logged_at: "2026-09-04T02:00:00.000Z",
      nutrition_basis: "per_100g",
      basis_quantity: null,
      basis_quantity_unit: null,
      products: null,
    },
    {
      id: "e2",
      barcode: "222",
      portions: 1,
      meal_type: null,
      logged_at: "2026-09-04T03:00:00.000Z",
      nutrition_basis: "package",
      basis_quantity: 340,
      basis_quantity_unit: "ml",
      products: null,
    },
  ]);

  assert.equal(result.summary.basis, "mixed");
});

test("buildMealLogResponse: summary.basis เป็น null เมื่อไม่มีเอนทรีเลยในวันนั้น", () => {
  const result = buildMealLogResponse("2026-09-04", []);
  assert.equal(result.summary.basis, null);
});
