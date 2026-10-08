import type { AnalysisResult, AnalyzeLabelResponse } from "./types";

export function labelAnalysis(response: AnalyzeLabelResponse, fallbackName: string, context?: AnalysisResult | null): AnalysisResult {
  return {
    source: "label", barcode: context?.barcode ?? null,
    name: response.productName || context?.name || fallbackName,
    brand: response.brand || context?.brand || null, imageUrl: context?.imageUrl ?? null,
    ingredients: response.ingredients, ingredientsEn: response.ingredients, ingredientsTh: response.ingredients,
    novaGroup: response.novaGroup, trafficLight: response.trafficLight, nutriscoreGrade: null,
    allergensInProduct: response.allergensInProduct, allergensVerified: response.allergensVerified,
    allergenCheckStatus: response.allergenCheckStatus, myAllergenMatches: response.myAllergenMatches,
    upfExplainerEn: response.upfExplainerEn, upfExplainerTh: response.upfExplainerTh,
    keyNotes: response.keyNotes, nutrimentsAvailable: response.nutrimentsAvailable,
    rawText: response.rawText, confidence: response.confidence,
    labelLogToken: response.labelLogToken, labelNutrition: response.labelNutrition ?? null,
  };
}
export function needsLabel(result: AnalysisResult) {
  return result.source !== "label" && !result.labelLogToken && (!result.nutrimentsAvailable || result.novaGroup === null || !result.allergensVerified);
}
