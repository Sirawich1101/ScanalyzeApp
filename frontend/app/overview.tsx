import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { ApiRequestError, getMealLog } from "@/lib/api";
import type { MealLogResponse } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TabBar } from "@/components/ui/TabBar";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";

export default function Overview() {
  const router = useRouter();
  const { language } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<MealLogResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    // Refresh token intentionally re-runs this request when Retry is pressed.
    void reload;
    let active = true;
    setLoading(true); setError(null); setExpired(false); setData(null);
    const now = new Date();
    now.setUTCDate(now.getUTCDate() + offset);
    const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
    getMealLog(date).then(value => { if (active) setData(value); }).catch(err => {
      if (!active) return;
      if (err instanceof ApiRequestError && err.code === "unauthorized") setExpired(true);
      else setError(th ? "โหลดข้อมูลไม่สำเร็จ" : "Unable to load overview");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [offset, reload, th]));
  const metrics = data ? [
    [th ? "พลังงาน" : "Energy", data.summary.cal, "kcal"],
    [th ? "โปรตีน" : "Protein", data.summary.protein, "g"],
    [th ? "คาร์โบไฮเดรต" : "Carbohydrates", data.summary.carbs, "g"],
    [th ? "ไขมัน" : "Fat", data.summary.fat, "g"],
    [th ? "ใยอาหาร" : "Fiber", data.summary.fiber, "g"],
  ] as const : [];
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }}>
      <Text style={[type("title1"), { color: colors.text1 }]}>{th ? "ภาพรวมอาหาร" : "Food overview"}</Text>
      <Text style={[type("body"), { color: colors.text2 }]}>{data ? new Date(`${data.date}T12:00:00+07:00`).toLocaleDateString(th ? "th-TH" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }) : "…"}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><Button title={th ? "วันก่อน" : "Previous day"} variant="secondary" onPress={() => setOffset(v => v - 1)} /></View>
        <View style={{ flex: 1 }}><Button title={th ? "วันถัดไป" : "Next day"} variant="secondary" disabled={offset === 0} onPress={() => setOffset(v => Math.min(0, v + 1))} /></View>
      </View>
      {offset !== 0 ? <Button title={th ? "กลับมาวันนี้" : "Back to today"} variant="secondary" onPress={() => setOffset(0)} /> : null}
      {expired ? <SessionExpiredNotice /> : loading ? <Text style={{ color: colors.text2 }}>{th ? "กำลังโหลด…" : "Loading…"}</Text> : error ? <>
        <Text style={{ color: colors.danger }}>{error}</Text><Button title={th ? "ลองใหม่" : "Retry"} onPress={() => setReload(v => v + 1)} />
      </> : <>
        {!data?.entries.length ? <Card>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "วันนี้ยังไม่มีรายการที่บันทึก" : "No entries for this day"}</Text>
          <Text style={[type("body"), { color: colors.text2, marginTop: 8 }]}>{th ? "เริ่มบันทึกอาหารเพื่อดูสารอาหารและรูปแบบการกินของคุณ การไม่มีบันทึกไม่ได้หมายความว่าคุณไม่ได้กินอาหาร" : "Log food to see your nutrients and eating patterns. No records does not mean no food was eaten."}</Text>
        </Card> : <Card>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? `บันทึกแล้ว ${data.entries.length} รายการ` : `${data.entries.length} entries logged`}</Text>
          <Text style={[type("body"), { color: colors.text2, marginTop: 8 }]}>{th ? `ครอบคลุม ${new Set(data.entries.map(entry => entry.mealType).filter(Boolean)).size} ประเภทมื้ออาหาร` : `${new Set(data.entries.map(entry => entry.mealType).filter(Boolean)).size} meal categories recorded`}</Text>
        </Card>}
        {data?.entries.length ? <Card>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "สรุปจากบันทึกของคุณ" : "Your recording summary"}</Text>
          <Text style={[type("caption"), { color: colors.brandPrimary, marginVertical: 8 }]}>{th ? "อัปเดตเมื่อเปิดหน้า • ไม่ใช่คำวิเคราะห์จาก AI" : "Updated on opening • Not AI-generated"}</Text>
          <Text style={[type("body"), { color: colors.text2 }]}>{th ? `${data.entries.filter(entry => entry.cal != null && entry.protein != null && entry.carbs != null && entry.fat != null).length} จาก ${data.entries.length} รายการมีพลังงานและสารอาหารหลักครบ` : `${data.entries.filter(entry => entry.cal != null && entry.protein != null && entry.carbs != null && entry.fat != null).length} of ${data.entries.length} entries have energy and all main macros`}</Text>
          {data.entries.some(entry => entry.nutritionBasis === "per_100g") ? <Text style={[type("body"), { color: colors.danger, marginTop: 8 }]}>{th ? "มีรายการเก่าที่ใช้ฐานต่อ 100 กรัม/มล. ยอดรวมอาจไม่ตรงปริมาณที่กินจริง กรุณาตรวจหน่วยบริโภค" : "Some older entries use a per-100 g/ml basis. Totals may not match what you ate; review serving sizes."}</Text> : null}
          <Text style={[type("caption"), { color: colors.text2, marginTop: 8 }]}>{th ? "ข้อมูลนี้สะท้อนเฉพาะสิ่งที่บันทึก ยังใช้สรุปว่าได้รับสารอาหารเพียงพอทั้งวันไม่ได้" : "This reflects recorded food only, not whether your full-day intake is adequate."}</Text>
        </Card> : null}
        {(data?.entries.length ? metrics : []).map(([label, value, unit]) => <Card key={label}><View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <Text style={[type("body"), { color: colors.text2 }]}>{label}</Text>
          <Text style={[type("headline"), { color: colors.text1 }]}>{value == null ? "—" : Number(value.toFixed(1))} {unit}</Text>
        </View></Card>)}
        {data?.entries.length ? <Card>
          <Text style={[type("headline"), { color: colors.text1, marginBottom: 12 }]}>{th ? "รายการอาหารในวันนี้" : "Food recorded on this day"}</Text>
          {data.entries.map(entry => <View key={entry.id} style={{ marginBottom: 14 }}>
            <Text style={[type("body"), { color: colors.text1 }]}>{entry.time} · {entry.product || (th ? "ไม่ทราบชื่อสินค้า" : "Unnamed product")}</Text>
            <Text style={[type("caption"), { color: colors.text2 }]}>{entry.cal == null ? "—" : Number(entry.cal.toFixed(1))} kcal · {th ? "โปรตีน" : "Protein"} {entry.protein == null ? "—" : Number(entry.protein.toFixed(1))} g</Text>
          </View>)}
        </Card> : null}
        <Text style={[type("caption"), { color: colors.text2 }]}>{th ? "รวมเฉพาะค่าที่มีข้อมูลในรายการที่บันทึก — ไม่ได้หมายถึงศูนย์ และยอดอาจไม่ครบหากฉลากบางรายการขาดข้อมูล" : "Totals include only available nutrients in logged entries. — means unknown, not zero; incomplete labels may understate totals."}</Text>
        <Button title={th ? "บันทึกอาหารวันนี้" : "Log food today"} onPress={() => router.push("/meal-log")} />
      </>}
    </ScrollView>
    <TabBar active={1} tabs={[
      { label: th ? "หน้าแรก" : "Home", icon: "house" },
      { label: th ? "ภาพรวม" : "Overview", icon: "chart.bar" },
      { label: th ? "บันทึกอาหาร" : "Meal log", icon: "calendar" },
    ]} onChange={index => { if (index === 0) router.replace("/home"); if (index === 2) router.replace("/meal-log"); }} />
  </SafeAreaView>;
}
