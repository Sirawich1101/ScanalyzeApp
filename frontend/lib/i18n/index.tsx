/**
 * ระบบเปลี่ยนภาษาของแอป
 *
 * ทำไมเขียนเองแทนใช้ i18n-js / react-i18next:
 * มีข้อความ ~60 จุดและ 2 ภาษา ไลบรารีพวกนั้นให้ความสามารถที่ยังไม่ได้ใช้
 * (pluralization, namespace, lazy loading) แลกกับ dependency เพิ่ม
 * ไฟล์นี้ ~70 บรรทัดและอ่านจบได้ในครั้งเดียว
 *
 * วิธีใช้ในหน้าจอ:
 *   const { t, language, setLanguage } = useLanguage();
 *   <Text>{t("joinForFree")}</Text>
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { translations, type TranslationKey } from "./translations";

export type Language = "en" | "th";

const STORAGE_KEY = "scanalyze.language.v1";

/**
 * ภาษาที่ควรใช้ตอนเปิดแอปครั้งแรก — อ่านจากภาษาเครื่อง
 * getLocales() ทำงานแบบ synchronous จึงใช้เป็นค่าตั้งต้นได้เลย
 * ไม่ต้องรอ ไม่มีจอว่างระหว่างโหลด
 */
function deviceLanguage(): Language {
  try {
    return getLocales()[0]?.languageCode === "th" ? "th" : "en";
  } catch {
    // อ่านไม่ได้ (เช่นตอน prerender ฝั่งเว็บ) — ถอยไปใช้อังกฤษ
    return "en";
  }
}

interface LanguageContextValue {
  language: Language;
  /** แปลข้อความตาม key — ดูรายการทั้งหมดใน translations.ts */
  t: (key: TranslationKey) => string;
  setLanguage: (next: Language) => void;
  /** สลับไป-มาระหว่างไทยกับอังกฤษ */
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(deviceLanguage);

  // ดึงภาษาที่ผู้ใช้เคยเลือกไว้มาทับค่าตั้งต้น
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "en" || saved === "th") setLanguageState(saved);
      })
      .catch(() => {
        // อ่านไม่ได้ก็ใช้ภาษาเครื่องต่อไป ไม่ใช่เรื่องที่ต้องทำให้แอปพัง
      });
  }, []);

  const setLanguage = useCallback((next: Language) => {
    // เปลี่ยนหน้าจอทันที ไม่รอเขียน storage เสร็จ
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
      console.warn("[i18n] บันทึกภาษาที่เลือกไม่สำเร็จ");
    });
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      t: (key) => translations[language][key],
      setLanguage,
      toggleLanguage: () => setLanguage(language === "th" ? "en" : "th"),
    }),
    [language, setLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage ต้องอยู่ภายใต้ <LanguageProvider> — ดู app/_layout.tsx");
  }

  return context;
}

/**
 * ทางลัดสำหรับจอที่ต้องการแค่แปลข้อความ ไม่ต้องยุ่งกับ language/setLanguage
 *   const t = useT();
 *   <Text>{t("joinForFree")}</Text>
 */
export function useT(): LanguageContextValue["t"] {
  return useLanguage().t;
}
