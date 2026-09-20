import { Router } from "express";
import { searchSupabase, searchOpenFoodFacts, saveToSupabase, splitIngredientsText, ProductLookupUnavailable } from "../services/productLookup";
import { buildUpfExplainer, buildKeyNotes } from "../services/productExplainer";
import { getUserIdFromRequest, resolveAllergenCheck } from "../lib/auth";
import { recordScan } from "../services/scanHistoryStore";
import type { Product } from "../types";

export const scanRouter = Router();

/**
 * ทั้ง searchSupabase (cache hit) และ searchOpenFoodFacts (ค้นสด) ใน productLookup.ts คืน object
 * ที่มีฟิลด์ของ OFF ติดมาเพิ่มนอกเหนือจาก Product (additives_tags/nutriments) แต่ตัวแปร `product`
 * ด้านล่างถูกกำหนด type ไว้แค่ Product | null ตั้งแต่ตอน assign ครั้งแรกจาก searchSupabase — cast
 * ตรงนี้ไว้อ่านฟิลด์ส่วนเกินอย่าง type-safe โดยไม่ต้องแก้ type export ของ productLookup.ts เลย
 *
 * ทั้งสอง path ให้ข้อมูลชุดเดียวกันแล้ว (เดิม cache hit ไม่มี additives_tags/nutriments เลย ทำให้
 * upfExplainer เป็น template เปล่าและ keyNotes เป็น [] เสมอ — แก้แล้วที่ searchSupabase())
 */
type ProductWithOffFields = Product & {
  additivesTags?: string[];
  nutriments?: Record<string, unknown> | null;
  ingredientsTextEn?: string | null;
  ingredientsTextTh?: string | null;
};

scanRouter.post("/scan", async (req, res) => {
  const barcode = typeof req.body?.barcode === "string" ? req.body.barcode.trim() : "";

  if (!/^\d{8,14}$/.test(barcode)) {
    return res.status(400).json({ error: "invalid_barcode", message: "รูปแบบบาร์โค้ดไม่ถูกต้อง" });
  }

  try {
    let product = null;
    try { product = await searchSupabase(barcode); }
    catch { console.warn("[scan] product cache unavailable; using OFF"); }

    if (!product) {
      product = await searchOpenFoodFacts(barcode);
      if (product) {
        try { await saveToSupabase(product); }
        catch { console.warn("[scan] product cache write failed"); }
      }
    }

    if (!product) {
      return res.status(200).json({
        found: false,
        message: "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน",
      });
    }

    const allergenCheck = await resolveAllergenCheck(
      req.headers.authorization,
      product.allergensInProduct,
      product.allergensVerified
    );

    // /api/scan ไม่เคยผ่าน Gemini เลย (นั่นคือ /api/analyze-label) จึงไม่มี novaReason ให้ใช้ตรงๆ
    // เสมอไปทาง template ของ buildUpfExplainer — additivesTags/nutriments มีทั้งจาก cache hit
    // และค้นสด ตอนนี้ (ดูคอมเมนต์ที่ ProductWithOffFields ด้านบน)
    const offFields = product as ProductWithOffFields;
    const upfExplainer = buildUpfExplainer({
      novaGroup: product.novaGroup,
      novaReason: null,
      additivesTags: offFields.additivesTags,
    });
    const keyNotes = buildKeyNotes({
      nutriments: offFields.nutriments,
      additivesTags: offFields.additivesTags,
    });

    // product.ingredients (Product เดิม) ยังอยู่เพื่อความเข้ากันได้กับ contract เดิม (path ที่มาจาก
    // Gemini ก็ยังใช้ฟิลด์นี้อยู่ — ไม่มีข้อความสองภาษาให้แยก) แต่จอ Ingredient Breakdown อ่านสองฟิลด์
    // นี้แทน: ingredients_text_th ของ OFF บางแถวมีคำแปลอังกฤษปนอยู่ในเนื้อข้อความเอง (พบจริง บาร์โค้ด
    // 8859473101316) ในขณะที่ ingredients_text_en (ถ้ามี) มักจะสะอาดกว่า — ส่งทั้งสองก้อนไปแยกกัน
    // (เหมือน upfExplainer) ให้ frontend เลือกตาม useLanguage() ปัจจุบัน ณ เวลา render แทนที่จะยุบ
    // เหลือภาษาเดียว (เดิม ingredients ยุบเป็น _th ก่อนเสมอ ไม่ว่าแอปตั้งภาษาอะไร)
    const ingredientsEn = offFields.ingredientsTextEn ? splitIngredientsText(offFields.ingredientsTextEn) : [];
    const ingredientsTh = offFields.ingredientsTextTh ? splitIngredientsText(offFields.ingredientsTextTh) : [];

    const response = {
      found: true,
      product,
      allergenCheckStatus: allergenCheck.status,
      myAllergenMatches: allergenCheck.matches,
      upfExplainerEn: upfExplainer.en,
      upfExplainerTh: upfExplainer.th,
      ingredientsEn,
      ingredientsTh,
      keyNotes,
      // เกิดจากบั๊กที่พบจริง: keyNotes: [] มีสองความหมายที่ต่างกันสิ้นเชิง — "ตรวจแล้วไม่พบ
      // อะไรน่ากังวล" กับ "ไม่มี nutriments ให้ตรวจเลย" — frontend เดาจาก barcode !== null
      // ไม่ได้ (แถวที่มี barcode ก็ยังมี nutriments เป็น null ได้จริง เช่นสินค้าที่ OFF ไม่มี
      // nutriments แต่มี nova_group/nutriscore) ต้องส่งสัญญาณจริงมาให้ตรงๆ
      nutrimentsAvailable: Boolean(offFields.nutriments),
    };

    // บันทึกประวัติการสแกน (K.6 — scan_history มีมาตั้งแต่ 003 แต่ไม่เคยมี route ไหนเขียนเลย) เฉพาะ
    // ตอนล็อกอินอยู่เท่านั้น — สแกนแบบไม่ล็อกอินยังใช้งานได้ปกติ (resolveAllergenCheck ด้านบนก็ยอม
    // ไม่ล็อกอินอยู่แล้ว) แค่ไม่ถูกจดจำไว้เท่านั้นเอง ไม่ใช่ error ที่ต้องบอกผู้ใช้
    //
    // ⚠️ try/catch ทั้งก้อนนี้ (รวม getUserIdFromRequest ด้วย ไม่ใช่แค่ recordScan) ต้องไม่ปล่อยให้
    // อะไรหลุดออกไปโดนจับที่ catch ใหญ่ของ route นี้เด็ดขาด — ผลสแกนต้องถึงผู้ใช้เสมอไม่ว่าการบันทึก
    // ประวัติจะสำเร็จหรือไม่ (ประวัติเป็นแค่ของแถม ไม่ใช่ส่วนที่ผู้ใช้รอผลอยู่) await ไว้ก่อน return
    // เพื่อให้ error ถูก catch ที่นี่แน่ๆ ไม่ใช่ปล่อยลอยเป็น unhandled rejection หลัง response จบไปแล้ว
    try {
      const userId = await getUserIdFromRequest(req.headers.authorization);
      // สแกนแบบไม่ล็อกอินยังใช้งานได้ปกติ (resolveAllergenCheck ด้านบนก็ยอมไม่ล็อกอินอยู่แล้ว) —
      // แค่ไม่ถูกจดจำไว้เท่านั้นเอง ไม่ใช่ error ที่ต้องบอกผู้ใช้
      if (userId) await recordScan(userId, barcode, response);
    } catch (historyErr) {
      console.error("[scan] บันทึกประวัติการสแกนไม่สำเร็จ (ไม่กระทบผลสแกนที่ผู้ใช้เห็น)", historyErr);
    }

    return res.status(200).json(response);
  } catch (err) {
    if (err instanceof ProductLookupUnavailable) {
      return res.status(503).json({ error: "product_lookup_unavailable", message: "เชื่อมต่อ Open Food Facts ไม่สำเร็จ กรุณาลองใหม่ ไม่ได้หมายความว่าไม่มีสินค้านี้" });
    }
    console.error("[scan]", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
