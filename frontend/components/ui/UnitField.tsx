/**
 * HANDOFF §3 — UnitField
 * ช่องกรอกตัวเลข + คอลัมน์หน่วยคงที่ 76pt (เช่น "kg", "cm") ใช้ในหน้า 05/08
 * state: default · focused · disabled
 */
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export interface UnitFieldProps {
  value: string;
  unit: string;
  placeholder?: string;
  onChange?: (next: string) => void;
  disabled?: boolean;
}

const UNIT_COLUMN_WIDTH = 76;
const FIELD_HEIGHT = 48;

export function UnitField({ value, unit, placeholder, onChange, disabled }: UnitFieldProps) {
  const { colors } = useAppearance();
  const type = useType();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.row, { opacity: disabled ? 0.38 : 1 }]}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.text3}
        editable={!disabled}
        keyboardType="numeric"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          type("body"),
          styles.field,
          {
            color: colors.text1,
            backgroundColor: colors.surface1,
            borderColor: focused ? colors.brandPrimary : colors.hairline,
            borderWidth: focused ? 2 : 1,
          },
        ]}
      />
      <View style={[styles.unitColumn, { backgroundColor: colors.surface2 }]}>
        <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.sm, alignItems: "stretch" },
  field: { flex: 1, height: FIELD_HEIGHT, borderRadius: radius.input, paddingHorizontal: space.lg },
  unitColumn: {
    width: UNIT_COLUMN_WIDTH,
    height: FIELD_HEIGHT,
    borderRadius: radius.input,
    alignItems: "center",
    justifyContent: "center",
  },
});
