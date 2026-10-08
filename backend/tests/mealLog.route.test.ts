import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";

import { mealLogRouter } from "../src/routes/mealLog";
import * as authLib from "../src/lib/auth";
import * as mealLogStore from "../src/services/mealLogStore";
import { todayInBangkok } from "../src/services/mealLogSummary";
import * as serving from "../src/services/servingOptions";
import * as lookup from "../src/services/productLookup";

test("missing scan catalog write is recovered before serving options are returned", async t => {
  let saved = false;
  t.mock.method(mealLogStore, "findProductByBarcode", async () => saved ? { barcode: "8859015707532", product_quantity: null, product_quantity_unit: null } : null);
  t.mock.method(lookup, "searchOpenFoodFacts", async () => ({ barcode: "8859015707532" } as any));
  t.mock.method(lookup, "saveToSupabase", async () => { saved = true; });
  t.mock.method(serving, "getServingOptions", async () => serving.buildServingOptions({ nutriments: { proteins_100g: 7 } }, "catalog"));
  await withServer(async base => {
    const response = await fetch(`${base}/api/meal-log/serving-options/8859015707532`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).per100Nutrients.proteins_100g, 7);
  });
});

test("measured food save succeeds without a serving size; retries do not duplicate a saved entry", async t => {
  const id = "81ea673e-61c8-4a4d-bd89-d93b5969b999";
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "findProductByBarcode", async () => ({ barcode: "8859015707532", product_quantity: null, product_quantity_unit: "g" }));
  t.mock.method(serving, "getServingOptions", async () => serving.buildServingOptions({ product_quantity_unit: "g", nutriments: { proteins_100g: 25 } }, "catalog"));
  let saved: any = null;
  t.mock.method(mealLogStore, "findMealLogRequest", async () => saved);
  const insert = t.mock.method(mealLogStore, "insertMealLogEntry", async (...args: any[]) => {
    assert.equal(args[4].basisQuantity, 85);
    assert.equal(args[4].nutritionSnapshot.proteins_100g, 25);
    assert.equal(args[5], id);
    saved = { id, barcode: args[1], portions: 1, meal_type: "snack", logged_at: "2026-10-08T10:00:00Z",
      nutrition_basis: "serving", basis_quantity: 85, basis_quantity_unit: "g" };
    return saved;
  });
  await withServer(async base => {
    const options = await (await fetch(`${base}/api/meal-log/serving-options/8859015707532`)).json();
    const send = (extra = {}) => fetch(`${base}/api/meal-log`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8859015707532", portions: 1, mealType: "snack", servingMode: "amount", amountQuantity: 85, amountUnit: "g", servingVersion: options.version, requestId: id, ...extra }) });
    assert.equal((await send({ mealType: "invalid" })).status, 400);
    assert.equal((await send({ amountUnit: "ml" })).status, 400);
    assert.equal((await send()).status, 201);
    assert.equal((await send()).status, 200);
    assert.equal(insert.mock.callCount(), 1);
    assert.equal((await send({ amountQuantity: 100 })).status, 409);
  });
});

test("serving options -> whole package save freezes reviewed nutrients; stale versions rejected", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "findProductByBarcode", async () => ({ barcode: "8859015707532", product_quantity: 33, product_quantity_unit: "g" }));
  const options = serving.buildServingOptions({ serving_size: "240 ml", serving_quantity: 240,
    product_quantity: 33, product_quantity_unit: "g", nutriments: { proteins_serving: 17, "energy-kcal_serving": 70 } }, "open_food_facts");
  t.mock.method(serving, "getServingOptions", async () => options);
  const insert = t.mock.method(mealLogStore, "insertMealLogEntry", async (...args: any[]) => {
    assert.equal(args[4].nutritionBasis, "package");
    assert.equal(args[4].basisQuantity, 480);
    assert.equal(args[4].nutritionSnapshot.proteins_100g * 4.8, 34);
    return { id: "test", barcode: args[1], portions: args[2], meal_type: "snack", logged_at: "2026-09-09T00:00:00Z" };
  });
  await withServer(async base => {
    const response = await fetch(`${base}/api/meal-log/serving-options/8859015707532`);
    const body = await response.json();
    assert.equal(body.packageQuantity, null);
    const send = (extra: object) => fetch(`${base}/api/meal-log`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8859015707532", portions: 1, servingMode: "package", packageQuantity: 480, servingVersion: body.version, ...extra }) });
    assert.equal((await send({ servingVersion: "stale" })).status, 409);
    assert.equal((await send({ portions: -1 })).status, 400);
    assert.equal(insert.mock.callCount(), 0);
    assert.equal((await send({})).status, 201);
    assert.equal(insert.mock.callCount(), 1);
  });
});

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", mealLogRouter);
  return app;
}

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const server = makeApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("หา port ของ server ทดสอบไม่เจอ");

  try {
    await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test("GET /api/meal-log: ไม่ได้ล็อกอิน ต้อง 401", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`);
    assert.equal(res.status, 401);
  });
});

test("GET /api/meal-log: date รูปแบบผิด ต้อง 400", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log?date=not-a-date`);
    const body = (await res.json()) as any;
    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_date");
  });
});

test("GET /api/meal-log: date เป็นวันที่ไม่มีจริง (2024-02-30) ต้อง 400", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log?date=2024-02-30`);
    assert.equal(res.status, 400);
  });
});

test("GET /api/meal-log: ไม่ส่ง date มา ต้อง default เป็นวันนี้ตามเวลาไทย", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "getMealLogEntriesForRange", async () => []);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.date, todayInBangkok());
  });
});

test("GET /api/meal-log: รวมยอด cal/protein/carbs/fat จาก nutriments คูณ portions และคำนวณ upfPercent", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "getMealLogEntriesForRange", async () => [
    {
      id: "entry-1",
      barcode: "3017620422003",
      portions: 2,
      meal_type: "breakfast",
      logged_at: "2026-08-28T02:00:00.000Z",
      products: {
        name_en: "Nutella",
        name_th: null,
        brand: "Ferrero",
        nova_group: 4,
        nutriscore_grade: "e",
        nutriments: {
          "energy-kcal_100g": 539,
          proteins_100g: 6.3,
          carbohydrates_100g: 57.5,
          fat_100g: 30.9,
        },
      },
    },
    {
      id: "entry-2",
      barcode: "8850100000001",
      portions: 1,
      meal_type: "lunch",
      logged_at: "2026-08-28T05:00:00.000Z",
      products: {
        name_en: null,
        name_th: "ข้าวกล้อง",
        brand: null,
        nova_group: 1,
        nutriscore_grade: "a",
        nutriments: {
          "energy-kcal_100g": 111,
          proteins_100g: 2.6,
          carbohydrates_100g: 23,
          fat_100g: 0.9,
        },
      },
    },
  ]);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log?date=2026-08-28`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.entries.length, 2);

    const nutellaEntry = body.entries.find((e: any) => e.id === "entry-1");
    assert.equal(nutellaEntry.product, "Nutella");
    assert.equal(nutellaEntry.brand, "Ferrero");
    assert.equal(nutellaEntry.nova, 4);
    assert.equal(nutellaEntry.nutriScore, "e");
    assert.equal(nutellaEntry.cal, 539 * 2);
    assert.equal(nutellaEntry.protein, 6.3 * 2);

    // 1 ใน 2 เอนทรีเป็น NOVA 4 → 50%
    assert.equal(body.summary.upfPercent, 50);
    // (539*2 + 111*1) = 1189
    assert.equal(body.summary.cal, 1189);
  });
});

test("GET /api/meal-log: สินค้าไม่มี nutriments เลย (เช่นมาจาก Gemini) ต้องได้ null ทั้งเอนทรีเดี่ยวและ summary — summary.cal เป็น null ไม่ใช่ 0 เพราะไม่มีเอนทรีไหนมีข้อมูลเลยสักตัว (qualifying count 0)", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "getMealLogEntriesForRange", async () => [
    {
      id: "entry-1",
      barcode: "0000000000001",
      portions: 1,
      meal_type: null,
      logged_at: "2026-08-28T02:00:00.000Z",
      products: {
        name_en: null,
        name_th: "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)",
        brand: null,
        nova_group: 4,
        nutriscore_grade: null,
        nutriments: null,
      },
    },
  ]);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log?date=2026-08-28`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.entries[0].cal, null);
    assert.equal(body.entries[0].protein, null);
    // ไม่มีเอนทรีไหนมีข้อมูลโภชนาการเลยสักตัว (qualifying count เป็น 0) → summary.cal เป็น null
    // ไม่ใช่ 0 ที่จะอ่านผิดเป็น "วันนี้กินแล้ว 0 แคล" ทั้งที่ไม่มีอะไรให้วัดเลย
    assert.equal(body.summary.cal, null);
    assert.equal(Number.isNaN(body.summary.cal), false);
    // แต่ยังนับเข้า upfPercent ได้ปกติ (มาจาก nova_group ไม่ใช่ nutriments — เอนทรีนี้มีอยู่จริง)
    assert.equal(body.summary.upfPercent, 100);
  });
});

test("GET /api/meal-log: ไม่มีเอนทรีเลยในวันนั้น ต้องได้ summary เป็น null ทั้งหมด (0/0 หาค่าไม่ได้จริง ไม่ใช่ 0 ที่วัดได้)", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "getMealLogEntriesForRange", async () => []);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log?date=2026-08-28`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.deepEqual(body.entries, []);
    assert.equal(body.summary.upfPercent, null);
    assert.equal(body.summary.cal, null);
  });
});

test("POST /api/meal-log: ไม่ได้ล็อกอิน ต้อง 401", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`, { method: "POST" });
    assert.equal(res.status, 401);
  });
});

test("POST /api/meal-log: barcode รูปแบบผิด ต้อง 400", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portions: 1 }),
    });
    const body = (await res.json()) as any;
    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_barcode");
  });
});

test("POST /api/meal-log: บาร์โค้ดไม่มีอยู่ในแคตตาล็อก ต้อง 400 ไม่ใช่ FK violation ดิบๆ และไม่ insert", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "findProductByBarcode", async () => null);
  t.mock.method(lookup, "searchOpenFoodFacts", async () => null);
  const insertSpy = t.mock.method(mealLogStore, "insertMealLogEntry", async () => {
    throw new Error("ไม่ควรถูกเรียก");
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "9999999999999" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 400);
    assert.equal(body.error, "product_not_found");
    assert.equal(insertSpy.mock.callCount(), 0);
  });
});

test("POST /api/meal-log: สำเร็จ — portions/mealType default ให้ถ้าไม่ส่งมา, ไม่รู้ขนาดบรรจุภัณฑ์ตกไป per_100g", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "findProductByBarcode", async () => ({
    barcode: "3017620422003",
    product_quantity: null,
    product_quantity_unit: null,
  }));
  const insertSpy = t.mock.method(mealLogStore, "insertMealLogEntry", async () => ({
    id: "new-entry",
    barcode: "3017620422003",
    portions: 1,
    meal_type: null,
    logged_at: "2026-08-28T02:00:00.000Z",
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "3017620422003" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 201);
    assert.equal(body.id, "new-entry");
    assert.equal(body.mealType, null);
    assert.equal(insertSpy.mock.callCount(), 1);
    const args = insertSpy.mock.calls[0].arguments;
    assert.deepEqual(args, [
      "user-1",
      "3017620422003",
      1,
      null,
      { nutritionBasis: "per_100g", basisQuantity: null, basisQuantityUnit: null },
      undefined,
    ]);
  });
});

test("POST /api/meal-log: สินค้ารู้ขนาดบรรจุภัณฑ์ (product_quantity) — บันทึกฐาน 'package' พร้อมขนาดที่ใช้จริงตอนนั้น", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(mealLogStore, "findProductByBarcode", async () => ({
    barcode: "8859473101316",
    product_quantity: 340,
    product_quantity_unit: "ml",
  }));
  const insertSpy = t.mock.method(mealLogStore, "insertMealLogEntry", async () => ({
    id: "new-entry",
    barcode: "8859473101316",
    portions: 1,
    meal_type: null,
    logged_at: "2026-09-04T02:00:00.000Z",
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/meal-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8859473101316" }),
    });

    assert.equal(res.status, 201);
    const args = insertSpy.mock.calls[0].arguments;
    assert.deepEqual(args, [
      "user-1",
      "8859473101316",
      1,
      null,
      { nutritionBasis: "package", basisQuantity: 340, basisQuantityUnit: "ml" },
      undefined,
    ]);
  });
});
