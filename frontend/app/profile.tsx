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
import { Skeleton } from "@/components/ui/Skeleton";
import { UnitField } from "@/components/ui/UnitField";
import { ACTIVITY_LEVELS, GENDERS } from "@/lib/aboutYouOptions";
import { ALLERGEN_OPTIONS, fromCanonicalAllergens, migrateLegacyAllergenIds, toCanonicalAllergens } from "@/lib/allergens";
import { getMyAllergens, putMyProfile, putMyAllergens, type ProfilePatch } from "@/lib/api";
import { GOALS } from "@/lib/goals";
import { useLanguage, type Language } from "@/lib/i18n";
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

/** ช่วงค่าที่สูตร Mifflin-St Jeor (lib/nutritionTargets.ts) ให้ผลลัพธ์ที่มีความหมายจริง — ค่านอก
 * ช่วงนี้ไม่ใช่แค่ "ไม่สมจริง" แต่ทำให้ BMR ที่คำนวณได้ผิดเพี้ยนจนไม่มีความหมาย (เช่นอายุติดลบ)
 * ปฏิเสธตั้งแต่กรอกเข้ามาที่ Sheet นี้เลย ไม่ปล่อยให้ไหลไปเป็น "unsupported"/"incomplete" ที่
 * nutritionTargets.ts จัดการเองไม่ได้ (ทั้งสองสถานะนั้นมีไว้รองรับ null/ค่าที่ไม่รู้จัก ไม่ใช่ตัวเลข
 * ที่รู้ค่าแต่ไร้สาระ) */
const METRIC_RANGES: Record<MetricField, { min: number; max: number; errorKey: TranslationKey }> = {
  age: { min: 1, max: 120, errorKey: "ageInvalidRange" },
  height: { min: 50, max: 250, errorKey: "heightInvalidRange" },
  currentWeight: { min: 20, max: 300, errorKey: "weightInvalidRange" },
  targetWeight: { min: 20, max: 300, errorKey: "weightInvalidRange" },
};

function metricToProfilePatch(field: MetricField, value: number): ProfilePatch {
  return field === "age"
    ? { age: value }
    : field === "height"
      ? { heightCm: value }
      : field === "currentWeight"
        ? { weightKg: value }
        : { targetWeightKg: value };
}

/** เทียบว่าสองรายการมีสมาชิกชุดเดียวกันไหม (ไม่สนลำดับ, ไม่สนตัวซ้ำ) — ใช้ตัดสินว่า local กับ server
 * ตรงกันจริงหรือมี "pending" ค้างอยู่ (ดู PROMPT: allergen divergence fix) เทียบด้วย Set ทั้งคู่ ไม่ใช่
 * length ก่อน — ["milk","milk"] กับ ["milk","egg"] ยาวเท่ากันแต่ไม่ใช่ชุดเดียวกัน เทียบ length ตรงๆ
 * จะพลาดเคสนี้ (migrateLegacyAllergenIds ไม่ได้การันตีว่าไม่มีตัวซ้ำ) */
function sameAllergenSet(a: string[], b: string[]): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const id of setA) {
    if (!setB.has(id)) return false;
  }
  return true;
}

function summarizeAllergenIds(ids: string[], language: Language): string {
  return ids
    .map((id) => {
      const option = ALLERGEN_OPTIONS.find((o) => o.id === id);
      return option ? (language === "th" ? option.labelTh : option.labelEn) : id;
    })
    .join(", ");
}

/** สิ่งที่ backend เช็คจริง (resolveAllergenCheck อ่าน user_allergens ตรงๆ) — "loading" ระหว่างดึง,
 * "error" เมื่อดึงไม่สำเร็จ (ต้องไม่ตีความเป็น "ไม่มีรายการ" — ไม่รู้ค่ากับรู้ว่าว่างเปล่าคนละเรื่องกัน),
 * "loaded" คือค่าจริงที่ backend กำลังใช้อยู่ตอนนี้ */
type ServerAllergenState = { status: "loading" } | { status: "loaded"; ids: string[] } | { status: "error" };

export default function Profile() {
  const { t, language } = useLanguage();
  const { colors } = useAppearance();
  const type = useType();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();

  const [profile, setProfile] = useState<UserProfile>({});
  // false จนกว่า loadProfile() resolve ครั้งแรก — {} ตอนเริ่มต้นแยกไม่ออกจาก "โหลดแล้ว ไม่เคยกรอก
  // อะไรเลยจริงๆ" ทำให้ทุกช่อง (อายุ/ส่วนสูง/น้ำหนัก/เป้าหมาย/เพศ/กิจกรรม) โชว์ "—" วาบตอนเปิดจอ
  // ก่อนข้อมูลจริงมาถึงเสมอ (บั๊กตระกูลเดียวกับ "no goal set" ที่โผล่ก่อน loading จบ)
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [editingField, setEditingField] = useState<MetricField | null>(null);
  const [draft, setDraft] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [activitySheetOpen, setActivitySheetOpen] = useState(false);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  // null = ยังไม่โหลดจาก AsyncStorage เลย ต่างจาก [] ที่แปลว่า "โหลดแล้ว ไม่มีรายการในเครื่องจริง"
  // — ต้องแยกเพราะใช้เทียบกับ serverAllergenState ด้านล่างว่ามี "pending" ค้างอยู่ไหม เทียบกับ null
  // ไม่ได้ความหมายอะไรเลย (ยังไม่รู้จะเทียบกับอะไร)
  const [localAllergenIds, setLocalAllergenIds] = useState<string[] | null>(null);
  // สิ่งที่ backend เช็คจริงตอนนี้ (resolveAllergenCheck อ่านจากที่นี่ตรงๆ) — "Your Allergens" ต้อง
  // โชว์จากตัวนี้เท่านั้น ไม่ใช่ union กับในเครื่องเหมือนเดิม (นั่นคือที่มาของปัญหา "บอกว่าป้องกันอยู่
  // ทั้งที่ยังไม่ถูกเช็คจริง") — local ยังมีหน้าที่จริงอยู่ (syncOrWarn บันทึกในเครื่องก่อนเสมอไม่ให้
  // คำตอบหาย) แต่ต้องแสดงแยกต่างหากพร้อมป้ายกำกับว่ายังไม่ยืนยันว่าบันทึกสำเร็จ ไม่ใช่ผสมเข้าเป็น
  // ก้อนเดียวกับของจริง
  const [serverAllergenState, setServerAllergenState] = useState<ServerAllergenState>({ status: "loading" });
  const [allergenSheetOpen, setAllergenSheetOpen] = useState(false);
  const [allergenSyncing, setAllergenSyncing] = useState(false);
  const [allergenRetrying, setAllergenRetrying] = useState(false);
  const { name, initial, email, nameLoaded } = useDisplayIdentity();

  async function loadServerAllergens() {
    try {
      const ids = await getMyAllergens();
      // null ที่นี่หมายถึง "ไม่ล็อกอิน" ตามที่ getMyAllergens's comment ระบุ — จอนี้เข้าถึงได้เฉพาะ
      // ตอนล็อกอินอยู่แล้วเท่านั้น เกิดขึ้นจริงไม่ได้ แต่ถ้าเกิดขึ้นก็ต้องถือเป็น "ไม่รู้ค่า" เหมือน error
      // ไม่ใช่ "server มีรายการว่างเปล่า" (สองเคสนี้ต้องไม่ปนกันเป็นค่าเดียว — ต้นเหตุของปัญหานี้)
      setServerAllergenState(ids !== null ? { status: "loaded", ids: fromCanonicalAllergens(ids) } : { status: "error" });
    } catch (err) {
      console.warn("[profile] ดึงสารก่อภูมิแพ้จากเซิร์ฟเวอร์ไม่สำเร็จ", err);
      setServerAllergenState({ status: "error" });
    }
  }

  useEffect(() => {
    let cancelled = false;

    loadProfile().then((p) => {
      if (cancelled) return;
      setProfile(p);
      setProfileLoaded(true);
      const localIds = migrateLegacyAllergenIds(p.allergenIds ?? []);
      setLocalAllergenIds(localIds);
      setSelectedAllergens(localIds);
    });
    loadServerAllergens();

    return () => {
      cancelled = true;
    };
  }, []);

  // "error" ต้องนับเป็น pending ด้วยถ้ามีของในเครื่องอยู่ ไม่ใช่แค่ "loaded" ที่ไม่ตรงกัน — เทสต์ที่ผู้ใช้
  // ระบุไว้คือ บังคับ sync ล้มเหลว → force quit → เปิดใหม่ → เครือข่ายแบบเดียวกันที่ทำให้ sync ล้มเหลวก็
  // มักทำให้ loadServerAllergens() ที่ดึงตอนเปิดแอปใหม่ล้มเหลวด้วย (status จะเป็น "error" ไม่ใช่ "loaded")
  // ถ้าเงื่อนไขนี้เช็คเฉพาะ "loaded" แถบเตือนจะหายไปพอดีตอนที่มันสำคัญที่สุด — ไม่นับตอน "loading" เพราะ
  // นั่นแค่กำลังโหลดตามปกติตอนเปิดจอครั้งแรก ยังไม่รู้ว่าจะเจอ error หรือเปล่า ยังสรุปว่า "pending" ไม่ได้
  const hasPendingAllergenChange =
    localAllergenIds !== null &&
    localAllergenIds.length > 0 &&
    serverAllergenState.status !== "loading" &&
    (serverAllergenState.status === "error" || !sameAllergenSet(localAllergenIds, serverAllergenState.ids));

  function openEdit(field: MetricField, current: string | undefined) {
    setDraft(current ?? "");
    setEditError(null);
    setEditingField(field);
  }

  async function saveEdit() {
    // จับค่าไว้ในตัวแปร local ตั้งแต่ต้นฟังก์ชัน ไม่ใช่ใช้ editingField (state ตัวนอก) ต่อไปเรื่อยๆ
    // หลัง setEditingField(null) ด้านล่าง — แม้ในทางเทคนิค closure ของฟังก์ชันนี้จะยังจับค่าตอนเรียก
    // ไว้ถูกต้องอยู่แล้ว (ไม่ใช่ bug จริง) แต่การอ่านโค้ดต่อจากบรรทัดที่เพิ่ง set เป็น null ไปแล้วว่า
    // "ยังจะใช้ได้อยู่นะ" ทำให้ตรวจสอบยาก เปลี่ยนเป็นตัวแปร const ตัดความกำกวมนี้ทิ้งไปเลย
    const field = editingField;
    if (!field) return;
    const range = METRIC_RANGES[field];
    const num = Number(draft);
    // ปฏิเสธที่นี่เลย ไม่ใช่บันทึกค่าไร้สาระแล้วปล่อยให้ nutritionTargets.ts เจอทีหลัง — สูตรนั้น
    // ไม่มีสถานะรองรับ "ตอบแล้วแต่ตอบมั่ว" (มีแค่ incomplete กับ unsupported_sex ซึ่งเป็นคนละเคส)
    // ค่าแบบนี้จะไหลผ่านไปกลายเป็น Daily Target ที่คำนวณจากอายุติดลบหรือส่วนสูง 900 ซม.แบบเงียบๆ
    if (!draft.trim() || !Number.isFinite(num) || num < range.min || num > range.max) {
      setEditError(t(range.errorKey));
      return;
    }
    setEditError(null);

    const patch: UserProfile =
      field === "age"
        ? { age: draft }
        : field === "height"
          ? { heightCm: draft }
          : field === "currentWeight"
            ? { currentWeightKg: draft }
            : { targetWeightKg: draft };

    setProfile((prev) => ({ ...prev, ...patch }));
    setEditingField(null);
    try {
      await saveProfile(patch);
    } catch (err) {
      // เดิมกลืน error นี้เงียบๆ ไม่บอกผู้ใช้เลย — ค่าที่ไม่รู้ว่าบันทึกจริงหรือเปล่าต้องไม่เนียนเหมือน
      // บันทึกสำเร็จ (กฎเดิมของโปรเจกต์นี้ที่ syncOrWarn ใช้อยู่แล้ว แต่ผู้เขียนโค้ดเดิมของฟังก์ชันนี้
      // ไม่ได้ทำตาม)
      console.warn("[profile] บันทึกข้อมูลในเครื่องไม่สำเร็จ", err);
      Alert.alert(t("profileSaveFailedLocalTitle"), t("profileSaveFailedLocalBody"));
    }

    // ค่าเดียวกับที่เพิ่งตรวจสอบแล้วว่าอยู่ในช่วงที่สูตรใช้ได้จริงด้านบน — ไม่ใช่ draft ดิบที่ยังไม่แปลง
    // เป็นตัวเลข ก่อนหน้านี้ฟังก์ชันนี้เขียนแค่ AsyncStorage เฉยๆ ไม่เคยส่งขึ้น backend เลยแม้แต่ครั้ง
    // เดียว ทั้งที่ 4 ฟิลด์นี้คือ input ตรงๆ ของสูตร Mifflin-St Jeor (nutritionTargets.ts) — Daily
    // Targets ทั้งแอปจึงไม่เคยขยับตามการแก้ไขที่นี่เลย ทั้งที่จอบอกว่าบันทึกแล้ว
    await syncOrWarn(t, async () => {
      await putMyProfile(metricToProfilePatch(field, num));
    });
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
    // อัปเดตทันทีไม่ว่าการเขียนในเครื่องข้างบนจะสำเร็จไหม — ค่าที่ตั้งใจบันทึกคือ selectedAllergens
    // อยู่แล้ว ใช้ตัวนี้เทียบกับ serverAllergenState ด้านล่างเพื่อรู้ว่ามี "pending" ค้างอยู่ไหม
    setLocalAllergenIds(selectedAllergens);

    setAllergenSyncing(true);
    const synced = await syncOrWarn(t, async () => {
      await putMyAllergens(canonical);
    });
    setAllergenSyncing(false);
    // sync สำเร็จจริง (นับรวมกรณีกด "ลองใหม่" ใน alert แล้วสำเร็จ) ค่อยถือว่า server ตรงกับที่เพิ่ง
    // บันทึกแล้ว — ถ้าเลือก "ไปต่อเลย" หรือปิด alert ทิ้ง serverAllergenState ยังคงค่าเดิม (ไม่ตรงกับ
    // local ที่เพิ่งอัปเดต) แปลว่า hasPendingAllergenChange จะเป็น true ทันที ให้แถบเตือนโผล่ขึ้นมาเอง
    if (synced) {
      setServerAllergenState({ status: "loaded", ids: selectedAllergens });
    }
    setAllergenSheetOpen(false);
  }

  /** ปุ่ม "บันทึกตอนนี้" บนแถบเตือน pending — ลองส่ง localAllergenIds (คำตอบล่าสุดในเครื่อง) ขึ้น
   * เซิร์ฟเวอร์อีกครั้ง โดยไม่ต้องเปิด Sheet ใหม่เลย ต่างจาก dialog ที่ปิดไปแล้วไม่เหลือร่องรอยอะไร —
   * แถบนี้คงอยู่จนกว่า local กับ server จะตรงกันจริง ไม่ใช่แค่จนกว่าจะปิด dialog */
  async function retryAllergenSync() {
    if (localAllergenIds === null) return;
    const canonical = toCanonicalAllergens(localAllergenIds);
    setAllergenRetrying(true);
    const synced = await syncOrWarn(t, async () => {
      await putMyAllergens(canonical);
    });
    setAllergenRetrying(false);
    if (synced) {
      setServerAllergenState({ status: "loaded", ids: localAllergenIds });
    }
  }

  const currentGoal = GOALS.find((g) => g.id === profile.healthGoals?.[0]);
  const currentGender = GENDERS.find((g) => g.id === profile.gender);
  const currentActivity = ACTIVITY_LEVELS.find((a) => a.id === profile.activityLevel);
  // ต้องมาจาก serverAllergenState เท่านั้น — คือสิ่งที่ backend เช็คจริงตอนนี้ (ดูคอมเมนต์ที่ประกาศ
  // type ด้านบน) ไม่ใช่ selectedAllergens ซึ่งเป็นแค่ draft ที่กำลังแก้ใน Sheet
  const allergenSummary = serverAllergenState.status === "loaded" ? summarizeAllergenIds(serverAllergenState.ids, language) : "";
  const pendingAllergenSummary = hasPendingAllergenChange ? summarizeAllergenIds(localAllergenIds!, language) : "";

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
              {/* nameLoaded gate — เดิมโชว์อักษรย่อของ profileNameFallback วาบก่อนชื่อจริงโหลดเสร็จ
                  ทุก cold start (บั๊กตระกูลเดียวกับ "no goal set" ที่โผล่ก่อน loading จบ) */}
              {nameLoaded ? (
                <Text style={[type("title1"), { color: colors.onBrand }]}>{initial}</Text>
              ) : (
                <Skeleton width={24} height={24} radius={12} />
              )}
            </View>
            {/* flexShrink so a real (unbounded-length) name/email never pushes Edit off-row or
                wraps awkwardly — the old mock values ("Jules"/jules@scanalyze.app) happened to
                always fit, but real session data doesn't come with that guarantee. */}
            <View style={{ flexShrink: 1, gap: nameLoaded ? 0 : 4 }}>
              {nameLoaded ? (
                <Text style={[type("title2"), { color: colors.text1 }]} numberOfLines={1}>
                  {name}
                </Text>
              ) : (
                <Skeleton width={140} height={22} radius={6} />
              )}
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
              loading={!profileLoaded}
            />
            <MetricTile
              icon="gauge"
              label={t("height")}
              value={profile.heightCm}
              unit="cm"
              onEdit={() => openEdit("height", profile.heightCm)}
              loading={!profileLoaded}
            />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <MetricTile
              icon="dumbbell"
              label={t("currentWeight")}
              value={profile.currentWeightKg}
              unit="kg"
              onEdit={() => openEdit("currentWeight", profile.currentWeightKg)}
              loading={!profileLoaded}
            />
            <MetricTile
              icon="target"
              label={t("targetWeight")}
              value={profile.targetWeightKg}
              unit="kg"
              onEdit={() => openEdit("targetWeight", profile.targetWeightKg)}
              loading={!profileLoaded}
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
            {/* profileLoaded gate — เดิมโชว์ "—" วาบก่อน loadProfile() resolve เสมอ แยกไม่ออกจาก
                "โหลดแล้ว ไม่เคยตั้งเป้าหมายจริงๆ" (บั๊กตระกูลเดียวกับ goal-overview.tsx) */}
            {profileLoaded ? (
              <Text style={[type("headline"), { color: colors.text1 }]}>
                {currentGoal ? t(currentGoal.titleKey) : "—"}
              </Text>
            ) : (
              <Skeleton width={100} height={19} radius={5} />
            )}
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
            { backgroundColor: colors.surface1, borderRadius: radius.card, padding: 16, marginTop: space.sm },
            elevation.E1.rn,
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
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
              {/* ต้องมาจาก serverAllergenState เท่านั้น — คือรายการที่ resolveAllergenCheck (backend)
                  เช็คจริงตอนนี้ ไม่ใช่ union กับในเครื่องเหมือนเดิม ซึ่งเคยทำให้จอนี้บอกว่า "ป้องกันอยู่"
                  ทั้งที่ยังไม่ถูกเช็คจริงถ้า sync ก่อนหน้าล้มเหลวแบบเงียบๆ */}
              <Text style={[type("headline"), { color: serverAllergenState.status === "error" ? colors.warning : colors.text1 }]} numberOfLines={1}>
                {serverAllergenState.status === "loading"
                  ? "—"
                  : serverAllergenState.status === "error"
                    ? t("allergensCouldNotVerify")
                    : allergenSummary || t("noAllergensSet")}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setSelectedAllergens(localAllergenIds ?? []);
                setAllergenSheetOpen(true);
              }}
              style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 2, height: 32 }, pressed && { opacity: 0.7 }]}
            >
              <Text style={[type("subhead", "600"), { color: colors.brandPrimary }]}>{t("change")}</Text>
              <Icon name="chevron.right" size={15} color={colors.brandPrimary} />
            </Pressable>
          </View>

          {serverAllergenState.status === "error" ? (
            <Pressable onPress={loadServerAllergens} style={({ pressed }) => [{ marginTop: space.sm }, pressed && { opacity: 0.7 }]}>
              <Text style={[type("footnote", "600"), { color: colors.brandPrimary }]}>{t("retry")}</Text>
            </Pressable>
          ) : null}

          {/* Pending: local (เพิ่งบันทึกในเครื่อง) ต่างจาก server (สิ่งที่เช็คจริง) — ต้องเห็นได้ทันที
              และอยู่ต่อเนื่องจนกว่าจะ sync สำเร็จจริง ไม่ใช่แค่จนกว่าจะปิด alert ที่เคยเตือนไปครั้งเดียว
              แล้วไม่เหลือร่องรอย (ทดสอบ: บังคับ sync ล้มเหลว → กด "ไปต่อเลย" → force quit แอป →
              เปิดใหม่ → แถบนี้ต้องยังโผล่อยู่ เพราะเทียบจากสองแหล่งที่ persist ทั้งคู่จริง ไม่ใช่ธงในหน่วยความจำ) */}
          {hasPendingAllergenChange ? (
            <View style={{ marginTop: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.hairline }}>
              <Text style={[type("footnote"), { color: colors.warning, marginBottom: space.xs }]}>
                {t("allergensPendingPrefix")}
                {pendingAllergenSummary || t("noAllergensSet")}
                {t("allergensPendingSuffix")}
              </Text>
              <Button
                title={t("allergensRetrySync")}
                variant="text"
                height={28}
                loading={allergenRetrying}
                onPress={retryAllergenSync}
              />
            </View>
          ) : null}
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
            {profileLoaded ? (
              <Text style={[type("headline"), { color: colors.text1 }]}>
                {currentGender ? t(currentGender.labelKey) : "—"}
              </Text>
            ) : (
              <Skeleton width={80} height={19} radius={5} />
            )}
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
            {profileLoaded ? (
              <Text style={[type("headline"), { color: colors.text1 }]}>
                {currentActivity ? t(currentActivity.labelKey) : "—"}
              </Text>
            ) : (
              <Skeleton width={90} height={19} radius={5} />
            )}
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
          {/* ListRow เองไม่มี horizontal padding ในตัว (แต่ละจอที่เรียกใช้มี container คนละแบบ
              คนละระยะขอบกันไป — ดูหมายเหตุที่ ListRow.tsx) การ์ดนี้มี overflow: "hidden" +
              borderRadius แต่ลืมใส่ padding ให้ตัวแถวเอง เหลือแค่เส้นคั่นที่มี marginHorizontal:
              space.xl ทำให้ทั้งข้อความและ chevron ชิดขอบการ์ดจนโดนมุมโค้งตัดพอดี (แจ้งบั๊กจริง
              จาก build บนอุปกรณ์) — ห่อแต่ละแถวด้วย padding เท่าที่เส้นคั่นใช้อยู่แล้ว */}
          <View style={{ paddingHorizontal: space.xl }}>
            <ListRow
              title={t("settingsTitle")}
              onPress={() => router.push("/settings")}
              trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
              leading={<Icon name="gearshape" size={20} color={colors.text2} />}
            />
          </View>
          <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />
          <View style={{ paddingHorizontal: space.xl }}>
            <ListRow
              title={t("changePassword")}
              onPress={() => Alert.alert(t("notAvailableYet"))}
              trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
              leading={<Icon name="lock" size={20} color={colors.text2} />}
            />
          </View>
          <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: space.xl }} />
          <View style={{ paddingHorizontal: space.xl }}>
            <ListRow
              title={t("changeEmail")}
              onPress={() => Alert.alert(t("notAvailableYet"))}
              trailing={<Icon name="chevron.right" size={17} color={colors.text3} />}
              leading={<Icon name="envelope" size={20} color={colors.text2} />}
            />
          </View>
        </View>
      </ScrollView>

      <Sheet
        visible={editingField !== null}
        onDismiss={() => {
          setEditingField(null);
          setEditError(null);
        }}
      >
        {editingField ? (
          <View style={{ gap: space.md }}>
            <Text style={[type("headline"), { color: colors.text1 }]}>
              {t(fieldLabelKey(editingField))}
            </Text>
            <UnitField
              value={draft}
              onChange={(next) => {
                setDraft(next);
                if (editError) setEditError(null);
              }}
              unit={editingField === "age" ? t("metricYears") : editingField === "height" ? "cm" : "kg"}
              placeholder={draft}
            />
            {editError ? (
              <Text style={[type("footnote", "600"), { color: colors.danger }]}>{editError}</Text>
            ) : null}
            <Button title={t("saveChanges")} variant="primary" disabled={!draft.trim()} onPress={saveEdit} />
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
  loading,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
  value: string | undefined;
  unit: string;
  onEdit: () => void;
  /** true ก่อน loadProfile() resolve ครั้งแรก — ต้องแยกจาก value ว่างจริง (ยังไม่เคยกรอก) ไม่งั้น
   * ทุกช่องโชว์ "—" วาบตอนเปิดจอก่อนข้อมูลจริงมาถึงเสมอ (บั๊กตระกูลเดียวกับ "no goal set") */
  loading?: boolean;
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
      {loading ? (
        <Skeleton width={64} height={22} radius={6} />
      ) : (
        <Text style={[type("title3"), { color: colors.text1 }]}>
          {value || "—"}
          <Text style={[type("subhead", "600"), { color: colors.text2 }]}> {unit}</Text>
        </Text>
      )}
    </View>
  );
}
