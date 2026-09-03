import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";

import { scanHistoryRouter } from "../src/routes/scanHistory";
import * as authLib from "../src/lib/auth";
import * as scanHistoryStore from "../src/services/scanHistoryStore";

function makeApp() {
  const app = express();
  app.use("/api", scanHistoryRouter);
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

test("GET /api/scan-history: ไม่ได้ล็อกอิน ต้อง 401", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan-history`);
    assert.equal(res.status, 401);
  });
});

test("GET /api/scan-history: ล็อกอินอยู่ ต้องคืนรายการที่ dedupe แล้วจาก store จริง", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(scanHistoryStore, "getRecentScans", async () => [
    {
      id: "r2",
      barcode: "111",
      scanned_at: "2026-09-03T12:00:00.000Z",
      result: { product: { name: "ล่าสุด", brand: null, novaGroup: 1 } },
    },
    {
      id: "r1",
      barcode: "111",
      scanned_at: "2026-09-03T10:00:00.000Z",
      result: { product: { name: "เก่ากว่า", brand: null, novaGroup: 1 } },
    },
  ]);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan-history`, { headers: { Authorization: "Bearer fake-token" } });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.scans.length, 1); // dedupe ตาม barcode เดียวกัน
    assert.equal(body.scans[0].name, "ล่าสุด");
  });
});

test("GET /api/scan-history: getRecentScans พังจริง (เช่น อ่านฐานข้อมูลไม่ได้) ต้อง 500 ไม่ใช่ปล่อย error ดิบออกไป", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(scanHistoryStore, "getRecentScans", async () => {
    throw new Error("connection refused");
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/scan-history`, { headers: { Authorization: "Bearer fake-token" } });
    const body = (await res.json()) as any;

    assert.equal(res.status, 500);
    assert.equal(body.error, "server_error");
  });
});
