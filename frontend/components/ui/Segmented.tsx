/**
 * HANDOFF §3 — Segmented
 * 2–5 ช่อง, track แบบ capsule สี surface-2, thumb (ตัวเลื่อน) surface-1 + E2
 * badge = ป้าย PRO บนช่องนั้นเฉยๆ ไม่ได้แปลว่ามี paywall flow (HANDOFF บอกไว้ตรงๆ — ยังไม่ทำ flow นั้น)
 * state: default · selected · pressed · disabled
 *
 * ตัวเลื่อนใช้ motion.standard จาก theme.ts ตรงๆ (duration 350, dampingRatio .86)
 * ไม่ได้กะเวลาขึ้นเอง
 */
import { useState } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, motion, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export interface SegmentedItem {
  /** Empty string renders an icon-only segment (e.g. screen 13's meal-type filter, HANDOFF's
   * "All + 4 meal icons") — accessibilityLabel below must be set in that case since there's no
   * visible text for a screen reader to read. */
  label: string;
  badge?: boolean;
  icon?: Parameters<typeof Icon>[0]["name"];
  /** Falls back to `label` — only needed when label is empty (icon-only segment). */
  accessibilityLabel?: string;
}

export interface SegmentedProps {
  items: SegmentedItem[];
  index: number;
  onChange: (index: number) => void;
  disabled?: boolean;
  /** Default: items split the track evenly (flex:1 each) — right for same-length labels
   * spanning full width (e.g. Product Analysis's Simple/Explain/Deep Dive). The reskin's
   * Scanner mode pill instead sizes each tab to its own text ("Barcode Scan" vs the much
   * longer "AI Meal Scan"/Thai equivalents) — equal-width there truncates the longer label
   * under numberOfLines=1 instead of letting the pill grow. Set true for that content-sized
   * behaviour. */
  fitContent?: boolean;
  /** Scanner (09) hosts this inside a GlassSurface over a live camera feed — the default
   * opaque `surface2` track paints right over the glass behind it, so nothing actually
   * reads as glass. Set true to make the track transparent (the wrapping GlassSurface's
   * own blur/tint becomes the only background) and pin the thumb to a fixed white,
   * matching the reskin's always-white selected pill regardless of app light/dark mode —
   * same reasoning as ScannerChrome's other hardcoded near-white chrome colors. */
  glass?: boolean;
}

export function Segmented({ items, index, onChange, disabled, fitContent, glass }: SegmentedProps) {
  const { colors } = useAppearance();
  const type = useType();
  const [widths, setWidths] = useState<number[]>(() => items.map(() => 0));

  const thumbX = useSharedValue(0);
  const thumbW = useSharedValue(0);

  function measureItem(i: number, e: LayoutChangeEvent) {
    const { x, width } = e.nativeEvent.layout;
    setWidths((prev) => {
      const next = [...prev];
      next[i] = width;
      return next;
    });
    if (i === index) {
      thumbX.value = withSpring(x, { duration: motion.standard.reanimated.duration, dampingRatio: motion.standard.reanimated.dampingRatio });
      thumbW.value = withSpring(width, { duration: motion.standard.reanimated.duration, dampingRatio: motion.standard.reanimated.dampingRatio });
    }
  }

  function select(i: number, x: number, width: number) {
    if (disabled) return;
    onChange(i);
    thumbX.value = withSpring(x, { duration: motion.standard.reanimated.duration, dampingRatio: motion.standard.reanimated.dampingRatio });
    thumbW.value = withSpring(width, { duration: motion.standard.reanimated.duration, dampingRatio: motion.standard.reanimated.dampingRatio });
  }

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
    width: thumbW.value,
  }));

  return (
    <View
      style={[
        styles.track,
        { backgroundColor: glass ? "transparent" : colors.surface2, opacity: disabled ? 0.38 : 1 },
        glass && styles.trackGlass,
        fitContent && { alignSelf: "center" },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          thumbStyle,
          { backgroundColor: glass ? "#FFFFFF" : colors.surface1 },
          elevation.E2.rn,
        ]}
      />
      {items.map((item, i) => {
        const selected = i === index;
        return (
          <Pressable
            key={`${i}-${item.label || item.icon}`}
            onLayout={(e) => measureItem(i, e)}
            onPress={() => {
              const x = widths.slice(0, i).reduce((a, b) => a + b, 0);
              select(i, x, widths[i] ?? 0);
            }}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityLabel={item.label ? undefined : item.accessibilityLabel}
            accessibilityState={{ selected, disabled: !!disabled }}
            style={({ pressed }) => [
              styles.item,
              fitContent && styles.itemFitContent,
              pressed && !disabled ? { opacity: 0.85 } : null,
            ]}
          >
            {item.icon ? (
              <Icon name={item.icon} size={18} color={selected ? colors.brandPrimary : colors.text3} />
            ) : null}
            {item.label ? (
              <Text
                style={[type("subhead", selected ? "600" : "400"), { color: glass ? (selected ? "#1C4A43" : "#FFFFFF") : selected ? colors.brandPrimary : colors.text3 }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            ) : null}
            {item.badge ? <Icon name="crown" size={12} color={colors.brandPrimary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    borderRadius: radius.pill,
    padding: 4,
    position: "relative",
    // ไม่มีบรรทัดนี้ track จะหดตามเนื้อหา (shrink-to-fit) แทนที่จะยืดเต็มพื้นที่ที่ parent ให้
    // เจอจริงตอนทดสอบ: ป้าย "Barcode" ถูกตัดเหลือ "Barco…" เพราะ track กว้างแค่ ~118px
    alignSelf: "stretch",
  },
  // Reskin's glass capsule has an inset top highlight (`inset 0 1px 0 rgba(255,255,255,.14)`)
  // — RN has no inset-shadow primitive, so a thin full-perimeter border stands in for it,
  // same class of approximation as scan.tsx's flat-band spotlight scrim.
  trackGlass: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  thumb: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 0,
    borderRadius: radius.pill,
  },
  item: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    paddingVertical: space.sm,
    zIndex: 1,
  },
  itemFitContent: {
    flex: 0,
    paddingHorizontal: space.lg,
  },
});
