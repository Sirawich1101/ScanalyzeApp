/**
 * HANDOFF §4 screens 02/03 — floating modal-dismiss button: 44×44 tap target,
 * a 34×34 brandPrimary-filled circle with a 16pt onBrand xmark centred inside.
 * Distinct from NavBar's plain-icon "modal" close (no fill) — shared only between
 * these two auth screens, which both render it the same way.
 */
import { Pressable, View } from "react-native";

import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";

import { Icon } from "./ui/Icon";

export function CloseButton({ onPress }: { onPress: () => void }) {
  const { colors } = useAppearance();
  const { t } = useLanguage();

  return (
    <Pressable
      onPress={onPress}
      hitSlop={5}
      accessibilityRole="button"
      accessibilityLabel={t("close")}
      style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: colors.brandPrimary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="xmark" size={16} color={colors.onBrand} type="monochrome" />
      </View>
    </Pressable>
  );
}
