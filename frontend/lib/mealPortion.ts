import type { ServingOptions } from "./api";

export type PortionMode = "serving" | "package" | "amount";
export function parseAmount(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 && value <= 100000 ? value : null;
}

export function portionState(options: ServingOptions | null, mode: PortionMode, quantity: number | null,
  amountUnit: "g" | "ml" | null, portions: number) {
  const servingReady = Boolean(options?.servingQuantity && options.unit && Object.values(options.nutrients).some(v => v !== null));
  const amountReady = Boolean(options?.per100Nutrients && Object.values(options.per100Nutrients).some(v => v !== null));
  const unitReady = Boolean(amountUnit && (!options?.nutritionUnit || amountUnit === options.nutritionUnit));
  const ready = portions > 0 && portions <= 20 && (mode === "amount"
    ? amountReady && unitReady && quantity !== null
    : servingReady && (mode === "serving" || (quantity !== null && quantity >= options!.servingQuantity!)));
  const factor = !ready ? null : mode === "amount" ? quantity! / 100 * portions
    : mode === "package" ? quantity! / options!.servingQuantity! * portions : portions;
  const nutrients = mode === "amount" ? options?.per100Nutrients : options?.nutrients;
  return { servingReady, amountReady, ready, factor, nutrients };
}
