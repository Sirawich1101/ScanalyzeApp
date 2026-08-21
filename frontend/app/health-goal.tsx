import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SaveErrorBanner } from "@/components/SaveErrorBanner";
import { StepIndicator } from "@/components/StepIndicator";
import { loadProfile, saveProfile } from "@/lib/profile";

const GOALS = [
  { id: "lose_weight", title: "Lose Weight", subtitle: "Reduce calorie intake", color: "#FFC9C9" },
  { id: "build_muscle", title: "Build Muscle", subtitle: "Increase protein intake", color: "#D3F0FF" },
  { id: "maintain_health", title: "Maintain Health", subtitle: "Balanced nutrition", color: "#E6FFE4" },
  { id: "improve_energy", title: "Improve Energy", subtitle: "Boost vitality", color: "#FAFFDE" },
  { id: "better_sleep", title: "Better Sleep", subtitle: "Quality rest", color: "#DDD7FE" },
  { id: "disease_prevention", title: "Disease Prevention", subtitle: "Long-term wellness", color: "#FED7FD" },
];

export default function HealthGoal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);

  // ดึงเป้าหมายที่เคยเลือกไว้กลับมาแสดง
  // (รองรับข้อมูลเก่าที่เคยเก็บได้อันเดียวในฟิลด์ healthGoal ด้วย)
  useEffect(() => {
    loadProfile().then((profile) => {
      setSelected(profile.healthGoals ?? (profile.healthGoal ? [profile.healthGoal] : []));
    });
  }, []);

  function toggleGoal(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((g) => g !== id) : [...current, id]
    );
  }

  async function handleContinue() {
    try {
      await saveProfile({ healthGoals: selected });
      router.push("/health-concerns");
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ — แจ้งเตือนสั้นๆ แล้วไปต่อ
      console.warn("[health-goal] บันทึกข้อมูลไม่สำเร็จ", err);
      setSaveFailed(true);
      setTimeout(() => router.push("/health-concerns"), 1500);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 20 }]}
    >
      <StepIndicator step={2} total={3} />
      <Text style={styles.title}>What&apos;s your health goal?</Text>
      <Text style={styles.subtitle}>
        Help us personalize your food recommendations — pick as many as you like
      </Text>
      <View style={styles.divider} />

      <SaveErrorBanner visible={saveFailed} />

      <View style={styles.grid}>
        {GOALS.map((goal) => {
          const isSelected = selected.includes(goal.id);
          return (
            <Pressable
              key={goal.id}
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => toggleGoal(goal.id)}
            >
              <View style={[styles.iconBox, { backgroundColor: goal.color }]} />
              <Text style={styles.cardTitle}>{goal.title}</Text>
              <Text style={styles.cardSubtitle}>{goal.subtitle}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[styles.continueButton, { opacity: selected.length > 0 ? 1 : 0.5 }]}
        disabled={selected.length === 0}
        onPress={handleContinue}
      >
        <Text style={styles.continueText}>
          {selected.length > 0 ? `Continue (${selected.length})` : "Continue"}
        </Text>
      </Pressable>

      <Link href="/health-concerns" style={[styles.skip, { top: insets.top + 8 }]}>
        <Text>Skip</Text>
      </Link>

      <Pressable
        style={[styles.backButton, { top: insets.top + 8 }]}
        onPress={() => router.back()}
      >
        <Text style={styles.backButtonText}>‹</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  // ห้ามใส่ flex: 1 ใน contentContainerStyle ของ ScrollView
  // เพราะจะบีบเนื้อหาให้สูงเท่าจอพอดี ทำให้เลื่อนไม่ได้ (ของเดิมเป็นแบบนั้น การ์ด 6 ใบเลยตกขอบ)
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "bold", color: "#2C5759", marginBottom: 8 },
  subtitle: { fontSize: 13, marginBottom: 16 },
  divider: { height: 1, backgroundColor: "#000", marginBottom: 20, opacity: 0.15 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 24 },
  card: {
    width: "48%", backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 16, marginBottom: 16, alignItems: "center",
  },
  cardSelected: { borderColor: "#2C5759", backgroundColor: "#F0F5F3" },
  iconBox: { width: 65, height: 63, borderRadius: 20, marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: "500", marginBottom: 4, textAlign: "center" },
  cardSubtitle: { fontSize: 13, fontWeight: "300", textAlign: "center" },
  continueButton: { backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", right: 20, zIndex: 10 },
  backButton: {
    position: "absolute", left: 20, zIndex: 10,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.06)", alignItems: "center", justifyContent: "center",
  },
  backButtonText: { fontSize: 18, color: "#2C5759" },
});
