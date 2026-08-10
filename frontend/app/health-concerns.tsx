import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const ALLERGENS = ["Milk", "Eggs", "Fish", "Shellfish", "Tree Nuts", "Peanuts", "Wheat", "Soy"];

export default function HealthConcerns() {
  const router = useRouter();
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);

function togglePreference(name: string) {
  if (selectedPreferences.includes(name)) {
    setSelectedPreferences(selectedPreferences.filter((p) => p !== name));
  } else {
    setSelectedPreferences([...selectedPreferences, name]);
  }
}

  function toggleAllergen(name: string) {
    if (selectedAllergens.includes(name)) {
      setSelectedAllergens(selectedAllergens.filter((a) => a !== name));
    } else {
      setSelectedAllergens([...selectedAllergens, name]);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
    <View style={styles.container}>
      <Text style={styles.title}>Health Concerns</Text>
      <Text style={styles.subtitle}>What matters most to you?</Text>
      <View style={styles.divider} />

      <Pressable
  style={[styles.infoCard, selectedPreferences.includes("reduce_upf") && styles.infoCardSelected]}
  onPress={() => togglePreference("reduce_upf")}
>
  <Text style={styles.infoTitle}>Reduce UPF</Text>
  <Text style={styles.infoSubtitle}>Focus on minimally processed foods</Text>
</Pressable>
<Pressable
  style={[styles.infoCard, selectedPreferences.includes("avoid_sugar") && styles.infoCardSelected]}
  onPress={() => togglePreference("avoid_sugar")}
>
  <Text style={styles.infoTitle}>Avoid Sugar</Text>
  <Text style={styles.infoSubtitle}>Track added sugars and sweeteners</Text>
</Pressable>
<Pressable
  style={[styles.infoCard, selectedPreferences.includes("weight_calories") && styles.infoCardSelected]}
  onPress={() => togglePreference("weight_calories")}
>
  <Text style={styles.infoTitle}>Weight/ Calories</Text>
  <Text style={styles.infoSubtitle}>Monitor caloric content</Text>
</Pressable>

      <View style={styles.allergenCard}>
        <Text style={styles.infoTitle}>Allergen Alerts</Text>
        <Text style={styles.infoSubtitle}>Get warnings about specific allergens</Text>
        <View style={styles.allergenDivider} />
        <Text style={styles.commonLabel}>Common Allergens</Text>
        <View style={styles.pillGrid}>
          {ALLERGENS.map((name) => {
            const isSelected = selectedAllergens.includes(name);
            return (
              <Pressable
                key={name}
                style={[styles.pill, isSelected && styles.pillSelected]}
                onPress={() => toggleAllergen(name)}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable style={styles.continueButton} onPress={() => router.push("/")}>
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>

      <Link href="/" style={styles.skip}>
        <Text>Skip</Text>
      </Link>
    </View>
  </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#FAF4EE", padding: 20, paddingTop: 60, paddingBottom: 40 },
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
  continueButton: { backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", top: 20, right: 20, zIndex: 10 },
});