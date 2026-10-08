import { useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ProductGuidance, type GuidanceDemo } from "@/components/ProductGuidance";
import { Button } from "@/components/ui/Button";
import { NavBar } from "@/components/ui/NavBar";
import { LanguageToggle } from "@/components/LanguageToggle";
import { demoProduct, guidanceDemo, dutchMillDemoProduct, dutchMillDemo } from "@/lib/productGuidanceDemo";
import { guidancePreviewEnabled } from "@/lib/productGuidance";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { space } from "@/lib/theme/tokens";
import { LabelMealForm } from "@/components/LabelMealForm";
import { labelAnalysis } from "@/lib/labelAnalysis";

export default function GuidancePreview() {
  const router = useRouter(); const { language } = useLanguage(); const th = language === "th";
  const { colors } = useAppearance(); const type = useType();
  const [mode, setMode] = useState<"normal" | "missing" | "offline" | "allergy" | "balanced" | "label" | "labelNutrition">("normal");
  if (!guidancePreviewEnabled) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, padding: space.xl }}><Button title="Preview is disabled · Go back" onPress={() => router.replace("/")} /></SafeAreaView>;
  if (mode === "label" || mode === "labelNutrition") {
    const result = labelAnalysis({ productName: "可口可乐", ingredients: ["水", "糖"], novaGroup: 4, trafficLight: "red", novaReasonEn: "Flavoring on the label", novaReasonTh: "พบสารแต่งกลิ่น", allergensInProduct: [], allergensVerified: false,
      allergenCheckStatus: "source_unreliable", myAllergenMatches: null, confidence: "high", rawText: "配料: 水, 糖", upfExplainerEn: "", upfExplainerTh: "", keyNotes: [], nutrimentsAvailable: mode === "labelNutrition",
      labelLogToken: "local-demo-invalid-receipt-never-persisted", labelNutrition: mode === "labelNutrition" ? { quantity: 100, unit: "ml", confidence: "high", nutrients: { "energy-kcal_100g": 40, proteins_100g: 0, carbohydrates_100g: 10, fat_100g: 0, fiber_100g: null }, per100Nutrients: { "energy-kcal_100g": 40, proteins_100g: 0, carbohydrates_100g: 10, fat_100g: 0, fiber_100g: null } } : null }, "Unknown");
    return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}><ScrollView contentContainerStyle={{ padding: space.xl, gap: space.md, maxWidth: 520, width: "100%", alignSelf: "center" }}>
      <LanguageToggle /><Text style={[type("caption"), { color: colors.text2 }]}>LOCAL MOCK · No record will be saved</Text>
      <Button title={th ? "สลับกรณีมี/ไม่มีโภชนาการ" : "Toggle known / unknown nutrition"} variant="secondary" onPress={() => setMode(mode === "label" ? "labelNutrition" : "label")} />
      <LabelMealForm key={mode} result={result} panel={DemoPanel} />
    </ScrollView></SafeAreaView>;
  }
  const demo: GuidanceDemo = mode === "missing" ? { daily: { lessFavorable: 0, total: 5, known: 0, unknown: 5 }, guidance: { ...guidanceDemo.guidance, status: "unknown_score", alternatives: [], scores: { ...guidanceDemo.guidance.scores, nutriGrade: null, greenGrade: null, details: undefined } } }
    : mode === "offline" ? { ...guidanceDemo, guidance: { ...guidanceDemo.guidance, status: "unavailable", alternatives: [] } }
    : mode === "allergy" ? { ...guidanceDemo, guidance: { ...guidanceDemo.guidance, status: "no_better_match", alternatives: [] } }
    : mode === "balanced" ? dutchMillDemo : guidanceDemo;
  const product = mode === "balanced" ? dutchMillDemoProduct : demoProduct;
  return <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.canvas }}>
    <NavBar variant="pushed" title={th ? "ตัวอย่างคำแนะนำสินค้า" : "Product guidance preview"} back={() => router.back()} />
    <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 48, gap: space.lg, maxWidth: 520, width: "100%", alignSelf: "center" }}>
      <LanguageToggle />
      <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "หน้าทดลองเท่านั้น: ข้อมูลสินค้าและภาพจาก OFF ตรวจวันที่ 8 ต.ค. 2026 ส่วนรายการอาหารรายวันเป็นข้อมูลสมมติ ไม่ใช่ประวัติของคุณ ปุ่มดูสินค้าเปิดหน้าข้อมูลต้นทาง" : "LOCAL DEMO ONLY. Product records and images verified on 8 Oct 2026. The daily log is simulated, not your history. View product opens the source record."}</Text>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        <Image source={{ uri: product.imageUrl! }} resizeMode="contain" style={{ height: 76, width: 76 }} />
        <View style={{ flex: 1 }}><Text style={[type("title2"), { color: colors.text1 }]}>{product.name}</Text><Text style={[type("body"), { color: colors.text2 }]}>{product.brand} · Soy drink</Text></View>
      </View>
      <ProductGuidance key={mode} result={product} demo={demo} />
      {mode === "allergy" ? <Text style={[type("body"), { color: colors.text2 }]}>{th ? "จำลองกรณีแพ้ถั่วเหลือง: ทั้งสองตัวเลือกถูกซ่อน ไม่ใช่คำยืนยันว่าอาหารอื่นปลอดภัย" : "Simulated soy allergy: both soy alternatives are withheld. This does not certify any other food as safe."}</Text> : null}
      <Button title={th ? "ใช้สินค้าเดิมต่อ (ตัวอย่าง)" : "Keep my original choice (demo)"} onPress={() => router.back()} />
      <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "ลองสถานการณ์อื่น" : "Try another state"}</Text>
      <Button title={th ? "มีตัวเลือก · 3 รายการ D/E" : "Alternatives · 3 D/E log entries"} variant="secondary" onPress={() => setMode("normal")} />
      <Button title={th ? "ดีน่าแบล็ค · Nutri B + NOVA 4" : "Dutch Mill · Nutri B + NOVA 4"} variant="secondary" onPress={() => setMode("balanced")} />
      <Button title={th ? "ข้อมูลคะแนนขาดหาย" : "Missing rating data"} variant="secondary" onPress={() => setMode("missing")} />
      <Button title={th ? "API ค้นหาไม่พร้อม" : "Search temporarily unavailable"} variant="secondary" onPress={() => setMode("offline")} />
      <Button title={th ? "จำลองการแพ้ถั่วเหลือง" : "Simulated soy allergy"} variant="secondary" onPress={() => setMode("allergy")} />
      <Button title={th ? "ทดลองบันทึกจากฉลาก" : "Preview label logging"} variant="secondary" onPress={() => setMode("label")} />
    </ScrollView>
  </SafeAreaView>;
}

function DemoPanel({ children }: { children: React.ReactNode }) { return <View>{children}</View>; }
