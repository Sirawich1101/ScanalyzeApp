/**
 * HANDOFF §4 screens 02/03 — the outlined-secondary auth button shared by Log In and
 * Create an Account (Google ×2, Facebook ×1, Apple ×2 across the two screens).
 * Reskin note: "the three provider buttons become one outlined secondary at 52pt with
 * the mark in a fixed 22pt slot, so all three labels align" — Google/Facebook get a
 * 22×22 circle mark, Apple's bare SF Symbol sits centred in the same 22×22 slot instead.
 */
import { Pressable, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space, withAlpha } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./ui/Icon";

export type Provider = "google" | "facebook" | "apple";

export interface ProviderButtonProps {
  provider: Provider;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}

export function ProviderButton({ provider, label, onPress, disabled = false }: ProviderButtonProps) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        width: "100%",
        height: 52,
        borderRadius: radius.button,
        borderWidth: 1,
        borderColor: withAlpha(colors.brandPrimary, 0.45),
        backgroundColor: colors.surface1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: space.sm,
        opacity: disabled ? 0.5 : pressed ? 0.92 : 1,
        transform: [{ scale: pressed && !disabled ? 0.97 : 1 }],
      })}
    >
      <View style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}>
        <ProviderMark provider={provider} textColor={colors.text1} />
      </View>
      <Text style={[type("headline"), { color: colors.brandPrimary }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function ProviderMark({ provider, textColor }: { provider: Provider; textColor: string }) {
  if (provider === "google") {
    return (
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: "#FFFFFF",
          borderWidth: 1,
          borderColor: "rgba(0,0,0,0.10)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontFamily: "System", fontWeight: "700", fontSize: 14, color: "#4285F4" }}>G</Text>
      </View>
    );
  }
  if (provider === "facebook") {
    return (
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: "#1877F2",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontFamily: "System", fontWeight: "700", fontSize: 15, color: "#fff" }}>f</Text>
      </View>
    );
  }
  // Apple: no Material Symbols equivalent exists for the brand mark — falls back to
  // Icon.tsx's dashed-box placeholder on Android, same convention as its other unmapped icons.
  return <Icon name="applelogo" size={20} color={textColor} />;
}
