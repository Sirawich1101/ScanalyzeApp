import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { saveToSupabase } from "../services/productLookup";
import { resolveAllergenCheck } from "../lib/auth";
import { novaGroupToTrafficLight } from "../types";
import { buildImagePrompt, parseGeminiResponse } from "../services/geminiPrompt";
import { buildUpfExplainer, buildKeyNotes } from "../services/productExplainer";
import { requireEnv } from "../config/env";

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
        name: "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)",
        imageUrl: null,
        ingredients: response.ingredients,
        novaGroup: response.novaGroup,
        trafficLight: response.trafficLight,
        allergensInProduct,
        allergensVerified: true,
        source: "gemini",
      });
    }

    return res.status(200).json(response);
  } catch (err) {
    console.error("[analyze-label]", err);
    return res.status(500).json({ error: "image_unreadable", message: "อ่านภาพไม่ออก กรุณาถ่ายใหม่ให้ชัดขึ้น" });
  }
});
