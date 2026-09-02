/**
 * ตารางชิปสารก่อภูมิแพ้ที่ใช้ร่วมกันระหว่าง onboarding (health-concerns.tsx) กับหน้าแก้ไขทีหลัง
 * (profile.tsx's "Your Allergens" → Change) — ต้องเป็นตัวเดียวกันจริงๆ ไม่ใช่คนละชุดที่หน้าตา
 * บังเอิญเหมือนกัน เพราะ ALLERGEN_OPTIONS/canonical mapping เป็นข้อมูลด้านความปลอดภัย (ดู
 * lib/allergens.ts) แก้ผิดที่เดียวกระทบทั้งสองจอพร้อมกันถ้าแก้ตรงนี้ที่เดียว ไม่ใช่สองที่ที่อาจเผลอ
 * ให้หลุดไม่ตรงกัน (ดู PROMPT J.8 item 2)
 *
 * ช่องค้นหา (PROMPT J.8 item 3/4) ค้นจาก searchAllergenOptions ซึ่งครอบคลุมครบทั้ง 14 canonical —
 * รวมงา/ซัลไฟต์/ขึ้นฉ่าย/มัสตาร์ด/ลูพินที่ไม่มีชิปในอาร์ตบอร์ด แตะผลลัพธ์แล้วเรียก onToggle เดียวกับ
 * ชิป (จึงลบออกได้ด้วยการพิมพ์ซ้ำแล้วแตะอีกที ไม่ใช่ทางเดียวที่เพิ่มได้) ไม่มีทาง "เพิ่มเองแบบไม่ตรง
 * รายการ" ได้เลย — หาไม่เจอ = ไม่มีปุ่มให้เพิ่มอยู่ดี ตรงตามการตัดสินใจไม่ทำ free-text custom
 * allergens เพราะ backend ตรวจสอบให้ไม่ได้จริงๆ (ดู lib/allergens.ts's searchAllergenOptions doc)
 */
import { useState } from "react";
import { Text, View } from "react-native";

import { ALLERGEN_OPTIONS, searchAllergenOptions } from "@/lib/allergens";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./ui/Icon";
import { Input } from "./ui/Input";
import { ListRow } from "./ui/ListRow";
import { Chip } from "./ui/Chip";

// 2-per-row, not a flex-wrap grid — RN's Yoga doesn't equalize cross-axis size across wrapped
// flex lines, so a chip that wraps to 2 lines (e.g. Shellfish's Thai label) would leave its
// row-mate visibly shorter without a real row + flex:1 (same reasoning as Health Goal's tiles).
//
// อ้างอิง index 0-7 ตรงๆ (ไม่ใช่ทั้ง ALLERGEN_OPTIONS) — 8 ตัวนี้คือชิปที่มีในอาร์ตบอร์ดจริง
// (HANDOFF screen 06) ตัวที่เหลือ (8 ขึ้นไป) เข้าถึงได้ทาง search เท่านั้น ดู lib/allergens.ts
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
  const [query, setQuery] = useState("");

  const trimmedQuery = query.trim();
  const matches = searchAllergenOptions(trimmedQuery);

  return (
    <View style={{ gap: space.md }}>
      <View>
        <Text style={[type("caption"), { color: colors.text3, marginBottom: space.xs }]}>{t("searchAllergens")}</Text>
        <Input value={query} onChangeText={setQuery} placeholder={t("searchAllergensPlaceholder")} />
        {trimmedQuery ? (
          matches.length > 0 ? (
            <View style={{ marginTop: space.xs, borderRadius: 12, backgroundColor: colors.surface2, overflow: "hidden" }}>
              {matches.map((option, i) => (
                <View key={option.id}>
                  {i > 0 ? <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.lg }} /> : null}
                  <ListRow
                    title={language === "th" ? option.labelTh : option.labelEn}
                    onPress={() => {
                      onToggle(option.id);
                      setQuery("");
                    }}
                    trailing={
                      selected.includes(option.id) ? (
                        <Icon name="checkmark" size={17} color={colors.brandPrimary} />
                      ) : null
                    }
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text style={[type("footnote"), { color: colors.text2, marginTop: space.sm }]}>
              {t("allergenSearchNoMatch")}
            </Text>
          )
        ) : null}
      </View>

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
    </View>
  );
}
