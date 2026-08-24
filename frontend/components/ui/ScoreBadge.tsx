/**
 * HANDOFF §3 — ScoreBadge
 * size: lg (52–60, ใช้ 56) / sm (32)   ×   fill: solid / tint
 * สี: scoreColors จาก theme.ts ตรงๆ — "standards-based เหมือนกันทุกโหมด ห้าม re-tint" ไม่แตะเลย
 * state: default · reveal (วาดวงแหวน 700ms ค้าง 60ms — motion.scoreRevealMs/scoreHoldMs)
 *
 * reveal วาดวงแหวนจริงด้วย react-native-svg (stroke-dasharray/dashoffset), เริ่มที่ 12 นาฬิกา
 * วนตามเข็ม — ไม่ใช่ scale+opacity ของ badge ทั้งก้อนแบบที่ทำไปก่อน react-native-svg เข้าโปรเจกต์
 * strokeDashoffset ไม่อยู่ใน allowlist ของ native driver ต้องใช้ useNativeDriver: false
 */
import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { motion, scoreColors } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type ScoreBadgeSize = "lg" | "sm";
export type ScoreBadgeFill = "solid" | "tint";

export type ScoreBadgeProps =
  | { kind: "nutri"; value: keyof typeof scoreColors.nutri; size?: ScoreBadgeSize; fill?: ScoreBadgeFill; reveal?: boolean }
  | { kind: "nova"; value: keyof typeof scoreColors.nova; size?: ScoreBadgeSize; fill?: ScoreBadgeFill; reveal?: boolean };

const DIAMETER: Record<ScoreBadgeSize, number> = { lg: 56, sm: 32 };
const RING_STROKE_WIDTH: Record<ScoreBadgeSize, number> = { lg: 3, sm: 2 };

export function ScoreBadge({ kind, value, size = "lg", fill = "solid", reveal = false }: ScoreBadgeProps) {
  const type = useType();
  const diameter = DIAMETER[size];
  const strokeWidth = RING_STROKE_WIDTH[size];
  const radius = diameter / 2 - strokeWidth / 2;
  const circumference = useMemo(() => 2 * Math.PI * radius, [radius]);

  const [dashOffset] = useState(() => new Animated.Value(reveal ? circumference : 0));

  useEffect(() => {
    if (!reveal) return;
    dashOffset.setValue(circumference);
    Animated.sequence([
      Animated.timing(dashOffset, {
        toValue: 0,
        duration: motion.scoreRevealMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.delay(motion.scoreHoldMs),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal, circumference]);

  const colorSet = kind === "nutri" ? scoreColors.nutri[value as keyof typeof scoreColors.nutri] : scoreColors.nova[value as keyof typeof scoreColors.nova];
  const bg = fill === "solid" ? colorSet.fill : withAlpha(colorSet.fill, 0.16);
  const fg = fill === "solid" ? colorSet.on : colorSet.fill;

  return (
    <View
      style={{ width: diameter, height: diameter }}
      accessible
      accessibilityLabel={`${kind === "nutri" ? "Nutrition score" : "NOVA group"} ${value}`}
    >
      <View
        style={[
          styles.base,
          {
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: bg,
          },
        ]}
      >
        <Text
          style={[
            size === "lg" ? type("title2") : type("footnote"),
            { color: fg, fontWeight: "700" },
          ]}
        >
          {value}
        </Text>
      </View>

      {reveal && (
        <Svg width={diameter} height={diameter} style={StyleSheet.absoluteFill}>
          <AnimatedCircle
            cx={diameter / 2}
            cy={diameter / 2}
            r={radius}
            fill="none"
            // fg, not colorSet.fill — the ring sits flush on the badge's own edge, and in
            // "solid" fill the background IS colorSet.fill, so a same-color ring is invisible.
            // fg is already chosen to contrast against bg (on-color for solid, fill for tint).
            stroke={fg}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={[circumference, circumference]}
            strokeDashoffset={dashOffset}
            // เริ่มวาดที่ 12 นาฬิกาแทน 3 นาฬิกา (ค่า default ของ SVG circle) —
            // ต้องเป็น SVG transform string ที่ระบุจุดหมุนเอง ไม่ใช่ RN style transform
            // (ไม่มี pivot ให้เดา → หมุนรอบ (0,0) แล้ววงแหวนหลุดจอ)
            transform={`rotate(-90 ${diameter / 2} ${diameter / 2})`}
          />
        </Svg>
      )}
    </View>
  );
}

function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const styles = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center" },
});
