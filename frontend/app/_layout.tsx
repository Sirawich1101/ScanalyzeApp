import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";

import { LanguageProvider } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { AppearanceProvider } from "@/lib/theme/AppearanceProvider";

// กันหน้าจอกระพริบ (splash หาย → เห็นตัวหนังสือ fallback แป๊บนึง → ฟอนต์จริงโหลดเสร็จค่อยเปลี่ยน)
// โดยเฉพาะฟอนต์ไทยที่หน้าตาต่างจาก system font ชัดเจน ถ้าไม่กันไว้จะเห็นการสลับฟอนต์ให้เห็นทุกครั้งที่เปิดแอป
//
// เหตุผลเดียวกันนี้ใช้กับ session bootstrap ด้วย (PROMPT J.5): เช็ค session ค้างไว้หลัง splash
// เหมือนกับที่เช็คฟอนต์ค้างไว้ — ผู้ใช้ที่ล็อกอินค้างอยู่แล้วจะโดน router.replace("/home") ไปเลย
// ตั้งแต่ก่อน splash จะหาย ไม่ใช่เห็นหน้า Welcome โผล่มาแวบเดียวก่อนสลับ
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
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
  const [sessionState, setSessionState] = useState<"checking" | "authed" | "anon">("checking");

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      // ไม่ได้ตั้งค่า Supabase (dev ที่ยังไม่มี .env) ก็ไม่มี session ให้เจออยู่แล้ว —
      // ข้ามไปหน้า Welcome ตามปกติ เหมือนที่ lib/api.ts ปฏิบัติกับ "ไม่ได้ตั้งค่า" เป็น "ไม่ได้ล็อกอิน"
      if (!isSupabaseConfigured()) {
        if (!cancelled) setSessionState("anon");
        return;
      }
      try {
        const { data } = await getSupabase().auth.getSession();
        if (!cancelled) setSessionState(data.session ? "authed" : "anon");
      } catch (err) {
        console.warn("[layout] ตรวจสอบ session ไม่สำเร็จ", err);
        if (!cancelled) setSessionState("anon");
      }
    }

    checkSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = (fontsLoaded || fontError) && sessionState !== "checking";

  useEffect(() => {
    // fontError เกิดได้จริง (ไฟล์ฟอนต์เสีย/หาไม่เจอ) — ต้องซ่อน splash ไม่ว่ายังไงก็ตาม
    // ไม่งั้นแอปจะค้างอยู่ที่ splash screen ตลอดไปโดยไม่บอกอะไรเลย
    if (!ready) return;

    if (fontError) console.error("[fonts] โหลดฟอนต์ไม่สำเร็จ", fontError);
    // สั่ง replace ก่อนซ่อน splash เสมอ — ให้ Home กลายเป็นจอที่ถูก reveal ตอน splash หาย
    // ไม่ใช่ Welcome โผล่มาแวบเดียวก่อนสลับไป Home
    if (sessionState === "authed") router.replace("/home");
    SplashScreen.hideAsync();
  }, [ready, fontError, sessionState, router]);

  if (!ready) {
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
          {/* HANDOFF screen 12 — sheet over Product Analysis, same reasoning as adjust-goals
              above: keep the screen behind mounted/visible instead of re-rendering it. */}
          <Stack.Screen name="add-to-meal-log" options={{ presentation: "transparentModal", animation: "fade" }} />
        </Stack>
      </AppearanceProvider>
    </LanguageProvider>
  );
}
