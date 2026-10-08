import { createHmac, hkdfSync, randomUUID, timingSafeEqual } from "node:crypto";
import { requireEnv } from "../config/env";
import type { LabelNutrition } from "./labelNutrition";

export interface LabelMealReceipt {
  v: 1;
  owner: string;
  id: string;
  expires: number;
  barcode: string | null;
  nova: 1 | 2 | 3 | 4 | null;
  confidence: "high" | "medium" | "low";
  nutrition: LabelNutrition | null;
}
function signature(body: string) {
  // Domain-separated derived key; never send the service credential to clients.
  // Reuses existing backend configuration; a rotation invalidates outstanding receipts.
  const { SUPABASE_SERVICE_ROLE_KEY } = requireEnv(["SUPABASE_SERVICE_ROLE_KEY"]);
  const key = hkdfSync("sha256", SUPABASE_SERVICE_ROLE_KEY, "Scanalyze", "label-meal-receipt-v1", 32);
  return createHmac("sha256", key).update(body).digest();
}
export function issueLabelMealReceipt(input: Omit<LabelMealReceipt, "v" | "id" | "expires">): string {
  const payload: LabelMealReceipt = { ...input, v: 1, id: randomUUID(), expires: Date.now() + 86400000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signature(body).toString("base64url")}`;
}
export function verifyLabelMealReceipt(token: unknown, owner: string, allowExpired = false): LabelMealReceipt {
  try {
    if (typeof token !== "string" || token.length > 12000) throw new Error();
    const parts = token.split(".");
    if (parts.length !== 2) throw new Error();
    const actual = Buffer.from(parts[1], "base64url");
    const expected = signature(parts[0]);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error();
    const receipt = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as LabelMealReceipt;
    if (receipt.v !== 1 || receipt.owner !== owner || !Number.isFinite(receipt.expires) || (!allowExpired && receipt.expires < Date.now())) throw new Error();
    return receipt;
  } catch { throw Object.assign(new Error("Please scan the label again."), { code: "label_receipt_invalid" }); }
}
