import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export default function AboutYou() {
  const router = useRouter();
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [height, setHeight] = useState("");
  const [currentWeight, setCurrentWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activityLevel, setActivityLevel] = useState("");

  return (
    <Pressable style={{ flex: 1 }} onPress={Keyboard.dismiss}>
      <View style={styles.container}>
      <Text style={styles.title}>Tell us about yourself</Text>
      <Text style={styles.subtitle}>This helps us provide better recommendations</Text>
      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.halfBox}>
          <Text style={styles.label}>Age</Text>
          <TextInput style={styles.smallInput} keyboardType="numeric" value={age} onChangeText={setAge} />
        </View>
        <View style={styles.halfBox}>
          <Text style={styles.label}>Gender</Text>
          <TextInput style={styles.smallInput} value={gender} onChangeText={setGender} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Height</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={height} onChangeText={setHeight} />
          <View style={styles.unitBox}><Text>cm</Text></View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Current Weight</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={currentWeight} onChangeText={setCurrentWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Target Weight</Text>
        <View style={styles.inputRow}>
          <TextInput style={styles.mainInput} keyboardType="numeric" value={targetWeight} onChangeText={setTargetWeight} />
          <View style={styles.unitBox}><Text>kg</Text></View>
        </View>
      </View>

      <Text style={styles.label}>Activity Level</Text>
      <TextInput style={styles.input} value={activityLevel} onChangeText={setActivityLevel} />

      <Pressable style={styles.continueButton} onPress={() => router.push("/health-goal")}>
        <Text style={styles.continueText}>Continue</Text>
      </Pressable>

      <Link href="/health-goal" style={styles.skip}>
        <Text>Skip</Text>
      </Link>
    </View>
  </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF4EE", padding: 20, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: "bold", color: "#2C5759", marginBottom: 8 },
  subtitle: { fontSize: 13, marginBottom: 16 },
  divider: { height: 1, backgroundColor: "#000", marginBottom: 20, opacity: 0.15 },
  row: { flexDirection: "row", gap: 16, marginBottom: 16 },
  halfBox: { flex: 1 },
  label: { fontSize: 15, marginBottom: 8, fontWeight: "500" },
  smallInput: {
    backgroundColor: "#fff", borderWidth: 2, borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 20, padding: 12,
  },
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
    borderRadius: 20, padding: 14, marginBottom: 24,
  },
  continueButton: {
    backgroundColor: "#2C5759", borderRadius: 10, paddingVertical: 16,
    alignItems: "center", marginBottom: 16,
  },
  continueText: { color: "#fff", fontWeight: "500", fontSize: 16 },
  skip: { position: "absolute", top: 20, right: 20, zIndex: 10 },
});