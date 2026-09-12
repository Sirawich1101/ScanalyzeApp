/**
 * HANDOFF §3 — Stepper
 * ปุ่ม −/+ วงกลม 44pt (a11y.minTapTarget) — ใช้ในหน้า 12 (ปริมาณอาหาร)
 * state: default · pressed · min/max disabled
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  unit?: string;
  step?: number;
}

const BUTTON_SIZE = 44;

export function Stepper({ value, min, max, onChange, unit, step = 1 }: StepperProps) {
  const { colors } = useAppearance();
  const type = useType();

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <View style={styles.row}>
      <StepButton icon="minus" disabled={atMin} onPress={() => onChange(Math.max(min, value - step))} />
      <Text style={[type("headline"), { color: colors.text1, minWidth: 40, textAlign: "center" }]}>
        {value}
        {unit ? <Text style={[type("footnote"), { color: colors.text2 }]}> {unit}</Text> : null}
      </Text>
      <StepButton icon="plus" disabled={atMax} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

function StepButton({ icon, disabled, onPress }: { icon: "plus" | "minus"; disabled: boolean; onPress: () => void }) {
  const { colors } = useAppearance();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.surface2,
          opacity: disabled ? 0.38 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed && !disabled ? 0.97 : 1 }],
        },
      ]}
    >
      <Icon name={icon} size={16} color={colors.text1} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.lg },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
