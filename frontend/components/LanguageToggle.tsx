/**
 * ปุ่มเลือกภาษา ไทย ⇄ อังกฤษ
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
 *
 * กดแล้วเปิด picker (Sheet + รายชื่อภาษา) ไม่ใช่สลับภาษาทันที — chevron-down ใน mockup
 * สื่อว่าเป็น dropdown ไม่ใช่ toggle 2 ทาง (แก้ตรงนี้ที่เดียว กันบั๊กเดิมไม่ให้ย้อนกลับมาที่จอไหน
 * ที่ใช้ component นี้).
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { Icon } from "@/components/ui/Icon";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { useLanguage, type Language } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

interface Props {
  variant?: "full" | "compact";
}

const LANGUAGES: { id: Language; labelEn: string; labelTh: string }[] = [
  { id: "en", labelEn: "English", labelTh: "English" },
  { id: "th", labelEn: "ไทย", labelTh: "ไทย" },
];

export function LanguageToggle({ variant = "full" }: Props) {
  const { language, t, setLanguage } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const [pickerOpen, setPickerOpen] = useState(false);

  const label = variant === "full" ? t("languageName") : language.toUpperCase();

  return (
    <>
      <Pressable
        onPress={() => setPickerOpen(true)}
        style={[
          styles.base,
          variant === "full" ? styles.full : styles.compact,
          {
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.hairline,
            backgroundColor: colors.surface1,
          },
        ]}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={language === "th" ? "เลือกภาษา ตอนนี้คือภาษาไทย" : "Choose language, currently English"}
      >
        {variant === "full" ? (
          <>
            {/* reskin: globe(19,t2) → label(600 15/20,t1) → chevron-down(15,t3) — pill reads
                "current language, tap to change", not the other way round */}
            <Icon name="globe" size={19} color={colors.text2} />
            <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{label}</Text>
            <Icon name="chevron.down" size={15} color={colors.text3} />
          </>
        ) : (
          <>
            <Text style={[type("caption"), { color: colors.text2 }]}>{label}</Text>
            <Icon name="globe" size={14} color={colors.text2} />
          </>
        )}
      </Pressable>

      <Sheet visible={pickerOpen} onDismiss={() => setPickerOpen(false)}>
        {LANGUAGES.map((option) => (
          <ListRow
            key={option.id}
            title={language === "th" ? option.labelTh : option.labelEn}
            onPress={() => {
              setLanguage(option.id);
              setPickerOpen(false);
            }}
            trailing={
              language === option.id ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined
            }
          />
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  full: {
    height: 44,
    gap: 7,
    paddingHorizontal: space.lg,
  },
  compact: {
    gap: 5,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
  },
});
