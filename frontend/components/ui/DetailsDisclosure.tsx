import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { space } from "@/lib/theme/tokens";

/** Secondary explanations only. Safety alerts stay visible outside this control. */
export function DetailsDisclosure({ title, children }: { title?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const label = title ?? (language === "th" ? "รายละเอียด" : "Details");
  return <View>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} aria-expanded={open} onPress={() => setOpen(value => !value)} style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm }}>
      <Text style={[type("footnote", "600"), { color: colors.brandPrimary, flex: 1 }]}>{label}</Text>
      <Text style={[type("body"), { color: colors.brandPrimary }]}>{open ? "−" : "+"}</Text>
    </Pressable>
    {open ? <View style={{ gap: space.sm, paddingBottom: space.sm }}>{children}</View> : null}
  </View>;
}
