/**
 * Overview tab — 2nd of the 3 TabBar destinations (Home / Overview / Meal Log, decision 16 Aug
 * 2569 recorded in components/ui/TabBar.tsx). Not part of the original HANDOFF/reskin's 19-screen
 * list — the tab slot has existed in home.tsx/meal-log.tsx's TABS since that decision, but tapping
 * it only ever showed t("notAvailableYet") because no destination screen existed. This is that
 * screen, built the same way every other real screen in this app is: real design tokens, real
 * API data, honest empty/loading/error states — no mock numbers.
 *
 * Originated from a rough prototype (frontend/app/overview.tsx on feature/overview-tab, Aug 24
 * 2569 — a Daily/Weekly/Monthly period toggle over a placeholder "Nutrition Stats" card) built
 * against the pre-redesign frontend with hardcoded StyleSheet colors and static empty-state text,
 * no real data wired at all. Rebuilt here against the current design system and, where the old
 * draft was a static mock, wired to GET /api/meal-log for real.
 *
 * ⚠️ Backend limit that shapes this screen: GET /api/meal-log only ever returns one calendar
 * day (optional ?date=, default today — docs/API_CONTRACT.md §7). There is no date-range summary
 * endpoint, so Weekly/Monthly here are lib/useOverviewStats.ts fetching 7/30 individual days in
 * parallel and summing client-side — not a backend-computed total. "All time" is deliberately not
 * offered as a period: there is no honest way to know an account's full history with the current
 * API (GET /api/scan-history also caps at 2 rows, so it can't stand in for a real total either).
 * The real fix is a backend date-range aggregation endpoint — Santa doesn't own backend/schema
 * (see engineering-notes.md's "team boundary discipline"), so that's a conversation with Sirawich,
 * not something silently worked around further here.
 *
 * Targets shown are the same per-day personal targets Home/Adjust Goals use (useDailyTargets →
 * computeNutritionTargets), multiplied by the number of days in the selected period — a plain
 * derived number (dailyTarget × days), not a separately invented one. Same three-way profile
 * status as every other screen that reads targets (ok / incomplete / unsupported_sex) via
 * DailyTargetsNotice, so this screen never fabricates a target it can't actually compute.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DailyTargetsNotice } from "@/components/DailyTargetsNotice";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { NavBar } from "@/components/ui/NavBar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Segmented } from "@/components/ui/Segmented";
import { TabBar } from "@/components/ui/TabBar";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { useDailyTargets } from "@/lib/useDailyTargets";
import { OVERVIEW_PERIOD_DAYS, useOverviewStats, type OverviewPeriod } from "@/lib/useOverviewStats";

const PERIODS: OverviewPeriod[] = ["daily", "weekly", "monthly"];
const PERIOD_LABEL_KEY = {
  daily: "overviewPeriodDaily",
  weekly: "overviewPeriodWeekly",
  monthly: "overviewPeriodMonthly",
} as const;

export default function Overview() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  const [periodIndex, setPeriodIndex] = useState(0);
  const period = PERIODS[periodIndex];
  const days = OVERVIEW_PERIOD_DAYS[period];

  const { status: targetsStatus, errorInfo: targetsErrorInfo, result: targetsResult, reload: reloadTargets } = useDailyTargets();
  const { status: statsStatus, errorInfo: statsErrorInfo, summary, reload: reloadStats } = useOverviewStats(period);

  // ทั้งสอง hook มี useFocusEffect ของตัวเองอยู่แล้ว (โหลดใหม่ทุกครั้งที่กลับมาที่จอนี้ เดียวกับ
  // Home/Meal Log) — ไม่ต้องเพิ่ม useFocusEffect อีกชั้นที่นี่

  function handleTabChange(index: number) {
    if (index === 0) {
      router.push("/home");
      return;
    }
    if (index === 2) {
      router.push("/meal-log");
      return;
    }
    // index 1 (Overview) — already here, no-op
  }

  const anyError = targetsStatus === "error" || statsStatus === "error";
  const anyUnauthorized = targetsErrorInfo?.code === "unauthorized" || statsErrorInfo?.code === "unauthorized";
  const loading = targetsStatus === "loading" || statsStatus === "loading";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar title={t("navOverview")} variant="root" largeTitle />

      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xl, gap: space.lg }}>
        <Segmented
          items={PERIODS.map((p) => ({ label: t(PERIOD_LABEL_KEY[p]) }))}
          index={periodIndex}
          onChange={setPeriodIndex}
        />

        {anyUnauthorized ? (
          <SessionExpiredNotice />
        ) : anyError ? (
          <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
            <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
            <Text
              style={[type("subhead", "600"), { color: colors.brandPrimary }]}
              onPress={() => {
                reloadTargets();
                reloadStats();
              }}
            >
              {t("retry")}
            </Text>
          </View>
        ) : (
          <>
            <Card loading={loading}>
              {!loading && targetsResult ? (
                targetsResult.status === "ok" ? (
                  <View style={{ gap: space.md }}>
                    <Text style={[type("headline"), { color: colors.text1 }]}>{t("overviewNutritionTitle")}</Text>
                    <View style={{ gap: 26, marginTop: space.sm }}>
                      <ProgressBar
                        label={t("calories")}
                        value={summary?.cal ?? null}
                        target={targetsResult.targets.calories * days}
                        unit="kcal"
                      />
                      <ProgressBar
                        label={t("protein")}
                        value={summary?.protein ?? null}
                        target={targetsResult.targets.proteinG * days}
                        unit="g"
                      />
                      <ProgressBar
                        label={t("carbs")}
                        value={summary?.carbs ?? null}
                        target={targetsResult.targets.carbsG * days}
                        unit="g"
                      />
                      <ProgressBar
                        label={t("fiber")}
                        value={summary?.fiber ?? null}
                        target={targetsResult.targets.fiberG * days}
                        unit="g"
                      />
                    </View>
                    <Text style={[type("caption"), { color: colors.text3 }]}>{t("dailyTargetsSourceNoteFourMetrics")}</Text>
                  </View>
                ) : (
                  <DailyTargetsNotice result={targetsResult} />
                )
              ) : null}
            </Card>

            <Card loading={loading}>
              {!loading && summary ? (
                summary.entryCount > 0 ? (
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Metric value={String(summary.entryCount)} label={t("mealsLoggedLabel")} />
                    <Metric
                      value={summary.upfPercent !== null ? `${Math.round(summary.upfPercent)}%` : "—"}
                      label={t("upfMetricLabel")}
                    />
                  </View>
                ) : (
                  <EmptyState
                    glyph="chart.bar"
                    line={t("overviewEmptyLine")}
                    actionTitle={t("recentScansEmptyAction")}
                    onPress={() => router.push("/scan")}
                  />
                )
              ) : null}
            </Card>
          </>
        )}
      </ScrollView>

      <TabBar
        tabs={[
          { label: t("navHome"), icon: "house" },
          { label: t("navOverview"), icon: "chart.bar" },
          { label: t("navMealLog"), icon: "calendar" },
        ]}
        active={1}
        onChange={handleTabChange}
      />
    </SafeAreaView>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={{ alignItems: "flex-start", gap: 2 }}>
      <Text style={[type("title2", "700"), { color: colors.text1 }]}>{value}</Text>
      <Text style={[type("footnote"), { color: colors.text2 }]}>{label}</Text>
    </View>
  );
}
