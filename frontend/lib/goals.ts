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
  /** Goal Overview (screen 14) "Recommended Foods" — 5 rows, static qualitative guidance for
   * this goal, not computed from the user's data (PROMPT K.6). Same rigor as hintKey above:
   * both languages, cited-tone copy, not implying personalization it doesn't do. */
  recommendedFoodKeys: [TranslationKey, TranslationKey, TranslationKey, TranslationKey, TranslationKey];
}

// Hues are literal reskin hex values, not design tokens — each tile gets its own
// screen-specific accent color, distinct from brandPrimary.
export const GOALS: HealthGoalOption[] = [
  {
    id: "lose_weight",
    titleKey: "goalLoseWeight",
    hintKey: "goalLoseWeightHint",
    icon: "target",
    hue: "#E5544B",
    recommendedFoodKeys: [
      "recommendedFoodLoseWeight1",
      "recommendedFoodLoseWeight2",
      "recommendedFoodLoseWeight3",
      "recommendedFoodLoseWeight4",
      "recommendedFoodLoseWeight5",
    ],
  },
  {
    id: "build_muscle",
    titleKey: "goalBuildMuscle",
    hintKey: "goalBuildMuscleHint",
    icon: "dumbbell",
    hue: "#3E7BD8",
    recommendedFoodKeys: [
      "recommendedFoodBuildMuscle1",
      "recommendedFoodBuildMuscle2",
      "recommendedFoodBuildMuscle3",
      "recommendedFoodBuildMuscle4",
      "recommendedFoodBuildMuscle5",
    ],
  },
  {
    id: "maintain_health",
    titleKey: "goalMaintainHealth",
    hintKey: "goalMaintainHealthHint",
    icon: "heart",
    hue: "#2FA35B",
    recommendedFoodKeys: [
      "recommendedFoodMaintainHealth1",
      "recommendedFoodMaintainHealth2",
      "recommendedFoodMaintainHealth3",
      "recommendedFoodMaintainHealth4",
      "recommendedFoodMaintainHealth5",
    ],
  },
  {
    id: "improve_energy",
    titleKey: "goalImproveEnergy",
    hintKey: "goalImproveEnergyHint",
    icon: "bolt",
    hue: "#B8901A",
    recommendedFoodKeys: [
      "recommendedFoodImproveEnergy1",
      "recommendedFoodImproveEnergy2",
      "recommendedFoodImproveEnergy3",
      "recommendedFoodImproveEnergy4",
      "recommendedFoodImproveEnergy5",
    ],
  },
  {
    id: "better_sleep",
    titleKey: "goalBetterSleep",
    hintKey: "goalBetterSleepHint",
    icon: "moon",
    hue: "#6C63C7",
    recommendedFoodKeys: [
      "recommendedFoodBetterSleep1",
      "recommendedFoodBetterSleep2",
      "recommendedFoodBetterSleep3",
      "recommendedFoodBetterSleep4",
      "recommendedFoodBetterSleep5",
    ],
  },
  {
    id: "disease_prevention",
    titleKey: "goalDiseasePrevention",
    hintKey: "goalDiseasePreventionHint",
    icon: "cross.case",
    hue: "#A8509E",
    recommendedFoodKeys: [
      "recommendedFoodDiseasePrevention1",
      "recommendedFoodDiseasePrevention2",
      "recommendedFoodDiseasePrevention3",
      "recommendedFoodDiseasePrevention4",
      "recommendedFoodDiseasePrevention5",
    ],
  },
];
