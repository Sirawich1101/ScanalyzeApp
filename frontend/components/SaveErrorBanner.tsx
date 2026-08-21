import { StyleSheet, Text, View } from "react-native";

interface SaveErrorBannerProps {
  /** ไม่ render ถ้าเป็น false/undefined — ให้ผู้เรียกควบคุมด้วย state เดียว */
  visible?: boolean;
}

/**
 * แจ้งเตือนแบบไม่บล็อกผู้ใช้ เมื่อ saveProfile() (AsyncStorage) ล้มเหลว
 * ใช้โทนสีเดียวกับ warning card ใน AllergenAlert/AnalysisResult (#E85D4E)
 */
export function SaveErrorBanner({ visible }: SaveErrorBannerProps) {
  if (!visible) return null;

  return (
    <View style={styles.banner}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.text}>
        Couldn&apos;t save your info on this device. You can keep going — just re-check this screen later.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "rgba(232, 93, 78, 0.1)",
    borderWidth: 1,
    borderColor: "#E85D4E",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  icon: { fontSize: 16, lineHeight: 18 },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: "#B84335" },
});
