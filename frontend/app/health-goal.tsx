import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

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
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>What's your health goal?</Text>
      <Text style={styles.subtitle}>Help us personalize your food recommendations</Text>
      <View style={styles.divider} />

      <View style={styles.grid}>
        {GOALS.map((goal) => {
          const isSelected = selected === goal.id;
          return (
            <Pressable
              key={goal.id}
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => setSelected(goal.id)}
            >
              <View style={[styles.iconBox, { backgroundColor: goal.color }]} />
              <Text style={styles.cardTitle}>{goal.title}</Text>
              <Text style={styles.cardSubtitle}>{goal.subtitle}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[styles.continueButton, { opacity: selected ? 1 : 0.5 }]}
        disabled={!selected}
        onPress={() => router.push("/health-concerns")}
      >
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>

      <Link href="/health-concerns" style={styles.skip}>
        <Text>Skip</Text>
      </Link>
    
  </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF4EE", padding: 20, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: "bold", color: "#2C5759", marginBottom: 8 },
  subtitle: { fontSize: 13, marginBottom: 16 },
  divider: { height: 1, backgroundColor: "#000", marginBottom: 20, opacity: 0.15 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 24 },
  card: {
    width: "48%", backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 16, marginBottom: 16, alignItems: "center",
  },
  cardSelected: { borderColor: "#2C5759" },
  iconBox: { width: 65, height: 63, borderRadius: 20, marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: "500", marginBottom: 4, textAlign: "center" },
  cardSubtitle: { fontSize: 13, fontWeight: "300", textAlign: "center" },
  continueButton: { backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", top: 20, right: 20, zIndex: 10 },
});