/**
 * HANDOFF §3 — ScanAction
 * วงกลม 60pt (layout.fabSize) พื้น brandPrimary + E2, กระจก (surface="scanAction")
 * ตำแหน่งลอย (20pt เหนือแถบแท็บ/20pt จากขวา) เป็นเรื่องของ "ที่วาง" ซึ่งเป็นหน้าที่ของ
 * หน้าจอที่เรียกใช้ ไม่ใช่ตัว component เอง — component นี้คือแค่ตัวปุ่มวงกลมลอยตัว
 * state: default · pressed
 */
import { Pressable, StyleSheet } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { layout } from "@/lib/theme/tokens";
import { GlassSurface } from "@/lib/theme/GlassSurface";

import { Icon } from "./Icon";

export interface ScanActionProps {
  onPress: () => void;
}

export function ScanAction({ onPress }: ScanActionProps) {
  const { colors } = useAppearance();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Scan"
      style={({ pressed }) => [pressed && { transform: [{ scale: 0.94 }], opacity: 0.92 }]}
    >
      <GlassSurface surface="scanAction" style={styles.circle}>
        <Icon name="viewfinder" size={26} color={colors.onBrand} />
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: layout.fabSize,
    height: layout.fabSize,
    borderRadius: layout.fabSize / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
