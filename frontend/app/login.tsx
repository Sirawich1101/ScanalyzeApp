import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

export default function Login() {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");

  return (
    // ใช้ ScrollView เหมือนหน้าอื่น: เนื้อหายาว (ช่องกรอก + ปุ่ม 4 ปุ่ม + ข้อความเงื่อนไข)
    // อาจล้นจอเครื่องเล็ก ส่วน keyboardShouldPersistTaps="handled" ทำให้แตะที่ว่างแล้ว
    // คีย์บอร์ดยุบเหมือนเดิม โดยที่ยังกดปุ่มได้ปกติ (แทน <Pressable onPress={Keyboard.dismiss}> ของเดิม)
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 40 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.toggleRow}>
        <LanguageToggle variant="compact" />
      </View>

      <Text style={styles.title}>{t("loginTitle")}</Text>
      <Text style={styles.label}>{t("email")}</Text>
      <TextInput
        style={styles.input}
        placeholder={t("email")}
        placeholderTextColor="rgba(0,0,0,0.5)"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      {/*
        เดิมใช้ <Link asChild> ครอบ <Pressable disabled> ซึ่งทำให้หน้านี้พังบนเว็บ
        เปลี่ยนมาสั่ง router.push() ตรงๆ แทน — และตอนต่อ Supabase Auth จริง
        ก็ต้องใช้แบบนี้อยู่ดี เพราะการล็อกอินเป็น async รอผลก่อนค่อยเปลี่ยนหน้า
      */}
      <Pressable
        style={[styles.loginButton, { backgroundColor: email ? "#2C5759" : "#C7C7C7" }]}
        disabled={!email}
        onPress={() => router.push("/about-you")}
      >
        <Text style={styles.loginButtonText}>{t("logIn")}</Text>
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.orText}>{t("or")}</Text>
        <View style={styles.line} />
      </View>

      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>{t("continueWithGoogle")}</Text>
      </Pressable>
      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>{t("continueWithFacebook")}</Text>
      </Pressable>
      <Pressable style={styles.socialButton}>
        <Text style={styles.socialButtonText}>{t("continueWithApple")}</Text>
      </Pressable>

      <Text style={styles.terms}>{t("terms")}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF4EE" },
  toggleRow: { flexDirection: "row", marginBottom: 16 },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2C5759",
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: "rgba(0,0,0,0.8)",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "rgba(146, 191, 179, 0.4)",
    borderRadius: 8,
    padding: 16,
    fontSize: 15,
    marginBottom: 24,
  },
  loginButton: {
    backgroundColor: "#2C5759",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  loginButtonText: {
    // เดิมเป็น #2C5759 ซึ่งเป็นสีเดียวกับพื้นปุ่ม ทำให้ตัวหนังสือ "Log In" มองไม่เห็น
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#000",
  },
  orText: {
    marginHorizontal: 12,
    fontWeight: "bold",
  },
  socialButton: {
    borderWidth: 2,
    borderColor: "#2C5759",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  socialButtonText: {
    color: "#2C5759",
    fontSize: 15,
    fontWeight: "600",
  },
  terms: {
    textAlign: "center",
    fontSize: 12,
    color: "rgba(0,0,0,0.7)",
    marginTop: 24,
  },
});