import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomNav } from "../components/BottomNav";

export default function Home() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>Scanalyze</Text>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color="#2C5759" />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today's Goals</Text>
          <Text style={styles.emptyText}>Set your health goals to track progress here</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weekly Progress</Text>
          <Text style={styles.emptyText}>Start scanning to see your progress</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Scans</Text>
          <View style={styles.emptyScans}>
            <Ionicons name="scan-outline" size={28} color="#2C5759" style={styles.emptyScansIcon} />
            <Text style={styles.emptyText}>No scans yet — tap scan to check your first product</Text>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="home" />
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
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E4DACD",
    alignItems: "center",
    justifyContent: "center",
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
