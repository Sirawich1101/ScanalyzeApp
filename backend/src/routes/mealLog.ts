import { Router } from "express";

import { getUserIdFromRequest } from "../lib/auth";
import {
  computeNutritionBasis,
  findProductByBarcode,
  getMealLogEntriesForRange,
  insertMealLogEntry,
} from "../services/mealLogStore";
import { buildMealLogResponse, parseDateParam, todayInBangkok } from "../services/mealLogSummary";

export const mealLogRouter = Router();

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

  const { barcode, portions, mealType } = req.body ?? {};

  if (!barcode || typeof barcode !== "string") {
    return res.status(400).json({ error: "invalid_barcode", message: "รูปแบบบาร์โค้ดไม่ถูกต้อง" });
  }

  try {
    const product = await findProductByBarcode(barcode);

    // เช็กก่อน insert แทนปล่อยให้ FK violation ดิบๆ หลุดออกไป — ต่างจาก scan_history (003) ที่ไม่
    // ผูก FK เพราะ "สแกนไม่เจอ" เป็นเคสปกติ แต่ meal_log_entries (006) ยึดตามสเปกว่าต้องมีสินค้าอยู่
    // ในแคตตาล็อกแล้วเท่านั้นถึงจะบันทึกมื้ออาหารได้
    if (!product) {
      return res.status(400).json({
        error: "product_not_found",
        message: "ไม่พบสินค้านี้ในระบบ — ต้องสแกนหรือถ่ายรูปฉลากให้บันทึกลงแคตตาล็อกก่อน",
      });
    }

    // ตัดสินใจฐานการคำนวณ "ตอนนี้เลย" จาก product ที่เพิ่ง query มา ไม่ใช่ปล่อยให้อ่านย้อนหลังทีหลัง
    // ต้องเดาว่าตอนบันทึกจริงรู้ขนาดบรรจุภัณฑ์ไหม (ดูเหตุผลยาวใน migration 009)
    const basis = computeNutritionBasis(product);
    const entry = await insertMealLogEntry(userId, barcode, portions ?? 1, mealType ?? null, basis);

    return res.status(201).json({
      id: entry.id,
      barcode: entry.barcode,
      portions: entry.portions,
      mealType: entry.meal_type,
      time: entry.logged_at,
    });
  } catch (err) {
    console.error("[meal-log] เพิ่มบันทึกการกินไม่สำเร็จ", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
