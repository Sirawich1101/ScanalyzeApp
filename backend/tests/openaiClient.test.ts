import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { analyzeLabelImage } from "../src/services/openaiClient";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const label = { ingredients: ["นม"], novaGroup: 1, novaReasonTh: "นมสด", novaReasonEn: "Milk", allergensInProduct: ["นม"], confidence: "high", rawText: "นม" };

test("OpenAI sends image + prompt only, disables storage and validates JSON", async () => {
  globalThis.fetch = (async (url, init) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(init!.body as string);
    assert.equal(body.store, false);
    assert.equal(body.text.format.type, "json_object");
    assert.equal(body.input[0].content[1].image_url, "data:image/png;base64,YWJj");
    assert.ok(init!.signal);
    assert.equal(body.user, undefined);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(label) }] }] });
  }) as typeof fetch;
  assert.deepEqual(await analyzeLabelImage(Buffer.from("abc"), "image/png"), { ...label, productName: null, brand: null, nutrition: null });
});

test("OpenAI errors preserve status but never provider body", async () => {
  globalThis.fetch = (async () => new Response("sensitive provider data", { status: 429 })) as typeof fetch;
  await assert.rejects(analyzeLabelImage(Buffer.from("abc"), "image/png"), (e: any) => e.status === 429 && !e.message.includes("sensitive"));
});

test("Incomplete output is rejected", async () => {
  globalThis.fetch = (async () => Response.json({ status: "incomplete", output: [] })) as typeof fetch;
  await assert.rejects(analyzeLabelImage(Buffer.from("abc"), "image/png"), /Incomplete/);
});

test("Refusal or missing output is rejected", async () => {
  globalThis.fetch = (async () => Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] })) as typeof fetch;
  await assert.rejects(analyzeLabelImage(Buffer.from("abc"), "image/png"));
});
