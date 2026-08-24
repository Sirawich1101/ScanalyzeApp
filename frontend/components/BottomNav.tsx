import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type BottomNavTab = "home" | "overview" | "meal-log";

interface BottomNavProps {
  active: BottomNavTab;
}

export function BottomNav({ active }: BottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.navBar, { paddingBottom: insets.bottom + 12 }]}>
      <Pressable style={styles.navItem} onPress={() => router.push("/home")}>
        <Ionicons
          name={active === "home" ? "home" : "home-outline"}
          size={22}
          color={active === "home" ? "#2C5759" : "#A9B8B8"}
        />
        <Text style={[styles.navLabel, active !== "home" && styles.navLabelInactive]}>Home</Text>
      </Pressable>

      <Pressable style={styles.navItem} onPress={() => router.push("/overview")}>
        <Ionicons
          name={active === "overview" ? "stats-chart" : "stats-chart-outline"}
          size={22}
          color={active === "overview" ? "#2C5759" : "#A9B8B8"}
        />
        <Text style={[styles.navLabel, active !== "overview" && styles.navLabelInactive]}>
          Overview
        </Text>
      </Pressable>

      <Pressable style={styles.scanButton} onPress={() => router.push("/scan")}>
        <Ionicons name="scan" size={26} color="#FAF4EE" />
      </Pressable>

      <Pressable style={styles.navItem} onPress={() => router.push("/home")}>
        <Ionicons
          name={active === "meal-log" ? "restaurant" : "restaurant-outline"}
          size={22}
          color={active === "meal-log" ? "#2C5759" : "#A9B8B8"}
        />
        <Text style={[styles.navLabel, active !== "meal-log" && styles.navLabelInactive]}>
          Meal Log
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EFE8DE",
  },
  navItem: {
    alignItems: "center",
    gap: 4,
  },
  navLabel: {
    fontSize: 11,
    color: "#2C5759",
    fontWeight: "600",
  },
  navLabelInactive: {
    color: "#A9B8B8",
  },
  scanButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2C5759",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -28,
  },
});
