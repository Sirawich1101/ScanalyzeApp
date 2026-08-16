/**
 * ปุ่มสลับภาษา ไทย ⇄ อังกฤษ
 *
 * มี 2 แบบ:
 *   full    — แสดงชื่อภาษาเต็ม ใช้ที่ล่างสุดของหน้าแรก (ตาม mockup)
 *   compact — ตัวย่อ ใช้มุมบนของหน้า onboarding ที่พื้นที่จำกัด
 *
 * ปุ่มแสดง "ภาษาที่ใช้อยู่ตอนนี้" ไม่ใช่ภาษาที่จะเปลี่ยนไป
 * (แบบเดียวกับที่แอปส่วนใหญ่ทำ — ผู้ใช้อ่านแล้วรู้ว่าตอนนี้อยู่ภาษาอะไร)
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { useLanguage } from "@/lib/i18n";

interface Props {
  variant?: "full" | "compact";
}

export function LanguageToggle({ variant = "full" }: Props) {
  const { language, t, toggleLanguage } = useLanguage();

  const label = variant === "full" ? t("languageName") : language.toUpperCase();

  return (
    <Pressable
      onPress={toggleLanguage}
      style={variant === "full" ? styles.full : styles.compact}
      hitSlop={10}
      accessibilityRole="button"
      // บอก screen reader ว่ากดแล้วจะเกิดอะไร ไม่ใช่แค่อ่านชื่อภาษาปัจจุบัน
      accessibilityLabel={
        language === "th" ? "เปลี่ยนเป็นภาษาอังกฤษ" : "Switch to Thai"
      }
    >
      <Text style={variant === "full" ? styles.fullText : styles.compactText}>{label}</Text>
      <Text style={variant === "full" ? styles.fullIcon : styles.compactIcon}>◍</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  full: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  fullText: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(0,0,0,0.55)",
  },
  fullIcon: {
    fontSize: 17,
    color: "rgba(0,0,0,0.55)",
  },
  compact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(44,87,89,0.25)",
    backgroundColor: "rgba(255,255,255,0.7)",
  },
  compactText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2C5759",
    letterSpacing: 0.3,
  },
  compactIcon: {
    fontSize: 13,
    color: "#2C5759",
  },
});
