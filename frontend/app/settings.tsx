/**
 * New export, screen 15 — Settings
 * back chevron → large title → Account card → Appearance/Language/Units card →
 * Deep Dive card → Notifications/Privacy/Terms/Version card → destructive card
 *
 * Reskin note: "No shadows on list rows — flush cards, hairline borders... per the
 * master rule that Liquid Glass and elevation stay on the navigation layer, not
 * settings chrome." Rows are plain Views (surface1 + hairline), not the shared Card
 * component (Card's default variant always carries an E1 shadow).
 *
 * Reached from Home's gear icon, which had no destination at all before this screen
 * existed (not merely a missing onPress).
 */
import Constants from "expo-constants";
import { deleteMyAccount } from "@/lib/api";
import { appleCredential } from "@/lib/appleAuth";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { readPortionPreference, savePortionPreference, type PortionPreference } from "@/lib/portionPreference";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/Icon";
import { ListRow } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { Sheet } from "@/components/ui/Sheet";
import { useLanguage, type Language } from "@/lib/i18n";
import { clearCurrentUserCache, clearProfile, useDisplayIdentity } from "@/lib/profile";
import { getSupabase } from "@/lib/supabase";
import { signOutDevice } from "@/lib/signOutDevice";
import { useAppearance, type AppearanceMode } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

const APPEARANCE_MODES: { id: AppearanceMode; labelKey: "appearanceSystem" | "appearanceLight" | "appearanceDark" }[] = [
  { id: "system", labelKey: "appearanceSystem" },
  { id: "light", labelKey: "appearanceLight" },
  { id: "dark", labelKey: "appearanceDark" },
];

const LANGUAGES: { id: Language; labelEn: string; labelTh: string }[] = [
  { id: "en", labelEn: "English", labelTh: "English" },
  { id: "th", labelEn: "ไทย", labelTh: "ไทย" },
];

export default function Settings() {
  const { t, language, setLanguage } = useLanguage();
  const { colors, mode, setMode } = useAppearance();
  const type = useType();
  const router = useRouter();
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [portion, setPortion] = useState<PortionPreference>("package");
  useEffect(() => { void readPortionPreference().then(setPortion); }, []);
  function choosePortion() {
    const th = language === "th";
    const save = async (value: PortionPreference) => {
      try { await savePortionPreference(value); setPortion(value); }
      catch { Alert.alert(th ? "บันทึกการตั้งค่าไม่สำเร็จ" : "Unable to save preference"); }
    };
    Alert.alert(th ? "ปริมาณเริ่มต้น" : "Default portion", th ? "ยังเปลี่ยนปริมาณได้ก่อนบันทึกอาหารทุกครั้ง" : "You can adjust the amount before saving each meal.", [
      { text: th ? "ทั้งบรรจุภัณฑ์" : "Whole package", onPress: () => { void save("package"); } },
      { text: th ? "1 หน่วยบริโภคตามฉลาก" : "One label serving", onPress: () => { void save("serving"); } },
      { text: t("cancel"), style: "cancel" },
    ]);
  }
  const { name, initial, email, nameLoaded } = useDisplayIdentity();

  function handleLogOut() {
    // เดิมไม่มี confirm เลย แตะครั้งเดียวออกทันที — ผู้ใช้ขอไว้ตรงๆ ให้ตามแบบ handleDeleteAccount
    // ด้านล่าง (destructive + Cancel เป็นค่าเริ่มต้นที่ปลอดภัย) ไม่ใช่ signOut() ตั้งแต่แตะแรก
    Alert.alert(t("logOutConfirmTitle"), t("logOutConfirmBody"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("logOut"), style: "destructive", onPress: performLogOut },
    ]);
  }

  async function performLogOut() {
    try {
      // ต้องเรียกก่อน signOut() เสมอ — clearProfile() อ่าน session ปัจจุบันเพื่อสร้างคีย์ AsyncStorage
      // ที่จะลบ (ผูกกับ user id แล้ว ดู lib/profile.ts) ถ้าเรียกหลัง signOut() session จะหายไปก่อน
      //
      // try/catch แยกของตัวเอง ไม่ใช่ปล่อยรวมกับ signOut() ด้านล่าง — ตอนนี้เป็นแค่การเก็บกวาดเพื่อ
      // สุขอนามัย ไม่ใช่ความถูกต้อง (namespacing กันบัญชีอื่นเห็นข้อมูลกันไว้แล้วอยู่แล้ว) พังตรงนี้แล้ว
      // ยังต้อง signOut() ต่อเสมอ ไม่งั้นผู้ใช้ยังล็อกอินค้างอยู่จริงทั้งที่ UI พาไป Welcome ไปแล้ว
      try {
        await clearProfile();
      } catch (err) {
        console.warn("[settings] clearProfile ไม่สำเร็จ (ไม่ใช่เรื่องร้ายแรง signOut() ยังทำต่อ)", err);
      }
      // getSupabase() throws synchronously (caught here, not at import time) when the
      // env vars aren't set — same failure path as any other signOut error, both
      // surfaced to the user instead of an uncaught crash.
      await signOutDevice();
    } catch (err) {
      console.warn("[settings] signOut ไม่สำเร็จ", err);
      Alert.alert(t("logOut"), err instanceof Error ? err.message : String(err));
      return;
    } finally {
      // เคลียร์ทั้งสองกรณี (สำเร็จหรือไม่) เพราะ dismissAll()+replace("/") ข้างล่างเกิดขึ้นเสมอไม่ว่า
      // signOut จะสำเร็จหรือพัง — ปล่อย cache ค้างไว้จะเห็นอีเมล/ชื่อบัญชีเก่าที่ Profile/Settings
      // ทันทีที่บัญชีถัดไปล็อกอินบนเครื่องเดียวกันโดยไม่ force-quit แอประหว่างนั้น
      clearCurrentUserCache();
    }
    // router.replace("/login") เดิมแทนที่แค่ "จอบนสุด" ในสแตก — Home/Profile/ฯลฯ ที่เคย push ไว้ก่อน
    // หน้านี้ยังค้างอยู่ข้างล่างเหมือนเดิมทุกอย่าง (พร้อม state เก่าในหน่วยความจำ) กด X บน Log In
    // (router.back()) เลยเผยจอเหล่านั้นกลับมาได้ทั้งที่ signOut() สำเร็จไปแล้วจริง — dismissAll() ล้าง
    // ทุกจอที่ push ไว้ในสแตกออกก่อน เหลือแค่จอราก แล้ว replace("/") เปลี่ยนจอรากนั้นเป็น Welcome
    // (สำหรับ session ที่ล็อกอินอยู่ จอรากจะเป็นปลายทางที่ _layout.tsx ตัดสินใจไว้ตอน cold-start เช่น
    // /home ไม่ใช่ "/" อยู่แล้ว จึงต้อง replace ทับอีกทีไม่ใช่แค่ dismissAll() เฉยๆ) ไม่มีจอที่ค้าง
    // session เก่าเหลืออยู่ในสแตกให้ back/X/hardware-back กลับไปเจอได้อีกเลย
    router.dismissAll();
    router.replace("/");
  }

  function handleDeleteAccount() {
    if (deleting) return;
    Alert.alert(t("deleteAccountConfirmTitle"), t("deleteAccountConfirmBody"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("deleteAccount"), style: "destructive", onPress: async () => {
        setDeleting(true);
        try {
          const { data, error } = await getSupabase().auth.getUser();
          if (error || !data.user) throw new Error("reauthenticate");
          let appleCode: string | undefined;
          if (data.user.identities?.some(identity => identity.provider === "apple")) {
            appleCode = (await appleCredential()).credential.authorizationCode ?? undefined;
            if (!appleCode) throw new Error("apple_code_missing");
          }
          await deleteMyAccount(appleCode);
          await performLogOut();
        } catch {
          Alert.alert(t("deleteAccount"), language === "th" ? "ลบบัญชีไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่ หากยังไม่ได้ให้ติดต่อ sirawich.ing@gmail.com" : "Could not delete your account. Check your connection and retry, or contact sirawich.ing@gmail.com.");
        } finally { setDeleting(false); }
      } },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar variant="pushed" title={t("settingsTitle")} back={() => router.back()} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xxl }}>

        <SettingsCard>
          {/* loading={!nameLoaded} — ก่อน fix นี้แถวนี้โชว์ profileNameFallback ("Scanalyze User")
              วาบทุก cold start ก่อนชื่อจริงโหลดเสร็จ เหมือนกับที่ goal-overview.tsx เคยโชว์
              "ยังไม่ตั้งเป้าหมาย" ก่อน loading จบ — ListRow มี skeleton state ของตัวเองอยู่แล้ว ใช้
              อันนี้แทนที่จะคิดใหม่ */}
          <ListRow
            inset={space.xl}
            title={name}
            subtitle={email ?? undefined}
            onPress={() => router.push("/profile")}
            loading={!nameLoaded}
            leading={
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.brandPrimary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type("headline"), { color: colors.onBrand }]}>{initial}</Text>
              </View>
            }
            trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
          />
        </SettingsCard>

        <SettingsCard style={{ marginTop: space.lg }}>
          <SettingsRow icon="sun.max">
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("appearanceLabel")}</Text>
            <AppearanceSegmented mode={mode} onChange={setMode} />
          </SettingsRow>
          <SettingsDivider />
          <SettingsRow icon="globe" onPress={() => setLangSheetOpen(true)}>
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("settingsLanguageRow")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{t("languageName")}</Text>
            <Icon name="chevron.right" size={17} color={colors.text3} />
          </SettingsRow>
          <SettingsDivider />
          <SettingsRow icon="gauge">
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("unitsLabel")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{t("unitsValue")}</Text>
          </SettingsRow>
        </SettingsCard>

        <SettingsCard style={{ marginTop: space.lg }}>
          <SettingsRow icon="crown" onPress={() => router.push("/upgrade")}>
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>Scanalyze Beta</Text>
            <View style={{ minHeight: 22, paddingVertical: 2, paddingHorizontal: 9, borderRadius: 11, backgroundColor: colors.brandSurface, alignItems: "center", justifyContent: "center" }}>
              <Text style={[type("caption", "600"), { color: colors.brandPrimary }]}>{t("free")}</Text>
            </View>
            <Icon name="chevron.right" size={17} color={colors.text3} />
          </SettingsRow>
        </SettingsCard>

        <SettingsCard style={{ marginTop: space.lg }}>
          <SettingsRow icon="shield" onPress={() => router.push({ pathname: "/legal", params: { kind: "privacy" } })}>
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("privacyPolicy")}</Text>
            <Icon name="chevron.right" size={17} color={colors.text3} />
          </SettingsRow>
          <SettingsDivider />
          <SettingsRow icon="doc.text" onPress={() => router.push({ pathname: "/legal", params: { kind: "terms" } })}>
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("termsOfService")}</Text>
            <Icon name="chevron.right" size={17} color={colors.text3} />
          </SettingsRow>
          <SettingsDivider />
          <SettingsRow icon="cube">
            <Text style={[type("body"), { color: colors.text1, flex: 1 }]}>{t("appVersionLabel")}</Text>
            <Text style={[type("body"), { color: colors.text2 }]}>{Constants.expoConfig?.version ?? "—"}</Text>
          </SettingsRow>
        </SettingsCard>

        {/* Extra gap (xxl, not the lg used between the cards above) — a deliberate wider
            separation ahead of the destructive actions, the same "danger zone gets its own
            breathing room" convention as native iOS/Android settings screens. */}
        <SettingsCard style={{ marginTop: space.xxl }}>
          <ListRow inset={space.xl}
            leading={<Icon name="cube" size={20} color={colors.text2} />}
            trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
            title={language === "th" ? "ปริมาณเริ่มต้นในการบันทึก" : "Default logging portion"}
            subtitle={portion === "package" ? (language === "th" ? "ทั้งบรรจุภัณฑ์" : "Whole package") : (language === "th" ? "1 หน่วยบริโภคตามฉลาก" : "One label serving")}
            onPress={choosePortion} />
        </SettingsCard>
        <SettingsCard style={{ marginTop: space.xxl }}>
          <Pressable onPress={handleLogOut} style={{ height: 52, alignItems: "center", justifyContent: "center" }}>
            <Text style={[type("body"), { color: colors.danger }]}>{t("logOut")}</Text>
          </Pressable>
          <SettingsDivider />
          <Pressable disabled={deleting} onPress={handleDeleteAccount} style={{ height: 52, opacity: deleting ? 0.5 : 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={[type("body"), { color: colors.danger }]}>{t("deleteAccount")}</Text>
          </Pressable>
        </SettingsCard>
      </ScrollView>

      <Sheet visible={langSheetOpen} onDismiss={() => setLangSheetOpen(false)}>
        {LANGUAGES.map((option) => (
          <ListRow
            key={option.id}
            title={language === "th" ? option.labelTh : option.labelEn}
            onPress={() => {
              setLanguage(option.id);
              setLangSheetOpen(false);
            }}
            trailing={language === option.id ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined}
          />
        ))}
      </Sheet>
    </SafeAreaView>
  );
}

function SettingsCard({ children, style }: { children: React.ReactNode; style?: object }) {
  const { colors } = useAppearance();
  return (
    <View
      style={[
        { backgroundColor: colors.surface1, borderRadius: radius.card, borderWidth: 1, borderColor: colors.hairline, overflow: "hidden" },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function SettingsDivider() {
  const { colors } = useAppearance();
  return <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />;
}

function SettingsRow({
  icon,
  onPress,
  children,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  onPress?: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useAppearance();
  const row = (
    <View style={{ minHeight: 52, paddingVertical: space.sm, flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.xl }}>
      <Icon name={icon} size={20} color={colors.text2} />
      {children}
    </View>
  );

  if (!onPress) return row;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      {row}
    </Pressable>
  );
}

/**
 * Compact 3-way pill — not the shared `Segmented`, which is a 44pt radius.pill capsule.
 * This artboard control is ~28pt (padding 4×10, track radius 9, thumb radius 7).
 */
function AppearanceSegmented({ mode, onChange }: { mode: AppearanceMode; onChange: (mode: AppearanceMode) => void }) {
  const { colors } = useAppearance();
  const { t } = useLanguage();
  const type = useType();

  return (
    <View style={{ flexDirection: "row", gap: 2, backgroundColor: colors.surface2, borderRadius: 9, padding: 2 }}>
      {APPEARANCE_MODES.map((option) => {
        const active = option.id === mode;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            style={[
              { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 7 },
              active && { backgroundColor: colors.surface1 },
              active && elevation.E1.rn,
            ]}
          >
            <Text style={[type("caption", active ? "600" : "400"), { color: active ? colors.text1 : colors.text2 }]}>
              {t(option.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
