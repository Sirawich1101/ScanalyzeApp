/**
 * หน้าหลักหลังผ่าน onboarding — มีปุ่มสแกนเป็นตัวเอกของหน้า
 *
 * ตอนนี้ปุ่มพาไปหน้ากล้องอย่างเดียว ยังไม่ได้ต่อกับ backend
 * (หน้าแสดงผลจะทำหลังจากที่ frontend เสร็จ แล้วค่อยเชื่อมของจริง)
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

export default function Home() {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.logo}>Scanalyze</Text>
        <LanguageToggle variant="compact" />
      </View>

      <View style={styles.center}>
        <Text style={styles.greeting}>{t("homeGreeting")}</Text>
        <Text style={styles.subtitle}>{t("homeSubtitle")}</Text>

        {/* ปุ่มหลักของแอป — ทำให้ใหญ่และกดง่ายด้วยมือเดียวตอนยืนอยู่หน้าชั้นวางของ */}
        <Pressable
          style={({ pressed }) => [styles.scanButton, pressed && styles.scanButtonPressed]}
          onPress={() => router.push("/scan")}
          accessibilityRole="button"
          accessibilityLabel={t("scanButton")}
        >
          <MaterialCommunityIcons name="barcode-scan" size={68} color="#FBF6EE" />
          <Text style={styles.scanButtonText}>{t("scanButton")}</Text>
        </Pressable>
      </View>

      {/* ODbL บังคับให้แสดงเครดิต Open Food Facts — ห้ามเอาออก
          ดู docs/API_CONTRACT.md หัวข้อ "ข้อกำหนดการใช้ข้อมูล Open Food Facts" */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.credit}>{t("dataCredit")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF6EE",
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2A4F4F",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  greeting: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#2A4F4F",
    lineHeight: 38, // เผื่อวรรณยุกต์ไทย
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(0,0,0,0.55)",
    lineHeight: 22,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 44,
  },
  scanButton: {
    width: 208,
    height: 208,
    borderRadius: 104,
    backgroundColor: "#2A4F4F",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    // เงาช่วยให้ปุ่มดูกดได้ และแยกออกจากพื้นหลังสีครีม
    shadowColor: "#2A4F4F",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  scanButtonPressed: {
    transform: [{ scale: 0.96 }],
    shadowOpacity: 0.16,
  },
  scanButtonText: {
    color: "#FBF6EE",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  footer: {
    alignItems: "center",
  },
  credit: {
    fontSize: 11,
    lineHeight: 17,
    color: "rgba(0,0,0,0.45)",
    textAlign: "center",
  },
});
