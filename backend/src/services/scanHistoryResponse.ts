import type { NovaGroup } from "../types";
import type { ScanHistoryRow } from "./scanHistoryStore";

export interface ScanHistoryEntryResponse {
  id: string;
  barcode: string;
  scannedAt: string;
  name: string;
  /** null เมื่อไม่มีข้อมูลยี่ห้อแยกเลย (เช่นแถวจาก /api/analyze-label ที่ไม่มีบาร์โค้ดให้บอกยี่ห้อได้
   * เลย — ดู analyzeLabel.ts) frontend ใช้ตัดสินใจว่าจะโชว์บรรทัดยี่ห้อแยกจาก name ไหม (เดียวกับที่
   * meal-log.tsx's isBrandDerivedName ทำกับ /api/meal-log's brand อยู่แล้ว) */
  brand: string | null;
  novaGroup: NovaGroup | null;
}

function isNovaGroup(value: unknown): value is NovaGroup {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

/**
 * result เป็น jsonb ที่ผู้เขียน (scan.ts/analyzeLabel.ts) ควบคุมรูปร่างเองทั้งคู่อยู่แล้ว แต่ยังอ่าน
 * แบบไม่ไว้ใจ 100% (เหมือน mealLogStore.ts's normalizeEmbeddedProduct) เผื่อแถวเก่าจากรูปแบบที่เคย
 * เปลี่ยนไปในอนาคต หรือ jsonb ที่เขียนผิดรูปแบบไปแล้วจริงๆ — คืน null แล้วข้ามแถวนั้นไปเงียบๆ ดีกว่า
 * throw จนทำให้ /api/scan-history พังทั้งเส้นเพราะแถวเดียวที่เสีย
 */
function extractProduct(result: unknown): { name: string; brand: string | null; novaGroup: NovaGroup | null } | null {
  if (typeof result !== "object" || result === null) return null;
  const product = (result as Record<string, unknown>).product;
  if (typeof product !== "object" || product === null) return null;

  const { name, brand, novaGroup } = product as Record<string, unknown>;
  if (typeof name !== "string" || (novaGroup !== null && !isNovaGroup(novaGroup))) return null;

  return { name, brand: typeof brand === "string" ? brand : null, novaGroup };
}

/**
 * dedupe ตาม barcode (ครั้งล่าสุดของแต่ละบาร์โค้ดชนะ เพราะ rows เรียงใหม่ไปเก่าอยู่แล้ว) แล้วตัดเหลือ
 * `displayLimit` ชิ้น — ตั้งใจแยกจาก getRecentScans()'s rawLimit: สแกนสินค้าเดิมซ้ำๆ ระหว่างเดโม (เคส
 * จริงที่ทำให้ต้อง dedupe เลย) ไม่ควรทำให้ลิสต์เต็มไปด้วยสินค้าเดียวกันจนไม่เหลือที่ให้สินค้าอื่นที่
 * สแกนไปก่อนหน้า — scan_history ตารางเองยังเก็บทุกแถวแยกกันเหมือนเดิม (เผื่ออนาคตมีจอประวัติเต็มที่
 * อยากเห็นทุกครั้งจริงๆ) การยุบนี้เกิดเฉพาะตอนสร้าง response สำหรับ widget นี้เท่านั้น
 */
export function buildScanHistoryResponse(rows: ScanHistoryRow[], displayLimit: number): { scans: ScanHistoryEntryResponse[] } {
  const seenBarcodes = new Set<string>();
  const scans: ScanHistoryEntryResponse[] = [];

  for (const row of rows) {
    if (scans.length >= displayLimit) break;
    if (seenBarcodes.has(row.barcode)) continue;

    const product = extractProduct(row.result);
    if (!product) continue;

    seenBarcodes.add(row.barcode);
    scans.push({
      id: row.id,
      barcode: row.barcode,
      scannedAt: row.scanned_at,
      name: product.name,
      brand: product.brand,
      novaGroup: product.novaGroup,
    });
  }

  return { scans };
}
