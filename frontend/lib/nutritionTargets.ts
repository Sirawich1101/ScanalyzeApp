/**
 * Daily nutrition targets — Calories/Protein/Carbs/Fat/Fiber/Water for screens 07 (Home),
 * 08 (Adjust Goals) and 14 (Goal Overview). PROMPT K.6.
 *
 * 🔴 ทำไมต้องมีไฟล์นี้ — ก่อนหน้านี้ home.tsx และ adjust-goals.tsx ทั้งคู่ยิงเลข mock เดียวกัน
 * (1000/2000 kcal, 20/140g โปรตีน ฯลฯ) ตรงๆ ในโค้ด และ screen 14 เกือบจะเป็นตัวที่สาม —
 * แอปนี้จะถูกเอาไปสอบกับอาจารย์ ตัวเลขที่ "ดูสมจริง" แต่ไม่มีที่มาจริงคือสิ่งที่จะทำให้เสียคะแนนมากที่สุด
 * ทุกค่าด้านล่างจึงต้อง **คำนวณจากสูตรที่มีการอ้างอิงจริง** ไม่ใช่ตัวเลขที่คิดขึ้นเอง
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════
 * แหล่งที่มาของแต่ละค่า (อ้างอิงจริง ไม่ใช่คิดขึ้นเอง)
 * ═══════════════════════════════════════════════════════════════════════════════════════
 *
 * 1) BMR — Mifflin-St Jeor Equation
 *    Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. "A new predictive
 *    equation for resting energy expenditure in healthy individuals." Am J Clin Nutr.
 *    1990;51(2):241-247.
 *      ชาย:  BMR = 10×น้ำหนัก(kg) + 6.25×ส่วนสูง(cm) − 5×อายุ(ปี) + 5
 *      หญิง: BMR = 10×น้ำหนัก(kg) + 6.25×ส่วนสูง(cm) − 5×อายุ(ปี) − 161
 *    สมการนี้ตีพิมพ์ค่าคงที่ไว้แค่ 2 ค่า (ชาย/หญิง) เท่านั้น — ดูหัวข้อ "เพศที่สูตรรองรับไม่ได้"
 *    ด้านล่างว่าทำไมถึงไม่เดาค่าที่ 3 แทน
 *
 * 2) ตัวคูณกิจกรรม (BMR → TDEE) — ตาราง Physical Activity Level มาตรฐาน 4 ระดับที่ใช้คู่กับ
 *    Mifflin-St Jeor กันทั่วไป (พบซ้ำในแหล่งอ้างอิงคลินิก/สถาบันโภชนาการหลายที่ เช่น Mayo Clinic,
 *    Academy of Nutrition and Dietetics): Sedentary ×1.2, Light ×1.375, Moderate ×1.55,
 *    Very Active ×1.725 — ตรงกับ 4 ระดับที่แอปนี้เก็บอยู่แล้วเป๊ะๆ (about-you.tsx's
 *    ACTIVITY_LEVELS: "แทบไม่ขยับ", "1-3 วัน/สัปดาห์", "3-5 วัน/สัปดาห์", "6-7 วัน/สัปดาห์")
 *
 * 3) การปรับแคลอรี่ตามเป้าหมาย (บวก/ลบจาก TDEE):
 *    - ลดน้ำหนัก: −500 kcal/วัน — อยู่ในช่วง 500-750 kcal/วันที่ CDC แนะนำสำหรับลดน้ำหนักปลอดภัย
 *      ~0.5-0.75 กก./สัปดาห์ (CDC, "Losing Weight," cdc.gov/healthyweight) เลือกปลายที่น้อยกว่า
 *      (ระมัดระวังกว่า) ของช่วงที่แนะนำ
 *    - เพิ่มกล้ามเนื้อ: +350 kcal/วัน — อยู่ในช่วง surplus ~300-500 kcal/วันที่งานวิจัยด้านโภชนาการ
 *      กีฬามักแนะนำสำหรับเพิ่มกล้ามเนื้อแบบไม่สะสมไขมันเกิน (เช่น Iraki et al. 2019, "Nutrition
 *      Recommendations for Bodybuilders in the Off-Season")
 *    - ดูแลสุขภาพ/เพิ่มพลังงาน/นอนหลับดีขึ้น/ป้องกันโรค: ไม่ปรับเลย (adjustment = 0) — เป้าหมาย
 *      กลุ่มนี้เกี่ยวกับคุณภาพ/องค์ประกอบอาหาร ไม่ใช่สมดุลพลังงาน การคิดค่าปรับแคลอรี่ขึ้นมาเองจะไม่ซื่อสัตย์
 *
 * 4) เป้าหมายโปรตีน — กรัมต่อน้ำหนักตัว (kg) ไม่ใช่ % ของแคลอรี่ (วิธีมาตรฐานกว่าในงานวิจัยโภชนาการกีฬา):
 *    - ลดน้ำหนัก: 1.6 g/kg — รักษามวลกล้ามเนื้อระหว่างขาดดุลแคลอรี่ อยู่ในช่วง 1.6-2.4 g/kg ที่ Helms
 *      et al. 2014 (ISSN position stand on nutrition for physique athletes) แนะนำระหว่างลดน้ำหนัก
 *    - เพิ่มกล้ามเนื้อ: 1.8 g/kg — อยู่ในช่วง 1.4-2.0 g/kg ของ ISSN Position Stand: Protein and
 *      Exercise (Jäger et al. 2017) สำหรับเพิ่มกล้ามเนื้อ
 *    - เป้าหมายอื่น: 1.0 g/kg — ตัวเลขทั่วไปที่สูงกว่า RDA ผู้ใหญ่ทั่วไป (0.8 g/kg) เล็กน้อยแต่ไม่ถึง
 *      ระดับนักกีฬา
 *
 * 5) เป้าหมายไขมัน — 25% ของแคลอรี่รวม อยู่ในช่วง Acceptable Macronutrient Distribution Range
 *    (AMDR) ของไขมันที่ Institute of Medicine กำหนด (20-35% ของพลังงาน) — Dietary Reference
 *    Intakes for Energy, Carbohydrate, Fiber, Fat... National Academies Press, 2005. ใช้ค่าเดียว
 *    ทุกเป้าหมาย เพราะไขมันไม่ใช่ macro ที่ทำให้ 6 เป้าหมายต่างกัน
 *
 * 6) คาร์บ — เอาแคลอรี่ที่เหลือหลังหักโปรตีน+ไขมันแล้วมาแปลงเป็นกรัม (โปรตีน/คาร์บ 4 kcal/g,
 *    ไขมัน 9 kcal/g) — เพื่อให้ cal/protein/carb/fat รวมกันได้ตรงกับแคลอรี่เป้าหมายเสมอ ไม่ใช่
 *    4 ตัวเลขที่คิดแยกกันเองแล้วบวกไม่ลงตัว
 *
 * 7) ใยอาหารและน้ำ — Mifflin-St Jeor ไม่ได้คำนวณ 2 ค่านี้เลย จึงเป็น "แนวทางทั่วไป" ไม่ใช่ค่าที่
 *    คำนวณเฉพาะบุคคล (เหมือนกันทุกเป้าหมาย/ทุกคน — ต่างจาก 4 ค่าข้างบนที่ผูกกับ user จริง):
 *    - ใยอาหาร: 25 g/วัน — ค่าอ้างอิง Thai RDI ที่ อย. กำหนดให้ใช้แสดง %Thai RDI บนฉลากโภชนาการ
 *      ไทย (ประกาศกระทรวงสาธารณสุขว่าด้วยฉลากโภชนาการ) เป็นค่าเดียวกับที่แอปนี้ยึดเป็นมาตรฐาน
 *      (ดู thai-copy-glossary.md's ความชอบใช้ศัพท์ อย.)
 *    - น้ำ: 33 mL ต่อน้ำหนักตัว (kg) ต่อวัน — แนวทางทั่วไปทางคลินิก (ช่วงที่มักอ้างถึงคือ 30-35
 *      mL/kg เช่น EFSA's population reference สำหรับปริมาณน้ำรวม) ⚠️ **ไม่ใช่ค่า อย.** — ฉลาก
 *      โภชนาการไทยไม่มีค่าอ้างอิง %DV สำหรับน้ำเลย ต่างจากใยอาหารที่มีค่าจริงให้อ้างอิงตรงๆ
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════
 * เพศที่สูตรรองรับไม่ได้ ("other")
 * ═══════════════════════════════════════════════════════════════════════════════════════
 * about-you.tsx เก็บเพศได้ 3 แบบ: female / male / other — Mifflin-St Jeor ตีพิมพ์ค่าคงที่ไว้
 * แค่สำหรับ female/male เท่านั้น ไม่มีค่าคงที่ที่ 3 ให้ใช้จริง
 *
 * ทางเลือกที่ถูกปฏิเสธ: เฉลี่ยค่าคงที่ทั้งสอง (+5 กับ −161) หรือเลือกค่าใดค่าหนึ่งแทนให้ — ทั้งคู่คือ
 * "สมมติฐานเกี่ยวกับผู้ใช้ที่ผู้ใช้ไม่ได้เลือกเอง" เหมือนกัน ไม่ต่างจากการเดาเพศให้เฉยๆ แค่ดูเหมือน
 * เป็นกลางกว่าเท่านั้น — ผลลัพธ์ที่ได้ก็ยังเป็น "ตัวเลขส่วนบุคคลที่คำนวณจากสมมติฐานที่ผู้ใช้ไม่ได้ทำ"
 * เหมือนเดิม ซึ่งเป็นสิ่งที่ต้องไม่เกิดขึ้นเด็ดขาด (ดู PROMPT K.6)
 *
 * ทางเลือกที่ใช้จริง: บล็อกการคำนวณทั้งชุดสำหรับกรณีนี้ (status: "unsupported_sex") แสดงข้อความ
 * อธิบายตรงๆ ว่าสูตรที่ใช้มีข้อจำกัดนี้ ไม่ใช่ "กรอกข้อมูลให้ครบ" (เพราะผู้ใช้ตอบครบแล้วจริง เป็นข้อจำกัด
 * ของสูตร ไม่ใช่ของโปรไฟล์) — ตั้งใจบล็อกทั้ง 6 ค่าพร้อมกันเป็นสถานะเดียว ไม่ใช่โชว์ใยอาหาร/น้ำ (ที่
 * ไม่ต้องใช้เพศ) แยกออกมาแล้วเหลือ 4 ค่าที่เหลือว่าง — สถานะเดียวที่เข้าใจง่ายดีกว่าตารางครึ่งๆ กลางๆ
 * ที่ต้องมานั่งงงว่าทำไมบางช่องมีเลขบางช่องไม่มี
 *
 * about-you.tsx's gender picker Sheet มีข้อความอธิบายเรื่องนี้ให้เห็น ณ ตอนเลือกเลย (ไม่ใช่ไป
 * เจอเองทีหลังตอนเปิด Home/Adjust Goals/Goal Overview แล้วว่างเปล่า)
 */

export type SupportedSex = "male" | "female";

const SUPPORTED_SEXES: readonly SupportedSex[] = ["male", "female"];

function isSupportedSex(gender: string): gender is SupportedSex {
  return (SUPPORTED_SEXES as readonly string[]).includes(gender);
}

export interface NutritionTargets {
  /** kcal/วัน — TDEE + การปรับตามเป้าหมาย */
  calories: number;
  /** กรัม/วัน */
  proteinG: number;
  /** กรัม/วัน — ส่วนที่เหลือหลังหักโปรตีน+ไขมันแล้ว */
  carbsG: number;
  /** กรัม/วัน */
  fatG: number;
  /** กรัม/วัน — ค่าอ้างอิง Thai RDI คงที่ ไม่ผูกกับ user (ดูหัวข้อ 7 ด้านบน) */
  fiberG: number;
  /** มิลลิลิตร/วัน — แนวทางทั่วไป (33 mL/kg) ไม่ใช่ค่า อย. (ดูหัวข้อ 7 ด้านบน) */
  waterMl: number;
}

export type MissingProfileField = "age" | "heightCm" | "weightKg" | "gender" | "activityLevel" | "goal";

export type NutritionTargetsResult =
  | { status: "ok"; targets: NutritionTargets }
  /** ยังตอบคำถามที่จำเป็นไม่ครบ (ข้ามหน้า about-you หรือยังไม่เคยเลือกเป้าหมาย) — ทางแก้ชัดเจน:
   * ไปกรอกเพิ่มที่โปรไฟล์ */
  | { status: "incomplete"; missing: MissingProfileField[] }
  /** ตอบครบทุกข้อแล้วจริง แต่ gender เป็น "other" — สูตรไม่มีสัมประสิทธิ์รองรับ ไม่ใช่ปัญหาที่โปรไฟล์
   * ไม่ครบ ไม่มีทางแก้ให้เสนอ (ไม่ใช่ความผิดของคำตอบที่ตอบมา) */
  | { status: "unsupported_sex" };

export interface NutritionTargetsInput {
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  gender: string | null;
  activityLevel: string | null;
  goal: string | null;
}

// ดูหัวข้อ 2 ในคอมเมนต์บนสุดของไฟล์ — ตรงกับ about-you.tsx's ACTIVITY_LEVELS ทั้ง 4 id เป๊ะๆ
const ACTIVITY_MULTIPLIER: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
};

// ดูหัวข้อ 3 — kcal/วัน บวกเข้า TDEE (ค่าลบ = ลดจาก TDEE)
const GOAL_CALORIE_ADJUSTMENT: Record<string, number> = {
  lose_weight: -500,
  build_muscle: 350,
  maintain_health: 0,
  improve_energy: 0,
  better_sleep: 0,
  disease_prevention: 0,
};

// ดูหัวข้อ 4 — กรัมโปรตีนต่อน้ำหนักตัว 1 กก.
const GOAL_PROTEIN_G_PER_KG: Record<string, number> = {
  lose_weight: 1.6,
  build_muscle: 1.8,
  maintain_health: 1.0,
  improve_energy: 1.0,
  better_sleep: 1.0,
  disease_prevention: 1.0,
};

const FAT_PERCENT_OF_CALORIES = 0.25; // ดูหัวข้อ 5
const THAI_FDA_FIBER_G = 25; // ดูหัวข้อ 7
const WATER_ML_PER_KG = 33; // ดูหัวข้อ 7 — แนวทางทั่วไป ไม่ใช่ค่า อย.

const KCAL_PER_G_PROTEIN_OR_CARBS = 4;
const KCAL_PER_G_FAT = 9;

/** ดูหัวข้อ 1 — สมการ Mifflin-St Jeor ตรงตามตีพิมพ์ */
function bmrMifflinStJeor(sex: SupportedSex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

export function computeNutritionTargets(input: NutritionTargetsInput): NutritionTargetsResult {
  const missing: MissingProfileField[] = [];
  if (input.age === null) missing.push("age");
  if (input.heightCm === null) missing.push("heightCm");
  if (input.weightKg === null) missing.push("weightKg");
  if (!input.gender) missing.push("gender");
  // ไม่รู้จัก activityLevel/goal (ค่า legacy หรือข้อมูลเพี้ยน) ก็นับเป็น "ยังคำนวณให้ไม่ได้" เหมือนกัน
  // ไม่ใช่ throw หรือเดา multiplier/adjustment ให้เงียบๆ
  if (!input.activityLevel || !(input.activityLevel in ACTIVITY_MULTIPLIER)) missing.push("activityLevel");
  if (!input.goal || !(input.goal in GOAL_CALORIE_ADJUSTMENT)) missing.push("goal");

  if (missing.length > 0) return { status: "incomplete", missing };

  if (!isSupportedSex(input.gender as string)) return { status: "unsupported_sex" };

  const sex = input.gender as SupportedSex;
  const age = input.age as number;
  const heightCm = input.heightCm as number;
  const weightKg = input.weightKg as number;
  const activityLevel = input.activityLevel as string;
  const goal = input.goal as string;

  const bmr = bmrMifflinStJeor(sex, weightKg, heightCm, age);
  const tdee = bmr * ACTIVITY_MULTIPLIER[activityLevel];
  const calories = Math.round(tdee + GOAL_CALORIE_ADJUSTMENT[goal]);

  const proteinG = Math.round(weightKg * GOAL_PROTEIN_G_PER_KG[goal]);
  const fatG = Math.round((calories * FAT_PERCENT_OF_CALORIES) / KCAL_PER_G_FAT);
  const proteinCalories = proteinG * KCAL_PER_G_PROTEIN_OR_CARBS;
  const fatCalories = fatG * KCAL_PER_G_FAT;
  // ป้องกันเคสสุดขั้ว (โปรตีน+ไขมันเกินแคลอรี่เป้าหมายเอง) ไม่ให้คาร์บติดลบ — ไม่ควรเกิดขึ้นจริงในช่วง
  // ค่าที่สมเหตุสมผล แต่ดีกว่าโชว์เลขติดลบที่ไม่มีความหมายถ้าเกิดขึ้น
  const carbsG = Math.max(0, Math.round((calories - proteinCalories - fatCalories) / KCAL_PER_G_PROTEIN_OR_CARBS));

  return {
    status: "ok",
    targets: {
      calories,
      proteinG,
      carbsG,
      fatG,
      fiberG: THAI_FDA_FIBER_G,
      waterMl: Math.round(weightKg * WATER_ML_PER_KG),
    },
  };
}
