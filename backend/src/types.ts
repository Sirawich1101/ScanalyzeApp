export type NovaGroup = 1 | 2 | 3 | 4;
export type TrafficLight = "green" | "yellow" | "red";

// ข้อมูลของ "ตัวสินค้า" ล้วนๆ ไม่ขึ้นกับว่าใครเป็นคนสแกน
export interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  /** สารก่อภูมิแพ้ "ทั้งหมด" ที่สินค้านี้มี — ไม่ได้แปลว่าผู้ใช้แพ้ */
  allergensInProduct: string[];
  source: "supabase" | "openfoodfacts" | "gemini";
}

export function novaGroupToTrafficLight(nova: NovaGroup): TrafficLight {
  if (nova <= 1) return "green";
  if (nova <= 2) return "yellow";
  return "red";
}
