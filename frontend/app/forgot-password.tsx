/**
 * New export, screens 18 + 19 — Forgot Password / Confirmation
 * Reached from the "Forgot Password?" link on Log In. Screen 19 is the same route
 * flipping to a success state after submit ("Same screen, after submit" per the reskin's
 * own note for screen 19), not a separate stack entry — so the single back chevron always
 * returns to Log In regardless of which state is showing.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { NavBar } from "@/components/ui/NavBar";
import { useLanguage } from "@/lib/i18n";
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
          {/* Reskin: cooldown shown static at 0:30 — muted text-3, not a disabled brand
              button, since a disabled brand-coloured button reads as broken rather than
              temporary. No live countdown timer built for the same reason. */}
          <Text style={[type("subhead", "600"), { color: colors.text3 }]}>{t("resendCooldown")}</Text>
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

          <View style={{ marginTop: space.md }}>
            <Button title={t("sendResetLink")} variant="primary" disabled={!email} onPress={() => setSubmitted(true)} />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
