import Constants from "expo-constants";
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { useRouter } from "expo-router";
import { useLanguage } from "@/lib/i18n";
import { signInWithApple } from "@/lib/appleAuth";
import { authErrorMessage } from "@/lib/authErrors";

export function AppleSignIn({ disabled, onBusyChange }: { disabled?: boolean; onBusyChange?: (busy: boolean) => void }) {
  const [module, setModule] = useState<typeof import("expo-apple-authentication") | null>(null);
  const busy = useRef(false);
  const router = useRouter();
  const { language, t } = useLanguage();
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
          if ((error as { code?: string }).code !== "ERR_REQUEST_CANCELED") {
            const rawCode = (error as { code?: unknown })?.code;
            const code = typeof rawCode === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(rawCode) ? ` [${rawCode}]` : "";
            Alert.alert("Apple", authErrorMessage(t, error) + code + (language === "th"
              ? "\nลองเปลี่ยน Wi-Fi/เครือข่ายมือถือ หรือใช้อีเมลและรหัสผ่าน หากยังไม่สำเร็จ ส่งข้อความผิดพลาดนี้ให้ผู้พัฒนา"
              : "\nTry another Wi-Fi/mobile network, or email and password. If it still fails, share this error with the developer."));
          }
        } finally { busy.current = false; onBusyChange?.(false); }
      }}
    />
  </View>;
}
