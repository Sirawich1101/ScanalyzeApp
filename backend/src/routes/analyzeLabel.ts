import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { saveToSupabase } from "../services/productLookup";
import { resolveAllergenCheck } from "../lib/auth";
import { novaGroupToTrafficLight, NovaGroup } from "../types";

export const analyzeLabelRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

// TODO(Phase 3.2): ปรับ prompt นี้ตามเกณฑ์ UPF Score ของงานวิจัยทีม (master plan 3.3)
const PROMPT = `อ่านภาพฉลากอาหารนี้ (ภาษาไทย) แล้วตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่น รูปแบบ:
{
  "ingredients": string[],
  "novaGroup": 1 | 2 | 3 | 4,
  "allergensInProduct": string[],
  "rawText": string
}`;

analyzeLabelRouter.post("/analyze-label", upload.single("image"), async (req, res) => {
  const file = req.file;
  const { barcode } = req.body ?? {};

  if (!file) {
    return res.status(400).json({ error: "image_missing", message: "กรุณาแนบรูปภาพ" });
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent([
      PROMPT,
      { inlineData: { data: file.buffer.toString("base64"), mimeType: file.mimetype } },
    ]);

    const text = result.response.text();
    const parsed = JSON.parse(text);
    const novaGroup = parsed.novaGroup as NovaGroup;

    const allergensInProduct: string[] = parsed.allergensInProduct ?? [];

    // Gemini อ่านจากฉลากจริง จึงถือว่าเชื่อถือได้ ต่างจาก tags ของ Open Food Facts
    const allergensVerified = true;
    const allergenCheck = await resolveAllergenCheck(
      req.headers.authorization,
      allergensInProduct,
      allergensVerified
    );

    const response = {
      ingredients: parsed.ingredients ?? [],
      novaGroup,
      trafficLight: novaGroupToTrafficLight(novaGroup),
      allergensInProduct,
      allergensVerified,
      allergenCheckStatus: allergenCheck.status,
      myAllergenMatches: allergenCheck.matches,
      rawText: parsed.rawText ?? "",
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
