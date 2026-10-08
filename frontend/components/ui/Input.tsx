/**
 * HANDOFF §3 — Input
 * variant: text · password (ปุ่ม eye เปิด/ปิดการซ่อน) · select (chevron.down, กดแล้วเรียก onPress แทนแก้เอง) · textarea (62h)
 * state:   default · filled (มีค่าแล้ว) · focused (ring 2px brandPrimary) · error (ring แดง + footnote) · disabled (.38)
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { Icon } from "./Icon";

export type InputVariant = "text" | "password" | "select" | "textarea";

export interface InputProps extends Pick<TextInputProps, "keyboardType" | "inputMode" | "inputAccessoryViewID" | "maxLength" | "accessibilityLabel"> {
  value: string;
  placeholder?: string;
  onChangeText?: (next: string) => void;
  error?: string;
  variant?: InputVariant;
  disabled?: boolean;
  /** variant="select" ใช้ตัวนี้แทน onChangeText — ตัวอินพุตเองไม่รับพิมพ์ */
  onPress?: () => void;
}

export function Input({
  value,
  placeholder,
  onChangeText,
  error,
  variant = "text",
  disabled,
  onPress,
  keyboardType,
  inputMode,
  inputAccessoryViewID,
  maxLength,
  accessibilityLabel,
}: InputProps) {
  const { colors } = useAppearance();
  const type = useType();
  const [focused, setFocused] = useState(false);
  const [obscured, setObscured] = useState(variant === "password");

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.brandPrimary
      : colors.hairline;
  const borderWidth = error || focused ? 2 : 1;

  const box = (
    <View
      style={[
        styles.box,
        variant === "textarea" && styles.textarea,
        {
          borderColor,
          borderWidth,
          backgroundColor: colors.surface1,
          opacity: disabled ? 0.38 : 1,
        },
      ]}
    >
      {variant === "select" ? (
        <>
          <Text
            style={[type("body"), { color: value ? colors.text1 : colors.text3, flex: 1 }]}
            numberOfLines={1}
          >
            {value || placeholder}
          </Text>
          <Icon name="chevron.down" size={18} color={colors.text2} />
        </>
      ) : (
        <>
          <TextInput
            keyboardType={keyboardType}
            inputMode={inputMode}
            inputAccessoryViewID={inputAccessoryViewID}
            maxLength={maxLength}
            accessibilityLabel={accessibilityLabel ?? placeholder}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.text3}
            editable={!disabled}
            secureTextEntry={variant === "password" && obscured}
            multiline={variant === "textarea"}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[type("body"), styles.input, { color: colors.text1 }]}
          />
          {variant === "password" ? (
            <Pressable onPress={() => setObscured((v) => !v)} hitSlop={8}>
              <Icon name={obscured ? "eye" : "eye.slash"} size={18} color={colors.text2} />
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );

  return (
    <View>
      {variant === "select" ? (
        <Pressable onPress={disabled ? undefined : onPress} disabled={disabled} accessibilityRole="button">
          {box}
        </Pressable>
      ) : (
        box
      )}
      {error ? <Text style={[type("footnote"), { color: colors.danger, marginTop: space.xs }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    height: 52,
    borderRadius: radius.input,
    paddingHorizontal: space.lg,
  },
  textarea: {
    height: 62,
    alignItems: "flex-start",
    paddingVertical: space.sm,
  },
  input: {
    flex: 1,
    padding: 0,
  },
});
