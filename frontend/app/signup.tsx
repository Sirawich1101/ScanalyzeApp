/**
 * HANDOFF §4, screen 03 — Create an Account
 * close X (top-right, 44) → title Large (brand-tinted, same treatment as Log In) →
 * Google + Apple (gap 10) → Or rule → Email label+input → Sign up 56h (disabled while
 * empty) → flex → legal footnote
 *
 * Reskin note: "The form is empty, so 'Sign up' is genuinely disabled: 38% opacity, no
 * shadow. Against the brand-700 enabled state on Log In the difference is now legible —
 * the original used the same grey for both. Google and Apple keep their positions above
 * the Or rule." No Facebook button here — HANDOFF §4 lists only Google + Apple for 03.
 *
 * Auth is now wired to real Supabase Auth (PROMPT J.2). Sign up calls auth.signUp() and
 * handles both configurations a Supabase project can be in, since there's no way to check
 * the dashboard's "confirm email" setting directly: a response with an active session
 * (confirmation OFF) proceeds straight to onboarding same as before; a response with a
 * user but no session (confirmation ON) shows an explicit "check your email" state
 * instead — there's no session yet to attach onboarding to, so it must not proceed.
 *
 * Google uses native Google Sign-In; its first successful sign-in is the signup and enters the
 * existing onboarding resolver. Apple remains an explicit "not available yet" action.
 */
import { useRouter } from "expo-router";
import { AppleSignIn } from "@/components/AppleSignIn";
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/CloseButton";
import { ProviderButton } from "@/components/ProviderButton";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { authErrorMessage } from "@/lib/authErrors";
import { googleAuthErrorMessage, signInWithGoogle } from "@/lib/googleAuth";
import { useLanguage } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function SignUp() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationPending, setConfirmationPending] = useState(false);

  async function handleSignUp() {
    if (!isSupabaseConfigured()) {
      setError(t("authNotConfigured"));
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const { data, error: signUpError } = await getSupabase().auth.signUp({
        email,
        password,
        // ไม่ตั้งไว้แต่ก่อน (PROMPT J.3) — ตกไปที่ Site URL เริ่มต้นของโปรเจกต์ (เว็บ localhost)
        // ต้องอยู่ใน Redirect URLs allowlist ของ Supabase Dashboard ด้วย ไม่งั้นตกไปที่ Site URL
        // เงียบๆ เหมือนเดิม (ดู scanalyze://** ใน docs ที่ทีมต้องเพิ่มเอง)
        options: { emailRedirectTo: "scanalyze://confirm-email" },
      });
      if (signUpError) {
        setError(authErrorMessage(t, signUpError));
        return;
      }

      if (data.session) {
        // ยืนยันอีเมลปิดอยู่ในโปรเจกต์นี้ — ได้ session ทันที ไปต่อ onboarding ได้เลย
        // replace ไม่ใช่ push: ห้ามให้ back-swipe กลับมาที่ฟอร์มสมัครสมาชิกทั้งที่ถือ session อยู่แล้ว
        router.replace("/health-goal");
      } else {
        // ยืนยันอีเมลเปิดอยู่ — ยังไม่มี session ให้ผูก onboarding เข้ากับอะไรเลย
        setConfirmationPending(true);
      }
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
        <CloseButton onPress={() => router.back()} />
      </View>

      {confirmationPending ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingBottom: 34 }}>
          <Icon name="envelope" size={52} color={colors.brandPrimary} />
          <Text style={[type("title2"), { color: colors.text1, marginTop: 18, marginBottom: 8 }]}>{t("checkYourEmail")}</Text>
          <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>
            {t("confirmEmailBody")}
            <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{email}</Text>
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.lg }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <Text style={[type("largeTitle"), { color: colors.brandPrimary, marginTop: 44, marginBottom: space.xl + 4 }]}>
            {t("createAccountTitle")}
          </Text>

          <View style={{ gap: space.sm }}>
            <AppleSignIn disabled={loading || googleLoading} onBusyChange={setGoogleLoading} />
            <ProviderButton
              provider="google"
              label={t("continueWithGoogle")}
              onPress={handleGoogleSignIn}
              disabled={loading || googleLoading}
            />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginVertical: 22 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
            <Text style={[type("subhead", "600"), { color: colors.text2 }]}>{t("or")}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
          </View>

          <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7 }]}>{t("email")}</Text>
          <Input value={email} onChangeText={setEmail} placeholder={t("email")} />

          <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7, marginTop: space.md }]}>
            {t("password")}
          </Text>
          <Input value={password} onChangeText={setPassword} placeholder={t("password")} variant="password" />

          {error ? (
            <Text style={[type("footnote", "600"), { color: colors.danger, marginTop: space.sm }]}>{error}</Text>
          ) : null}

          <View style={{ marginTop: space.lg }}>
            <Button
              title={t("signUp")}
              variant="primary"
              disabled={!email || !password || googleLoading}
              loading={loading}
              onPress={handleSignUp}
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
      )}
    </SafeAreaView>
  );
}
