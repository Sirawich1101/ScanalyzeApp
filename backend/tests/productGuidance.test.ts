import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import { foodFamily, gradeRank, nutriVersion, selectAlternatives } from "../src/services/productGuidance";
import * as service from "../src/services/productGuidance";
import * as scores from "../src/routes/productScores";
import { productGuidanceRouter } from "../src/routes/productGuidance";

const category = { tag: "en:soy-based-drinks", en: "Soy drinks", th: "เครื่องดื่มถั่วเหลือง" };
const current = { code: "8853000000001", categories_tags: [category.tag], nutriscore_grade: "d", nutriscore_version: "2023", countries_tags: ["en:thailand"] };
const candidate = { code: "8853000000002", categories_tags: [category.tag], nutriscore_grade: "b", nutriscore_version: "2023", product_name_en: "Soy drink", image_front_small_url: "https://images.openfoodfacts.org/images/products/885/300/000/0002/front_en.1.200.jpg", nova_group: 4, ecoscore_grade: "e", countries_tags: ["en:thailand"], allergens_tags: ["en:soybeans"], traces_tags: ["en:milk"], ingredients_text: "water, soybeans" };
test("unknown grades and versions cannot be compared; A is not missing", () => {
  assert.equal(gradeRank("A"), 0);
  for (const value of [null, "unknown", "AB", "a-plus", "F", 4]) assert.equal(gradeRank(value), null);
  assert.equal(nutriVersion({ nutriscore_version: "2023" }), "2023");
  assert.equal(nutriVersion({}), null);
});
test("category matching never widens to beverages or infers from a brand", () => {
  assert.equal(foodFamily({ categories_tags: ["en:beverages"], product_name: "Soy drink" }), null);
  assert.equal(foodFamily(current)?.tag, category.tag);
  assert.equal(foodFamily({ categories_tags: ["en:Sojadrink"] })?.tag, category.tag);
});
test("select only named, pictured, strictly better same-family, same-version products", () => {
  const variants = [candidate, null, { ...candidate, code: "8853000000003", image_front_small_url: null },
    { ...candidate, code: "8853000000004", product_name_en: " " },
    { ...candidate, code: "8853000000005", categories_tags: ["en:almond-based-drinks"] },
    { ...candidate, code: "8853000000006", nutriscore_grade: "d" },
    { ...candidate, code: "8853000000007", nutriscore_grade: "unknown" },
    { ...candidate, code: "8853000000008", nutriscore_version: "2021" },
    { ...candidate, code: "8853000000009", image_front_small_url: "https://example.com/image.jpg" },
    { ...candidate, code: current.code }, candidate];
  const result = selectAlternatives(current, variants as any[], category);
  assert.equal(result.length, 1);
  assert.equal(result[0].nova, 4); // A high NOVA does not cancel better nutrition.
  assert.equal(result[0].greenGrade, "E"); // Environmental score is not used to rank nutrition.
  assert.deepEqual(result[0].allergens, ["ถั่วเหลือง", "นม"]);
});
test("unknown/allergic-source data remains unknown; candidates are bounded", () => {
  const result = selectAlternatives(current, Array.from({ length: 8 }, (_, i) => ({ ...candidate, code: String(8853000001000 + i), allergens_tags: [], ingredients_text: "" })), category);
  assert.equal(result.length, 4);
  assert.equal(result[0].allergenDataKnown, false);
  assert.deepEqual(selectAlternatives({ ...current, nutriscore_version: undefined }, [candidate], category), []);
});
test("known matching market is preferred without claiming shop availability", () => {
  const result = selectAlternatives(current, [{ ...candidate, code: "8853000000003", countries_tags: ["en:france"], nutriscore_grade: "a" }, candidate], category);
  assert.equal(result[0].barcode, candidate.code);
  assert.equal(result[0].sameMarket, true);
});
async function withServer(fn: (base: string) => Promise<void>) {
  const app = express(); app.use("/api", productGuidanceRouter);
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("missing port");
  try { await fn(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise<void>(resolve => server.close(() => resolve())); }
}
function record() {
  return { product: current, scores: { found: true, nutriGrade: "D", greenGrade: "A", details: scores.scoreDetails({ nova_group: 4 }), checkedAt: "2026-10-08T00:00:00Z" } };
}
test("route rejects invalid barcodes before contacting sources", async t => {
  const mock = t.mock.method(scores, "getOffScoreRecord", async () => record());
  await withServer(async base => assert.equal((await fetch(`${base}/api/product-guidance/bad`)).status, 400));
  assert.equal(mock.mock.callCount(), 0);
});
test("route retains scores when alternative search fails", async t => {
  t.mock.method(scores, "getOffScoreRecord", async () => record());
  t.mock.method(service, "searchFamily", async () => { throw new Error("503"); });
  await withServer(async base => {
    const res = await fetch(`${base}/api/product-guidance/${current.code}`);
    const body: any = await res.json();
    assert.equal(res.status, 200); assert.equal(body.status, "unavailable");
    assert.equal(body.scores.nutriGrade, "D"); assert.deepEqual(body.alternatives, []);
  });
});
test("route uses OR for better grades and returns verified matches", async t => {
  t.mock.method(scores, "getOffScoreRecord", async () => record());
  const search = t.mock.method(service, "searchFamily", async () => [candidate]);
  await withServer(async base => {
    const body: any = await (await fetch(`${base}/api/product-guidance/${current.code}`)).json();
    assert.equal(body.status, "ready"); assert.equal(body.alternatives.length, 1);
  });
  assert.equal(search.mock.calls[0].arguments[1], "a|b|c");
});
test("no known score version does not trigger search", async t => {
  t.mock.method(scores, "getOffScoreRecord", async () => ({ ...record(), product: { ...current, nutriscore_version: undefined } }));
  const search = t.mock.method(service, "searchFamily", async () => [candidate]);
  await withServer(async base => {
    const body: any = await (await fetch(`${base}/api/product-guidance/${current.code}`)).json();
    assert.equal(body.status, "unknown_score");
  });
  assert.equal(search.mock.callCount(), 0);
});
test("concurrent score and guidance consumers share one product read and timestamp", async t => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const upstream = t.mock.method(globalThis, "fetch", async () => {
    await gate;
    return new Response(JSON.stringify({ status: 1, product: { ...current, nova_group: 4 } }), { status: 200 });
  });
  const first = scores.getOffScoreRecord("8853000099991");
  const second = scores.getOffScoreRecord("8853000099991");
  release();
  const [a, b] = await Promise.all([first, second]);
  assert.strictEqual(a, b);
  assert.strictEqual(await scores.getOffScoreRecord("8853000099991"), a);
  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(a.scores.checkedAt, b.scores.checkedAt);
});
test("category search is deduplicated, cached and uses the documented OR filter", async t => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const upstream = t.mock.method(globalThis, "fetch", async () => {
    await gate;
    return new Response(JSON.stringify({ products: [candidate] }), { status: 200 });
  });
  const first = service.searchFamily(category, "a|b");
  const second = service.searchFamily(category, "a|b");
  release();
  const [a, b] = await Promise.all([first, second]);
  assert.strictEqual(a, b);
  assert.strictEqual(await service.searchFamily(category, "a|b"), a);
  assert.equal(upstream.mock.callCount(), 1);
  const url = new URL(String(upstream.mock.calls[0].arguments[0]));
  assert.equal(url.searchParams.get("nutrition_grades_tags"), "a|b");
  assert.equal(url.searchParams.get("categories_tags"), category.tag);
  assert.equal(url.searchParams.get("page_size"), "30");
});
test("failed search backs off instead of repeating unavailable upstream requests", async t => {
  const upstream = t.mock.method(globalThis, "fetch", async () => new Response("unavailable", { status: 503 }));
  await assert.rejects(service.searchFamily(category, "a|b|c"));
  await assert.rejects(service.searchFamily({ ...category, tag: "en:oat-based-drinks" }, "a"), /search_busy/);
  assert.equal(upstream.mock.callCount(), 1);
});
