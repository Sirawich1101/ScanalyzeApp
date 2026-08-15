import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { ALLERGEN_OPTIONS, toCanonicalAllergens } from "@/lib/allergens";
import { useLanguage } from "@/lib/i18n";
import { loadProfile, saveProfile } from "@/lib/profile";

export default function HealthConcerns() {
  const { t, language } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);
  const [customAllergens, setCustomAllergens] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");

  // ดึงค่าที่เคยเลือกไว้กลับมาแสดง ไม่งั้นผู้ใช้เข้าหน้านี้ซ้ำจะเห็นปุ่มว่างเปล่า
  // แล้วเข้าใจผิดว่าที่ตั้งค่าสารก่อภูมิแพ้ไว้หายไป — เรื่องนี้เป็นข้อมูลด้านความปลอดภัย
  useEffect(() => {
    loadProfile().then((profile) => {
      setSelectedAllergens(profile.allergenIds ?? []);
      setSelectedPreferences(profile.preferences ?? []);
      setCustomAllergens(profile.customAllergens ?? []);
    });
  }, []);

  function togglePreference(name: string) {
    setSelectedPreferences((current) =>
      current.includes(name) ? current.filter((p) => p !== name) : [...current, name]
    );
  }

  function toggleAllergen(id: string) {
    setSelectedAllergens((current) =>
      current.includes(id) ? current.filter((a) => a !== id) : [...current, id]
    );
  }

  function addCustomAllergen() {
    const name = customInput.trim();
    if (!name) return;

    // กันเพิ่มซ้ำ (ไม่สนตัวพิมพ์เล็ก/ใหญ่) เพราะ backend เทียบแบบ toLowerCase อยู่แล้ว
    const alreadyAdded = customAllergens.some((a) => a.toLowerCase() === name.toLowerCase());
    if (!alreadyAdded) setCustomAllergens((current) => [...current, name]);

    setCustomInput("");
  }

  function removeCustomAllergen(name: string) {
    setCustomAllergens((current) => current.filter((a) => a !== name));
  }

  async function handleContinue() {
    try {
      await saveProfile({
        allergenIds: selectedAllergens,
        // เก็บเป็นชื่อไทยด้วย เพราะ backend จับคู่ด้วยข้อความตรงๆ ไม่ได้แปลภาษาให้
        allergens: toCanonicalAllergens(selectedAllergens),
        // ที่ผู้ใช้พิมพ์เองเก็บแยก เพราะไม่ได้อยู่ในรายการมาตรฐาน 14 ชนิดของ backend
        customAllergens,
        preferences: selectedPreferences,
      });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[health-concerns] บันทึกข้อมูลไม่สำเร็จ", err);
    }
    router.replace("/home");
  }

  return (
    // ของเดิมใส่ styles.container ทั้งที่ contentContainerStyle และ View ข้างใน
    // ทำให้ padding ซ้อนกันเป็น 2 เท่า (ขอบ 40px, บน 120px) — เหลือชั้นเดียวพอ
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

      <Text style={styles.title}>{t("healthConcernsTitle")}</Text>
      <Text style={styles.subtitle}>{t("healthConcernsSubtitle")}</Text>
      <View style={styles.divider} />

      <Pressable
        style={[styles.infoCard, selectedPreferences.includes("reduce_upf") && styles.infoCardSelected]}
        onPress={() => togglePreference("reduce_upf")}
      >
        <Text style={styles.infoTitle}>{t("reduceUpf")}</Text>
        <Text style={styles.infoSubtitle}>{t("reduceUpfHint")}</Text>
      </Pressable>
      <Pressable
        style={[styles.infoCard, selectedPreferences.includes("avoid_sugar") && styles.infoCardSelected]}
        onPress={() => togglePreference("avoid_sugar")}
      >
        <Text style={styles.infoTitle}>{t("avoidSugar")}</Text>
        <Text style={styles.infoSubtitle}>{t("avoidSugarHint")}</Text>
      </Pressable>
      <Pressable
        style={[styles.infoCard, selectedPreferences.includes("weight_calories") && styles.infoCardSelected]}
        onPress={() => togglePreference("weight_calories")}
      >
        <Text style={styles.infoTitle}>{t("weightCalories")}</Text>
        <Text style={styles.infoSubtitle}>{t("weightCaloriesHint")}</Text>
      </Pressable>

      <View style={styles.allergenCard}>
        <Text style={styles.infoTitle}>{t("allergenAlerts")}</Text>
        <Text style={styles.infoSubtitle}>{t("allergenAlertsHint")}</Text>
        <View style={styles.allergenDivider} />
        <Text style={styles.commonLabel}>{t("commonAllergens")}</Text>
        <View style={styles.pillGrid}>
          {ALLERGEN_OPTIONS.map((option) => {
            const isSelected = selectedAllergens.includes(option.id);
            return (
              <Pressable
                key={option.id}
                style={[styles.pill, isSelected && styles.pillSelected]}
                onPress={() => toggleAllergen(option.id)}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
                  {language === "th" ? option.labelTh : option.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.allergenDivider} />
        <Text style={styles.commonLabel}>{t("addYourOwn")}</Text>

        {customAllergens.length > 0 && (
          <View style={styles.chipWrap}>
            {customAllergens.map((name) => (
              <Pressable key={name} style={styles.chip} onPress={() => removeCustomAllergen(name)}>
                <Text style={styles.chipText}>{name}</Text>
                <Text style={styles.chipRemove}>✕</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            value={customInput}
            onChangeText={setCustomInput}
            placeholder={t("addAllergenPlaceholder")}
            placeholderTextColor="rgba(0,0,0,0.4)"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={addCustomAllergen}
          />
          <Pressable
            style={[styles.addButton, { opacity: customInput.trim() ? 1 : 0.4 }]}
            disabled={!customInput.trim()}
            onPress={addCustomAllergen}
          >
            <Text style={styles.addButtonText}>{t("add")}</Text>
          </Pressable>
        </View>
        <Text style={styles.addHint}>{t("tapTagToRemove")}</Text>
      </View>

      <Pressable style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueText}>{t("continue")}</Text>
      </Pressable>

      <Link href="/home" style={[styles.skip, { top: insets.top + 8 }]}>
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
  infoCard: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 16, marginBottom: 12,
  },
  infoCardSelected: { borderColor: "#2C5759", backgroundColor: "#F0F5F3" },
  infoTitle: { fontSize: 16, fontWeight: "500", marginBottom: 4 },
  infoSubtitle: { fontSize: 13, opacity: 0.8 },
  allergenCard: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 16, marginBottom: 24,
  },
  allergenDivider: { height: 1, backgroundColor: "#000", opacity: 0.1, marginVertical: 16 },
  commonLabel: { fontSize: 13, opacity: 0.8, marginBottom: 12 },
  pillGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "space-between" },
  pill: {
    width: "47%", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, paddingVertical: 8, alignItems: "center", backgroundColor: "#FAF4EE",
  },
  pillSelected: { backgroundColor: "#2C5759", borderColor: "#2C5759" },
  pillText: { fontSize: 14, fontWeight: "500" },
  pillTextSelected: { color: "#fff" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#2C5759", borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14,
  },
  chipText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  chipRemove: { color: "#fff", fontSize: 12, opacity: 0.8 },
  addRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  addInput: {
    flex: 1, borderWidth: 1.5, borderColor: "rgba(121,116,116,0.35)",
    borderRadius: 20, paddingVertical: 10, paddingHorizontal: 14, fontSize: 14,
  },
  addButton: {
    backgroundColor: "#2C5759", borderRadius: 20,
    paddingVertical: 11, paddingHorizontal: 20,
  },
  addButtonText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  addHint: { fontSize: 11, opacity: 0.55, marginTop: 8 },
  continueButton: { backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", right: 20, zIndex: 10 },
});
