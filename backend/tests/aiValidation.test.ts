import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGeminiResponse } from "../src/services/geminiPrompt";
import { novaGroupToTrafficLight } from "../src/types";

const valid = { ingredients: ["milk"], allergensInProduct: ["milk"], rawText: "milk", novaGroup: 1, confidence: "high" };
test("AI rejects malformed and unreadable label output", () => {
  for (const change of [{ ingredients: [] }, { ingredients: [42] }, { allergensInProduct: "milk" }, { rawText: " " }, { novaGroup: 9 }, { novaReasonEn: {} }]) {
    assert.throws(() => parseGeminiResponse(JSON.stringify({ ...valid, ...change })));
  }
  assert.throws(() => parseGeminiResponse("null"));
});
test("AI unknown confidence defaults to low, never high", () => {
  assert.equal(parseGeminiResponse(JSON.stringify({ ...valid, confidence: "certain" })).confidence, "low");
});
test("Missing NOVA remains unknown rather than high processing", () => {
  assert.equal(novaGroupToTrafficLight(null), null);
});
