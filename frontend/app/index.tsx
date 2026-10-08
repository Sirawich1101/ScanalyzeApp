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
 * No tagline: re-checked against the reskin directly (artboard 02, screen 01) and it has
 * none — logo lockup straight into the CTA stack. An earlier pass kept v1's tagline copy
 * as a deliberate exception; that call is reversed now that side-by-side comparison against
 * the actual mockup confirmed it doesn't belong (2569-08-22).
 *
 * Session bootstrap (PROMPT J.5): the cold-start check for an existing session lives in
 * app/_layout.tsx, gating the splash screen alongside font loading — by the time this
 * screen is ever visible, _layout has already redirected a logged-in user to /home
 * before hiding the splash, so this screen itself needs no auth logic of its own.
 */
import { useRouter } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageToggle } from "@/components/LanguageToggle";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { guidancePreviewEnabled } from "@/lib/productGuidance";
import { space } from "@/lib/theme/tokens";

export default function Welcome() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top", "bottom"]}>
      {/* reskin: outer column is justify-content:space-between with only the logo block as
          flex:1 — it alone grows/centers within the leftover space, while the CTA stack and
          language pill sit as fixed-size siblings pinned to the bottom (CTA stack's own
          padding-bottom:24 is the gap above the pill). Centering all three as one group (the
          previous implementation) shifts the buttons up off their spec'd position. */}
      <View style={{ flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.xl }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Logo
            size={96}
            primaryColor={colors.brandPrimary}
            accentColor={colors.accentMint}
            wordmark={{ fontSize: 46, letterSpacing: -1.4, marginLeft: -6, gap: 2 }}
          />
        </View>

        {/* Reskin note: "'Login' is a real 52pt text button rather than loose type" —
            variant="text" (transparent, no border/card), not "secondary". Gap is a literal
            6px in the reskin, not space.sm (8). paddingBottom:24 is the reskin's own gap
            between Login and the language pill below. */}
        <View style={{ alignSelf: "stretch", gap: 6, paddingBottom: 24 }}>
          <Button title={t("joinForFree")} variant="primary" onPress={() => router.push("/signup")} />
          <Button title={t("login")} variant="text" height={52} onPress={() => router.push("/login")} />
          {guidancePreviewEnabled ? <Button title="Try product guidance · Local preview" variant="secondary" onPress={() => router.push("/guidance-preview")} /> : null}
        </View>

        <LanguageToggle />
      </View>
    </SafeAreaView>
  );
}
