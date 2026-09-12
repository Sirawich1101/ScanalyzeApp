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
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";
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
  const type = useType();
  const insets = useSafeAreaInsets();
  const statusKey = STATUS_COLOR[status];
  const shutterRing = statusKey ? (colors[statusKey as "success" | "danger"] as string) : "rgba(255,255,255,0.9)";

  return (
    // reskin: every top control starts at 59pt, below the Dynamic Island (Defect 3) — insets.top
    // gives that same clearance instead of the glass row rendering flush under the status bar.
    <View style={[styles.overlay, { paddingTop: insets.top }]} pointerEvents="box-none">
      {/* Not in the reskin — its mockup was tested against a flat dark backdrop, never a real
          camera feed. Live video adds far more visual noise than that backdrop, so the glass
          chrome needs its own scrim to stay legible; this is the one deliberate deviation from
          strict reskin-matching on this screen. Painted first so topRow/segmented render on
          top of it in the normal sibling paint order. */}
      <GradientScrim
        pos="top"
        height={insets.top + 190}
        stops={[
          { at: 0, alpha: 0.4 },
          { at: 1, alpha: 0 },
        ]}
      />
      {/* reskin: bottom:196 zone, `linear-gradient(to bottom, rgba(11,15,14,0), rgba(11,15,14,.72) 40%)`
          — deferred in the Group 3 pass (would've needed a new native dependency + rebuild for
          just this one gradient); rebuilt here as flat bands instead, same workaround as the
          spotlight scrim in scan.tsx, so it lands without a dev-client rebuild. */}
      <GradientScrim
        pos="bottom"
        height={172}
        stops={[
          { at: 0, alpha: 0 },
          { at: 0.4, alpha: 0.72 },
          { at: 1, alpha: 0.72 },
        ]}
      />

      {/* topRow + segmented sit together near the top — a single space-between group, not 3,
          so segmented doesn't drift to the screen's vertical centre the way an even 3-way
          space-between would place it. Gap bumped from the reskin's measured 12pt to space.lg
          (16pt): against a live feed the tighter spacing read as cramped, a deliberate polish
          deviation like the scrims above, not a fidelity correction. */}
      <View>
        <GlassSurface surface="scannerTopRow" style={styles.topRow}>
          {onClose ? <IconButton icon="xmark" onPress={onClose} /> : <View style={{ width: 24 }} />}
          <Text style={[type("body", "600"), styles.topRowTitle]}>{t("scannerTitle")}</Text>
          <IconButton icon={torch ? "bolt" : "bolt.slash"} onPress={onTorchToggle} />
        </GlassSurface>

        {/* No outer padding here — Segmented's own `glass` track already supplies the 4px
            capsule padding (reskin: 3px). Padding on both this wrapper and the track produced
            a rectangular glass slab around a smaller rounded cream box, which read as "a hard
            black outline around a white box" rather than one frosted pill. */}
        <GlassSurface surface="scannerSegmented" style={[styles.segmentedWrap, { marginTop: space.lg }]}>
          <Segmented
            items={[{ label: t("scanBarcodeMode") }, { label: t("scanAiMealMode") }]}
            index={mode === "barcode" ? 0 : 1}
            onChange={(i) => { if (status !== "scanning") onModeChange(i === 0 ? "barcode" : "aiMeal"); }}
            fitContent
            glass
          />
        </GlassSurface>
      </View>

      {/* reskin: no shared glass bar behind the cluster — photo/flip are each their own 52pt
          glass circle, the shutter is a plain solid-white circle. A single rectangular
          GlassSurface behind all three (the previous shape) is a materially different glass
          treatment, not just a styling nit. */}
      <View style={[styles.controlRow, { paddingBottom: Math.max(16, insets.bottom) }]}>
        {onPickPhoto ? <ControlButton size={52} onPress={status === "scanning" ? undefined : onPickPhoto} icon="photo" /> : <View style={{ width: 52 }} />}
        {/* Barcode mode scans by auto-detect (onBarcodeScanned in scan.tsx) — the shutter has no
            job there. HANDOFF §4/09 shows one static 3-button cluster with no per-mode variant
            called out, so it stays visible (not hidden) but is disabled here: dimmed, no press
            feedback, no onPress firing. Silent no-op-but-looks-pressable was the audited defect. */}
        <ShutterButton onPress={onCapture} ringColor={shutterRing} disabled={mode === "barcode" || status === "scanning"} />
        <ControlButton size={52} onPress={status === "scanning" ? undefined : onFlipCamera} icon="arrow.triangle.2.circlepath" />
      </View>
    </View>
  );
}

/**
 * RN has no gradient primitive without a native dependency (expo-linear-gradient isn't
 * installed, and adding it would force a dev-client rebuild instead of a JS-only Metro
 * reload) — stacks flat translucent slices to approximate a linear fade, same class of
 * workaround as scan.tsx's box-shadow-spotlight-as-4-bands trick. `stops` is a piecewise
 * linear alpha curve over the 0–1 height range, evaluated at each band's centre.
 */
function GradientScrim({
  pos,
  height,
  stops,
}: {
  pos: "top" | "bottom";
  height: number;
  stops: { at: number; alpha: number }[];
}) {
  const BANDS = 24;
  const bandHeight = height / BANDS;

  return (
    <View
      style={[
        styles.scrim,
        pos === "top" ? { top: 0 } : { bottom: 0 },
        { height },
      ]}
      pointerEvents="none"
    >
      {Array.from({ length: BANDS }).map((_, i) => {
        const t = (i + 0.5) / BANDS;
        const alpha = interpolateStops(stops, t);
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              top: i * bandHeight,
              left: 0,
              right: 0,
              // +1 covers the sub-pixel rounding gap between adjacent bands
              height: bandHeight,
              backgroundColor: `rgba(11,15,14,${alpha.toFixed(3)})`,
            }}
          />
        );
      })}
    </View>
  );
}

function interpolateStops(stops: { at: number; alpha: number }[], t: number): number {
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (t >= a.at && t <= b.at) {
      const localT = (t - a.at) / (b.at - a.at || 1);
      return a.alpha + (b.alpha - a.alpha) * localT;
    }
  }
  return stops[stops.length - 1].alpha;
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
    <GlassSurface surface="scannerControls" style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden" }}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.controlButton, pressed && { opacity: 0.7 }]}
      >
        <Icon name={icon} size={22} color="#FAFAF8" />
      </Pressable>
    </GlassSurface>
  );
}

function ShutterButton({ onPress, ringColor, disabled }: { onPress: () => void; ringColor: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Capture"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.shutterOuter,
        { borderColor: ringColor },
        disabled && styles.shutterDisabled,
        pressed && !disabled && { opacity: 0.85 },
      ]}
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
  topRowTitle: { flex: 1, textAlign: "center", color: "#FAFAF8" },
  iconButtonHit: { padding: space.sm },
  scrim: { position: "absolute", left: 0, right: 0 },
  segmentedWrap: {
    alignSelf: "center",
    // Segmented ยืดเต็ม parent เอง (alignSelf:"stretch" ใน Segmented.tsx) แต่ parent ตัวนี้
    // เอง (alignSelf:"center") ก็หดตามเนื้อหาเหมือนกัน ถ้าไม่ให้ minWidth ไว้จะไม่มีที่ให้ยืด
    // เจอจริง: ป้าย "Barcode" ถูกตัดเหลือ "Barco…" เพราะพื้นที่ทั้งก้อนแคบแค่ ~118px
    minWidth: 260,
    maxWidth: "94%",
    // No padding here — Segmented's own `glass` track supplies it (see JSX comment above).
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xxl,
    paddingVertical: space.lg,
    alignSelf: "center",
  },
  controlButton: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: "#FFFFFF" },
  shutterDisabled: { opacity: 0.35 },
});
