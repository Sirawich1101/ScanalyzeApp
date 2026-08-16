import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";
import { loadProfile, saveProfile } from "@/lib/profile";

const GENDERS = [
  { id: "female", labelKey: "genderFemale" },
  { id: "male", labelKey: "genderMale" },
  { id: "other", labelKey: "genderOther" },
] as const;

const ACTIVITY_LEVELS = [
  { id: "sedentary", labelKey: "activitySedentary", hintKey: "activitySedentaryHint" },
  { id: "light", labelKey: "activityLight", hintKey: "activityLightHint" },
  { id: "moderate", labelKey: "activityModerate", hintKey: "activityModerateHint" },
  { id: "very", labelKey: "activityVery", hintKey: "activityVeryHint" },
] as const;

export default function AboutYou() {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [height, setHeight] = useState("");
  const [currentWeight, setCurrentWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");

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
    router.push("/health-goal");
  }

  return (
    // ต้องเป็น ScrollView: ช่องกรอก + ตัวเลือก สูงเกินจอเครื่องเล็ก ของเดิมเป็น View เฉยๆ
    // ทำให้กดปุ่ม Continue ไม่ได้ และคีย์บอร์ดบังช่องล่างๆ
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 20 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.toggleRow}>
        <LanguageToggle variant="compact" />
      </View>

      <Text style={styles.title}>{t("aboutYouTitle")}</Text>
      <Text style={styles.subtitle}>{t("aboutYouSubtitle")}</Text>
      <View style={styles.divider} />

      <Text style={styles.label}>{t("age")}</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
        placeholder={t("agePlaceholder")}
      />

      <Text style={styles.label}>{t("gender")}</Text>
      <View style={styles.optionRow}>
        {GENDERS.map((option) => {
          const isSelected = gender === option.id;
          return (
            <Pressable
              key={option.id}
              style={[styles.choice, styles.choiceInRow, isSelected && styles.choiceSelected]}
              // กดซ้ำที่อันเดิม = ยกเลิก เผื่อผู้ใช้ไม่อยากระบุ
              onPress={() => setGender(isSelected ? "" : option.id)}
            >
              <Text style={[styles.choiceText, isSelected && styles.choiceTextSelected]}>
                {t(option.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("height")}</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={height} onChangeText={setHeight} />
          <View style={styles.unitBox}><Text>cm</Text></View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("currentWeight")}</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={currentWeight} onChangeText={setCurrentWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t("targetWeight")}</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={targetWeight} onChangeText={setTargetWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
      </View>

      <Text style={styles.label}>{t("activityLevel")}</Text>
      <View style={styles.optionGrid}>
        {ACTIVITY_LEVELS.map((option) => {
          const isSelected = activityLevel === option.id;
          return (
            <Pressable
              key={option.id}
              style={[styles.choice, styles.choiceInGrid, isSelected && styles.choiceSelected]}
              onPress={() => setActivityLevel(isSelected ? "" : option.id)}
            >
              <Text style={[styles.choiceText, isSelected && styles.choiceTextSelected]}>
                {t(option.labelKey)}
              </Text>
              <Text style={[styles.choiceHint, isSelected && styles.choiceTextSelected]}>
                {t(option.hintKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueText}>{t("continue")}</Text>
      </Pressable>

      <Link href="/health-goal" style={[styles.skip, { top: insets.top + 8 }]}>
        <Text>{t("skip")}</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  toggleRow: { flexDirection: "row", marginBottom: 16 },
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "bold", color: "#2C5759", marginBottom: 8 },
  subtitle: { fontSize: 13, marginBottom: 16 },
  divider: { height: 1, backgroundColor: "#000", marginBottom: 20, opacity: 0.15 },
  label: { fontSize: 15, marginBottom: 8, fontWeight: "500" },
  optionRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  optionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  choice: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, paddingVertical: 12, paddingHorizontal: 10, alignItems: "center",
  },
  choiceInRow: { flex: 1 },
  choiceInGrid: { width: "48%" },
  choiceSelected: { backgroundColor: "#2C5759", borderColor: "#2C5759" },
  choiceText: { fontSize: 14, fontWeight: "500", textAlign: "center" },
  choiceHint: { fontSize: 11, opacity: 0.7, textAlign: "center", marginTop: 2 },
  choiceTextSelected: { color: "#fff" },
  card: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 16, marginBottom: 16,
  },
  inputRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  mainInput: {
    flex: 1, backgroundColor: "#fff", borderWidth: 1.5, borderColor: "rgba(121,116,116,0.35)",
    borderRadius: 20, padding: 10,
  },
  unitBox: {
    width: 59, height: 36, borderWidth: 1.5, borderColor: "rgba(121,116,116,0.35)",
    borderRadius: 20, alignItems: "center", justifyContent: "center",
  },
  input: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 14, marginBottom: 20,
  },
  continueButton: {
    backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16,
    alignItems: "center", marginBottom: 16,
  },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", right: 20, zIndex: 10 },
});
