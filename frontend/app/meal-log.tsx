/**
 * HANDOFF §4, screen 13 — Meal Log
 * nav (back · title · grid) → Daily Summary card (5 metrics) → search → Segmented (All + 4 meal
 * icons) → "Today" → entries → near-empty/empty/search-no-results → TabBar
 *
 * "Meal Log" is its own TabBar destination, not pushed from Overview — see the 16 Aug 2569
 * decision recorded in components/ui/TabBar.tsx (the artboard's own "Pushed from Overview" note
 * is stale, per that file's comment). Reached from Home's TabBar, or via router.replace() right
 * after a successful Add to Meal Log submission (screen 12).
 *
 * Real backend behavior this screen must stay honest about (docs/API_CONTRACT.md §7 —
 * already-recorded decisions, not new ones made here):
 *   - A per-entry cal/protein/carbs/fat of null means "no nutriments for this product" and is
 *     never shown as 0, never silently folded into the daily totals.
 *   - The daily summary itself already excludes those entries from cal/protein/carbs/fat (the
 *     backend computes it that way) — this screen adds a visible note when that's actually
 *     happened, so e.g. "290 cal" doesn't quietly read as "everything logged today" when a
 *     product with no nutrition data was also logged and isn't in that number.
 *   - upfPercent is computed from nova_group, which every entry has — never affected by missing
 *     nutriments, so no disclaimer applies to that one metric.
 *   - Each summary metric (cal/protein/carbs/fat/upfPercent) is `number | null` — `null` means no
 *     entry today contributed anything to that specific metric (zero qualifying entries, not
 *     "measured and it's zero"). Found on-device: one logged item with no nutrition data used to
 *     render this as a real "0 / 0g / 0g / 0g / 0%" alongside the correct exclusion disclaimer —
 *     technically not wrong per-field, but read together as "you ate nothing today," which isn't
 *     what happened. Rendered here the same honest way the entry rows already treat a missing
 *     macro: an em dash, not a number.
 *
 * Two artboard details that don't match the real API, found while building this:
 *   - The artboard shows a product thumbnail per entry; GET /api/meal-log's entries have no
 *     imageUrl field at all (docs/API_CONTRACT.md §7). Each row uses a generic icon tile instead.
 *   - Segmented's shared component only ever rendered text labels — extended it with an optional
 *     icon (components/ui/Segmented.tsx) to support HANDOFF's "All + 4 meal icons" filter here,
 *     rather than falling back to 5 text segments that wouldn't match the artboard at all.
 */
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiRequestError, getMealLog } from "@/lib/api";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { ListRow, ListRowScorePair } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { ScoreBadge } from "@/components/ui/ScoreBadge";
import { Segmented } from "@/components/ui/Segmented";
import { TabBar } from "@/components/ui/TabBar";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { toNutriGrade } from "@/lib/nutriGrade";
import { formatNutritionBasisLabel } from "@/lib/nutritionBasis";
import { isBrandDerivedName, pickBrandAlias } from "@/lib/productDisplay";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import type { MealLogEntry, MealLogResponse, MealType } from "@/lib/types";

const FILTER_IDS: (MealType | "all")[] = ["all", "breakfast", "lunch", "dinner", "snack"];

const MEAL_TYPE_ICON: Record<MealType, Parameters<typeof Icon>[0]["name"]> = {
  breakfast: "cup.and.saucer",
  lunch: "sun.max",
  dinner: "moon",
  snack: "i-apple",
};

const MEAL_TYPE_LABEL_KEY: Record<MealType, TranslationKey> = {
  breakfast: "mealTypeBreakfast",
  lunch: "mealTypeLunch",
  dinner: "mealTypeDinner",
  snack: "mealTypeSnack",
};

const round1 = (n: number) => Math.round(n * 10) / 10;

// นับว่า "ไม่มีข้อมูลโภชนาการเลย" เฉพาะตอนทั้ง 4 ค่าเป็น null พร้อมกัน — บาง entry มีแค่บาง
// macro เป็น null (เช่น มี cal แต่ไม่มี protein) ซึ่งไม่ใช่กรณี "ไม่มีข้อมูลเลย" แถวนั้นยังต้อง
// แสดงตัวเลขที่มีจริงได้ตามปกติ เว้นแต่ค่าที่ขาดไปต้องขึ้น "—" ไม่ใช่เลข 0
function hasAnyNutrition(entry: Pick<MealLogEntry, "cal" | "protein" | "carbs" | "fat">) {
  return entry.cal !== null || entry.protein !== null || entry.carbs !== null || entry.fat !== null;
}

type Status = "loading" | "error" | "ready";

export default function MealLog() {
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  const [status, setStatus] = useState<Status>("loading");
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [data, setData] = useState<MealLogResponse | null>(null);
  const [searchText, setSearchText] = useState("");
  const [filterIndex, setFilterIndex] = useState(0);

  const load = useCallback(() => {
    setStatus("loading");
    setErrorInfo(null);
    getMealLog()
      .then((res) => {
        setData(res);
        setStatus("ready");
      })
      .catch((err) => {
        setErrorInfo({
          code: err instanceof ApiRequestError ? err.code : "network_error",
          message: err instanceof ApiRequestError ? err.message : String(err),
        });
        setStatus("error");
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function notAvailableYet() {
    Alert.alert(t("notAvailableYet"));
  }

  function handleTabChange(index: number) {
    if (index === 0) router.push("/home");
    else if (index === 1) router.push("/overview");
    // index 2 (Meal Log) — already here, no-op
  }

  const filterId = FILTER_IDS[filterIndex];
  const allEntries = data?.entries ?? [];
  const filteredEntries = allEntries.filter((entry) => {
    if (filterId !== "all" && entry.mealType !== filterId) return false;
    const q = searchText.trim().toLowerCase();
    if (!q) return true;
    return (entry.product?.toLowerCase().includes(q) ?? false) || (entry.brand?.toLowerCase().includes(q) ?? false);
  });
  const excludedCount = allEntries.filter((entry) => !hasAnyNutrition(entry)).length;
  const isFiltering = filterId !== "all" || searchText.trim() !== "";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="pushed"
        title={t("navMealLog")}
        back={() => router.back()}
        trailing={
          <Pressable onPress={notAvailableYet} hitSlop={8} accessibilityRole="button">
            <Icon name="square.grid.3x3" size={20} color={colors.text2} />
          </Pressable>
        }
      />

      {status === "loading" ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.brandPrimary} />
        </View>
      ) : status === "error" ? (
        errorInfo?.code === "unauthorized" ? (
          // เดิมโชว์แค่ headline เปล่า ไม่มีข้อความ ไม่มีปุ่มเลย — ผู้ใช้ติดอยู่ตรงนี้กดอะไรไม่ได้เลย
          // จนกว่าจะบังเอิญนึกออกเองว่าต้องไปเปิดจอ Log In เอง ใช้ตัวกลางร่วมกับทุกจอที่รับ 401 ได้
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl }}>
            <SessionExpiredNotice titleKey="mealLogLoginPrompt" />
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl, gap: space.md }}>
            <Icon name="exclamationmark.triangle" size={32} color={colors.warning} />
            <Text style={[type("headline"), { color: colors.text1, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
            {errorInfo ? (
              <>
                <Text style={[type("body"), { color: colors.text2, textAlign: "center" }]}>{errorInfo.message}</Text>
                <Button title={t("retry")} variant="primary" onPress={load} />
              </>
            ) : null}
          </View>
        )
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.lg }}>
          {/* ไม่มีเอนทรีเลย (บัญชีใหม่/ยังไม่ได้บันทึกอะไรวันนี้) แปลว่าทุก metric เป็น null หมด —
              การ์ดที่เต็มไปด้วย "— — — — —" เหนือ EmptyState ด้านล่างที่บอกเรื่องเดียวกันอยู่แล้ว
              (ยังไม่มีอะไรให้สรุป) ซ้ำซ้อนโดยไม่จำเป็น ไม่โชว์การ์ดนี้เลยดีกว่าโชว์การ์ดที่ไม่มีอะไรจะสรุป */}
          {allEntries.length > 0 ? <DailySummaryCard data={data!} excludedCount={excludedCount} /> : null}

          <Input
            variant="text"
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t("searchMealsPlaceholder")}
          />

          <Segmented
            items={FILTER_IDS.map((id) => ({
              label: id === "all" ? t("segmentAllLabel") : "",
              icon: id === "all" ? undefined : MEAL_TYPE_ICON[id],
              accessibilityLabel: id === "all" ? undefined : t(MEAL_TYPE_LABEL_KEY[id]),
            }))}
            index={filterIndex}
            onChange={setFilterIndex}
          />

          {filteredEntries.length > 0 ? (
            <>
              <Text style={[type("footnote", "600"), { color: colors.text2 }]}>{t("todayLabel")}</Text>
              <View style={{ gap: space.sm }}>
                {filteredEntries.map((entry) => (
                  <MealLogEntryRow key={entry.id} entry={entry} />
                ))}
              </View>
              {!isFiltering ? (
                <EmptyState
                  glyph="checkmark.circle"
                  line={t("mealLogAllLoggedLine")}
                  actionTitle={t("scanAnotherButton")}
                  onPress={() => router.push("/scan")}
                />
              ) : null}
            </>
          ) : allEntries.length === 0 ? (
            <EmptyState
              glyph="tray"
              line={t("mealLogEmptyLine")}
              actionTitle={t("scanAnotherButton")}
              onPress={() => router.push("/scan")}
            />
          ) : (
            <EmptyState
              glyph="magnifyingglass"
              line={t("mealLogNoResultsLine")}
              actionTitle={t("mealLogClearSearchButton")}
              onPress={() => {
                setSearchText("");
                setFilterIndex(0);
              }}
            />
          )}
        </ScrollView>
      )}

      <TabBar
        tabs={[
          { label: t("navHome"), icon: "house" },
          { label: t("navOverview"), icon: "chart.bar" },
          { label: t("navMealLog"), icon: "calendar" },
        ]}
        active={2}
        onChange={handleTabChange}
      />
    </SafeAreaView>
  );
}

function DailySummaryCard({ data, excludedCount }: { data: MealLogResponse; excludedCount: number }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const count = data.entries.length;

  return (
    <Card>
      <Text style={[type("headline"), { color: colors.text1 }]}>{t("dailySummaryLabel")}</Text>
      <Text style={[type("footnote"), { color: colors.text2, marginBottom: space.md }]}>
        {count} {t(count === 1 ? "mealTodaySingular" : "mealsTodayPlural")}
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Metric value={data.summary.cal !== null ? String(Math.round(data.summary.cal)) : "—"} label={t("calories")} />
        <Metric value={data.summary.protein !== null ? `${round1(data.summary.protein)}g` : "—"} label={t("protein")} />
        <Metric value={data.summary.carbs !== null ? `${round1(data.summary.carbs)}g` : "—"} label={t("carbs")} />
        <Metric value={data.summary.fat !== null ? `${round1(data.summary.fat)}g` : "—"} label={t("fat")} />
        <Metric
          value={data.summary.upfPercent !== null ? `${data.summary.upfPercent}%` : "—"}
          label={t("upfMetricLabel")}
        />
      </View>
      {excludedCount > 0 ? (
        <Text style={[type("caption"), { color: colors.text3, marginTop: space.sm }]}>
          {t("summaryExcludesPrefix")}
          {excludedCount}
          {t(excludedCount === 1 ? "summaryExcludesItemSingular" : "summaryExcludesItemPlural")}
        </Text>
      ) : null}
      {/* ยอดรวมด้านบนถูกต้องเสมอไม่ว่า basis จะผสมกันไหม (แต่ละเอนทรีคูณด้วยฐานของตัวเองก่อนรวมแล้ว
          ที่ backend) แต่ต้องบอกตรงๆ ว่าวันนี้มีทั้งสองฐานปนกัน ไม่ใช่ปล่อยให้ดูเหมือนยอดเดียวกันหมด
          (ดู docs/API_CONTRACT.md §8's summary.basis) */}
      {data.summary.basis === "mixed" ? (
        <Text style={[type("caption"), { color: colors.text3, marginTop: space.sm }]}>
          {t("summaryMixedBasisNote")}
        </Text>
      ) : null}
    </Card>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      <Text style={[type("headline"), { color: colors.text1 }]}>{value}</Text>
      <Text style={[type("caption"), { color: colors.text2 }]}>{label}</Text>
    </View>
  );
}

function MealLogEntryRow({ entry }: { entry: MealLogEntry }) {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  const nutriGrade = toNutriGrade(entry.nutriScore);
  const timeLabel = new Date(entry.time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const portionUnit = entry.portions === 1 ? t("portionSingular") : t("portionsPlural");
  // ต้องติดไปกับตัวเลขของ "แถวนี้โดยเฉพาะ" เสมอ — แถวเก่า (ก่อน migration 009) กับแถวใหม่ในวัน
  // เดียวกันมีฐานคนละอย่างกันได้จริง (ดู lib/nutritionBasis.ts, docs/API_CONTRACT.md §8)
  const basisLabel = formatNutritionBasisLabel(entry, t, language);
  const anyNutrition = hasAnyNutrition(entry);
  // fallbackName() (backend) ตกไปใช้ brand ตรงๆ เป็น product name ตอนไม่มี name_th/name_en —
  // เลือก alias ที่ตรงภาษาปัจจุบันก่อน (entry.brand ที่ backend ส่งมาเป็นค่าดิบ ไม่ตัดทิ้งเหลือ
  // ชื่อเดียว) แล้วค่อยเช็คว่าซ้ำกับ product name ไหม — ต้องเช็คกับ alias ที่ "จะโชว์จริง" ไม่ใช่
  // กับ brand ดิบทั้งก้อน ไม่งั้นลำดับ alias ใน OFF (เช่น "เนสเล่, Nestlé" vs "Nestlé, เนสเล่")
  // จะทำให้ผลต่างกันโดยไม่เกี่ยวกับภาษาเลย (ดู isBrandDerivedName)
  const pickedBrand = pickBrandAlias(entry.brand, language);
  const brandSubtitle =
    (pickedBrand && !isBrandDerivedName(entry.product ?? "", pickedBrand) ? pickedBrand : null) ?? undefined;

  return (
    <Card variant="inset">
      <ListRow
        title={entry.product ?? "—"}
        subtitle={brandSubtitle}
        leading={
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.tile,
              backgroundColor: colors.surface1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="cube" size={20} color={colors.text3} />
          </View>
        }
        trailing={
          <ListRowScorePair
            left={entry.nova ? <ScoreBadge kind="nova" value={entry.nova} size="sm" /> : null}
            right={nutriGrade ? <ScoreBadge kind="nutri" value={nutriGrade} size="sm" /> : null}
          />
        }
      />
      <Text style={[type("footnote"), { color: colors.text2, marginTop: space.xs }]}>
        {timeLabel} · {entry.portions} {portionUnit} · {basisLabel}
      </Text>
      {anyNutrition ? (
        <Text style={[type("footnote"), { color: colors.text1 }]}>
          {entry.cal !== null ? `${Math.round(entry.cal)} cal` : "—"} · P:{" "}
          {entry.protein !== null ? `${round1(entry.protein)}g` : "—"} · C:{" "}
          {entry.carbs !== null ? `${round1(entry.carbs)}g` : "—"} · F:{" "}
          {entry.fat !== null ? `${round1(entry.fat)}g` : "—"}
        </Text>
      ) : (
        <Text style={[type("footnote"), { color: colors.text3, fontStyle: "italic" }]}>
          {t("mealLogEntryNoNutritionData")}
        </Text>
      )}
    </Card>
  );
}
