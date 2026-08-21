/**
 * HANDOFF §3 — ScannerChrome
 * แถวบนกระจก + segmented กระจก + กลุ่มปุ่มควบคุม 52/76/52
 * state: idle · scanning · success · error
 * module: GlassView (ทุกชั้น)
 *
 * ไม่มีล้องกล้องอยู่ในนี้ — ตาม prop ที่ HANDOFF ให้ (mode, onModeChange, torch, onCapture
 * ไม่มี prop เกี่ยวกับกล้องเลย) เป็นแค่ "ชั้นควบคุม" ที่วางทับ CameraView ของหน้าจอเอง
 * (หน้าจอ 09 ตัวจริงมี CameraView อยู่แล้วใน app/scan.tsx — component นี้คือชั้น chrome
 * ที่ยังไม่ได้เอาไปต่อกับหน้าจอจริง เพราะ Phase นี้ยังไม่แตะ 14 หน้าจอ)
 */
import { Pressable, StyleSheet, View } from "react-native";

import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { GlassSurface } from "@/lib/theme/GlassSurface";

import { Icon } from "./Icon";
import { Segmented } from "./Segmented";

export type ScannerMode = "barcode" | "aiMeal";
export type ScannerStatus = "idle" | "scanning" | "success" | "error";

export interface ScannerChromeProps {
  mode: ScannerMode;
  onModeChange: (mode: ScannerMode) => void;
  torch: boolean;
  onTorchToggle: () => void;
  onCapture: () => void;
  onClose?: () => void;
  onFlipCamera?: () => void;
  onPickPhoto?: () => void;
  status?: ScannerStatus;
}

const STATUS_COLOR = { idle: null, scanning: null, success: "success", error: "danger" } as const;

export function ScannerChrome({
  mode,
  onModeChange,
  torch,
  onTorchToggle,
  onCapture,
  onClose,
  onFlipCamera,
  onPickPhoto,
  status = "idle",
}: ScannerChromeProps) {
  const { colors } = useAppearance();
  const { t } = useLanguage();
  const statusKey = STATUS_COLOR[status];
  const shutterRing = statusKey ? (colors[statusKey as "success" | "danger"] as string) : "rgba(255,255,255,0.9)";

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* topRow + segmented sit together near the top (reskin: only 12pt apart) — a single
          space-between group, not 3, so segmented doesn't drift to the screen's vertical
          centre the way an even 3-way space-between would place it. */}
      <View>
        <GlassSurface surface="scannerTopRow" style={styles.topRow}>
          {onClose ? <IconButton icon="xmark" onPress={onClose} /> : <View style={{ width: 24 }} />}
          <View style={{ flex: 1 }} />
          <IconButton icon={torch ? "bolt" : "bolt.slash"} onPress={onTorchToggle} />
        </GlassSurface>

        <GlassSurface surface="scannerSegmented" style={[styles.segmentedWrap, { marginTop: space.md }]}>
          <Segmented
            items={[{ label: t("scanBarcodeMode") }, { label: t("scanAiMealMode") }]}
            index={mode === "barcode" ? 0 : 1}
            onChange={(i) => onModeChange(i === 0 ? "barcode" : "aiMeal")}
            fitContent
          />
        </GlassSurface>
      </View>

      <GlassSurface surface="scannerControls" style={styles.controlRow}>
        <ControlButton size={52} onPress={onPickPhoto} icon="photo" />
        <ShutterButton onPress={onCapture} ringColor={shutterRing} />
        <ControlButton size={52} onPress={onFlipCamera} icon="arrow.triangle.2.circlepath" />
      </GlassSurface>
    </View>
  );
}

function IconButton({ icon, onPress }: { icon: Parameters<typeof Icon>[0]["name"]; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      style={({ pressed }) => [styles.iconButtonHit, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} size={20} color="#FAFAF8" />
    </Pressable>
  );
}

function ControlButton({ size, icon, onPress }: { size: number; icon: Parameters<typeof Icon>[0]["name"]; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.controlButton,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Icon name={icon} size={22} color="#FAFAF8" />
    </Pressable>
  );
}

function ShutterButton({ onPress, ringColor }: { onPress: () => void; ringColor: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Capture"
      style={({ pressed }) => [styles.shutterOuter, { borderColor: ringColor }, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.shutterInner} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "space-between" },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  iconButtonHit: { padding: space.sm },
  segmentedWrap: {
    alignSelf: "center",
    // Segmented ยืดเต็ม parent เอง (alignSelf:"stretch" ใน Segmented.tsx) แต่ parent ตัวนี้
    // เอง (alignSelf:"center") ก็หดตามเนื้อหาเหมือนกัน ถ้าไม่ให้ minWidth ไว้จะไม่มีที่ให้ยืด
    // เจอจริง: ป้าย "Barcode" ถูกตัดเหลือ "Barco…" เพราะพื้นที่ทั้งก้อนแคบแค่ ~118px
    minWidth: 260,
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xxl,
    paddingVertical: space.lg,
    alignSelf: "center",
  },
  controlButton: { alignItems: "center", justifyContent: "center" },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: "#FFFFFF" },
});
