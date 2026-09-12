/**
 * HANDOFF §4, screen 07 — Home
 * status → app bar (wordmark · Upgrade · avatar) → hairline → Daily Targets card (4
 * ProgressBars, gap 26) → 2 recent scan rows (gap 12) → ScanAction → TabBar
 *
 * Avatar initial now comes from useDisplayIdentity() (lib/profile.ts) — real session email +
 * user_profiles.display_name via GET /api/me, same identity Settings/Profile (15/16) show,
 * not the old hardcoded "J" mock persona.
 *
 * Recent scans (K.6) now come from GET /api/scan-history — the last real piece of fabricated
 * data on this screen (mockScan1/2Name/Subtitle showed "Greek Yogurt"/"Instant Noodles" no
 * matter what the account had actually scanned). scan_history (migration 003) existed since
 * before this round but had no route reading or writing it at all — wired end-to-end this
 * round (backend/src/routes/scan.ts, analyzeLabel.ts, scanHistory.ts).
 *
 * Reskin note (Defect 6): "the scan action floats 20pt above the glass tab bar and 20pt
 * in from the right edge, clear of every label." Defect 11: "one ProgressBar everywhere,
 * 8pt, capsule, surface-2 track, mint fill, tabular value with the unit one step down."
 */
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DailyTargetsNotice } from "@/components/DailyTargetsNotice";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { ListRow, ListRowDotPill } from "@/components/ui/ListRow";
import { Logo } from "@/components/ui/Logo";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ScanAction } from "@/components/ui/ScanAction";
import { Skeleton } from "@/components/ui/Skeleton";
import { TabBar } from "@/components/ui/TabBar";
import { ApiRequestError, getScanHistory } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { isBrandDerivedName, pickBrandAlias } from "@/lib/productDisplay";
import { useDisplayIdentity } from "@/lib/profile";
import { formatRelativeTime } from "@/lib/relativeTime";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, layout, scoreColors, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import type { ScanHistoryEntry } from "@/lib/types";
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
  const { initial, nameLoaded } = useDisplayIdentity();
  const {
    status: targetsStatus,
    errorInfo: targetsErrorInfo,
    result: targetsResult,
    mealLog,
    reload: reloadTargets,
  } = useDailyTargets();

  const [scanHistoryStatus, setScanHistoryStatus] = useState<"loading" | "error" | "ready">("loading");
  // เดิม .catch() ทิ้ง error ไปเลย เหลือแค่ "error" เฉยๆ แยกไม่ออกว่า 401 (session หมดอายุ, มีทางแก้จริง
  // คือไปล็อกอินใหม่) กับ error อื่น (เน็ตหลุด/server พัง, มีแต่ retry ให้กด) — ต้องรู้ code ถึงจะเลือก
  // ข้อความ/ปุ่มที่ตรงกับสาเหตุจริงได้ (ดู SessionExpiredNotice)
  const [scanHistoryErrorCode, setScanHistoryErrorCode] = useState<string | null>(null);
  const [scans, setScans] = useState<ScanHistoryEntry[]>([]);

  const loadScanHistory = useCallback(() => {
    setScanHistoryStatus("loading");
    setScanHistoryErrorCode(null);
    getScanHistory()
      .then((res) => {
        setScans(res.scans);
        setScanHistoryStatus("ready");
      })
      .catch((err) => {
        setScanHistoryErrorCode(err instanceof ApiRequestError ? err.code : null);
        setScanHistoryStatus("error");
      });
  }, []);

  // เดียวกับ useDailyTargets — โหลดใหม่ทุกครั้งที่กลับมาที่แท็บนี้ ไม่ใช่แค่ครั้งแรกที่ mount เพราะ
  // สแกนสินค้าใหม่แล้วกลับมา Home ต้องเห็นรายการอัปเดตทันที ไม่ใช่ค้างของเก่าจนกว่าจะ reload แอปทั้งก้อน
  useFocusEffect(
    useCallback(() => {
      loadScanHistory();
    }, [loadScanHistory])
  );

  // Meal Log (screen 13) now exists — wiring this tab is the one part of "no dead buttons"
  // this screen was still missing. Overview has no screen yet (Group C+), same "not available
  // yet" treatment as every other unbuilt destination in this app rather than a silent no-op.
  function handleTabChange(index: number) {
    if (index === 2) {
      router.push("/meal-log");
      return;
    }
    if (index === 1) {
      router.push("/overview");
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
            {/* nameLoaded gate — เดิมโชว์อักษรย่อของ profileNameFallback ("S" จาก "Scanalyze
                User") วาบก่อนชื่อจริงโหลดเสร็จทุก cold start เหมือนบั๊กตระกูลเดียวกับ "no goal
                set" ที่โผล่ก่อน loading จบ */}
            {nameLoaded ? (
              <Text style={[type("headline"), { color: colors.onBrand }]}>{initial}</Text>
            ) : (
              <Skeleton width={16} height={16} radius={8} />
            )}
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
            targetsErrorInfo?.code === "unauthorized" ? (
              <SessionExpiredNotice />
            ) : (
              <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
                <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
                <Pressable onPress={reloadTargets}>
                  <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
                </Pressable>
              </View>
            )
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

        <View style={{ marginTop: space.xl }}>
          {scanHistoryStatus === "loading" ? (
            <View style={{ gap: space.md }}>
              <RecentScanRow loading />
              <RecentScanRow loading />
            </View>
          ) : scanHistoryStatus === "error" ? (
            scanHistoryErrorCode === "unauthorized" ? (
              // เดิม (targetsStatus 401 พร้อมกัน) การ์ด Daily Targets ด้านบนบอกไปแล้วว่าต้องล็อกอิน
              // ใหม่ — ที่นี่ยังโชว์ซ้ำด้วยข้อความสั้นๆ แทนแถบเต็ม ไม่ให้จอดูรกด้วยปุ่ม Log In สองจุด
              <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>
                {t("sessionExpiredTitle")}
              </Text>
            ) : (
              <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
                <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>
                  {t("recentScansErrorLine")}
                </Text>
                <Pressable onPress={loadScanHistory}>
                  <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
                </Pressable>
              </View>
            )
          ) : scans.length > 0 ? (
            <View style={{ gap: space.md }}>
              {scans.map((scan) => (
                <RecentScanRow key={scan.id} scan={scan} />
              ))}
            </View>
          ) : (
            <EmptyState
              glyph="viewfinder"
              line={t("recentScansEmptyLine")}
              actionTitle={t("recentScansEmptyAction")}
              onPress={() => router.push("/scan")}
            />
          )}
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
function RecentScanRow({ scan, loading }: { scan?: ScanHistoryEntry; loading?: boolean }) {
  const { colors } = useAppearance();
  const { t, language } = useLanguage();

  const containerStyle = [
    { backgroundColor: colors.surface1, borderRadius: 16, paddingVertical: 7, paddingHorizontal: 14 },
    elevation.E1.rn,
  ];

  if (loading || !scan) {
    return (
      <View style={containerStyle}>
        <ListRow title="" loading />
      </View>
    );
  }

  // scan.name ผ่าน fallbackName() มาแล้วฝั่ง backend เสมอ (อาจเป็นยี่ห้อล้วนๆ ถ้าสินค้าไม่มีชื่อจริง
  // เช่นน้ำดื่มที่มีแค่ยี่ห้อ) — isBrandDerivedName กันไม่ให้ subtitle ซ้ำคำเดิมกับ title ในเคสนั้น
  // (เดียวกับที่ meal-log.tsx ทำกับ entry.brand อยู่แล้ว — ปัญหาเดียวกันเป๊ะ คนละหน้าจอ)
  const pickedBrand = pickBrandAlias(scan.brand, language);
  const brandLabel = pickedBrand && !isBrandDerivedName(scan.name, pickedBrand) ? pickedBrand : null;
  const time = formatRelativeTime(scan.scannedAt, t);
  const subtitle = brandLabel ? `${brandLabel} · ${time}` : time;
  const dotColor = scan.novaGroup == null ? colors.text3 : scoreColors.nova[scan.novaGroup].fill;

  return (
    <View style={containerStyle}>
      <ListRow
        title={scan.name}
        subtitle={subtitle}
        trailing={<ListRowDotPill dotColor={dotColor} label={scan.novaGroup == null ? "NOVA —" : `NOVA ${scan.novaGroup}`} />}
      />
    </View>
  );
}
