import { Text, View } from "react-native";
import { summaryCopy, type SummaryRatings } from "@/lib/productGuidance";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { space } from "@/lib/theme/tokens";
import { Card } from "./ui/Card";
import { DetailsDisclosure } from "./ui/DetailsDisclosure";

export function ProductSummary({ scores, loading = false }: { scores?: SummaryRatings; loading?: boolean }) {
  const { language } = useLanguage(); const th = language === "th";
  const { colors } = useAppearance(); const type = useType();
  const copy = summaryCopy(scores, th);
  return <Card variant="brand">
    <View style={{ gap: space.sm }}>
      <Text style={[type("caption", "600"), { color: colors.brandPrimary }]}>{th ? "สรุป" : "AT A GLANCE"}</Text>
      {loading ? <Text style={[type("body"), { color: colors.text2 }]}>{th ? "กำลังอ่านคะแนนสินค้า…" : "Reading this product’s ratings…"}</Text>
        : copy.lines.length ? copy.lines.map(line => <Text key={line.key} style={[type("body", "600"), { color: colors.text1 }]}>{line.text}</Text>)
          : <Text style={[type("body"), { color: colors.text2 }]}>{copy.empty}</Text>}
      {!loading && copy.lines.length ? <DetailsDisclosure title={th ? "คะแนนหมายถึงอะไร?" : "What do the ratings mean?"}>
        {copy.nutrition ? <Text style={[type("footnote"), { color: colors.text2 }]}>{copy.nutrition}</Text> : null}
        {copy.processing ? <Text style={[type("footnote", "600"), { color: colors.text1 }]}>{copy.processing}</Text> : null}
        {copy.environment ? <Text style={[type("footnote"), { color: colors.text2 }]}>{copy.environment}</Text> : null}
        {copy.balance ? <Text style={[type("footnote"), { color: colors.text1, borderTopWidth: 1, borderTopColor: colors.brandBorder, paddingTop: space.sm }]}>{copy.balance}</Text> : null}
      </DetailsDisclosure> : null}
    </View>
  </Card>;
}
