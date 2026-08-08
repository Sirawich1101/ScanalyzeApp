/**
 * เช็คว่าสินค้าไทยจริงมีข้อมูลใน Open Food Facts ครบแค่ไหน (Layer 2)
 *
 * ใช้ยังไง — ไม่ต้องมี Supabase หรือ key ใดๆ ทั้งสิ้น รันได้เลย:
 *   cd backend
 *   npx ts-node scripts/check-barcodes.ts 8851959131015 8850987130014 ...
 *
 * หรือใส่บาร์โค้ดในไฟล์ (บรรทัดละตัว) แล้ว:
 *   npx ts-node scripts/check-barcodes.ts --file barcodes.txt
 *
 * ทำไมต้องรันอันนี้ก่อน: master plan สมมติว่า Open Food Facts มีสินค้าไทย 10,856+ รายการ
 * ถ้าจริง → Layer 2 แบกงานส่วนใหญ่ Layer 3 (ถ่ายรูป) เป็นแค่ตัวสำรอง
 * ถ้าไม่จริง → ผู้ใช้จะต้องถ่ายรูปแทบทุกครั้ง ซึ่งเปลี่ยนลำดับความสำคัญของทั้งโปรเจกต์
 * ต้องรู้ตั้งแต่ตอนนี้ ไม่ใช่ตอน Phase 5
 */

import { readFileSync } from "fs";

const UA = "Scanalyze/0.1 (student project)";

interface Row {
  barcode: string;
  found: boolean;
  name?: string;
  nova?: number;
  hasIngredients: boolean;
  allergenCount: number;
}

async function lookup(barcode: string): Promise<Row> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,nova_group,allergens_tags,ingredients_text`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const json: any = await res.json();

    if (json.status !== 1 || !json.product) {
      return { barcode, found: false, hasIngredients: false, allergenCount: 0 };
    }

    const p = json.product;
    return {
      barcode,
      found: true,
      name: p.product_name || "(ไม่มีชื่อ)",
      nova: p.nova_group ?? undefined,
      hasIngredients: Boolean(p.ingredients_text),
      allergenCount: (p.allergens_tags ?? []).length,
    };
  } catch {
    return { barcode, found: false, hasIngredients: false, allergenCount: 0 };
  }
}

async function main() {
  const args = process.argv.slice(2);
  let barcodes: string[];

  if (args[0] === "--file" && args[1]) {
    barcodes = readFileSync(args[1], "utf-8")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
  } else {
    barcodes = args.filter((a) => /^\d+$/.test(a));
  }

  if (barcodes.length === 0) {
    console.error("ใส่บาร์โค้ดด้วย เช่น: npx ts-node scripts/check-barcodes.ts 8851959131015");
    console.error("หรือ:              npx ts-node scripts/check-barcodes.ts --file barcodes.txt");
    process.exit(1);
  }

  console.log(`กำลังเช็ค ${barcodes.length} บาร์โค้ด...\n`);

  const rows: Row[] = [];
  for (const barcode of barcodes) {
    const row = await lookup(barcode);
    rows.push(row);

    if (!row.found) {
      console.log(`${barcode}  ✗ ไม่มีในฐานข้อมูล → ผู้ใช้ต้องถ่ายรูปฉลาก (Layer 3)`);
    } else {
      const nova = row.nova ? `NOVA=${row.nova}` : "NOVA=ไม่มี ⚠️";
      const ing = row.hasIngredients ? "ส่วนผสม=มี" : "ส่วนผสม=ไม่มี ⚠️";
      console.log(`${barcode}  ✓ ${(row.name ?? "").slice(0, 30).padEnd(30)} ${nova.padEnd(14)} ${ing.padEnd(18)} สารแพ้=${row.allergenCount}`);
    }

    // หน่วงนิดนึงกัน rate limit ของ Open Food Facts
    await new Promise((r) => setTimeout(r, 400));
  }

  const found = rows.filter((r) => r.found);
  const usable = found.filter((r) => r.nova);

  const pct = (n: number) => `${n}/${rows.length} (${Math.round((n / rows.length) * 100)}%)`;

  console.log("\n─── สรุป ───");
  console.log(`เจอในฐานข้อมูล        ${pct(found.length)}`);
  console.log(`มี NOVA group ใช้ได้จริง ${pct(usable.length)}   ← ตัวเลขที่สำคัญที่สุด`);
  console.log(`มีข้อมูลส่วนผสม        ${pct(found.filter((r) => r.hasIngredients).length)}`);

  console.log("\n─── แปลผล ───");
  const rate = usable.length / rows.length;
  if (rate >= 0.5) {
    console.log("✅ Layer 2 แบกงานได้จริง — ทำ Layer 1+2 ให้เสร็จก่อน แล้วค่อยทำ Gemini");
  } else if (rate >= 0.2) {
    console.log("🟡 Layer 2 ช่วยได้บางส่วน — ต้องมี Layer 3 (ถ่ายรูป) ให้ใช้งานได้ดีตั้งแต่แรก");
  } else {
    console.log("🔴 Layer 2 แทบไม่ช่วยเลย — Layer 3 (Gemini อ่านฉลาก) คือหัวใจของแอป");
    console.log("   ควรเลื่อน Gemini ขึ้นมาทำก่อน และแจ้งทีมว่าสมมติฐานใน master plan ไม่ตรงกับความจริง");
  }
  console.log("\n→ เอาผลนี้ไปอัปเดต docs/PROJECT_STATE.md ด้วย");
}

main();
