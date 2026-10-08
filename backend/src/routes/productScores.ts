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
export type OffScoreRecord = { scores: ReturnType<typeof makeScores>; product: Record<string, any> | null };
const scoreCache = new Map<string, { expires: number; body: OffScoreRecord }>();
const pendingScores = new Map<string, Promise<OffScoreRecord>>();
const productReads: number[] = [];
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
  try {
    return res.json((await getOffScoreRecord(barcode)).scores);
  } catch {
    return res.status(503).json({ error: "scores_unavailable" });
  }
});

function makeScores(product: Record<string, any> | null) {
  return { found: !!product, ...normalizeOffScores(product ?? {}), details: scoreDetails(product ?? {}), checkedAt: new Date().toISOString() };
}

/** Shared by score badges and guidance: one cached product read, not two. */
export async function getOffScoreRecord(barcode: string): Promise<OffScoreRecord> {
  const cached = scoreCache.get(barcode);
  if (cached && cached.expires > Date.now()) return cached.body;
  let pending = pendingScores.get(barcode);
  if (!pending) {
    if (pendingScores.size >= 20) throw new Error("scores_busy");
    pending = fetchScores(barcode).finally(() => pendingScores.delete(barcode));
    pendingScores.set(barcode, pending);
  }
  return pending;
}

async function fetchScores(barcode: string) {
    const now = Date.now();
    while (productReads.length && productReads[0] <= now - 60000) productReads.shift();
    if (productReads.length >= 15) throw new Error("scores_busy");
    productReads.push(now);
    const fields = "code,ecoscore_grade,nutriscore_grade,nutriscore_version,nova_group,additives_tags,nutriscore_data,ecoscore_data,categories_tags,categories_hierarchy,countries_tags";
    const upstream = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`, {
      headers: { "User-Agent": "Scanalyze/1.0 (https://github.com/Sirawich1101/ScanalyzeApp)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok && upstream.status !== 404) throw new Error("OFF unavailable");
    const body = upstream.status === 404 ? { status: 0 } : await upstream.json();
    const found = body.status === 1 && !!body.product;
    const product = found ? body.product : null;
    const result: OffScoreRecord = { product, scores: makeScores(product) };
    // Bounded process-local cache; source timestamp remains the original fetch time.
    if (scoreCache.size >= 1000) scoreCache.delete(scoreCache.keys().next().value!);
    scoreCache.set(barcode, { expires: Date.now() + (found ? 3600000 : 60000), body: result });
    return result;
}
