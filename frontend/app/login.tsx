/**
 * HANDOFF §4, screen 02 — Log In
 * close X (top-right, 44) → title Large (brand-tinted — reskin's one deviation from the
 * usual largeTitle color, checked against the embedded reskin HTML, not assumed) →
 * Email label+input → Forgot Password? link → Log In 56h → Or rule → 3 provider buttons
 * (gap 10) → flex → legal footnote
 *
 * Reskin note: "the primary is brand-700, not #999 — with a filled field it reads as
 * tappable, which the grey never did... the field is the one input component
 * (surface-1, hairline, 14pt radius, 52pt, 16pt inner). The three provider buttons
 * become one outlined secondary at 52pt with the mark in a fixed 22pt slot."
 *
 * Auth is now wired to real Supabase Auth (see PROMPT J.2) — Log In calls
 * signInWithPassword, then asks GET /api/me (via resolveOnboardingDestination, PROMPT J.8)
 * where this session should actually land: Home if onboarding is done, or back into
 * whichever onboarding step is still unanswered otherwise. Before J.8 this always assumed
 * "existing account = already onboarded" and went straight to Home unconditionally — a real
 * gap once GET /api/me existed to check against, since a user who started onboarding and
 * got interrupted (app closed, tab switched) had no way back in.
 *
 * Google uses native Google Sign-In and exchanges its ID token for the same persisted Supabase
 * session as email/password. Facebook and Apple remain explicit "not available yet" actions.
 *
 * The newer export's screen 02 artboard adds a "Forgot Password?" link right-aligned
 * below the Email field. Wired to /forgot-password, prefilling whatever email is already
 * typed.
 */
import { useRouter } from "expo-router";
import { AppleSignIn } from "@/components/AppleSignIn";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/CloseButton";
import { ProviderButton } from "@/components/ProviderButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getMyProfile } from "@/lib/api";
import { authErrorMessage } from "@/lib/authErrors";
import { googleAuthErrorMessage, signInWithGoogle } from "@/lib/googleAuth";
import { useLanguage } from "@/lib/i18n";
import { resolveOnboardingDestination } from "@/lib/profile";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function Login() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogIn() {
    if (!isSupabaseConfigured()) {
      setError(t("authNotConfigured"));
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const { error: signInError } = await getSupabase().auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(authErrorMessage(t, signInError));
        return;
      }

      // เช็คไม่ได้ (เน็ตหลุดตอนนี้พอดี ฯลฯ) ก็ไปหน้า Home ตามพฤติกรรมเดิม ดีกว่าค้างอยู่ที่นี่หรือ
      // เดาพาไปหน้า onboarding ผิดขั้นแบบไม่มีข้อมูลรองรับ — ผิดพลาดไปทาง "เหมือนเดิม" ปลอดภัยกว่า
      let destination: ReturnType<typeof resolveOnboardingDestination> = "/home";
      try {
        destination = resolveOnboardingDestination(await getMyProfile());
      } catch (err) {
        console.warn("[login] เช็คสถานะ onboarding ไม่สำเร็จ ไปหน้า Home ตามปกติ", err);
      }
      router.replace(destination);
    } catch (err) {
      setError(authErrorMessage(t, err));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      const destination = await signInWithGoogle();
      if (destination) router.replace(destination);
    } catch (err) {
      const message = googleAuthErrorMessage(t, err);
      setError(message);
      Alert.alert("Google", message);
    } finally {
      setGoogleLoading(false);
    }
  }


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <View style={{ height: 52, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", paddingHorizontal: 14 }}>
        {/* router.back() เฉยๆ เป็น no-op เงียบๆ ถ้าสแตกว่าง (เช่นมาจาก deep link ตรงเข้าจอนี้เลย ไม่มี
            ประวัติให้ย้อน) — canGoBack() แยกสองเคสนี้ออกจากกัน มีประวัติก็ back ตามปกติ ไม่มีก็ replace
            ไป Welcome ("/") ปลายทางเดียวกับที่ logout ใช้ (settings.tsx) ให้ "พาฉันออกจากที่นี่" แปลว่า
            ที่เดียวกันทั้งแอปไม่ว่าจะกดจากจอไหน */}
        <CloseButton onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.lg }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={[type("largeTitle"), { color: colors.brandPrimary, marginTop: 44, marginBottom: space.xl }]}>
          {t("loginTitle")}
        </Text>

        <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7 }]}>{t("email")}</Text>
        <Input value={email} onChangeText={setEmail} placeholder={t("email")} />

        <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7, marginTop: space.md }]}>
          {t("password")}
        </Text>
        <Input value={password} onChangeText={setPassword} placeholder={t("password")} variant="password" />

        <View style={{ alignItems: "flex-end", marginTop: space.sm }}>
          <Pressable onPress={() => router.push({ pathname: "/forgot-password", params: email ? { email } : {} })} hitSlop={6}>
            <Text style={[type("footnote", "600"), { color: colors.brandPrimary }]}>{t("forgotPasswordLink")}</Text>
          </Pressable>
        </View>

        {error ? (
          <Text style={[type("footnote", "600"), { color: colors.danger, marginTop: space.sm }]}>{error}</Text>
        ) : null}

        <View style={{ marginTop: space.md }}>
          <Button
            title={t("logIn")}
            variant="primary"
            disabled={!email || !password || googleLoading}
            loading={loading}
            onPress={handleLogIn}
          />
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: space.xxl, marginBottom: 22 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
          <Text style={[type("subhead", "600"), { color: colors.text2 }]}>{t("or")}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
        </View>

        <View style={{ gap: space.sm }}>
          <AppleSignIn disabled={loading || googleLoading} onBusyChange={setGoogleLoading} />
          <ProviderButton
            provider="google"
            label={t("continueWithGoogle")}
            onPress={handleGoogleSignIn}
            disabled={loading || googleLoading}
          />
        </View>

        <View style={{ flex: 1 }} />

        <Text style={[type("footnote"), { color: colors.text2, textAlign: "center", paddingBottom: space.xs }]}>
          {t("legalPrefix")}
          <Text onPress={() => router.push({ pathname: "/legal", params: { kind: "terms" } })} style={{ textDecorationLine: "underline" }}>{t("termsOfService")}</Text>
          {t("legalAnd")}
          <Text onPress={() => router.push({ pathname: "/legal", params: { kind: "privacy" } })} style={{ textDecorationLine: "underline" }}>{t("privacyPolicy")}</Text>.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
