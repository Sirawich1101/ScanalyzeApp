/**
 * HANDOFF §3 — UnitField
 * ช่องกรอกตัวเลข + คอลัมน์หน่วยคงที่ 76pt (เช่น "kg", "cm") ใช้ในหน้า 05/08
 * state: default · focused · disabled
 *
 * HANDOFF's own prop signature is `value, unit, units[], onChange` — the 76pt column is a
 * real unit picker (kg/lbs, cm/ft-in), not a static suffix, matching the reskin's chevron-down
 * on every UnitField instance. Pass `units`+`onUnitChange` to enable it; omit them (screen 08's
 * fixed kcal/g fields) and the column stays a plain static label as before.
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";
import { ListRow } from "./ListRow";
import { Sheet } from "./Sheet";

export interface UnitFieldProps {
  value: string;
  unit: string;
  /** Available units for the picker — 2+ entries makes the unit column tappable. */
  units?: string[];
  onUnitChange?: (unit: string) => void;
  placeholder?: string;
  onChange?: (next: string) => void;
  disabled?: boolean;
}

const UNIT_COLUMN_WIDTH = 76;
const FIELD_HEIGHT = 48;

export function UnitField({ value, unit, units, onUnitChange, placeholder, onChange, disabled }: UnitFieldProps) {
  const { colors } = useAppearance();
  const type = useType();
  const [focused, setFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const switchable = !disabled && !!units && units.length > 1 && !!onUnitChange;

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
      <Pressable
        disabled={!switchable}
        onPress={() => setPickerOpen(true)}
        accessibilityRole={switchable ? "button" : undefined}
        style={[
          styles.unitColumn,
          { backgroundColor: colors.surface2 },
          switchable ? styles.unitColumnSwitchable : styles.unitColumnStatic,
        ]}
      >
        <Text style={[type("subhead", "600"), { color: colors.text1 }]}>{unit}</Text>
        {switchable ? <Icon name="chevron.down" size={16} color={colors.text3} /> : null}
      </Pressable>

      {switchable ? (
        <Sheet visible={pickerOpen} onDismiss={() => setPickerOpen(false)}>
          {units!.map((u) => (
            <ListRow
              key={u}
              title={u}
              onPress={() => {
                onUnitChange!(u);
                setPickerOpen(false);
              }}
              trailing={u === unit ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined}
            />
          ))}
        </Sheet>
      ) : null}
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
    flexDirection: "row",
    alignItems: "center",
  },
  unitColumnStatic: { justifyContent: "center" },
  unitColumnSwitchable: { justifyContent: "space-between", paddingLeft: 12, paddingRight: 10 },
});
