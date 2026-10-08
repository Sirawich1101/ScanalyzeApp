import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import * as Crypto from "expo-crypto";
import { InputAccessoryView, Keyboard, Platform, Text, View } from "react-native";
import { ApiRequestError, postLabelMealLog } from "@/lib/api";
import { parseAmount } from "@/lib/mealPortion";
import type { AnalysisResult, MealType } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { space } from "@/lib/theme/tokens";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Chip } from "./ui/Chip";
import { Input } from "./ui/Input";
import { SessionExpiredNotice } from "./SessionExpiredNotice";

export function LabelMealForm({ result, panel: Panel }: { result: AnalysisResult; panel: React.ComponentType<{ children: React.ReactNode; onDismiss: () => void }> }) {
  const { language, t } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const unknownName = /^(unidentified|unknown|ไม่ทราบ)/i.test(result.name);
  const [name, setName] = useState(unknownName ? "" : result.name);
  const [meal, setMeal] = useState<MealType | null>(null);
  const [amount, setAmount] = useState("");
  const nutrition = result.labelNutrition;
  const [unit, setUnit] = useState<"g" | "ml" | null>(nutrition?.unit ?? null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [rescan, setRescan] = useState(false);
  const lock = useRef(false);
  const lastRequest = useRef<{ fingerprint: string; id: string } | null>(null);
  const quantity = parseAmount(amount);
  const ready = !!result.labelLogToken && !!name.trim() && name.trim().length <= 160 && !!meal && !!unit && quantity !== null && confirmed;
  const dismiss = () => { if (!lock.current) router.back(); };
  const change = () => setConfirmed(false);
  function scanAgain() {
    if (!lock.current) router.replace({ pathname: "/scan", params: { mode: "label", labelContext: JSON.stringify({ ...result, labelLogToken: undefined, labelNutrition: undefined }) } });
  }
  async function submit() {
    if (!ready || !meal || !unit || quantity === null || lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      const payload = { labelLogToken: result.labelLogToken!, name: name.trim(), mealType: meal, amountQuantity: quantity, amountUnit: unit, confirmed: true as const };
      const fingerprint = JSON.stringify(payload);
      if (lastRequest.current?.fingerprint !== fingerprint) lastRequest.current = { fingerprint, id: Crypto.randomUUID() };
      await postLabelMealLog({ ...payload, requestId: lastRequest.current!.id });
      router.replace("/meal-log");
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === "unauthorized") setExpired(true);
      else {
        if (e instanceof ApiRequestError && e.code === "label_receipt_invalid") setRescan(true);
        setError(th ? "บันทึกไม่สำเร็จ ลองใหม่หรือถ่ายฉลากอีกครั้ง" : "Could not save. Retry or scan the label again.");
      }
    } finally { lock.current = false; setBusy(false); }
  }
  const style = [type("body"), { color: colors.text2 }];
  const macros = [
    ["energy-kcal_100g", th ? "พลังงาน" : "Energy", "kcal"],
    ["proteins_100g", th ? "โปรตีน" : "Protein", "g"],
    ["carbohydrates_100g", th ? "คาร์บ" : "Carbs", "g"],
    ["fat_100g", th ? "ไขมัน" : "Fat", "g"],
    ["fiber_100g", th ? "ใยอาหาร" : "Fiber", "g"],
  ];
  return <Panel onDismiss={dismiss}>
    {expired ? <SessionExpiredNotice /> : <View style={{ gap: space.md }}>
      <Text style={[type("title3"), { color: colors.text1 }]}>{t("addToMealLogButton")}</Text>
      <Text style={[type("caption"), { color: colors.text2 }]}>{th ? "จากฉลาก · บันทึกเฉพาะบัญชีคุณ" : "From label · saved only to your account"}</Text>
      <Input value={name} maxLength={160} onChangeText={v => { setName(v); change(); }} disabled={busy} placeholder={th ? "ชื่ออาหารหรือสินค้า" : "Food or product name"} accessibilityLabel={th ? "ชื่อสินค้า" : "Product name"} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
        {(["breakfast", "lunch", "dinner", "snack"] as const).map(m => <Chip key={m} label={th ? { breakfast: "เช้า", lunch: "กลางวัน", dinner: "เย็น", snack: "ของว่าง" }[m] : m[0].toUpperCase() + m.slice(1)} selected={meal === m} disabled={busy} onPress={() => setMeal(m)} />)}
      </View>
      <Text style={style}>{th ? "ปริมาณที่กินจริง" : "Amount eaten"}</Text>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        {(["g", "ml"] as const).filter(v => !nutrition || nutrition.unit === v).map(v => <Chip key={v} label={v === "g" ? (th ? "กรัม" : "grams") : (th ? "มล." : "mL")} selected={unit === v} disabled={busy} onPress={() => { setUnit(v); change(); }} />)}
      </View>
      <Input value={amount} onChangeText={v => { setAmount(v); change(); }} keyboardType="decimal-pad" inputMode="decimal" disabled={busy}
        inputAccessoryViewID={Platform.OS === "ios" ? "label-amount-keyboard" : undefined} placeholder={th ? "เช่น 250" : "e.g. 250"} accessibilityLabel={th ? "ปริมาณที่กิน" : "Amount eaten"} />
      {nutrition ? <Card variant="inset">
        <Text style={[type("footnote", "600"), { color: colors.text1 }]}>{th ? `AI อ่านจากฉลากต่อ ${nutrition.quantity} ${nutrition.unit}` : `AI read from label per ${nutrition.quantity} ${nutrition.unit}`}</Text>
        {macros.map(([key, label, suffix]) => <Text key={key} style={style}>{label}: {nutrition.nutrients[key] == null ? "—" : `${nutrition.nutrients[key]} ${suffix}`}{quantity !== null && nutrition.per100Nutrients[key] != null ? ` → ${Number((nutrition.per100Nutrients[key]! * quantity / 100).toFixed(1))} ${suffix}` : ""}</Text>)}
        <Text style={[type("caption"), { color: colors.text2 }]}>{th ? "AI อาจอ่านผิด · ตรวจค่ากับฉลากก่อนบันทึก" : "AI can misread · check these values against the label"}</Text>
      </Card> : <Text style={style}>{th ? "ยังไม่มีค่าโภชนาการ บันทึกอาหารได้ แต่ไม่นับเป็นศูนย์แคลอรี" : "Nutrition is unknown. You can log the food; it is not counted as zero calories."}</Text>}
      <Card selected={confirmed} disabled={busy} accessibilityRole="checkbox" accessibilityState={{ checked: confirmed }}
        accessibilityLabel={nutrition ? (th ? "ตรวจข้อมูลกับฉลากแล้ว" : "Checked against the label") : (th ? "ยืนยันบันทึกโดยยังไม่ทราบโภชนาการ" : "Log with nutrition still unknown")}
        onPress={() => { if (!busy) setConfirmed(v => !v); }}>
        <Text style={[type("body"), { color: colors.text1 }]}>{confirmed ? "✓ " : "○ "}{nutrition ? (th ? "ตรวจข้อมูลกับฉลากแล้ว" : "Checked against the label") : (th ? "ยืนยันบันทึกโดยยังไม่ทราบโภชนาการ" : "Log with nutrition still unknown")}</Text>
      </Card>
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button title={t("addToMealLogButton")} onPress={submit} disabled={!ready || rescan} loading={busy} />
      <Button title={t("scanLabelButton")} variant="secondary" onPress={scanAgain} disabled={busy} />
    </View>}
    <View style={{ marginTop: space.sm }}><Button title={t("cancel")} variant="secondary" onPress={dismiss} disabled={busy} /></View>
    {Platform.OS === "ios" ? <InputAccessoryView nativeID="label-amount-keyboard"><View style={{ backgroundColor: colors.surface1, padding: space.sm }}><Button title={th ? "เสร็จ" : "Done"} variant="secondary" onPress={Keyboard.dismiss} /></View></InputAccessoryView> : null}
  </Panel>;
}
