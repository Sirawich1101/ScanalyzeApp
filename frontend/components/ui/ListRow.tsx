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
import { radius, space } from "@/lib/theme/tokens";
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
}

export function ListRow({ title, subtitle, leading, trailing, onPress, loading }: ListRowProps) {
  const { colors } = useAppearance();
  const type = useType();

  if (loading) {
    return (
      <View style={styles.row}>
        <Skeleton width={44} height={44} radius={12} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width="70%" height={15} />
          <Skeleton width="45%" height={12} />
        </View>
      </View>
    );
  }

  const content = (
    <View style={styles.row}>
      {leading}
      <View style={styles.textCol}>
        <Text style={[type("body"), { color: colors.text1 }]} numberOfLines={1}>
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
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.sm },
  textCol: { flex: 1, gap: 2 },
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

/** trailing: จุดสถานะ + pill ข้อความสั้นๆ (เช่น สี NOVA + "4") */
export function ListRowDotPill({ dotColor, label }: { dotColor: string; label: string }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={tileStyles.dotPillRow}>
      <View style={[tileStyles.dot, { backgroundColor: dotColor }]} />
      <View style={[tileStyles.pill, { backgroundColor: colors.surface2 }]}>
        <Text style={[type("caption"), { color: colors.text2 }]}>{label}</Text>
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

function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const tileStyles = StyleSheet.create({
  tile: { width: 44, height: 44, borderRadius: radius.tile, alignItems: "center", justifyContent: "center" },
  dotPillRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pill: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill },
  scorePair: { flexDirection: "row", alignItems: "center", gap: space.xs },
});
