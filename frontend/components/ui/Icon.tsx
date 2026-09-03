/**
 * ไอคอนของ design system — ใช้ SF Symbols จริงบน iOS ตามที่ HANDOFF กำหนด
 * ส่วน Android/เว็บ SymbolView ตัวเดียวกันเรนเดอร์ Material Symbols ของ Google ให้ได้เอง
 * ถ้าใส่ mapping ไว้ (ฟอนต์ไอคอนถูก bundle มากับแพ็กเกจ expo-symbols เอง โหลดจากในเครื่อง
 * ไม่ใช่ยิงเน็ต — เช็คซอร์สของแพ็กเกจแล้ว) ไม่ต้องพึ่งไลบรารีไอคอนตัวที่สองเลย
 *
 * ⚠️ mapping ด้านล่างครอบคลุมเฉพาะไอคอนที่ 17 component ใน Phase นี้ใช้เองจริงๆ
 * ไม่ใช่ทั้ง 35 ตัวใน docs/design/HANDOFF.md หัวข้อ 6 — ที่เหลือเป็นของแต่ละหน้าจอ
 * ซึ่งยังไม่ได้สร้างใน Phase นี้ เพิ่ม mapping ตอนต่อหน้าจอจริงได้เลย ไม่ต้องรอ
 *
 * ชื่อ AndroidSymbol ทุกตัวเช็คกับ symbols.json ของแพ็กเกจแล้วว่ามีอยู่จริง
 * (Material Symbols ไม่มีไอคอนตรงกับ SF Symbols ทุกตัว บางตัวเป็นตัวใกล้เคียงที่สุดเท่าที่หาได้
 * ทำเครื่องหมายไว้ด้วยคอมเมนต์ตรงจุดที่ไม่ตรงเป๊ะ)
 */
import { SymbolView, type AndroidSymbol, type SFSymbol, type SymbolType } from "expo-symbols";
import { View } from "react-native";

import { CustomIcon, type CustomIconName } from "./CustomIcon";

const ANDROID_ICON: Partial<Record<SFSymbol, AndroidSymbol>> = {
  "chevron.left": "chevron_left",
  "chevron.right": "chevron_right",
  "chevron.down": "expand_more",
  xmark: "close",
  checkmark: "check",
  plus: "add",
  minus: "remove",
  house: "home",
  "chart.bar": "bar_chart",
  calendar: "calendar_month",
  viewfinder: "crop_free", // ไม่มีตัวตรง ใช้ตัวใกล้เคียงที่สุด
  bolt: "bolt",
  "bolt.slash": "flash_off",
  photo: "photo_library",
  camera: "photo_camera",
  "arrow.triangle.2.circlepath": "cameraswitch",
  tray: "inbox",
  crown: "workspace_premium", // Material ไม่มี crown ใช้แนวคิด "พรีเมียม" แทน
  heart: "favorite",
  magnifyingglass: "search",
  "square.grid.3x3": "grid_view",
  eye: "visibility",
  "eye.slash": "visibility_off",
  // เพิ่มตอนสร้างจอ 04 Health Goal — ตาม HANDOFF §6
  target: "target",
  dumbbell: "fitness_center", // ไม่มีตัวตรง ใช้สัญลักษณ์ฟิตเนสแทน
  moon: "bedtime",
  "cross.case": "medical_services",
  // applelogo (จอ 02/03): ไม่มี mapping ตั้งใจ — Material Symbols ไม่มีโลโก้ Apple ให้ใช้
  // (เป็นเครื่องหมายการค้า) ปล่อยให้ fallback กรอบประ่ตามพฤติกรรมเดิมของไฟล์นี้
  // เพิ่มตอนสร้างจอ 06 Health Concerns
  shield: "shield",
  cube: "widgets", // ไม่มีตัวตรง ใช้สัญลักษณ์กล่อง/บล็อกแทน
  gauge: "speed",
  "exclamationmark.triangle": "warning",
  // เพิ่มตอนสร้างจอ 15/16/19 — 5 ไอคอนใหม่ที่ reskin export เพิ่มมา (gear/bell/doc/pencil/mail)
  gearshape: "settings",
  bell: "notifications",
  "doc.text": "description",
  pencil: "edit",
  envelope: "mail",
  // เพิ่มตอนเติมไอคอนแถว "Change Password" ในจอ 16 Profile — Material มีตัวตรง
  lock: "lock",
  // เพิ่มตอนสร้างจอ 12/13 Meal Log — ตาม HANDOFF §6
  "cup.and.saucer": "local_cafe", // Breakfast — ไม่มีตัวตรง ใช้ถ้วยกาแฟแทน
  "sun.max": "light_mode", // Lunch
  clock: "schedule", // Material ไม่มีชื่อ "clock" ตรงๆ — schedule คือหน้าปัดนาฬิกาแบบเดียวกัน
  "checkmark.circle": "check_circle",
  // เพิ่มตอนเติมแถว Gender ในจอ 16 Profile (K.6) — Material มีตัวตรง
  person: "person",
  // เพิ่มตอนสร้างจอ 14 Goal Overview (K.6) — Daily Targets 6 tiles ต้องมีไอคอนต่อค่า
  flame: "local_fire_department", // Calories
  drop: "water_drop", // Fat
  "drop.fill": "water_drop", // Water — Material ไม่แยก filled/outline เหมือน SF ใช้ตัวเดียวกัน
  leaf: "eco", // Fiber — ไม่มีตัวตรง ใช้สัญลักษณ์ธรรมชาติ/eco แทน
};

export interface IconProps {
  /** SF Symbol name, or one of HANDOFF §6's 4 custom vectors ("not in SF Symbols 6") */
  name: SFSymbol | CustomIconName;
  size?: number;
  color: string;
  /** HANDOFF §6: ตั้งใจให้เป็น hierarchical ไม่ใช่ monochrome ที่เป็นค่า default ของแพ็กเกจ */
  type?: SymbolType;
}

const CUSTOM_ICON_NAMES = ["i-wheat", "i-frown", "i-apple", "i-flask"] as const satisfies readonly CustomIconName[];

function isCustomIconName(name: SFSymbol | CustomIconName): name is CustomIconName {
  return (CUSTOM_ICON_NAMES as readonly string[]).includes(name);
}

export function Icon({ name, size = 24, color, type = "hierarchical" }: IconProps) {
  if (isCustomIconName(name)) {
    return <CustomIcon name={name} size={size} color={color} />;
  }

  const android = ANDROID_ICON[name];

  return (
    <SymbolView
      name={android ? { ios: name, android, web: android } : name}
      size={size}
      tintColor={color}
      type={type}
      weight="regular"
      // ไม่มี mapping เลยสำหรับแพลตฟอร์มนี้ (เช่น iOS-only symbol บน Android) —
      // โชว์กรอบสี่เหลี่ยมจางๆ ให้เห็นชัดว่าไอคอนหาย ดีกว่าไม่มีอะไรขึ้นเลยแบบเงียบๆ
      fallback={
        <View
          style={{
            width: size,
            height: size,
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: color,
            opacity: 0.4,
          }}
        />
      }
    />
  );
}
