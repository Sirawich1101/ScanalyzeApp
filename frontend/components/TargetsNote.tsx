import { Text, View } from "react-native";
import { useLanguage } from "@/lib/i18n";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { useType } from "@/lib/theme/useType";
import { DetailsDisclosure } from "./ui/DetailsDisclosure";

export function TargetsNote({ includeWater = false }: { includeWater?: boolean }) {
  const { t, language } = useLanguage();
  const th = language === "th";
  const { colors } = useAppearance();
  const type = useType();
  return <View>
    <Text style={[type("caption"), { color: colors.text2 }]}>{th
      ? `ค่าประมาณจากโปรไฟล์ · ${includeWater ? "ใยอาหาร/น้ำ" : "ใยอาหาร"}เป็นค่าทั่วไป`
      : `Profile estimates · ${includeWater ? "fiber/water" : "fiber"} use general guidance`}</Text>
    <DetailsDisclosure title={th ? "คำนวณอย่างไร?" : "How are targets estimated?"}>
      <Text style={[type("footnote"), { color: colors.text2 }]}>{t(includeWater ? "dailyTargetsSourceNoteGoalOverview" : "dailyTargetsSourceNoteFourMetrics")}</Text>
      <Text style={[type("footnote"), { color: colors.text2 }]}>{th ? "ใช้ข้อมูลอายุ เพศ น้ำหนัก ส่วนสูง กิจกรรม และเป้าหมายในโปรไฟล์ เป็นค่าประมาณ ไม่ใช่คำสั่งทางการแพทย์" : "Based on age, sex, weight, height, activity and your goal. These are estimates, not medical instructions."}</Text>
    </DetailsDisclosure>
  </View>;
}
