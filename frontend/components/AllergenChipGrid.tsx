/**
 * ตารางชิปสารก่อภูมิแพ้ที่ใช้ร่วมกันระหว่าง onboarding (health-concerns.tsx) กับหน้าแก้ไขทีหลัง
 * (profile.tsx's "Your Allergens" → Change) — ต้องเป็นตัวเดียวกันจริงๆ ไม่ใช่คนละชุดที่หน้าตา
 * บังเอิญเหมือนกัน เพราะ ALLERGEN_OPTIONS/canonical mapping เป็นข้อมูลด้านความปลอดภัย (ดู
 * lib/allergens.ts) แก้ผิดที่เดียวกระทบทั้งสองจอพร้อมกันถ้าแก้ตรงนี้ที่เดียว ไม่ใช่สองที่ที่อาจเผลอ
 * ให้หลุดไม่ตรงกัน (ดู PROMPT J.8 item 2)
 */
import { Text, View } from "react-native";

import { ALLERGEN_OPTIONS } from "@/lib/allergens";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Chip } from "./ui/Chip";

// 2-per-row, not a flex-wrap grid — RN's Yoga doesn't equalize cross-axis size across wrapped
// flex lines, so a chip that wraps to 2 lines (e.g. Shellfish's Thai label) would leave its
// row-mate visibly shorter without a real row + flex:1 (same reasoning as Health Goal's tiles).
const ALLERGEN_ROWS = [
  [ALLERGEN_OPTIONS[0], ALLERGEN_OPTIONS[1]],
  [ALLERGEN_OPTIONS[2], ALLERGEN_OPTIONS[3]],
  [ALLERGEN_OPTIONS[4], ALLERGEN_OPTIONS[5]],
  [ALLERGEN_OPTIONS[6], ALLERGEN_OPTIONS[7]],
];

export function AllergenChipGrid({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View>
      <Text style={[type("caption"), { color: colors.text3, marginBottom: space.xs }]}>{t("commonAllergens")}</Text>
      <View style={{ gap: 6 }}>
        {ALLERGEN_ROWS.map((row, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 6 }}>
            {row.map((option) => (
              <Chip
                key={option.id}
                style={{ flex: 1 }}
                label={language === "th" ? option.labelTh : option.labelEn}
                selected={selected.includes(option.id)}
                onPress={() => onToggle(option.id)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
