import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NavBar } from "@/components/ui/NavBar";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";

export default function Upgrade() {
  const router = useRouter();
  const { language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const th = language === "th";
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
    <NavBar variant="pushed" title="Scanalyze Beta" back={() => router.back()} />
    <View style={{ padding: 24, gap: 16 }}>
      <Text style={[type("title2"), { color: colors.text1 }]}>{th ? "รุ่นทดลองใช้งานฟรี" : "Free beta"}</Text>
      <Text style={[type("body"), { color: colors.text2 }]}>{th ? "ขณะนี้ยังไม่มีการขายแพ็กเกจหรือสมัครสมาชิก การวิเคราะห์ AI มีโควตาการใช้งาน ส่วนการวิเคราะห์เชิงลึกยังไม่เปิดให้บริการ" : "No subscriptions or purchases are offered in this beta. AI analysis is subject to usage limits. Deep-dive analysis is not available yet."}</Text>
    </View>
  </SafeAreaView>;
}
