import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { getProductScores, type ProductScoreData } from "@/lib/api";
import type { AnalysisResult } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";

const names = ["NOVA", "Nutri-Score", "Green-Score"];
const labels: Record<string, string> = { energy: "พลังงาน", sugars: "น้ำตาล", saturated_fat: "ไขมันอิ่มตัว", salt: "เกลือ", non_nutritive_sweeteners: "สารให้ความหวานที่ไม่ให้พลังงาน", proteins: "โปรตีน", fiber: "ใยอาหาร", fruits_vegetables_legumes: "ผลไม้ ผัก และถั่ว" };
export type ScoreResource = { data?: ProductScoreData; error?: boolean; retry: () => void };
export function ProductScores({ result, resource }: { result: AnalysisResult; resource?: ScoreResource }) {
  const barcode = result.source === "label" || result.labelLogToken ? null : result.barcode;
  const { language } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [state, setState] = useState<{ data?: Awaited<ReturnType<typeof getProductScores>>; error?: boolean } | null>(null);
  useEffect(() => {
    void reload;
    if (!barcode || resource) return;
    let active = true;
    getProductScores(barcode).then(data => { if (active) setState({ data }); }).catch(() => { if (active) setState({ error: true }); });
    return () => { active = false; };
  }, [barcode, reload, resource]);
  const currentState = resource ?? state;
  const data = currentState?.data;
  const details = data?.details;
  const waiting = !!barcode && !data && !currentState?.error;
  const values = [barcode ? details?.nova : result.novaGroup, data?.nutriGrade, data?.greenGrade];
  const missing = th ? "ไม่มีข้อมูล" : "No data";
  const badgeColor = (index: number) => {
    const value = values[index];
    if (value == null) return colors.surface2;
    // OFF html/images/attributes/src SVG palettes. Do not share grade colors across systems.
    if (index === 0) return ({ 1: "#00AA00", 2: "#FFCC00", 3: "#FF6600", 4: "#FF0000" } as Record<string, string>)[String(value)] ?? colors.surface2;
    if (index === 1) return ({ A: "#00803D", B: "#87BD25", C: "#FFCC00", D: "#EF7D00", E: "#E63312" } as Record<string, string>)[String(value)] ?? colors.surface2;
    return ({ "A+": "#1E8F4E", A: "#1E8F4E", B: "#2ECC71", C: "#F5C100", D: "#EF7E1A", E: "#D93726", F: "#BF3122" } as Record<string, string>)[String(value)] ?? colors.surface2;
  };
  const badgeText = (index: number) => {
    if (values[index] == null) return colors.text2;
    const hex = badgeColor(index).slice(1);
    const rgb = [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return luminance > 0.179 ? "#000000" : "#FFFFFF";
  };
  const text = (value: string) => <Text style={[type("body"), { color: colors.text2 }]}>{value}</Text>;
  const row = () => <View style={{ flexDirection: "row", gap: 8 }}>
    {names.map((name, index) => <Pressable key={name} accessibilityRole="button" accessibilityLabel={`${name} ${values[index] ?? missing}`} accessibilityState={{ expanded: selected === index }} onPress={() => setSelected(current => current === index ? null : index)} style={{ flex: 1, alignItems: "center", paddingVertical: 14, paddingHorizontal: 3, borderRadius: 20, borderWidth: 2, borderColor: selected === index ? colors.brandPrimary : "transparent", backgroundColor: selected === index ? colors.surface2 : colors.surface1 }}>
      <View style={{ minWidth: 56, minHeight: 56, padding: 8, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: badgeColor(index) }}><Text style={[type("title2"), { color: badgeText(index) }]}>{values[index] ?? (waiting ? "…" : "—")}</Text></View>
      <Text style={[type("caption", "600"), { color: colors.text1, textAlign: "center" }]}>{name}</Text>
      <Text style={[type("caption"), { color: colors.text2, textAlign: "center" }]}>{selected === index ? (th ? "ยุบรายละเอียด ▴" : "Collapse ▴") : (th ? "ดูรายละเอียด ▾" : "Details ▾")}</Text>
    </Pressable>)}
  </View>;
  const status = currentState?.error ? <><Text style={{ color: colors.danger }}>{th ? "โหลดข้อมูลไม่ได้ กรุณาลองใหม่" : "Unable to load scores"}</Text><Button title={th ? "ลองใหม่" : "Retry"} onPress={() => { if (resource) resource.retry(); else { setState(null); setReload(v => v + 1); } }} /></> : waiting ? text(th ? "กำลังโหลดข้อมูลคะแนน…" : "Loading scores…") : null;
  return <>
    {row()}
    {status}
    {selected !== null ? <View style={{ padding: 12, gap: 16, borderRadius: 20, backgroundColor: colors.surface2 }}>
          <Text style={[type("title2"), { color: colors.text1 }]}>{names[selected ?? 0]} · {values[selected ?? 0] ?? missing}</Text>
          {selected === 0 ? <>
            {text(th ? "ระดับการแปรรูปอาหาร ไม่ใช่คะแนนคุณค่าทางโภชนาการ" : "Food processing classification, not nutritional quality")}
            {values[0] != null ? text(th ? ["", "กลุ่ม 1: อาหารไม่แปรรูปหรือแปรรูปน้อย", "กลุ่ม 2: ส่วนประกอบอาหารผ่านการแปรรูป", "กลุ่ม 3: อาหารแปรรูป", "กลุ่ม 4: อาหารแปรรูปขั้นสูง"][Number(values[0])] : ["", "Group 1: Unprocessed or minimally processed", "Group 2: Processed culinary ingredients", "Group 3: Processed foods", "Group 4: Ultra-processed foods"][Number(values[0])]) : null}
            {!barcode ? text(th ? result.upfExplainerTh : result.upfExplainerEn) : null}
            <Card>{text(th ? "วัตถุเจือปนที่ต้นทางระบุ" : "Additives listed by the source")}
              {details?.additives.length ? details.additives.map(item => <Text key={item} style={[type("body"), { color: colors.text1, marginTop: 8 }]}>{item.replace(/^en:/, "").toUpperCase()}</Text>) : text(missing)}
            </Card>
            {text(th ? "รายการวัตถุเจือปนไม่ใช่จำนวนตัวบ่งชี้ NOVA และข้อมูลว่างไม่ได้แปลว่าไม่มีสารเติมแต่ง" : "Additives are not the count of NOVA markers. Missing data does not mean no additives.")}
          </> : selected === 1 ? <>
            {text(th ? "องค์ประกอบคะแนนจาก API โดยไม่คำนวณใหม่ ปริมาณเหล่านี้เป็นฐานที่ OFF ใช้คำนวณ ไม่ใช่ปริมาณทั้งบรรจุภัณฑ์ที่คุณกิน" : "Score components supplied by the API, not recalculated. Quantities reflect OFF's scoring basis, not your consumed package.")}
            {[{ title: th ? "องค์ประกอบด้านลบ" : "Negative components", items: details?.negative }, { title: th ? "องค์ประกอบด้านบวก" : "Positive components", items: details?.positive }].map(group => <Card key={group.title}>
              <Text style={[type("headline"), { color: colors.text1 }]}>{group.title}</Text>
              {!group.items?.length ? text(missing) : group.items.map(item => <View key={item.id} style={{ marginTop: 16, gap: 5 }}>
                {text(th ? labels[item.id] ?? item.id : item.id.replaceAll("_", " "))}
                {text(`${item.points ?? "—"}/${item.max ?? "—"} ${th ? "คะแนน" : "points"} · ${item.value ?? "—"} ${item.unit}`)}
                {item.points !== null && item.max !== null && item.max > 0 ? <View style={{ height: 6, backgroundColor: colors.surface2, borderRadius: 3 }}><View style={{ height: 6, width: `${Math.max(0, Math.min(100, item.points / item.max * 100))}%`, backgroundColor: colors.brandPrimary, borderRadius: 3 }} /></View> : null}
              </View>)}
            </Card>)}
          </> : <>
            {text(th ? "ผลกระทบต่อสิ่งแวดล้อม ไม่ใช่คะแนนสุขภาพ" : "Environmental impact, not a health score")}
            <Card>{text("Carbon footprint")}{text(details?.co2PerKg == null ? missing : `${details.co2PerKg} kg CO₂e / kg`)}{text(th ? "ค่าประเมินวงจรชีวิตจากหมวดอาหารอ้างอิง AGRIBALYSE ไม่ใช่การวัดขวดนี้โดยตรง" : "Category-based AGRIBALYSE lifecycle estimate, not a direct measurement of this package")}{details?.category ? text(details.category) : null}</Card>
            <Card>{text(th ? "บรรจุภัณฑ์" : "Packaging")}{text(details?.packagingMissing ? (th ? "ต้นทางระบุว่าข้อมูลบรรจุภัณฑ์ขาดหาย" : "Source reports missing packaging data") : (th ? "ยังไม่มีรายละเอียดบรรจุภัณฑ์สำหรับแสดง" : "Packaging details not available here"))}</Card>
            <Card>{text(th ? "แหล่งที่มาของส่วนผสม" : "Ingredient origins")}{text(details?.originsMissing ? (th ? "ต้นทางระบุว่าขาดข้อมูลแหล่งที่มา" : "Source reports missing origins") : missing)}</Card>
          </>}
          {text(barcode ? (th ? "แหล่งข้อมูล: Open Food Facts • ข้อมูลอาจไม่ครบและเปลี่ยนแปลงได้" : "Source: Open Food Facts • Data may be incomplete or change") : (th ? "ผลจากภาพ AI ยังไม่จับคู่สินค้า OFF จึงไม่มี Nutri-Score และ Green-Score" : "AI photo is not matched to OFF; Nutri-Score and Green-Score unavailable"))}
          <Button title={th ? "ยุบรายละเอียด" : "Collapse details"} variant="secondary" onPress={() => setSelected(null)} />
    </View> : null}
  </>;
}
