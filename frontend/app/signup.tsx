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
 * Auth is fully mocked (see app/login.tsx's note) — Sign up and both provider buttons
 * push straight to /health-goal. Apple is wired but inert (no real entitlement call).
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/CloseButton";
import { ProviderButton } from "@/components/ProviderButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function SignUp() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const [email, setEmail] = useState("");

  function proceed() {
    router.push("/health-goal");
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
        <Text style={[type("largeTitle"), { color: colors.brandPrimary, marginTop: 44, marginBottom: space.xl + 4 }]}>
          {t("createAccountTitle")}
        </Text>

        <View style={{ gap: space.sm }}>
          <ProviderButton provider="google" label={t("continueWithGoogle")} onPress={proceed} />
          <ProviderButton provider="apple" label={t("continueWithApple")} onPress={proceed} />
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginVertical: 22 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
          <Text style={[type("subhead", "600"), { color: colors.text2 }]}>{t("or")}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
        </View>

        <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7 }]}>{t("email")}</Text>
        <Input value={email} onChangeText={setEmail} placeholder={t("email")} />

        <View style={{ marginTop: space.lg }}>
          <Button title={t("signUp")} variant="primary" disabled={!email} onPress={proceed} />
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
