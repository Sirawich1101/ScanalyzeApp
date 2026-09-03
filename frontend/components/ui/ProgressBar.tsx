/**
 * HANDOFF §3 + §5 — ProgressBar
 * "ห้ามเรนเดอร์โดยไม่มี label ตัวเลขกำกับ" — accent-mint บน surface-2 เข้มแค่ 1.92:1
 * ต่ำกว่าเกณฑ์ 3:1 ของกราฟิกที่มีความหมาย ผ่านได้เพราะมีเลขกำกับข้างๆ เท่านั้น
 * บังคับที่ระดับ type: จะไม่ใส่ label ได้ก็ต่อเมื่อระบุ fill="progressFillStandalone" ตรงๆ เท่านั้น
 * (progressFillStandalone เข้มพอที่จะผ่านด้วยตัวเอง — 4.85:1 light / 4.92:1 dark)
 *
 * state: default · over-target (สีเป็น danger) · animated fill · loading (skeleton)
 */
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Skeleton } from "./Skeleton";

const BAR_HEIGHT = 8;

type BaseProps = {
  /**
   * null = ยังไม่มีเอนทรีที่มีค่านี้จริงในวันนี้เลย (GET /api/meal-log's summary — ดู
   * mealLogSummary.ts) ต่างจาก 0 ที่แปลว่า "วัดแล้วได้ศูนย์จริง" — ต้องแยกสองเคสนี้เหมือนที่
   * meal-log.tsx (screen 13) ทำกับ entry แต่ละแถวอยู่แล้ว (ขึ้น "—" ไม่ใช่เลข 0) K.6 นำ pattern
   * เดียวกันมาใช้ที่นี่ เพราะตอนนี้ target เป็นค่าจริงที่คำนวณแล้ว (ไม่ใช่ mock) ค่า current ที่
   * เคยเป็นเลขคงที่เสมอก็ต้องซื่อสัตย์แบบเดียวกัน — ยังไม่กินอะไรเลยวันนี้ไม่ควรขึ้น "0/2000 kcal"
   * ที่อ่านเหมือนวัดแล้วได้ศูนย์
   */
  value: number | null;
  target: number;
  unit: string;
  showRemaining?: boolean;
  loading?: boolean;
};

export type ProgressBarProps =
  | (BaseProps & { label: string; fill?: "accentMint" })
  | (BaseProps & { label?: undefined; fill: "progressFillStandalone" });

export function ProgressBar(props: ProgressBarProps) {
  const { value, target, unit, showRemaining, loading } = props;
  const { colors } = useAppearance();
  const type = useType();
  const [fillWidth] = useState(() => new Animated.Value(0));

  const ratio = value !== null && target > 0 ? Math.min(1, value / target) : 0;
  const overTarget = value !== null && value > target;

  useEffect(() => {
    if (loading) return;
    Animated.timing(fillWidth, {
      toValue: ratio,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // ต้อง animate ค่า width เป็น % ตัวเลข ใช้ native driver ไม่ได้
    }).start();
  }, [ratio, loading, fillWidth]);

  if (loading) {
    return (
      <View style={{ gap: space.xs }}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="100%" height={BAR_HEIGHT} radius={BAR_HEIGHT / 2} />
      </View>
    );
  }

  const fillColor = overTarget ? colors.danger : props.fill === "progressFillStandalone" ? colors.progressFillStandalone : colors.accentMint;
  const remaining = Math.max(0, target - (value ?? 0));

  return (
    <View style={{ gap: space.xs }}>
      <View style={styles.labelRow}>
        {props.label ? (
          <Text style={[type("subhead"), { color: colors.text1 }]}>{props.label}</Text>
        ) : null}
        <Text style={[type("footnote"), { color: colors.text2 }]}>
          {value !== null ? value.toLocaleString() : "—"} / {target.toLocaleString()} {unit}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: fillColor,
              width: fillWidth.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
            },
          ]}
        />
      </View>
      {showRemaining ? (
        <Text style={[type("caption"), { color: colors.text3 }]}>
          {overTarget && value !== null
            ? `${(value - target).toLocaleString()} ${unit} over`
            : `${remaining.toLocaleString()} ${unit} left`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  track: { height: BAR_HEIGHT, borderRadius: radius.pill, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill },
});
