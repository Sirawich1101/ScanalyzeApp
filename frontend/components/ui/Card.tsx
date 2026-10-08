/**
 * HANDOFF §3 — Card
 * variant: default (surface-1 + E1) · brand (brandSurface tint) · inset (surface-2 + hairline, ไม่มีเงา)
 * state:   default · pressed (ต้องมี onPress ถึงกดได้) · loading (โครง skeleton)
 *
 * หมายเหตุ: HANDOFF ระบุ prop ไว้แค่ `tint?` ตัวเดียว แต่ variants มี 3 แบบ (brand ก็ tint แบบหนึ่ง
 * inset ก็อีกแบบ) บูลีนตัวเดียวไม่พอ เลยขยายเป็น `variant` แทน ยังคุม 3 แบบเดิมครบตามที่ระบุไว้
 */
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, layout, radius } from "@/lib/theme/tokens";

import { Skeleton } from "./Skeleton";

export type CardVariant = "default" | "brand" | "inset";

export interface CardProps extends Pick<PressableProps, "accessibilityRole" | "accessibilityLabel" | "accessibilityState" | "disabled"> {
  children: ReactNode;
  variant?: CardVariant;
  padding?: number;
  onPress?: () => void;
  loading?: boolean;
  /** Selection affordance for tile grids (e.g. HANDOFF §4 screen 04's "selected" state) —
   * same visual language as Chip's selected state: brandBorder ring over whatever variant fill. */
  selected?: boolean;
  /** Escape hatch for layout overrides callers need (e.g. flex:1 so a row of cards stretches
   * to equal height — RN's flex-wrap doesn't equalize cross-axis size across wrapped lines
   * the way CSS grid/flexbox does, so equal-height tile grids need an explicit stretch). */
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  variant = "default",
  padding = layout.cardPadding,
  onPress,
  loading,
  selected,
  style,
  accessibilityRole,
  accessibilityLabel,
  accessibilityState,
  disabled,
}: CardProps) {
  const { colors } = useAppearance();

  const backgroundColor =
    variant === "brand" ? colors.brandSurface : variant === "inset" ? colors.surface2 : colors.surface1;

  const content = loading ? (
    <View style={{ gap: 8 }}>
      <Skeleton width="60%" height={16} />
      <Skeleton width="90%" height={14} />
    </View>
  ) : (
    children
  );

  const baseStyle = [
    styles.base,
    {
      backgroundColor,
      borderRadius: radius.card,
      padding,
      borderWidth: selected ? 2 : variant === "inset" ? 1 : 0,
      borderColor: selected ? colors.brandBorder : colors.hairline,
    },
    variant === "default" ? elevation.E1.rn : null,
    style,
  ];

  if (!onPress) {
    return <View style={baseStyle}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole={accessibilityRole ?? "button"}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...(selected !== undefined ? { selected } : {}), ...accessibilityState, disabled: Boolean(disabled || loading) }}
      style={({ pressed }) => [...baseStyle, { minHeight: 44 }, pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {},
});
