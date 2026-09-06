/**
 * New screen — set a new password after a recovery link (reset-password.tsx) establishes a
 * live recovery session. Didn't exist before this fix: screens 18/19 (forgot-password.tsx)
 * were request-and-confirmation only, with nothing downstream — tapping the reset link had
 * nowhere honest to land. This is "the smallest honest thing": reuses the same Input/Button/
 * NavBar building blocks as forgot-password.tsx rather than inventing new ones.
 *
 * Guards against being reached without a live session (e.g. the recovery link failed/expired
 * and reset-password.tsx already routed elsewhere, or someone navigates here directly) —
 * shows an explicit "open the reset link first" state instead of a form that can only fail.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { authErrorMessage } from "@/lib/authErrors";
import { useLanguage } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function NewPassword() {
  const { fromRecovery } = useLocalSearchParams<{ fromRecovery?: string }>();

  // Mount the session gate only for the value reset-password.tsx supplies after it has
  // established a recovery session. A query transition away from and back to "1" therefore
  // creates a fresh gate with no remembered session result.
  return fromRecovery === "1" ? <RecoveryPassword /> : <RecoveryLinkRequired />;
}

function RecoveryLinkRequired() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
        <Icon name="lock" size={52} color={colors.text3} />
        <Text style={[type("subhead"), { color: colors.text2, textAlign: "center", marginTop: 18, marginBottom: space.xl }]}>
          {t("authRecoveryLinkRequired")}
        </Text>
        <Button title={t("backToLogin")} variant="primary" onPress={() => router.replace("/login")} />
      </View>
    </SafeAreaView>
  );
}

function RecoveryPassword() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [backNavigating, setBackNavigating] = useState(false);

  useEffect(() => {
    // Parent mounts this component only when reset-password.tsx has supplied fromRecovery="1"
    // after establishSessionFromDeepLink() reported "established". It must still check the
    // live session: the query flag alone is not enough to authorize a password update.
    let cancelled = false;
    getSupabase()
      .auth.getSession()
      .then(({ data }) => {
        if (!cancelled) setHasSession(Boolean(data.session));
      })
      .catch(() => {
        if (!cancelled) setHasSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUpdatePassword() {
    if (password !== confirmPassword) {
      setError(t("passwordMismatch"));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: updateError } = await getSupabase().auth.updateUser({ password });
      if (updateError) {
        setError(authErrorMessage(t, updateError));
        return;
      }
      // ตัดสินใจแล้ว ไม่ใช่ผลที่ตกมาโดยไม่ได้ตั้งใจ: sign out จาก recovery session แล้วให้ล็อกอิน
      // ใหม่ด้วยรหัสผ่านใหม่ แทนที่จะพา session การกู้คืนนี้เข้าแอปต่อเลย เหตุผล 2 ข้อ — (1) recovery
      // session มาจาก token ในอีเมลที่ forward/แชร์กันได้ (ไม่ใช่รหัสผ่าน) ให้พิสูจน์รหัสผ่านใหม่จริงๆ
      // อีกครั้งรัดกุมกว่าเชื่อ session เดิมต่อเฉยๆ (2) ทำให้ขั้นตอนยืนยัน "ตั้งรหัสผ่านใหม่ แล้วลอง
      // ล็อกอินด้วยรหัสนั้น" ทำได้จริงบนอุปกรณ์ — auto-sign-in แบบเดิมทำให้ไม่มีอะไรให้ล็อกอินทดสอบเลย
      await getSupabase().auth.signOut();
      setDone(true);
    } catch (err) {
      setError(authErrorMessage(t, err));
    } finally {
      setLoading(false);
    }
  }

  if (hasSession === null) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]} />;
  }

  // เช็ค !done ไว้ด้วย ไม่ใช่แค่ !hasSession — handleUpdatePassword() ทำ signOut() หลังตั้งรหัสผ่านสำเร็จ
  // ตั้งใจ (ดูคอมเมนต์ในฟังก์ชันนั้น) แปลว่าเมื่อ component นี้ mount ใหม่แล้ว getSession() เจอ session
  // เป็น null — ถ้าเช็คแค่ !hasSession
  // จอสำเร็จที่ผู้ใช้กำลังอ่านอยู่จะถูกแทนที่ด้วยจอ "เปิดลิงก์รีเซ็ตก่อน" ทันที ทั้งที่เพิ่งตั้งรหัสผ่าน
  // สำเร็จไปหมาดๆ และปุ่ม Log In ในจอสำเร็จก็หายไปพร้อมกัน
  if (!hasSession && !done) return <RecoveryLinkRequired />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      {done ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingBottom: Math.max(insets.bottom, 34) }}>
          <Icon name="checkmark.circle" size={52} color={colors.brandPrimary} />
          <Text style={[type("title2"), { color: colors.text1, marginTop: 18, marginBottom: 8 }]}>{t("passwordUpdatedTitle")}</Text>
          <Text style={[type("subhead"), { color: colors.text2, textAlign: "center", marginBottom: space.xl }]}>{t("passwordUpdatedBody")}</Text>
          <View style={{ alignSelf: "stretch" }}>
            <Button title={t("logIn")} variant="primary" onPress={() => router.replace("/login")} />
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: Math.max(insets.bottom, space.lg) }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.lg, marginBottom: 6 }]}>
            {t("newPasswordTitle")}
          </Text>
          <Text style={[type("subhead"), { color: colors.text2, marginBottom: space.xl }]}>{t("newPasswordBody")}</Text>

          <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7 }]}>{t("password")}</Text>
          <Input value={password} onChangeText={setPassword} placeholder={t("password")} variant="password" />

          <Text style={[type("footnote", "600"), { color: colors.text2, marginBottom: 7, marginTop: space.md }]}>
            {t("confirmPassword")}
          </Text>
          <Input value={confirmPassword} onChangeText={setConfirmPassword} placeholder={t("confirmPassword")} variant="password" />

          {error ? (
            <Text style={[type("footnote", "600"), { color: colors.danger, marginTop: space.sm }]}>{error}</Text>
          ) : null}

          <View style={{ marginTop: space.md }}>
            <Button
              title={t("updatePassword")}
              variant="primary"
              disabled={!password || !confirmPassword}
              loading={loading}
              onPress={handleUpdatePassword}
            />
          </View>

          {/* ทางออกเดียวของจอนี้ไม่ควรมีแค่ "ตั้งรหัสผ่านสำเร็จ" เท่านั้น — ขัดกับกฎ "ห้ามมีจอตัน"
              ของโปรเจกต์ (ดู docs/TEAM_STATUS.md §4) แม้จอนี้จะไปถึงได้ทางเดียวจากลิงก์ในอีเมลก็ตาม

              ต้อง signOut() ก่อนออกจากปุ่มนี้โดยเฉพาะ (ต่างจากปุ่มเดียวกันในสถานะ !hasSession ด้านบน
              ที่ไม่ต้อง — ตรงนั้นไม่มี recovery session ที่เปิดไว้เลย อาจเป็น session ปกติของคนละเรื่อง
              ที่บังเอิญเปิดจอนี้ผิด ไม่ควร sign out ให้เขาโดยไม่มีเหตุผล) — ตรงนี้คือ recovery session
              ที่ establishSessionFromDeepLink() เพิ่งเปิดไว้จริง ยังไม่ถูกใช้ทำอะไรเลย (ยังไม่ได้ตั้ง
              รหัสผ่านใหม่) ปล่อยไว้แบบนี้ = ใครก็ตามที่ถือลิงก์อีเมลนี้อยู่ (forward ต่อ/เครื่องที่ใช้
              ร่วมกัน) ล็อกอินสำเร็จตั้งแต่ตอนเปิดแอปครั้งถัดไป ทั้งที่ไม่เคยพิสูจน์รหัสผ่านอะไรเลย */}
          <View style={{ marginTop: space.sm }}>
            <Button
              title={t("backToLogin")}
              variant="text"
              loading={backNavigating}
              onPress={async () => {
                setBackNavigating(true);
                try {
                  await getSupabase().auth.signOut();
                } finally {
                  router.replace("/login");
                }
              }}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
