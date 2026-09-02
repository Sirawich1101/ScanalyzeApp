import assert from "node:assert/strict";
import { test } from "node:test";

import { buildUpfExplainer, buildKeyNotes } from "../src/services/productExplainer";

test("มี novaReason จาก Gemini ครบทั้งสองภาษา ต้องใช้ตรงๆ ไม่สร้าง template ทับ", () => {
  const explainer = buildUpfExplainer({
    novaGroup: 4,
    novaReason: { th: "พบผงชูรสและสารกันเสีย จึงจัดเป็น NOVA 4", en: "Contains MSG and preservatives, classified as NOVA 4" },
    additivesTags: ["en:e621"],
  });
  assert.equal(explainer.th, "พบผงชูรสและสารกันเสีย จึงจัดเป็น NOVA 4");
  assert.equal(explainer.en, "Contains MSG and preservatives, classified as NOVA 4");
});

test("novaReason มาแค่ภาษาเดียว (อีกภาษาว่าง) ต้องถือว่าไม่มี แล้วเติมจาก template ทั้งสองภาษา — ห้ามผสมข้อความจริงภาษาหนึ่งกับ template อีกภาษาในคำตอบเดียวกัน", () => {
  const explainer = buildUpfExplainer({
    novaGroup: 1,
    novaReason: { th: "ข้าวไม่ผ่านการแปรรูป", en: "" },
    additivesTags: [],
  });
  assert.notEqual(explainer.th, "ข้าวไม่ผ่านการแปรรูป");
  assert.match(explainer.th, /NOVA 1/);
  assert.match(explainer.en, /NOVA 1/);
});

test("ไม่มี novaReason (แถวจาก OFF) ต้องเติมจาก template ตาม nova_group ทั้งสองภาษา", () => {
  const explainer = buildUpfExplainer({ novaGroup: 1, novaReason: null, additivesTags: [] });
  assert.match(explainer.th, /NOVA 1/);
  assert.match(explainer.th, /ไม่แปรรูปหรือแปรรูปน้อยมาก/);
  assert.match(explainer.en, /NOVA 1/);
  assert.match(explainer.en, /unprocessed or minimally processed/i);
});

test("ทุก nova_group 1-4 ต้องมี template ของตัวเอง ไม่ใช้ค่าเดียวกันซ้ำ ทั้งสองภาษา", () => {
  const th = ([1, 2, 3, 4] as const).map((n) => buildUpfExplainer({ novaGroup: n, novaReason: null }).th);
  const en = ([1, 2, 3, 4] as const).map((n) => buildUpfExplainer({ novaGroup: n, novaReason: null }).en);
  assert.equal(new Set(th).size, 4);
  assert.equal(new Set(en).size, 4);
});

test("มี additives_tags จริง ต้องแจกแจงเป็น E-number ต่อท้าย template ทั้งสองภาษา (E-number เองไม่ต้องแปล)", () => {
  const explainer = buildUpfExplainer({ novaGroup: 4, novaReason: null, additivesTags: ["en:e322", "en:e471"] });
  assert.match(explainer.th, /E322, E471/);
  assert.match(explainer.en, /E322, E471/);
});

test("ไม่มี additives_tags ต้องไม่มีประโยคพ่วงท้าย ทั้งสองภาษา", () => {
  const explainer = buildUpfExplainer({ novaGroup: 2, novaReason: null, additivesTags: [] });
  assert.doesNotMatch(explainer.th, /พบวัตถุเจือปนอาหาร/);
  assert.doesNotMatch(explainer.en, /food additives/);
});

test("keyNotes: ไม่มี nutriments เลยและไม่มี additives (แถวจาก Gemini) ต้องได้ [] ไม่ใช่เดาค่า", () => {
  assert.deepEqual(buildKeyNotes({ nutriments: undefined, additivesTags: null }), []);
});

test("keyNotes: ไม่มี nutriments แต่มี additives_tags ก็ยังจัดหมวด additive ได้ตามปกติ — คืนเป็นรหัส (TranslationKey ฝั่ง frontend) ไม่ใช่ข้อความไทยสำเร็จรูป", () => {
  // การไม่มี nutriments บล็อกเฉพาะโน้ตที่มาจากเกณฑ์โภชนาการ ไม่ได้บล็อกโน้ตจาก additives_tags
  assert.deepEqual(buildKeyNotes({ nutriments: null, additivesTags: ["en:e471"] }), ["keyNoteAdditiveEmulsifier"]);
});

test("keyNotes: เกินเกณฑ์ UK FSA ต่อ 100g ต้องขึ้นรหัสที่ตรงกัน", () => {
  const notes = buildKeyNotes({
    nutriments: { "sugars_100g": 56.3, "salt_100g": 0.107, "saturated-fat_100g": 10.6, "fat_100g": 30.9 },
  });
  assert.ok(notes.includes("keyNoteHighSugar"));
  assert.ok(notes.includes("keyNoteHighSaturatedFat"));
  assert.ok(notes.includes("keyNoteHighFat"));
  assert.ok(!notes.includes("keyNoteHighSodium")); // 0.107 ต่ำกว่าเกณฑ์ 1.5
});

test("keyNotes: ไม่เกินเกณฑ์เลย ต้องได้ []", () => {
  assert.deepEqual(buildKeyNotes({ nutriments: { "sugars_100g": 1, "salt_100g": 0.1 } }), []);
});

test("keyNotes: จัดหมวด additive ตามช่วง E-number มาตรฐาน ไม่ซ้ำหมวดเดิม", () => {
  // e202/e211 = สารกันเสีย (200s), e471 = อิมัลซิไฟเออร์ (400s), e150c = สีผสมอาหาร (100s)
  const notes = buildKeyNotes({ additivesTags: ["en:e202", "en:e211", "en:e471", "en:e150c"] });
  assert.deepEqual(notes, ["keyNoteAdditivePreservative", "keyNoteAdditiveEmulsifier", "keyNoteAdditiveColorant"]);
});

test("keyNotes: tag ที่ parse เลขไม่ได้ ต้องข้ามไปเฉยๆ ไม่ throw", () => {
  assert.doesNotThrow(() => buildKeyNotes({ additivesTags: ["en:unknown-additive"] }));
});
