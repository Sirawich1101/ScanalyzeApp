import { Router } from "express";

export function normalizeOffScores(product: Record<string, unknown>) {
  const grade = typeof product.ecoscore_grade === "string" ? product.ecoscore_grade.toLowerCase() : "";
  const nutri = typeof product.nutriscore_grade === "string" ? product.nutriscore_grade.toLowerCase() : "";
  return {
    greenGrade: ["a-plus", "a+", "a", "b", "c", "d", "e", "f"].includes(grade) ? (grade === "a-plus" ? "A+" : grade.toUpperCase()) : null,
    nutriGrade: ["a", "b", "c", "d", "e"].includes(nutri) ? nutri.toUpperCase() : null,
  };
}

export const productScoresRouter = Router();
const scoreCache = new Map<string, { expires: number; body: unknown }>();
const pendingScores = new Map<string, Promise<unknown>>();
export function scoreDetails(p: Record<string, any>) {
  const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
  const components = (items: unknown) => Array.isArray(items) ? items.filter(x => x && typeof x.id === "string").map(x => ({ id: x.id, points: number(x.points), max: number(x.points_max), value: number(x.value), unit: typeof x.unit === "string" ? x.unit : "" })) : [];
  return {
    nova: [1,2,3,4].includes(p.nova_group) ? p.nova_group : null,
    additives: Array.isArray(p.additives_tags) ? p.additives_tags.filter((x: unknown) => typeof x === "string") : [],
    negative: components(p.nutriscore_data?.components?.negative),
    positive: components(p.nutriscore_data?.components?.positive),
    co2PerKg: number(p.ecoscore_data?.agribalyse?.co2_total),
    category: typeof p.ecoscore_data?.agribalyse?.name_en === "string" ? p.ecoscore_data.agribalyse.name_en : null,
    packagingMissing: p.ecoscore_data?.missing?.packagings === 1,
    originsMissing: p.ecoscore_data?.missing?.origins === 1,
  };
}
productScoresRouter.get("/product-scores/:barcode", async (req, res) => {
  const barcode = req.params.barcode;
  if (!/^\d{8,14}$/.test(barcode)) return res.status(400).json({ error: "invalid_barcode" });
  const cached = scoreCache.get(barcode);
  if (cached && cached.expires > Date.now()) return res.json(cached.body);
  try {
    let pending = pendingScores.get(barcode);
    if (!pending) {
      if (pendingScores.size >= 20) return res.status(503).json({ error: "scores_busy" });
      pending = fetchScores(barcode).finally(() => pendingScores.delete(barcode));
      pendingScores.set(barcode, pending);
    }
    return res.json(await pending);
  } catch {
    return res.status(503).json({ error: "scores_unavailable" });
  }
});

async function fetchScores(barcode: string) {
    const upstream = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=code,ecoscore_grade,nutriscore_grade,nova_group,additives_tags,nutriscore_data,ecoscore_data`, {
      headers: { "User-Agent": "Scanalyze/1.0 (https://github.com/Sirawich1101/ScanalyzeApp)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok && upstream.status !== 404) throw new Error("OFF unavailable");
    const body = upstream.status === 404 ? { status: 0 } : await upstream.json();
    const found = body.status === 1 && !!body.product;
    const result = { found, ...normalizeOffScores(found ? body.product : {}), details: scoreDetails(found ? body.product : {}), checkedAt: new Date().toISOString() };
    // Bounded process-local cache; source timestamp remains the original fetch time.
    if (scoreCache.size >= 1000) scoreCache.delete(scoreCache.keys().next().value!);
    scoreCache.set(barcode, { expires: Date.now() + (found ? 3600000 : 60000), body: result });
    return result;
}
