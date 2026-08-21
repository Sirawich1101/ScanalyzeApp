import { StyleSheet, Text, View } from "react-native";

interface StepIndicatorProps {
  step: number;
  total: number;
}

export function StepIndicator({ step, total }: StepIndicatorProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.text}>
        Step {step} of {total}
      </Text>
      <View style={styles.dots}>
        {Array.from({ length: total }, (_, index) => (
          <View key={index} style={[styles.dot, index + 1 === step && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  text: { fontSize: 12, fontWeight: "600", color: "rgba(44, 87, 89, 0.7)" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(44, 87, 89, 0.2)" },
  dotActive: { width: 16, backgroundColor: "#2C5759" },
});
