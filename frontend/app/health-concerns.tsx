/**
 * HANDOFF §4, screen 06 — Health Concerns
 * nav (back + Skip) → title → subhead → hairline → 4 concern rows (gap 8), 4th expands
 * to Common Allergens + 8 chips 2-up → sticky Continue
 *
 * Reskin: rows 1–3 are plain (icon tile + title + subtitle, non-toggling display —
 * HANDOFF's states column lists only "default · selected (shown)", the selected state
 * being the allergen chips below, not these 3 rows themselves). Row 4 (Allergen Alerts)
 * always shows its expanded Common Allergens chip grid — there's no collapsed state in
 * the reskin, so it isn't built as a toggle.
 *
 * Dropped from the v1 version: the free-text "add your own allergen" input. It isn't
 * in HANDOFF's component list for this screen (ListRow ×4, Chip ×8, Button) or anywhere
 * in the reskin — flagging rather than silently cutting it, since it's a real feature
 * (lib/profile.ts's `customAllergens` field is left in place, just unused by this screen
 * now). Worth a call on whether it should come back as a design addition.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { SFSymbol } from "expo-symbols";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ListRow, ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { ALLERGEN_OPTIONS, toCanonicalAllergens } from "@/lib/allergens";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { loadProfile, saveProfile } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

// Hues are literal reskin hex values, not design tokens — screen-specific accent colors
// for each concern's icon tile, distinct from the brand palette.
const CONCERN_ROWS: { id: string; titleKey: TranslationKey; hintKey: TranslationKey; icon: SFSymbol; hue: string }[] = [
  { id: "reduce_upf", titleKey: "reduceUpf", hintKey: "reduceUpfHint", icon: "shield", hue: "#2E7268" },
  { id: "avoid_sugar", titleKey: "avoidSugar", hintKey: "avoidSugarHint", icon: "cube", hue: "#C4548F" },
  { id: "weight_calories", titleKey: "weightCalories", hintKey: "weightCaloriesHint", icon: "gauge", hue: "#3E7BD8" },
];

export default function HealthConcerns() {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);

  // ดึงค่าที่เคยเลือกไว้กลับมาแสดง ไม่งั้นผู้ใช้เข้าหน้านี้ซ้ำจะเห็นปุ่มว่างเปล่า
  // แล้วเข้าใจผิดว่าที่ตั้งค่าสารก่อภูมิแพ้ไว้หายไป — เรื่องนี้เป็นข้อมูลด้านความปลอดภัย
  useEffect(() => {
    loadProfile().then((profile) => {
      setSelectedAllergens(profile.allergenIds ?? []);
    });
  }, []);

  function toggleAllergen(id: string) {
    setSelectedAllergens((current) => (current.includes(id) ? current.filter((a) => a !== id) : [...current, id]));
  }

  async function handleContinue() {
    try {
      await saveProfile({
        allergenIds: selectedAllergens,
        // เก็บเป็นชื่อไทยด้วย เพราะ backend จับคู่ด้วยข้อความตรงๆ ไม่ได้แปลภาษาให้
        allergens: toCanonicalAllergens(selectedAllergens),
      });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[health-concerns] บันทึกข้อมูลไม่สำเร็จ", err);
    }
    router.replace("/home");
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="pushed"
        title=""
        transparent
        back={() => router.back()}
        trailing={<Button title={t("skip")} variant="text" onPress={() => router.replace("/home")} />}
      />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.xs }]}>
          {t("healthConcernsTitle")}
        </Text>
        <Text style={[type("body"), { color: colors.text2, marginTop: 2 }]}>{t("healthConcernsSubtitle")}</Text>
        <View style={{ height: 1, backgroundColor: colors.hairline, marginTop: 10, marginBottom: space.md }} />

        <View style={{ gap: space.sm }}>
          {CONCERN_ROWS.map((row) => (
            <ListRow
              key={row.id}
              title={t(row.titleKey)}
              subtitle={t(row.hintKey)}
              leading={<ListRowIconTile icon={row.icon} hue={row.hue} />}
            />
          ))}

          <View>
            <ListRow
              title={t("allergenAlerts")}
              subtitle={t("allergenAlertsHint")}
              leading={<ListRowIconTile icon="exclamationmark.triangle" hue={colors.warning} />}
            />
            <View style={{ height: 1, backgroundColor: colors.hairline, marginTop: 10, marginBottom: space.sm }} />
            <Text style={[type("caption"), { color: colors.text3, marginBottom: space.xs }]}>
              {t("commonAllergens")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {ALLERGEN_OPTIONS.map((option) => (
                <View key={option.id} style={{ width: "48.5%" }}>
                  <Chip
                    label={language === "th" ? option.labelTh : option.labelEn}
                    selected={selectedAllergens.includes(option.id)}
                    onPress={() => toggleAllergen(option.id)}
                  />
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingTop: space.md,
          paddingHorizontal: space.xl,
          paddingBottom: Math.max(insets.bottom, space.md),
          backgroundColor: colors.canvas,
        }}
      >
        <Button title={t("continue")} variant="primary" onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
}
