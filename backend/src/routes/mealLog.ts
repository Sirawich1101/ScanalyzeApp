import { Router } from "express";
import { createHash } from "node:crypto";
import { getServingOptions, selectServing } from "../services/servingOptions";
import { searchOpenFoodFacts, saveToSupabase, ProductLookupUnavailable } from "../services/productLookup";

import { getUserIdFromRequest } from "../lib/auth";
import {
  computeNutritionBasis,
  findProductByBarcode,
  findMealLogRequest,
  getMealLogEntriesForRange,
  insertMealLogEntry,
} from "../services/mealLogStore";
import { buildMealLogResponse, parseDateParam, todayInBangkok } from "../services/mealLogSummary";
import { verifyLabelMealReceipt } from "../services/labelMealReceipt";

export const mealLogRouter = Router();
const versionOf = (options: unknown) => createHash("sha256").update(JSON.stringify(options)).digest("hex");
// A scan can succeed even if its best-effort catalog write failed. Recover that public
// product cache here so the meal-log FK does not leave an otherwise valid scan stranded.
async function mealProduct(barcode: string) {
  const existing = await findProductByBarcode(barcode);
  if (existing || !/^\d{8,14}$/.test(barcode)) return existing;
  const found = await searchOpenFoodFacts(barcode);
  if (!found) return null;
  await saveToSupabase(found);
  return findProductByBarcode(barcode);
}
const receipt = (entry: any) => ({ id: entry.id, barcode: entry.barcode, portions: entry.portions,
  mealType: entry.meal_type, time: entry.logged_at });

/** Private label entries require no shared catalog record and never change one. */
mealLogRouter.post("/meal-log/label", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "unauthorized" });
  const { labelLogToken, name, amountQuantity, amountUnit, mealType, requestId, confirmed } = req.body ?? {};
  if (confirmed !== true || typeof name !== "string" || !name.trim() || name.trim().length > 160 ||
    typeof amountQuantity !== "number" || !Number.isFinite(amountQuantity) || amountQuantity <= 0 || amountQuantity > 100000 ||
    !["g", "ml"].includes(amountUnit) || !["breakfast", "lunch", "dinner", "snack"].includes(mealType) ||
    typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return res.status(400).json({ error: "invalid_label_meal", message: "ตรวจชื่อ ปริมาณ หน่วย และยืนยันฉลากก่อนบันทึก" });
  }
  try {
    const label = verifyLabelMealReceipt(labelLogToken, userId, true);
    if (label.nutrition && label.nutrition.unit !== amountUnit) {
      return res.status(400).json({ error: "invalid_label_meal", message: "ใช้หน่วยเดียวกับตารางโภชนาการ" });
    }
    const metadata = { source: "label", name: name.trim(), barcode: label.barcode,
      nova: label.nova, confidence: label.confidence, analysisId: label.id };
    const replay = async () => {
      const entry = await findMealLogRequest(userId, requestId);
      if (!entry) return null;
      const saved = entry.nutrition_snapshot?._labelProduct as typeof metadata | undefined;
      if (entry.barcode !== null || entry.meal_type !== mealType || Number(entry.portions) !== 1 ||
        entry.nutrition_basis !== "serving" || Number(entry.basis_quantity) !== amountQuantity || entry.basis_quantity_unit !== amountUnit ||
        saved?.analysisId !== label.id || saved?.name !== metadata.name) {
        throw Object.assign(new Error("request_conflict"), { code: "request_conflict" });
      }
      return entry;
    };
    const existing = await replay();
    if (existing) return res.status(200).json(receipt(existing));
    verifyLabelMealReceipt(labelLogToken, userId); // expired receipts may recover, but not create meals
    const basis = { nutritionBasis: "serving" as const, basisQuantity: amountQuantity, basisQuantityUnit: amountUnit,
      nutritionSnapshot: { ...(label.nutrition?.per100Nutrients ?? {}), _labelProduct: metadata } };
    try {
      const entry = await insertMealLogEntry(userId, null, 1, mealType, basis, requestId);
      return res.status(201).json(receipt(entry));
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        const saved = await replay();
        if (saved) return res.status(200).json(receipt(saved));
      }
      throw error;
    }
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "label_receipt_invalid") return res.status(400).json({ error: code, message: "ผลฉลากหมดอายุหรือใช้กับบัญชีนี้ไม่ได้ กรุณาถ่ายฉลากใหม่" });
    if (code === "request_conflict") return res.status(409).json({ error: code, message: "รายการนี้มีข้อมูลอื่นแล้ว กรุณาเปิดหน้าบันทึกใหม่" });
    return res.status(503).json({ error: "label_save_unavailable", message: "บันทึกไม่ได้ชั่วคราว กรุณาลองใหม่" });
  }
});

mealLogRouter.get("/meal-log/serving-options/:barcode", async (req, res) => {
  try {
    const product = await mealProduct(req.params.barcode);
    if (!product) return res.status(404).json({ error: "product_not_found", message: "ไม่พบสินค้า" });
    const options = await getServingOptions(product);
    return res.json({ ...options, version: versionOf(options) });
  } catch {
    return res.status(503).json({ error: "serving_unavailable", message: "โหลดหน่วยบริโภคไม่ได้ กรุณาลองใหม่" });
  }
});

mealLogRouter.get("/meal-log", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  const dateParam = typeof req.query.date === "string" ? req.query.date : todayInBangkok();
  const range = parseDateParam(dateParam);
  if (!range) {
    return res.status(400).json({ error: "invalid_date", message: "date ต้องอยู่ในรูปแบบ YYYY-MM-DD" });
  }

  try {
    const rows = await getMealLogEntriesForRange(userId, range.startUTC, range.endUTC);
    return res.status(200).json(buildMealLogResponse(dateParam, rows));
  } catch (err) {
    console.error("[meal-log] อ่านบันทึกการกินไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});

mealLogRouter.post("/meal-log", async (req, res) => {
  const userId = await getUserIdFromRequest(req.headers.authorization);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนใช้งาน" });
  }

  const { barcode, portions, mealType, servingMode, packageQuantity, servingVersion, amountQuantity, amountUnit, requestId } = req.body ?? {};
  if (servingMode !== undefined && !["serving", "package", "amount"].includes(servingMode)) {
    return res.status(400).json({ error: "invalid_serving", message: "เลือกวิธีระบุปริมาณอาหารให้ถูกต้อง" });
  }
  if (mealType != null && !["breakfast", "lunch", "dinner", "snack"].includes(mealType)) {
    return res.status(400).json({ error: "invalid_meal_type", message: "เลือกประเภทมื้ออาหารให้ถูกต้อง" });
  }
  if (requestId !== undefined && (typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))) {
    return res.status(400).json({ error: "invalid_request_id", message: "รหัสรายการไม่ถูกต้อง" });
  }
  if (portions !== undefined && (typeof portions !== "number" || !Number.isFinite(portions) || portions <= 0 || portions > 20)) {
    return res.status(400).json({ error: "invalid_portions", message: "จำนวนที่กินต้องมากกว่า 0 และไม่เกิน 20" });
  }

  if (!barcode || typeof barcode !== "string") {
    return res.status(400).json({ error: "invalid_barcode", message: "รูปแบบบาร์โค้ดไม่ถูกต้อง" });
  }

  try {
    const replay = async () => {
      if (!requestId) return null;
      const entry = await findMealLogRequest(userId, requestId);
      if (!entry) return null;
      const matches = entry.barcode === barcode && Number(entry.portions) === (portions ?? 1) && entry.meal_type === (mealType ?? null) &&
        (servingMode !== "package" || (entry.nutrition_basis === "package" && entry.basis_quantity === packageQuantity)) &&
        (servingMode !== "amount" || (entry.nutrition_basis === "serving" && entry.basis_quantity === amountQuantity && entry.basis_quantity_unit === amountUnit)) &&
        (servingMode !== "serving" || entry.nutrition_basis === "serving");
      if (!matches) throw Object.assign(new Error("request_conflict"), { code: "request_conflict" });
      return entry;
    };
    const existing = await replay();
    if (existing) return res.status(200).json(receipt(existing));
    const product = await mealProduct(barcode);

    // เช็กก่อน insert แทนปล่อยให้ FK violation ดิบๆ หลุดออกไป — ต่างจาก scan_history (003) ที่ไม่
    // ผูก FK เพราะ "สแกนไม่เจอ" เป็นเคสปกติ แต่ meal_log_entries (006) ยึดตามสเปกว่าต้องมีสินค้าอยู่
    // ในแคตตาล็อกแล้วเท่านั้นถึงจะบันทึกมื้ออาหารได้
    if (!product) {
      return res.status(400).json({
        error: "product_not_found",
        message: "ไม่พบข้อมูลสินค้า กรุณาถ่ายฉลากเพื่อบันทึกอาหารเฉพาะบัญชีคุณ",
      });
    }

    // ตัดสินใจฐานการคำนวณ "ตอนนี้เลย" จาก product ที่เพิ่ง query มา ไม่ใช่ปล่อยให้อ่านย้อนหลังทีหลัง
    // ต้องเดาว่าตอนบันทึกจริงรู้ขนาดบรรจุภัณฑ์ไหม (ดูเหตุผลยาวใน migration 009)
    let basis = computeNutritionBasis(product);
    if (servingMode !== undefined) {
      const options = await getServingOptions(product);
      if (servingVersion !== versionOf(options)) {
        return res.status(409).json({ error: "serving_changed", message: "ข้อมูลหน่วยบริโภคเปลี่ยน กรุณาปิดแล้วเปิดหน้าบันทึกใหม่" });
      }
      try { basis = selectServing(options, servingMode, packageQuantity, amountQuantity, amountUnit); }
      catch (err) {
        return res.status(400).json({ error: "invalid_serving", message: (err as Error).message });
      }
    }
    try {
      const entry = await insertMealLogEntry(userId, barcode, portions ?? 1, mealType ?? null, basis, requestId);
      return res.status(201).json(receipt(entry));
    } catch (error) {
      // Concurrent retries share a UUID primary key; only one can insert, even across instances.
      if (requestId && (error as { code?: string }).code === "23505") {
        const saved = await replay();
        if (saved) return res.status(200).json(receipt(saved));
      }
      throw error;
    }
  } catch (err) {
    console.error("[meal-log] เพิ่มบันทึกการกินไม่สำเร็จ", err);
    if (err instanceof ProductLookupUnavailable) {
      return res.status(503).json({ error: "product_lookup_unavailable", message: "เชื่อมต่อข้อมูลอาหารไม่ได้ กรุณาลองใหม่" });
    }
    if ((err as { code?: string }).code === "request_conflict") {
      return res.status(409).json({ error: "request_conflict", message: "รหัสรายการนี้ถูกใช้กับข้อมูลอื่นแล้ว กรุณาเปิดหน้าบันทึกใหม่" });
    }
    if ((err as { code?: string }).code === "PGRST204" || (err as { code?: string }).code === "23514") {
      return res.status(503).json({ error: "migration_required", message: "ระบบหน่วยบริโภคยังไม่พร้อม กรุณาให้ผู้ดูแลรัน migration 010 ก่อนบันทึก" });
    }
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
