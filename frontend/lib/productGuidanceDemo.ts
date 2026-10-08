import type { AnalysisResult } from "./types";
import type { GuidanceDemo } from "../components/ProductGuidance";

// Three individually verified production OFF records, 2026-10-08. This is a
// fixed UI demonstration, not a live search or the user's actual food log.
export const demoProduct: AnalysisResult = {
  barcode: "5411188115533", name: "Soya Vanille", brand: "alpro",
  imageUrl: "https://images.openfoodfacts.org/images/products/541/118/811/5533/front_en.232.200.jpg",
  ingredients: [], ingredientsEn: [], ingredientsTh: [], novaGroup: 4,
  trafficLight: "red", nutriscoreGrade: "C", allergensInProduct: ["ถั่วเหลือง"],
  allergensVerified: true, allergenCheckStatus: "not_logged_in", myAllergenMatches: null,
  upfExplainerEn: "Ultra-processed (NOVA 4)", upfExplainerTh: "อาหารแปรรูปขั้นสูง (NOVA 4)",
  keyNotes: [], nutrimentsAvailable: false,
};
export const guidanceDemo: GuidanceDemo = {
  daily: { lessFavorable: 3, known: 4, unknown: 1, total: 5 },
  guidance: {
    checkedAt: "2026-10-08T00:00:00.000Z", status: "ready",
    category: { tag: "en:soy-based-drinks", en: "Soy drinks", th: "เครื่องดื่มถั่วเหลือง" },
    scores: { found: true, nutriGrade: "C", greenGrade: null, checkedAt: "2026-10-08T00:00:00.000Z",
      details: { nova: 4, additives: [], negative: [], positive: [], co2PerKg: null, category: null, packagingMissing: false, originsMissing: false } },
    alternatives: [
      { barcode: "4056489695363", name: "Soya Unsweetened plant based", brand: "Lidl",
        imageUrl: "https://images.openfoodfacts.org/images/products/405/648/969/5363/front_en.68.200.jpg",
        nutriGrade: "B", nutriVersion: "2023", nova: 4, greenGrade: "A", allergens: ["ถั่วเหลือง"], allergenDataKnown: true, sameMarket: true },
      { barcode: "3229820019604", name: "Soja nature sans sucre ajouté bio", brand: "Bjorg",
        imageUrl: "https://images.openfoodfacts.org/images/products/322/982/001/9604/front_fr.235.200.jpg",
        nutriGrade: "B", nutriVersion: "2023", nova: 4, greenGrade: "A+", allergens: ["ถั่วเหลือง"], allergenDataKnown: true, sameMarket: false },
    ],
  },
};

/** User's Dutch Mill example: actual B / NOVA 4 / Green A, not made-up grades. */
export const dutchMillDemoProduct: AnalysisResult = { ...demoProduct,
  barcode: "8853002305367", name: "DNA Black Soymilk · ดีน่าแบล็ค", brand: "Dutch Mill",
  imageUrl: "https://images.openfoodfacts.org/images/products/885/300/230/5367/front_en.45.200.jpg",
  nutriscoreGrade: "B" };
export const dutchMillDemo: GuidanceDemo = { daily: { lessFavorable: 0, known: 1, unknown: 0, total: 1 },
  guidance: { ...guidanceDemo.guidance, status: "no_better_match", alternatives: [],
    scores: { ...guidanceDemo.guidance.scores, nutriGrade: "B", greenGrade: "A" } } };
