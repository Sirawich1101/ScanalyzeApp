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
import { normalizeAllergenTags } from "../src/lib/allergens";
import { Product, NovaGroup, novaGroupToTrafficLight } from "../src/types";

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

/** แปลง 1 บรรทัดใน dump เป็น Product ของเรา — คืน null ถ้าใช้ไม่ได้ */
function toProduct(raw: any): Product | null {
  const barcode = raw.code;
  if (!barcode) return null;

  // ไม่มี NOVA group = บอกไม่ได้ว่าแปรรูปแค่ไหน ซึ่งเป็นหัวใจของแอป จึงข้าม
  const novaGroup = raw.nova_group as NovaGroup | null | undefined;
  if (!novaGroup || novaGroup < 1 || novaGroup > 4) return null;

  const allergenTags: string[] = raw.allergens_tags ?? [];
  const ingredientsText: string =
    raw.ingredients_text_th || raw.ingredients_text || "";

  return {
    barcode: String(barcode),
    name: raw.product_name_th || raw.product_name || "ไม่ทราบชื่อสินค้า",
    imageUrl: raw.image_url ?? null,
    ingredients: ingredientsText
      ? ingredientsText.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
    novaGroup,
    trafficLight: novaGroupToTrafficLight(novaGroup),
    allergensInProduct: normalizeAllergenTags(allergenTags),
    // ว่าง = Open Food Facts ไม่ได้แยกสารก่อภูมิแพ้ไว้ ห้ามตีความว่าไม่มี
    allergensVerified: allergenTags.length > 0,
    source: "openfoodfacts",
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
  let saveBatch: ((rows: Product[]) => Promise<void>) | null = null;
  if (!dryRun) {
    const { supabase } = await import("../src/lib/supabase");
    saveBatch = async (rows) => {
      const { error } = await supabase.from("products").upsert(
        rows.map((p) => ({
          barcode: p.barcode,
          name: p.name,
          image_url: p.imageUrl,
          ingredients: p.ingredients,
          nova_group: p.novaGroup,
          traffic_light_color: p.trafficLight,
          allergens_in_product: p.allergensInProduct,
          allergens_verified: p.allergensVerified,
          source: p.source,
        }))
      );
      if (error) throw error;
    };
  }

  const st: Stats = { scanned: 0, thai: 0, usable: 0, skippedNoNova: 0, allergensVerified: 0, written: 0 };
  let batch: Product[] = [];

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
    if (product.allergensVerified) st.allergensVerified++;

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
