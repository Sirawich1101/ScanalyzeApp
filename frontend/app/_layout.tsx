import { Stack } from "expo-router";

import { LanguageProvider } from "@/lib/i18n";

export default function RootLayout() {
  return (
    // ครอบทั้งแอป เพื่อให้ทุกหน้าเรียก useLanguage() ได้
    <LanguageProvider>
      {/* ทุกหน้าวาดหัวข้อของตัวเองอยู่แล้ว ถ้าเปิด header ของ Stack ไว้
          จะขึ้นแถบชื่อไฟล์ ("index", "about-you", ...) ทับซ้อนกับหัวข้อในหน้า */}
      <Stack screenOptions={{ headerShown: false }} />
    </LanguageProvider>
  );
}
