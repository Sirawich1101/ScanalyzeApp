/**
 * ดึงข้อมูลที่ต้องใช้ร่วมกันทั้ง 3 จอ (07 Home, 08 Adjust Goals, 14 Goal Overview) — เดิมแต่ละจอ
 * ยิงเลข mock เดียวกันแยกกันเอง ตอนนี้ทั้ง 3 จอต้องคำนวณจากโปรไฟล์จริงชุดเดียวกัน (K.6) แยกเป็น
 * hook กลางแทนที่จะก็อปปี้ fetch+compute เดิมซ้ำ 3 รอบ — พลาดจุดเดียวจุดใดจุดหนึ่งจะทำให้ 3 จอ
 * ไม่ตรงกัน (เช่นจอหนึ่งลืม gender แล้วอีกจอไม่ลืม)
 *
 * ไม่แคชข้าม mount แบบ useCurrentUser — เป้าหมาย/มื้อที่กินเปลี่ยนได้บ่อยกว่าอีเมล/ชื่อมาก (แก้ที่
 * Profile หรือ log มื้อใหม่แล้วต้อง refetch จริง) จึงโหลดใหม่ทุกครั้งที่จอกลับมา focus แทน — เดียวกับ
 * meal-log.tsx (screen 13) ทำอยู่แล้ว
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { ApiRequestError, getMealLog, getMyProfile } from "./api";
import { computeNutritionTargets, type NutritionTargetsResult } from "./nutritionTargets";
import type { MealLogResponse, ProfileResponse } from "./types";

export type DailyTargetsStatus = "loading" | "error" | "ready";

export interface DailyTargetsState {
  status: DailyTargetsStatus;
  errorInfo: { code: string; message: string } | null;
  /** null ระหว่าง loading/error เท่านั้น — พร้อมใช้เสมอเมื่อ status เป็น "ready" */
  result: NutritionTargetsResult | null;
  /** ยอดกินจริงของวันนี้ (ตามเวลาไทย) — ใช้คู่กับ result สำหรับ ProgressBar */
  mealLog: MealLogResponse | null;
  /** โปรไฟล์ดิบที่ใช้คำนวณ result — ให้ผู้เรียกอ่านฟิลด์อื่นที่ result ไม่ได้ถืออยู่ (เช่น
   * goal-overview.tsx ต้องรู้ profile.goal เพื่อโชว์ไอคอน/หัวเรื่อง/Recommended Foods ของเป้าหมาย
   * นั้น — nutritionTargets.ts ตั้งใจไม่เก็บ goal id ไว้ใน NutritionTargets เอง เพราะนั่นเป็นข้อมูล
   * metadata ของเป้าหมาย ไม่ใช่ตัวเลขที่คำนวณได้) null ระหว่าง loading/error เหมือน result
   */
  profile: ProfileResponse | null;
  reload: () => void;
}

export function useDailyTargets(): DailyTargetsState {
  const [status, setStatus] = useState<DailyTargetsStatus>("loading");
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [result, setResult] = useState<NutritionTargetsResult | null>(null);
  const [mealLog, setMealLog] = useState<MealLogResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  const load = useCallback(() => {
    setStatus("loading");
    setErrorInfo(null);
    Promise.all([getMyProfile(), getMealLog()])
      .then(([profileRes, log]) => {
        setResult(
          computeNutritionTargets({
            age: profileRes?.age ?? null,
            heightCm: profileRes?.heightCm ?? null,
            weightKg: profileRes?.weightKg ?? null,
            gender: profileRes?.gender ?? null,
            activityLevel: profileRes?.activityLevel ?? null,
            goal: profileRes?.goal ?? null,
          })
        );
        setMealLog(log);
        setProfile(profileRes);
        setStatus("ready");
      })
      .catch((err) => {
        setErrorInfo({
          code: err instanceof ApiRequestError ? err.code : "network_error",
          message: err instanceof ApiRequestError ? err.message : String(err),
        });
        setStatus("error");
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { status, errorInfo, result, mealLog, profile, reload: load };
}
