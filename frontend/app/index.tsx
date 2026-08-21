/**
 * HANDOFF §4, screen 01 — Welcome
 * logo lockup (centred, flex) → CTA stack (Join for free 56h → 6 → Login 52h) → 24 → language control 44h
 * components: Button ×2, language pill | state: default
 *
 * "Join for free" → /signup (03 Create an Account), "Login" → /login (02 Log In).
 * Sign In with Apple on either screen is wired but inert (no real entitlement call) —
 * a paid Apple Developer account is still required before it can do anything for real;
 * see package.json's expo.autolinking._disabledReason.
 *
 * tagline ("Scan smarter. Eat better." / TH) is NOT in the locked Thai glossary — kept as
 * existing v1 copy per Bom's call (2569-08-21). Flag again if the glossary gains a row for it.
 */
import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function Welcome() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top", "bottom"]}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl }}>
        <Logo size={64} primaryColor={colors.brandPrimary} accentColor={colors.accentMint} />
        <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.md }]}>Scanalyze</Text>
        <Text
          style={[
            type("body"),
            { color: colors.text2, marginTop: space.xs, marginBottom: space.xxl, textAlign: "center" },
          ]}
        >
          {t("tagline")}
        </Text>

        {/* Reskin note: "'Login' is a real 52pt text button rather than loose type" —
            variant="text" (transparent, no border/card), not "secondary". Gap is a literal
            6px in the reskin, not space.sm (8). */}
        <View style={{ alignSelf: "stretch", gap: 6 }}>
          <Button title={t("joinForFree")} variant="primary" onPress={() => router.push("/signup")} />
          <Button title={t("login")} variant="text" height={52} onPress={() => router.push("/login")} />
        </View>
      </View>

      <View style={{ alignItems: "center", paddingBottom: space.lg }}>
        <LanguageToggle />
      </View>
    </SafeAreaView>
  );
}
