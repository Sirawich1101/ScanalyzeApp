import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SaveErrorBanner } from "@/components/SaveErrorBanner";
import { StepIndicator } from "@/components/StepIndicator";
import { loadProfile, saveProfile } from "@/lib/profile";

const GENDERS = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
  { id: "other", label: "Other" },
];

const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "Sedentary", hint: "Little to no exercise" },
  { id: "light", label: "Lightly Active", hint: "1–3 days a week" },
  { id: "moderate", label: "Moderately Active", hint: "3–5 days a week" },
  { id: "very", label: "Very Active", hint: "6–7 days a week" },
];

const AGE_RANGE = { min: 1, max: 120 };
const HEIGHT_RANGE = { min: 50, max: 250 };
const WEIGHT_RANGE = { min: 20, max: 300 };

/** คืนข้อความ error ถ้าค่านอกช่วงที่สมเหตุสมผล — คืน null ถ้า OK หรือยังว่างอยู่ */
function rangeError(value: string, range: { min: number; max: number }, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const num = Number(trimmed);
  if (!Number.isFinite(num)) return `Enter a valid number for ${label}`;
  if (num < range.min || num > range.max) {
    return `${label} should be between ${range.min} and ${range.max}`;
  }
  return null;
}

export default function AboutYou() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [height, setHeight] = useState("");
  const [currentWeight, setCurrentWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);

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

  const ageError = rangeError(age, AGE_RANGE, "Age");
  const heightError = rangeError(height, HEIGHT_RANGE, "Height");
  const currentWeightError = rangeError(currentWeight, WEIGHT_RANGE, "Current weight");
  const targetWeightError = rangeError(targetWeight, WEIGHT_RANGE, "Target weight");

  const allFilled = Boolean(age.trim() && height.trim() && currentWeight.trim() && targetWeight.trim());
  const hasFieldErrors = Boolean(ageError || heightError || currentWeightError || targetWeightError);
  const canContinue = allFilled && !hasFieldErrors;

  async function handleContinue() {
    if (!canContinue) return;

    try {
      await saveProfile({
        age,
        gender,
        heightCm: height,
        currentWeightKg: currentWeight,
        targetWeightKg: targetWeight,
        activityLevel,
      });
      router.push("/health-goal");
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ — แจ้งเตือนสั้นๆ แล้วไปต่อ
      console.warn("[about-you] บันทึกข้อมูลไม่สำเร็จ", err);
      setSaveFailed(true);
      setTimeout(() => router.push("/health-goal"), 1500);
    }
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
      <StepIndicator step={1} total={3} />
      <Text style={styles.title}>Tell us about yourself</Text>
      <Text style={styles.subtitle}>This helps us provide better recommendations</Text>
      <View style={styles.divider} />

      <SaveErrorBanner visible={saveFailed} />

      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
        placeholder="e.g. 20"
      />
      {ageError ? <Text style={styles.fieldError}>{ageError}</Text> : null}

      <Text style={styles.label}>Gender</Text>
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
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Height</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={height} onChangeText={setHeight} />
          <View style={styles.unitBox}><Text>cm</Text></View>
        </View>
        {heightError ? <Text style={styles.fieldError}>{heightError}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Current Weight</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={currentWeight} onChangeText={setCurrentWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
        {currentWeightError ? <Text style={styles.fieldError}>{currentWeightError}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Target Weight</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={targetWeight} onChangeText={setTargetWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
        {targetWeightError ? <Text style={styles.fieldError}>{targetWeightError}</Text> : null}
      </View>

      <Text style={styles.label}>Activity Level</Text>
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
                {option.label}
              </Text>
              <Text style={[styles.choiceHint, isSelected && styles.choiceTextSelected]}>
                {option.hint}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[styles.continueButton, !canContinue && styles.continueButtonDisabled]}
        disabled={!canContinue}
        onPress={handleContinue}
      >
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>
      {!canContinue && (
        <Text style={styles.continueHint}>
          {allFilled ? "Fix the highlighted fields to continue" : "Fill in age, height, and weight to continue"}
        </Text>
      )}

      <Link href="/health-goal" style={[styles.skip, { top: insets.top + 8 }]}>
        <Text>Skip</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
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
  continueButtonDisabled: { backgroundColor: "#C7C7C7" },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  continueHint: { fontSize: 12, color: "rgba(0,0,0,0.6)", textAlign: "center", marginBottom: 16 },
  fieldError: { fontSize: 12, color: "#E85D4E", marginTop: 6 },
  skip: { position: "absolute", right: 20, zIndex: 10 },
});
