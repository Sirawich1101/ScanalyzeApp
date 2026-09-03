import assert from "node:assert/strict";
import { test } from "node:test";

import { buildKeyNotes } from "../src/services/productExplainer";

// ข้าม package ไปหา frontend ตรงๆ — translations.ts เป็น object literal ล้วนๆ ไม่มี import ของ
// ตัวเองเลย (ไม่พึ่ง React/React Native) ts-node/register (ที่ `npm test` ใช้อยู่แล้ว) คอมไพล์ให้ตรงๆ
// ไม่ต้องมี build step หรือ path mapping พิเศษเพิ่ม
//
// require() ธรรมดา ไม่ใช่ ES `import` — ไฟล์นี้อยู่นอก backend/tsconfig.json's rootDir โดยสมบูรณ์
// (คนละ package) `import` แบบ static จะทำให้ tsc ดึงไฟล์นี้เข้า Program แล้วเจอ TS6059 (ดูคอมเมนต์
// เรื่อง rootDir ใน tsconfig.typecheck.json) ส่วน require() ที่ไม่ได้ผูก type ไว้ (แค่ NodeRequire
// generic จาก @types/node) tsc จะไม่ resolve ไฟล์เป้าหมายเลย จึงไม่โดน rootDir check — รันได้จริง
// ตอน `npm test` เพราะ ts-node/register compile ทีละไฟล์ ไม่ได้ใช้ tsconfig.typecheck.json ของ
// backend อยู่แล้ว
const { en, th } = require("../../frontend/lib/i18n/translations") as {
  en: Record<string, string>;
  th: Record<string, string>;
};

/**
 * Contract ข้าม package: ทุกโค้ดที่ buildKeyNotes() (backend) คืนได้จริง ต้องมี key ตรงกันเป๊ะใน
 * translations.ts (frontend) ทั้งสองภาษา — ไม่มีอะไรบังคับความสอดคล้องนี้ตอน compile เลย ฝั่ง backend
 * เป็น string literal ธรรมดา ฝั่ง frontend รับด้วย `t(note as TranslationKey)` ซึ่ง cast ทิ้ง
 * type-check ทิ้งไปตรงๆ (ดูคอมเมนต์ที่ product-analysis.tsx) พิมพ์ผิดฝั่งไหนก็ตามผ่าน tsc/lint ทั้งคู่
 * ได้สบายๆ แล้วไปโผล่เป็นข้อความว่างเปล่าบนจอจริงเท่านั้น (t() คืน undefined เงียบๆ ไม่มี throw) —
 * เทสนี้จับให้ก่อน ไม่ต้องรอไปเจอตอน demo
 *
 * โค้ดที่เช็คมาจากการยิง buildKeyNotes() ด้วย input สังเคราะห์ให้ครบทุกเงื่อนไขจริง ไม่ได้ hardcode
 * รายชื่อโค้ดแยกไว้เอง — ถ้าทำแบบนั้นจะกลายเป็นลิสต์ที่สามที่ต้อง sync เอง ย้อนกลับไปเป็นปัญหาเดิมที่
 * เทสนี้ตั้งใจจะปิด
 */
test("ทุก keyNotes code ที่ backend คืนได้จริง ต้องมี key ตรงกันใน translations.ts ทั้ง en และ th", () => {
  const highNutrientNotes = buildKeyNotes({
    nutriments: {
      fat_100g: 100,
      "saturated-fat_100g": 100,
      sugars_100g: 100,
      salt_100g: 100,
    },
    additivesTags: [],
  });

  const additiveCategoryNotes = buildKeyNotes({
    nutriments: null,
    additivesTags: [
      "en:e100", // colorant   100-199
      "en:e200", // preservative 200-299
      "en:e300", // antioxidant  300-399
      "en:e400", // emulsifier   400-499
      "en:e500", // acidity regulator 500-599
      "en:e600", // flavor enhancer   600-699
      "en:e900", // sweetener/glaze   900-999
    ],
  });

  const codes = new Set([...highNutrientNotes, ...additiveCategoryNotes]);

  // เช็คว่า input สังเคราะห์ข้างบนยังยิงได้ครบทุกเงื่อนไขจริงอยู่ (11 = 4 threshold + 7 E-number
  // range ณ ตอนเขียนเทสนี้) — ถ้าตัวเลขนี้ลดลง แปลว่าโค้ดผลิตภัณฑ์เปลี่ยนแล้วต้องอัปเดต input ด้านบน
  // ไม่ใช่ตัวเลขนี้ ไม่งั้นเทสนี้จะเงียบและพลาดโค้ดใหม่ที่ยังไม่เคยเช็ค
  assert.equal(codes.size, 11, `synthesize ได้ ${codes.size} โค้ด คาดไว้ 11 — เช็ค threshold/E-number ranges ในเทสนี้ให้ตรงกับ productExplainer.ts`);

  for (const code of codes) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(en, code),
      `keyNotes code "${code}" ที่ backend คืนได้จริง ไม่มี key ตรงกันใน translations.ts (en)`,
    );
    assert.ok(
      Object.prototype.hasOwnProperty.call(th, code),
      `keyNotes code "${code}" ที่ backend คืนได้จริง ไม่มี key ตรงกันใน translations.ts (th)`,
    );
  }
});
