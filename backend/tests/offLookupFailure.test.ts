import { test } from "node:test";
import assert from "node:assert/strict";
import { searchOpenFoodFacts, ProductLookupUnavailable } from "../src/services/productLookup";

test("OFF distinguishes absence from HTTP and malformed-response failures", async () => {
  const original = global.fetch;
  try {
    for (const status of [429, 500, 503]) {
      global.fetch = async () => new Response('{}', { status });
      await assert.rejects(searchOpenFoodFacts('8859473101309'), ProductLookupUnavailable);
    }
    global.fetch = async () => new Response('{"status":0}', { status: 404 });
    assert.equal(await searchOpenFoodFacts('8859473101309'), null);
    global.fetch = async () => new Response('{}');
    await assert.rejects(searchOpenFoodFacts('8859473101309'), ProductLookupUnavailable);
    global.fetch = async () => { throw new Error('network'); };
    await assert.rejects(searchOpenFoodFacts('8859473101309'), ProductLookupUnavailable);
  } finally { global.fetch = original; }
});
