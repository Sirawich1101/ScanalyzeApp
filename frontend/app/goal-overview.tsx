/**
 * HANDOFF §4, screen 14 — Goal Overview
 * goal-tinted wash (300pt) → nav (Back) → header (56pt icon + Large Title + subtitle) →
 * Daily Targets 6 tiles 2-up gap 8 → Your Progress (2 ProgressBars) → Recommended Foods (5 rows)
 *
 * PROMPT K.6 — built alongside 07/08 rather than in isolation (per the K.5 research that found
 * the artboard's target numbers had no formula/citation behind them). Reached from
 * product-analysis.tsx's Goal Match card, the only entry point wired to this screen — it did
 * not exist anywhere reachable in the app before this, despite screens 07/08 already assuming
 * a "Goal Overview (ยังไม่สร้าง)" destination existed (see health-goal.tsx's own comment).
 *
 * All 3 states this screen can land in, same three-way split as nutritionTargets.ts itself:
 *   - "ok": real numbers for all 6 tiles + 2 progress bars, computed from the profile GET
 *     /api/me returns. Calories/Protein/Carbs/Fat are personal (this user's profile); Fiber/
 *     Water are fixed guideline constants (same for everyone) — the source note under the
 *     tiles says which is which, per K.6's "don't blend the two silently."
 *   - "incomplete"/"unsupported_sex": DailyTargetsNotice, same component/copy as 07/08 — no
 *     invented numbers, ever.
 *   - no goal set at all (profile.goal is null): this screen's entire premise is "detail view
 *     of the user's ONE current goal," so without one there's nothing goal-specific to show —
 *     a plain notice pointing at Profile instead of guessing which of the 6 GOALS to render.
 *
 * "Your Progress" shows Calories + Protein — the two headline numbers, matching what most
 * nutrition-tracking UIs treat as the primary daily signal; Carbs/Fat/Fiber/Water stay in the
 * Daily Targets tiles above without their own progress bar (HANDOFF specs exactly 2 bars here).
 *
 * Recommended Foods (5 rows) is static per-goal guidance (lib/goals.ts's recommendedFoodKeys) —
 * qualitative advice, not a computed claim, same rigor as the existing per-goal hint copy, and
 * captioned so it doesn't imply it was generated from this user's data (K.6 explicit ask).
 */
import { useRouter } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DailyTargetsNotice } from "@/components/DailyTargetsNotice";
import { CachedDataNotice } from "@/components/CachedDataNotice";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ListRow } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { GOALS } from "@/lib/goals";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import type { NutritionTargets } from "@/lib/nutritionTargets";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space, withAlpha } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { useDailyTargets } from "@/lib/useDailyTargets";

const TILES: { key: keyof NutritionTargets; labelKey: TranslationKey; unit: string; icon: Parameters<typeof Icon>[0]["name"] }[] = [
  { key: "calories", labelKey: "calories", unit: "kcal", icon: "flame" },
  { key: "proteinG", labelKey: "protein", unit: "g", icon: "dumbbell" },
  { key: "carbsG", labelKey: "carbs", unit: "g", icon: "i-wheat" },
  { key: "fatG", labelKey: "fat", unit: "g", icon: "drop" },
  { key: "fiberG", labelKey: "fiber", unit: "g", icon: "leaf" },
  { key: "waterMl", labelKey: "water", unit: "mL", icon: "drop.fill" },
];
const TILE_ROWS = [
  [TILES[0], TILES[1]],
  [TILES[2], TILES[3]],
  [TILES[4], TILES[5]],
];

export default function GoalOverview() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const { status, errorInfo, result, mealLog, profile, reload, refreshing, savedAt } = useDailyTargets();

  const goal = GOALS.find((g) => g.id === profile?.goal) ?? null;
  const wash = withAlpha(goal?.hue ?? colors.text3, 0.16);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <TopFadeGradient height={300} color={wash} />
      <NavBar variant="pushed" title="" transparent back={() => router.back()} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl }}>
        {errorInfo?.code !== "unauthorized" ? <CachedDataNotice refreshing={refreshing} error={Boolean(errorInfo)} savedAt={savedAt} retry={reload} /> : null}
        {/* status ต้องเช็คก่อน !goal เสมอ — goal มาจาก profile?.goal ซึ่งเป็น null ทั้งตอน "ยังโหลด
            ไม่เสร็จ" และตอน "โหลดเสร็จแล้วแต่ไม่เคยตั้งเป้าหมายจริงๆ" เดิมเช็ค !goal ก่อน status เลย
            ทำให้จอนี้โชว์ "ยังไม่ตั้งเป้าหมาย" วาบทุกครั้งที่เปิดจอ ก่อนที่ useDailyTargets() จะโหลด
            เสร็จจริง (แม้ผู้ใช้จะตั้งเป้าหมายไว้แล้วก็ตาม) — บั๊กตระกูลเดียวกับที่ profile.tsx เพิ่งแก้
            (allergensLoaded, profileLoaded) ย้ายมาไว้ตรงนี้ให้เห็นภาพเดียวกันทั้งแอป */}
        {status === "loading" ? (
          <>
            <View style={{ alignItems: "center", marginTop: space.sm, marginBottom: space.xl }}>
              <Skeleton width={56} height={56} radius={18} />
              <View style={{ marginTop: space.md, alignItems: "center", gap: 6 }}>
                <Skeleton width={180} height={28} radius={6} />
                <Skeleton width={220} height={16} radius={5} />
              </View>
            </View>
            <Text style={[type("title3"), { color: colors.text1, marginBottom: space.md }]}>{t("dailyTargets")}</Text>
            <View style={{ gap: 8 }}>
              {TILE_ROWS.map((row, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                  {row.map((tile) => (
                    <Card key={tile.key} style={{ flex: 1 }} loading>
                      {null}
                    </Card>
                  ))}
                </View>
              ))}
            </View>
          </>
        ) : status === "error" ? (
          errorInfo?.code === "unauthorized" ? (
            <View style={{ marginTop: space.xxl }}>
              <SessionExpiredNotice />
            </View>
          ) : (
            <View style={{ alignItems: "center", gap: space.sm, marginTop: space.xxl, padding: space.lg }}>
              <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
              <Button title={t("retry")} variant="text" onPress={reload} />
            </View>
          )
        ) : !goal ? (
          <View style={{ alignItems: "center", gap: space.sm, marginTop: space.xxl, padding: space.lg }}>
            <Icon name="target" size={32} color={colors.text3} />
            <Text style={[type("headline"), { color: colors.text1, textAlign: "center" }]}>
              {t("goalOverviewNoGoalLine")}
            </Text>
            <Button title={t("goToProfile")} variant="text" onPress={() => router.push("/profile")} />
          </View>
        ) : (
          <>
            <View style={{ alignItems: "center", marginTop: space.sm, marginBottom: space.xl }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 18,
                  backgroundColor: withAlpha(goal.hue, 0.18),
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: space.md,
                }}
              >
                <Icon name={goal.icon} size={28} color={goal.hue} />
              </View>
              <Text style={[type("largeTitle"), { color: colors.text1, textAlign: "center" }]}>{t(goal.titleKey)}</Text>
              <Text style={[type("body"), { color: colors.text2, marginTop: 4, textAlign: "center" }]}>
                {t(goal.hintKey)}
              </Text>
            </View>

            <Text style={[type("title3"), { color: colors.text1, marginBottom: space.md }]}>{t("dailyTargets")}</Text>

            {/* status ("loading"/"error" ของ useDailyTargets เอง) ถูกดักไปแล้วชั้นนอกด้านบน — ถึงตรงนี้
                รับประกันว่าเป็น "ready" เสมอ เหลือแค่เช็ค result.status (สถานะ 3 แบบของสูตรคำนวณเอง:
                ok/incomplete/unsupported_sex) ซึ่งเป็นคนละสถานะกัน ไม่ใช่ของซ้ำ */}
            {result?.status === "ok" ? (
              <>
                <View style={{ gap: 8 }}>
                  {TILE_ROWS.map((row, i) => (
                    <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                      {row.map((tile) => (
                        <TargetTile
                          key={tile.key}
                          icon={tile.icon}
                          label={t(tile.labelKey)}
                          value={result.targets[tile.key]}
                          unit={tile.unit}
                        />
                      ))}
                    </View>
                  ))}
                </View>
                <Text style={[type("caption"), { color: colors.text3, marginTop: space.sm }]}>
                  {t("dailyTargetsSourceNoteGoalOverview")}
                </Text>

                <Card style={{ marginTop: space.xl }}>
                  <Text style={[type("headline"), { color: colors.text1, marginBottom: space.md }]}>{t("yourProgress")}</Text>
                  <View style={{ gap: 22 }}>
                    <ProgressBar label={t("calories")} value={mealLog?.summary.cal ?? null} target={result.targets.calories} unit="kcal" />
                    <ProgressBar label={t("protein")} value={mealLog?.summary.protein ?? null} target={result.targets.proteinG} unit="g" />
                  </View>
                </Card>

                <Text style={[type("title3"), { color: colors.text1, marginTop: space.xl, marginBottom: 2 }]}>
                  {t("recommendedFoods")}
                </Text>
                <Text style={[type("footnote"), { color: colors.text2, marginBottom: space.md }]}>{t("recommendedFoodsNote")}</Text>
                <View
                  style={{
                    backgroundColor: colors.surface1,
                    borderRadius: radius.card,
                    borderWidth: 1,
                    borderColor: colors.hairline,
                    overflow: "hidden",
                  }}
                >
                  {goal.recommendedFoodKeys.map((key, i) => (
                    <View key={key}>
                      {i > 0 ? <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} /> : null}
                      <ListRow title={t(key)} leading={<Icon name="checkmark" size={16} color={goal.hue} />} />
                    </View>
                  ))}
                </View>
              </>
            ) : result ? (
              <DailyTargetsNotice result={result} />
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function TargetTile({
  icon,
  label,
  value,
  unit,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
  value: number;
  unit: string;
}) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={[{ flex: 1, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 12 }, elevation.E1.rn]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginBottom: space.xs }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            backgroundColor: colors.surface2,
            borderWidth: 1,
            borderColor: colors.hairline,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={16} color={colors.text2} />
        </View>
        <Text style={[type("subhead"), { color: colors.text2 }]}>{label}</Text>
      </View>
      <Text style={[type("title3"), { color: colors.text1 }]}>
        {value.toLocaleString()}
        <Text style={[type("subhead", "600"), { color: colors.text2 }]}> {unit}</Text>
      </Text>
    </View>
  );
}

/**
 * เดียวกับ upgrade.tsx's TopFadeGradient เป๊ะๆ (ก็อปมาแยกไฟล์ ไม่แชร์ — เหตุผลเดียวกับที่ไฟล์นั้น
 * เองไม่แชร์กับ ScannerChrome's GradientScrim: แต่ละจอใช้สีจางที่ต่างกัน (goal-tinted ที่นี่ vs
 * brandSurface ที่ upgrade.tsx) ยังไม่มี expo-linear-gradient ติดตั้งในโปรเจกต์ — ไล่ opacity ของ
 * View สีทึบทีละแถบแทนที่จะ interpolate สี CSS สองค่าเอง)
 */
function TopFadeGradient({ height, color }: { height: number; color: string }) {
  const BANDS = 24;
  const bandHeight = height / BANDS;

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, height }} pointerEvents="none">
      {Array.from({ length: BANDS }).map((_, i) => {
        const t = (i + 0.5) / BANDS;
        const alpha = Math.max(0, 1 - t);
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              top: i * bandHeight,
              left: 0,
              right: 0,
              height: bandHeight + 1,
              backgroundColor: color,
              opacity: alpha,
            }}
          />
        );
      })}
    </View>
  );
}
