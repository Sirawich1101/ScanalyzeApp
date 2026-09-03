/**
 * ตารางชิปสารก่อภูมิแพ้ที่ใช้ร่วมกันระหว่าง onboarding (health-concerns.tsx) กับหน้าแก้ไขทีหลัง
 * (profile.tsx's "Your Allergens" → Change) — ต้องเป็นตัวเดียวกันจริงๆ ไม่ใช่คนละชุดที่หน้าตา
 * บังเอิญเหมือนกัน เพราะ ALLERGEN_OPTIONS/canonical mapping เป็นข้อมูลด้านความปลอดภัย (ดู
 * lib/allergens.ts) แก้ผิดที่เดียวกระทบทั้งสองจอพร้อมกันถ้าแก้ตรงนี้ที่เดียว ไม่ใช่สองที่ที่อาจเผลอ
 * ให้หลุดไม่ตรงกัน (ดู PROMPT J.8 item 2)
 *
 * ช่องค้นหา (PROMPT J.8 item 3/4) ค้นจาก searchAllergenOptions — แตะผลลัพธ์แล้วเรียก onToggle
 * เดียวกับชิป (จึงลบออกได้ด้วยการพิมพ์ซ้ำแล้วแตะอีกที ไม่ใช่ทางเดียวที่เพิ่มได้) ไม่มีทาง "เพิ่มเองแบบ
 * ไม่ตรงรายการ" ได้เลย — หาไม่เจอ = ไม่มีปุ่มให้เพิ่มอยู่ดี ตรงตามการตัดสินใจไม่ทำ free-text custom
 * allergens เพราะ backend ตรวจสอบให้ไม่ได้จริงๆ (ดู lib/allergens.ts's searchAllergenOptions doc)
 * ตั้งแต่ PROMPT J.9 ที่กริดครบ 14 ชิปแล้ว search ไม่ใช่ทางเข้าถึงเดียวของตัวไหนอีกต่อไป — ใช้ช่วยพิมพ์
 * คำพ้อง/ภาษาอังกฤษ/typo แทนการไล่หาด้วยตา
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
// flex lines, so a chip that wraps to 2 lines (e.g. Crustaceans' Thai label) would leave its
// row-mate visibly shorter without a real row + flex:1 (same reasoning as Health Goal's tiles).
//
// Chunk ทั้ง ALLERGEN_OPTIONS แทนอ้าง index ตายตัว — ตั้งแต่ PROMPT J.9 ทุกตัวใน array คือชิปที่
// มองเห็นแล้ว (ไม่ใช่แค่ 8 ตัวแรกเหมือนก่อนหน้านี้) ดู lib/allergens.ts ว่าทำไมถึงขยายจาก 8 เป็น 14
function chunkPairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

const ALLERGEN_ROWS = chunkPairs(ALLERGEN_OPTIONS);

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
