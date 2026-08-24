/**
 * HANDOFF §4, screen 08 — Adjust Goals
 * Home (07) behind, dimmed → scrim → modal card at y=132: title → subtitle → 4 goal
 * rows (Calories/Protein/Carbs/Fiber, each current/target/unit) → Cancel + Save Changes
 *
 * Presented as a transparentModal (see app/_layout.tsx's <Stack.Screen name="adjust-goals">)
 * so Home stays mounted and visible behind the scrim natively, instead of this screen
 * re-rendering a fake copy of Home's own layout.
 *
 * Each row is a current/target pair in a fixed grid (value / value unit), which HANDOFF's
 * component list rounds up to "UnitField ×4" — but UnitField itself is single-value (used
 * as-is on screen 05), so a two-value row isn't a UnitField prop away; built as a small
 * screen-local GoalRow reusing UnitField's exact box styling instead of reshaping the
 * shared component around this one screen's grid.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

const GOALS: { labelKey: TranslationKey; current: string; target: string; unit: string }[] = [
  { labelKey: "calories", current: "1000", target: "2000", unit: "kcal" },
  { labelKey: "protein", current: "20", target: "140", unit: "g" },
  { labelKey: "carbs", current: "135", target: "150", unit: "g" },
  { labelKey: "fiber", current: "20", target: "25", unit: "g" },
];

export default function AdjustGoals() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [values, setValues] = useState(() =>
    Object.fromEntries(GOALS.map((g) => [g.labelKey, { current: g.current, target: g.target }]))
  );

  function updateValue(key: TranslationKey, field: "current" | "target", next: string) {
    setValues((prev) => ({ ...prev, [key]: { ...prev[key], [field]: next } }));
  }

  function dismiss() {
    router.back();
  }

  function save() {
    // ยังไม่มี backend สำหรับเป้าหมายรายวัน — แค่ปิดหน้าต่างไปก่อน (mock)
    console.log("[adjust-goals] save", values);
    router.back();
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
        <Text style={[type("title2"), { color: colors.text1 }]}>{t("adjustGoals")}</Text>
        <Text style={[type("subhead"), { color: colors.text2, marginTop: 2, marginBottom: 18 }]}>
          {t("adjustGoalsSubtitle")}
        </Text>

        <View style={{ gap: 14 }}>
          {GOALS.map((goal) => (
            <GoalRow
              key={goal.labelKey}
              label={t(goal.labelKey)}
              current={values[goal.labelKey].current}
              target={values[goal.labelKey].target}
              unit={goal.unit}
              onChangeCurrent={(v) => updateValue(goal.labelKey, "current", v)}
              onChangeTarget={(v) => updateValue(goal.labelKey, "target", v)}
            />
          ))}
        </View>

        <View style={{ flexDirection: "row", gap: space.sm, justifyContent: "flex-end", marginTop: space.xl }}>
          <View style={{ minWidth: 90 }}>
            <Button title={t("cancel")} variant="secondary" height={48} onPress={dismiss} />
          </View>
          <View style={{ minWidth: 140 }}>
            <Button title={t("saveChanges")} variant="primary" height={48} onPress={save} />
          </View>
        </View>
      </View>
    </View>
  );
}

function GoalRow({
  label,
  current,
  target,
  unit,
  onChangeCurrent,
  onChangeTarget,
}: {
  label: string;
  current: string;
  target: string;
  unit: string;
  onChangeCurrent: (v: string) => void;
  onChangeTarget: (v: string) => void;
}) {
  const { colors } = useAppearance();
  const type = useType();

  const box = (value: string, onChange: (v: string) => void) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      keyboardType="numeric"
      style={[
        type("headline"),
        {
          flex: 1,
          height: 48,
          borderRadius: radius.input,
          borderWidth: 1,
          borderColor: colors.hairline,
          backgroundColor: colors.surface1,
          paddingHorizontal: 14,
          color: colors.text1,
        },
      ]}
    />
  );

  return (
    <View>
      <Text style={[type("subhead", "600"), { color: colors.text1, marginBottom: 7 }]}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {box(current, onChangeCurrent)}
        <Text style={[type("body"), { color: colors.text3 }]}>/</Text>
        {box(target, onChangeTarget)}
        <Text style={[type("subhead"), { color: colors.text2, width: 42 }]}>{unit}</Text>
      </View>
    </View>
  );
}
