/**
 * HANDOFF §3 — EmptyState
 * SF Symbol สี text-3 + ข้อความบรรทัดเดียว + ปุ่มตัวหนังสือ 1 ปุ่ม — ใช้ในหน้า 13
 * ไม่มี state แยก (คอลัมน์ states เป็น "—" ใน HANDOFF)
 */
import type { SFSymbol } from "expo-symbols";
import { StyleSheet, Text, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Button } from "./Button";
import { Icon } from "./Icon";

export interface EmptyStateProps {
  glyph: SFSymbol;
  line: string;
  actionTitle: string;
  onPress: () => void;
}

export function EmptyState({ glyph, line, actionTitle, onPress }: EmptyStateProps) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View style={styles.container}>
      <Icon name={glyph} size={36} color={colors.text3} />
      <Text style={[type("subhead"), { color: colors.text2, textAlign: "center" }]}>{line}</Text>
      <Button title={actionTitle} variant="text" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center", gap: space.sm, padding: space.xxl },
});
