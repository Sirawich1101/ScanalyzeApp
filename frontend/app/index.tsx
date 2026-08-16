import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

export default function Index() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.logo}>Scanalyze</Text>
        <Text style={styles.tagline}>{t("tagline")}</Text>

        <Link href="/login" asChild>
          <Pressable style={styles.joinButton}>
            <Text style={styles.joinButtonText}>{t("joinForFree")}</Text>
          </Pressable>
        </Link>

        <Link href="/login" asChild>
          <Pressable>
            <Text style={styles.loginText}>{t("login")}</Text>
          </Pressable>
        </Link>
      </View>

      {/* ล่างสุดของหน้าแรก ตาม mockup */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
        <LanguageToggle />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FBF6EE",
    padding: 24,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2A4F4F",
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    lineHeight: 22, // เผื่อวรรณยุกต์ไทยไม่ให้ตัวอักษรถูกตัดบน
    color: "#2A4F4F",
    marginBottom: 60,
    textAlign: "center",
  },
  joinButton: {
    backgroundColor: "#2A4F4F",
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 100,
    marginBottom: 20,
  },
  joinButtonText: {
    color: "#FBF6EE",
    fontSize: 16,
    fontWeight: "600",
  },
  loginText: {
    color: "#2A4F4F",
    fontSize: 14,
  },
  footer: {
    alignItems: "center",
  },
});
