/**
 * นำเข้าสินค้าไทยจาก data dump ของ Open Food Facts เข้า Supabase (master plan Phase 5.3)
 *
 * ⚠️ ทำไมต้องใช้ dump ไม่ใช่ยิง API:
 * เงื่อนไขของ Open Food Facts ระบุว่า "1 API call = 1 real scan by a user" และห้าม scrape
 * การไล่ยิง API เพื่อดึงสินค้าหมื่นรายการจึงผิดเงื่อนไขเขา — ต้องใช้ dump ที่เขาเปิดให้โหลด
 *
 * 📄 ข้อมูลอยู่ภายใต้ Open Database License (ODbL) — แอปต้องแสดงเครดิต Open Food Facts
 *
 * วิธีใช้:
 *   # ลองดูก่อนว่าจะได้อะไรบ้าง — ไม่ต้องมี Supabase key
 *   npm run seed -- --delta --dry-run
 *
 *   # นำเข้าจริง (ต้องมี .env ที่มี SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 *   npm run seed -- --delta
 *   npm run seed -- --file ~/Downloads/openfoodfacts-products.jsonl.gz
 *
 * dump เต็มโหลดที่ https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz (~0.9GB)
 * delta รายวันอยู่ที่ https://static.openfoodfacts.org/data/delta/index.txt (ไฟล์ละ ~20MB)
 */

import "dotenv/config";
import { createReadStream, createWriteStream } from "fs";
import { createGunzip } from "zlib";
import { createInterface } from "readline";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import { tmpdir } from "os";
import { join } from "path";
import { NovaGroup } from "../src/types";

const UA = "Scanalyze/0.1 (student project)";
const DELTA_INDEX = "https://static.openfoodfacts.org/data/delta/index.txt";
const BATCH_SIZE = 500;

interface Stats {
  scanned: number;
  thai: number;
  usable: number;
  skippedNoNova: number;
  allergensVerified: number;
  written: number;
}

/**
 * แถวที่ตรงกับ schema ใหม่ของ products (migrations 004 + 009) — ไม่ใช่ `Product` เดิมจาก `../src/types`
 * (นั่นคือ shape ที่ API คืนให้ frontend, ไม่มี brand/quantity/nutriscore_grade/nutriments ฯลฯ)
 * เก็บ allergens_tags เป็น tag ดิบของ OFF (en:milk แบบนี้) ไม่แปลงเป็นไทยตอน seed — การแปลงเป็น
 * ชื่อไทยเกิดตอน "อ่าน" ใน productLookup.ts's searchSupabase() ไม่ใช่ตอนเขียนที่นี่
 */
interface OffCatalogRow {
  barcode: string;
  nameEn: string | null;
  nameTh: string | null;
  brand: string | null;
  quantity: string | null;
  nutriscoreGrade: string | null;
  novaGroup: NovaGroup;
  ecoscoreGrade: string | null;
  imageUrl: string | null;
  ingredientsTextEn: string | null;
  ingredientsTextTh: string | null;
  allergensTags: string[];
  categoriesTags: string[];
  additivesTags: string[];
  nutriments: Record<string, unknown> | null;
  productQuantity: number | null;
  productQuantityUnit: string | null;
}

/** แปลง 1 บรรทัดใน dump เป็นแถว products ของเรา — คืน null ถ้าใช้ไม่ได้ */
function toProduct(raw: any): OffCatalogRow | null {
  const barcode = raw.code;
  if (!barcode) return null;

  // ไม่มี NOVA group = บอกไม่ได้ว่าแปรรูปแค่ไหน ซึ่งเป็นหัวใจของแอป จึงข้าม (เกณฑ์เดิม ไม่เปลี่ยน)
  const novaGroup = raw.nova_group as NovaGroup | null | undefined;
  if (!novaGroup || novaGroup < 1 || novaGroup > 4) return null;

  // ⚠️ fallback ไปใช้ฟิลด์ทั่วไป (product_name/ingredients_text ไม่ระบุภาษา) เฉพาะฝั่ง _th เท่านั้น
  // ไม่ทำกับ _en — ไฟล์นี้กรอง countries_tags = en:thailand ไว้แล้วก่อนเรียกฟังก์ชันนี้ (ดู main()
  // ด้านล่าง) จึงพอเดาได้ว่าฟิลด์ทั่วไปของสินค้าตลาดไทยน่าจะเป็นภาษาไทย — เดาแบบเดียวกันกับ _en ไม่ได้
  // เพราะไม่มีสัญญาณว่าฟิลด์ทั่วไปเป็นอังกฤษ (ยืนยันจากของจริงตอนแก้ productLookup.ts: บาร์โค้ด
  // 3017620422003 ฟิลด์ทั่วไปเป็นภาษาฝรั่งเศส ทั้งที่ product_name_en มีค่าแยกต่างหากอยู่แล้ว)
  const allergenTags: string[] = raw.allergens_tags ?? [];
  // ใช้ normalization เดียวกับ productLookup.ts's live OFF path: dump เก่าบางแถวเก็บตัวเลขเป็น
  // string และค่าที่ไม่เป็นจำนวนบวกใช้เป็นฐาน "ต่อบรรจุภัณฑ์" ไม่ได้ จึงเก็บ null อย่างตรงไปตรงมา
  const productQuantityRaw =
    typeof raw.product_quantity === "number" ? raw.product_quantity : Number(raw.product_quantity);
  const productQuantity =
    Number.isFinite(productQuantityRaw) && productQuantityRaw > 0 ? productQuantityRaw : null;
  const productQuantityUnit: string | null =
    productQuantity !== null ? raw.product_quantity_unit || null : null;

  return {
    barcode: String(barcode),
    nameEn: raw.product_name_en || null,
    nameTh: raw.product_name_th || raw.product_name || null,
    brand: raw.brands || null,
    quantity: raw.quantity || null,
    nutriscoreGrade: raw.nutriscore_grade ?? null,
    novaGroup,
    ecoscoreGrade: raw.ecoscore_grade ?? null,
    imageUrl: raw.image_url ?? null,
    ingredientsTextEn: raw.ingredients_text_en || null,
    ingredientsTextTh: raw.ingredients_text_th || raw.ingredients_text || null,
    // ว่าง = Open Food Facts ไม่ได้แยกสารก่อภูมิแพ้ไว้ ห้ามตีความว่าไม่มี (เกณฑ์เดิม ไม่เปลี่ยน)
    allergensTags: allergenTags,
    categoriesTags: raw.categories_tags ?? [],
    additivesTags: raw.additives_tags ?? [],
    nutriments: raw.nutriments ?? null,
    productQuantity,
    productQuantityUnit,
  };
}

async function downloadLatestDelta(): Promise<string> {
  const index = await (await fetch(DELTA_INDEX, { headers: { "User-Agent": UA } })).text();
  const latest = index.split("\n")[0].trim();
  if (!latest) throw new Error("อ่านรายการไฟล์ delta ไม่ได้");

  const url = `https://static.openfoodfacts.org/data/delta/${latest}`;
  const dest = join(tmpdir(), latest);
  console.log(`กำลังโหลด ${latest} ...`);

  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok || !res.body) throw new Error(`โหลดไม่สำเร็จ: HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as any), createWriteStream(dest));

  console.log(`โหลดเสร็จ → ${dest}\n`);
  return dest;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const fileIdx = args.indexOf("--file");

  let path: string;
  if (fileIdx !== -1 && args[fileIdx + 1]) path = args[fileIdx + 1];
  else if (args.includes("--delta")) path = await downloadLatestDelta();
  else {
    console.error("ใส่ --delta (โหลดไฟล์ล่าสุดให้) หรือ --file <path> ด้วย");
    console.error("แนะนำให้ลอง --delta --dry-run ก่อน");
    process.exit(1);
  }

  // โหลด Supabase เฉพาะตอนจะเขียนจริง เพื่อให้ --dry-run รันได้โดยไม่ต้องมี key
  let saveBatch: ((rows: OffCatalogRow[]) => Promise<void>) | null = null;
  if (!dryRun) {
    const { supabase } = await import("../src/lib/supabase");
    const syncedAt = new Date().toISOString();
    saveBatch = async (rows) => {
      const { error } = await supabase.from("products").upsert(
        rows.map((p) => ({
          barcode: p.barcode,
          name_en: p.nameEn,
          name_th: p.nameTh,
          brand: p.brand,
          quantity: p.quantity,
          nutriscore_grade: p.nutriscoreGrade,
          nova_group: p.novaGroup,
          ecoscore_grade: p.ecoscoreGrade,
          image_url: p.imageUrl,
          ingredients_text_en: p.ingredientsTextEn,
          ingredients_text_th: p.ingredientsTextTh,
          allergens_tags: p.allergensTags,
          // source เป็น off_bulk เสมอในไฟล์นี้ (ไม่ใช่ gemini) — ใช้เกณฑ์เดิมของ 001 ตรงๆ:
          // ต้องมี allergens_tags อย่างน้อย 1 ตัวถึงจะถือว่า "ตรวจแล้ว" (ว่าง = OFF ไม่ได้ระบุไว้
          // ไม่ใช่ตรวจแล้วไม่พบ) เขียนตรงนี้ ไม่ปล่อยให้ตอนอ่านคำนวณเอาเอง
          allergens_verified: p.allergensTags.length > 0,
          categories_tags: p.categoriesTags,
          additives_tags: p.additivesTags,
          nutriments: p.nutriments,
          product_quantity: p.productQuantity,
          product_quantity_unit: p.productQuantityUnit,
          // ตายตัวเป็น off_bulk เสมอ — สคริปต์นี้คือ path bulk-sync ของ 'off_bulk'/'off_live'
          // ตามที่ migration 004 กำหนดไว้ (ต่างจาก productLookup.ts's searchOpenFoodFacts ที่
          // เขียน off_live ตอนค้นสดทีละบาร์โค้ด)
          source: "off_bulk",
          off_last_synced_at: syncedAt,
        }))
      );
      if (error) throw error;
    };
  }

  const st: Stats = { scanned: 0, thai: 0, usable: 0, skippedNoNova: 0, allergensVerified: 0, written: 0 };
  let batch: OffCatalogRow[] = [];

  const rl = createInterface({
    input: createReadStream(path).pipe(createGunzip()),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line.trim()) continue;

    let raw: any;
    try { raw = JSON.parse(line); } catch { continue; }

    st.scanned++;
    if (!(raw.countries_tags ?? []).includes("en:thailand")) continue;
    st.thai++;

    const product = toProduct(raw);
    if (!product) { st.skippedNoNova++; continue; }

    st.usable++;
    if (product.allergensTags.length > 0) st.allergensVerified++;

    if (saveBatch) {
      batch.push(product);
      if (batch.length >= BATCH_SIZE) {
        await saveBatch(batch);
        st.written += batch.length;
        batch = [];
        process.stdout.write(`\r  เขียนแล้ว ${st.written} รายการ...`);
      }
    }
  }

  if (saveBatch && batch.length) {
    await saveBatch(batch);
    st.written += batch.length;
  }

  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "-");
  console.log(`\n\n─── สรุป${dryRun ? " (ลองดูเฉยๆ ไม่ได้เขียนลงฐานข้อมูล)" : ""} ───`);
  console.log(`อ่านทั้งหมด            ${st.scanned.toLocaleString()}`);
  console.log(`เป็นสินค้าไทย          ${st.thai.toLocaleString()}`);
  console.log(`ใช้ได้ (มี NOVA)       ${st.usable.toLocaleString()}  (${pct(st.usable, st.thai)} ของสินค้าไทย)`);
  console.log(`ข้ามเพราะไม่มี NOVA    ${st.skippedNoNova.toLocaleString()}`);
  console.log(`ในกลุ่มที่ใช้ได้ มีสารก่อภูมิแพ้ระบุไว้  ${st.allergensVerified.toLocaleString()}  (${pct(st.allergensVerified, st.usable)})`);
  if (!dryRun) console.log(`เขียนลง Supabase       ${st.written.toLocaleString()}`);
  console.log(`\n→ เอาตัวเลขนี้ไปอัปเดต docs/PROJECT_STATE.md ด้วย`);
}

main().catch((err) => {
  console.error("\n✗ ล้มเหลว:", err.message);
  process.exit(1);
});
