/**
 * HANDOFF §3 — Skeleton
 * แถบ shimmer บน surface-2 — มีสถานะเดียวคือ "loading" (ไม่มี state อื่น)
 * ตัวอื่น (Card, ListRow) เรียกใช้ตัวนี้ตอนอยู่ใน loading state ของตัวเอง
 */
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";

export interface SkeletonProps {
  width: number | `${number}%`;
  height: number;
  radius?: number;
}

export function Skeleton({ width, height, radius = 8 }: SkeletonProps) {
  const { colors } = useAppearance();
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.base,
        { width, height, borderRadius: radius, backgroundColor: colors.surface2, opacity },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: { overflow: "hidden" },
});
