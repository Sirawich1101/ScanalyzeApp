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
import type { MealLogResponse } from "./types";

export type DailyTargetsStatus = "loading" | "error" | "ready";

export interface DailyTargetsState {
  status: DailyTargetsStatus;
  errorInfo: { code: string; message: string } | null;
  /** null ระหว่าง loading/error เท่านั้น — พร้อมใช้เสมอเมื่อ status เป็น "ready" */
  result: NutritionTargetsResult | null;
  /** ยอดกินจริงของวันนี้ (ตามเวลาไทย) — ใช้คู่กับ result สำหรับ ProgressBar */
  mealLog: MealLogResponse | null;
  reload: () => void;
}

export function useDailyTargets(): DailyTargetsState {
  const [status, setStatus] = useState<DailyTargetsStatus>("loading");
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [result, setResult] = useState<NutritionTargetsResult | null>(null);
  const [mealLog, setMealLog] = useState<MealLogResponse | null>(null);

  const load = useCallback(() => {
    setStatus("loading");
    setErrorInfo(null);
    Promise.all([getMyProfile(), getMealLog()])
      .then(([profile, log]) => {
        setResult(
          computeNutritionTargets({
            age: profile?.age ?? null,
            heightCm: profile?.heightCm ?? null,
            weightKg: profile?.weightKg ?? null,
            gender: profile?.gender ?? null,
            activityLevel: profile?.activityLevel ?? null,
            goal: profile?.goal ?? null,
          })
        );
        setMealLog(log);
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

  return { status, errorInfo, result, mealLog, reload: load };
}
