/**
 * Redirect target for resetPasswordForEmail()'s redirectTo (scanalyze://reset-password, see
 * forgot-password.tsx). Distinct from confirm-email.tsx even though both share
 * lib/authDeepLink.ts's exchange logic, because a successful recovery link must land on
 * new-password.tsx (there's a password left to set) while a declined account-switch must NOT —
 * it should return the user to wherever their own, untouched session already belongs.
 *
 * Not part of the reskin's numbered screens — screens 18/19 (forgot-password.tsx) are the
 * request form and its "check your email" confirmation only; nothing downstream of that
 * existed before this fix.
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

export default function ResetPassword() {
  // _layout.tsx ส่ง url มาเป็นพารามิเตอร์ตรงๆ ตอนเปิดแอปเย็นจากลิงก์ (ดูคอมเมนต์เดียวกันใน
  // confirm-email.tsx) — useLinkingURL() คือ fallback สำหรับ warm start เท่านั้น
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
        if (outcome === "established") {
          // มี recovery session สดๆ แล้ว — ต้องไปตั้งรหัสผ่านใหม่ก่อนเสมอ ไม่ว่า onboarding จะ
          // ค้างอยู่ตรงไหนก็ตาม fromRecovery บอก new-password.tsx ว่ามาจากลิงก์ที่เพิ่งสำเร็จจริง
          // ไม่ใช่ session ใดๆ ที่บังเอิญมีอยู่ก่อนแล้ว (getSession() อย่างเดียวแยกสองเคสนี้ไม่ได้)
          router.replace({ pathname: "/new-password", params: { fromRecovery: "1" } });
          return;
        }
        if (outcome === "cancelled") {
          // เลือกไม่สลับบัญชี — session เดิมไม่ถูกแตะต้องเลย ไปที่ปลายทางของ session เดิมตามปกติ
          router.replace(await resolveCurrentDestination());
          return;
        }
        setErrorCopy(authDeepLinkErrorCopy(outcome, t));
      })();
      return;
    }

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
        {/* ปุ่มพาไปจอที่ขอลิงก์ใหม่ได้จริง (forgot-password.tsx) ไม่ใช่ /login เฉยๆ — ข้อความ
            ด้านบนต้องมีปุ่มที่ทำสิ่งนั้นได้จริงรองรับ */}
        <Button title={t("sendResetLink")} variant="primary" onPress={() => router.replace("/forgot-password")} />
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
