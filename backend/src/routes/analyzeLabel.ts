import { Router } from "express";
import multer from "multer";
import { supabase } from "../lib/supabase";
import { workLimit } from "../lib/requestLimits";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getUserIdFromRequest, resolveAllergenCheck } from "../lib/auth";
import { recordScan } from "../services/scanHistoryStore";
import { novaGroupToTrafficLight } from "../types";
import { buildImagePrompt, parseGeminiResponse } from "../services/geminiPrompt";
import { buildUpfExplainer, buildKeyNotes } from "../services/productExplainer";
import { requireEnv } from "../config/env";

// Display name for image-only scan history; image results never overwrite the catalog.
const UNKNOWN_PRODUCT_NAME_TH = "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)";

export const analyzeLabelRouter = Router();
const runAI = workLimit(3);
const imageRequests = new Map<string, { count: number; until: number }>();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 2 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) });

// สร้างตอนเรียกครั้งแรก ไม่ใช่ตอน import
// เพราะ requireEnv จะ throw ถ้าไม่มี key ซึ่งไม่ควรเกิดตอนโหลดโมดูล
// (assertServerEnv ใน index.ts ดักให้ตั้งแต่ตอน start อยู่แล้ว นี่คือด่านสำรอง)
let genAI: GoogleGenerativeAI | undefined;

function geminiClient(): GoogleGenerativeAI {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(requireEnv(["GEMINI_API_KEY"]).GEMINI_API_KEY);
  }

  return genAI;
}

analyzeLabelRouter.post("/analyze-label", async (req, res, next) => {
  try {
    const userId = await getUserIdFromRequest(req.headers.authorization);
    if (!userId) { res.status(401).json({ error: "unauthorized", message: "กรุณาเข้าสู่ระบบก่อนอ่านฉลากด้วย AI" }); return; }
    const now = Date.now();
    for (const [key, entry] of imageRequests) if (entry.until <= now) imageRequests.delete(key);
    const entry = imageRequests.get(userId) ?? { count: 0, until: now + 60000 };
    if (entry.count >= 5) { res.status(429).json({ error: "rate_limit", message: "วิเคราะห์หลายครั้งเกินไป กรุณารอ 1 นาที" }); return; }
    entry.count += 1;
    imageRequests.set(userId, entry);
    next();
  } catch { res.status(503).json({ error: "auth_unavailable", message: "ตรวจสอบบัญชีไม่ได้ กรุณาลองใหม่" }); }
}, (req, res, next) => {
  upload.single("image")(req, res, err => {
    if (err) { res.status(413).json({ error: "image_upload_invalid", message: "กรุณาใช้ภาพ JPEG/PNG/WebP ขนาดไม่เกิน 8 MB" }); return; }
    next();
  });
}, async (req, res) => {
  const file = req.file;
  const { barcode } = req.body ?? {};

  if (!file) {
    return res.status(400).json({ error: "image_missing", message: "กรุณาแนบรูปภาพ" });
  }

  try {
    // Persistent quota is mandatory in production. Fail closed if migration/config is missing.
    if (process.env.NODE_ENV === "production") {
      const userId = await getUserIdFromRequest(req.headers.authorization);
      if (!userId) return res.status(401).json({ error: "unauthorized" });
      const perUser = Number(process.env.AI_DAILY_USER_LIMIT || 20);
      const global = Number(process.env.AI_DAILY_GLOBAL_LIMIT || 200);
      if (![perUser, global].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error("invalid_quota_config");
      const { data: allowed, error } = await supabase.rpc("reserve_ai_call", { p_user_id: userId, p_user_limit: perUser, p_global_limit: global });
      if (error) throw new Error("quota_unavailable");
      if (allowed !== true) return res.status(429).json({ error: "daily_quota", message: "ครบโควตา AI ของวันนี้แล้ว กรุณาลองวันถัดไป" });
    }
    const model = geminiClient().getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-3.6-flash" });
    const result = await runAI(() => model.generateContent([
      buildImagePrompt(),
      { inlineData: { data: file.buffer.toString("base64"), mimeType: file.mimetype } },
    ], { timeout: 45000 }));

    const parsed = parseGeminiResponse(result.response.text());
    const novaGroup = parsed.novaGroup;
    const allergensInProduct = parsed.allergensInProduct;

    // AI is not proof that an allergen is absent, especially with an incomplete label.
    const allergensVerified = parsed.confidence === "high" && allergensInProduct.length > 0;
    const allergenCheck = await resolveAllergenCheck(
      req.headers.authorization,
      allergensInProduct,
      allergensVerified
    );

    // novaReasonEn/Th มาจาก Gemini ตรงๆ อยู่แล้ว (สองภาษา — ดู geminiPrompt.ts's OUTPUT_FORMAT)
    // buildUpfExplainer จึงคืนค่าเดิมกลับมาเฉยๆ (ไม่สร้าง template ทับ) — ใส่เป็น
    // upfExplainerEn/Th ด้วยเพื่อให้ response ทั้งสอง endpoint มีชื่อฟิลด์เดียวกัน ให้ frontend
    // อ่านแบบเดียวกันได้ไม่ว่าผลจะมาจาก /api/scan หรือ /api/analyze-label
    //
    // keyNotes เป็น [] เสมอสำหรับ endpoint นี้ — Gemini ไม่เคยให้ nutriments หรือ additives_tags
    // มาเลย (ดู geminiPrompt.ts's OUTPUT_FORMAT) ไม่ใช่บั๊ก แค่ยังไม่มีข้อมูลให้คำนวณจริง
    const upfExplainer = buildUpfExplainer({
      novaGroup,
      novaReason: { en: parsed.novaReasonEn, th: parsed.novaReasonTh },
    });
    const keyNotes = buildKeyNotes({ nutriments: null, additivesTags: undefined });

    const response = {
      ingredients: parsed.ingredients,
      novaGroup,
      trafficLight: novaGroupToTrafficLight(novaGroup),
      novaReasonEn: parsed.novaReasonEn,
      novaReasonTh: parsed.novaReasonTh,
      allergensInProduct,
      allergensVerified,
      allergenCheckStatus: allergenCheck.status,
      myAllergenMatches: allergenCheck.matches,
      confidence: parsed.confidence,
      rawText: parsed.rawText,
      upfExplainerEn: upfExplainer.en,
      upfExplainerTh: upfExplainer.th,
      keyNotes,
      // เป็น false เสมอสำหรับ endpoint นี้ — เหตุผลเดียวกับ keyNotes ด้านบน (Gemini ไม่เคยให้
      // nutriments มาเลย) ส่งมาตรงๆ ให้ frontend ไม่ต้องเดาว่า keyNotes: [] แปลว่าอะไร
      nutrimentsAvailable: false,
    };

    if (barcode) {
      // Never overwrite a shared catalog entry with an unverified image result.
      // Image analysis is returned to the caller without mutating product nutrition.

      // บันทึกประวัติการสแกน (K.6) เฉพาะตอนมี barcode เท่านั้น — scan_history.barcode เป็น not null
      // (003) และ endpoint นี้ไม่บังคับให้ส่ง barcode มาด้วยเสมอไป (โหมด AI Meal Scan ถ่ายรูปมื้ออาหาร
      // ทั่วไปที่ไม่มีบาร์โค้ดให้ระบุเลยก็เป็นไปได้จริง) ไม่มี barcode ก็ไม่มีอะไรให้ "จำไว้เพื่อดูซ้ำ"
      // ในความหมายเดียวกับที่ /api/scan ทำอยู่ — ข้าม ไม่ใช่ error
      //
      // ⚠️ เหตุผลเดียวกับ scan.ts: try/catch ทั้งก้อนนี้ต้องไม่ทำให้ response หลักพัง ผลวิเคราะห์ต้อง
      // ถึงผู้ใช้เสมอไม่ว่าการบันทึกประวัติจะสำเร็จหรือไม่
      //
      // product เก็บเป็น sub-object รูปแบบเดียวกับที่ /api/scan เก็บ (name/brand/novaGroup) ทั้งที่
      // endpoint นี้เองไม่มี product object ในตัว response จริง — ให้ scanHistoryResponse.ts (ฝั่ง
      // อ่าน) อ่านโครงสร้างเดียวกันได้ไม่ว่าแถวไหนมาจาก endpoint ไหน ไม่ต้องรู้จัก 2 รูปแบบแยกกัน
      try {
        const userId = await getUserIdFromRequest(req.headers.authorization);
        if (userId) {
          await recordScan(userId, barcode, {
            ...response,
            product: { name: UNKNOWN_PRODUCT_NAME_TH, brand: null, novaGroup: response.novaGroup },
          });
        }
      } catch (historyErr) {
        console.error("[analyze-label] บันทึกประวัติการสแกนไม่สำเร็จ (ไม่กระทบผลวิเคราะห์ที่ผู้ใช้เห็น)", historyErr);
      }
    }

    return res.status(200).json(response);
  } catch (err) {
    console.error("[analyze-label]", err);
    const status = (err as { status?: number }).status;
    if (status === 429) return res.status(503).json({ error: "ai_quota", message: "บริการ AI ถึงขีดจำกัดชั่วคราว กรุณาลองภายหลัง" });
    if (status === 401 || status === 403 || status === 404) return res.status(503).json({ error: "ai_configuration", message: "บริการ AI ยังไม่พร้อม ผู้ดูแลต้องตรวจการตั้งค่า" });
    return res.status(502).json({ error: "ai_analysis_failed", message: "วิเคราะห์ฉลากไม่สำเร็จ อาจเป็นภาพไม่ชัดหรือบริการ AI ขัดข้อง กรุณาลองใหม่" });
  }
});
