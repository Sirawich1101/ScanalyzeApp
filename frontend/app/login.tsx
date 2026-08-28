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
 * signInWithPassword and always lands on Home directly, never onboarding: an existing
 * account has presumably already onboarded, and there's no server-side way yet to check
 * whether a profile exists (that route doesn't exist until /api/me lands — known gap,
 * not silently guessed around).
 *
 * The 3 provider buttons are NOT wired to real OAuth (needs native redirect-URI/Apple-
 * Google credential config, out of scope here) — per the "no dead buttons, no silent
 * mocks" rule, they show an explicit "not available yet" alert instead of pretending to
 * log the user in, same pattern as Settings' Units row / Delete Account.
 *
 * The newer export's screen 02 artboard adds a "Forgot Password?" link right-aligned
 * below the Email field. Wired to /forgot-password, prefilling whatever email is already
 * typed.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/CloseButton";
import { ProviderButton } from "@/components/ProviderButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authErrorMessage } from "@/lib/authErrors";
import { useLanguage } from "@/lib/i18n";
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
      router.replace("/home");
    } catch (err) {
      setError(authErrorMessage(t, err));
    } finally {
      setLoading(false);
    }
  }

  function providerNotAvailable() {
    Alert.alert(t("notAvailableYet"));
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <View style={{ height: 52, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", paddingHorizontal: 14 }}>
        <CloseButton onPress={() => router.back()} />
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
            disabled={!email || !password}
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
          <ProviderButton provider="google" label={t("continueWithGoogle")} onPress={providerNotAvailable} />
          <ProviderButton provider="facebook" label={t("continueWithFacebook")} onPress={providerNotAvailable} />
          <ProviderButton provider="apple" label={t("continueWithApple")} onPress={providerNotAvailable} />
        </View>

        <View style={{ flex: 1 }} />

        <Text style={[type("footnote"), { color: colors.text2, textAlign: "center", paddingBottom: space.xs }]}>
          {t("legalPrefix")}
          <Text style={{ color: colors.brandPrimary, textDecorationLine: "underline" }}>{t("termsOfService")}</Text>
          {t("legalAnd")}
          <Text style={{ color: colors.brandPrimary, textDecorationLine: "underline" }}>{t("privacyPolicy")}</Text>.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
