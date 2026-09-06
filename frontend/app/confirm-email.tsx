/**
 * Redirect target for signUp()'s emailRedirectTo (scanalyze://confirm-email, see signup.tsx).
 * Not part of the reskin's numbered screens — it exists only for the instant it takes to
 * exchange the link's token for a session, then replaces itself with onboarding or Home via
 * resolveCurrentDestination(). If the user declines an account-switch prompt (see
 * lib/authDeepLink.ts), their original session is untouched, so "established" and "cancelled"
 * land the same way: wherever the now-current session actually belongs.
 *
 * PROMPT: fix the confirm-email/reset-password links broken since J.3 (no redirectTo was ever
 * set, so Supabase fell back to the project's Site URL — a web address this native app can't
 * catch). This screen is the "catch it" half of that fix.
 */
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { authDeepLinkErrorCopy, establishSessionFromDeepLink } from "@/lib/authDeepLink";
import { useLanguage } from "@/lib/i18n";
import { resolveCurrentDestination } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function ConfirmEmail() {
  // _layout.tsx ส่ง url มาเป็นพารามิเตอร์ตรงๆ ตอนเปิดแอปเย็นจากลิงก์ (getInitialURL() อ่านได้ครั้ง
  // เดียว ส่งต่อแบบนี้ชัวร์กว่าหวังพึ่ง useLinkingURL() คืนค่าเดิมซ้ำ) — useLinkingURL() คือ fallback
  // สำหรับตอนแอปเปิดอยู่แล้ว (warm start) ที่ยังไม่เคยผ่าน _layout.tsx เส้นทางนี้เลย
  const { url: urlParam } = useLocalSearchParams<{ url?: string }>();
  const linkingUrl = Linking.useLinkingURL();
  const url = urlParam ?? linkingUrl ?? null;
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const [errorCopy, setErrorCopy] = useState<{ title: string; body: string } | null>(null);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;

    if (url) {
      processedRef.current = true;
      (async () => {
        const outcome = await establishSessionFromDeepLink(url, t);
        // established (สลับ session ใหม่แล้ว) และ cancelled (ไม่สลับ ยังเป็น session เดิม) ไปที่
        // เดียวกัน: "session ที่เป็นอยู่ตอนนี้จริงๆ" ควรไปไหนต่อ — ไม่ต้องแยกเงื่อนไข
        if (outcome === "established" || outcome === "cancelled") {
          router.replace(await resolveCurrentDestination());
          return;
        }
        setErrorCopy(authDeepLinkErrorCopy(outcome, t));
      })();
      return;
    }

    // ทั้งพารามิเตอร์จาก _layout.tsx และ useLinkingURL() ยังไม่มีค่าเลยหลังรอไปพักหนึ่ง — แปลว่ามี
    // อะไรผิดปกติ (เช่น expo-router ไม่ได้ส่ง url param มาจริงตามที่คาด) ต้องบอกตรงๆ ไม่ใช่ค้างที่
    // spinner ตลอดไปแบบไม่มีคำอธิบาย (เงื่อนไขผู้ใช้ห้ามไว้ตรงๆ) — ใช้ข้อความเดียวกับ "no_token"
    // เพราะสถานการณ์ตรงกัน: ไม่มี URL ที่ใช้ได้จริงมาให้ประมวลผลเลย
    const timer = setTimeout(() => {
      if (!processedRef.current) setErrorCopy(authDeepLinkErrorCopy("no_token", t));
    }, 5000);
    return () => clearTimeout(timer);
  }, [url, router, t]);

  if (errorCopy) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.canvas, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}
      >
        <Icon name="exclamationmark.triangle" size={52} color={colors.danger} />
        <Text style={[type("title2"), { color: colors.text1, marginTop: 18, marginBottom: 8, textAlign: "center" }]}>
          {errorCopy.title}
        </Text>
        <Text style={[type("subhead"), { color: colors.text2, textAlign: "center", marginBottom: space.xl }]}>
          {errorCopy.body}
        </Text>
        <Button title={t("backToLogin")} variant="primary" onPress={() => router.replace("/login")} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
      </View>
    </SafeAreaView>
  );
}
