/**
 * ห่อ typeFor() ให้เลือก script (latin/thai) ให้เองจากภาษาที่ใช้อยู่
 * ไม่ต้องเขียน `language === "th" ? "thai" : "latin"` ซ้ำทุกจอ
 *
 * ใช้ใน component:
 *   const type = useType();
 *   <Text style={type("title1")}>...</Text>
 *   <Text style={type("tabLabel", tabLabelActiveWeight)}>...</Text>  // active tab, weight เปลี่ยน size ไม่เปลี่ยน
 */
import { useCallback } from "react";

import { useLanguage } from "@/lib/i18n";

import { typeFor, type FontWeightToken, type TypeRole, type TypeStyle } from "./tokens";

export function useType(): (role: TypeRole, weight?: FontWeightToken) => TypeStyle {
  const { language } = useLanguage();
  const script = language === "th" ? "thai" : "latin";

  // useCallback ผูกกับ script เท่านั้น เปลี่ยนภาษาแล้วฟังก์ชันเปลี่ยนจริง ไม่ค้างค่าเก่า
  return useCallback((role: TypeRole, weight?: FontWeightToken) => typeFor(script, role, weight), [script]);
}
