import assert from "node:assert/strict";
import { test } from "node:test";

import { buildScanHistoryResponse } from "../src/services/scanHistoryResponse";
import type { ScanHistoryRow } from "../src/services/scanHistoryStore";

function row(overrides: Partial<ScanHistoryRow> & { result: unknown }): ScanHistoryRow {
  return {
    id: "row-id",
    barcode: "8850188800010",
    scanned_at: "2026-09-03T10:00:00.000Z",
    ...overrides,
  };
}

test("buildScanHistoryResponse: สแกนบาร์โค้ดเดียวกันซ้ำ 3 ครั้งติดกัน ต้องเหลือแค่ 1 แถว (ครั้งล่าสุด) ไม่ใช่ 3 แถวเหมือนสินค้าเดียวกัน", () => {
  const rows: ScanHistoryRow[] = [
    row({ id: "r3", barcode: "111", scanned_at: "2026-09-03T12:00:00.000Z", result: { product: { name: "ล่าสุด", brand: null, novaGroup: 1 } } }),
    row({ id: "r2", barcode: "111", scanned_at: "2026-09-03T11:00:00.000Z", result: { product: { name: "กลาง", brand: null, novaGroup: 1 } } }),
    row({ id: "r1", barcode: "111", scanned_at: "2026-09-03T10:00:00.000Z", result: { product: { name: "เก่าสุด", brand: null, novaGroup: 1 } } }),
  ];

  const { scans } = buildScanHistoryResponse(rows, 2);

  assert.equal(scans.length, 1);
  assert.equal(scans[0].id, "r3");
  assert.equal(scans[0].name, "ล่าสุด");
});

test("buildScanHistoryResponse: บาร์โค้ดต่างกันจริง ไม่ dedupe ทิ้ง และตัดเหลือ displayLimit", () => {
  const rows: ScanHistoryRow[] = [
    row({ id: "r1", barcode: "111", result: { product: { name: "หนึ่ง", brand: null, novaGroup: 1 } } }),
    row({ id: "r2", barcode: "222", result: { product: { name: "สอง", brand: null, novaGroup: 2 } } }),
    row({ id: "r3", barcode: "333", result: { product: { name: "สาม", brand: null, novaGroup: 3 } } }),
  ];

  const { scans } = buildScanHistoryResponse(rows, 2);

  assert.equal(scans.length, 2);
  assert.deepEqual(scans.map((s) => s.barcode), ["111", "222"]);
});

test("buildScanHistoryResponse: แถวที่ result ผิดรูปแบบ (ไม่มี product, novaGroup ไม่ใช่ 1-4) ต้องข้ามไปเงียบๆ ไม่ throw จนพังทั้งเส้น", () => {
  const rows: ScanHistoryRow[] = [
    row({ id: "bad1", barcode: "111", result: null }),
    row({ id: "bad2", barcode: "222", result: { product: null } }),
    row({ id: "bad3", barcode: "333", result: { product: { name: "ok", brand: null, novaGroup: 9 } } }),
    row({ id: "good", barcode: "444", result: { product: { name: "สินค้าจริง", brand: null, novaGroup: 4 } } }),
  ];

  const { scans } = buildScanHistoryResponse(rows, 2);

  assert.equal(scans.length, 1);
  assert.equal(scans[0].id, "good");
});

test("buildScanHistoryResponse: brand เป็น string จริงต้องส่งผ่าน, ไม่มีเลยต้องเป็น null ไม่ใช่ undefined", () => {
  const rows: ScanHistoryRow[] = [
    row({ id: "r1", barcode: "111", result: { product: { name: "มีแบรนด์", brand: "Nestlé, เนสเล่", novaGroup: 1 } } }),
    row({ id: "r2", barcode: "222", result: { product: { name: "ไม่มีแบรนด์ (จากภาพถ่าย)", novaGroup: 4 } } }),
  ];

  const { scans } = buildScanHistoryResponse(rows, 2);

  assert.equal(scans[0].brand, "Nestlé, เนสเล่");
  assert.equal(scans[1].brand, null);
});
