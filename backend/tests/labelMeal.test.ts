import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import { parseLabelNutrition } from "../src/services/labelNutrition";
import { parseGeminiResponse } from "../src/services/geminiPrompt";
import { issueLabelMealReceipt, verifyLabelMealReceipt } from "../src/services/labelMealReceipt";
import { mealLogRouter } from "../src/routes/mealLog";
import * as auth from "../src/lib/auth";
import * as store from "../src/services/mealLogStore";
import { buildMealLogResponse } from "../src/services/mealLogSummary";

const nutrition = { quantity: 250, unit: "ml", confidence: "high", nutrients: { "energy-kcal_100g": 100, proteins_100g: 0, sugars_100g: 25 } };
test("label numbers normalize one explicit basis, preserve zero, and leave missing numbers null", () => {
  const parsed = parseLabelNutrition(nutrition)!;
  assert.equal(parsed.per100Nutrients["energy-kcal_100g"], 40);
  assert.equal(parsed.per100Nutrients.proteins_100g, 0);
  assert.equal(parsed.per100Nutrients.fat_100g, null);
  for (const extra of [{ unit: "oz" }, { quantity: 0 }, { quantity: "100" }, { confidence: "low" }, { nutrients: { proteins_100g: 300 } }, { nutrients: {} }, { nutrients: { proteins_100g: "0" } }]) {
    assert.equal(parseLabelNutrition({ ...nutrition, ...extra }), null);
  }
});
test("nutrition-only Chinese label has no guessed NOVA; ingredients-only label has no invented nutrition", () => {
  const base = { ingredients: [], allergensInProduct: [], novaGroup: 4, rawText: "营养成分表 250ml 能量", confidence: "high", nutrition, productName: "可口可乐" };
  const parsed = parseGeminiResponse(JSON.stringify(base));
  assert.equal(parsed.novaGroup, null);
  assert.equal(parsed.productName, "可口可乐");
  assert.equal(parsed.nutrition?.unit, "ml");
  assert.equal(parseGeminiResponse(JSON.stringify({ ...base, ingredients: ["水"], nutrition: undefined })).nutrition, null);
});
test("receipt rejects another account, tampered nutrition, and expired new saves", t => {
  const token = issueLabelMealReceipt({ owner: "one", barcode: null, nova: 4, confidence: "medium", nutrition: null });
  assert.equal(verifyLabelMealReceipt(token, "one").nova, 4);
  assert.throws(() => verifyLabelMealReceipt(token, "two"));
  const [body, sig] = token.split(".");
  const changed = JSON.parse(Buffer.from(body, "base64url").toString()); changed.nova = 1;
  assert.throws(() => verifyLabelMealReceipt(`${Buffer.from(JSON.stringify(changed)).toString("base64url")}.${sig}`, "one"));
  const future = Date.now() + 172800000;
  t.mock.method(Date, "now", () => future);
  assert.throws(() => verifyLabelMealReceipt(token, "one"));
  assert.equal(verifyLabelMealReceipt(token, "one", true).owner, "one");
});
async function withServer(run: (base: string) => Promise<void>) {
  const app = express(); app.use(express.json()); app.use("/api", mealLogRouter);
  const server = app.listen(0); await new Promise<void>(r => server.once("listening", r));
  try { await run(`http://127.0.0.1:${(server.address() as any).port}`); }
  finally { await new Promise<void>(r => server.close(() => r())); }
}
test("private label log saves without a catalog/barcode, retries are idempotent and totals stay unknown", async t => {
  t.mock.method(auth, "getUserIdFromRequest", async () => "one");
  const catalog = t.mock.method(store, "findProductByBarcode", async () => { throw new Error("must not touch catalog"); });
  const token = issueLabelMealReceipt({ owner: "one", barcode: "12345678", nova: 4, confidence: "high", nutrition: null });
  let saved: any = null;
  t.mock.method(store, "findMealLogRequest", async () => saved);
  const insert = t.mock.method(store, "insertMealLogEntry", async (...args: any[]) => {
    assert.equal(args[1], null);
    saved = { id: args[5], barcode: null, portions: 1, meal_type: args[3], logged_at: "2026-10-08T10:00:00Z", products: null,
      nutrition_basis: args[4].nutritionBasis, basis_quantity: args[4].basisQuantity, basis_quantity_unit: args[4].basisQuantityUnit, nutrition_snapshot: args[4].nutritionSnapshot };
    return saved;
  });
  await withServer(async base => {
    const send = (extra = {}) => fetch(`${base}/api/meal-log/label`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ labelLogToken: token,
      name: "可口可乐", amountQuantity: 250, amountUnit: "ml", mealType: "snack", confirmed: true, requestId: "81ea673e-61c8-4a4d-bd89-d93b5969b999", ...extra }) });
    for (const extra of [{ name: " " }, { confirmed: false }, { amountQuantity: 0 }, { amountUnit: "oz" }, { mealType: "other" }, { requestId: "bad" }, { labelLogToken: token + "x" }]) assert.equal((await send(extra)).status, 400);
    assert.equal((await send()).status, 201);
    assert.equal((await send()).status, 200);
    assert.equal((await send({ amountQuantity: 300 })).status, 409);
  });
  assert.equal(insert.mock.callCount(), 1); assert.equal(catalog.mock.callCount(), 0);
  const result = buildMealLogResponse("2026-10-08", [saved]);
  assert.equal(result.entries[0].product, "可口可乐"); assert.equal(result.entries[0].source, "label");
  assert.equal(result.entries[0].nutriScore, null); assert.equal(result.entries[0].cal, null);
  assert.equal(result.summary.cal, null); assert.equal(result.summary.upfPercent, 100);
});
test("label nutrition cannot cross units; reviewed quantity scales the frozen snapshot", async t => {
  t.mock.method(auth, "getUserIdFromRequest", async () => "one");
  t.mock.method(store, "findMealLogRequest", async () => null);
  const token = issueLabelMealReceipt({ owner: "one", barcode: null, nova: null, confidence: "high", nutrition: parseLabelNutrition(nutrition) });
  let row: any;
  t.mock.method(store, "insertMealLogEntry", async (...args: any[]) => {
    row = { id: args[5], barcode: null, portions: 1, meal_type: "snack", products: null, logged_at: "2026-10-08T10:00:00Z", nutrition_basis: "serving", basis_quantity: args[4].basisQuantity, basis_quantity_unit: args[4].basisQuantityUnit, nutrition_snapshot: args[4].nutritionSnapshot }; return row;
  });
  await withServer(async base => {
    const send = (unit: string) => fetch(`${base}/api/meal-log/label`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ labelLogToken: token, name: "Drink", amountQuantity: 125, amountUnit: unit, mealType: "snack", confirmed: true, requestId: "81ea673e-61c8-4a4d-bd89-d93b5969b999" }) });
    assert.equal((await send("g")).status, 400); assert.equal((await send("ml")).status, 201);
  });
  const result = buildMealLogResponse("2026-10-08", [row]);
  assert.equal(result.entries[0].cal, 50); assert.equal(result.entries[0].protein, 0);
  assert.equal(result.entries[0].fat, null); assert.equal(result.summary.upfPercent, null);
});
