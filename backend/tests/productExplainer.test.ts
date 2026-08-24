import assert from "node:assert/strict";
import { test } from "node:test";

import { buildUpfExplainer, buildKeyNotes } from "../src/services/productExplainer";

test("มี novaReason จาก Gemini อยู่แล้ว ต้องใช้ตรงๆ ไม่สร้าง template ทับ", () => {
  const explainer = buildUpfExplainer({
    novaGroup: 4,
    novaReason: "พบผงชูรสและสารกันเสีย จึงจัดเป็น NOVA 4",
    additivesTags: ["en:e621"],
  });
  assert.equal(explainer, "พบผงชูรสและสารกันเสีย จึงจัดเป็น NOVA 4");
});

test("ไม่มี novaReason (แถวจาก OFF) ต้องเติมจาก template ตาม nova_group", () => {
  const explainer = buildUpfExplainer({ novaGroup: 1, novaReason: null, additivesTags: [] });
  assert.match(explainer, /NOVA 1/);
  assert.match(explainer, /ไม่แปรรูปหรือแปรรูปน้อยมาก/);
});

test("ทุก nova_group 1-4 ต้องมี template ของตัวเอง ไม่ใช้ค่าเดียวกันซ้ำ", () => {
  const texts = ([1, 2, 3, 4] as const).map((n) => buildUpfExplainer({ novaGroup: n, novaReason: null }));
  assert.equal(new Set(texts).size, 4);
});

test("มี additives_tags จริง ต้องแจกแจงเป็น E-number ต่อท้าย template", () => {
  const explainer = buildUpfExplainer({ novaGroup: 4, novaReason: null, additivesTags: ["en:e322", "en:e471"] });
  assert.match(explainer, /E322, E471/);
});

test("ไม่มี additives_tags ต้องไม่มีประโยคพ่วงท้าย", () => {
  const explainer = buildUpfExplainer({ novaGroup: 2, novaReason: null, additivesTags: [] });
  assert.doesNotMatch(explainer, /พบวัตถุเจือปนอาหาร/);
});

test("keyNotes: ไม่มี nutriments เลยและไม่มี additives (แถวจาก Gemini) ต้องได้ [] ไม่ใช่เดาค่า", () => {
  assert.deepEqual(buildKeyNotes({ nutriments: undefined, additivesTags: null }), []);
});

test("keyNotes: ไม่มี nutriments แต่มี additives_tags ก็ยังจัดหมวด additive ได้ตามปกติ", () => {
  // การไม่มี nutriments บล็อกเฉพาะโน้ตที่มาจากเกณฑ์โภชนาการ ไม่ได้บล็อกโน้ตจาก additives_tags
  assert.deepEqual(buildKeyNotes({ nutriments: null, additivesTags: ["en:e471"] }), [
    "มีอิมัลซิไฟเออร์/สารเพิ่มความคงตัว",
  ]);
});

test("keyNotes: เกินเกณฑ์ UK FSA ต่อ 100g ต้องขึ้นโน้ตที่ตรงกัน", () => {
  const notes = buildKeyNotes({
    nutriments: { "sugars_100g": 56.3, "salt_100g": 0.107, "saturated-fat_100g": 10.6, "fat_100g": 30.9 },
  });
  assert.ok(notes.includes("น้ำตาลสูง"));
  assert.ok(notes.includes("ไขมันอิ่มตัวสูง"));
  assert.ok(notes.includes("ไขมันสูง"));
  assert.ok(!notes.includes("โซเดียม/เกลือสูง")); // 0.107 ต่ำกว่าเกณฑ์ 1.5
});

test("keyNotes: ไม่เกินเกณฑ์เลย ต้องได้ []", () => {
  assert.deepEqual(buildKeyNotes({ nutriments: { "sugars_100g": 1, "salt_100g": 0.1 } }), []);
});

test("keyNotes: จัดหมวด additive ตามช่วง E-number มาตรฐาน ไม่ซ้ำหมวดเดิม", () => {
  // e202/e211 = สารกันเสีย (200s), e471 = อิมัลซิไฟเออร์ (400s), e150c = สีผสมอาหาร (100s)
  const notes = buildKeyNotes({ additivesTags: ["en:e202", "en:e211", "en:e471", "en:e150c"] });
  assert.deepEqual(notes, ["มีสารกันเสีย", "มีอิมัลซิไฟเออร์/สารเพิ่มความคงตัว", "มีสีผสมอาหาร"]);
});

test("keyNotes: tag ที่ parse เลขไม่ได้ ต้องข้ามไปเฉยๆ ไม่ throw", () => {
  assert.doesNotThrow(() => buildKeyNotes({ additivesTags: ["en:unknown-additive"] }));
});
