/**
 * Health goal options — HANDOFF §4 screen 04's 6 tiles.
 * Extracted out of app/health-goal.tsx so app/profile.tsx's "Your Goal" / Change picker
 * (screen 16) can reuse the exact same goal-selection data instead of re-declaring it.
 */
import type { SFSymbol } from "expo-symbols";

import type { TranslationKey } from "@/lib/i18n/translations";

export interface HealthGoalOption {
  id: string;
  titleKey: TranslationKey;
  hintKey: TranslationKey;
  icon: SFSymbol;
  hue: string;
}

// Hues are literal reskin hex values, not design tokens — each tile gets its own
// screen-specific accent color, distinct from brandPrimary.
export const GOALS: HealthGoalOption[] = [
  { id: "lose_weight", titleKey: "goalLoseWeight", hintKey: "goalLoseWeightHint", icon: "target", hue: "#E5544B" },
  { id: "build_muscle", titleKey: "goalBuildMuscle", hintKey: "goalBuildMuscleHint", icon: "dumbbell", hue: "#3E7BD8" },
  { id: "maintain_health", titleKey: "goalMaintainHealth", hintKey: "goalMaintainHealthHint", icon: "heart", hue: "#2FA35B" },
  { id: "improve_energy", titleKey: "goalImproveEnergy", hintKey: "goalImproveEnergyHint", icon: "bolt", hue: "#B8901A" },
  { id: "better_sleep", titleKey: "goalBetterSleep", hintKey: "goalBetterSleepHint", icon: "moon", hue: "#6C63C7" },
  { id: "disease_prevention", titleKey: "goalDiseasePrevention", hintKey: "goalDiseasePreventionHint", icon: "cross.case", hue: "#A8509E" },
];
