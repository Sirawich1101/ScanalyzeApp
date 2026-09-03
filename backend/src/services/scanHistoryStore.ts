import { supabase } from "../lib/supabase";

/**
 * ประวัติการสแกน (migration 003) — ตารางนี้มีมาตั้งแต่ก่อนหน้านี้แล้ว แต่ไม่มี route ไหนอ่าน/เขียนเลย
 * จนถึงตอนนี้ (K.6) เขียนได้จาก service_role เท่านั้นตามที่ 003 ตั้งใจไว้ (RLS ไม่มี insert policy
 * ให้ผู้ใช้เขียนเอง — กัน "ยัดประวัติปลอมเข้ามา")
 *
 * ไม่มี FK ไปยัง products ตั้งใจ (003's เหตุผลเดิม: สแกนไม่เจอสินค้าเป็นเคสปกติ ต้องบันทึกได้เสมอ)
 * result จึงเก็บ "สิ่งที่ผู้ใช้เห็นตอนนั้นทั้งก้อน" (คอมเมนต์เดิมใน 003) ไม่ใช่แค่ barcode ไว้ join สด —
 * ต่อให้ตอนนี้เกือบทุกแถวจะมี products row จริงจากที่ saveToSupabase() ถูกเรียกไปแล้วก่อนหน้า แต่การ
 * join สดจะทำให้ "ประวัติ" เปลี่ยนไปตามข้อมูลสินค้าปัจจุบันแทนที่จะบอกว่าตอนนั้นเห็นอะไรจริงๆ — เก็บ
 * snapshot ตรงไปตรงมากว่า และไม่ต้องมีทางเลือก fallback กรณีสินค้าที่ join ไม่เจอเลย (0 แถว)
 */
export interface ScanHistoryRow {
  id: string;
  barcode: string;
  scanned_at: string;
  result: unknown;
}

/**
 * บันทึก 1 แถว — เรียกจาก /api/scan และ /api/analyze-label หลัง lookup สำเร็จเท่านั้น (found: true /
 * มี barcode) ผู้เรียกต้องดักไม่ให้ error จากฟังก์ชันนี้ทำให้ request เดิมพัง (ดู scan.ts/
 * analyzeLabel.ts's try/catch รอบการเรียกนี้) — ฟังก์ชันนี้เองแค่ throw ตรงไปตรงมาเหมือน store อื่น
 * ในโปรเจกต์ ไม่ได้กลืน error เอง เพราะ "จะเงียบ error ตรงไหน" เป็นการตัดสินใจของผู้เรียกแต่ละที่
 * ไม่ใช่ของ store layer
 */
export async function recordScan(userId: string, barcode: string, result: unknown): Promise<void> {
  const { error } = await supabase.from("scan_history").insert({ user_id: userId, barcode, result });
  if (error) throw error;
}

/**
 * ดึงประวัติล่าสุดของผู้ใช้ ดิบๆ ยังไม่ dedupe — เรียงใหม่ไปเก่า จำกัดจำนวนแถวดิบที่ดึง (ไม่ใช่จำนวน
 * บาร์โค้ดที่ไม่ซ้ำ) ผู้เรียก (routes/scanHistory.ts) เป็นคนตัด barcode ซ้ำและจำกัดจำนวนที่จะโชว์จริง —
 * แยกสองขั้นตอนนี้ออกจากกันเพราะ "ดึงมาเยอะพอจะหาของไม่ซ้ำได้ N ชิ้น" กับ "โชว์กี่ชิ้น" เป็นคนละ
 * decision (ชิ้นแรกคือ query cost, ชิ้นหลังคือ UI) — เหมือนที่ mealLogSummary.ts แยก fetch แล้วค่อย
 * ประมวลผลใน JS แทนที่จะพยายามยัด logic ทั้งหมดไว้ใน SQL เดียว
 */
export async function getRecentScans(userId: string, rawLimit: number): Promise<ScanHistoryRow[]> {
  const { data, error } = await supabase
    .from("scan_history")
    .select("id, barcode, scanned_at, result")
    .eq("user_id", userId)
    .order("scanned_at", { ascending: false })
    .limit(rawLimit);

  if (error) throw error;
  return data ?? [];
}
