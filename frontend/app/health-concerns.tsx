/**
 * HANDOFF §4, screen 06 — Health Concerns
 * nav (back + Skip) → title → subhead → hairline → 4 concern rows (gap 8), 4th expands
 * to Common Allergens + 8 chips 2-up → sticky Continue
 *
 * Reskin: rows 1–3 are plain (icon tile + title + subtitle, non-toggling display —
 * HANDOFF's states column lists only "default · selected (shown)", the selected state
 * being the allergen chips below, not these 3 rows themselves). Row 4 (Allergen Alerts)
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
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ListRow, ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { ALLERGEN_OPTIONS, fromCanonicalAllergens, toCanonicalAllergens } from "@/lib/allergens";
import { getMyAllergens, putMyAllergens } from "@/lib/api";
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

// 2-per-row like Health Goal's grid, for the same reason: explicit rows give real cross-axis
// stretch, so a chip that wraps to 2 lines (e.g. Shellfish's Thai label) still matches its
// row-mate's height instead of leaving it visibly shorter.
const ALLERGEN_ROWS = [
  [ALLERGEN_OPTIONS[0], ALLERGEN_OPTIONS[1]],
  [ALLERGEN_OPTIONS[2], ALLERGEN_OPTIONS[3]],
  [ALLERGEN_OPTIONS[4], ALLERGEN_OPTIONS[5]],
  [ALLERGEN_OPTIONS[6], ALLERGEN_OPTIONS[7]],
];

export default function HealthConcerns() {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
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
      loadProfile(),
      // ดึงไม่ได้ (เน็ตหลุด ฯลฯ) ก็ถือว่า "ยังไม่รู้ว่าเซิร์ฟเวอร์มีอะไรอยู่แล้ว" เฉยๆ ไม่ใช่เหตุผล
      // ให้บล็อกหน้านี้ — ยังพรีฟิลจาก AsyncStorage ได้ตามปกติ แค่ไม่มี union กับฝั่งเซิร์ฟเวอร์รอบนี้
      getMyAllergens().catch(() => null),
    ]).then(([profile, serverAllergens]) => {
      if (cancelled) return;
      const localIds = profile.allergenIds ?? [];
      const serverIds = serverAllergens ? fromCanonicalAllergens(serverAllergens) : [];
      setSelectedAllergens(Array.from(new Set([...localIds, ...serverIds])));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function toggleAllergen(id: string) {
    setSelectedAllergens((current) => (current.includes(id) ? current.filter((a) => a !== id) : [...current, id]));
  }

  async function handleContinue() {
    try {
      await saveProfile({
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
            <View
              key={row.id}
              style={[
                { backgroundColor: colors.surface1, borderRadius: radius.card, paddingVertical: 2, paddingHorizontal: 16 },
                elevation.E1.rn,
              ]}
            >
              <ListRow title={t(row.titleKey)} subtitle={t(row.hintKey)} leading={<ListRowIconTile icon={row.icon} hue={row.hue} />} />
            </View>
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
            <Text style={[type("caption"), { color: colors.text3, marginBottom: space.xs }]}>
              {t("commonAllergens")}
            </Text>
            {/* Explicit rows, not a flex-wrap grid — same reason as Health Goal's tiles: RN
                doesn't equalize cross-axis size across wrapped lines, so a chip that wraps to
                2 lines (Chip now allows that per typography rule 7) wouldn't stretch its
                row-mate to match without a real row + flex:1. */}
            <View style={{ gap: 6 }}>
              {ALLERGEN_ROWS.map((row, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 6 }}>
                  {row.map((option) => (
                    <Chip
                      key={option.id}
                      style={{ flex: 1 }}
                      label={language === "th" ? option.labelTh : option.labelEn}
                      selected={selectedAllergens.includes(option.id)}
                      onPress={() => toggleAllergen(option.id)}
                    />
                  ))}
                </View>
              ))}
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
        <Button title={t("continue")} variant="primary" loading={syncing} onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
}
