/**
 * New export, screen 16 — Profile / Account
 * glass nav (back + centered title) → avatar/name/email + Edit → "Your Profile" 2×2
 * metric grid (Age/Height/Current Weight/Target Weight, each with its own pencil) →
 * "Your Goal" row + Change → Settings/Change Password/Change Email card
 *
 * Reached two ways: Settings' Account row, and Home's avatar circle (previously dead —
 * no destination existed at all, not merely a missing onPress). Both land here.
 *
 * The 4 metric tiles reuse UnitField (screen 05's onboarding component) in a small edit
 * sheet per tile, matching the prompt's "not a full re-run of onboarding" instruction —
 * they intentionally don't expose a unit switch here, since Settings' own Units row is a
 * "not available yet" placeholder (the app has no unit-conversion feature to switch to
 * outside onboarding's own convenience toggle).
 *
 * "Change" on Your Goal reuses health-goal.tsx's exact tile grid (via lib/goals.ts) inside
 * a Sheet. The onboarding screen is multi-select (`healthGoals: string[]`); this artboard
 * only ever shows one goal, so Change here is a single-select-and-close, an inferred
 * narrowing of the onboarding behaviour rather than something the prompt specified.
 *
 * "Your Allergens" (PROMPT J.8 item 2) follows the exact same row+Change+Sheet pattern as
 * Your Goal, and reuses AllergenChipGrid — health-concerns.tsx's own onboarding picker,
 * not a second copy of it — since the allergen list is the one piece of onboarding data
 * that's actually safety-critical (resolveAllergenCheck compares against it directly) and
 * onboarding only ever asks the question once. Unlike Your Goal's tap-and-close, this is a
 * multi-select with its own explicit Save (mirrors health-concerns.tsx's Continue button),
 * syncing through the same syncOrWarn()/PUT-api-me-allergens path so a failed save here is
 * just as honest as a failed save during onboarding — never silent, never blocking.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AllergenChipGrid } from "@/components/AllergenChipGrid";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ListRow, ListRowIconTile } from "@/components/ui/ListRow";
import { NavBar } from "@/components/ui/NavBar";
import { Sheet } from "@/components/ui/Sheet";
import { UnitField } from "@/components/ui/UnitField";
import { ACTIVITY_LEVELS, GENDERS } from "@/lib/aboutYouOptions";
import { ALLERGEN_OPTIONS, fromCanonicalAllergens, migrateLegacyAllergenIds, toCanonicalAllergens } from "@/lib/allergens";
import { getMyAllergens, putMyProfile, putMyAllergens } from "@/lib/api";
import { GOALS } from "@/lib/goals";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/translations";
import { loadProfile, saveProfile, syncOrWarn, useDisplayIdentity, type UserProfile } from "@/lib/profile";
import { useAppearance } from "@/lib/theme/AppearanceProvider";
import { elevation, radius, space, withAlpha } from "@/lib/theme/tokens";
import { useType } from "@/lib/theme/useType";

const GOAL_ROWS = [
  [GOALS[0], GOALS[1]],
  [GOALS[2], GOALS[3]],
  [GOALS[4], GOALS[5]],
];

type MetricField = "age" | "height" | "currentWeight" | "targetWeight";

export default function Profile() {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();

  const [profile, setProfile] = useState<UserProfile>({});
  const [editingField, setEditingField] = useState<MetricField | null>(null);
  const [draft, setDraft] = useState("");
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [activitySheetOpen, setActivitySheetOpen] = useState(false);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  // แยกจาก selectedAllergens.length === 0 — ก่อนโหลดเสร็จ selectedAllergens ก็เป็น [] เหมือนกัน
  // แต่ความหมายคนละอย่าง ("ยังไม่รู้" ต่างจาก "รู้แล้วว่าไม่มี") ถ้าไม่แยกจะเห็น "ยังไม่มีรายการ"
  // วาบหนึ่งก่อนสลับเป็นรายการจริงทุกครั้งที่เปิดหน้านี้ — เคสเดียวกับที่ allergens_confirmed_at
  // ต้องแยกจาก user_allergens ว่าง (ดู PROMPT J.8 review)
  const [allergensLoaded, setAllergensLoaded] = useState(false);
  const [allergenSheetOpen, setAllergenSheetOpen] = useState(false);
  const [allergenSyncing, setAllergenSyncing] = useState(false);
  const { name, initial, email } = useDisplayIdentity();

  useEffect(() => {
    let cancelled = false;

    // เดียวกับ health-concerns.tsx's prefill: รวม AsyncStorage (ในเครื่องนี้) กับเซิร์ฟเวอร์
    // (บัญชีเดียวกัน อาจตั้งไว้จากเครื่องอื่น) เข้าด้วยกัน — ไม่ใช่แค่ในเครื่องอย่างเดียว เพราะกด
    // Save ที่นี่จะ PUT /api/me/allergens แบบ full replace เหมือนกัน เครื่องที่เพิ่งติดตั้งใหม่
    // (AsyncStorage ว่าง) ต้องไม่เขียนทับรายการจริงที่มีอยู่แล้วในบัญชีด้วยรายการว่างเงียบๆ
    Promise.all([loadProfile(), getMyAllergens().catch(() => null)]).then(([p, serverAllergens]) => {
      if (cancelled) return;
      setProfile(p);
      const localIds = migrateLegacyAllergenIds(p.allergenIds ?? []);
      const serverIds = serverAllergens ? fromCanonicalAllergens(serverAllergens) : [];
      setSelectedAllergens(Array.from(new Set([...localIds, ...serverIds])));
      setAllergensLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function openEdit(field: MetricField, current: string | undefined) {
    setDraft(current ?? "");
    setEditingField(field);
  }

  async function saveEdit() {
    if (!editingField) return;
    const patch: UserProfile =
      editingField === "age"
        ? { age: draft }
        : editingField === "height"
          ? { heightCm: draft }
          : editingField === "currentWeight"
            ? { currentWeightKg: draft }
            : { targetWeightKg: draft };

    setProfile((prev) => ({ ...prev, ...patch }));
    setEditingField(null);
    try {
      await saveProfile(patch);
    } catch (err) {
      console.warn("[profile] บันทึกข้อมูลไม่สำเร็จ", err);
    }
  }

  async function chooseGoal(id: string) {
    setProfile((prev) => ({ ...prev, healthGoals: [id] }));
    setGoalSheetOpen(false);
    try {
      await saveProfile({ healthGoals: [id] });
    } catch (err) {
      console.warn("[profile] บันทึกเป้าหมายไม่สำเร็จ", err);
    }
    // เดิม sync แค่ AsyncStorage (เหมือนของเดิมก่อน K.6) — goal ตอนนี้ป้อนเข้าสูตร Mifflin-St Jeor
    // โดยตรง (ตัวปรับแคลอรี่ + สัดส่วนโปรตีนต่อกก. per-goal) เปลี่ยนที่นี่แล้วไม่ส่งขึ้น backend
    // จะทำให้ Daily Targets ที่คำนวณจาก GET /api/me ไม่ขยับตามเลย ทั้งที่หน้าจอนี้บอกว่าเปลี่ยนแล้ว
    await syncOrWarn(t, async () => {
      await putMyProfile({ goal: id });
    });
  }

  async function chooseGender(id: string) {
    setProfile((prev) => ({ ...prev, gender: id }));
    setGenderSheetOpen(false);
    try {
      await saveProfile({ gender: id });
    } catch (err) {
      console.warn("[profile] บันทึกเพศไม่สำเร็จ", err);
    }
    await syncOrWarn(t, async () => {
      await putMyProfile({ gender: id });
    });
  }

  async function chooseActivityLevel(id: string) {
    setProfile((prev) => ({ ...prev, activityLevel: id }));
    setActivitySheetOpen(false);
    try {
      await saveProfile({ activityLevel: id });
    } catch (err) {
      console.warn("[profile] บันทึกระดับกิจกรรมไม่สำเร็จ", err);
    }
    await syncOrWarn(t, async () => {
      await putMyProfile({ activityLevel: id });
    });
  }

  function toggleAllergen(id: string) {
    setSelectedAllergens((current) => (current.includes(id) ? current.filter((a) => a !== id) : [...current, id]));
  }

  async function saveAllergens() {
    const canonical = toCanonicalAllergens(selectedAllergens);
    try {
      await saveProfile({ allergenIds: selectedAllergens, allergens: canonical });
    } catch (err) {
      console.warn("[profile] บันทึกสารก่อภูมิแพ้ไม่สำเร็จ (ในเครื่อง)", err);
    }

    setAllergenSyncing(true);
    await syncOrWarn(t, async () => {
      await putMyAllergens(canonical);
    });
    setAllergenSyncing(false);
    setAllergenSheetOpen(false);
  }

  const currentGoal = GOALS.find((g) => g.id === profile.healthGoals?.[0]);
  const currentGender = GENDERS.find((g) => g.id === profile.gender);
  const currentActivity = ACTIVITY_LEVELS.find((a) => a.id === profile.activityLevel);
  const allergenSummary = selectedAllergens
    .map((id) => {
      const option = ALLERGEN_OPTIONS.find((o) => o.id === id);
      return option ? (language === "th" ? option.labelTh : option.labelEn) : id;
    })
    .join(", ");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={["top"]}>
      <NavBar variant="pushed" title={t("profileTitle")} back={() => router.back()} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: space.md, paddingTop: space.lg }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.lg, flex: 1 }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: colors.brandPrimary,
                borderWidth: 2,
                borderColor: colors.hairline,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("title1"), { color: colors.onBrand }]}>{initial}</Text>
            </View>
            {/* flexShrink so a real (unbounded-length) name/email never pushes Edit off-row or
                wraps awkwardly — the old mock values ("Jules"/jules@scanalyze.app) happened to
                always fit, but real session data doesn't come with that guarantee. */}
            <View style={{ flexShrink: 1 }}>
              <Text style={[type("title2"), { color: colors.text1 }]} numberOfLines={1}>
                {name}
              </Text>
              <Text style={[type("subhead"), { color: colors.text2 }]} numberOfLines={1}>
                {email ?? ""}
              </Text>
            </View>
          </View>
          {/* No screen exists to edit the display name/avatar itself — auth is real now, but
              there's no editable-profile-name screen yet (onboarding never wrote display_name).
              Treated as out of scope, same as Change Password/Email below. */}
          <Button title={t("edit")} variant="text" height={32} onPress={() => Alert.alert(t("notAvailableYet"))} />
        </View>

        <Text style={[type("title3"), { color: colors.text1, marginTop: space.xxl, marginBottom: space.md }]}>
          {t("yourProfile")}
        </Text>

        {/* Explicit 2-up rows, not a flex-wrap grid — same reasoning as health-goal.tsx's
            GOAL_ROWS: RN's Yoga doesn't equalize cross-axis size across wrapped lines the
            way CSS grid/flexbox does. */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <MetricTile
              icon="calendar"
              label={t("age")}
              value={profile.age}
              unit={t("metricYears")}
              onEdit={() => openEdit("age", profile.age)}
            />
            <MetricTile
              icon="gauge"
              label={t("height")}
              value={profile.heightCm}
              unit="cm"
              onEdit={() => openEdit("height", profile.heightCm)}
            />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <MetricTile
              icon="dumbbell"
              label={t("currentWeight")}
              value={profile.currentWeightKg}
              unit="kg"
              onEdit={() => openEdit("currentWeight", profile.currentWeightKg)}
            />
            <MetricTile
              icon="target"
              label={t("targetWeight")}
              value={profile.targetWeightKg}
              unit="kg"
              onEdit={() => openEdit("targetWeight", profile.targetWeightKg)}
            />
          </View>
        </View>

        <View
          style={[
            { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 16, marginTop: space.xl },
            elevation.E1.rn,
          ]}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: withAlpha(currentGoal?.hue ?? colors.text3, 0.14),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name={currentGoal?.icon ?? "target"} size={22} color={currentGoal?.hue ?? colors.text3} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote"), { color: colors.text2 }]}>{t("yourGoal")}</Text>
            <Text style={[type("headline"), { color: colors.text1 }]}>
              {currentGoal ? t(currentGoal.titleKey) : "—"}
            </Text>
          </View>
          <Pressable
            onPress={() => setGoalSheetOpen(true)}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, height: 32 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("change")}</Text>
            <Icon name="chevron.right" size={15} color={colors.brandPrimary} />
          </Pressable>
        </View>

        <View
          style={[
            { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 16, marginTop: space.sm },
            elevation.E1.rn,
          ]}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: withAlpha(colors.warning, 0.14),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="exclamationmark.triangle" size={22} color={colors.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote"), { color: colors.text2 }]}>{t("yourAllergens")}</Text>
            <Text style={[type("headline"), { color: colors.text1 }]} numberOfLines={1}>
              {allergensLoaded ? allergenSummary || t("noAllergensSet") : "—"}
            </Text>
          </View>
          <Pressable
            onPress={() => setAllergenSheetOpen(true)}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, height: 32 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("change")}</Text>
            <Icon name="chevron.right" size={15} color={colors.brandPrimary} />
          </Pressable>
        </View>

        {/* Gender + Activity Level (K.6) — เดิมสองฟิลด์นี้ตอบได้แค่ตอน onboarding (about-you.tsx)
            เท่านั้น ไม่มีทางแก้ทีหลังจาก Profile เลย ทั้งที่เป็น 2 ใน 5 ฟิลด์ที่ Daily Targets
            (nutritionTargets.ts) ต้องใช้ — ถ้าใครข้ามตอน onboarding ไว้ ข้อความ "กรอกเพิ่มที่
            Profile" ที่จะโชว์บน 07/08/14 จะเป็นเท็จถ้าไม่มีจุดกรอกจริงตรงนี้ */}
        <View
          style={[
            { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 16, marginTop: space.sm },
            elevation.E1.rn,
          ]}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: withAlpha(colors.text3, 0.14),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="person" size={22} color={colors.text3} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote"), { color: colors.text2 }]}>{t("gender")}</Text>
            <Text style={[type("headline"), { color: colors.text1 }]}>
              {currentGender ? t(currentGender.labelKey) : "—"}
            </Text>
          </View>
          <Pressable
            onPress={() => setGenderSheetOpen(true)}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, height: 32 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("change")}</Text>
            <Icon name="chevron.right" size={15} color={colors.brandPrimary} />
          </Pressable>
        </View>

        <View
          style={[
            { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 16, marginTop: space.sm },
            elevation.E1.rn,
          ]}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: withAlpha(colors.text3, 0.14),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="bolt" size={22} color={colors.text3} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type("footnote"), { color: colors.text2 }]}>{t("activityLevel")}</Text>
            <Text style={[type("headline"), { color: colors.text1 }]}>
              {currentActivity ? t(currentActivity.labelKey) : "—"}
            </Text>
          </View>
          <Pressable
            onPress={() => setActivitySheetOpen(true)}
            style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, height: 32 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("change")}</Text>
            <Icon name="chevron.right" size={15} color={colors.brandPrimary} />
          </Pressable>
        </View>

        <View
          style={{
            backgroundColor: colors.surface1,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.hairline,
            overflow: "hidden",
            marginTop: space.xl,
          }}
        >
          <ListRow
            title={t("settingsTitle")}
            onPress={() => router.push("/settings")}
            trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
            leading={<Icon name="gearshape" size={20} color={colors.text2} />}
          />
          <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />
          <ListRow
            title={t("changePassword")}
            onPress={() => Alert.alert(t("notAvailableYet"))}
            trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
            leading={<Icon name="lock" size={20} color={colors.text2} />}
          />
          <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />
          <ListRow
            title={t("changeEmail")}
            onPress={() => Alert.alert(t("notAvailableYet"))}
            trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
            leading={<Icon name="envelope" size={20} color={colors.text2} />}
          />
        </View>
      </ScrollView>

      <Sheet visible={editingField !== null} onDismiss={() => setEditingField(null)}>
        {editingField ? (
          <View style={{ gap: space.md }}>
            <Text style={[type("headline"), { color: colors.text1 }]}>
              {t(fieldLabelKey(editingField))}
            </Text>
            <UnitField
              value={draft}
              onChange={setDraft}
              unit={editingField === "age" ? t("metricYears") : editingField === "height" ? "cm" : "kg"}
              placeholder={draft}
            />
            <Button title={t("saveChanges")} variant="primary" onPress={saveEdit} />
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={goalSheetOpen} onDismiss={() => setGoalSheetOpen(false)}>
        <View style={{ gap: space.md }}>
          <View>
            <Text style={[type("headline"), { color: colors.text1 }]}>{t("yourGoal")}</Text>
            {/* เดียวกับกรอบคำถามที่ health-goal.tsx ใช้ตอน onboarding (PROMPT K.5) — ให้สอง
                จอที่เลือกเป้าหมายเดียวกันอ่านสอดคล้องกัน ไม่ใช่จอนี้ให้ความรู้สึกว่าเปลี่ยนไม่ได้
                ทั้งที่ตัว Sheet นี้เองคือทางเข้ามาเปลี่ยนอยู่แล้ว */}
            <Text style={[type("footnote"), { color: colors.text2, marginTop: 2 }]}>{t("goalChangeHint")}</Text>
          </View>
          {GOAL_ROWS.map((row, i) => (
            <View key={i} style={{ flexDirection: "row", gap: space.md }}>
              {row.map((goal) => (
                <Card key={goal.id} style={{ flex: 1 }} selected={profile.healthGoals?.[0] === goal.id} onPress={() => chooseGoal(goal.id)}>
                  <ListRowIconTile icon={goal.icon} hue={goal.hue} />
                  <Text style={[type("headline"), { color: colors.text1, marginTop: space.sm }]}>{t(goal.titleKey)}</Text>
                  <Text style={[type("footnote"), { color: colors.text2, marginTop: 2 }]}>{t(goal.hintKey)}</Text>
                </Card>
              ))}
            </View>
          ))}
        </View>
      </Sheet>

      <Sheet visible={allergenSheetOpen} onDismiss={() => setAllergenSheetOpen(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[type("headline"), { color: colors.text1 }]}>{t("yourAllergens")}</Text>
          {/* 14 ชิป + search ตอนนี้สูงเกินจอเครื่องเล็กได้จริง (คำนวณคร่าวๆ ~450px ไม่รวม title/
              ปุ่ม) ต่างจาก Sheet อื่นในแอปที่ยังไม่เคยสูงขนาดนี้มาก่อน — Sheet.tsx เองไม่มี
              ScrollView/maxHeight ในตัว (เนื้อหาแค่ยืดขึ้นเกินขอบจอด้านบนแบบตัดไปเฉยๆ ไม่มีทาง
              scroll ขึ้นไปดู) ห่อเฉพาะกริดด้วย ScrollView+maxHeight ที่นี่ที่เดียว แทนที่จะแก้ Sheet
              กลางที่ใช้ร่วมกับหน้าจออื่นที่เนื้อหาสั้นอยู่แล้วและไม่มีปัญหานี้ — title/ปุ่ม Save ยังอยู่
              นอก ScrollView เสมอเหมือน "sticky Continue" ของ health-concerns.tsx ดังนั้นแตะ Save
              ได้เสมอไม่ว่ากริดจะยาวแค่ไหน */}
          <ScrollView style={{ maxHeight: windowHeight * 0.55 }} keyboardShouldPersistTaps="handled">
            <AllergenChipGrid selected={selectedAllergens} onToggle={toggleAllergen} />
          </ScrollView>
          <Button title={t("saveChanges")} variant="primary" loading={allergenSyncing} onPress={saveAllergens} />
        </View>
      </Sheet>

      <Sheet visible={genderSheetOpen} onDismiss={() => setGenderSheetOpen(false)}>
        <View style={{ gap: space.md }}>
          <View>
            <Text style={[type("headline"), { color: colors.text1 }]}>{t("gender")}</Text>
            {/* เดียวกับ Sheet ของ about-you.tsx เป๊ะๆ — ต้องเห็นเหตุผลนี้ไม่ว่าจะตอบตอน onboarding
                หรือมาแก้ทีหลังจาก Profile ก็ตาม (ดู PROMPT K.6) */}
            <Text style={[type("footnote"), { color: colors.text2, marginTop: 2 }]}>{t("genderNutritionNote")}</Text>
          </View>
          {GENDERS.map((option) => (
            <OptionRow
              key={option.id}
              label={t(option.labelKey)}
              selected={profile.gender === option.id}
              onPress={() => chooseGender(option.id)}
            />
          ))}
        </View>
      </Sheet>

      <Sheet visible={activitySheetOpen} onDismiss={() => setActivitySheetOpen(false)}>
        <View style={{ gap: space.md }}>
          <Text style={[type("headline"), { color: colors.text1 }]}>{t("activityLevel")}</Text>
          {ACTIVITY_LEVELS.map((option) => (
            <OptionRow
              key={option.id}
              label={t(option.labelKey)}
              hint={t(option.hintKey)}
              selected={profile.activityLevel === option.id}
              onPress={() => chooseActivityLevel(option.id)}
            />
          ))}
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

function OptionRow({
  label,
  hint,
  selected,
  onPress,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppearance();

  return (
    <ListRow
      title={label}
      subtitle={hint}
      onPress={onPress}
      trailing={selected ? <Icon name="checkmark" size={18} color={colors.brandPrimary} /> : undefined}
    />
  );
}

function fieldLabelKey(field: MetricField): TranslationKey {
  return field === "age" ? "age" : field === "height" ? "height" : field === "currentWeight" ? "currentWeight" : "targetWeight";
}

function MetricTile({
  icon,
  label,
  value,
  unit,
  onEdit,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
  value: string | undefined;
  unit: string;
  onEdit: () => void;
}) {
  const { colors } = useAppearance();
  const type = useType();

  return (
    <View
      style={[
        { flex: 1, backgroundColor: colors.surface1, borderRadius: radius.card, padding: 12 },
        elevation.E1.rn,
      ]}
    >
      {/* Icon + label + pencil in one row with a single fixed gap, not space-between — space-between
          pinned the pencil to the tile's far right edge, so its distance from the label text tracked
          the label's own length (far away for short labels like "Age", crowding long ones like
          "Current Weight") instead of staying constant. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginBottom: space.xs }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            backgroundColor: colors.surface2,
            borderWidth: 1,
            borderColor: colors.hairline,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={16} color={colors.text2} />
        </View>
        <Text style={[type("subhead"), { color: colors.text2 }]}>{label}</Text>
        <Pressable onPress={onEdit} hitSlop={8} style={({ pressed }) => [{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }, pressed && { opacity: 0.7 }]}>
          <Icon name="pencil" size={13} color={colors.text3} />
        </Pressable>
      </View>
      <Text style={[type("title3"), { color: colors.text1 }]}>
        {value || "—"}
        <Text style={[type("subhead", "600"), { color: colors.text2 }]}> {unit}</Text>
      </Text>
    </View>
  );
}
