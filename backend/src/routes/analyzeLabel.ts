import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { saveToSupabase } from "../services/productLookup";
import { getUserIdFromRequest, resolveAllergenCheck } from "../lib/auth";
import { recordScan } from "../services/scanHistoryStore";
import { novaGroupToTrafficLight } from "../types";
import { buildImagePrompt, parseGeminiResponse } from "../services/geminiPrompt";
import { buildUpfExplainer, buildKeyNotes } from "../services/productExplainer";
import { requireEnv } from "../config/env";

// ชื่อเดียวกับที่ saveToSupabase() เขียนลง products.name_th จริงตอนไม่มีบาร์โค้ดให้ดูจากที่อื่น —
// ใช้ค่าเดียวกันตรงนี้เพื่อให้ scan_history's snapshot สอดคล้องกับสิ่งที่ products table เก็บจริง
const UNKNOWN_PRODUCT_NAME_TH = "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)";

export const analyzeLabelRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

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

analyzeLabelRouter.post("/analyze-label", upload.single("image"), async (req, res) => {
  const file = req.file;
  const { barcode } = req.body ?? {};

  if (!file) {
    return res.status(400).json({ error: "image_missing", message: "กรุณาแนบรูปภาพ" });
  }

  try {
    const model = geminiClient().getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent([
      buildImagePrompt(),
      { inlineData: { data: file.buffer.toString("base64"), mimeType: file.mimetype } },
    ]);

    const parsed = parseGeminiResponse(result.response.text());
    const novaGroup = parsed.novaGroup;
    const allergensInProduct = parsed.allergensInProduct;

    // Gemini อ่านจากฉลากจริง จึงถือว่าเชื่อถือได้ ต่างจาก tags ของ Open Food Facts
    const allergensVerified = true;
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
      await saveToSupabase({
        barcode,
        name: UNKNOWN_PRODUCT_NAME_TH,
        imageUrl: null,
        ingredients: response.ingredients,
        novaGroup: response.novaGroup,
        trafficLight: response.trafficLight,
        allergensInProduct,
        allergensVerified: true,
        source: "gemini",
      });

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
    return res.status(500).json({ error: "image_unreadable", message: "อ่านภาพไม่ออก กรุณาถ่ายใหม่ให้ชัดขึ้น" });
  }
});
