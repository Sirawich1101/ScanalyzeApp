/**
 * HANDOFF §4, screen 06 — Health Concerns
 * nav (back + Skip) → title → subhead → hairline → 4 concern rows (gap 8), 4th expands
 * to Common Allergens + 8 chips 2-up → sticky Continue
 *
 * Rows 1–3 are multi-select concerns, persisted locally and through PUT /me.
 * Row 4 (Allergen Alerts)
 * always shows its expanded Common Allergens chip grid — there's no collapsed state in
 * the reskin, so it isn't built as a toggle.
 *
 * Dropped from the v1 version: the free-text "add your own allergen" input. It isn't
 * in HANDOFF's component list for this screen (ListRow ×4, Chip ×8, Button) or anywhere
 * in the reskin — flagging rather than silently cutting it, since it's a real feature
 * (lib/profile.ts's `customAllergens` field is left in place, just unused by this screen
 * now). Worth a call on whether it should come back as a design addition.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { SFSymbol } from "expo-symbols";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AllergenChipGrid } from "@/components/AllergenChipGrid";
import { Button } from "@/components/ui/Button";
import { ListRow, ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { fromCanonicalAllergens, migrateLegacyAllergenIds, toCanonicalAllergens } from "@/lib/allergens";
import { getMyAllergens, getMyProfile, putMyAllergens, putMyProfile } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { loadProfile, saveProfile, syncOrWarn } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

// Hues are literal reskin hex values, not design tokens — screen-specific accent colors
// for each concern's icon tile, distinct from the brand palette.
const CONCERN_ROWS: { id: string; titleKey: TranslationKey; hintKey: TranslationKey; icon: SFSymbol; hue: string }[] = [
  { id: "reduce_upf", titleKey: "reduceUpf", hintKey: "reduceUpfHint", icon: "shield", hue: "#2E7268" },
  { id: "avoid_sugar", titleKey: "avoidSugar", hintKey: "avoidSugarHint", icon: "cube", hue: "#C4548F" },
  { id: "weight_calories", titleKey: "weightCalories", hintKey: "weightCaloriesHint", icon: "gauge", hue: "#3E7BD8" },
];

export default function HealthConcerns() {
  const { t } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [hydrating, setHydrating] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // ดึงค่าที่เคยเลือกไว้กลับมาแสดง ไม่งั้นผู้ใช้เข้าหน้านี้ซ้ำจะเห็นปุ่มว่างเปล่า
  // แล้วเข้าใจผิดว่าที่ตั้งค่าสารก่อภูมิแพ้ไว้หายไป — เรื่องนี้เป็นข้อมูลด้านความปลอดภัย
  //
  // พรีฟิลจากทั้ง AsyncStorage (ในเครื่องนี้) และเซิร์ฟเวอร์ (บัญชีเดียวกัน อาจตั้งไว้จากเครื่องอื่น
  // หรือมาจากการเข้าหน้านี้ซ้ำ) แล้วรวมกัน (union) — ไม่ใช่แค่ AsyncStorage อย่างเดียว เพราะ
  // PUT /api/me/allergens เป็น full replace (docs/DECISION_user_allergens.md) ถ้าพรีฟิลจากในเครื่อง
  // อย่างเดียวแล้วเครื่องนี้เพิ่งติดตั้งใหม่ (AsyncStorage ว่างเปล่า) การกด Continue จะเขียนทับ
  // รายการจริงที่มีอยู่แล้วในบัญชีด้วยรายการว่าง/บางส่วนแบบเงียบๆ ทันที — ตรงข้ามกับที่ต้องการ
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      loadProfile().catch(() => ({} as Awaited<ReturnType<typeof loadProfile>>)),
      // ดึงไม่ได้ (เน็ตหลุด ฯลฯ) ก็ถือว่า "ยังไม่รู้ว่าเซิร์ฟเวอร์มีอะไรอยู่แล้ว" เฉยๆ ไม่ใช่เหตุผล
      // ให้บล็อกหน้านี้ — ยังพรีฟิลจาก AsyncStorage ได้ตามปกติ แค่ไม่มี union กับฝั่งเซิร์ฟเวอร์รอบนี้
      getMyAllergens().catch(() => null),
      getMyProfile().catch(() => null),
    ]).then(([profile, serverAllergens, serverProfile]) => {
      if (cancelled) return;
      const localIds = migrateLegacyAllergenIds(profile.allergenIds ?? []);
      const serverIds = serverAllergens ? fromCanonicalAllergens(serverAllergens) : [];
      setSelectedAllergens(Array.from(new Set([...localIds, ...serverIds])));
      setPreferences(profile.preferences ?? serverProfile?.concerns ?? []);
      setHydrating(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function toggleAllergen(id: string) {
    setSelectedAllergens((current) => (current.includes(id) ? current.filter((a) => a !== id) : [...current, id]));
  }

  async function handleContinue() {
    if (hydrating || syncing) return;
    setSyncing(true);
    try {
      await saveProfile({
        preferences,
        allergenIds: selectedAllergens,
        // เก็บเป็นชื่อไทยด้วย เพราะ backend จับคู่ด้วยข้อความตรงๆ ไม่ได้แปลภาษาให้
        allergens: toCanonicalAllergens(selectedAllergens),
      });
    } catch (err) {
      // บันทึกไม่ได้ก็ไม่ควรทำให้ผู้ใช้ติดค้างอยู่หน้านี้ ไปต่อได้เลย
      console.warn("[health-concerns] บันทึกข้อมูลไม่สำเร็จ", err);
    }

    // ข้อนี้สำคัญที่สุดในสามหน้า onboarding — allergensInProduct เทียบกับรายการนี้ตรงๆ
    // (resolveAllergenCheck ใน backend/src/lib/auth.ts) ซิงก์ไม่สำเร็จตรงนี้แปลว่าการ์ดแพ้อาหาร
    // ยังเทียบกับรายการว่างอยู่ต่อไป — ต้องแจ้งเตือนจริง ไม่ใช่ปล่อยผ่านเงียบๆ เหมือนสำเร็จ
    // (ส่งแม้ selectedAllergens ว่างเปล่า — "ผู้ใช้ยืนยันว่าไม่มี" ก็เป็นคำตอบจริงที่ต้องส่งไปเก็บ)
    setSyncing(true);
    await syncOrWarn(t, async () => {
      await putMyAllergens(toCanonicalAllergens(selectedAllergens));
      await putMyProfile({ concerns: preferences });
    });
    setSyncing(false);

    router.replace("/home");
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar
        variant="pushed"
        title=""
        transparent
        back={() => router.back()}
        trailing={<Button title={t("skip")} variant="text" onPress={() => router.replace("/home")} />}
      />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[type("largeTitle"), { color: colors.text1, marginTop: space.xs }]}>
          {t("healthConcernsTitle")}
        </Text>
        <Text style={[type("body"), { color: colors.text2, marginTop: 2 }]}>{t("healthConcernsSubtitle")}</Text>
        <View style={{ height: 1, backgroundColor: colors.hairline, marginTop: 10, marginBottom: space.md }} />

        <View style={{ gap: space.sm }}>
          {/* Reskin wraps each row in its own surface-1 + E1 card (10px/16px padding) — ListRow
              itself has no background, just an 8px built-in vertical padding meant for plain-list
              contexts (e.g. Sheet pickers). Card padding here is 2 (=10-8) so the two don't stack
              into double padding. */}
          {CONCERN_ROWS.map((row) => (
            <Pressable
              key={row.id}
              accessibilityRole="checkbox"
              accessibilityLabel={t(row.titleKey)}
              accessibilityState={{ checked: preferences.includes(row.id), disabled: hydrating || syncing }}
              disabled={hydrating || syncing}
              onPress={() => setPreferences(current => current.includes(row.id) ? current.filter(id => id !== row.id) : [...current, row.id])}
              style={[
                { backgroundColor: colors.surface1, borderRadius: radius.card, paddingVertical: 2, paddingHorizontal: 16,
                  borderWidth: 2, borderColor: preferences.includes(row.id) ? colors.brandPrimary : "transparent" },
                elevation.E1.rn,
              ]}
            >
              <ListRow title={t(row.titleKey)} subtitle={t(row.hintKey)} leading={<ListRowIconTile icon={row.icon} hue={row.hue} />}
                trailing={<Icon name={preferences.includes(row.id) ? "checkmark.circle.fill" : "circle"} size={24} color={colors.brandPrimary} />} />
            </Pressable>
          ))}

          <View
            style={[
              { backgroundColor: colors.surface1, borderRadius: radius.card, paddingTop: 2, paddingHorizontal: 16, paddingBottom: 14 },
              elevation.E1.rn,
            ]}
          >
            <ListRow
              title={t("allergenAlerts")}
              subtitle={t("allergenAlertsHint")}
              leading={<ListRowIconTile icon="exclamationmark.triangle" hue={colors.warning} />}
            />
            <View style={{ height: 1, backgroundColor: colors.hairline, marginTop: 10, marginBottom: space.sm }} />
            <View pointerEvents={hydrating || syncing ? "none" : "auto"}>
              <AllergenChipGrid selected={selectedAllergens} onToggle={toggleAllergen} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingTop: space.md,
          paddingHorizontal: space.xl,
          paddingBottom: Math.max(insets.bottom, space.md),
          backgroundColor: colors.canvas,
        }}
      >
        <Button title={t("continue")} variant="primary" loading={syncing || hydrating} onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
}
