/**
 * ใช้ร่วมกันทุกจอที่พึ่งข้อมูลที่ต้องล็อกอิน (getMealLog/getScanHistory/postMealLog ฯลฯ) และรับ
 * 401 ("unauthorized") จาก backend ได้จริง — ก่อนหน้านี้แต่ละจอจัดการเคสนี้ไม่เหมือนกันเอง บางที่
 * (meal-log.tsx) โชว์แค่ headline เปล่าไม่มีข้อความ ไม่มีปุ่มเลย บางที่ (add-to-meal-log.tsx) โชว์
 * ข้อความ error ดิบจาก backend แต่ไม่มีทางไปล็อกอินจริง ทั้งสองแบบทำให้ผู้ใช้ติดอยู่ในสถานะที่กด
 * อะไรก็ไม่ได้ผล (retry จะ 401 ซ้ำเรื่อยๆ จนกว่าจะได้ login ใหม่จริง)
 *
 * router.push (ไม่ใช่ replace) — จอที่เรียกตัวนี้ (Home/Adjust Goals/Goal Overview/Meal Log) ล้วน
 * refetch เองอยู่แล้วตอนกลับมา focus (useFocusEffect ใน useDailyTargets.ts และ meal-log.tsx เอง)
 * ปล่อยให้ยังอยู่ใต้ Login ในสแตกแทนที่จะ replace ทับ ล็อกอินสำเร็จแล้ว login.tsx เองก็ replace ตัวเอง
 * ด้วยปลายทางจริงอยู่แล้ว ไม่ต้องมาคิดเรื่อง back-stack ซ้อนกันที่นี่
 */
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";

export function SessionExpiredNotice({ titleKey }: { titleKey?: TranslationKey }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  return (
    <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
      <Icon name="lock" size={32} color={colors.text3} />
      <Text style={[type("headline"), { color: colors.text1, textAlign: "center" }]}>
        {t(titleKey ?? "sessionExpiredTitle")}
      </Text>
      <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{t("sessionExpiredBody")}</Text>
      <Button title={t("logIn")} variant="primary" onPress={() => router.push("/login")} />
    </View>
  );
}
