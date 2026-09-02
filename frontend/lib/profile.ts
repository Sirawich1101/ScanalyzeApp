/**
 * เก็บคำตอบจากหน้า onboarding ไว้ในเครื่อง (AsyncStorage)
 *
 * ทำไมยังเก็บแค่ในเครื่อง:
 * ทีมยัง "ยังไม่ตกลง" ว่าหน้าตั้งค่าสารก่อภูมิแพ้จะเขียนลงตาราง user_allergens ยังไง
 * — จะให้ frontend เขียนตรงเข้า Supabase (ขัดกฎที่ว่าข้อมูลต้องผ่าน backend) หรือเพิ่ม API ใหม่
 * ดู `docs/PROJECT_STATE.md` หัวข้อ 4 — คนตัดสินคือ Sirawich
 *
 * ไฟล์นี้จึงทำหน้าที่แค่ "ไม่ให้ข้อมูลที่ผู้ใช้กรอกหายไปเฉยๆ" และเก็บสารก่อภูมิแพ้
 * เป็นชื่อไทยตาม CANONICAL_ALLERGENS ไว้แล้ว ตัดสินใจทางไหนก็ซิงก์ขึ้นเซิร์ฟเวอร์ได้ทันที
 * โดยไม่ต้องแปลงข้อมูลใหม่
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import { getMyProfile } from "./api";
import type { CanonicalAllergen } from "./allergens";
import { useLanguage } from "./i18n";
import type { TranslationKey } from "./i18n/translations";
import { getSupabase, isSupabaseConfigured } from "./supabase";

const STORAGE_KEY = "scanalyze.profile.v1";

/**
 * เดิมหน้า Home/Settings/Profile (screens 07/15/16) โชว์ "Jules" / "jules@scanalyze.app" คงที่
 * (MOCK_USER_NAME/MOCK_USER_EMAIL เดิม) — auth เป็นของจริงแล้ว ต้องดึงอีเมลจริงจาก session และ
 * ชื่อจริงจาก user_profiles.display_name (ผ่าน GET /api/me)
 *
 * display_name เป็น null ได้จริง (onboarding ยังเขียนแค่ AsyncStorage ไม่เคยเขียนขึ้น backend
 * เลย ดู lib/profile.ts's UserProfile ด้านล่าง — ไม่มีฟิลด์ชื่อด้วยซ้ำ) — กรณีนี้ตกไปใช้
 * profileNameFallback (ข้อความกลางๆ ตรงๆ ว่า "ยังไม่รู้จักชื่อ" ไม่ใช่ชื่อปลอมแบบ "Jules")
 * แทนที่จะโชว์อีเมลซ้ำเป็นชื่อ (ที่นี่มักโชว์คู่กับอีเมลอยู่แล้วบรรทัดถัดไป จะกลายเป็นข้อความ
 * เดียวกันซ้ำสองบรรทัด — บั๊กคลาสเดียวกับที่ชื่อสินค้า/ยี่ห้อเคยซ้ำกันในจอ Meal Log)
 */
export interface CurrentUser {
  email: string | null;
  displayName: string | null;
}

// 3 จอ (07/15/16) เรียก useCurrentUser() แยกกัน — Home mount ใหม่ทุกครั้งที่กลับมาที่แท็บ ถ้าไม่
// cache จะยิง auth.getSession()/GET /api/me ซ้ำทุกครั้งที่จอไหนก็ตาม mount โดยไม่มีประโยชน์เพิ่ม
// (ค่าอีเมล/ชื่อไม่เปลี่ยนระหว่าง session) module-level cache นี้ทำให้ mount ที่ 2 เป็นต้นไปอ่านค่า
// ที่ resolve แล้วได้ทันทีจาก useState initializer โดยไม่ต้องรอ fetch ใหม่ — undefined หมายถึง
// "ยังไม่เคย resolve ใน session นี้", null หมายถึง "resolve แล้วแต่ไม่มีค่าจริง" ต้องแยกสองสถานะนี้
// เพราะอีเมล/ชื่อจริงเป็น null ได้ (ไม่ login / ยังไม่มี display_name)
let cachedEmail: string | null | undefined;
let cachedDisplayName: string | null | undefined;

export function useCurrentUser(): CurrentUser {
  const [email, setEmail] = useState<string | null>(cachedEmail ?? null);
  const [displayName, setDisplayName] = useState<string | null>(cachedDisplayName ?? null);

  useEffect(() => {
    let cancelled = false;

    if (cachedEmail === undefined) {
      if (isSupabaseConfigured()) {
        getSupabase()
          .auth.getSession()
          .then(({ data }) => {
            cachedEmail = data.session?.user?.email ?? null;
            if (!cancelled) setEmail(cachedEmail);
          })
          .catch(() => {
            // อ่าน session ไม่ได้ก็ถือว่าไม่รู้อีเมล ไม่ใช่เรื่องที่ต้องทำให้จอพัง
            cachedEmail = null;
          });
      } else {
        cachedEmail = null;
      }
    }

    if (cachedDisplayName === undefined) {
      getMyProfile()
        .then((profile) => {
          cachedDisplayName = profile?.displayName ?? null;
          if (!cancelled) setDisplayName(cachedDisplayName);
        })
        .catch(() => {
          cachedDisplayName = null;
          if (!cancelled) setDisplayName(null);
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return { email, displayName };
}

/** ชื่อที่จะโชว์จริง + อักษรย่อสำหรับวงกลม avatar — ห่อ useCurrentUser ไว้เพราะ 3 จอ (07/15/16)
 * ต้องได้ผลลัพธ์เดียวกันเป๊ะ ไม่ใช่คำนวณ fallback เองแยกกันจนหน้าตาไม่ตรงกัน */
export function useDisplayIdentity(): { name: string; initial: string; email: string | null } {
  const { t } = useLanguage();
  const { displayName, email } = useCurrentUser();
  const name = displayName || t("profileNameFallback");
  return { name, initial: name[0]?.toUpperCase() ?? "?", email };
}

export interface UserProfile {
  age?: string;
  gender?: string;
  heightCm?: string;
  currentWeightKg?: string;
  targetWeightKg?: string;
  activityLevel?: string;
  /** id จาก GOALS ในหน้า health-goal เช่น "lose_weight" — เลือกได้หลายอัน */
  healthGoals?: string[];
  /** @deprecated ของเดิมที่เลือกได้อันเดียว เก็บไว้อ่านข้อมูลเก่าเท่านั้น */
  healthGoal?: string;
  /** id จาก ALLERGEN_OPTIONS — ใช้ตอน render ว่าปุ่มไหนถูกเลือกไว้ */
  allergenIds?: string[];
  /** ⚠️ ชื่อไทยที่ backend ใช้จับคู่จริง — ตัวนี้คือตัวที่ต้องส่งขึ้นเซิร์ฟเวอร์ */
  allergens?: CanonicalAllergen[];
  /**
   * สารก่อภูมิแพ้ที่ผู้ใช้พิมพ์เอง (ไม่มีในรายการมาตรฐาน)
   *
   * ⚠️ ตัวนี้ backend จับคู่ได้เฉพาะตอนที่ชื่อตรงกับที่ Gemini อ่านได้จากฉลากเป๊ะๆ
   * เพราะ matchUserAllergens เทียบข้อความตรงๆ ไม่ได้เข้าใจความหมาย
   * เช่นพิมพ์ "งาดำ" จะไม่ตรงกับ "งา" — ควรบอกผู้ใช้ให้พิมพ์สั้นๆ ตรงๆ
   */
  customAllergens?: string[];
  /** เช่น "reduce_upf" | "avoid_sugar" | "weight_calories" */
  preferences?: string[];
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : {};
  } catch {
    // อ่านไม่ได้/ข้อมูลเสีย — เริ่มใหม่ดีกว่าทำแอปพัง
    return {};
  }
}

/** บันทึกทับเฉพาะฟิลด์ที่ส่งมา ฟิลด์อื่นคงเดิม */
export async function saveProfile(patch: UserProfile): Promise<void> {
  const current = await loadProfile();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...patch }));
}

export async function clearProfile(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/**
 * เรียก sync ขึ้น backend ระหว่าง onboarding (04/05/06 เรียกตัวนี้ตัวเดียวกันหมด ไม่ใช่ทำ error
 * UI แยกกันคนละแบบ) — ไม่สำเร็จก็ไม่ทำให้ค้างอยู่หน้า onboarding ตลอดไป (ต้อง "ไปต่อได้เสมอ")
 * แต่ก็ห้ามเงียบเหมือนสำเร็จ (ตรงนี้คือรูปแบบบั๊กเดิมที่เกิดมาแล้ว 5 ครั้งในโปรเจกต์นี้ — ข้อมูลที่
 * ไม่รู้ว่าบันทึกจริงหรือเปล่า ต้องไม่โชว์เหมือนบันทึกสำเร็จแล้ว)
 *
 * ข้อมูลอยู่ใน AsyncStorage อยู่แล้วเสมอไม่ว่า sync จะสำเร็จไหม (ผู้เรียก saveProfile() ไว้ก่อน
 * เรียกตัวนี้เสมอ) ข้อความเตือนจึงบอกได้ตรงๆ ว่า "ปลอดภัยอยู่ในเครื่องนี้" โดยไม่โกหก
 */
export async function syncOrWarn(t: (key: TranslationKey) => string, sync: () => Promise<void>): Promise<void> {
  try {
    await sync();
  } catch (err) {
    console.warn("[onboarding] ซิงก์ขึ้น backend ไม่สำเร็จ", err);
    await new Promise<void>((resolve) => {
      // onDismiss กัน promise ค้าง (ปุ่ม Continue โชว์ shimmer ค้างตลอดไปแล้วไปต่อไม่ได้เลย) กรณี
      // alert ถูกปิดโดยไม่ได้กดปุ่มไหนเลย เช่น VoiceOver escape gesture บน iOS — Promise เองรับ
      // resolve() ซ้ำได้อยู่แล้วโดยไม่มีผลข้างเคียง (ครั้งแรกชนะเสมอ) จึงไม่ต้องกัน race เอง
      Alert.alert(
        t("onboardingSyncFailedTitle"),
        t("onboardingSyncFailedBody"),
        [
          { text: t("retry"), onPress: () => resolve(syncOrWarn(t, sync)) },
          { text: t("continueAnyway"), style: "cancel", onPress: () => resolve() },
        ],
        { onDismiss: () => resolve() }
      );
    });
  }
}
