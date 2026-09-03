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
 *
 * ⚠️ ยังไม่ผ่านการยืนยันกับ Gemini จริง (ตั้งใจ — ไม่มี Gemini API mock ในชั้นทดสอบนี้เลย): ทดสอบนี้
 * พิสูจน์แค่ว่า pipeline ประกอบ response ถูกถ้า Gemini คืน novaReasonEn/novaReasonTh มาตามที่
 * OUTPUT_FORMAT ขอ ไม่ได้พิสูจน์ว่า Gemini จริงจะตอบเป็นภาษาอังกฤษจริงตามที่สั่งในทุกกรณี — path
 * บาร์โค้ด (scan.route.test.ts, ไม่พึ่ง Gemini เลย) ยืนยันแล้วผ่านการเรียก /api/scan จริง ส่วน path
 * รูปถ่ายนี้ยังทำได้แค่ตรวจโครงสร้างโค้ด
 */
test("pipeline /api/analyze-label: novaReasonEn/Th จาก Gemini กลายเป็น upfExplainerEn/Th ตรงๆ, keyNotes เป็น [] เสมอ", () => {
  const geminiJson = JSON.stringify({
    ingredients: ["แป้งสาลี", "น้ำตาล", "ผงชูรส"],
    novaGroup: 4,
    novaReasonTh: "พบผงชูรส (INS621) จึงจัดเป็น NOVA 4",
    novaReasonEn: "Contains MSG (INS621), classified as NOVA 4",
    allergensInProduct: ["กลูเตน"],
    confidence: "high",
    rawText: "แป้งสาลี, น้ำตาล, ผงชูรส (INS621)",
  });

  const parsed = parseGeminiResponse(geminiJson);
  const upfExplainer = buildUpfExplainer({
    novaGroup: parsed.novaGroup,
    novaReason: { en: parsed.novaReasonEn, th: parsed.novaReasonTh },
  });
  const keyNotes = buildKeyNotes({ nutriments: null, additivesTags: undefined });

  const response = {
    ingredients: parsed.ingredients,
    novaGroup: parsed.novaGroup,
    trafficLight: novaGroupToTrafficLight(parsed.novaGroup),
    novaReasonEn: parsed.novaReasonEn,
    novaReasonTh: parsed.novaReasonTh,
    allergensInProduct: parsed.allergensInProduct,
    allergensVerified: true,
    confidence: parsed.confidence,
    rawText: parsed.rawText,
    upfExplainerEn: upfExplainer.en,
    upfExplainerTh: upfExplainer.th,
    keyNotes,
    nutrimentsAvailable: false,
  };

  // upfExplainerEn/Th ต้องเท่ากับ novaReasonEn/Th เป๊ะ (ตามที่ตัดสินใจไว้: ใช้ตรงๆ ไม่สร้าง template ทับ)
  assert.equal(response.upfExplainerTh, "พบผงชูรส (INS621) จึงจัดเป็น NOVA 4");
  assert.equal(response.upfExplainerEn, "Contains MSG (INS621), classified as NOVA 4");
  assert.equal(response.upfExplainerTh, response.novaReasonTh);
  assert.equal(response.upfExplainerEn, response.novaReasonEn);
  assert.deepEqual(response.keyNotes, []);
  // ต้องส่ง false มาตรงๆ เสมอ — frontend ต้องแยก "ไม่มีข้อมูลให้ตรวจ" จาก "ตรวจแล้วไม่พบ" ได้
  assert.equal(response.nutrimentsAvailable, false);
  // ฟิลด์เดิมต้องยังอยู่ครบ ไม่ถูกแทนที่หรือเปลี่ยนชื่อ
  assert.deepEqual(response.ingredients, ["แป้งสาลี", "น้ำตาล", "ผงชูรส"]);
  assert.equal(response.trafficLight, "red");
});

test("pipeline: Gemini ไม่ให้ novaReasonEn/Th มาเลย (parseGeminiResponse default เป็นค่าว่างทั้งคู่) ต้อง fallback ไป template ทั้งสองภาษา ไม่ใช่ปล่อยว่างเปล่าหรือผสมภาษา", () => {
  const geminiJson = JSON.stringify({
    ingredients: ["ข้าว"],
    novaGroup: 1,
    allergensInProduct: [],
    confidence: "medium",
    rawText: "ข้าว",
    // ไม่มี novaReasonTh/novaReasonEn ในนี้เลย
  });

  const parsed = parseGeminiResponse(geminiJson);
  const upfExplainer = buildUpfExplainer({
    novaGroup: parsed.novaGroup,
    novaReason: { en: parsed.novaReasonEn, th: parsed.novaReasonTh },
  });

  assert.equal(parsed.novaReasonTh, "");
  assert.equal(parsed.novaReasonEn, "");
  assert.notEqual(upfExplainer.th, "");
  assert.notEqual(upfExplainer.en, "");
  assert.match(upfExplainer.th, /NOVA 1/);
  assert.match(upfExplainer.en, /NOVA 1/);
});

test("pipeline: Gemini ให้มาแค่ภาษาเดียว (อีกภาษาว่าง) ต้อง fallback ไป template ทั้งคู่ ไม่ใช่ผสมข้อความจริงภาษาหนึ่งกับ template อีกภาษา", () => {
  const geminiJson = JSON.stringify({
    ingredients: ["ข้าว"],
    novaGroup: 1,
    novaReasonTh: "ข้าวไม่ผ่านการแปรรูป",
    // novaReasonEn ขาดไป
    allergensInProduct: [],
    confidence: "medium",
    rawText: "ข้าว",
  });

  const parsed = parseGeminiResponse(geminiJson);
  const upfExplainer = buildUpfExplainer({
    novaGroup: parsed.novaGroup,
    novaReason: { en: parsed.novaReasonEn, th: parsed.novaReasonTh },
  });

  assert.notEqual(upfExplainer.th, "ข้าวไม่ผ่านการแปรรูป");
  assert.match(upfExplainer.th, /NOVA 1/);
  assert.match(upfExplainer.en, /NOVA 1/);
});
