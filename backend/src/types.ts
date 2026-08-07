export type NovaGroup = 1 | 2 | 3 | 4;
export type TrafficLight = "green" | "yellow" | "red";

export interface Product {
  barcode: string;
  name: string;
  imageUrl: string | null;
  ingredients: string[];
  novaGroup: NovaGroup;
  trafficLight: TrafficLight;
  allergensFound: string[];
  source: "supabase" | "openfoodfacts" | "gemini";
}

export function novaGroupToTrafficLight(nova: NovaGroup): TrafficLight {
  if (nova <= 1) return "green";
  if (nova <= 2) return "yellow";
  return "red";
}
