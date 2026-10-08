import { normalizeAllergenTags } from "../lib/allergens";
import { normalizeOffScores } from "../routes/productScores";

type OffProduct = Record<string, any>;
export type FoodFamily = { tag: string; en: string; th: string };
// Deliberately bounded: never fall back from soy drinks to all beverages, or
// from yogurt to all dairy. Unsupported families get an honest empty state.
const families: FoodFamily[] = [
  { tag: "en:soy-based-drinks", en: "Soy drinks", th: "เครื่องดื่มถั่วเหลือง" },
  { tag: "en:almond-based-drinks", en: "Almond drinks", th: "เครื่องดื่มอัลมอนด์" },
  { tag: "en:oat-based-drinks", en: "Oat drinks", th: "เครื่องดื่มข้าวโอ๊ต" },
  { tag: "en:milks", en: "Milk", th: "นม" },
  { tag: "en:yogurts", en: "Yogurt", th: "โยเกิร์ต" },
  { tag: "en:breakfast-cereals", en: "Breakfast cereals", th: "ซีเรียลอาหารเช้า" },
  { tag: "en:biscuits", en: "Biscuits", th: "บิสกิต" },
  { tag: "en:chocolates", en: "Chocolate", th: "ช็อกโกแลต" },
  { tag: "en:potato-crisps", en: "Potato crisps", th: "มันฝรั่งทอดกรอบ" },
  { tag: "en:breads", en: "Bread", th: "ขนมปัง" },
  { tag: "en:fruit-juices", en: "Fruit juices", th: "น้ำผลไม้" },
  { tag: "en:colas", en: "Cola", th: "เครื่องดื่มโคล่า" },
  { tag: "en:canned-tuna", en: "Canned tuna", th: "ทูน่ากระป๋อง" },
];
export function foodFamily(product: OffProduct): FoodFamily | null {
  const tags = Array.isArray(product.categories_tags) ? product.categories_tags : [];
  return families.find(family => matchesFamily(tags, family)) ?? null;
}
function matchesFamily(tags: unknown[], family: FoodFamily) {
  // A few legacy OFF records carry this untranslated Dutch taxonomy tag.
  // Recognize the explicit soy tag, never infer a family from a brand/name.
  return tags.includes(family.tag) || (family.tag === "en:soy-based-drinks" && (tags.includes("en:Sojadrink") || tags.includes("nl:sojadrink")));
}
export function gradeRank(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const rank = "ABCDE".indexOf(value.toUpperCase());
  return value.length === 1 && rank >= 0 ? rank : null;
}
export function nutriVersion(product: OffProduct): string | null {
  const v = product.nutriscore_version;
  return v === "2023" || v === "2021" ? v : null;
}
export type Alternative = {
  barcode: string; name: string; brand: string | null; imageUrl: string;
  nutriGrade: string; nutriVersion: string; nova: number | null; greenGrade: string | null;
  allergens: string[]; allergenDataKnown: boolean; sameMarket: boolean;
};
export function selectAlternatives(current: OffProduct, candidates: OffProduct[], family: FoodFamily): Alternative[] {
  const currentRank = gradeRank(current.nutriscore_grade);
  const version = nutriVersion(current);
  if (currentRank === null || !version) return [];
  const seen = new Set<string>([String(current.code)]);
  const market = new Set<string>(Array.isArray(current.countries_tags) ? current.countries_tags : []);
  const selected: Alternative[] = [];
  for (const p of candidates) {
    if (!p || typeof p !== "object" || Array.isArray(p)) continue;
    const barcode = typeof p.code === "string" ? p.code : "";
    const rank = gradeRank(p.nutriscore_grade);
    if (!/^\d{8,14}$/.test(barcode) || seen.has(barcode) || rank === null || rank >= currentRank || nutriVersion(p) !== version) continue;
    if (!Array.isArray(p.categories_tags) || !matchesFamily(p.categories_tags, family)) continue;
    const name = [p.product_name_th, p.product_name_en, p.product_name].find(v => typeof v === "string" && v.trim());
    const imageUrl = [p.image_front_small_url, p.image_front_url].find(v => typeof v === "string" && /^https:\/\/images\.openfoodfacts\.org\//.test(v));
    if (!name || !imageUrl) continue;
    seen.add(barcode);
    selected.push({ barcode, name: name.trim(), brand: typeof p.brands === "string" ? p.brands.trim() || null : null,
      imageUrl, nutriGrade: String(p.nutriscore_grade).toUpperCase(), nutriVersion: version,
      nova: [1, 2, 3, 4].includes(p.nova_group) ? p.nova_group : null,
      greenGrade: normalizeOffScores(p).greenGrade,
      allergens: [...new Set([...normalizeAllergenTags(p.allergens_tags), ...normalizeAllergenTags(p.traces_tags)])],
      // Empty source lists are not proof of no allergens. Conservative filter
      // when the user has allergies, and always show a label-check warning.
      allergenDataKnown: Array.isArray(p.allergens_tags) && p.allergens_tags.length > 0 && typeof p.ingredients_text === "string" && !!p.ingredients_text.trim(),
      sameMarket: Array.isArray(p.countries_tags) && p.countries_tags.some((tag: string) => market.has(tag)),
    });
  }
  return selected.sort((a, b) => Number(b.sameMarket) - Number(a.sameMarket) || gradeRank(a.nutriGrade)! - gradeRank(b.nutriGrade)! || a.barcode.localeCompare(b.barcode)).slice(0, 4);
}

const cache = new Map<string, { expires: number; products: OffProduct[] }>();
const pending = new Map<string, Promise<OffProduct[]>>();
const searches: number[] = [];
let backoffUntil = 0;
export async function searchFamily(family: FoodFamily, betterGrades: string): Promise<OffProduct[]> {
  const key = `${family.tag}:${betterGrades}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.products;
  const inFlight = pending.get(key);
  if (inFlight) return inFlight;
  const now = Date.now();
  while (searches.length && searches[0] <= now - 60000) searches.shift();
  if (now < backoffUntil || searches.length >= 8 || pending.size >= 4) throw new Error("search_busy");
  searches.push(now);
  const request = (async () => {
    const url = new URL("https://world.openfoodfacts.org/api/v2/search");
    url.search = new URLSearchParams({ categories_tags: family.tag, nutrition_grades_tags: betterGrades,
      page_size: "30", page: "1", fields: "code,product_name,product_name_en,product_name_th,brands,image_front_small_url,image_front_url,categories_tags,countries_tags,nutriscore_grade,nutriscore_version,nova_group,ecoscore_grade,allergens_tags,traces_tags,ingredients_text" }).toString();
    const response = await fetch(url, { headers: { "User-Agent": "Scanalyze/1.0 (https://github.com/Sirawich1101/ScanalyzeApp)" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("search_unavailable");
    const body = await response.json();
    if (!Array.isArray(body.products)) throw new Error("search_invalid");
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 3600000, products: body.products });
    return body.products as OffProduct[];
  })().catch(error => { backoffUntil = Date.now() + 60000; throw error; }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}
