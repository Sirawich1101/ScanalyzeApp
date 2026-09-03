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
import { resolveCurrentDestination } from "@/lib/profile";
import { getSupabase } from "@/lib/supabase";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

export default function NewPassword() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fromRecovery } = useLocalSearchParams<{ fromRecovery?: string }>();

  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // fromRecovery="1" มาจาก reset-password.tsx เท่านั้น หลัง establishSessionFromDeepLink()
    // คืน "established" จริง — เช็คคู่กับ getSession() (ไม่ใช่เช็ค session อย่างเดียว) เพราะ
    // getSession() คืนค่า truthy ให้ session "ใดๆ" ที่มีอยู่ก่อนแล้วด้วย แยกไม่ออกว่าเป็น
    // recovery session ที่เพิ่งสำเร็จจริง หรือ session เก่าที่ค้างอยู่จากตอนอื่น (เช่นมาจอนี้ตรงๆ
    // โดยไม่ผ่านลิงก์เลย) — ต้องผ่านทั้งสองเงื่อนไขถึงจะให้ตั้งรหัสผ่านใหม่ได้
    if (fromRecovery !== "1") {
      setHasSession(false);
      return;
    }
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
  }, [fromRecovery]);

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
      setDone(true);
      router.replace(await resolveCurrentDestination());
    } catch (err) {
      setError(authErrorMessage(t, err));
    } finally {
      setLoading(false);
    }
  }

  if (hasSession === null) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]} />;
  }

  if (!hasSession) {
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      {done ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingBottom: Math.max(insets.bottom, 34) }}>
          <Icon name="checkmark.circle" size={52} color={colors.brandPrimary} />
          <Text style={[type("title2"), { color: colors.text1, marginTop: 18, marginBottom: 8 }]}>{t("passwordUpdatedTitle")}</Text>
          <Text style={[type("subhead"), { color: colors.text2 }]}>{t("passwordUpdatedBody")}</Text>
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
              ของโปรเจกต์ (ดู docs/TEAM_STATUS.md §4) แม้จอนี้จะไปถึงได้ทางเดียวจากลิงก์ในอีเมลก็ตาม */}
          <View style={{ marginTop: space.sm }}>
            <Button title={t("backToLogin")} variant="text" onPress={() => router.replace("/login")} />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
