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
    // IBM Plex Sans Thai Looped drops the mai-ek tone mark on สระ-ue combinations
    // (e.g. "เพื่อ" renders as "เพือ") — confirmed reproducible across cold launches
    // in the real production code path. Swapped to Anuphan (same Cadson Demak
    // metrics family, loopless sibling, OFL) which renders the same strings intact.
    "Anuphan-Regular": require("../assets/fonts/Anuphan-Regular.ttf"),
    "Anuphan-Medium": require("../assets/fonts/Anuphan-Medium.ttf"),
    "Anuphan-SemiBold": require("../assets/fonts/Anuphan-SemiBold.ttf"),
    "Anuphan-Bold": require("../assets/fonts/Anuphan-Bold.ttf"),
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
        <Stack screenOptions={{ headerShown: false }}>
          {/* HANDOFF screen 08 — modal card over Home, dimmed+scrimmed, not a full new
              screen. transparentModal keeps Home mounted/visible behind it natively,
              instead of adjust-goals.tsx having to re-render a fake copy of Home itself. */}
          <Stack.Screen name="adjust-goals" options={{ presentation: "transparentModal", animation: "fade" }} />
        </Stack>
      </AppearanceProvider>
    </LanguageProvider>
  );
}
