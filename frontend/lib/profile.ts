/**
 * เก็บคำตอบจากหน้า onboarding ไว้ในเครื่อง (AsyncStorage) เสมอ — เร็วและใช้งานได้ก่อนมี session ด้วย
 * ซ้ำกับการซิงก์ขึ้น backend จริง (ดู syncOrWarn ด้านล่าง, PUT /api/me, PUT /api/me/allergens)
 * ไม่ใช่แหล่งข้อมูลตัวจริงตัวเดียวอีกต่อไป (ตัดสินใจแล้วตาม docs/DECISION_user_allergens.md
 * ทางเลือก B — เดิมไฟล์นี้เคยเขียนไว้ว่า "ทีมยังไม่ตกลง" ซึ่งไม่จริงแล้วตั้งแต่ J.7)
 *
 * เก็บสารก่อภูมิแพ้เป็นชื่อไทยตาม CANONICAL_ALLERGENS ไว้แล้ว เพราะเป็นรูปแบบเดียวกับที่ต้องส่งขึ้น
 * เซิร์ฟเวอร์พอดี ไม่ต้องแปลงข้อมูลใหม่ตอนซิงก์
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import { ApiRequestError, getMyProfile } from "./api";
import type { CanonicalAllergen } from "./allergens";
import { useLanguage } from "./i18n";
import type { TranslationKey } from "./i18n/translations";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import type { ProfileResponse } from "./types";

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
  /** false จนกว่า displayName จะ resolve จริงครั้งแรก (สำเร็จหรือพัง ก็ถือว่า resolve แล้ว) — แยกจาก
   * "displayName เป็น null" (ซึ่งแปลว่า resolve แล้วแต่ไม่มีชื่อจริง) เพราะ useDisplayIdentity ด้านล่าง
   * ต้องรู้ว่าตอนนี้ยัง "ไม่รู้" อยู่ไหม ไม่งั้น 3 จอที่ใช้ (Home/Settings/Profile) จะโชว์
   * profileNameFallback วาบก่อนชื่อจริงโหลดเสร็จทุกครั้งที่เปิดแอปใหม่ */
  nameLoaded: boolean;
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
  const [nameLoaded, setNameLoaded] = useState(cachedDisplayName !== undefined);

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
          if (!cancelled) {
            setDisplayName(cachedDisplayName);
            setNameLoaded(true);
          }
        })
        .catch((err) => {
          // 401 จริง (session หมดอายุ) ต้องไม่ mark ว่า "resolve แล้ว" — ถ้า set nameLoaded(true)
          // ตรงนี้ 3 จอที่ใช้ (Home/Settings/Profile) จะโชว์ profileNameFallback เป็นคำตอบที่ยืนยัน
          // แล้วว่า "ไม่มีชื่อ" ทั้งที่ความจริงคือ "ยังไม่รู้เลยเพราะเช็คไม่ได้" — Skeleton ที่ค้างอยู่
          // (ยัง false ต่อไป) ตรงกับความจริงมากกว่า ต่างจาก error อื่น (เน็ตหลุด/server พัง) ที่ยังคง
          // พฤติกรรมเดิม เพราะไม่มีเหตุผลเชื่อว่าลองใหม่จะได้คำตอบต่างไป
          if (err instanceof ApiRequestError && err.code === "unauthorized") return;
          cachedDisplayName = null;
          if (!cancelled) {
            setDisplayName(null);
            setNameLoaded(true);
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return { email, displayName, nameLoaded };
}

/**
 * เรียกตอน sign out เท่านั้น — เคลียร์ cache ด้านบนกลับเป็น "ยังไม่เคย resolve" (undefined)
 *
 * ไม่งั้นสลับบัญชีบนเครื่องเดียวกันโดยไม่ force-quit แอป (เช่นทดสอบหลายบัญชี) จะยังเห็นอีเมล/ชื่อ
 * ของบัญชีเก่าค้างอยู่ที่ Profile/Settings ทันทีหลังล็อกอินบัญชีใหม่ — useCurrentUser ข้ามการ fetch
 * ใหม่ทุกครั้งที่ cachedEmail/cachedDisplayName ไม่ใช่ undefined โดยไม่รู้ว่า session เปลี่ยนไปแล้ว
 */
export function clearCurrentUserCache(): void {
  cachedEmail = undefined;
  cachedDisplayName = undefined;
}

/** ชื่อที่จะโชว์จริง + อักษรย่อสำหรับวงกลม avatar — ห่อ useCurrentUser ไว้เพราะ 3 จอ (07/15/16)
 * ต้องได้ผลลัพธ์เดียวกันเป๊ะ ไม่ใช่คำนวณ fallback เองแยกกันจนหน้าตาไม่ตรงกัน
 *
 * ส่ง nameLoaded ต่อออกไปตรงๆ — ผู้เรียกต้องโชว์ Skeleton แทน name/initial ตอนที่ยัง false ไม่ใช่
 * โชว์ profileNameFallback ("Scanalyze User") ไปก่อนแล้วค่อยสลับเป็นชื่อจริงทีหลัง (เคยเกิดจริงทุก
 * cold start ของ 3 จอนี้ก่อน fix — เป็นเคสเดียวกับ "no goal set" ที่โชว์ก่อน loading เสร็จ) */
export function useDisplayIdentity(): { name: string; initial: string; email: string | null; nameLoaded: boolean } {
  const { t } = useLanguage();
  const { displayName, email, nameLoaded } = useCurrentUser();
  const name = displayName || t("profileNameFallback");
  return { name, initial: name[0]?.toUpperCase() ?? "?", email, nameLoaded };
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

/**
 * คีย์เดียวเดิม (ไม่มี user id ปน) ทำให้สลับบัญชีบนเครื่องเดียวกันเห็นคำตอบของบัญชีก่อนหน้าทันที
 * (พบจริงจากการทดสอบ log out/sign-in — Profile โชว์อายุ/ส่วนสูง/น้ำหนัก/เป้าหมายของบัญชีเก่า) แก้ด้วย
 * การผูกคีย์เข้ากับ user id แทนที่จะ "เคลียร์ตอน sign-in" — ลองแบบหลังแล้วพบปัญหาใหม่: ผู้ใช้เดิม
 * ที่ล็อกอินกลับเข้าบัญชีตัวเองบนเครื่องเดิม (ไม่ได้สลับบัญชี) จะเห็นข้อมูลของตัวเองหายไปทุกครั้งที่
 * ล็อกอินใหม่ เพราะ profile.tsx อ่านค่า 4 เมตริก+เป้าหมายจาก loadProfile() (ในเครื่อง) ล้วนๆ ไม่มีการ
 * ดึงจาก GET /api/me มา rehydrate เลย (ต่างจาก allergens ที่ merge ทั้งสองแหล่ง) — namespace ตาม
 * user id แก้ทั้งสองปัญหาพร้อมกัน: บัญชีอื่นไม่เห็นข้อมูลกัน แต่บัญชีเดิมเห็นข้อมูลตัวเองต่อเนื่อง
 * เรียกจากที่เดิมทุกจุด (health-goal.tsx, about-you.tsx, health-concerns.tsx, profile.tsx) โดยไม่ต้อง
 * แก้ signature ที่ไหนเลย เพราะ resolve user id ไว้ข้างในฟังก์ชันเหล่านี้เอง
 */
async function currentProfileStorageKey(): Promise<string> {
  if (!isSupabaseConfigured()) return `${STORAGE_KEY}.anon`;
  try {
    const { data } = await getSupabase().auth.getSession();
    const userId = data.session?.user.id;
    return userId ? `${STORAGE_KEY}.${userId}` : `${STORAGE_KEY}.anon`;
  } catch {
    return `${STORAGE_KEY}.anon`;
  }
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const key = await currentProfileStorageKey();
    let raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      // เครื่องที่เคยตอบ onboarding ไว้ "ก่อน" รอบนี้ (คีย์ยังไม่มี user id ต่อท้าย) — ย้ายข้อมูลเก่า
      // มาไว้ใต้คีย์ใหม่ครั้งเดียว ไม่งั้นผู้ใช้เดิมจะเห็นคำตอบตัวเองหายไปทันทีที่อัปเดตแอป (อ่านว่าเป็น
      // บั๊กใหม่ ทั้งที่จริงคือข้อมูลเก่าถูกทิ้งไว้ใต้คีย์เก่าเฉยๆ) ปลอดภัยแม้เรียกซ้ำพร้อมกันจากหลายจอ
      // (mount พร้อมกันตอนเปิดแอป) เพราะ copy ไปคีย์ปลายทางเดียวกันซ้ำไม่มีผลเสีย
      const legacyRaw = await AsyncStorage.getItem(STORAGE_KEY);
      if (legacyRaw !== null) {
        await AsyncStorage.setItem(key, legacyRaw);
        await AsyncStorage.removeItem(STORAGE_KEY);
        raw = legacyRaw;
      }
    }
    return raw ? (JSON.parse(raw) as UserProfile) : {};
  } catch {
    // อ่านไม่ได้/ข้อมูลเสีย — เริ่มใหม่ดีกว่าทำแอปพัง
    return {};
  }
}

/** บันทึกทับเฉพาะฟิลด์ที่ส่งมา ฟิลด์อื่นคงเดิม */
export async function saveProfile(patch: UserProfile): Promise<void> {
  const current = await loadProfile();
  const key = await currentProfileStorageKey();
  await AsyncStorage.setItem(key, JSON.stringify({ ...current, ...patch }));
}

/**
 * เรียกตอน sign out เพื่อสุขอนามัย (ไม่ใช่เพื่อกันบัญชีอื่นเห็นข้อมูล — namespacing ด้านบนกันเรื่องนั้น
 * อยู่แล้ว) — ต้องเรียก "ก่อน" auth.signOut() เสมอ ไม่ใช่หลัง เพราะ currentProfileStorageKey() ต้อง
 * อ่าน session ปัจจุบันมาสร้างคีย์ที่จะลบ ถ้าเรียกหลัง signOut() แล้ว session จะหายไปก่อน กลายเป็นลบ
 * คีย์ "anon" ที่ไม่ตรงกับของจริงเลย
 */
export async function clearProfile(): Promise<void> {
  const key = await currentProfileStorageKey();
  await AsyncStorage.removeItem(key);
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
/**
 * คืน boolean บอกว่าสุดท้ายแล้ว sync สำเร็จจริงไหม (true แม้จะสำเร็จตอน retry ไม่ใช่ครั้งแรกก็ตาม,
 * false ถ้าเลือก "ไปต่อเลย" หรือปิด alert ทิ้ง) — เพิ่มมาเพื่อให้ผู้เรียกที่ต้องรู้ผลจริง (เช่น
 * profile.tsx's allergen "pending sync" banner) แยกความสำเร็จจากความล้มเหลวได้ ผู้เรียกเดิมที่ไม่
 * สนใจผลลัพธ์ยังเรียก `await syncOrWarn(...)` เฉยๆ ได้เหมือนเดิมโดยไม่ต้องแก้อะไร
 */
export async function syncOrWarn(t: (key: TranslationKey) => string, sync: () => Promise<void>): Promise<boolean> {
  try {
    await sync();
    return true;
  } catch (err) {
    console.warn("[onboarding] ซิงก์ขึ้น backend ไม่สำเร็จ", err);
    return await new Promise<boolean>((resolve) => {
      // onDismiss กัน promise ค้าง (ปุ่ม Continue โชว์ shimmer ค้างตลอดไปแล้วไปต่อไม่ได้เลย) กรณี
      // alert ถูกปิดโดยไม่ได้กดปุ่มไหนเลย เช่น VoiceOver escape gesture บน iOS — Promise เองรับ
      // resolve() ซ้ำได้อยู่แล้วโดยไม่มีผลข้างเคียง (ครั้งแรกชนะเสมอ) จึงไม่ต้องกัน race เอง
      Alert.alert(
        t("onboardingSyncFailedTitle"),
        t("onboardingSyncFailedBody"),
        [
          { text: t("retry"), onPress: () => resolve(syncOrWarn(t, sync)) },
          { text: t("continueAnyway"), style: "cancel", onPress: () => resolve(false) },
        ],
        { onDismiss: () => resolve(false) }
      );
    });
  }
}

export type OnboardingDestination = "/health-goal" | "/about-you" | "/health-concerns" | "/home";

/**
 * ตัดสินใจว่า session ที่เพิ่งได้มา (login.tsx สำเร็จ หรือ _layout.tsx เจอ session ค้างตอน
 * cold-start) ควรไปหน้าไหนต่อ — อ่านจาก GET /api/me (ProfileResponse) จริง แทนการสมมติว่า
 * "มีบัญชีอยู่แล้ว = ทำ onboarding ครบแล้วเสมอ" (สมมติฐานเดิมที่ทั้งสองจอนี้ใช้มาตั้งแต่ PROMPT J.3
 * — ตอนนั้น GET /api/me ยังไม่มีให้เช็คจริง) สมมติฐานเดิมทำให้ผู้ใช้ที่เริ่ม onboarding ไปครึ่งทาง
 * แล้วแอปถูกปิด/สลับแท็บกลางคัน ไม่มีทางกลับเข้าไปทำต่อได้อีกเลย เพราะทั้ง login และ cold-start
 * ส่งตรงไป /home ไม่ว่าอะไรก็ตาม (ดู PROMPT J.8)
 *
 * เกณฑ์การกลับเข้าไปทำต่อ ไม่ใช่การตรวจทีละฟิลด์ทุกตัวใน about-you เพราะทุกฟิลด์ที่นั่น (age/height/
 * weight/activityLevel) เป็น optional และ Skip ได้โดยไม่ทิ้งร่องรอยอะไรเลย — ไม่มีทาง detect
 * "เคยเห็นจอนี้แล้วแต่เลือกไม่ตอบ" ได้แม่นยำเหมือนกับ allergens (ที่มี allergens_confirmed_at
 * เป็นสัญญาณตรงๆ) จึงใช้เกณฑ์นี้แทน:
 *
 * 1. profile === null (ยังไม่เคยเรียก PUT /api/me สำเร็จเลยสักครั้ง) → /health-goal จุดเริ่มต้นจริง
 * 2. allergensConfirmedAt มีค่า → onboarding เสร็จสมบูรณ์แล้ว → /home ไม่ถามซ้ำอะไรทั้งนั้น
 * 3. มีข้อมูล about-you อย่างน้อย 1 ฟิลด์ → /health-concerns ไม่ว่า goal จะตั้งไว้หรือไม่ก็ตาม
 *    (แก้ PROMPT K.6: เดิมเช็ค !goal ก่อนข้อนี้ ทำให้คนที่ Skip health-goal.tsx แต่กรอก about-you
 *    จริงจัง — goal ยังเป็น null อยู่ — ถูกเด้งกลับไป /health-goal ซ้ำทุกครั้งที่ login ทั้งที่ไปถึง
 *    about-you แล้วจริงๆ ต่างจาก allergens ที่มีสัญญาณ "ยืนยันแล้ว" ตรงๆ goal ไม่มีสัญญาณแบบนั้น
 *    เลย — Skip ของมันไม่เคยเขียนอะไรเลยสักครั้ง (ไม่ใช่แค่ไม่ sync ขึ้น backend แต่ไม่เรียก
 *    saveProfile() ด้วยซ้ำ) จึงต้องใช้หลักฐานที่มีจริง (ข้อมูล about-you) แทนการเช็ค goal ตรงๆ
 *    ก่อนจะรู้ว่าควรเด้งกลับไปเริ่มจาก health-goal ไหม — "เปลี่ยนได้ทุกเมื่อ" ของ K.5 ควรหมายความ
 *    ว่า goal ที่ไม่เคยตอบไม่บล็อกการไปต่อจริงๆ ไม่ใช่แค่บล็อกน้อยลง)
 * 4. goal เป็น null และ about-you ก็ว่างเปล่าทุกฟิลด์ (ข้อ 3 ไม่ผ่าน) → /health-goal ยังไม่เคยทำ
 *    อะไรเลยจริงๆ จุดเริ่มต้นที่ถูกต้อง
 * 5. อื่นๆ (มี goal แล้ว แต่ about-you ทุกฟิลด์ยังว่างเปล่า) → /about-you ขั้นต่อไปที่ยังไม่เคยทำ
 */
export function resolveOnboardingDestination(profile: ProfileResponse | null): OnboardingDestination {
  if (!profile) return "/health-goal";
  if (profile.allergensConfirmedAt) return "/home";

  const hasAboutYouData =
    profile.age !== null ||
    profile.heightCm !== null ||
    profile.weightKg !== null ||
    profile.targetWeightKg !== null ||
    profile.activityLevel !== null;
  if (hasAboutYouData) return "/health-concerns";

  if (!profile.goal) return "/health-goal";
  return "/about-you";
}

/**
 * ห่อ getMyProfile()+resolveOnboardingDestination() พร้อม fallback แบบเดียวกับที่ _layout.tsx
 * ใช้ตอน cold-start เดิม — ดึงมาเป็นฟังก์ชันกลางเพราะตอนนี้มี 3 จุดที่ต้องได้พฤติกรรมเดียวกันเป๊ะ
 * (confirm-email.tsx, reset-password.tsx ตอนผู้ใช้เลือกไม่สลับบัญชี, new-password.tsx หลังตั้ง
 * รหัสผ่านใหม่สำเร็จ) ไม่ใช่ก็อปโค้ด try/catch เดิมซ้ำอีก 3 รอบ
 */
export async function resolveCurrentDestination(): Promise<OnboardingDestination> {
  try {
    return resolveOnboardingDestination(await getMyProfile());
  } catch (err) {
    console.warn("[profile] เช็คสถานะ onboarding ไม่สำเร็จ ไปหน้า Home ตามปกติ", err);
    return "/home";
  }
}
