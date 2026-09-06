import { useFonts } from "expo-font";
import * as Linking from "expo-linking";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";

import { authCallbackPathname, isAuthCallbackUrl } from "@/lib/authDeepLink";
import { LanguageProvider } from "@/lib/i18n";
import { resolveCurrentDestination, type OnboardingDestination } from "@/lib/profile";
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
  // เก็บ url ดิบไว้ด้วย ไม่ใช่แค่ธง boolean — ต้องส่งต่อให้จอ confirm-email.tsx/reset-password.tsx
  // เป็นพารามิเตอร์ตรงๆ (ดูตอนใช้งานด้านล่าง) เพราะ getInitialURL() เป็น one-shot อ่านได้ครั้งเดียว
  // ถ้าปล่อยให้ expo-router's auto-linking กับจอปลายทางไปเรียกซ้ำเอง (useLinkingURL()) ไม่มีอะไร
  // การันตีว่าจะได้ค่าเดิมกลับมา ยิ่งพึ่ง timing นี้ไม่ได้เพราะไม่มีอุปกรณ์จริงให้ทดสอบ
  const [authCallback, setAuthCallback] = useState<{ pathname: "/confirm-email" | "/reset-password"; url: string } | null>(
    null
  );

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
        // เปิดแอปเย็นจากลิงก์ยืนยันอีเมล/รีเซ็ตรหัสผ่าน (scanalyze://confirm-email หรือ
        // scanalyze://reset-password) — ต้องเช็คก่อน getSession() เสมอ เพราะถ้ามี session ค้างอยู่
        // แล้วจากก่อนหน้า (เช่นเปิดลิงก์ตอนล็อกอินอยู่แล้ว) โค้ดด้านล่างจะ router.replace() ไปปลายทาง
        // ปกติทันทีที่ ready ชนแข่งกับที่จอ callback กำลังจะเปิดเอง — ผลคือเด้งออกจากจอ callback แบบ
        // ไม่มีคำอธิบายก่อนที่มันจะได้ทำงานเลยด้วยซ้ำ (เงื่อนไขผู้ใช้ห้ามไว้ตรงๆ: ห้าม silent bounce)
        // เก็บ url ไว้ใน state แล้ว replace เองตรงๆ ใน effect ด้านล่าง (ไม่ใช่หวังพึ่ง expo-router's
        // auto-linking navigate เองจาก initial URL — timing นั้นตรวจสอบจากในนี้ไม่ได้ ต้องมีอุปกรณ์จริง)
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl && isAuthCallbackUrl(initialUrl)) {
          if (!cancelled) {
            setAuthCallback({ pathname: authCallbackPathname(initialUrl), url: initialUrl });
            setSessionState("anon");
          }
          return;
        }

        const { data } = await getSupabase().auth.getSession();
        if (!data.session) {
          if (!cancelled) setSessionState("anon");
          return;
        }
        if (!cancelled) setSessionState("authed");

        // resolveCurrentDestination() กลืน error ไว้เองแล้ว (fallback เป็น "/home") จึงเรียกตรงๆ
        // ได้เลยไม่ต้องมี try/catch ซ้อนอีกชั้น — setDestination ถูกเรียก "ครั้งเดียว" เสมอ กัน
        // sessionState เป็น "authed" ค้างอยู่กับ destination เป็น undefined ตลอดไป (ready จะเป็น
        // false ค้างที่ splash ไม่ไปไหนเลย) — ดู PROMPT J.8 review
        const dest = await resolveCurrentDestination();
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
    if (authCallback) {
      router.replace({ pathname: authCallback.pathname, params: { url: authCallback.url } });
    } else if (sessionState === "authed" && destination) {
      router.replace(destination);
    }
    SplashScreen.hideAsync();
  }, [ready, fontError, sessionState, destination, authCallback, router]);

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
