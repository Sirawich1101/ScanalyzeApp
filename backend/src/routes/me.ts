import { Router } from "express";
import { supabase } from "../lib/supabase";
import { revokeAppleAuthorization } from "../services/appleRevocation";

import { getUserAllergens, getUserIdFromRequest, replaceUserAllergens } from "../lib/auth";
import { isCanonicalAllergen } from "../lib/allergens";
import { getProfile, upsertProfile, type ProfileRow } from "../services/profileStore";

export const meRouter = Router();

// Identity comes only from a verified bearer token, never from a submitted user ID.
// User-linked tables reference auth.users with ON DELETE CASCADE.
meRouter.delete("/me", async (req, res) => {
  try {
    const userId = await getUserIdFromRequest(req.headers.authorization);
    if (!userId) return res.status(401).json({ error: "unauthorized" });
    if (req.body?.confirmation !== "DELETE_MY_ACCOUNT") {
      return res.status(400).json({ error: "confirmation_required" });
    }
    const { data, error: identityError } = await supabase.auth.admin.getUserById(userId);
    if (identityError || !data.user) return res.status(503).json({ error: "identity_unavailable" });
    const apple = data.user.identities?.find(identity => identity.provider === "apple");
    if (apple) {
      if (typeof req.body.appleAuthorizationCode !== "string") return res.status(400).json({ error: "apple_reauthentication_required" });
      await revokeAppleAuthorization(req.body.appleAuthorizationCode, apple.identity_data?.sub ?? apple.id);
    }
    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) return res.status(503).json({ error: "deletion_failed", message: "ลบบัญชีไม่สำเร็จ กรุณาลองใหม่" });
    return res.status(204).end();
  } catch {
    return res.status(503).json({ error: "deletion_failed", message: "ลบบัญชีไม่สำเร็จ กรุณาลองใหม่" });
  }
});

// ค่าจริงจาก frontend/lib/goals.ts (GOALS[].id) — ต้องตรงกับ CHECK constraint ของ
// migrations/005_user_profiles.sql แบบเป๊ะๆ ถ้าแก้ที่ไหนต้องแก้อีก 2 ที่ให้ตรงกันด้วย
const VALID_GOALS = [
  "lose_weight",
  "build_muscle",
  "maintain_health",
  "improve_energy",
  "better_sleep",
  "disease_prevention",
] as const;

// ตรงกับ id ใน frontend/app/about-you.tsx's GENDERS และ CHECK constraint ของ
// migrations/008_user_profiles_gender.sql แบบเป๊ะๆ — แก้ที่ไหนต้องแก้ให้ตรงกันทั้ง 3 ที่
const VALID_GENDERS = ["female", "male", "other"] as const;

function profileResponse(row: ProfileRow) {
  return {
    displayName: row.display_name,
    age: row.age,
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    targetWeightKg: row.target_weight_kg,
    goal: row.goal,
    activityLevel: row.activity_level,
    concerns: row.concerns,
    gender: row.gender,
    // null = ยังไม่เคยตอบคำถามสารก่อภูมิแพ้เลย — ใช้ตัดสินใจว่า session ที่ล็อกอินอยู่ควรกลับไป
    // ทำ onboarding ขั้นไหนต่อ ไม่ใช่แค่ resolveAllergenCheck ภายในเท่านั้น (ดู J.8)
    allergensConfirmedAt: row.allergens_confirmed_at,
  };
}

meRouter.get("/me", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  try {
    const profile = await getProfile(userId);

    // ผู้ใช้ใหม่ที่ยังไม่ทำ onboarding เลย — ไม่มีแถวโปรไฟล์จริงๆ ต่างจาก "มีแถวแต่ค่าเป็นค่าว่าง"
    // คืน 404 ไม่ใช่ object เปล่าปลอมๆ เพื่อให้ฝั่งเรียกแยกสองเคสนี้ออกจากกันได้
    if (!profile) {
      return res.status(404).json({ error: "profile_not_found", message: "ยังไม่มีโปรไฟล์ผู้ใช้นี้" });
    }

    return res.status(200).json(profileResponse(profile));
  } catch (err) {
    console.error("[me] อ่านโปรไฟล์ไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});

meRouter.put("/me", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  const body = req.body ?? {};

  if (body.goal !== undefined && !VALID_GOALS.includes(body.goal)) {
    return res.status(400).json({
      error: "invalid_goal",
      message: `goal ต้องเป็นหนึ่งใน: ${VALID_GOALS.join(", ")}`,
    });
  }

  if (body.gender !== undefined && !VALID_GENDERS.includes(body.gender)) {
    return res.status(400).json({
      error: "invalid_gender",
      message: `gender ต้องเป็นหนึ่งใน: ${VALID_GENDERS.join(", ")}`,
    });
  }

  // ส่งเฉพาะฟิลด์ที่ผู้ใช้ส่งมาจริง — ฟิลด์ที่ไม่ส่งต้องไม่ถูกเขียนทับด้วย null ตอน update
  const patch: Record<string, unknown> = {};
  if (body.displayName !== undefined) patch.display_name = body.displayName;
  if (body.age !== undefined) patch.age = body.age;
  if (body.heightCm !== undefined) patch.height_cm = body.heightCm;
  if (body.weightKg !== undefined) patch.weight_kg = body.weightKg;
  if (body.targetWeightKg !== undefined) patch.target_weight_kg = body.targetWeightKg;
  if (body.goal !== undefined) patch.goal = body.goal;
  if (body.activityLevel !== undefined) patch.activity_level = body.activityLevel;
  if (body.concerns !== undefined) patch.concerns = body.concerns;
  if (body.gender !== undefined) patch.gender = body.gender;

  // ไม่มีฟิลด์ที่รู้จักเลย (body ว่าง หรือพิมพ์ผิด เช่นส่ง "display_name" แทน "displayName") —
  // ต้อง 400 ไม่ใช่ปล่อยให้ upsert เขียนแค่ { user_id } ผ่านไปเงียบๆ เพราะนั่นจะสร้างแถวโปรไฟล์เปล่า
  // ให้ผู้ใช้ใหม่ทันที ทำให้ GET /api/me คืน 200 ทั้งที่ยังไม่เคยทำ onboarding จริง — เสีย signal
  // "มีโปรไฟล์หรือยัง" ที่ 404 ด้านบนตั้งใจให้ไว้
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({
      error: "empty_patch",
      message:
        "ต้องส่งอย่างน้อย 1 ฟิลด์: displayName, age, heightCm, weightKg, targetWeightKg, goal, activityLevel, concerns, gender",
    });
  }

  try {
    const profile = await upsertProfile(userId, patch);
    return res.status(200).json(profileResponse(profile));
  } catch (err) {
    console.error("[me] บันทึกโปรไฟล์ไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});

meRouter.get("/me/allergens", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  try {
    const allergens = await getUserAllergens(userId);
    return res.status(200).json({ allergens });
  } catch (err) {
    console.error("[me/allergens] อ่านสารก่อภูมิแพ้ไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});

meRouter.put("/me/allergens", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  const allergens = req.body?.allergens;
  if (!Array.isArray(allergens) || !allergens.every((a) => typeof a === "string")) {
    return res.status(400).json({
      error: "invalid_allergens",
      message: "allergens ต้องเป็น array ของชื่อสารก่อภูมิแพ้ (string[])",
    });
  }

  // ตาม docs/DECISION_user_allergens.md (ทางเลือก B): ด่านตรวจ canonical name อยู่ที่นี่
  // ก่อนเขียนลงตาราง — column ไม่มี check constraint จำกัดค่า ถ้าไม่ตรวจตรงนี้ชื่อผิดรูปแบบ
  // (เช่น "Milk") จะหลุดเข้าไปเงียบๆ แล้ว matchUserAllergens() จะจับคู่ไม่เจอโดยไม่มีใครรู้
  const unique = Array.from(new Set(allergens));
  const invalid = unique.filter((name) => !isCanonicalAllergen(name));
  if (invalid.length > 0) {
    return res.status(400).json({
      error: "invalid_allergens",
      message: `ไม่รู้จักสารก่อภูมิแพ้: ${invalid.join(", ")} — ต้องเป็นชื่อไทยตาม canonical เท่านั้น`,
    });
  }

  try {
    // PUT = แทนที่ทั้งชุด ไม่ใช่ merge
    await replaceUserAllergens(userId, unique);
    // ต้องบันทึกว่า "ตอบคำถามข้อนี้แล้ว" แยกจากค่าที่ตอบ ไม่ว่า unique จะว่างหรือมีจริง — ไม่งั้นส่ง []
    // (ยืนยันว่าไม่มีสารก่อภูมิแพ้เลยจริงๆ) จะแยกไม่ออกจาก "ยังไม่เคยถูกถามเลย" ที่ resolveAllergenCheck
    // (lib/auth.ts) ต้องใช้แยกสองเคสนี้ — ดู migrations/007_user_profiles_allergens_confirmed.sql
    await upsertProfile(userId, { allergens_confirmed_at: new Date().toISOString() });
    return res.status(200).json({ allergens: unique });
  } catch (err) {
    console.error("[me/allergens] บันทึกสารก่อภูมิแพ้ไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
