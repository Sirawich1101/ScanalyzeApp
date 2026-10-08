import type { ProductForMealLog } from "./mealLogStore";

export type Nutrients = Record<string, number | null>;
export interface ServingOptions {
  servingQuantity: number | null;
  unit: "g" | "ml" | null;
  packageQuantity: number | null;
  nutrients: Nutrients;
  source: "open_food_facts" | "catalog";
  per100Nutrients: Nutrients;
  nutritionUnit: "g" | "ml" | null;
}
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<string, { expires: number; value: ServingOptions }>();
const pending = new Map<string, Promise<ServingOptions>>();
const KEYS = ["energy-kcal", "proteins", "carbohydrates", "fat", "fiber"];
function positive(value: unknown): number | null {
  const n = typeof value === "number" ? value : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}
function nutrient(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Only explicit mass/volume units; never infer serving size from nutrient amounts. */
export function buildServingOptions(raw: Record<string, any>, source: ServingOptions["source"]): ServingOptions {
  const match = typeof raw.serving_size === "string"
    ? raw.serving_size.match(/(\d+(?:[.,]\d+)?)\s*(ml|g)\b/i) : null;
  const size = positive(raw.serving_quantity);
  const unit = match && size && Math.abs(Number(match[1].replace(",", ".")) - size) < 0.01
    ? match[2].toLowerCase() as "ml" | "g" : null;
  const servingQuantity = unit ? size : null;
  const packageSize = positive(raw.product_quantity);
  const packageQuantity = unit && raw.product_quantity_unit?.toLowerCase() === unit &&
    packageSize && servingQuantity && packageSize >= servingQuantity ? packageSize : null;
  const n = raw.nutriments ?? {};
  const nutrients: Nutrients = {};
  const per100Nutrients: Nutrients = {};
  for (const key of KEYS) {
    const direct = nutrient(n[`${key}_serving`]);
    const per100 = nutrient(n[`${key}_100g`]);
    nutrients[`${key}_100g`] = servingQuantity
      ? direct ?? (per100 === null ? null : per100 * servingQuantity / 100) : null;
    per100Nutrients[`${key}_100g`] = per100 ?? (servingQuantity && direct !== null ? direct * 100 / servingQuantity : null);
  }
  const packageUnit = typeof raw.product_quantity_unit === "string" ? raw.product_quantity_unit.toLowerCase() : null;
  return { servingQuantity, unit, packageQuantity, nutrients, source, per100Nutrients,
    nutritionUnit: unit ?? (packageUnit === "g" || packageUnit === "ml" ? packageUnit : null) };
}

export async function getServingOptions(product: ProductForMealLog): Promise<ServingOptions> {
  const saved = cache.get(product.barcode);
  if (saved && saved.expires > Date.now()) return saved.value;
  const running = pending.get(product.barcode);
  if (running) return running;
  const request = loadServingOptions(product).then(value => {
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    // Do not cache an empty result: Retry must be able to recover immediately.
    if (Object.values(value.per100Nutrients).some(v => v !== null)) {
      cache.set(product.barcode, { value, expires: Date.now() + CACHE_MS });
    }
    return value;
  }).finally(() => pending.delete(product.barcode));
  pending.set(product.barcode, request);
  return request;
}

async function loadServingOptions(product: ProductForMealLog): Promise<ServingOptions> {
  const fallback = buildServingOptions(product, "catalog");
  // Existing catalog rows predate serving metadata. Query only the required public fields.
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(product.barcode)}.json?fields=serving_size,serving_quantity,product_quantity,product_quantity_unit,nutriments`, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "Scanalyze/1.0 (https://github.com/Sirawich1101/ScanalyzeApp)" },
    });
    if (response.ok) {
      const json = await response.json();
      if (json.status === 1 && json.product) {
        const value = buildServingOptions(json.product, "open_food_facts");
        if (Object.values(value.per100Nutrients).some(v => v !== null)) return value;
      }
    }
  } catch { /* Do not invent a serving when the upstream service is unavailable. */ }
  return fallback;
}

export function selectServing(options: ServingOptions, mode: unknown, confirmedPackageQuantity: unknown,
  amountQuantity?: unknown, amountUnit?: unknown) {
  if (mode === "amount") {
    const quantity = positive(amountQuantity);
    if (!quantity || quantity > 100000 || (amountUnit !== "g" && amountUnit !== "ml") ||
      (options.nutritionUnit && amountUnit !== options.nutritionUnit)) {
      throw new Error("กรอกปริมาณที่กินและหน่วยให้ตรงกับโภชนาการบนฉลาก");
    }
    if (!Object.values(options.per100Nutrients).some(v => v !== null)) {
      throw new Error("ยังไม่มีข้อมูลโภชนาการ กรุณาถ่ายรูปฉลากหรือสแกนใหม่");
    }
    // 'serving' is a frozen, user-defined measured portion, not an inferred package.
    return { nutritionBasis: "serving" as const, basisQuantity: quantity, basisQuantityUnit: amountUnit,
      nutritionSnapshot: { ...options.per100Nutrients } };
  }
  if (mode !== "serving" && mode !== "package") throw new Error("เลือกหน่วยบริโภคหรือกินทั้งบรรจุภัณฑ์");
  if (!options.servingQuantity || !options.unit || !Object.values(options.nutrients).some(v => v !== null)) {
    throw new Error("ยังไม่มีข้อมูลต่อหน่วยบริโภคที่ยืนยันได้ กรุณาตรวจฉลากก่อนบันทึก");
  }
  const quantity = mode === "package" ? positive(confirmedPackageQuantity) : options.servingQuantity;
  if (!quantity || quantity > 100000 || (mode === "package" && quantity < options.servingQuantity)) {
    throw new Error("กรุณาระบุขนาดทั้งบรรจุภัณฑ์จากฉลาก โดยใช้หน่วยเดียวกับหน่วยบริโภค");
  }
  const ratio = quantity / options.servingQuantity;
  const snapshot: Nutrients = {};
  // Snapshot uses per-100 keys for compatibility with the existing summarizer; values are
  // normalized to 100 g/mL here, then multiplied by the frozen basis quantity when read.
  for (const [key, value] of Object.entries(options.nutrients)) {
    snapshot[key] = value === null ? null : value * ratio / (quantity / 100);
  }
  return { nutritionBasis: mode as "serving" | "package", basisQuantity: quantity, basisQuantityUnit: options.unit,
    nutritionSnapshot: snapshot };
}
