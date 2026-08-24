import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomNav } from "../components/BottomNav";

type Period = "Daily" | "Weekly" | "Monthly" | "All time";

const PERIODS: Period[] = ["Daily", "Weekly", "Monthly", "All time"];

export default function Overview() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>("Weekly");

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>Overview</Text>
        </View>

        <View style={styles.periodToggle}>
          {PERIODS.map((option) => (
            <Pressable
              key={option}
              style={[styles.periodOption, period === option && styles.periodOptionActive]}
              onPress={() => setPeriod(option)}
            >
              <Text
                style={[
                  styles.periodOptionText,
                  period === option && styles.periodOptionTextActive,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nutrition Stats</Text>
          <Text style={styles.emptyText}>Start scanning to see your stats here</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Scan History</Text>
          <View style={styles.emptyScans}>
            <Ionicons name="time-outline" size={28} color="#2C5759" style={styles.emptyScansIcon} />
            <Text style={styles.emptyText}>No scan history yet — your scans will show up here</Text>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="overview" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAF4EE",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  logo: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2C5759",
  },
  periodToggle: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  periodOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  periodOptionActive: {
    backgroundColor: "#2C5759",
  },
  periodOptionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#7A8C8C",
  },
  periodOptionTextActive: {
    color: "#FAF4EE",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2C5759",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#7A8C8C",
    lineHeight: 20,
  },
  section: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2C5759",
    marginBottom: 12,
  },
  emptyScans: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  emptyScansIcon: {
    marginBottom: 8,
  },
});
