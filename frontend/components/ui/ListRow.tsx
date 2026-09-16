/**
 * HANDOFF §3 — ListRow
 * leading/trailing เป็นช่องรับ ReactNode อิสระ (HANDOFF ให้แค่ชื่อ prop `leading?, trailing?`
 * ไม่ได้กำหนด type) — 3 รูปแบบที่ระบุไว้ (icon-tile / dot+pill / score-pair) ทำเป็น sub-component
 * แยกไว้ท้ายไฟล์ ให้ผู้เรียกเลือกใส่เข้า slot เอง ไม่ผูกกับ ListRow ตรงๆ
 *
 * state: default · pressed (มี onPress ถึงกดได้) · empty (ไม่มี subtitle แถวจะเตี้ยลง) · loading (skeleton)
 */
import type { ReactNode } from "react";
import type { SFSymbol } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space, withAlpha } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";
import { Skeleton } from "./Skeleton";

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  loading?: boolean;
  /** Use for edge-to-edge groups; leave zero inside an already padded Card. */
  inset?: number;
}

export function ListRow({ title, subtitle, leading, trailing, onPress, loading, inset = 0 }: ListRowProps) {
  const { colors } = useAppearance();
  const type = useType();

  if (loading) {
    return (
      <View style={[styles.row, { paddingHorizontal: inset }]}>
        <Skeleton width={44} height={44} radius={12} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width="70%" height={15} />
          <Skeleton width="45%" height={12} />
        </View>
      </View>
    );
  }

  const content = (
    <View style={[styles.row, { paddingHorizontal: inset }]}>
      {leading}
      <View style={styles.textCol}>
        <Text style={[type("body"), { color: colors.text1 }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[type("footnote"), { color: colors.text2 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.sm },
  textCol: { flex: 1, minWidth: 0, gap: 2 },
});

/* ── รูปแบบ leading/trailing สำเร็จรูปตาม HANDOFF ── */

/** leading: กล่องไอคอน 44pt มุมโค้ง 12 พื้นสีเป็นเฉด hue เดียวกับไอคอนที่ opacity ต่ำ (~14%) */
export function ListRowIconTile({ icon, hue }: { icon: SFSymbol; hue: string }) {
  return (
    <View style={[tileStyles.tile, { backgroundColor: withAlpha(hue, 0.14) }]}>
      <Icon name={icon} size={20} color={hue} />
    </View>
  );
}

/**
 * trailing: จุดสถานะ + pill ข้อความสั้นๆ (เช่น สี NOVA + "4")
 * Reskin (screen 07 Home): pill bg/border/text are all tinted from dotColor itself
 * (color-mix 14%/30% against the row's own surface-1 background — visually identical
 * to compositing dotColor at that alpha directly over surface-1, which is exactly
 * what withAlpha() gives here), not a generic surface-2/text-2 pill. 26pt fixed height,
 * bold, lineHeight 24 to vertically centre — a fixed non-ramp value, not from type().
 */
export function ListRowDotPill({ dotColor, label }: { dotColor: string; label: string }) {
  const type = useType();

  return (
    <View style={tileStyles.dotPillRow}>
      <View style={[tileStyles.dot, { backgroundColor: dotColor }]} />
      <View
        style={[
          tileStyles.pill,
          { backgroundColor: withAlpha(dotColor, 0.14), borderWidth: 1, borderColor: withAlpha(dotColor, 0.3) },
        ]}
      >
        <Text style={[type("footnote", "700"), { color: dotColor }]}>{label}</Text>
      </View>
    </View>
  );
}

/** trailing: คะแนน 2 ตัวเรียงกัน (เช่น Nutri-Score + NOVA ย่อ) */
export function ListRowScorePair({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <View style={tileStyles.scorePair}>
      {left}
      {right}
    </View>
  );
}

const tileStyles = StyleSheet.create({
  tile: { width: 44, height: 44, borderRadius: radius.tile, alignItems: "center", justifyContent: "center" },
  dotPillRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pill: { minHeight: 26, paddingVertical: 2, paddingHorizontal: space.sm, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  scorePair: { flexDirection: "row", alignItems: "center", gap: space.xs },
});
