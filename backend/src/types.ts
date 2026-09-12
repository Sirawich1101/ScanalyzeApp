export type NovaGroup = 1 | 2 | 3 | 4;
export type TrafficLight = "green" | "yellow" | "red";

/**
 * ผลการตรวจสารก่อภูมิแพ้ให้ผู้ใช้
 * แยกสถานะชัดเจนเพื่อไม่ให้ [] (ตรวจแล้วไม่พบ) ปนกับ "ตรวจไม่ได้"
 */
export type AllergenCheckStatus =
  /** ตรวจกับรายการที่ผู้ใช้แพ้แล้ว (มีจริงอย่างน้อย 1 รายการ) และแหล่งข้อมูลระบุสารก่อภูมิแพ้ไว้ครบ */
  | "checked"
  /** ยังไม่ล็อกอิน จึงไม่รู้ว่าผู้ใช้แพ้อะไร */
  | "not_logged_in"
  /**
   * ล็อกอินแล้ว แต่ยังไม่เคยตั้งรายการสารก่อภูมิแพ้เลย (0 แถวใน user_allergens) — ต้องแยกจาก
   * "checked" เพราะเทียบสินค้ากับรายการว่างเปล่าก็ได้ [] เสมอโดยไม่มีความหมายอะไรเลย ห้ามให้กลายเป็น
   * "ตรวจแล้วไม่พบ" (เคสจริงที่พบ: สินค้านมกับผู้ใช้ที่ยังไม่ตั้งรายการ ขึ้น "ไม่พบสารก่อภูมิแพ้" ทั้งที่
   * สินค้ามีนมชัดเจน — onboarding ยังเขียนแค่ AsyncStorage ไม่เคยเขียนขึ้นตารางนี้เลย ตอนนี้จึงเป็น
   * ผู้ใช้ทุกคน ไม่ใช่กรณีพิเศษ)
   */
  | "no_allergen_profile"
  /** แหล่งข้อมูลไม่ได้ระบุสารก่อภูมิแพ้ไว้ — ห้ามสรุปว่าปลอดภัย */
  | "source_unreliable";

// ข้อมูลของ "ตัวสินค้า" ล้วนๆ ไม่ขึ้นกับว่าใครเป็นคนสแกน
export interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup | null;
  trafficLight: TrafficLight | null;
  /** สารก่อภูมิแพ้ "ทั้งหมด" ที่สินค้านี้มี — ไม่ได้แปลว่าผู้ใช้แพ้ */
  allergensInProduct: string[];
  /**
   * true  = แหล่งข้อมูลระบุรายการสารก่อภูมิแพ้ไว้ เชื่อ allergensInProduct ได้
   * false = แหล่งข้อมูลไม่ได้ระบุ — allergensInProduct ว่างไม่ได้แปลว่าไม่มีสารก่อภูมิแพ้
   *
   * จำเป็นเพราะวัดจริงแล้วพบว่าสินค้าไทยใน Open Food Facts มี allergens_tags
   * แค่ราว 25% ของที่เจอ ทั้งที่ข้อความส่วนผสมภาษาไทยระบุสารก่อภูมิแพ้ไว้ชัดเจน
   * (ดู docs/PROJECT_STATE.md หัวข้อ 5)
   */
  allergensVerified: boolean;
  source: "supabase" | "openfoodfacts" | "gemini";
}

export function novaGroupToTrafficLight(nova: NovaGroup | null): TrafficLight | null {
  if (nova === null) return null;
  if (nova <= 1) return "green";
  if (nova <= 2) return "yellow";
  return "red";
}
