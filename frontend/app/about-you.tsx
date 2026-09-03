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
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { ListRow } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { Sheet } from "@/components/ui/Sheet";
import { UnitField } from "@/components/ui/UnitField";
import { putMyProfile, type ProfilePatch } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { loadProfile, saveProfile, syncOrWarn } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

/** ค่าว่าง/พิมพ์ไม่ครบไม่ควรส่งไปทับค่าจริงที่เคยมีอยู่ — PUT /api/me เป็น partial update
 * (ฟิลด์ที่ไม่ส่งมาจะไม่ถูกแตะ) จึง "ไม่ส่ง" ดีกว่า "ส่ง NaN หรือ string ว่าง" เสมอ */
function toFiniteNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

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

// Profile persists metric only (heightCm/currentWeightKg/targetWeightKg — the field names
// themselves are the backend contract). Unit switching only changes what's displayed; these
// convert between the display unit and that canonical metric value.
const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

function kgToLbs(kg: string): string {
  const n = parseFloat(kg);
  return Number.isFinite(n) ? String(Math.round(n / KG_PER_LB)) : "";
}
function lbsToKg(lbs: string): string {
  const n = parseFloat(lbs);
  return Number.isFinite(n) ? String(Math.round(n * KG_PER_LB)) : "";
}
function cmToFtIn(cm: string): { ft: string; inches: string } {
  const n = parseFloat(cm);
  if (!Number.isFinite(n)) return { ft: "", inches: "" };
  const totalInches = n / CM_PER_IN;
  const ft = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - ft * 12);
  return { ft: String(ft), inches: String(inches) };
}
function ftInToCm(ft: string, inches: string): string {
  const f = parseFloat(ft) || 0;
  const i = parseFloat(inches) || 0;
  if (!f && !i) return "";
  return String(Math.round((f * 12 + i) * CM_PER_IN));
}

export default function AboutYou() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [height, setHeight] = useState(""); // cm — used when heightUnit === "cm"
  const [heightFt, setHeightFt] = useState(""); // used when heightUnit === "ft_in"
  const [heightIn, setHeightIn] = useState("");
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft_in">("cm");
  const [currentWeight, setCurrentWeight] = useState(""); // displayed in weightUnit
  const [targetWeight, setTargetWeight] = useState(""); // displayed in weightUnit
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("kg");
  const [activityLevel, setActivityLevel] = useState("");
  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [activitySheetOpen, setActivitySheetOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  function handleHeightUnitChange(next: string) {
    const nextUnit = next === "cm" ? "cm" : "ft_in";
    if (nextUnit === heightUnit) return;
    if (nextUnit === "ft_in") {
      const { ft, inches } = cmToFtIn(height);
      setHeightFt(ft);
      setHeightIn(inches);
    } else {
      setHeight(ftInToCm(heightFt, heightIn));
    }
    setHeightUnit(nextUnit);
  }

  function handleWeightUnitChange(next: string) {
    const nextUnit = next === "kg" ? "kg" : "lbs";
    if (nextUnit === weightUnit) return;
    const convert = nextUnit === "lbs" ? kgToLbs : lbsToKg;
    setCurrentWeight((v) => (v ? convert(v) : v));
    setTargetWeight((v) => (v ? convert(v) : v));
    setWeightUnit(nextUnit);
  }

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
    const heightCmValue = heightUnit === "cm" ? height : ftInToCm(heightFt, heightIn);
    const currentWeightKgValue = weightUnit === "kg" ? currentWeight : lbsToKg(currentWeight);
    const targetWeightKgValue = weightUnit === "kg" ? targetWeight : lbsToKg(targetWeight);

    try {
      await saveProfile({
        age,
        gender,
        heightCm: heightCmValue,
        currentWeightKg: currentWeightKgValue,
        targetWeightKg: targetWeightKgValue,
        activityLevel,
      });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[about-you] บันทึกข้อมูลไม่สำเร็จ", err);
    }

    // gender ตอนนี้ส่งขึ้น backend จริงแล้ว (migrations/008_user_profiles_gender.sql, K.6) — เดิม
    // (J.6b) ตัดสินใจไม่ส่งเพราะไม่มีอะไรอ่านค่านี้ กลับคำตัดสินใจนั้นเพราะ Mifflin-St Jeor
    // (lib/nutritionTargets.ts) ต้องใช้ค่านี้เป็นค่าคงที่ในสมการโดยตรง
    const patch: ProfilePatch = {};
    const ageNum = toFiniteNumber(age);
    if (ageNum !== undefined) patch.age = ageNum;
    const heightNum = toFiniteNumber(heightCmValue);
    if (heightNum !== undefined) patch.heightCm = heightNum;
    const weightNum = toFiniteNumber(currentWeightKgValue);
    if (weightNum !== undefined) patch.weightKg = weightNum;
    const targetNum = toFiniteNumber(targetWeightKgValue);
    if (targetNum !== undefined) patch.targetWeightKg = targetNum;
    if (activityLevel) patch.activityLevel = activityLevel;
    if (gender) patch.gender = gender;

    if (Object.keys(patch).length > 0) {
      setSyncing(true);
      await syncOrWarn(t, async () => {
        await putMyProfile(patch);
      });
      setSyncing(false);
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
          <HeightField
            unit={heightUnit}
            onUnitChange={handleHeightUnitChange}
            cm={height}
            onCmChange={setHeight}
            ft={heightFt}
            inches={heightIn}
            onFtChange={setHeightFt}
            onInChange={setHeightIn}
          />
        </MeasurementCard>

        <MeasurementCard label={t("currentWeight")} style={{ marginTop: space.sm }}>
          <UnitField
            value={currentWeight}
            onChange={setCurrentWeight}
            unit={weightUnit}
            units={["kg", "lbs"]}
            onUnitChange={handleWeightUnitChange}
            placeholder="72"
          />
        </MeasurementCard>

        <MeasurementCard label={t("targetWeight")} style={{ marginTop: space.sm }}>
          <UnitField
            value={targetWeight}
            onChange={setTargetWeight}
            unit={weightUnit}
            units={["kg", "lbs"]}
            onUnitChange={handleWeightUnitChange}
            placeholder="65"
          />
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
        <Button title={t("continue")} variant="primary" loading={syncing} onPress={handleContinue} />
      </View>

      <Sheet visible={genderSheetOpen} onDismiss={() => setGenderSheetOpen(false)}>
        {/* บอกตรงๆ ตอนเลือกเลย ไม่ใช่ให้ไปเจอเองสามจอถัดไปว่าทำไม Daily Targets ไม่ขึ้น — เดียวกับ
            หลักการที่ใช้กับ health-goal.tsx's "เปลี่ยนได้ทุกเมื่อ" (PROMPT K.5): ต้องเห็น ณ ตอน
            ตัดสินใจ ไม่ใช่ discoverable ทีหลัง (ดู PROMPT K.6 — สูตร Mifflin-St Jeor มีค่าคงที่แค่
            สำหรับ female/male เท่านั้น) */}
        <Text style={[type("footnote"), { color: colors.text2, marginBottom: space.sm }]}>
          {t("genderNutritionNote")}
        </Text>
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

/**
 * Height's unit switch isn't a simple label swap like weight's kg/lbs — "ft-in" is a
 * compound value (feet AND inches), so switching to it swaps the single cm UnitField for
 * two short inputs sharing the row, with the same 76pt picker column (now "ft/in") at the
 * end so the switcher stays in the same place regardless of which unit is active.
 */
function HeightField({
  unit,
  onUnitChange,
  cm,
  onCmChange,
  ft,
  inches,
  onFtChange,
  onInChange,
}: {
  unit: "cm" | "ft_in";
  onUnitChange: (next: string) => void;
  cm: string;
  onCmChange: (next: string) => void;
  ft: string;
  inches: string;
  onFtChange: (next: string) => void;
  onInChange: (next: string) => void;
}) {
  const { colors } = useAppearance();
  const type = useType();
  const [pickerOpen, setPickerOpen] = useState(false);

  if (unit === "cm") {
    return <UnitField value={cm} onChange={onCmChange} unit="cm" units={["cm", "ft/in"]} onUnitChange={onUnitChange} placeholder="170" />;
  }

  return (
    <>
      <View style={{ flexDirection: "row", gap: space.sm, alignItems: "stretch" }}>
        <CompactUnitInput value={ft} onChange={onFtChange} suffix="ft" placeholder="5" />
        <CompactUnitInput value={inches} onChange={onInChange} suffix="in" placeholder="7" />
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          style={{
            width: 76,
            height: 48,
            borderRadius: radius.input,
            backgroundColor: colors.surface2,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingLeft: 12,
            paddingRight: 10,
          }}
        >
          <Text style={[type("subhead", "600"), { color: colors.text1 }]}>ft/in</Text>
          <Icon name="chevron.down" size={16} color={colors.text3} />
        </Pressable>
      </View>

      <Sheet visible={pickerOpen} onDismiss={() => setPickerOpen(false)}>
        {["cm", "ft/in"].map((u) => (
          <ListRow
            key={u}
            title={u}
            onPress={() => {
              onUnitChange(u);
              setPickerOpen(false);
            }}
            trailing={u === "ft/in" ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined}
          />
        ))}
      </Sheet>
    </>
  );
}

function CompactUnitInput({
  value,
  onChange,
  suffix,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  suffix: string;
  placeholder: string;
}) {
  const { colors } = useAppearance();
  const type = useType();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        height: 48,
        borderRadius: radius.input,
        backgroundColor: colors.surface1,
        borderWidth: focused ? 2 : 1,
        borderColor: focused ? colors.brandPrimary : colors.hairline,
        paddingHorizontal: space.md,
      }}
    >
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.text3}
        keyboardType="numeric"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[type("body"), { flex: 1, color: colors.text1, padding: 0 }]}
      />
      <Text style={[type("footnote", "600"), { color: colors.text3 }]}>{suffix}</Text>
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
