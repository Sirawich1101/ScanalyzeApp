import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { LanguageProvider } from "@/lib/i18n";
import { AppearanceProvider } from "@/lib/theme/AppearanceProvider";

// กันหน้าจอกระพริบ (splash หาย → เห็นตัวหนังสือ fallback แป๊บนึง → ฟอนต์จริงโหลดเสร็จค่อยเปลี่ยน)
// โดยเฉพาะฟอนต์ไทยที่หน้าตาต่างจาก system font ชัดเจน ถ้าไม่กันไว้จะเห็นการสลับฟอนต์ให้เห็นทุกครั้งที่เปิดแอป
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "IBMPlexSansThaiLooped-Regular": require("../assets/fonts/IBMPlexSansThaiLooped-Regular.ttf"),
    "IBMPlexSansThaiLooped-Medium": require("../assets/fonts/IBMPlexSansThaiLooped-Medium.ttf"),
    "IBMPlexSansThaiLooped-SemiBold": require("../assets/fonts/IBMPlexSansThaiLooped-SemiBold.ttf"),
    "IBMPlexSansThaiLooped-Bold": require("../assets/fonts/IBMPlexSansThaiLooped-Bold.ttf"),
  });

  useEffect(() => {
    // fontError เกิดได้จริง (ไฟล์ฟอนต์เสีย/หาไม่เจอ) — ต้องซ่อน splash ไม่ว่ายังไงก็ตาม
    // ไม่งั้นแอปจะค้างอยู่ที่ splash screen ตลอดไปโดยไม่บอกอะไรเลย
    if (fontsLoaded || fontError) {
      if (fontError) console.error("[fonts] โหลดฟอนต์ไม่สำเร็จ", fontError);
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    // LanguageProvider อยู่นอกสุด เพราะ AppearanceProvider ไม่ได้พึ่งพามัน
    // แต่ useType() (ที่ component อื่นจะเรียก) พึ่ง useLanguage() ผ่าน context นี้
    <LanguageProvider>
      <AppearanceProvider>
        {/* ทุกหน้าวาดหัวข้อของตัวเองอยู่แล้ว ถ้าเปิด header ของ Stack ไว้
            จะขึ้นแถบชื่อไฟล์ ("index", "about-you", ...) ทับซ้อนกับหัวข้อในหน้า */}
        <Stack screenOptions={{ headerShown: false }} />
      </AppearanceProvider>
    </LanguageProvider>
  );
}
