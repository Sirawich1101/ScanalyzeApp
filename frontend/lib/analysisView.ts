/**
 * รูปแบบข้อมูลกลางที่ <AnalysisResult /> ใช้แสดงผล — ไม่ผูกกับว่ามาจาก scan บาร์โค้ดหรือถ่ายฉลาก
 * แปลงจาก ScanResponse.product (บาร์โค้ด) หรือ AnalyzeLabelResponse (ถ่ายฉลาก) ด้วยฟังก์ชันด้านล่าง
 */
import type { AllergenCheckStatus, AnalyzeLabelResponse, NovaGroup, Product, TrafficLight } from "./types";

export interface AnalysisView {
  /** ชื่อสินค้า — ฉลากที่ถ่ายเองไม่มีชื่อสินค้าจากแคตตาล็อก จึงใช้ข้อความสำรอง */
  title: string;
  imageUrl?: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  allergensInProduct: string[];
  allergensVerified: boolean;
  allergenCheckStatus: AllergenCheckStatus | undefined;
  /** ⚠️ null = ตรวจไม่ได้, [] = ตรวจแล้วไม่พบ — ห้ามปนกัน (ส่งต่อเข้า AllergenAlert ตรงๆ) */
  myAllergenMatches: string[] | null | undefined;
  /** มีเฉพาะฉลากที่ถ่าย — คำอธิบายเหตุผล NOVA ที่ AI สร้างให้เฉพาะสินค้านี้ */
  novaReason?: string;
  /** มีเฉพาะฉลากที่ถ่าย — ความมั่นใจของ AI ในการอ่านฉลาก */
  confidence?: "high" | "medium" | "low";
}

export function productToAnalysisView(
  product: Product,
  allergenCheckStatus: AllergenCheckStatus | undefined,
  myAllergenMatches: string[] | null | undefined
): AnalysisView {
  return {
    title: product.name,
    imageUrl: product.imageUrl,
    ingredients: product.ingredients,
    novaGroup: product.novaGroup,
    trafficLight: product.trafficLight,
    allergensInProduct: product.allergensInProduct,
    allergensVerified: product.allergensVerified,
    allergenCheckStatus,
    myAllergenMatches,
  };
}

export function labelToAnalysisView(result: AnalyzeLabelResponse): AnalysisView {
  return {
    title: "Scanned Label",
    imageUrl: null,
    ingredients: result.ingredients,
    novaGroup: result.novaGroup,
    trafficLight: result.trafficLight,
    allergensInProduct: result.allergensInProduct,
    allergensVerified: result.allergensVerified,
    allergenCheckStatus: result.allergenCheckStatus,
    myAllergenMatches: result.myAllergenMatches,
    novaReason: result.novaReason,
    confidence: result.confidence,
  };
}
