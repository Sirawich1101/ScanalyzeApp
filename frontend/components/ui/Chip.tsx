/**
 * HANDOFF §3 — Chip
 * capsule, สูง 44 (a11y.minTapTarget เป๊ะ) — ใช้ในหน้า 06 (สารก่อภูมิแพ้)
 * state: default · selected (พื้น brandSurface + ขอบ/ตัวหนังสือ brandPrimary + checkmark) · disabled
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}

export function Chip({ label, selected, onPress, disabled }: ChipProps) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: selected ? colors.brandSurface : colors.surface2,
          borderColor: selected ? colors.brandPrimary : colors.hairline,
          opacity: disabled ? 0.38 : pressed ? 0.92 : 1,
        },
      ]}
    >
      <Text
        style={[type("subhead", "600"), { color: selected ? colors.brandPrimary : colors.text1 }]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {selected ? <Icon name="checkmark" size={15} color={colors.brandPrimary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    height: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
