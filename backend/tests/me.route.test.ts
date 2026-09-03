import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";

import { meRouter } from "../src/routes/me";
import * as authLib from "../src/lib/auth";
import * as profileStore from "../src/services/profileStore";

/**
 * ทดสอบระดับ route จริง — spin up Express บน ephemeral port แล้วยิง fetch จริง เหมือน
 * scan.route.test.ts mock แค่จุดที่ยิงออกนอกเครื่องจริง (token verification ผ่าน lib/auth,
 * การอ่าน/เขียน Supabase ผ่าน services/profileStore) ที่เหลือเป็นโค้ดจริงทั้งหมด
 */
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", meRouter);
  return app;
}

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const server = makeApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("หา port ของ server ทดสอบไม่เจอ");

  try {
    await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const FAKE_PROFILE = {
  display_name: "จูลส์",
  age: 28,
  height_cm: 170,
  weight_kg: 72,
  target_weight_kg: 65,
  goal: "lose_weight",
  activity_level: "moderate",
  concerns: ["reduce_upf"],
  allergens_confirmed_at: "2026-09-02T00:00:00.000Z",
  gender: "female",
};

test("GET /api/me: ไม่ได้ส่ง token มา ต้อง 401 ไม่ใช่ 500 หรือคืนข้อมูลใครก็ไม่รู้", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 401);
    assert.equal(body.error, "unauthorized");
  });
});

test("GET /api/me: ล็อกอินแล้วแต่ยังไม่เคยบันทึกโปรไฟล์ ต้อง 404 ไม่ใช่ object เปล่าปลอมๆ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(profileStore, "getProfile", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 404);
    assert.equal(body.error, "profile_not_found");
  });
});

test("GET /api/me: มีโปรไฟล์อยู่แล้ว ต้องคืนฟิลด์ครบเป็น camelCase", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(profileStore, "getProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.displayName, "จูลส์");
    assert.equal(body.heightCm, 170);
    assert.equal(body.targetWeightKg, 65);
    assert.equal(body.goal, "lose_weight");
    assert.deepEqual(body.concerns, ["reduce_upf"]);
    assert.equal(body.allergensConfirmedAt, "2026-09-02T00:00:00.000Z");
    assert.equal(body.gender, "female");
  });
});

test("GET /api/me: มีโปรไฟล์แต่ยังไม่เคยตอบคำถามสารก่อภูมิแพ้ ต้องได้ allergensConfirmedAt เป็น null", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(profileStore, "getProfile", async () => ({ ...FAKE_PROFILE, allergens_confirmed_at: null }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.equal(body.allergensConfirmedAt, null);
  });
});

test("PUT /api/me: goal ไม่อยู่ใน 6 ค่าจริงจาก frontend/lib/goals.ts ต้อง 400 ไม่ใช่ปล่อยให้ Postgres CHECK พังดิบๆ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal: "become_a_dragon" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_goal");
    assert.equal(upsertSpy.mock.callCount(), 0, "ไม่ควรยิงไปที่ store เลยถ้า validate ไม่ผ่าน");
  });
});

test("PUT /api/me: gender ไม่อยู่ใน 3 ค่าจริงจาก about-you.tsx's GENDERS ต้อง 400 ไม่ใช่ปล่อยให้ Postgres CHECK พังดิบๆ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gender: "unspecified" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_gender");
    assert.equal(upsertSpy.mock.callCount(), 0, "ไม่ควรยิงไปที่ store เลยถ้า validate ไม่ผ่าน");
  });
});

test("PUT /api/me: gender เป็น 'other' ต้องผ่านเหมือนค่าอื่น — ไม่ใช่ error แค่สูตร Mifflin-St Jeor คำนวณให้ไม่ได้", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gender: "other" }),
    });

    assert.equal(res.status, 200);
    assert.equal(upsertSpy.mock.callCount(), 1);
    const [, patchArg] = upsertSpy.mock.calls[0].arguments as [string, Record<string, unknown>];
    assert.equal(patchArg.gender, "other");
  });
});

test("PUT /api/me: body ว่างหรือไม่มีฟิลด์ที่รู้จักเลย ต้อง 400 ไม่ใช่สร้างแถวโปรไฟล์เปล่าเงียบๆ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    // ทั้ง body ว่าง และพิมพ์ผิดเป็น snake_case (display_name แทน displayName) ต้องโดนจับเหมือนกัน
    for (const payload of [{}, { display_name: "จูลส์" }]) {
      const res = await fetch(`${baseUrl}/api/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as any;

      assert.equal(res.status, 400);
      assert.equal(body.error, "empty_patch");
    }
    assert.equal(upsertSpy.mock.callCount(), 0, "ไม่ควรสร้างแถวโปรไฟล์เปล่าเลยถ้าไม่มีฟิลด์ที่รู้จัก");
  });
});

test("PUT /api/me: ส่งมาแค่บางฟิลด์ ต้องส่งต่อเฉพาะฟิลด์ที่ส่งมาจริง ไม่ยัด field อื่นเป็น undefined/null ทับ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ age: 29 }),
    });

    assert.equal(res.status, 200);
    assert.equal(upsertSpy.mock.callCount(), 1);
    const [userIdArg, patchArg] = upsertSpy.mock.calls[0].arguments as [string, Record<string, unknown>];
    assert.equal(userIdArg, "user-1");
    assert.deepEqual(patchArg, { age: 29 }, "ไม่ควรมีฟิลด์อื่นปนมาใน patch เลย");
  });
});

test("GET /api/me/allergens: ไม่ได้ล็อกอิน ต้อง 401", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => null);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`);
    assert.equal(res.status, 401);
  });
});

test("GET /api/me/allergens: คืนรายการชื่อไทยตามที่ user_allergens เก็บไว้", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(authLib, "getUserAllergens", async () => ["นม", "กลูเตน"]);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`);
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.deepEqual(body.allergens, ["นม", "กลูเตน"]);
  });
});

test("PUT /api/me/allergens: ส่งมาไม่ใช่ array ของ string ต้อง 400", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergens: "นม" }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_allergens");
  });
});

test("PUT /api/me/allergens: ส่งชื่อที่ไม่ใช่ canonical (เช่น 'Milk') ต้อง 400 ไม่ใช่บันทึกเงียบๆ", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const replaceSpy = t.mock.method(authLib, "replaceUserAllergens", async () => {});

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergens: ["นม", "Milk"] }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 400);
    assert.equal(body.error, "invalid_allergens");
    assert.match(body.message, /Milk/);
    assert.equal(replaceSpy.mock.callCount(), 0, "ชื่อผิดรูปแบบต้องไม่หลุดลงฐานข้อมูลเลย");
  });
});

test("PUT /api/me/allergens: รายการ canonical ล้วนๆ (มีชื่อซ้ำ) ต้อง dedupe แล้วแทนที่ทั้งชุด", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const replaceSpy = t.mock.method(authLib, "replaceUserAllergens", async () => {});
  t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergens: ["นม", "กลูเตน", "นม"] }),
    });
    const body = (await res.json()) as any;

    assert.equal(res.status, 200);
    assert.deepEqual(body.allergens, ["นม", "กลูเตน"]);
    assert.equal(replaceSpy.mock.callCount(), 1);
    const [userIdArg, namesArg] = replaceSpy.mock.calls[0].arguments as [string, string[]];
    assert.equal(userIdArg, "user-1");
    assert.deepEqual(namesArg, ["นม", "กลูเตน"], "ต้อง dedupe ก่อนส่งลง store");
  });
});

test("PUT /api/me/allergens: สำเร็จแล้วต้องบันทึก allergens_confirmed_at เสมอ ไม่ว่าส่งรายการว่างหรือมีจริง", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  t.mock.method(authLib, "replaceUserAllergens", async () => {});
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    // ว่าง = "ตอบคำถามแล้ว ยืนยันว่าไม่มี" — ต้องยังบันทึกว่าตอบคำถามแล้วเหมือนกัน ไม่ใช่แค่ตอนมีรายการจริง
    const res = await fetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergens: [] }),
    });

    assert.equal(res.status, 200);
    assert.equal(upsertSpy.mock.callCount(), 1);
    const [userIdArg, patchArg] = upsertSpy.mock.calls[0].arguments as [string, Record<string, unknown>];
    assert.equal(userIdArg, "user-1");
    assert.ok(
      typeof patchArg.allergens_confirmed_at === "string" && patchArg.allergens_confirmed_at.length > 0,
      "ต้องส่ง allergens_confirmed_at เป็น timestamp จริง"
    );
  });
});

test("PUT /api/me/allergens: ชื่อผิดรูปแบบ (400) ต้องไม่บันทึก allergens_confirmed_at เลย", async (t) => {
  t.mock.method(authLib, "getUserIdFromRequest", async () => "user-1");
  const upsertSpy = t.mock.method(profileStore, "upsertProfile", async () => FAKE_PROFILE);

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/me/allergens`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergens: ["Milk"] }),
    });

    assert.equal(res.status, 400);
    assert.equal(upsertSpy.mock.callCount(), 0, "validate ไม่ผ่านต้องไม่ไปแตะ store เลย");
  });
});
