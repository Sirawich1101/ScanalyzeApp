/**
 * HANDOFF §4, screen 12 — Add to Meal Log
 * screen 10 behind → scrim → sheet (grabber → title → subtitle → Meal Type 2×2 →
 * Portion Size stepper → Time → Notes → Cancel + Add)
 *
 * Presented as a transparentModal (see app/_layout.tsx) so Product Analysis stays mounted
 * behind the scrim, same pattern already established for screen 08 Adjust Goals.
 *
 * Hand-rolled scrim + bottom-anchored panel (NOT the shared <Sheet> component) — Sheet wraps
 * its content in its own RN <Modal transparent>, which would nest a second native modal window
 * inside a route the navigator is already presenting as transparentModal. adjust-goals.tsx hit
 * this same shape (a "modal card" screen 08) and hand-rolled its scrim+card for exactly this
 * reason rather than reusing Sheet; this screen follows that precedent, bottom-anchored with a
 * grabber instead of adjust-goals' centered card.
 *
 * Two real API gaps (docs/API_CONTRACT.md §8, already documented there — not discovered here)
 * shape this screen:
 *   - The artboard's "Time" field shows an editable-looking value, but POST /api/meal-log has
 *     no logged_at field at all — the backend always uses now(). Rendered here as a plain
 *     read-only line (the time the sheet was opened), never a fake editable control.
 *   - "Notes (optional)" has no backing column in meal_log_entries at all. Rendered as a
 *     disabled input — can't be typed into, so nothing the user writes is ever silently
 *     discarded — rather than omitted outright, since the rest of the artboard's layout holds.
 *
 * Serving rollout: fetch explicit serving metadata before saving. Default to one serving;
 * whole-package mode requires a label-confirmed quantity in the same unit. No silent
 * per-100 fallback. The backend checks the reviewed version and freezes nutrient values.
 * See docs/SERVING_ROLLOUT.md and migration 010.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { readPortionPreference } from "@/lib/portionPreference";
import { useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { parseAmount, portionState, type PortionMode } from "@/lib/mealPortion";
import { InputAccessoryView, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiRequestError, getServingOptions, postMealLog, type ServingOptions } from "@/lib/api";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Stepper } from "@/components/ui/Stepper";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { isBrandDerivedName, pickBrandAlias } from "@/lib/productDisplay";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import type { MealType } from "@/lib/types";

const MEAL_TYPES: { id: MealType; labelKey: TranslationKey; icon: Parameters<typeof Icon>[0]["name"] }[] = [
  { id: "breakfast", labelKey: "mealTypeBreakfast", icon: "cup.and.saucer" },
  { id: "lunch", labelKey: "mealTypeLunch", icon: "sun.max" },
  { id: "dinner", labelKey: "mealTypeDinner", icon: "moon" },
  { id: "snack", labelKey: "mealTypeSnack", icon: "i-apple" },
];

const MIN_PORTIONS = 0.5;
// ไม่มีสเปกกำหนดขอบเขตบนไว้ — เลข 20 กันค่าที่ไม่สมเหตุสมผลจากการกดพลาด ไม่ใช่ค่าจริงจากที่ไหน
const MAX_PORTIONS = 20;

export default function AddToMealLog() {
  const { barcode, name, brand } = useLocalSearchParams<{ barcode: string; name: string; brand?: string }>();
  const router = useRouter();
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const insets = useSafeAreaInsets();

  const [mealType, setMealType] = useState<MealType | null>(null);
  const [portions, setPortions] = useState(1);
  const [servingMode, setServingMode] = useState<PortionMode>("package");
  const [amountSize, setAmountSize] = useState("");
  const [amountUnit, setAmountUnit] = useState<"g" | "ml" | null>(null);
  const [options, setOptions] = useState<ServingOptions | null>(null);
  const [loadedBarcode, setLoadedBarcode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packageSize, setPackageSize] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [reload, setReload] = useState(0);
  const th = language === "th";
  useEffect(() => {
    let active = true;
    if (!barcode) return;
    const request = Promise.resolve().then(() => {
      if (!active) return null;
      setLoadingOptions(true); setOptions(null); setError(null); setConfirmed(false); setLoadedBarcode(null);
      return Promise.all([getServingOptions(barcode), readPortionPreference().catch(() => "serving" as const)]);
    });
    request.then((result) => {
      if (!result) return;
      const [value, preference] = result;
      if (!active) return;
      setLoadedBarcode(barcode);
      setConfirmed(false);
      setOptions(value);
      const hasServing = value.servingQuantity && value.unit && Object.values(value.nutrients).some(v => v !== null);
      setServingMode(hasServing ? preference : "amount");
      setPortions(1);
      setAmountSize(""); setAmountUnit(value.nutritionUnit ?? null);
      setPackageSize(value.packageQuantity?.toString() ?? "");
    }).catch((error) => {
      if (active) setError(error instanceof ApiRequestError && error.code === "product_not_found"
        ? (th ? "สินค้าไม่อยู่ในแคตตาล็อก กรุณาสแกนอีกครั้ง" : "Product is not in the catalog. Please scan it again.")
        : (th ? "เชื่อมต่อข้อมูลอาหารไม่ได้ กรุณาลองใหม่ เซิร์ฟเวอร์อาจกำลังเริ่มทำงาน" : "Could not connect to food data. Retry; the server may be waking up."));
    }).finally(() => { if (active) setLoadingOptions(false); });
    return () => { active = false; };
  }, [barcode, reload, th]);
  const packageQuantity = parseAmount(packageSize);
  const amountQuantity = parseAmount(amountSize);
  const portion = portionState(loadedBarcode === barcode ? options : null, servingMode,
    servingMode === "amount" ? amountQuantity : packageQuantity, amountUnit, portions);
  const { servingReady } = portion;
  const submissionLock = useRef(false);
  const lastRequest = useRef<{ fingerprint: string; id: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // แยกจาก error ธรรมดา — 401 ไม่มีทางแก้ด้วยการกดปุ่มเดิมซ้ำ (ฟอร์มเดิมยังโชว์อยู่ กด "เพิ่มลงบันทึก"
  // อีกกี่ครั้งก็ 401 ซ้ำเหมือนเดิม) ต้องพาไปล็อกอินใหม่จริงๆ ไม่ใช่แค่โชว์ข้อความดิบจาก backend
  const [sessionExpired, setSessionExpired] = useState(false);
  const [loggedAt] = useState(() => new Date());

  function dismiss() {
    if (!submitting) router.back();
  }

  async function handleSubmit() {
    // ปุ่มถูก disable ไว้แล้วตอน mealType เป็น null (ดู Button ด้านล่าง) — กันซ้ำเฉยๆ
    if (!barcode || !mealType || !options || !portion.ready || !confirmed || submissionLock.current) return;
    submissionLock.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const payload = { barcode, portions, mealType, servingMode,
        packageQuantity: servingMode === "package" ? packageQuantity! : undefined,
        amountQuantity: servingMode === "amount" ? amountQuantity! : undefined,
        amountUnit: servingMode === "amount" ? amountUnit! : undefined,
        servingVersion: options.version };
      // Re-review after a timeout must still recover an already saved identical meal.
      const fingerprint = JSON.stringify({ ...payload, servingVersion: undefined });
      if (lastRequest.current?.fingerprint !== fingerprint) lastRequest.current = { fingerprint, id: Crypto.randomUUID() };
      await postMealLog({ ...payload, requestId: lastRequest.current!.id });
      // replace ไม่ใช่ push — กด back จากหน้า Meal Log ไม่ควรย้อนกลับมาเจอ sheet ที่บันทึกสำเร็จ
      // ไปแล้วอีกรอบ (เหตุผลเดียวกับที่ signup.tsx ใช้ replace ตอนสมัครสำเร็จได้ session ทันที)
      router.replace("/meal-log");
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === "unauthorized") {
        setSessionExpired(true);
      } else {
        setError(err instanceof ApiRequestError ? err.message : String(err));
      }
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  if (sessionExpired) {
    // เดิม (ก่อน fix) แค่โชว์ error.message ดิบจาก backend ("กรุณาเข้าสู่ระบบก่อนใช้งาน") เป็นตัวหนังสือ
    // เล็กๆ ใต้ฟอร์มเดิมที่ยังกดซ้ำได้ — กดซ้ำก็ 401 อีกเหมือนเดิมไม่มีทางไปต่อจริง แทนที่ทั้งฟอร์มด้วย
    // สถานะที่พาไปล็อกอินใหม่ได้จริง เหมือนเคส !barcode/!name ด้านล่างที่แทนที่ทั้งฟอร์มเหมือนกัน
    return (
      <SheetPanel onDismiss={dismiss} insetBottom={insets.bottom}>
        <SessionExpiredNotice />
        <View style={{ marginTop: space.sm }}>
          <Button title={t("cancel")} variant="secondary" onPress={dismiss} />
        </View>
      </SheetPanel>
    );
  }

  if (!barcode || !name) {
    // ปกติมาจาก product-analysis.tsx เสมอพร้อม params จริง — กันไว้เฉยๆ ไม่ควรเกิดขึ้นจริง
    return (
      <SheetPanel onDismiss={dismiss} insetBottom={insets.bottom}>
        <Text style={[type("body"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
        <View style={{ marginTop: space.lg }}>
          <Button title={t("cancel")} variant="secondary" onPress={dismiss} />
        </View>
      </SheetPanel>
    );
  }

  const portionUnit = servingMode === "package" ? (th ? "บรรจุภัณฑ์" : "packages") : (th ? "หน่วยบริโภค" : "servings");
  const unitLabel = (servingMode === "amount" ? amountUnit : options?.unit) === "ml" ? (th ? "มล." : "mL") : (th ? "กรัม" : "g");
  const totalServings = servingMode !== "amount" ? portion.factor : null;
  const preview = (key: string) => {
    const value = portion.nutrients?.[key];
    return value != null && portion.factor != null ? (value * portion.factor).toLocaleString(th ? "th-TH" : "en-US", { maximumFractionDigits: 1 }) : "—";
  };
  // brand ที่มาจาก router param เป็นค่าดิบเสมอ (อาจมีหลายชื่อคั่นด้วยจุลภาค) — product-analysis.tsx
  // ไม่ตัดทิ้งก่อนส่งมาแล้ว ต้องเลือก alias ตามภาษาปัจจุบัน "และ" เช็คว่าซ้ำกับ name ไหมตรงนี้ทั้งคู่
  // ณ เวลา render เพราะทั้งสองอย่างขึ้นกับภาษาที่เปลี่ยนได้หลังหน้านี้เปิดแล้ว (ดู isBrandDerivedName)
  const pickedBrand = pickBrandAlias(brand || null, language);
  const displayBrand = pickedBrand && !isBrandDerivedName(name, pickedBrand) ? pickedBrand : null;
  const subtitle = displayBrand ? `${name} • ${displayBrand}` : name;

  return (
    <SheetPanel onDismiss={dismiss} insetBottom={insets.bottom}>
      <Text style={[type("title3"), { color: colors.text1 }]}>{t("addToMealLogButton")}</Text>
      <Text
        style={[type("subhead"), { color: colors.text2, marginTop: 2, marginBottom: space.lg }]}
        numberOfLines={1}
      >
        {subtitle}
      </Text>

      <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: space.sm }]}>
        {t("mealTypeLabel")}
      </Text>
      <View style={styles.grid}>
        {MEAL_TYPES.map((m) => {
          const selected = mealType === m.id;
          return (
            <View key={m.id} style={styles.gridCell}>
              <Card selected={selected} onPress={() => { if (!submitting) setMealType(selected ? null : m.id); }}>
                <View style={{ alignItems: "center", gap: space.xs }}>
                  <Icon name={m.icon} size={22} color={selected ? colors.brandPrimary : colors.text2} />
                  <Text
                    style={[
                      type("subhead", selected ? "600" : "400"),
                      { color: selected ? colors.brandPrimary : colors.text1 },
                    ]}
                  >
                    {t(m.labelKey)}
                  </Text>
                </View>
              </Card>
            </View>
          );
        })}
      </View>

      <Text
        style={[type("footnote", "600"), { color: colors.text2, marginTop: space.lg, marginBottom: space.sm }]}
      >
        {t("portionSizeLabel")}
      </Text>
      {loadingOptions ? <Text style={{ color: colors.text2 }}>{th ? "กำลังโหลดหน่วยบริโภค…" : "Loading serving information…"}</Text> : null}
      {!loadingOptions && !servingReady && !portion.amountReady ? <View style={{ gap: space.sm }}>
        <Text style={[type("body"), { color: colors.text2 }]}>{th
          ? "ยังไม่มีขนาดหน่วยบริโภคและโภชนาการที่ตรวจสอบได้ จึงยังบันทึกแบบหน่วยบริโภคไม่ได้ ระบบจะไม่เดาว่า 1 หน่วยเท่ากับทั้งขวด"
          : "Verified serving information is unavailable. We will not assume one serving means one package."}</Text>
        <Button title={th ? "โหลดข้อมูลอีกครั้ง" : "Retry"} variant="secondary" onPress={() => { setOptions(null); setError(null); setLoadingOptions(true); setConfirmed(false); setReload(v => v + 1); }} />
      </View> : null}
      {loadingOptions ? <Text style={[type("caption"), { color: colors.text2 }]}>{th ? "เซิร์ฟเวอร์ฟรีอาจใช้เวลาเริ่มทำงานประมาณ 1 นาที ยกเลิกได้ระหว่างรอ" : "The free server may need up to a minute to wake. You can cancel while waiting."}</Text> : null}
      {!loadingOptions && options && (servingReady || portion.amountReady) ? <View style={{ gap: space.md }}>
        {servingReady ? <>
        <Text style={[type("body"), { color: colors.text1 }]}>{th ? "1 หน่วยบริโภค = " : "1 serving = "}{options.servingQuantity} {unitLabel}</Text>
        <Card selected={servingMode === "serving"} onPress={() => { if (!submitting) { setServingMode("serving"); setPortions(1); setConfirmed(false); } }}>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "เลือกจำนวนหน่วยบริโภค" : "Choose servings"}</Text>
        </Card>
        <Card selected={servingMode === "package"} onPress={() => { if (!submitting) { setServingMode("package"); setPortions(1); setConfirmed(false); } }}>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "กินทั้งบรรจุภัณฑ์" : "Eat the whole package"}</Text>
          <Text style={{ color: colors.text2 }}>{th ? "ทั้งขวด / ทั้งซอง อาจมีมากกว่า 1 หน่วยบริโภค" : "A bottle or bag may contain more than one serving."}</Text>
        </Card>
        </> : <Text style={[type("body"), { color: colors.text2 }]}>{th
          ? "ไม่มีขนาดหน่วยบริโภค แต่มีโภชนาการต่อ 100 กรัม/มล. ระบุปริมาณที่กินจริงและตรวจหน่วยกับฉลากก่อนบันทึก"
          : "Serving size is missing, but per-100 nutrition is available. Enter the amount you ate and verify the unit against the label."}</Text>}
        {portion.amountReady ? <Card selected={servingMode === "amount"} onPress={() => { if (!submitting) { setServingMode("amount"); setPortions(1); setConfirmed(false); } }}>
          <Text style={[type("headline"), { color: colors.text1 }]}>{th ? "กรอกปริมาณที่กินจริง" : "Enter the amount eaten"}</Text>
        </Card> : null}
        {servingMode === "package" ? <View style={{ gap: space.sm }}>
          <Text style={[type("body"), { color: colors.text2 }]}>{th ? `ขนาดทั้งบรรจุภัณฑ์ตามฉลาก (${unitLabel})` : `Package size from the label (${unitLabel})`}</Text>
          <Input value={packageSize} keyboardType="decimal-pad" inputMode="decimal"
            inputAccessoryViewID={Platform.OS === "ios" ? "package-quantity-keyboard" : undefined}
            onChangeText={value => { setPackageSize(value); setConfirmed(false); }} disabled={submitting} placeholder={th ? "กรอกปริมาณสุทธิ ไม่ใช่กรัมโปรตีน" : "Net quantity, not grams of protein"} />
          {!options.packageQuantity ? <Text style={{ color: colors.danger }}>{th ? "ขนาดบรรจุภัณฑ์จากฐานข้อมูลไม่มีหรือขัดแย้งกัน กรุณากรอกจากฉลาก" : "Package size is missing or inconsistent. Enter it from the label."}</Text> : null}
        </View> : null}
        {servingMode === "amount" ? <View style={{ gap: space.sm }}>
          <Text style={[type("body"), { color: colors.text2 }]}>{th ? "หน่วยของข้อมูลโภชนาการบนฉลาก" : "Unit used by the nutrition label"}</Text>
          <View style={{ flexDirection: "row", gap: space.sm }}>
            {(["g", "ml"] as const).filter(unit => !options.nutritionUnit || unit === options.nutritionUnit).map(unit => <View key={unit} style={{ flex: 1 }}>
              <Card selected={amountUnit === unit} onPress={() => { if (!submitting) { setAmountUnit(unit); setConfirmed(false); } }}>
                <Text style={[type("headline"), { color: colors.text1, textAlign: "center" }]}>{unit === "g" ? (th ? "กรัม (g)" : "grams (g)") : (th ? "มิลลิลิตร (mL)" : "milliliters (mL)")}</Text>
              </Card>
            </View>)}
          </View>
          <Text style={[type("body"), { color: colors.text2 }]}>{th ? `ปริมาณที่กินจริง (${amountUnit ? unitLabel : "g / mL"})` : `Amount eaten (${amountUnit ? unitLabel : "g / mL"})`}</Text>
          <Input value={amountSize} keyboardType="decimal-pad" inputMode="decimal"
            inputAccessoryViewID={Platform.OS === "ios" ? "package-quantity-keyboard" : undefined}
            onChangeText={value => { setAmountSize(value); setConfirmed(false); }} disabled={submitting}
            placeholder={th ? "เช่น 85 ไม่ใช่กรัมโปรตีน" : "e.g. 85, not grams of protein"} />
        </View> : <Stepper value={portions} min={MIN_PORTIONS} max={MAX_PORTIONS} step={0.5} onChange={value => { if (!submitting) { setPortions(value); setConfirmed(false); } }} unit={portionUnit} />}
        <Text style={[type("body"), { color: colors.text1 }]}>{th ? "ที่จะบันทึก: " : "To be logged: "}{preview("energy-kcal_100g")} kcal · {th ? "โปรตีน " : "Protein "}{preview("proteins_100g")} g</Text>
        {totalServings != null ? <Text style={{ color: colors.text2 }}>{th ? "รวม " : "Total: "}{Number(totalServings.toFixed(2))} {th ? "หน่วยบริโภค" : "servings"}</Text> : null}
        <Text style={[type("caption"), { color: colors.text2 }]}>{th ? "ข้อมูลจาก Open Food Facts อาจคลาดเคลื่อน โปรดเทียบหน่วยบริโภคและโภชนาการกับฉลากก่อนยืนยัน — หมายถึงไม่มีข้อมูล ไม่ใช่ศูนย์" : "Open Food Facts data may be inaccurate. Check serving size and nutrition against the label. — means unknown, not zero."}</Text>
        <Card selected={confirmed} onPress={() => { if (!submitting) setConfirmed(v => !v); }}>
          <Text style={[type("body"), { color: colors.text1 }]}>{confirmed ? "✓ " : "○ "}{th ? "ตรวจแล้ว ขนาดและโภชนาการตรงกับฉลาก" : "I checked: size and nutrition match the label"}</Text>
        </Card>
      </View> : null}

      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.lg }}>
        <Icon name="clock" size={16} color={colors.text2} />
        <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("timeLabel")}</Text>
        <Text style={[type("body"), { color: colors.text1, marginLeft: "auto" }]}>
          {loggedAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </Text>
      </View>

      {error ? <Text style={[type("footnote"), { color: colors.danger, marginTop: space.md }]}>{error}</Text> : null}

      {/* แนวตั้ง ไม่ใช่แถวเดียวกัน 50/50 — "เพิ่มลงบันทึกมื้ออาหาร" เป็นสตริงปุ่มที่ยาวที่สุดในแอป
          ตามที่ thai-copy-glossary.md เตือนไว้ตรงๆ ("longest button string — stress-test it") ถ้า
          บีบครึ่งแถวจะถูกตัดเหลือ "เพิ่มลงบันทึกมื้อ…" เหมือนที่พบจริง — ใช้ full-width สองปุ่มซ้อนกัน
          แบบเดียวกับที่ product-analysis.tsx ใช้ปุ่มคำเดียวกันนี้อยู่แล้วโดยไม่มีปัญหา แทนที่จะย่อคำไทย
          ที่ glossary ล็อกไว้ */}
      <View style={{ gap: space.sm, marginTop: space.xl }}>
        {/* mealType เป็น null ได้จริงที่ backend (POST /api/meal-log ไม่ validate ค่านี้ — ดู
            API_CONTRACT.md) แต่ปล่อยให้บันทึกแบบไม่เลือกมื้อได้จากจอนี้จะทำให้เอนทรีนั้นหายไปจาก
            ทุกแท็บมื้ออาหารบนจอ 13 (เจอเข้าได้แค่ผ่านแท็บ "All" เท่านั้น) — บังคับเลือกก่อนกดที่นี่
            แทนที่จะเดาค่า default (เช่นจากเวลาปัจจุบัน) ให้ผู้ใช้ */}
        <Button
          title={t("addToMealLogButton")}
          variant="primary"
          onPress={handleSubmit}
          loading={submitting}
          disabled={mealType === null || !portion.ready || !confirmed || loadingOptions}
        />
        {!loadingOptions && !submitting && (servingReady || portion.amountReady) && (!mealType || !portion.ready || !confirmed) ? <Text style={[type("caption"), { color: colors.text2, textAlign: "center" }]}>{th ? "เลือกมื้อ ระบุปริมาณ แล้วติ๊กยืนยันว่าเทียบกับฉลากแล้ว" : "Choose a meal, enter the quantity, then confirm it matches the label."}</Text> : null}
        <Button title={t("cancel")} variant="secondary" onPress={dismiss} disabled={submitting} />
      </View>
    </SheetPanel>
  );
}

/** Bottom-anchored scrim+panel, hand-rolled instead of the shared <Sheet> — see file header. */
function SheetPanel({
  children,
  onDismiss,
  insetBottom,
}: {
  children: React.ReactNode;
  onDismiss: () => void;
  insetBottom: number;
}) {
  const { colors } = useAppearance();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== "ios"} behavior="height">
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
        onPress={onDismiss}
        accessibilityLabel="Dismiss"
      />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface1, paddingBottom: insetBottom || space.lg },
          elevation.E3.rn,
        ]}
      >
        <View style={styles.grabberRow}>
          <View style={[styles.grabber, { backgroundColor: colors.text3 }]} />
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"} keyboardDismissMode="interactive">
          {children}
        </ScrollView>
      </View>
      {Platform.OS === "ios" && (
        <InputAccessoryView nativeID="package-quantity-keyboard">
          <View style={{ backgroundColor: colors.surface1, padding: space.sm, alignItems: "flex-end" }}>
            <Button title="Done / เสร็จ" variant="text" onPress={Keyboard.dismiss} />
          </View>
        </InputAccessoryView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "88%",
    borderTopLeftRadius: radius.sheetTop,
    borderTopRightRadius: radius.sheetTop,
    overflow: "hidden",
  },
  grabberRow: { alignItems: "center", paddingVertical: 10 },
  grabber: { width: 36, height: 4, borderRadius: 2 },
  content: { padding: space.xl },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -space.xs },
  gridCell: { width: "50%", padding: space.xs },
});
