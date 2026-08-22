/**
 * ระบบสลับโหมดสว่าง/มืดของแอป
 *
 * โครงเดียวกับ lib/i18n — ตามระบบเป็นค่าเริ่มต้น ผู้ใช้ override เองได้ จำค่าไว้ใน AsyncStorage
 * ต่างจากภาษาตรงที่ต้อง "ตามระบบแบบ real-time" ด้วย ไม่ใช่แค่อ่านครั้งเดียวตอนเปิดแอป
 * (ผู้ใช้สลับ Dark Mode ใน Settings ของเครื่องระหว่างเปิดแอปอยู่ต้องเห็นผลทันที ไม่ต้อง restart)
 * useColorScheme() ของ RN เป็น hook แบบ subscribe เองอยู่แล้ว จึงได้พฤติกรรมนี้มาฟรี
 * ไม่ต้องเขียน listener เอง
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";

import { colorsFor, type Appearance, type ColorTokens } from "./tokens";

/** โหมดที่ผู้ใช้เลือกไว้ — "system" แปลว่ายังไม่ได้ override ให้ตามเครื่องไปเรื่อยๆ */
export type AppearanceMode = "system" | Appearance;

const STORAGE_KEY = "scanalyze.appearance.v1";

interface AppearanceContextValue {
  /** ค่าที่ผู้ใช้ตั้งไว้จริง ("system" | "light" | "dark") — ใช้วาด segmented control ในหน้าตั้งค่า */
  mode: AppearanceMode;
  /** ค่าที่ resolve แล้ว มีแค่ "light" | "dark" เท่านั้น — ใช้เลือกสีจริง */
  appearance: Appearance;
  /** colorsFor(appearance) สำเร็จรูป กันทุกจอต้อง import colorsFor เอง */
  colors: ColorTokens;
  setMode: (mode: AppearanceMode) => void;
}

const AppearanceContext = createContext<AppearanceContextValue | undefined>(undefined);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  // useColorScheme() คืน null ได้ตอนเริ่มต้นบนบางแพลตฟอร์ม (เช่น เว็บก่อน hydrate) — ถอยไปใช้ light
  const systemScheme = useSystemColorScheme();
  const systemAppearance: Appearance = systemScheme === "dark" ? "dark" : "light";

  // ค่าเริ่มต้นคือ "light" เสมอ ไม่ใช่ "system" — ผู้ใช้ยังไม่มีทางเลือก dark mode เอง
  // (จะมาเป็นตัวเลือกในหน้าตั้งค่าทีหลัง) จนกว่าจะถึงตอนนั้น ไม่อยากให้เครื่องที่ตั้ง dark
  // ไว้อยู่แล้วดึงแอปเข้า dark mode โดยที่ผู้ใช้ไม่ได้ตั้งใจเลือก
  const [mode, setModeState] = useState<AppearanceMode>("light");

  // ดึงโหมดที่ผู้ใช้เคยเลือกไว้มาทับค่าเริ่มต้น "system"
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "system" || saved === "light" || saved === "dark") {
          setModeState(saved);
        }
      })
      .catch(() => {
        // อ่านไม่ได้ก็ใช้ system ต่อไป ไม่ใช่เรื่องที่ต้องทำให้แอปพัง
      });
  }, []);

  const setMode = useCallback((next: AppearanceMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
      console.warn("[appearance] บันทึกโหมดที่เลือกไม่สำเร็จ");
    });
  }, []);

  const appearance: Appearance = mode === "system" ? systemAppearance : mode;

  const value = useMemo<AppearanceContextValue>(
    () => ({
      mode,
      appearance,
      colors: colorsFor(appearance),
      setMode,
    }),
    [mode, appearance, setMode]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext);

  if (!context) {
    throw new Error("useAppearance ต้องอยู่ภายใต้ <AppearanceProvider> — ดู app/_layout.tsx");
  }

  return context;
}
