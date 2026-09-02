import assert from "node:assert/strict";
import { test } from "node:test";

import { decideAllergenCheck, matchUserAllergens } from "../src/lib/auth";

test("พบสารที่ผู้ใช้แพ้ในสินค้า", () => {
  assert.deepEqual(matchUserAllergens(["นม", "กลูเตน"], ["นม"]), ["นม"]);
});

test("ตรวจแล้วไม่พบ ต้องได้ [] ไม่ใช่ค่าอื่น", () => {
  // [] มีความหมายเฉพาะเจาะจงมากใน API contract: "ตรวจแล้วจริง และไม่พบ"
  // ต่างจาก null ที่แปลว่า "ตรวจไม่ได้" — frontend ใช้สองค่านี้ตัดสินใจคนละแบบ
  assert.deepEqual(matchUserAllergens(["ถั่วเหลือง"], ["นม"]), []);
});

test("ผู้ใช้ไม่ได้ระบุว่าแพ้อะไร ต้องไม่เตือนมั่ว", () => {
  assert.deepEqual(matchUserAllergens(["นม", "กลูเตน"], []), []);
});

test("สินค้าไม่มีสารก่อภูมิแพ้ ก็ต้องไม่พบ", () => {
  assert.deepEqual(matchUserAllergens([], ["นม"]), []);
});

test("ไม่สนตัวพิมพ์เล็กใหญ่และช่องว่างหัวท้าย และคืนข้อความตามที่สินค้าเขียน", () => {
  // เผื่อข้อมูลที่ผู้ใช้พิมพ์เองมีช่องว่างหรือตัวพิมพ์ไม่ตรง
  // ผลที่คืนต้องเป็นข้อความของ "สินค้า" เพราะเป็นสิ่งที่จะแสดงให้ผู้ใช้เห็น
  assert.deepEqual(matchUserAllergens(["Milk"], ["  milk  "]), ["Milk"]);
  assert.deepEqual(matchUserAllergens(["  นม  "], ["นม"]), ["  นม  "]);
});

test("พบหลายชนิดพร้อมกัน เรียงตามที่สินค้าระบุ", () => {
  const product = ["กลูเตน", "ไข่", "ถั่วเหลือง", "ซัลไฟต์"];
  const user = ["ถั่วเหลือง", "กลูเตน"];

  assert.deepEqual(matchUserAllergens(product, user), ["กลูเตน", "ถั่วเหลือง"]);
});

test("เคสจริงที่เคยเป็นช่องโหว่: ซอสถั่วเหลืองกับคนแพ้ถั่วเหลือง", () => {
  // ซอส Maggi (8850124065407) ระบุถั่วเหลืองในส่วนผสมภาษาไทยชัดเจน
  // แต่ allergens_tags ของ Open Food Facts เป็น [] — ดู docs/PROJECT_STATE.md หัวข้อ 5
  //
  // การจับคู่ต้องทำงานเมื่อได้ข้อมูลที่เชื่อถือได้ (จาก Gemini อ่านฉลาก)
  // ส่วนกรณีที่แหล่งข้อมูลไม่ระบุ resolveAllergenCheck จะคืน status "source_unreliable"
  // พร้อม matches = null ไม่ใช่ [] เพื่อไม่ให้แอปบอกว่าปลอดภัย
  const fromLabelPhoto = ["แป้งสาลี", "ไข่", "ถั่วเหลือง", "ซัลไฟต์"];

  assert.deepEqual(matchUserAllergens(fromLabelPhoto, ["ถั่วเหลือง"]), ["ถั่วเหลือง"]);
});

// ── decideAllergenCheck (ตารางตัดสินใจของ resolveAllergenCheck หลังดึงข้อมูลมาแล้ว) ──

test("decideAllergenCheck: allergensVerified เป็น false ต้องได้ source_unreliable ไม่ว่ารายการผู้ใช้จะเป็นอะไร", () => {
  assert.deepEqual(decideAllergenCheck(["นม"], false, [], null), {
    status: "source_unreliable",
    matches: null,
  });
  assert.deepEqual(decideAllergenCheck(["นม"], false, ["นม"], "2026-09-02T00:00:00.000Z"), {
    status: "source_unreliable",
    matches: null,
  });
});

test("decideAllergenCheck: รายการว่าง และยังไม่เคยตอบคำถามเลย (allergensConfirmedAt เป็น null) ต้องได้ no_allergen_profile", () => {
  assert.deepEqual(decideAllergenCheck(["นม"], true, [], null), {
    status: "no_allergen_profile",
    matches: null,
  });
});

test("decideAllergenCheck: เคสจริงที่เพิ่งแก้ — รายการว่างแต่เคยตอบคำถามแล้วว่าไม่มี (allergensConfirmedAt มีค่า) ต้องได้ checked/[] ไม่ใช่ no_allergen_profile", () => {
  // สินค้านม บาร์โค้ด 8859473101316 — ผู้ใช้ที่ตอบคำถามสารก่อภูมิแพ้อย่างซื่อสัตย์ว่า "ไม่มี" ต้องเห็น
  // "ไม่พบสารก่อภูมิแพ้" (checked, matches: []) ไม่ใช่ "ยังไม่ได้ตั้งค่ารายการ" ทั้งที่ตอบไปแล้วจริง
  assert.deepEqual(decideAllergenCheck(["นม"], true, [], "2026-09-02T00:00:00.000Z"), {
    status: "checked",
    matches: [],
  });
});

test("decideAllergenCheck: มีรายการจริง ต้องได้ checked พร้อมผลจับคู่จริง โดยไม่สนใจ allergensConfirmedAt", () => {
  assert.deepEqual(decideAllergenCheck(["นม", "กลูเตน"], true, ["นม"], null), {
    status: "checked",
    matches: ["นม"],
  });
});
