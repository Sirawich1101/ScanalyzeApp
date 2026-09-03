/**
 * HANDOFF §4, screen 07 — Home
 * status → app bar (wordmark · Upgrade · avatar) → hairline → Daily Targets card (4
 * ProgressBars, gap 26) → 2 recent scan rows (gap 12) → ScanAction → TabBar
 *
 * Avatar initial now comes from useDisplayIdentity() (lib/profile.ts) — real session email +
 * user_profiles.display_name via GET /api/me, same identity Settings/Profile (15/16) show,
 * not the old hardcoded "J" mock persona. The 2 recent-scan rows are still mocked product data
 * (no backend scan history endpoint yet) — separate gap from user identity, untouched here.
 *
 * Reskin note (Defect 6): "the scan action floats 20pt above the glass tab bar and 20pt
 * in from the right edge, clear of every label." Defect 11: "one ProgressBar everywhere,
 * 8pt, capsule, surface-2 track, mint fill, tabular value with the unit one step down."
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DailyTargetsNotice } from "@/components/DailyTargetsNotice";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ListRow, ListRowDotPill } from "@/components/ui/ListRow";
import { Logo } from "@/components/ui/Logo";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ScanAction } from "@/components/ui/ScanAction";
import { TabBar } from "@/components/ui/TabBar";
import { useLanguage } from "@/lib/i18n";
import { useDisplayIdentity } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, layout, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { useDailyTargets } from "@/lib/useDailyTargets";

const TABS = [
  { label: "navHome" as const, icon: "house" as const },
  { label: "navOverview" as const, icon: "chart.bar" as const },
  { label: "navMealLog" as const, icon: "calendar" as const },
];

export default function Home() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const { initial } = useDisplayIdentity();
  const { status: targetsStatus, result: targetsResult, mealLog, reload: reloadTargets } = useDailyTargets();

  // Meal Log (screen 13) now exists — wiring this tab is the one part of "no dead buttons"
  // this screen was still missing. Overview has no screen yet (Group C+), same "not available
  // yet" treatment as every other unbuilt destination in this app rather than a silent no-op.
  function handleTabChange(index: number) {
    if (index === 2) {
      router.push("/meal-log");
      return;
    }
    if (index === 1) {
      Alert.alert(t("notAvailableYet"));
      return;
    }
    setActiveTab(index);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <View
        style={{
          height: 56,
          paddingHorizontal: space.xl,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Logo
          size={34}
          primaryColor={colors.brandPrimary}
          accentColor={colors.accentMint}
          wordmark={{ fontSize: 22, letterSpacing: -0.5, marginLeft: -2, gap: 1 }}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
          {/* Reached: had no destination at all before screen 15 existed, not merely a
              missing onPress. */}
          <Pressable
            onPress={() => router.push("/settings")}
            hitSlop={6}
            style={{ width: 34, height: 34, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name="gearshape" size={20} color={colors.text2} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/upgrade")}
            style={{
              height: 34,
              paddingHorizontal: 14,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: colors.hairline,
              backgroundColor: colors.brandSurface,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("upgrade")}</Text>
          </Pressable>
          {/* Reached: same as the gear — no Profile screen existed to point this at before. */}
          <Pressable
            onPress={() => router.push("/profile")}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.brandPrimary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type("headline"), { color: colors.onBrand }]}>{initial}</Text>
          </Pressable>
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />

      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: layout.tabBarHeight + 40 }}>
        <Card>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 22,
            }}
          >
            <Text style={[type("headline"), { color: colors.text1 }]}>{t("dailyTargets")}</Text>
            <Pressable onPress={() => router.push("/adjust-goals")}>
              <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("dailyTargetsViewDetails")}</Text>
            </Pressable>
          </View>
          {targetsStatus === "loading" ? (
            <View style={{ gap: 26 }}>
              <ProgressBar label={t("calories")} value={0} target={1} unit="kcal" loading />
              <ProgressBar label={t("protein")} value={0} target={1} unit="g" loading />
              <ProgressBar label={t("carbs")} value={0} target={1} unit="g" loading />
              <ProgressBar label={t("fiber")} value={0} target={1} unit="g" loading />
            </View>
          ) : targetsStatus === "error" ? (
            <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
              <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
              <Pressable onPress={reloadTargets}>
                <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
              </Pressable>
            </View>
          ) : targetsResult?.status === "ok" ? (
            <View style={{ gap: 26 }}>
              <ProgressBar label={t("calories")} value={mealLog?.summary.cal ?? null} target={targetsResult.targets.calories} unit="kcal" />
              <ProgressBar label={t("protein")} value={mealLog?.summary.protein ?? null} target={targetsResult.targets.proteinG} unit="g" />
              <ProgressBar label={t("carbs")} value={mealLog?.summary.carbs ?? null} target={targetsResult.targets.carbsG} unit="g" />
              <ProgressBar label={t("fiber")} value={mealLog?.summary.fiber ?? null} target={targetsResult.targets.fiberG} unit="g" />
              {/* PROMPT K.6 ข้อ 2 — คาร์บ/โปรตีน/แคลอรี่คำนวณจากโปรไฟล์จริง แต่ใยอาหารเป็นค่า
                  อ้างอิงคงที่เท่ากันทุกคน (ดู nutritionTargets.ts หัวข้อ 7) ต้องไม่ปนกันแบบเงียบๆ */}
              <Text style={[type("caption"), { color: colors.text3 }]}>{t("dailyTargetsSourceNoteFourMetrics")}</Text>
            </View>
          ) : targetsResult ? (
            <DailyTargetsNotice result={targetsResult} />
          ) : null}
        </Card>

        <View style={{ gap: space.md, marginTop: space.xl }}>
          <RecentScanRow
            name={t("mockScan1Name")}
            subtitle={t("mockScan1Subtitle")}
            dotColor={colors.success}
            novaLabel="NOVA 1"
          />
          <RecentScanRow
            name={t("mockScan2Name")}
            subtitle={t("mockScan2Subtitle")}
            dotColor={colors.danger}
            novaLabel="NOVA 4"
          />
        </View>
      </ScrollView>

      <View style={{ position: "absolute", right: space.xl, bottom: layout.tabBarHeight + space.xl }}>
        <ScanAction onPress={() => router.push("/scan")} />
      </View>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <TabBar
          tabs={TABS.map((tab) => ({ label: t(tab.label), icon: tab.icon })) as [
            { label: string; icon: (typeof TABS)[number]["icon"] },
            { label: string; icon: (typeof TABS)[number]["icon"] },
            { label: string; icon: (typeof TABS)[number]["icon"] },
          ]}
          active={activeTab}
          onChange={handleTabChange}
        />
      </View>
    </SafeAreaView>
  );
}

/** Reskin: surface-1 card, radius16, shadow E1, padding 7/14 — tighter than the generic
 * Card component's 16pt default, so built as a plain row rather than forcing Card's API. */
function RecentScanRow({
  name,
  subtitle,
  dotColor,
  novaLabel,
}: {
  name: string;
  subtitle: string;
  dotColor: string;
  novaLabel: string;
}) {
  const { colors } = useAppearance();

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface1,
          borderRadius: 16,
          paddingVertical: 7,
          paddingHorizontal: 14,
        },
        elevation.E1.rn,
      ]}
    >
      <ListRow title={name} subtitle={subtitle} trailing={<ListRowDotPill dotColor={dotColor} label={novaLabel} />} />
    </View>
  );
}
