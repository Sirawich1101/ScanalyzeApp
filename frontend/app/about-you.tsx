/**
 * HANDOFF §4, screen 05 — Tell us about yourself
 * nav (back + Skip) → title → subhead → hairline → Age + Gender 2-up → Height card →
 * Current Weight card → Target Weight card → Activity Level select → sticky Continue
 *
 * Reskin note: "The three measurement cards keep their card-plus-unit structure but the
 * loose unit pill becomes a real unit picker in a fixed 76pt column... Placeholders sit
 * at text-3; the original screenshot shows this form empty" — 170/72/65 are placeholder
 * hint numbers, not real defaults; every field starts genuinely empty.
 *
 * Gender and Activity Level are Input variant="select" in the reskin, but HANDOFF's
 * per-screen states list doesn't spec an expanded picker UI for either — so tapping
 * opens the existing Sheet component with a plain option list (ListRow + checkmark),
 * reusing an already-designed component rather than inventing a new visual pattern.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { ListRow } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { Sheet } from "@/components/ui/Sheet";
import { UnitField } from "@/components/ui/UnitField";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { loadProfile, saveProfile } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

const GENDERS: { id: string; labelKey: TranslationKey }[] = [
  { id: "female", labelKey: "genderFemale" },
  { id: "male", labelKey: "genderMale" },
  { id: "other", labelKey: "genderOther" },
];

const ACTIVITY_LEVELS: { id: string; labelKey: TranslationKey; hintKey: TranslationKey }[] = [
  { id: "sedentary", labelKey: "activitySedentary", hintKey: "activitySedentaryHint" },
  { id: "light", labelKey: "activityLight", hintKey: "activityLightHint" },
  { id: "moderate", labelKey: "activityModerate", hintKey: "activityModerateHint" },
  { id: "very", labelKey: "activityVery", hintKey: "activityVeryHint" },
];

export default function AboutYou() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [height, setHeight] = useState("");
  const [currentWeight, setCurrentWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [activitySheetOpen, setActivitySheetOpen] = useState(false);

  // ดึงค่าที่เคยกรอกไว้กลับมาแสดง ไม่งั้นเข้าหน้านี้ซ้ำแล้วช่องจะว่างเปล่าเหมือนไม่เคยบันทึก
  useEffect(() => {
    loadProfile().then((profile) => {
      setAge(profile.age ?? "");
      setGender(profile.gender ?? "");
      setHeight(profile.heightCm ?? "");
      setCurrentWeight(profile.currentWeightKg ?? "");
      setTargetWeight(profile.targetWeightKg ?? "");
      setActivityLevel(profile.activityLevel ?? "");
    });
  }, []);

  async function handleContinue() {
    try {
      await saveProfile({
        age,
        gender,
        heightCm: height,
        currentWeightKg: currentWeight,
        targetWeightKg: targetWeight,
        activityLevel,
      });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[about-you] บันทึกข้อมูลไม่สำเร็จ", err);
    }
    router.push("/health-concerns");
  }

  const genderLabel = GENDERS.find((g) => g.id === gender)?.labelKey;
  const activityLabel = ACTIVITY_LEVELS.find((a) => a.id === activityLevel)?.labelKey;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="pushed"
        title=""
        transparent
        back={() => router.back()}
        trailing={<Button title={t("skip")} variant="text" onPress={() => router.push("/health-concerns")} />}
      />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.xs }]}>{t("aboutYouTitle")}</Text>
        <Text style={[type("body"), { color: colors.text2, marginTop: 2 }]}>{t("aboutYouSubtitle")}</Text>
        <View style={{ height: 1, backgroundColor: colors.hairline, marginTop: 10, marginBottom: space.md }} />

        <View style={{ flexDirection: "row", gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 6 }]}>{t("age")}</Text>
            <Input value={age} onChangeText={setAge} placeholder={t("agePlaceholder")} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 6 }]}>{t("gender")}</Text>
            <Input
              variant="select"
              value={genderLabel ? t(genderLabel) : ""}
              placeholder={t("select")}
              onPress={() => setGenderSheetOpen(true)}
            />
          </View>
        </View>

        <MeasurementCard label={t("height")} style={{ marginTop: space.md }}>
          <UnitField value={height} onChange={setHeight} unit="cm" placeholder="170" />
        </MeasurementCard>

        <MeasurementCard label={t("currentWeight")} style={{ marginTop: space.sm }}>
          <UnitField value={currentWeight} onChange={setCurrentWeight} unit="kg" placeholder="72" />
        </MeasurementCard>

        <MeasurementCard label={t("targetWeight")} style={{ marginTop: space.sm }}>
          <UnitField value={targetWeight} onChange={setTargetWeight} unit="kg" placeholder="65" />
        </MeasurementCard>

        <Text style={[type("footnote", "600"), { color: colors.text2, marginTop: space.md, marginBottom: 6 }]}>
          {t("activityLevel")}
        </Text>
        <Input
          variant="select"
          value={activityLabel ? t(activityLabel) : ""}
          placeholder={t("select")}
          onPress={() => setActivitySheetOpen(true)}
        />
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

      <Sheet visible={genderSheetOpen} onDismiss={() => setGenderSheetOpen(false)}>
        {GENDERS.map((option) => (
          <OptionRow
            key={option.id}
            label={t(option.labelKey)}
            selected={gender === option.id}
            onPress={() => {
              setGender(option.id);
              setGenderSheetOpen(false);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={activitySheetOpen} onDismiss={() => setActivitySheetOpen(false)}>
        {ACTIVITY_LEVELS.map((option) => (
          <OptionRow
            key={option.id}
            label={t(option.labelKey)}
            hint={t(option.hintKey)}
            selected={activityLevel === option.id}
            onPress={() => {
              setActivityLevel(option.id);
              setActivitySheetOpen(false);
            }}
          />
        ))}
      </Sheet>
    </SafeAreaView>
  );
}

/**
 * Reskin's Height/Current Weight/Target Weight cards use 12/14 padding, distinct from
 * the generic Card component's 16pt HANDOFF default — plain View instead of forcing
 * Card's single `padding` number to approximate an asymmetric value it can't express.
 */
function MeasurementCard({
  label,
  children,
  style,
}: {
  label: string;
  children: React.ReactNode;
  style?: object;
}) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View
      style={[
        { backgroundColor: colors.surface1, borderRadius: radius.card, paddingVertical: 12, paddingHorizontal: 14 },
        elevation.E1.rn,
        style,
      ]}
    >
      <Text style={[type("subhead", "600"), { color: colors.text1, marginBottom: space.sm }]}>{label}</Text>
      {children}
    </View>
  );
}

function OptionRow({
  label,
  hint,
  selected,
  onPress,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppearance();

  return (
    <ListRow
      title={label}
      subtitle={hint}
      onPress={onPress}
      trailing={selected ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined}
    />
  );
}
