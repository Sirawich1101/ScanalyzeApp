import { Router } from "express";
import { searchSupabase, searchOpenFoodFacts, saveToSupabase } from "../services/productLookup";
import { resolveMyAllergenMatches } from "../lib/auth";

export const scanRouter = Router();

scanRouter.post("/scan", async (req, res) => {
  const { barcode } = req.body ?? {};

  if (!barcode || typeof barcode !== "string") {
    return res.status(400).json({ error: "invalid_barcode", message: "รูปแบบบาร์โค้ดไม่ถูกต้อง" });
  }

  try {
    let product = await searchSupabase(barcode);

    if (!product) {
      product = await searchOpenFoodFacts(barcode);
      if (product) await saveToSupabase(product);
    }

    if (!product) {
      return res.status(200).json({
        found: false,
        message: "ไม่พบสินค้านี้ในระบบ กรุณาถ่ายรูปฉลากแทน",
      });
    }

    // ถ้าส่ง token มาด้วยจะได้รายการสารที่ "ผู้ใช้คนนี้" แพ้ ถ้าไม่ส่งจะได้ null
    const myAllergenMatches = await resolveMyAllergenMatches(req.headers.authorization, product.allergensInProduct);

    return res.status(200).json({ found: true, product, myAllergenMatches });
  } catch (err) {
    console.error("[scan]", err);
    return res.status(500).json({ error: "server_error", message: "เกิดข้อผิดพลาดในระบบ" });
  }
});
