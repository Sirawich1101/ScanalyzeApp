import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";

import { getMyProfile } from "@/lib/api";
import { LanguageProvider } from "@/lib/i18n";
import { resolveOnboardingDestination, type OnboardingDestination } from "@/lib/profile";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { AppearanceProvider } from "@/lib/theme/AppearanceProvider";

// กันหน้าจอกระพริบ (splash หาย → เห็นตัวหนังสือ fallback แป๊บนึง → ฟอนต์จริงโหลดเสร็จค่อยเปลี่ยน)
// โดยเฉพาะฟอนต์ไทยที่หน้าตาต่างจาก system font ชัดเจน ถ้าไม่กันไว้จะเห็นการสลับฟอนต์ให้เห็นทุกครั้งที่เปิดแอป
//
// เหตุผลเดียวกันนี้ใช้กับ session bootstrap ด้วย (PROMPT J.5, แก้เป็นเช็ค onboarding จริงใน J.8):
// เช็ค session ค้างไว้หลัง splash เหมือนกับที่เช็คฟอนต์ค้างไว้ — ผู้ใช้ที่ล็อกอินค้างอยู่แล้วจะโดน
// router.replace(...) ไปที่ปลายทางที่ถูกต้องตั้งแต่ก่อน splash จะหาย ไม่ใช่เห็นหน้า Welcome
// โผล่มาแวบเดียวก่อนสลับ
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
  // undefined = ยังไม่รู้ (กำลังเช็ค GET /api/me อยู่) — ต่างจาก "/home" ที่เป็นปลายทางจริงที่ตัดสินใจ
  // แล้ว ต้องแยกสองสถานะนี้เพราะ "ยังไม่รู้" ต้องไม่ทำให้ splash หายไปก่อนแล้วค่อย replace ทีหลัง
  // (จะเห็นจอผิดโผล่มาแวบหนึ่งก่อนสลับ เหมือนปัญหาฟอนต์ที่คอมเมนต์ด้านบนกันไว้)
  const [destination, setDestination] = useState<OnboardingDestination | undefined>(undefined);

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
        if (!data.session) {
          if (!cancelled) setSessionState("anon");
          return;
        }
        if (!cancelled) setSessionState("authed");

        // fallback ตั้งไว้ก่อนเรียก ไม่ใช่ในบล็อก catch ทีหลัง — ตั้งใจให้ setDestination ถูกเรียก
        // "ครั้งเดียว" เสมอไม่ว่า try ข้างล่างจะสำเร็จหรือ throw ตรงไหน กัน sessionState เป็น
        // "authed" ค้างอยู่กับ destination เป็น undefined ตลอดไป (ready จะเป็น false ค้างที่ splash
        // ไม่ไปไหนเลย) — ดู PROMPT J.8 review
        let dest: OnboardingDestination = "/home";
        try {
          dest = resolveOnboardingDestination(await getMyProfile());
        } catch (err) {
          // เช็ค onboarding state ไม่ได้ (เน็ตหลุดตอน cold-start พอดี ฯลฯ) — ไปหน้า Home ตาม
          // พฤติกรรมเดิมก่อน J.8 ดีกว่าค้างที่ splash ตลอดไปหรือเดาขั้น onboarding แบบไม่มีข้อมูลรองรับ
          console.warn("[layout] เช็คสถานะ onboarding ไม่สำเร็จ ไปหน้า Home ตามปกติ", err);
        }
        if (!cancelled) setDestination(dest);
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

  const ready = (fontsLoaded || fontError) && sessionState !== "checking" && (sessionState === "anon" || destination !== undefined);

  useEffect(() => {
    // fontError เกิดได้จริง (ไฟล์ฟอนต์เสีย/หาไม่เจอ) — ต้องซ่อน splash ไม่ว่ายังไงก็ตาม
    // ไม่งั้นแอปจะค้างอยู่ที่ splash screen ตลอดไปโดยไม่บอกอะไรเลย
    if (!ready) return;

    if (fontError) console.error("[fonts] โหลดฟอนต์ไม่สำเร็จ", fontError);
    // สั่ง replace ก่อนซ่อน splash เสมอ — ให้ปลายทางที่ตัดสินใจแล้วกลายเป็นจอที่ถูก reveal ตอน splash
    // หาย ไม่ใช่ Welcome โผล่มาแวบเดียวก่อนสลับ
    if (sessionState === "authed" && destination) router.replace(destination);
    SplashScreen.hideAsync();
  }, [ready, fontError, sessionState, destination, router]);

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
