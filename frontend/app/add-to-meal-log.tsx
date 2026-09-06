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
 * Portions ≠ a fixed 100g reference anymore (that was true before docs/API_CONTRACT.md §8's
 * package-size-aware computation shipped — see the "protein 33 on the bottle vs 9.7 in Meal
 * Log" fix): the backend now computes per-package when it knows the product's real size
 * (products.product_quantity), falling back to per-100g only when it doesn't. This screen has
 * no way to know in advance which basis a given barcode will resolve to (it only carries
 * barcode/name/brand as params, not product_quantity) — the disclaimer under the stepper stays
 * generic on purpose ("calculated per package when known, otherwise per 100g") rather than
 * guessing. The specific basis that actually got used is shown on the saved entry afterward
 * (meal-log.tsx, via lib/nutritionBasis.ts), where the backend has already decided it.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiRequestError, postMealLog } from "@/lib/api";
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

const MIN_PORTIONS = 1;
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // แยกจาก error ธรรมดา — 401 ไม่มีทางแก้ด้วยการกดปุ่มเดิมซ้ำ (ฟอร์มเดิมยังโชว์อยู่ กด "เพิ่มลงบันทึก"
  // อีกกี่ครั้งก็ 401 ซ้ำเหมือนเดิม) ต้องพาไปล็อกอินใหม่จริงๆ ไม่ใช่แค่โชว์ข้อความดิบจาก backend
  const [sessionExpired, setSessionExpired] = useState(false);
  const [loggedAt] = useState(() => new Date());

  function dismiss() {
    router.back();
  }

  async function handleSubmit() {
    // ปุ่มถูก disable ไว้แล้วตอน mealType เป็น null (ดู Button ด้านล่าง) — กันซ้ำเฉยๆ
    if (!barcode || !mealType) return;
    setSubmitting(true);
    setError(null);
    try {
      await postMealLog({ barcode, portions, mealType });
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

  const portionUnit = portions === 1 ? t("portionSingular") : t("portionsPlural");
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
              <Card selected={selected} onPress={() => setMealType(selected ? null : m.id)}>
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
      <Stepper value={portions} min={MIN_PORTIONS} max={MAX_PORTIONS} onChange={setPortions} unit={portionUnit} />
      <Text style={[type("caption"), { color: colors.text3, marginTop: space.xs }]}>
        {t("portionBasisExplainer")}
      </Text>

      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.lg }}>
        <Icon name="clock" size={16} color={colors.text2} />
        <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("timeLabel")}</Text>
        <Text style={[type("body"), { color: colors.text1, marginLeft: "auto" }]}>
          {loggedAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </Text>
      </View>

      <Text
        style={[type("footnote", "600"), { color: colors.text2, marginTop: space.lg, marginBottom: space.sm }]}
      >
        {t("notesLabel")}
      </Text>
      <Input variant="textarea" value="" placeholder={t("notAvailableYet")} disabled />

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
          disabled={mealType === null}
        />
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
    <View style={{ flex: 1 }}>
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
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </View>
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
