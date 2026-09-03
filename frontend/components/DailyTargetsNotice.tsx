/**
 * โชว์แทนตัวเลข Daily Targets เวลาคำนวณให้ไม่ได้ (PROMPT K.6) — ใช้ร่วมกัน 3 จอ (07 Home,
 * 08 Adjust Goals, 14 Goal Overview) ที่ทั้งหมดเรียก computeNutritionTargets() ตัวเดียวกัน
 * ผ่าน useDailyTargets และต้องเจอสองเคสนี้แบบเดียวกันเป๊ะ:
 *
 * - "incomplete": ข้อมูลโปรไฟล์ไม่ครบ (ข้าม about-you หรือยังไม่เคยเลือกเป้าหมาย) — ทางแก้จริง
 *   มีอยู่ (ไปกรอกที่โปรไฟล์) จึงมีปุ่ม CTA พาไปหน้านั้นเลย
 * - "unsupported_sex": ตอบครบทุกข้อแล้วจริง แต่ gender เป็น "other" ซึ่งสูตร Mifflin-St Jeor
 *   ไม่มีสัมประสิทธิ์รองรับ — ไม่มีทางแก้ให้เสนอจริงๆ (ไม่ใช่ความผิดของคำตอบที่ตอบมา) จึงไม่มีปุ่ม
 *   ไปโปรไฟล์ตรงนี้ — พาไปเปลี่ยนคำตอบเพื่อ "แก้" จะเท่ากับบังคับให้เลือกคำตอบที่ไม่ตรงกับตัวเองจริง
 *   เพื่อแลกกับตัวเลข ซึ่งเป็นสิ่งที่ห้ามเด็ดขาดตาม PROMPT K.6
 */
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { useLanguage } from "@/lib/i18n";
import type { NutritionTargetsResult } from "@/lib/nutritionTargets";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";

export function DailyTargetsNotice({ result }: { result: Extract<NutritionTargetsResult, { status: "incomplete" | "unsupported_sex" }> }) {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  return (
    <View style={{ alignItems: "center", gap: space.sm, padding: space.lg }}>
      <Icon name="exclamationmark.triangle" size={32} color={colors.text3} />
      <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>
        {t(result.status === "incomplete" ? "dailyTargetsIncompleteLine" : "dailyTargetsUnsupportedSexLine")}
      </Text>
      {result.status === "incomplete" ? (
        <Button title={t("goToProfile")} variant="text" onPress={() => router.push("/profile")} />
      ) : null}
    </View>
  );
}
