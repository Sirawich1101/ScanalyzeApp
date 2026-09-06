/**
 * New export, screens 18 + 19 — Forgot Password / Confirmation
 * Reached from the "Forgot Password?" link on Log In. Screen 19 is the same route
 * flipping to a success state after submit ("Same screen, after submit" per the reskin's
 * own note for screen 19), not a separate stack entry — so the single back chevron always
 * returns to Log In regardless of which state is showing.
 *
 * Wired to real Supabase Auth (PROMPT J.3): resetPasswordForEmail always resolves to a
 * generic "ok" on Supabase's side, whether or not the email actually has an account —
 * that's a deliberate anti-enumeration behavior on their end, not a gap here. Only a
 * genuine request failure (network, misconfigured project) surfaces as an inline error;
 * screen 19's success state is otherwise trustworthy exactly as the reskin intends.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { NavBar } from "@/components/ui/NavBar";
import { authErrorMessage } from "@/lib/authErrors";
import { useLanguage } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function ForgotPassword() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(emailParam ?? "");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(30);

  useEffect(() => {
    if (!submitted || resendSeconds === 0) return;
    const timer = setTimeout(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds, submitted]);

  async function sendResetLink(): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      setError(t("authNotConfigured"));
      return false;
    }

    setError(null);
    setLoading(true);
    try {
      const { error: resetError } = await getSupabase().auth.resetPasswordForEmail(email, {
        // ไม่ตั้งไว้แต่ก่อน (PROMPT J.3) — ตกไปที่ Site URL เริ่มต้นของโปรเจกต์ (เว็บ localhost)
        // ต้องอยู่ใน Redirect URLs allowlist ของ Supabase Dashboard ด้วย ไม่งั้นตกไปที่ Site URL
        // เงียบๆ เหมือนเดิม (ดู scanalyze://** ใน docs ที่ทีมต้องเพิ่มเอง)
        redirectTo: "scanalyze://reset-password",
      });
      if (resetError) {
        setError(authErrorMessage(t, resetError));
        return false;
      }
      return true;
    } catch (err) {
      setError(authErrorMessage(t, err));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleSendResetLink() {
    if (await sendResetLink()) {
      setResendSeconds(30);
      setSubmitted(true);
    }
  }

  async function handleResend() {
    if (loading || resendSeconds > 0) return;
    if (await sendResetLink()) setResendSeconds(30);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar variant="pushed" title="" transparent back={() => router.back()} />

      {submitted ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingBottom: Math.max(insets.bottom, 34) }}>
          <Icon name="envelope" size={52} color={colors.brandPrimary} />
          <Text style={[type("title2"), { color: colors.text1, marginTop: 18, marginBottom: 8 }]}>{t("checkYourEmail")}</Text>
          <Text style={[type("subhead"), { color: colors.text2, textAlign: "center", marginBottom: 22 }]}>
            {t("resetLinkSentPrefix")}
            <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{email}</Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: loading || resendSeconds > 0, busy: loading }}
            disabled={loading || resendSeconds > 0}
            hitSlop={8}
            onPress={handleResend}
          >
            <Text
              style={[
                type("subhead", "600"),
                { color: loading || resendSeconds > 0 ? colors.text3 : colors.brandPrimary },
              ]}
            >
              {loading
                ? t("resendingResetLink")
                : resendSeconds > 0
                  ? `${t("resendCooldownPrefix")}0:${String(resendSeconds).padStart(2, "0")}`
                  : t("resendResetLink")}
            </Text>
          </Pressable>
          {error ? (
            <Text style={[type("footnote", "600"), { color: colors.danger, marginTop: space.sm, textAlign: "center" }]}>
              {error}
            </Text>
          ) : null}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: Math.max(insets.bottom, space.lg) }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.lg, marginBottom: 6 }]}>
            {t("resetPasswordTitle")}
          </Text>
          <Text style={[type("subhead"), { color: colors.text2, marginBottom: space.xl }]}>{t("resetPasswordBody")}</Text>

          <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7 }]}>{t("email")}</Text>
          <Input value={email} onChangeText={setEmail} placeholder={t("email")} />

          {error ? (
            <Text style={[type("footnote", "600"), { color: colors.danger, marginTop: space.sm }]}>{error}</Text>
          ) : null}

          <View style={{ marginTop: space.md }}>
            <Button
              title={t("sendResetLink")}
              variant="primary"
              disabled={!email}
              loading={loading}
              onPress={handleSendResetLink}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
