/**
 * HANDOFF §3 — Sheet
 * มุมบน 28pt (radius.sheetTop), grabber, เงา E3, ฉาก scrim rgba(10,26,24,.42) + เบลอ 12px (material.scrimBlur)
 * state: presenting (spring .5/.9 จาก 96%+24pt — motion.sheet) · dismissing
 * module: GlassView (grabber/chrome)
 *
 * ⚠️ HANDOFF ให้ prop แค่ children/detents/onDismiss แต่ sheet ที่ควบคุมเปิด-ปิดได้ต้องรู้ว่า
 * "เปิดอยู่ไหม" — เพิ่ม `visible` เข้ามา (คล้ายที่ Card เพิ่ม loading, ListRow เพิ่ม loading)
 *
 * `detents` รับไว้ตามสเปกแต่ Phase นี้ทำแค่ sheet ชั้นเดียว (ไม่ resize ตาม detent จริง)
 * ทำ multi-detent เต็มรูปแบบเป็นงานระดับหน้าจอ (08 Adjust Goals / 12 Add to Meal Log)
 * ที่ยังไม่ถึงคิวใน Phase นี้
 */
import { useEffect, useState } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, layout, radius } from "@/lib/theme/tokens";
import { GlassSurface } from "@/lib/theme/GlassSurface";

export interface SheetProps {
  visible: boolean;
  children: React.ReactNode;
  /** ยังไม่ใช้ resize ตาม detent จริงใน Phase นี้ — รับไว้ให้ตรงสเปก prop */
  detents?: ("medium" | "large")[];
  onDismiss: () => void;
}

export function Sheet({ visible, children, onDismiss }: SheetProps) {
  const { colors } = useAppearance();
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(24));
  const [scale] = useState(() => new Animated.Value(0.96));
  const [scrimOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(scrimOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          // motion.sheet.reanimated เป็นค่าของ Reanimated (duration+dampingRatio) —
          // Animated ของ RN core ใช้ friction/tension คนละหน่วย ประมาณค่าที่ "หนัก-นุ่ม" ใกล้เคียงกัน
          friction: 9,
          tension: 60,
        }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 9, tension: 60 }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scrimOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 24, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.96, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
  }, [visible, scrimOpacity, translateY, scale]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Dismiss">
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim, opacity: scrimOpacity }]} />
      </Pressable>

      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface1,
            paddingBottom: insets.bottom,
            transform: [{ translateY }, { scale }],
          },
          elevation.E3.rn,
        ]}
      >
        <GlassSurface surface="sheetChrome" style={styles.grabberRow}>
          <View style={[styles.grabber, { backgroundColor: colors.text3 }]} />
        </GlassSurface>
        <View style={styles.content}>{children}</View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.sheetTop,
    borderTopRightRadius: radius.sheetTop,
    overflow: "hidden",
  },
  grabberRow: { alignItems: "center", paddingVertical: 10 },
  grabber: { width: 36, height: 4, borderRadius: 2 },
  content: { padding: layout.cardPadding },
});
