/**
 * HANDOFF §3 — NavBar
 * variant: root (large title, ยุบเป็น inline ตอนเลื่อน) · pushed (inline กลาง + ลูกศรย้อนกลับ)
 *          · modal (ปุ่มปิด X หรือ Skip)
 * state:   default · scrolled · transparent-over-camera
 * module:  GlassView เมื่ออยู่ทับเนื้อหา (ไม่ใช้กระจกตอน transparent เพราะพื้นหลังเป็นกล้อง
 *          ไม่ใช่เนื้อหาแอปที่กระจกควรทับ)
 *
 * ⚠️ "ยุบตอนเลื่อน" ต้องรู้ตำแหน่ง scroll ของเนื้อหาข้างล่าง — รับเป็น scrollY (Animated.Value)
 * จากผู้เรียกแบบ optional ถ้าไม่ส่งมา (เช่นใน showcase ที่ไม่มี ScrollView จริงมาผูก)
 * จะโชว์ตามค่า largeTitle เฉยๆ แบบนิ่งๆ ไม่ยุบอัตโนมัติ
 */
import { useMemo } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { layout, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
import { GlassSurface } from "@/lib/theme/GlassSurface";

import { Icon } from "./Icon";

export type NavBarVariant = "root" | "pushed" | "modal";

export interface NavBarProps {
  title: string;
  variant?: NavBarVariant;
  back?: () => void;
  trailing?: React.ReactNode;
  largeTitle?: boolean;
  /** ยุบ large title ตาม scroll จริงถ้ามีให้ — ไม่ส่งมาก็ใช้งานได้ปกติ แค่ไม่ยุบอัตโนมัติ */
  scrollY?: Animated.Value;
  /** ทับกล้อง/พื้นหลังที่ไม่ใช่เนื้อหาแอป — ไม่ใช้กระจก แสดงแค่ปุ่มลอยเฉยๆ */
  transparent?: boolean;
}

const COLLAPSE_DISTANCE = 40;

export function NavBar({ title, variant = "pushed", back, trailing, largeTitle, scrollY, transparent }: NavBarProps) {
  const { colors } = useAppearance();
  const type = useType();

  const inlineOpacity = useMemo(
    () =>
      scrollY
        ? scrollY.interpolate({ inputRange: [0, COLLAPSE_DISTANCE], outputRange: [0, 1], extrapolate: "clamp" })
        : largeTitle && variant === "root"
          ? 0
          : 1,
    [scrollY, largeTitle, variant]
  );
  const largeOpacity = useMemo(
    () =>
      scrollY
        ? scrollY.interpolate({ inputRange: [0, COLLAPSE_DISTANCE], outputRange: [1, 0], extrapolate: "clamp" })
        : largeTitle && variant === "root"
          ? 1
          : 0,
    [scrollY, largeTitle, variant]
  );

  const bar = (
    <View style={styles.row}>
      <View style={styles.side}>
        {back ? (
          <Pressable onPress={back} hitSlop={8} accessibilityRole="button" accessibilityLabel={variant === "modal" ? "Close" : "Back"}>
            <Icon name={variant === "modal" ? "xmark" : "chevron.left"} size={22} color={colors.brandPrimary} />
          </Pressable>
        ) : null}
      </View>

      <Animated.View style={[styles.centerInline, { opacity: inlineOpacity }]} pointerEvents={variant === "root" && largeTitle ? "none" : "auto"}>
        <Text style={[type("headline"), { color: colors.text1 }]} numberOfLines={1}>
          {title}
        </Text>
      </Animated.View>

      <View style={[styles.side, styles.trailingSide]}>{trailing}</View>
    </View>
  );

  const largeTitleRow =
    variant === "root" && largeTitle ? (
      <Animated.View style={[styles.largeTitleRow, { opacity: largeOpacity }]}>
        <Text style={[type("largeTitle"), { color: colors.text1 }]}>{title}</Text>
      </Animated.View>
    ) : null;

  const content = (
    <View>
      {bar}
      {largeTitleRow}
    </View>
  );

  if (transparent) {
    return <View style={[styles.container, { paddingHorizontal: space.xl }]}>{content}</View>;
  }

  return (
    <GlassSurface surface="sheetChrome" style={[styles.container, { paddingHorizontal: space.xl }]}>
      {content}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: layout.navBarHeight, justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", minHeight: layout.navBarHeight },
  side: { minWidth: 44, alignItems: "flex-start" },
  trailingSide: { alignItems: "flex-end" },
  centerInline: { flex: 1, alignItems: "center" },
  largeTitleRow: { paddingBottom: space.sm },
});
