import { Router } from "express";
import { getOffScoreRecord } from "./productScores";
import { foodFamily, gradeRank, nutriVersion, searchFamily, selectAlternatives } from "../services/productGuidance";

export const productGuidanceRouter = Router();
productGuidanceRouter.get("/product-guidance/:barcode", async (req, res) => {
  const barcode = req.params.barcode;
  if (!/^\d{8,14}$/.test(barcode)) return res.status(400).json({ error: "invalid_barcode" });
  try {
    const { scores, product } = await getOffScoreRecord(barcode);
    const category = product ? foodFamily(product) : null;
    const base = { scores, category, checkedAt: scores.checkedAt, alternatives: [] };
    const rank = gradeRank(scores.nutriGrade);
    if (rank === null || !product || !nutriVersion(product)) return res.json({ ...base, status: "unknown_score" });
    if (!category) return res.json({ ...base, status: "unsupported_category" });
    if (rank === 0) return res.json({ ...base, status: "no_better_match" });
    try {
      const products = await searchFamily(category, "abcde".slice(0, rank).split("").join("|"));
      const alternatives = selectAlternatives(product, products, category);
      return res.json({ ...base, alternatives, status: alternatives.length ? "ready" : "no_better_match" });
    } catch {
      return res.json({ ...base, status: "unavailable" });
    }
  } catch {
    return res.status(503).json({ error: "guidance_unavailable" });
  }
});
