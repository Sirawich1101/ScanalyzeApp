/**
 * HANDOFF §3 — Button
 * variant: primary (brandPrimary, 56h) · secondary (surface-1 + hairline, 48–52h) · text (44h)
 * state:   default · pressed (scale .97/opacity .92) · disabled (.38, ไม่มีเงา) · focused (ring 2px) · loading (แถบ shimmer ไม่ใช่ spinner)
 */
import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import type { SFSymbol } from "expo-symbols";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "text";

export interface ButtonProps {
  title: string;
  onPress?: (e: GestureResponderEvent) => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: SFSymbol;
  /** Escape hatch for the rare screen-specific exception (e.g. HANDOFF screen 01's
   * Login: reskin's own note calls it out as "a real 52pt text button", not the
   * variant's usual 44h). Defaults to the variant's standard height. */
  height?: number;
}

const HEIGHT: Record<ButtonVariant, number> = { primary: 56, secondary: 50, text: 44 };

export function Button({ title, onPress, variant = "primary", disabled, loading, icon, height }: ButtonProps) {
  const { colors } = useAppearance();
  const type = useType();
  const [focused, setFocused] = useState(false);

  const isDisabled = disabled || loading;

  const bg =
    variant === "primary" ? colors.brandPrimary : variant === "secondary" ? colors.surface1 : "transparent";
  const fg = variant === "primary" ? colors.onBrand : colors.brandPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: height ?? HEIGHT[variant],
          paddingVertical: 10,
          backgroundColor: bg,
          borderRadius: radius.button,
          borderWidth: variant === "secondary" ? 1 : 0,
          borderColor: colors.hairline,
          opacity: isDisabled ? 0.38 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.97 : 1 }],
        },
        // โฟกัสได้แต่ปุ่ม text (44h) ไม่มีพื้นหลังให้ตัดกับ ring — ทุก variant ใส่ ring ได้เหมือนกัน
        focused && { borderWidth: 2, borderColor: colors.brandPrimary },
        variant !== "secondary" && !focused
          ? { shadowOpacity: 0 } // primary/text ไม่มีเงาเป็นทุนเดิม (แค่กันไม่ให้ platform เผลอใส่)
          : null,
        variant === "primary" && !isDisabled ? elevation.E1.rn : null,
      ]}
    >
      {loading ? (
        <ShimmerBar color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={18} color={fg} /> : null}
          <Text style={[type("headline"), { color: fg, flexShrink: 1, textAlign: "center" }]}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** loading state ของปุ่ม — "shimmer bar ไม่ใช่ spinner" ตาม HANDOFF ตรงๆ */
function ShimmerBar({ color }: { color: string }) {
  const [opacity] = useState(() => new Animated.Value(0.4));

  const animate = useCallback(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  useEffect(() => {
    return animate();
  }, [animate]);

  return <Animated.View style={{ width: 56, height: 4, borderRadius: 2, backgroundColor: color, opacity }} />;
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.lg,
  },
  content: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
});
