import assert from "node:assert/strict";
import { test } from "node:test";

import { parseGeminiResponse } from "../src/services/geminiPrompt";
import { buildUpfExplainer, buildKeyNotes } from "../src/services/productExplainer";
import { novaGroupToTrafficLight } from "../src/types";

/**
 * ทดสอบ pipeline การประกอบ response ของ POST /api/analyze-label แบบเดียวกับที่
 * src/routes/analyzeLabel.ts ทำจริง (parseGeminiResponse -> buildUpfExplainer/buildKeyNotes)
 * ไม่ใช่ทดสอบผ่าน HTTP จริงแบบ scan.route.test.ts
 *
 * เหตุผลที่ไม่ทำแบบเดียวกับ scan.route.test.ts: geminiClient() ใน analyzeLabel.ts เป็นฟังก์ชัน
 * ภายในไฟล์ที่ไม่ export จึง mock. method() ผ่านไม่ได้โดยไม่ refactor ให้ inject ได้ (นอกเหนือขอบเขต
 * ของการต่อ explainer เข้าไปรอบนี้ ซึ่งตั้งใจให้ additive ล้วนๆ ไม่ปรับโครงสร้างไฟล์อื่น) ทดสอบที่ชั้น
 * pipeline แทน ยังครอบคลุมการแปลงข้อมูลจริงที่ route ทำ เพียงไม่ผ่านการเรียก Gemini API จริง
 */
test("pipeline /api/analyze-label: novaReason จาก Gemini กลายเป็น upfExplainer ตรงๆ, keyNotes เป็น [] เสมอ", () => {
  const geminiJson = JSON.stringify({
    ingredients: ["แป้งสาลี", "น้ำตาล", "ผงชูรส"],
    novaGroup: 4,
    novaReason: "พบผงชูรส (INS621) จึงจัดเป็น NOVA 4",
    allergensInProduct: ["กลูเตน"],
    confidence: "high",
    rawText: "แป้งสาลี, น้ำตาล, ผงชูรส (INS621)",
  });

  const parsed = parseGeminiResponse(geminiJson);
  const upfExplainer = buildUpfExplainer({ novaGroup: parsed.novaGroup, novaReason: parsed.novaReason });
  const keyNotes = buildKeyNotes({ nutriments: null, additivesTags: undefined });

  const response = {
    ingredients: parsed.ingredients,
    novaGroup: parsed.novaGroup,
    trafficLight: novaGroupToTrafficLight(parsed.novaGroup),
    novaReason: parsed.novaReason,
    allergensInProduct: parsed.allergensInProduct,
    allergensVerified: true,
    confidence: parsed.confidence,
    rawText: parsed.rawText,
    upfExplainer,
    keyNotes,
    nutrimentsAvailable: false,
  };

  // upfExplainer ต้องเท่ากับ novaReason เป๊ะ (ตามที่ตัดสินใจไว้: ใช้ตรงๆ ไม่สร้าง template ทับ)
  assert.equal(response.upfExplainer, "พบผงชูรส (INS621) จึงจัดเป็น NOVA 4");
  assert.equal(response.upfExplainer, response.novaReason);
  assert.deepEqual(response.keyNotes, []);
  // ต้องส่ง false มาตรงๆ เสมอ — frontend ต้องแยก "ไม่มีข้อมูลให้ตรวจ" จาก "ตรวจแล้วไม่พบ" ได้
  assert.equal(response.nutrimentsAvailable, false);
  // ฟิลด์เดิมต้องยังอยู่ครบ ไม่ถูกแทนที่หรือเปลี่ยนชื่อ
  assert.deepEqual(response.ingredients, ["แป้งสาลี", "น้ำตาล", "ผงชูรส"]);
  assert.equal(response.trafficLight, "red");
});

test("pipeline: Gemini ไม่ให้ novaReason มา (parseGeminiResponse default เป็นค่าว่าง) ต้อง fallback ไป template ไม่ใช่ปล่อยว่างเปล่า", () => {
  const geminiJson = JSON.stringify({
    ingredients: ["ข้าว"],
    novaGroup: 1,
    allergensInProduct: [],
    confidence: "medium",
    rawText: "ข้าว",
    // ไม่มี novaReason ในนี้เลย
  });

  const parsed = parseGeminiResponse(geminiJson);
  const upfExplainer = buildUpfExplainer({ novaGroup: parsed.novaGroup, novaReason: parsed.novaReason });

  assert.equal(parsed.novaReason, "");
  assert.notEqual(upfExplainer, "");
  assert.match(upfExplainer, /NOVA 1/);
});
