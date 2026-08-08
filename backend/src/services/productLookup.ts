import { supabase } from "../lib/supabase";
import { normalizeAllergenTags } from "../lib/allergens";
import { Product, novaGroupToTrafficLight } from "../types";

// Layer 1: ค้นใน Supabase ก่อน (ข้อมูลที่เคยบันทึกไว้แล้ว)
export async function searchSupabase(barcode: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("barcode", barcode)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    barcode: data.barcode,
    name: data.name,
    imageUrl: data.image_url,
    ingredients: data.ingredients ?? [],
    novaGroup: data.nova_group,
    trafficLight: data.traffic_light_color,
    allergensInProduct: data.allergens_in_product ?? [],
    source: "supabase",
  };
}

// Layer 2: ถ้าไม่เจอใน Supabase ไปค้น Open Food Facts (ฟรี, มีสินค้าไทย)
export async function searchOpenFoodFacts(barcode: string): Promise<Product | null> {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
  if (!res.ok) return null;

  const json = await res.json();
  if (json.status !== 1 || !json.product) return null;

  const p = json.product;
  const novaGroup = (p.nova_group ?? 4) as 1 | 2 | 3 | 4;

  return {
    barcode,
    name: p.product_name || "ไม่ทราบชื่อสินค้า",
    imageUrl: p.image_url ?? null,
    ingredients: p.ingredients_text ? p.ingredients_text.split(",").map((s: string) => s.trim()) : [],
    novaGroup,
    trafficLight: novaGroupToTrafficLight(novaGroup),
    allergensInProduct: normalizeAllergenTags(p.allergens_tags),
    source: "openfoodfacts",
  };
}

// เมื่อเจอจาก Open Food Facts ให้แอบเซฟกลับเข้า Supabase เพื่อให้คนถัดไปได้ผลทันที
export async function saveToSupabase(product: Product): Promise<void> {
  const { error } = await supabase.from("products").upsert({
    barcode: product.barcode,
    name: product.name,
    image_url: product.imageUrl,
    ingredients: product.ingredients,
    nova_group: product.novaGroup,
    traffic_light_color: product.trafficLight,
    allergens_in_product: product.allergensInProduct,
    source: product.source,
  });

  if (error) throw error;
}
