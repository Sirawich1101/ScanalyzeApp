/**
 * HANDOFF §3 — Chip
 * capsule, สูง≥44 (a11y.minTapTarget) — ใช้ในหน้า 06 (สารก่อภูมิแพ้)
 * state: default · selected (พื้น brandSurface + ขอบ/ตัวหนังสือ brandPrimary + checkmark) · disabled
 *
 * thai-typography-addendum.md rule 7: chips must be flexible-width and allowed to wrap to
 * two lines, never truncated — Thai runs ~15–20% longer than English (real example: locked
 * glossary term "สัตว์น้ำมีเปลือกแข็ง" for Shellfish overflows a single line at this chip
 * width). height:44 + numberOfLines=1 silently clipped it; minHeight + wrap fixes that for
 * every chip, not just this one label.
 */
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  /** Layout escape hatch — e.g. flex:1 so a row of chips stretches to equal height when one
   * wraps to 2 lines (same reasoning as Card's `style` prop). */
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, selected, onPress, disabled, style }: ChipProps) {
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
        style,
      ]}
    >
      <Text
        style={[type("subhead", "600"), { color: selected ? colors.brandPrimary : colors.text1, textAlign: "center" }]}
        numberOfLines={2}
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
    minHeight: 44,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
