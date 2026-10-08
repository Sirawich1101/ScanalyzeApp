import { getMealLog, getMyProfile } from "./api";
import { computeNutritionTargets, type NutritionTargetsResult } from "./nutritionTargets";
import { mealLogResource } from "./readCache";
import type { MealLogResponse, ProfileResponse } from "./types";
import { useCachedResource } from "./useCachedResource";

export type DailyTargetsStatus = "loading" | "error" | "ready";
export interface DailyTargetsState {
  status: DailyTargetsStatus;
  refreshing: boolean;
  savedAt: number | null;
  errorInfo: { code: string; message: string } | null;
  result: NutritionTargetsResult | null;
  mealLog: MealLogResponse | null;
  profile: ProfileResponse | null;
  reload: () => void;
}

/** Shared, account-scoped reads; keep yesterday's meal totals out of today's view. */
export function useDailyTargets(): DailyTargetsState {
  const profile = useCachedResource("profile", getMyProfile);
  const meals = useCachedResource(mealLogResource(), getMealLog);
  const errorInfo = [profile.errorInfo, meals.errorInfo].find(error => error?.code === "unauthorized")
    ?? profile.errorInfo ?? meals.errorInfo;
  const status: DailyTargetsStatus = profile.status === "error" || meals.status === "error" ? "error"
    : profile.status === "ready" && meals.status === "ready" ? "ready" : "loading";
  const raw = profile.data;
  const result = status === "ready" ? computeNutritionTargets({
    age: raw?.age ?? null, heightCm: raw?.heightCm ?? null, weightKg: raw?.weightKg ?? null,
    gender: raw?.gender ?? null, activityLevel: raw?.activityLevel ?? null, goal: raw?.goal ?? null,
  }) : null;
  return {
    status, errorInfo, result, mealLog: status === "ready" ? meals.data ?? null : null,
    profile: status === "ready" ? raw ?? null : null,
    refreshing: profile.refreshing || meals.refreshing,
    savedAt: profile.savedAt && meals.savedAt ? Math.min(profile.savedAt, meals.savedAt) : null,
    reload: () => { profile.reload(); meals.reload(); },
  };
}
