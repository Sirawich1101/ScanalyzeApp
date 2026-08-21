/**
 * ปุ่มสลับภาษา ไทย ⇄ อังกฤษ
 *
 * มี 2 แบบ:
 *   full    — แสดงชื่อภาษาเต็ม ใช้ที่ล่างสุดของหน้าแรก (ตาม mockup) — HANDOFF §4 "language control 44h"
 *   compact — ตัวย่อ ใช้มุมบนของหน้า onboarding ที่พื้นที่จำกัด
 *
 * ปุ่มแสดง "ภาษาที่ใช้อยู่ตอนนี้" ไม่ใช่ภาษาที่จะเปลี่ยนไป
 * (แบบเดียวกับที่แอปส่วนใหญ่ทำ — ผู้ใช้อ่านแล้วรู้ว่าตอนนี้อยู่ภาษาอะไร)
 *
 * ใช้ theme tokens ของ v2 (ไม่ใช่สีตรงๆ ของ v1 เดิม) — ไอคอน globe แทน "◍" เดิม
 * ใช้ Icon("globe") ตาม HANDOFF §6: "Language | globe"
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { a11y, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

interface Props {
  variant?: "full" | "compact";
}

export function LanguageToggle({ variant = "full" }: Props) {
  const { language, t, toggleLanguage } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  const label = variant === "full" ? t("languageName") : language.toUpperCase();
  const iconSize = variant === "full" ? 18 : 14;

  return (
    <Pressable
      onPress={toggleLanguage}
      style={[
        styles.base,
        variant === "full" ? styles.full : styles.compact,
        {
          minHeight: a11y.minTapTarget,
          borderRadius: radius.pill,
          borderColor: colors.hairline,
          backgroundColor: variant === "full" ? "transparent" : colors.surface1,
        },
      ]}
      hitSlop={10}
      accessibilityRole="button"
      // บอก screen reader ว่ากดแล้วจะเกิดอะไร ไม่ใช่แค่อ่านชื่อภาษาปัจจุบัน
      accessibilityLabel={language === "th" ? "เปลี่ยนเป็นภาษาอังกฤษ" : "Switch to Thai"}
    >
      <Text style={[variant === "full" ? type("subhead") : type("caption"), { color: colors.text2 }]}>
        {label}
      </Text>
      <Icon name="globe" size={iconSize} color={colors.text2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  full: {
    gap: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderWidth: 0,
  },
  compact: {
    gap: 5,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    borderWidth: 1,
  },
});
