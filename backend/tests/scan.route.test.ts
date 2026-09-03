import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";

import { scanRouter } from "../src/routes/scan";
import * as productLookup from "../src/services/productLookup";
import * as authLib from "../src/lib/auth";
import * as scanHistoryStore from "../src/services/scanHistoryStore";

/**
 * ทดสอบระดับ route จริง — spin up Express บน ephemeral port แล้วยิง fetch จริง ไม่ใช่แค่เรียก
 * handler function ตรงๆ เพื่อให้มั่นใจว่า JSON ที่ผู้ใช้จริงเห็นมีฟิลด์ครบตามที่ควรจะเป็น หลังจากต่อ
 * productExplainer.ts เข้ามา (upfExplainer/keyNotes)
 *
 * mock แค่ 2 จุดที่ยิงออกนอกเครื่องจริง (Supabase ผ่าน productLookup, token verification ผ่าน
 * lib/auth) ที่เหลือเป็นโค้ดจริงทั้งหมด รวมถึง productExplainer.ts เอง — ใช้ t.mock.method
 * (ผูกกับ TestContext) เพราะ restore ให้อัตโนมัติหลังจบแต่ละ test ไม่ต้องเรียก mock.restoreAll() เอง
 */
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", scanRouter);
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

test("POST /api/scan: เจอสินค้าจาก cache (searchSupabase) ที่แถวไม่มี additives/nutriments จริงๆ — upfExplainer เป็น template เปล่า, keyNotes เป็น [], ฟิลด์เดิมยังอยู่ครบ", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => ({
    barcode: "8850188800010",
    name: "ทดสอบ",
    imageUrl: null,
    ingredients: ["น้ำตาล"],
    novaGroup: 4,
    trafficLight: "red",
    allergensInProduct: [],
    allergensVerified: false,
    source: "supabase",
    additivesTags: [],
    nutriments: null,
  }));
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8850188800010" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.found, true);
    assert.equal(typeof body.upfExplainerTh, "string");
    assert.equal(typeof body.upfExplainerEn, "string");
    assert.match(body.upfExplainerTh, /NOVA 4/);
    assert.match(body.upfExplainerEn, /NOVA 4/);
    assert.doesNotMatch(body.upfExplainerTh, /พบวัตถุเจือปนอาหาร/); // ไม่มี additives จริง ไม่ควรมีประโยคนี้
    assert.doesNotMatch(body.upfExplainerEn, /food additives/);
    assert.deepEqual(body.keyNotes, []); // ไม่มี nutriments จริง ไม่ควรเดา
    assert.equal(body.nutrimentsAvailable, false); // ต้องแยกจาก "ตรวจแล้วไม่พบ" ให้ชัด
    // ฟิลด์เดิมทั้งหมดต้องยังอยู่ ไม่ถูกเปลี่ยนชื่อหรือแทนที่ — additive only ตามที่สั่ง
    assert.ok(body.product);
    assert.equal(body.product.barcode, "8850188800010");
    assert.equal(body.allergenCheckStatus, "not_logged_in");
    assert.equal(body.myAllergenMatches, null);
  });
});

test("POST /api/scan: เจอสินค้าจาก cache (searchSupabase) ที่มี additives/nutriments เก็บไว้จริง — upfExplainer/keyNotes ต้องได้คุณภาพเท่าค้นสด (พิสูจน์ fix ของ H.8)", async (t) => {
  // จำลองแถวที่ saveToSupabase() เคยเขียน additives_tags/nutriments ไว้ตั้งแต่ตอนค้นสดครั้งแรก
  // (ข้อมูลเดียวกับ Nutella ที่ใช้ทดสอบ searchOpenFoodFacts ด้านล่าง) แล้วสแกนบาร์โค้ดเดิมซ้ำ —
  // ก่อน fix นี้ searchSupabase() ไม่คืน 2 ฟิลด์นี้เลย ทำให้ผลลัพธ์ด้อยกว่าค้นสดทั้งที่ข้อมูลมีอยู่แล้ว
  t.mock.method(productLookup, "searchSupabase", async () => ({
    barcode: "3017620422003",
    name: "Nutella",
    imageUrl: "https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.879.400.jpg",
    ingredients: ["Sucre", "huile de palme"],
    novaGroup: 4,
    trafficLight: "red",
    allergensInProduct: ["นม", "ถั่วเปลือกแข็ง", "ถั่วเหลือง"],
    allergensVerified: true,
    source: "supabase",
    additivesTags: ["en:e322", "en:e322i"],
    nutriments: {
      "sugars_100g": 56.3,
      "salt_100g": 0.107,
      "saturated-fat_100g": 10.6,
      "fat_100g": 30.9,
    },
  }));
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "3017620422003" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.product.source, "supabase"); // ยืนยันว่านี่คือ cache hit ไม่ใช่ค้นสด
    assert.match(body.upfExplainerTh, /E322/); // ต้องมีรายการวัตถุเจือปนอาหาร เหมือนตอนค้นสด
    assert.match(body.upfExplainerEn, /E322/);
    assert.ok(body.keyNotes.includes("keyNoteHighSugar"));
    assert.ok(body.keyNotes.includes("keyNoteHighSaturatedFat"));
    assert.ok(body.keyNotes.length > 0); // ก่อน fix จะเป็น [] เสมอสำหรับ cache hit
    assert.equal(body.nutrimentsAvailable, true);
  });
});

test("POST /api/scan: เจอสินค้าจาก cache ที่มี barcode จริงแต่ nutriments เป็น null (พบจริงจากสินค้าน้ำดื่มบนอุปกรณ์จริง) — keyNotes เป็น [] แต่ nutrimentsAvailable ต้องเป็น false ไม่ใช่ true", async (t) => {
  // เคสจริงที่ทำให้พบบั๊ก: สินค้ามี barcode/นำทางผ่าน /api/scan จริง แต่ nutriments เป็น null
  // ที่แหล่งข้อมูล — ก่อน fix นี้ frontend เดาว่า "มี barcode = มี nutriments" ผิด ทำให้ Key Notes
  // การ์ดขึ้น "ไม่มีข้อควรระวังเป็นพิเศษ" ทั้งที่ไม่เคยตรวจจริง (ขัดแย้งกับ NutriScore ที่ขึ้น "?")
  t.mock.method(productLookup, "searchSupabase", async () => ({
    barcode: "8850124003829",
    name: "Nestlé, เนสเล่",
    imageUrl: "https://images.openfoodfacts.org/images/products/885/012/400/3829/front.jpg",
    ingredients: [],
    novaGroup: 1,
    trafficLight: "green",
    allergensInProduct: [],
    allergensVerified: true,
    source: "supabase",
    additivesTags: [],
    nutriments: null,
    nameEn: null,
    nameTh: null,
    brand: "Nestlé, เนสเล่",
    quantity: null,
    nutriscoreGrade: "a",
  }));
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8850124003829" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.deepEqual(body.keyNotes, []);
    assert.equal(body.nutrimentsAvailable, false); // ห้ามเป็น true แค่เพราะมี barcode
    // brand/nutriscoreGrade ต้องไหลผ่านมาถึง product ด้วย (แก้บั๊กชื่อสินค้า/NutriScore "?" ไปพร้อมกัน)
    assert.equal(body.product.brand, "Nestlé, เนสเล่");
    assert.equal(body.product.nutriscoreGrade, "a");
  });
});

test("POST /api/scan: เจอสินค้าจาก Open Food Facts สด — upfExplainer มีรายการ E-number, keyNotes มาจาก nutriments จริง", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => null);
  // ข้อมูลจริงจาก OFF (barcode 3017620422003 — ใช้ตรวจสอบ schema ตอน reconcile รอบก่อน)
  t.mock.method(productLookup, "searchOpenFoodFacts", async () => ({
    barcode: "3017620422003",
    name: "Nutella",
    imageUrl: "https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.879.400.jpg",
    ingredients: ["Sucre", "huile de palme"],
    novaGroup: 4,
    trafficLight: "red",
    allergensInProduct: ["นม", "ถั่วเปลือกแข็ง", "ถั่วเหลือง"],
    allergensVerified: true,
    source: "openfoodfacts",
    additivesTags: ["en:e322", "en:e322i"],
    nutriments: {
      "sugars_100g": 56.3,
      "salt_100g": 0.107,
      "saturated-fat_100g": 10.6,
      "fat_100g": 30.9,
    },
  }));
  t.mock.method(productLookup, "saveToSupabase", async () => {});
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "3017620422003" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.match(body.upfExplainerTh, /E322/);
    assert.match(body.upfExplainerEn, /E322/);
    assert.ok(body.keyNotes.includes("keyNoteHighSugar"));
    assert.ok(body.keyNotes.includes("keyNoteHighSaturatedFat"));
    assert.ok(!body.keyNotes.includes("keyNoteHighSodium")); // salt_100g=0.107 ต่ำกว่าเกณฑ์
    assert.equal(body.nutrimentsAvailable, true);
  });
});

test("POST /api/scan: ไม่พบสินค้าเลย — response ยังเป็น found:false แบบเดิม ไม่มี upfExplainerEn/Th/keyNotes ปน", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => null);
  t.mock.method(productLookup, "searchOpenFoodFacts", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "0000000000000" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.found, false);
    assert.equal(body.upfExplainerEn, undefined);
    assert.equal(body.upfExplainerTh, undefined);
    assert.equal(body.keyNotes, undefined);
    assert.equal(body.nutrimentsAvailable, undefined);
  });
});

// scan_history (K.6) — 003 มีตารางนี้มาตั้งแต่แรกแต่ไม่เคยมี route ไหนเขียนเลยจนถึงตอนนี้

const FAKE_PRODUCT = {
  barcode: "8850188800010",
  name: "ทดสอบ",
  imageUrl: null,
  ingredients: [],
  novaGroup: 1 as const,
  trafficLight: "green" as const,
  allergensInProduct: [],
  allergensVerified: false,
  source: "supabase" as const,
  additivesTags: [],
  nutriments: null,
};

test("POST /api/scan: ล็อกอินอยู่และเจอสินค้า ต้องเรียก recordScan ด้วย userId/barcode ที่ถูกต้อง", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => FAKE_PRODUCT);
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const recordSpy = t.mock.method(scanHistoryStore, "recordScan", async () => {});

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer fake-token" },
      body: JSON.stringify({ barcode: "8850188800010" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.found, true);
    assert.equal(recordSpy.mock.calls.length, 1);
    const [userId, barcode, storedResult] = recordSpy.mock.calls[0].arguments;
    assert.equal(userId, "user-1");
    assert.equal(barcode, "8850188800010");
    assert.equal((storedResult as any).product.barcode, "8850188800010");
  });
});

test("POST /api/scan: ไม่ได้ล็อกอิน (ไม่ส่ง Authorization) ต้องไม่เรียก recordScan เลย — สแกนแบบไม่ล็อกอินยังใช้งานได้ปกติ แค่ไม่ถูกจดจำ", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => FAKE_PRODUCT);
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));
  const recordSpy = t.mock.method(scanHistoryStore, "recordScan", async () => {});

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: "8850188800010" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.found, true);
    assert.equal(recordSpy.mock.calls.length, 0);
  });
});

test("POST /api/scan: recordScan ล้มเหลว (เช่น migration ยังไม่ apply) ต้องไม่ทำให้ผลสแกนพังตาม — ผู้ใช้ยังต้องได้ found:true เหมือนเดิม", async (t) => {
  t.mock.method(productLookup, "searchSupabase", async () => FAKE_PRODUCT);
  t.mock.method(authLib, "resolveAllergenCheck", async () => ({ status: "not_logged_in", matches: null }));
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(scanHistoryStore, "recordScan", async () => {
    throw new Error("column scan_history.something does not exist");
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer fake-token" },
      body: JSON.stringify({ barcode: "8850188800010" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.found, true);
    assert.ok(body.product);
  });
});
