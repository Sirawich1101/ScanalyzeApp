/**
 * รายการสารก่อภูมิแพ้ฝั่งแอป
 *
 * 🔴 ทำไมต้องมีไฟล์นี้
 * backend จับคู่สารที่ผู้ใช้แพ้ด้วยการเทียบ "ข้อความตรงๆ" (ดู matchUserAllergens ใน
 * `backend/src/lib/auth.ts` — ทำแค่ trim().toLowerCase() ไม่ได้แปลภาษาให้)
 * และ backend แปลง tag ของ Open Food Facts เป็น "ชื่อภาษาไทย" เสมอ
 * (ดู `backend/src/lib/allergens.ts`)
 *
 * แปลว่าถ้าแอปเก็บคำว่า "Milk" ไว้ มันจะไม่มีวันตรงกับ "นม" ที่สินค้ามี
 * → ผู้ใช้ที่แพ้นมจะไม่ได้รับการเตือน ทั้งที่ตั้งค่าไว้แล้ว
 *
 * ดังนั้น: **แสดงผลเป็นภาษาอะไรก็ได้ แต่ค่าที่เก็บ/ส่งให้ backend ต้องเป็นชื่อไทยใน CANONICAL_ALLERGENS เท่านั้น**
 */

/**
 * ชื่อสารก่อภูมิแพ้มาตรฐานทั้ง 14 ชนิด
 * ⚠️ ต้องตรงกับค่าใน ALLERGEN_TH ของ `backend/src/lib/allergens.ts` แบบเป๊ะๆ ทุกตัวอักษร
 * (รวมวงเล็บและช่องว่าง) ห้ามพิมพ์ใหม่เอง ให้คัดลอกมาเท่านั้น
 */
export const CANONICAL_ALLERGENS = [
  "กลูเตน",
  "นม",
  "ไข่",
  "ถั่วเปลือกแข็ง",
  "ถั่วลิสง",
  "ถั่วเหลือง",
  "ปลา",
  "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)",
  "หอย",
  "งา",
  "ซัลไฟต์",
  "ขึ้นฉ่าย",
  "มัสตาร์ด",
  "ลูพิน",
] as const;

export type CanonicalAllergen = (typeof CANONICAL_ALLERGENS)[number];

/**
 * ตัวเลือกที่แสดงบนหน้าจอ — ตั้งแต่ PROMPT J.9 เป็น mapping 1:1 กับ CANONICAL_ALLERGENS ทั้ง 14 ตัว
 * (ไม่มีปุ่มไหนครอบคลุมมากกว่า 1 ชื่ออีกต่อไป หลังแยก Shellfish เป็น Crustaceans/Molluscs) —
 * `canonical` ยังเป็น array ไว้เผื่ออนาคต ไม่ได้บังคับว่าต้องมีแค่ตัวเดียวเสมอไป
 */
export interface AllergenOption {
  id: string;
  labelEn: string;
  labelTh: string;
  /** ชื่อที่ backend ใช้จริง — ค่านี้คือสิ่งที่เก็บลง storage และส่งให้ backend */
  canonical: CanonicalAllergen[];
  /**
   * คำพ้อง/ชื่อที่มาจาก taxonomy จริงของ Open Food Facts เอง (taxonomies/allergens.txt ใน
   * openfoodfacts-server) ไม่ใช่คำที่คิดขึ้นเอง — ใช้เป็นดัชนีค้นหาเท่านั้น (searchAllergenOptions)
   * ไม่ได้ส่งให้ backend ตรงๆ (canonical ด้านบนต่างหากที่ส่ง) เพื่อให้พิมพ์คำพ้อง (เช่น "shrimp",
   * "กุ้ง", "buttermilk") แล้วเจอตัวเลือกที่ถูกต้อง แทนที่จะต้องพิมพ์ชื่อ canonical เป๊ะๆ
   * (ดู PROMPT J.8 item 3 — การตรวจสอบ coverage จริงกับ OFF's taxonomy)
   */
  synonyms?: { en: string[]; th: string[] };
}

/**
 * ตัวเลือกที่แสดงในหน้า "Health Concerns"
 *
 * ครบทั้ง 14 ชนิดเป็นชิปทั้งหมดแล้ว (PROMPT J.9) — เดิม 8 ตัวแรก (milk...soy) ตรงกับชิปในอาร์ตบอร์ด
 * (HANDOFF screen 06) ซึ่งพิสูจน์แล้วว่าคือ US FDA "Big 8" (ก่อนเพิ่มงาปี 2023) ไม่ใช่ EU-14 ที่
 * OFF's taxonomy/backend ใช้จับคู่จริง — ปล่อยให้กริดที่เห็นค้างอยู่คนละมาตรฐานกับ vocabulary การ
 * จับคู่จริงเป็นความไม่ตรงที่ควรปิด โดยเฉพาะแอปตลาดไทยที่งาเป็นสารก่อภูมิแพ้ที่พบได้จริง (ซัลไฟต์เอง
 * ก็เจอบ่อยในสินค้าไทย — ดูเคสซอส Maggi ใน `docs/PROJECT_STATE.md`) — เดิมไม่มีชิปเลย ต้องเดาว่า
 * search จะเจอถึงจะรู้ว่าเพิ่มได้ Search (searchAllergenOptions) ยังอยู่เหมือนเดิมสำหรับ typo/
 * คำพ้อง/พิมพ์อังกฤษ ไม่ใช่ทางเข้าถึงเดียวของ 5 ตัวนี้อีกต่อไป
 *
 * Crustaceans/Molluscs แยกเป็น 2 ปุ่ม ไม่รวมเป็น "Shellfish" ปุ่มเดียวเหมือนก่อนหน้านี้ — ตัดสินใจ
 * ตอนมีที่ว่างให้ทำ 1:1 กับ 14 canonical ได้แล้ว (PROMPT J.9 เลือกแยกไว้ชัดเจน ไม่ใช่ปล่อยผ่าน):
 * (1) OFF/EU-14 เองก็แยกสองรายการนี้เป็นคนละ tag การรวมเป็นปุ่มเดียวเป็นผลจากยึด Big-8 pattern
 * เท่านั้น ไม่ใช่ข้อเท็จจริงของ taxonomy (2) คนแพ้กุ้ง/ปู (crustacean) ไม่จำเป็นต้องแพ้หอย/หมึก
 * (mollusc) ด้วย — คนละ class ทางชีวภาพ ปุ่มรวมบังคับให้เลือกทั้งคู่หรือไม่เลือกเลยทั้งที่อาจแพ้แค่
 * อย่างเดียว ทำให้การ์ดแพ้อาหารเตือนเกินจริงถ้าเลือกปุ่มรวมเพื่อให้ครอบคลุมฝั่งที่แพ้จริง (3) แก้ปัญหา
 * ที่เคยพบตอน merge (PROMPT J.8 review): fromCanonicalAllergens แปลง server data ที่มีแค่ "หอย"
 * กลับมาเป็นปุ่ม shellfish แล้ว toCanonicalAllergens จะเติม "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)" คืนเข้าไป
 * ทั้งที่ผู้ใช้ไม่เคยเลือก — แยกปุ่มแล้วกลายเป็น mapping 1:1 ปัญหานี้หมดไปเอง ไม่ต้องแก้ที่ฟังก์ชัน
 */
export const ALLERGEN_OPTIONS: AllergenOption[] = [
  {
    id: "milk",
    labelEn: "Milk",
    labelTh: "นม",
    canonical: ["นม"],
    synonyms: {
      en: ["lactose", "whey", "dairy", "butter", "buttermilk", "cream", "yogurt", "cheese", "yoghurt", "milk powder", "milk protein"],
      th: ["แล็กโทส", "ครีม", "เนย", "นมเปรี้ยว", "เนยแข็ง"],
    },
  },
  {
    id: "eggs",
    labelEn: "Eggs",
    labelTh: "ไข่",
    canonical: ["ไข่"],
    synonyms: { en: ["egg", "egg whites", "egg white", "egg yolks", "egg yolk", "whole eggs", "whole egg"], th: [] },
  },
  {
    id: "fish",
    labelEn: "Fish",
    labelTh: "ปลา",
    canonical: ["ปลา"],
    synonyms: {
      en: ["fishes", "cod", "mackerel", "flounder", "halibut", "turbot", "haddock", "salmon", "sole", "trout", "tuna", "sardine", "sardines"],
      th: [],
    },
  },
  {
    id: "crustaceans",
    labelEn: "Crustaceans",
    // ใช้ป้ายเดิมที่ thai-copy-glossary.md ล็อกไว้แล้วสำหรับ "Shellfish" ตรงๆ (ไม่ใช่ชื่อ canonical
    // เต็ม "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)" ที่ยาวกว่านี้ 40% — Chip.tsx จำกัด numberOfLines={2} ป้ายที่
    // ยาวเกินจะถูกตัดด้วย "..." ไม่ใช่ขึ้นบรรทัดที่ 3) ป้ายนี้แม่นยำขึ้นด้วยหลังแยกปุ่ม เพราะเดิมครอบคลุม
    // หอย/หมึกด้วยทั้งที่ไม่ใช่สัตว์ "มีเปลือกแข็ง" ตรงๆ ตอนนี้เหลือแค่กุ้ง/ปูที่ตรงความหมายจริง
    labelTh: "สัตว์น้ำมีเปลือกแข็ง",
    canonical: ["สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)"],
    synonyms: { en: ["crustaceans", "crab", "lobster", "crayfish", "prawn", "shrimp"], th: ["ครัสเตเชียน", "ปู", "กั้ง", "กุ้ง", "กะปิ"] },
  },
  {
    id: "molluscs",
    labelEn: "Molluscs",
    labelTh: "หอย",
    canonical: ["หอย"],
    synonyms: {
      en: ["molluscs", "mollusc", "mollusks", "mollusk", "squid", "cuttlefish", "oysters", "oyster", "mussels", "mussel", "clams", "clam", "scallops", "scallop"],
      th: ["มอลลัสกา"],
    },
  },
  {
    id: "tree_nuts",
    labelEn: "Tree Nuts",
    labelTh: "ถั่วเปลือกแข็ง",
    canonical: ["ถั่วเปลือกแข็ง"],
    synonyms: {
      en: ["nuts", "almonds", "hazelnuts", "walnuts", "cashews", "cashew", "pecan nuts", "pecan", "brazil nuts", "pistachio nuts", "pistachio", "macadamia", "treenuts"],
      th: ["อัลมอนด์"],
    },
  },
  {
    id: "peanuts",
    labelEn: "Peanuts",
    labelTh: "ถั่วลิสง",
    canonical: ["ถั่วลิสง"],
    synonyms: { en: ["peanut", "arachis hypogaea", "groundnut", "groundnuts"], th: [] },
  },
  {
    id: "wheat",
    labelEn: "Wheat",
    // เดิมเป็น "ข้าวสาลี (กลูเตน)" (บอก mapping ตรงๆ) เปลี่ยนตาม thai-copy-glossary.md —
    // คำเตือนเรื่อง mapping ไปกลูเตนยังอยู่ในคอมเมนต์ข้างล่าง แค่ไม่ได้ขึ้นบนตัวชิปอีกต่อไป
    labelTh: "ข้าวสาลี",
    // ⚠️ backend ไม่มีชนิด "ข้าวสาลี" แยกต่างหาก — Open Food Facts จัดข้าวสาลีอยู่ใต้ "กลูเตน"
    // ป้ายจึงเขียนกำกับไว้ เพื่อไม่ให้ผู้ใช้เข้าใจว่าเลือกอันนี้แล้วจะเตือนเฉพาะข้าวสาลี
    canonical: ["กลูเตน"],
    synonyms: {
      en: ["gluten", "cereals containing gluten", "barley", "kamut", "rye", "spelt", "wheat flour", "wheat semolina", "oats", "oat fiber"],
      th: ["กลูเต็น", "ข้าวไร", "บาร์เลย์"],
    },
  },
  {
    id: "soy",
    labelEn: "Soy",
    labelTh: "ถั่วเหลือง",
    canonical: ["ถั่วเหลือง"],
    synonyms: {
      en: ["soybeans", "soya", "soja", "soia", "soya bean", "soy flour", "soya flour", "soy lecithin", "soya lecithin", "soy protein isolate"],
      th: [],
    },
  },
  {
    id: "sesame",
    labelEn: "Sesame",
    labelTh: "งา",
    canonical: ["งา"],
    synonyms: { en: ["sesame seeds"], th: [] },
  },
  {
    id: "sulphites",
    labelEn: "Sulphites",
    labelTh: "ซัลไฟต์",
    canonical: ["ซัลไฟต์"],
    // ตัด "sulphur dioxide and sulphites" / "...และซัลไฟต์" ออก (OFF มีให้ทั้งคำผสมและคำแยก) —
    // คำผสมมี "and"/"และ" ปนอยู่ ทำให้พิมพ์แค่ "and" หรือตัวอักษรเดี่ยวในคำว่า "และ" (เช่น "ก")
    // แล้วดันเจอ Sulphites ทั้งที่ไม่เกี่ยวกับสารก่อภูมิแพ้เลย — คำแยกสองคำข้างล่างครอบคลุมความหมาย
    // เดิมครบอยู่แล้ว ไม่เสีย coverage
    synonyms: {
      en: ["sulphur dioxide", "sulfites"],
      th: ["ซัลเฟอร์ไดออกไซด์"],
    },
  },
  {
    id: "celery",
    labelEn: "Celery",
    labelTh: "ขึ้นฉ่าย",
    canonical: ["ขึ้นฉ่าย"],
    synonyms: { en: ["celeriac"], th: [] },
  },
  {
    id: "mustard",
    labelEn: "Mustard",
    labelTh: "มัสตาร์ด",
    canonical: ["มัสตาร์ด"],
    synonyms: { en: ["brassica"], th: [] },
  },
  {
    id: "lupin",
    labelEn: "Lupin",
    labelTh: "ลูพิน",
    canonical: ["ลูพิน"],
    synonyms: { en: ["lupine"], th: [] },
  },
];

/** แปลงรายการ id ที่ผู้ใช้เลือก → ชื่อไทยที่ backend เข้าใจ (ไม่ซ้ำ) */
export function toCanonicalAllergens(selectedIds: string[]): CanonicalAllergen[] {
  const names = ALLERGEN_OPTIONS.filter((option) => selectedIds.includes(option.id)).flatMap(
    (option) => option.canonical
  );

  return Array.from(new Set(names));
}

/**
 * ทิศทางกลับของ toCanonicalAllergens — ใช้ตอนต้องพรีฟิลปุ่มที่เคยเลือกไว้แล้วจากชื่อไทยที่ backend
 * คืนมา (เช่น GET /api/me/allergens ตอนเปิดหน้า Health Concerns ซ้ำ) ไม่ให้ผู้ใช้เห็นปุ่มว่างเปล่า
 * ทั้งที่มีรายการจริงอยู่แล้วฝั่งเซิร์ฟเวอร์
 */
export function fromCanonicalAllergens(names: string[]): string[] {
  const nameSet = new Set(names);
  return ALLERGEN_OPTIONS.filter((option) => option.canonical.some((c) => nameSet.has(c))).map((option) => option.id);
}

/**
 * ชื่ออังกฤษของสารก่อภูมิแพ้ทั้ง 14 ชนิด
 *
 * ใช้ตอนผู้ใช้เลือกภาษาอังกฤษแล้วต้องแสดงผลที่ backend คืนมา
 * (backend คืนชื่อไทยเสมอ — ดู docs/API_CONTRACT.md)
 *
 * ⚠️ ใช้ "แสดงผล" เท่านั้น ห้ามเอาไปเก็บหรือส่งกลับให้ backend
 * เพราะ matchUserAllergens() ฝั่ง backend เทียบข้อความไทยตรงๆ
 */
const CANONICAL_EN: Record<CanonicalAllergen, string> = {
  กลูเตน: "Gluten",
  นม: "Milk",
  ไข่: "Eggs",
  ถั่วเปลือกแข็ง: "Tree Nuts",
  ถั่วลิสง: "Peanuts",
  ถั่วเหลือง: "Soy",
  ปลา: "Fish",
  "สัตว์น้ำเปลือกแข็ง (กุ้ง/ปู)": "Crustaceans",
  หอย: "Molluscs",
  งา: "Sesame",
  ซัลไฟต์: "Sulphites",
  ขึ้นฉ่าย: "Celery",
  มัสตาร์ด: "Mustard",
  ลูพิน: "Lupin",
};

/**
 * แปลงชื่อสารก่อภูมิแพ้ที่ backend คืนมา ให้ตรงกับภาษาที่ผู้ใช้เลือก
 *
 * ชื่อที่ไม่รู้จัก (เช่นผู้ใช้พิมพ์เอง หรือ Gemini อ่านได้ชื่อนอกรายการ)
 * จะคืนค่าเดิมกลับไป — ดีกว่าทิ้งข้อมูลสารก่อภูมิแพ้ทิ้ง
 */
export function displayAllergen(name: string, language: "en" | "th"): string {
  if (language === "th") return name;

  return CANONICAL_EN[name as CanonicalAllergen] ?? name;
}

/**
 * ค้นหา AllergenOption จากข้อความที่ผู้ใช้พิมพ์ (ไทยหรืออังกฤษ, คำพ้องรวมถึงชื่อ canonical เอง)
 *
 * ตั้งแต่ทุกตัวมีชิปแล้ว (PROMPT J.9) search ไม่ใช่ทางเข้าถึงเดียวของตัวไหนอีกต่อไป — ประโยชน์หลักตอนนี้
 * คือรองรับ typo/คำพ้อง/พิมพ์อังกฤษแล้วเจอโดยไม่ต้องไล่หาชิปทั้ง 14 ด้วยตา
 *
 * ไม่คืนผลลัพธ์ที่ "เกือบตรง" หรือเดาให้ — พิมพ์คำที่ไม่อยู่ใน canonical/คำพ้องของ OFF เลยจะได้ []
 * แปลว่าไม่มีทางเพิ่มรายการที่ตรวจสอบไม่ได้เข้าไปได้เลย (ตัดปัญหา honesty ตั้งแต่ต้นทาง แทนที่จะต้อง
 * ติดป้ายเตือนทีหลัง — ดู PROMPT J.8 item 4 การตัดสินใจไม่ทำ free-text custom allergens)
 */
export function searchAllergenOptions(query: string): AllergenOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  function labelMatches(option: AllergenOption): boolean {
    return option.labelEn.toLowerCase().includes(q) || option.labelTh.includes(q);
  }

  function synonymMatches(option: AllergenOption): boolean {
    const canonicalNames = option.canonical.flatMap((c) => [c, CANONICAL_EN[c]]);
    const synonymNames = [...(option.synonyms?.en ?? []), ...(option.synonyms?.th ?? [])];
    return [...canonicalNames, ...synonymNames].some((name) => name.toLowerCase().includes(q));
  }

  return ALLERGEN_OPTIONS.filter((option) => labelMatches(option) || synonymMatches(option)).sort((a, b) => {
    // ชื่อที่ตรงกับป้ายตรงๆ ขึ้นก่อนชื่อที่ตรงแค่คำพ้อง (เช่น "milk" ควรมาก่อน "buttermilk")
    const aLabel = labelMatches(a) ? 0 : 1;
    const bLabel = labelMatches(b) ? 0 : 1;
    return aLabel - bLabel;
  });
}

/**
 * แปลง id เก่าที่เคยมีก่อนแยก Shellfish เป็น Crustaceans/Molluscs (PROMPT J.9) ให้เป็น id ปัจจุบัน
 *
 * 🔴 เครื่องที่เคยเลือก "Shellfish" ไว้ตั้งแต่ก่อนแยกปุ่มจะมี id เก่า "shellfish" ค้างอยู่ใน
 * AsyncStorage's allergenIds — toCanonicalAllergens ไม่รู้จัก id นี้อีกต่อไปแล้ว จะกรองทิ้งเงียบๆ
 * ถ้าไม่แปลงก่อนใช้: chip ทั้งสองจะโชว์ว่างเปล่าทั้งที่เคยเลือกไว้แล้ว (โดยเฉพาะตอนออฟไลน์ที่ดึงจาก
 * เซิร์ฟเวอร์มา union กับ id เก่าไม่ได้ — health-concerns.tsx/profile.tsx's getMyAllergens().catch(()
 * => null) จะเหลือแค่ local ids ล้วนๆ) และถ้ากด Continue/Save ตอนนั้นจะเขียนทับรายการจริงด้วยรายการที่
 * แคบลง — เรียกจุดเดียวตรงที่อ่าน allergenIds จาก local profile ก่อนเอาไปใช้เป็น selectedAllergens
 */
export function migrateLegacyAllergenIds(ids: string[]): string[] {
  return Array.from(new Set(ids.flatMap((id) => (id === "shellfish" ? ["crustaceans", "molluscs"] : [id]))));
}
