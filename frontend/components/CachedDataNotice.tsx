import { Pressable, Text, View } from "react-native";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

/** Never present a cached nutrition total as a newly synchronized result. */
export function CachedDataNotice({ refreshing, error, savedAt, retry }: {
  refreshing: boolean; error: boolean; savedAt: number | null; retry: () => void;
}) {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  if (!refreshing && !error) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ paddingVertical: space.sm, gap: space.xs }}>
      <Text style={[type("caption"), { color: colors.text2 }]}>
        {t(refreshing ? "dataSyncUpdating" : savedAt ? "dataSyncSaved" : "dataSyncUnavailable")}
      </Text>
      {savedAt ? <Text style={[type("caption"), { color: colors.text3 }]}>
        {t("dataSyncLastUpdated")} {new Date(savedAt).toLocaleString(language === "th" ? "th-TH" : "en-GB")}
      </Text> : null}
      {error && !refreshing ? <Pressable onPress={retry} hitSlop={8}>
        <Text style={[type("caption", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
      </Pressable> : null}
    </View>
  );
}
