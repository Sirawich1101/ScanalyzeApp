/**
 * New export, screen 17 — Upgrade / Paywall v2
 * X close → hero → "Your current plan" Free card (muted, dash bullets) → Premium card
 * (4 benefits → Monthly/Yearly toggle → price) → primary CTA → Restore Purchase → footnote
 *
 * No earlier "toggle-only" version of this screen exists anywhere in the codebase (grepped
 * for monthly/yearly/premium/paywall — no hits before this file) despite the prompt's
 * "reuse... exactly as already built in the earlier toggle-only version" framing; built
 * fresh from the artboards instead, including the Monthly/Yearly toggle geometry (14/11
 * radius, E1 shadow on the active segment) which doesn't match the shared `Segmented`
 * component's 44pt pill capsule closely enough to reuse.
 *
 * Real payment/subscription processing is out of scope (no IAP wiring exists anywhere in
 * this app) — the primary CTA and Restore Purchase both resolve to a "not available yet"
 * state rather than doing nothing, per the same convention as Settings' placeholder rows.
 *
 * Three entry points wired here: Home's Upgrade pill (previously had no onPress at all),
 * Settings' Deep Dive row, and a normal pushed route with an X that calls router.back() —
 * same convention as login.tsx/signup.tsx's close button, so it dismisses to whichever
 * screen opened it.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

type Plan = "monthly" | "yearly";

const BENEFITS: { icon: Parameters<typeof Icon>[0]["name"]; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  { icon: "viewfinder", titleKey: "benefit1Title", bodyKey: "benefit1Body" },
  { icon: "i-flask", titleKey: "benefit2Title", bodyKey: "benefit2Body" },
  { icon: "bell", titleKey: "benefit3Title", bodyKey: "benefit3Body" },
  { icon: "target", titleKey: "benefit4Title", bodyKey: "benefit4Body" },
];

export default function Upgrade() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [plan, setPlan] = useState<Plan>("yearly");

  function notAvailableYet() {
    Alert.alert(t("notAvailableYet"));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <TopFadeGradient height={360} color={colors.brandSurface} />

      <Pressable
        onPress={() => router.back()}
        hitSlop={4}
        style={{ position: "absolute", top: insets.top + 8, left: 14, width: 44, height: 44, alignItems: "center", justifyContent: "center", zIndex: 5 }}
      >
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
          <Icon name="xmark" size={16} color={colors.text1} />
        </View>
      </Pressable>

      <View style={{ flex: 1, marginTop: insets.top + 59 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }} showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: "center" }}>
            <View style={{ marginBottom: 10 }}>
              <Logo size={34} primaryColor={colors.brandPrimary} accentColor={colors.accentMint} />
            </View>
            <Text style={[type("title1"), { color: colors.text1, textAlign: "center" }]}>{t("paywallHeadline")}</Text>
          </View>

          <Text style={[type("caption", "600"), { color: colors.text3, textAlign: "center", marginTop: space.lg, marginBottom: space.sm }]}>
            {t("currentPlanLabel")}
          </Text>
          <View style={{ backgroundColor: colors.surface2, borderRadius: radius.card, padding: space.lg, borderWidth: 1, borderColor: colors.hairline }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: space.sm }}>
              <Text style={[type("headline"), { color: colors.text1 }]}>{t("free")}</Text>
              <Text style={[type("subhead", "600"), { color: colors.text2 }]}>{t("freePriceLabel")}</Text>
            </View>
            <View style={{ gap: 5 }}>
              <FreeBullet text={t("freeBullet1")} />
              <FreeBullet text={t("freeBullet2")} />
            </View>
          </View>

          <View
            style={[
              { backgroundColor: colors.surface1, borderRadius: 24, borderWidth: 1.5, borderColor: colors.brandPrimary, padding: space.lg, marginTop: 14 },
              elevation.E1.rn,
            ]}
          >
            <Text style={[type("caption", "700"), { color: colors.brandPrimary, marginBottom: space.md }]}>{t("premiumLabel")}</Text>
            <View style={{ gap: 13 }}>
              {BENEFITS.map((b) => (
                <View key={b.titleKey} style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
                  <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: colors.brandSurface, alignItems: "center", justifyContent: "center" }}>
                    <Icon name={b.icon} size={20} color={colors.brandPrimary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{t(b.titleKey)}</Text>
                    <Text style={[type("footnote"), { color: colors.text2 }]}>{t(b.bodyKey)}</Text>
                  </View>
                </View>
              ))}
            </View>

            <PlanToggle plan={plan} onChange={setPlan} />

            <View style={{ backgroundColor: colors.brandSurface, borderRadius: 14, padding: 12, marginTop: 10, alignItems: "center" }}>
              <Text style={[type("headline"), { color: colors.text1 }]}>
                {plan === "yearly" ? t("yearlyPriceValue") : t("monthlyPriceValue")}
                <Text style={[type("subhead"), { color: colors.text2 }]}>{plan === "yearly" ? t("perYear") : t("perMonth")}</Text>
              </Text>
              {plan === "yearly" ? (
                <Text style={[type("footnote"), { color: colors.text2, marginTop: 2 }]}>{t("yearlySavings")}</Text>
              ) : null}
            </View>
          </View>
        </ScrollView>

        <View style={{ paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, space.lg) }}>
          <View style={{ marginTop: 14 }}>
            <Button title={plan === "yearly" ? t("chooseYearly") : t("chooseMonthly")} variant="primary" onPress={notAvailableYet} />
          </View>
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <Button title={t("restorePurchase")} variant="text" height={36} onPress={notAvailableYet} />
          </View>
          <Text style={[type("caption"), { color: colors.text3, textAlign: "center" }]}>{t("cancelAnytimeFootnote")}</Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Reskin: `linear-gradient(to bottom, var(--b100), var(--canvas))` over the top 360px.
 * No gradient primitive (expo-linear-gradient isn't installed), same class of workaround
 * as ScannerChrome's GradientScrim — but that one fades a fixed dark rgba's alpha, while
 * this fades an actual color toward the screen's own canvas background. Since the screen
 * is already painted `colors.canvas`, overlaying `color` at ramping *opacity* (rather than
 * trying to interpolate between two arbitrary CSS color strings by hand) reproduces the
 * same visual result without a color-math library.
 */
function TopFadeGradient({ height, color }: { height: number; color: string }) {
  const BANDS = 24;
  const bandHeight = height / BANDS;

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, height }} pointerEvents="none">
      {Array.from({ length: BANDS }).map((_, i) => {
        const t = (i + 0.5) / BANDS;
        const alpha = Math.max(0, 1 - t);
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              top: i * bandHeight,
              left: 0,
              right: 0,
              height: bandHeight + 1,
              backgroundColor: color,
              opacity: alpha,
            }}
          />
        );
      })}
    </View>
  );
}

function FreeBullet({ text }: { text: string }) {
  const { colors } = useAppearance();
  const type = useType();
  return (
    <View style={{ flexDirection: "row", gap: space.sm }}>
      <Text style={[type("subhead", "600"), { color: colors.text3 }]}>–</Text>
      <Text style={[type("subhead"), { color: colors.text2, flex: 1 }]}>{text}</Text>
    </View>
  );
}

/**
 * Not the shared `Segmented` — that's a 44pt radius.pill capsule with a crown-icon badge
 * slot. This toggle is 14/11 radius with an overhanging "Best Value" text badge only when
 * Yearly is selected (confirmed against both toggle-state artboards: the Monthly-selected
 * artboard has no badge markup at all, not just a hidden one).
 */
function PlanToggle({ plan, onChange }: { plan: Plan; onChange: (plan: Plan) => void }) {
  const { colors } = useAppearance();
  const { t } = useLanguage();
  const type = useType();

  return (
    <View style={{ flexDirection: "row", gap: 3, backgroundColor: colors.surface2, borderRadius: 14, padding: 3, marginTop: space.lg }}>
      <View style={{ flex: 1 }}>
        <ToggleOption label={t("monthlyLabel")} active={plan === "monthly"} onPress={() => onChange("monthly")} />
      </View>
      <View style={{ flex: 1 }}>
        <ToggleOption label={t("yearlyLabel")} active={plan === "yearly"} onPress={() => onChange("yearly")} />
        {plan === "yearly" ? (
          <View
            style={{
              position: "absolute",
              top: -9,
              right: 8,
              backgroundColor: colors.brandPrimary,
              paddingHorizontal: 6,
              paddingVertical: 3,
              borderRadius: 6,
            }}
          >
            <Text style={[type("caption", "600"), { color: colors.onBrand, fontSize: 10, lineHeight: 12 }]}>{t("bestValueBadge")}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function ToggleOption({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Pressable
      onPress={onPress}
      style={[
        { paddingVertical: 9, borderRadius: 11, alignItems: "center" },
        active && { backgroundColor: colors.surface1 },
        active && elevation.E1.rn,
      ]}
    >
      <Text style={[type("subhead", active ? "600" : "400"), { color: active ? colors.text1 : colors.text2 }]}>{label}</Text>
    </Pressable>
  );
}
