/**
 * HANDOFF §3 — TabBar
 * 3 แท็บเท่ากัน, สูง 83 (layout.tabBarHeight), พื้นกระจก (GlassSurface surface="tabBar")
 * state: active (สี brand, น้ำหนัก 600) · inactive (text-3) · ไอคอนเด้งตอนสลับ (symbol bounce)
 *
 * decision 16 ส.ค. 2569: 3 แท็บจริง Home / Overview / Meal Log — Meal Log เป็นแท็บของตัวเอง
 * ไม่ใช่ push มาจาก Overview (ข้อความ "pushed from Overview" ใน artboard เป็นโน้ตเก่า)
 */
import { useEffect, useState } from "react";
import type { SFSymbol } from "expo-symbols";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { layout, tabLabelActiveWeight } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

import { GlassSurface } from "@/lib/theme/GlassSurface";
import { Icon } from "./Icon";

export interface TabBarItem {
  label: string;
  icon: SFSymbol;
}

export interface TabBarProps {
  tabs: [TabBarItem, TabBarItem, TabBarItem];
  active: number;
  onChange: (index: number) => void;
}

export function TabBar({ tabs, active, onChange }: TabBarProps) {
  return (
    <GlassSurface surface="tabBar" style={styles.bar}>
      {tabs.map((tab, i) => (
        <TabItem key={tab.label} tab={tab} selected={i === active} onPress={() => onChange(i)} />
      ))}
    </GlassSurface>
  );
}

function TabItem({ tab, selected, onPress }: { tab: TabBarItem; selected: boolean; onPress: () => void }) {
  const { colors } = useAppearance();
  const type = useType();
  const [bounce] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!selected) return;
    Animated.sequence([
      Animated.spring(bounce, { toValue: 1.2, useNativeDriver: true, speed: 30, bounciness: 12 }),
      Animated.spring(bounce, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
    ]).start();
  }, [selected, bounce]);

  const color = selected ? colors.brandPrimary : colors.text3;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={styles.item}
    >
      <Animated.View style={{ transform: [{ scale: selected ? bounce : 1 }] }}>
        <Icon name={tab.icon} size={24} color={color} />
      </Animated.View>
      <Text style={[type("tabLabel", selected ? tabLabelActiveWeight : undefined), { color, textAlign: "center" }]}>
        {tab.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: layout.tabBarHeight,
    flexDirection: "row",
  },
  item: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
});
