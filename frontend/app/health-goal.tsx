/**
 * HANDOFF §4, screen 04 — Health Goal
 * nav (Skip) → title Large → 4 → subhead → 18 → hairline → 20 → 6 goal tiles, 2-up grid gap 12
 * → sticky Continue bar (12/20/34) | NavBar, Card ×6, Button | default · selected · pressed
 *
 * No back button here — this is the first onboarding screen after auth (see app/login.tsx's
 * push target). Screen 05 "Tell us about yourself" has "back + Skip" nav per HANDOFF, which only
 * makes sense with this screen before it — the prior v1 wiring had 05 before 04; resequenced to
 * match HANDOFF's own back-button logic (2569-08-21).
 *
 * Icons per HANDOFF §6: target/dumbbell/heart/bolt/moon/cross.case (cross.case: mockup uses a
 * shield-plus, HANDOFF keeps cross.case — not re-litigated here).
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { putMyProfile } from "@/lib/api";
import { GOALS } from "@/lib/goals";
import { useLanguage } from "@/lib/i18n";
import { loadProfile, saveProfile, syncOrWarn } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

// GOALS rendered 2-per-row (not a single flex-wrap grid): RN's Yoga doesn't equalize cross-axis
// size across wrapped flex lines the way CSS grid/flexbox does, so a flex-wrap grid left two
// EN tiles at different heights whenever one hint wrapped to 2 lines and its neighbor didn't
// (Thai happened to wrap uniformly, which is why the bug only showed in English). Explicit rows
// + Card's flex:1 give each row real cross-axis stretch, so both tiles in a row always match
// the taller one's height.
const GOAL_ROWS = [
  [GOALS[0], GOALS[1]],
  [GOALS[2], GOALS[3]],
  [GOALS[4], GOALS[5]],
];

export default function HealthGoal() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string[]>([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadProfile().then((profile) => {
      setSelected(profile.healthGoals ?? (profile.healthGoal ? [profile.healthGoal] : []));
    });
  }, []);

  function toggleGoal(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((g) => g !== id) : [...current, id]));
  }

  async function handleContinue() {
    try {
      await saveProfile({ healthGoals: selected });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[health-goal] บันทึกข้อมูลไม่สำเร็จ", err);
    }

    // ⚠️ หน้านี้เลือกได้หลายเป้าหมาย (selected อาจมีมากกว่า 1) แต่ PUT /api/me เก็บ goal เดียว
    // (CHECK constraint 1 ค่า — migrations/005_user_profiles.sql) จึงส่งได้แค่ตัวแรกที่เลือก
    // (ลำดับตามที่แตะ ไม่ใช่ "ตัวหลัก") ตัวที่เหลือไม่ถูกส่งไปไหนเลย — เหมือนกับที่ profile.tsx's
    // "Your Goal" ก็ใช้ healthGoals?.[0] เป็นตัวแทนอยู่แล้ว (โค้ดเดิม, บรรทัด ~100) แต่นี่คือข้อมูล
    // สูญหายจริงฝั่งเซิร์ฟเวอร์ ไม่ใช่แค่ตอน render — ต้องมีคนตัดสินใจว่าจะเพิ่มคอลัมน์ array (แบบ
    // concerns) หรือทำให้หน้านี้เลือกได้ทีละอันแทน ยังไม่ตัดสินใจในรอบนี้ (scope = frontend เท่านั้น)
    if (selected.length > 0) {
      setSyncing(true);
      await syncOrWarn(t, async () => {
        await putMyProfile({ goal: selected[0] });
      });
      setSyncing(false);
    }

    router.push("/about-you");
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="root"
        largeTitle
        transparent
        title={t("healthGoalTitle")}
        trailing={<Button title={t("skip")} variant="text" onPress={() => router.push("/about-you")} />}
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}>
        <Text style={[type("subhead"), { color: colors.text2, marginTop: space.xs }]}>
          {t("healthGoalSubtitle")}
        </Text>
        <View style={[styles.hairline, { backgroundColor: colors.hairline, marginTop: 18, marginBottom: space.xl }]} />

        <View style={styles.grid}>
          {GOAL_ROWS.map((row, i) => (
            <View key={i} style={styles.gridRow}>
              {row.map((goal) => {
                const isSelected = selected.includes(goal.id);
                return (
                  <Card
                    key={goal.id}
                    style={styles.tile}
                    variant={isSelected ? "brand" : "default"}
                    selected={isSelected}
                    onPress={() => toggleGoal(goal.id)}
                  >
                    <ListRowIconTile icon={goal.icon} hue={goal.hue} />
                    <Text style={[type("headline"), { color: colors.text1, marginTop: space.sm }]}>
                      {t(goal.titleKey)}
                    </Text>
                    <Text style={[type("footnote"), { color: colors.text2, marginTop: 2 }]}>{t(goal.hintKey)}</Text>
                  </Card>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyBar,
          {
            paddingHorizontal: space.xl,
            paddingBottom: Math.max(insets.bottom, space.md),
            borderTopColor: colors.hairline,
            backgroundColor: colors.canvas,
          },
        ]}
      >
        <Button
          title={selected.length > 0 ? `${t("continue")} (${selected.length})` : t("continue")}
          variant="primary"
          disabled={selected.length === 0}
          loading={syncing}
          onPress={handleContinue}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hairline: { height: 1 },
  grid: { gap: space.md },
  gridRow: { flexDirection: "row", gap: space.md },
  tile: { flex: 1 },
  stickyBar: { paddingTop: space.md, borderTopWidth: 1 },
});
