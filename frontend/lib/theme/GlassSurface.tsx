/**
 * ตัวห่อ "พื้นผิวกระจก" ข้ามแพลตฟอร์ม — decision จากทีม (16 ส.ค. 2569):
 * Liquid Glass จริงมีแค่ iOS 26+ เท่านั้น แพลตฟอร์มอื่นต้องได้ fallback ที่เป็นกระจก/เบลอจริง
 * ไม่ใช่ View เปล่าที่มองไม่เห็นอะไรเลย — เป็น platform branch ในตัว component เดียว
 * ไม่ใช่การออกแบบใหม่ (layout/เนื้อหาเหมือนกันทุกแพลตฟอร์ม)
 *
 * ทางแยก 3 ทาง:
 *   iOS 26+         → GlassView จริงจาก expo-glass-effect
 *   Android / iOS<26 → BlurView จาก expo-blur (เบลอจริง ไม่ใช่แค่ View โปร่งแสง —
 *                      ต้องระบุ blurMethod เอง เพราะ default ของ expo-blur บน Android
 *                      คือ View โปร่งแสงเฉยๆ ไม่เบลอ)
 *   Web             → View + backdrop-filter ตามตัวเลขที่ theme.ts กำหนดไว้ (material.web)
 *
 * ⚠️ isGlassEffectAPIAvailable() เช็คทั้ง "เครื่องรองรับไหม" และ "API ใช้ได้จริงไหม"
 * (บาง iOS 26 beta มี component แต่ API ยัง crash — ดู comment ในแพ็กเกจเอง)
 * เป็นฟังก์ชันที่ผู้ผลิตแพ็กเกจแนะนำให้เช็คก่อนใช้ GlassView ตรงๆ
 * บนแพลตฟอร์มอื่นนอก iOS ฟังก์ชันนี้คืน false เสมอ (stub ของแพ็กเกจเอง) เรียกได้ตรงๆ
 * ไม่ต้องเช็ค Platform.OS ก่อนเอง
 */
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import type { ReactNode } from "react";
import { Platform, View, type ViewProps, type ViewStyle } from "react-native";

import { useAppearance } from "./AppearanceProvider";
import { material, type ColorTokens, type GlassSurface as GlassSurfaceKey } from "./tokens";

interface Props extends ViewProps {
  /** คีย์ตรงกับ material.surfaces ใน theme.ts — กำหนด glassEffectStyle/tintColor/isInteractive ให้เอง */
  surface: GlassSurfaceKey;
  children?: ReactNode;
}

/** tintColor ใน theme.ts บางตัวเป็นชื่อ token ("glass", "brandPrimary") บางตัวเป็น rgba ดิบ ต้องแยกแยะเอง */
function resolveTint(tintColor: string, colors: ColorTokens): string {
  return tintColor in colors ? colors[tintColor as keyof ColorTokens] : tintColor;
}

/**
 * สีทึบ 100% ไม่มีอะไรให้ backdrop-filter เบลอเลย (ไม่มีอะไรข้างหลังจะโปร่งให้เห็น)
 * เจอจริงตอนทดสอบ: ใส่ backdropFilter คู่กับพื้นทึบ (เช่น brandPrimary ของปุ่ม ScanAction)
 * ทำให้ element หายไปทั้งก้อนบน Chrome/RNW (browser rendering bug จริง ไม่ใช่แค่เสียเวลาเปล่าๆ)
 * เลยต้องข้าม backdropFilter ไปเลยเมื่อสีทึบ ไม่ใช่แค่เรื่อง optimization
 */
function isOpaque(color: string): boolean {
  const hexMatch = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color);
  if (hexMatch) return !hexMatch[2] || hexMatch[2].toLowerCase() === "ff";

  // rgba(...) มี 4 ค่า (ตัวสุดท้ายคือ alpha) — rgb(...) มีแค่ 3 ค่า ทึบเสมอไม่มี alpha ให้เช็ค
  // แยก 2 pattern ตรงๆ กันจับผิดกลุ่ม (เคยพลาด: regex เดียวจับ "b" ของ rgb(r,g,b) เป็น alpha ไปเฉยๆ)
  const rgbaMatch = /^rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)$/i.exec(color);
  if (rgbaMatch) return parseFloat(rgbaMatch[1]) >= 1;
  if (/^rgb\(/i.test(color)) return true;

  return true; // จำแนกไม่ได้ ให้ถือว่าทึบไว้ก่อน (ปลอดภัยกว่า — จะข้าม backdropFilter แทนที่จะเสี่ยงให้หาย)
}

export function GlassSurface({ surface, style, children, ...rest }: Props) {
  const { appearance, colors } = useAppearance();
  const config = material.surfaces[surface];
  const tintColor = resolveTint(config.tintColor, colors);

  if (Platform.OS === "ios" && isGlassEffectAPIAvailable()) {
    return (
      <GlassView
        glassEffectStyle={config.glassEffectStyle}
        isInteractive={config.isInteractive}
        tintColor={tintColor}
        // ให้กระจกตามโหมดที่ผู้ใช้ override เอง ไม่ใช่ตามระบบเฉยๆ
        // ไม่งั้นถ้าผู้ใช้สลับเป็น dark เองทั้งที่เครื่องเป็น light กระจกจะสว่างขัดกับแอปทั้งหน้า
        colorScheme={appearance}
        style={style}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }

  if (Platform.OS === "web") {
    const webStyle: ViewStyle = {
      backgroundColor: tintColor,
      // backdropFilter ไม่อยู่ใน ViewStyle ของ RN (เป็นของ CSS/DOM) แต่ React Native Web
      // forward ค่านี้ต่อให้ CSS จริงได้ — cast เฉพาะจุดนี้จุดเดียว
      //
      // ⚠️ ใส่เฉพาะตอนพื้นหลังไม่ทึบ 100% เท่านั้น — พื้นทึบไม่มีอะไรให้เบลอเห็นอยู่แล้ว
      // และเจอบั๊กจริงตอนทดสอบ: ใส่คู่กับพื้นทึบ (เช่น ScanAction ที่ใช้ brandPrimary)
      // ทำให้ทั้ง element หายไปเลยบน Chrome ไม่ใช่แค่เบลอไม่มีผล
      ...(isOpaque(tintColor)
        ? {}
        : { backdropFilter: `blur(${material.web.backdropBlur}px) saturate(${material.web.backdropSaturate})` }),
    } as ViewStyle;

    return (
      <View style={[webStyle, style]} {...rest}>
        {children}
      </View>
    );
  }

  // Android หรือ iOS ที่ยังไม่ถึง 26 — เบลอจริงผ่าน expo-blur
  return (
    <BlurView
      intensity={config.glassEffectStyle === "clear" ? 25 : 55}
      tint={appearance}
      // ค่า default ของ expo-blur บน Android คือ View โปร่งแสงเฉยๆ ไม่เบลอเลย
      // ต้องระบุ blurMethod ตรงๆ ถึงจะได้เบลอจริง (SDK 31+ ใช้ตัวใหม่ ต่ำกว่านั้น lib เองถอยไปที่ 'none' ให้)
      blurMethod={Platform.OS === "android" ? "dimezisBlurViewSdk31Plus" : undefined}
      style={[{ backgroundColor: tintColor }, style]}
      {...rest}
    >
      {children}
    </BlurView>
  );
}
