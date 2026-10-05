/**
 * HANDOFF §4, screen 08 — Adjust Goals
 * Home (07) behind, dimmed → scrim → modal card at y=132: title → subtitle → 4 goal
 * rows (Calories/Protein/Carbs/Fiber, each current/target/unit) → Cancel + Save Changes
 *
 * Presented as a transparentModal (see app/_layout.tsx's <Stack.Screen name="adjust-goals">)
 * so Home stays mounted and visible behind the scrim natively, instead of this screen
 * re-rendering a fake copy of Home's own layout.
 *
 * PROMPT K.6 — rebuilt from an editable form into a read-only breakdown, reusing the exact
 * ProgressBar rows Home (07) already shows for the same 4 metrics:
 *   - "current" was always real meal-log data (today's totals) presented as an editable
 *     TextInput — editing a measured value is dishonest regardless of what happens to target.
 *   - "target" was editable but save() only ever did `console.log(...)` then closed — nothing
 *     was ever persisted anywhere, so the edit was a lie the first time anyone used it.
 *   - Building real persistence (an override that has to win over the computed value on every
 *     one of screens 07/08/14) means a new migration, and it would break the one invariant
 *     already verified for nutritionTargets.ts: the 4 macros' calories sum exactly to the
 *     calorie target. Override calories alone and that stops being true. Same call already
 *     made for custom allergens in PROMPT J.8: a half-honest version of a feature isn't worth
 *     building for a demo app. The real way to change these numbers is to change the inputs —
 *     goal/activity level/etc. in Profile — and let the formula recompute.
 * Home's own "Adjust Goals" link text stays as-is (tapping it to see/change your targets is
 * still true), but this screen's own title changed to describe what it actually is now.
 */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DailyTargetsNotice } from "@/components/DailyTargetsNotice";
import { CachedDataNotice } from "@/components/CachedDataNotice";
import { SessionExpiredNotice } from "@/components/SessionExpiredNotice";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { useDailyTargets } from "@/lib/useDailyTargets";

export default function AdjustGoals() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, errorInfo, result, mealLog, reload, refreshing, savedAt } = useDailyTargets();

  function dismiss() {
    router.back();
  }

  function goToProfile() {
    // ไม่ router.back() ก่อน push — จอนี้เป็น transparentModal, ยิง back()+push() พร้อมกันเสี่ยง
    // ชนกันระหว่างที่ modal กำลังจะปิด (ไม่มีจอไหนในแอปนี้ทำสองคำสั่ง navigation ติดกันแบบนี้มาก่อน)
    // เดียวกับปุ่มของ DailyTargetsNotice บนจอนี้เอง (สถานะ incomplete) ที่ push("/profile") ตรงๆ —
    // Home ที่ modal นี้คลุมอยู่ยังคง mounted ต่อไปตามปกติของ transparentModal, back จาก Profile
    // กลับมาที่ modal นี้ได้เหมือนเดิม
    router.push("/profile");
  }

  return (
    <View style={{ flex: 1 }}>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
        onPress={dismiss}
        accessibilityLabel={t("cancel")}
      />

      <View
        style={[
          {
            position: "absolute",
            left: space.xl,
            right: space.xl,
            top: insets.top + 73,
            backgroundColor: colors.surface1,
            borderRadius: radius.card,
            padding: space.xl,
          },
          elevation.E3.rn,
        ]}
      >
        <Text style={[type("title2"), { color: colors.text1 }]}>{t("adjustGoalsTitle")}</Text>
        <Text style={[type("subhead"), { color: colors.text2, marginTop: 2, marginBottom: 18 }]}>
          {t("adjustGoalsSubtitle")}
        </Text>

        {status === "loading" ? (
          <View style={{ gap: 18 }}>
            <ProgressBar label={t("calories")} value={0} target={1} unit="kcal" loading />
            <ProgressBar label={t("protein")} value={0} target={1} unit="g" loading />
            <ProgressBar label={t("carbs")} value={0} target={1} unit="g" loading />
            <ProgressBar label={t("fiber")} value={0} target={1} unit="g" loading />
          </View>
        ) : status === "error" ? (
          errorInfo?.code === "unauthorized" ? (
            <SessionExpiredNotice />
          ) : (
            <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
              <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("scanErrorTitle")}</Text>
              <Pressable onPress={reload}>
                <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
              </Pressable>
            </View>
          )
        ) : result?.status === "ok" ? (
          <View style={{ gap: 18 }}>
            <ProgressBar label={t("calories")} value={mealLog?.summary.cal ?? null} target={result.targets.calories} unit="kcal" />
            <ProgressBar label={t("protein")} value={mealLog?.summary.protein ?? null} target={result.targets.proteinG} unit="g" />
            <ProgressBar label={t("carbs")} value={mealLog?.summary.carbs ?? null} target={result.targets.carbsG} unit="g" />
            <ProgressBar label={t("fiber")} value={mealLog?.summary.fiber ?? null} target={result.targets.fiberG} unit="g" />
            <Text style={[type("caption"), { color: colors.text3 }]}>{t("dailyTargetsSourceNoteFourMetrics")}</Text>
          </View>
        ) : result ? (
          <DailyTargetsNotice result={result} />
        ) : null}

        {errorInfo?.code !== "unauthorized" ? <CachedDataNotice refreshing={refreshing} error={Boolean(errorInfo)} savedAt={savedAt} retry={reload} /> : null}

        <View style={{ flexDirection: "row", gap: space.sm, justifyContent: "flex-end", marginTop: space.xl }}>
          <View style={{ minWidth: 90 }}>
            <Button title={t("close")} variant="secondary" height={48} onPress={dismiss} />
          </View>
          <View style={{ minWidth: 140 }}>
            <Button title={t("goToProfile")} variant="primary" height={48} onPress={goToProfile} />
          </View>
        </View>
      </View>
    </View>
  );
}
