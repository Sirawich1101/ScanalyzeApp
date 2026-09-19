import Constants from "expo-constants";
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { useRouter } from "expo-router";
import { useLanguage } from "@/lib/i18n";
import { signInWithApple } from "@/lib/appleAuth";

export function AppleSignIn({ disabled, onBusyChange }: { disabled?: boolean; onBusyChange?: (busy: boolean) => void }) {
  const [module, setModule] = useState<typeof import("expo-apple-authentication") | null>(null);
  const busy = useRef(false);
  const router = useRouter();
  const { language } = useLanguage();
  useEffect(() => {
    if (Platform.OS !== "ios" || !Constants.expoConfig?.ios?.usesAppleSignIn) return;
    let alive = true;
    import("expo-apple-authentication").then(async apple => {
      if (await apple.isAvailableAsync() && alive) setModule(apple);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!module) return null;
  return <View pointerEvents={disabled ? "none" : "auto"} style={{ opacity: disabled ? 0.5 : 1 }}>
    <module.AppleAuthenticationButton
      buttonType={module.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={module.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={16} style={{ width: "100%", height: 52 }}
      onPress={async () => {
        if (busy.current || disabled) return;
        busy.current = true;
        onBusyChange?.(true);
        try { router.replace(await signInWithApple()); }
        catch (error) {
          if ((error as { code?: string }).code !== "ERR_REQUEST_CANCELED") Alert.alert("Apple", language === "th" ? "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่ หากเพิ่งเปิดใช้ Apple login ต้องตั้งค่า Supabase และติดตั้ง build ใหม่ก่อน" : "Sign-in failed. Retry or check the Apple/Supabase configuration and installed build.");
        } finally { busy.current = false; onBusyChange?.(false); }
      }}
    />
  </View>;
}
