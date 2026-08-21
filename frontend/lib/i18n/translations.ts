/**
 * ข้อความทั้งหมดที่ผู้ใช้เห็นในแอป
 *
 * 🔒 กฎที่ TypeScript บังคับให้เอง:
 * `en` คือต้นฉบับ ส่วน `th` ถูกประกาศเป็น Record<keyof typeof en, string>
 * แปลว่าถ้าเพิ่มข้อความใหม่ใน `en` แล้วลืมแปลไทย → **typecheck พังทันที**
 * ไม่ใช่ไปโผล่เป็นข้อความภาษาอังกฤษปนในแอปตอนผู้ใช้เจอ
 *
 * ⚠️ ข้อความที่มาจาก backend (ชื่อส่วนผสม, เหตุผล NOVA, ข้อความ error)
 * เป็นภาษาไทยเสมอ ไม่ได้อยู่ในไฟล์นี้ — ดู docs/API_CONTRACT.md
 * ส่วนชื่อสารก่อภูมิแพ้แปลได้ เพราะเป็นชุดปิด 14 ชนิด (ดู lib/allergens.ts)
 */

export const en = {
  // หน้าแรก
  tagline: "Scan smarter. Eat better.",
  joinForFree: "Join for free",
  login: "Login",

  // ปุ่มที่ใช้ร่วมกันหลายหน้า
  continue: "Continue",
  skip: "Skip",

  // หน้าเข้าสู่ระบบ
  close: "Close",
  loginTitle: "Log In to Scanalyze",
  createAccountTitle: "Create an Account",
  email: "Email",
  logIn: "Log In",
  signUp: "Sign up",
  or: "Or",
  continueWithGoogle: "Continue with Google",
  continueWithFacebook: "Continue with Facebook",
  continueWithApple: "Continue with Apple",
  // แยกเป็น 3 ท่อนเพราะ reskin ทำ Terms of Service / Privacy Policy เป็นลิงก์ขีดเส้นใต้
  // แยกจากข้อความรอบข้าง — ต้องคง <Text> ซ้อนกันได้ ตัวเดียวรวมทำแบบนั้นไม่ได้
  legalPrefix: "By continuing, you are agreeing to our ",
  termsOfService: "Terms of Service",
  legalAnd: " and ",
  privacyPolicy: "Privacy Policy",

  // หน้าข้อมูลส่วนตัว
  aboutYouTitle: "Tell us about yourself",
  aboutYouSubtitle: "This helps us provide better recommendations",
  age: "Age",
  agePlaceholder: "Years",
  gender: "Gender",
  // ไม่มีในกลอสซารีที่ล็อกไว้ (thai-copy-glossary.md) — ใช้คำแปลตรงตัวจาก reskin เอง
  // เพราะเป็นคำกลางไม่มีความเสี่ยงเรื่องศัพท์เฉพาะ (ต่างจาก Calories/Carbs ที่ต้องล็อก)
  select: "Select",
  genderFemale: "Female",
  genderMale: "Male",
  genderOther: "Other",
  height: "Height",
  currentWeight: "Current Weight",
  targetWeight: "Target Weight",
  activityLevel: "Activity Level",
  activitySedentary: "Sedentary",
  activitySedentaryHint: "Little to no exercise",
  activityLight: "Lightly Active",
  activityLightHint: "1–3 days a week",
  activityModerate: "Moderately Active",
  activityModerateHint: "3–5 days a week",
  activityVery: "Very Active",
  activityVeryHint: "6–7 days a week",

  // หน้าเป้าหมายสุขภาพ
  healthGoalTitle: "What's your health goal?",
  healthGoalSubtitle: "Help us personalize your food recommendations",
  goalLoseWeight: "Lose Weight",
  goalLoseWeightHint: "Reduce calorie intake",
  goalBuildMuscle: "Build Muscle",
  goalBuildMuscleHint: "Increase protein intake",
  goalMaintainHealth: "Maintain Health",
  goalMaintainHealthHint: "Balanced nutrition",
  goalImproveEnergy: "Improve Energy",
  goalImproveEnergyHint: "Boost vitality",
  goalBetterSleep: "Better Sleep",
  goalBetterSleepHint: "Quality rest",
  goalDiseasePrevention: "Disease Prevention",
  goalDiseasePreventionHint: "Long-term wellness",

  // หน้าสิ่งที่ใส่ใจ
  healthConcernsTitle: "Health Concerns",
  healthConcernsSubtitle: "What matters most to you?",
  reduceUpf: "Reduce UPF",
  reduceUpfHint: "Focus on minimally processed foods",
  avoidSugar: "Avoid Sugar",
  avoidSugarHint: "Track added sugars and sweeteners",
  weightCalories: "Weight / Calories",
  weightCaloriesHint: "Monitor caloric content",
  allergenAlerts: "Allergen Alerts",
  allergenAlertsHint: "Get warnings about specific allergens",
  commonAllergens: "Common Allergens",

  // นำทาง (แถบล่าง + ปุ่มที่ใช้ร่วมกันหลายจอ)
  navHome: "Home",
  navOverview: "Overview",
  navMealLog: "Meal Log",
  upgrade: "Upgrade",
  cancel: "Cancel",
  saveChanges: "Save Changes",

  // หน้า Home (07)
  dailyTargets: "Daily Targets",
  adjustGoals: "Adjust Goals",
  adjustGoalsSubtitle: "Adjust your daily targets to better fit your needs.",
  calories: "Calories",
  protein: "Protein",
  carbs: "Carbs",
  fiber: "Fiber",
  // ข้อมูลตัวอย่าง (mock) ยังไม่มี backend จริง — คงชื่อ/เวลาให้ตรงกับ reskin เป๊ะๆ
  mockScan1Name: "Greek Yogurt",
  mockScan1Subtitle: "Meji - 5 hours ago",
  mockScan2Name: "Instant Noodles",
  mockScan2Subtitle: "Mama - Yesterday",

  // หน้า home + การสแกน
  scanButton: "Scan",
  scannerTitle: "Scanner",
  scanBarcodeMode: "Barcode Scan",
  scanAiMealMode: "AI Meal Scan",
  scanHint: "Center the barcode in the frame",
  scanPermissionTitle: "Camera access needed",
  scanPermissionBody: "Scanalyze needs your camera to read product barcodes.",
  scanPermissionButton: "Allow Camera",
  scanCancel: "Cancel",
  scanNotConnected: "Backend not connected yet — scanned barcode:",
  // ⚠️ ODbL บังคับให้แสดงเครดิตนี้ — ห้ามลบทิ้งเฉยๆ ตอนย้ายไปหน้าไหนก็ตาม
  // v1 app/home.tsx เคยโชว์ตรงนี้ แต่ reskin หน้า 07 Home ไม่มีที่ว่างให้ข้อความนี้เลย
  // ต้องย้ายไปโชว์ที่จอ 10/11 Product Analysis แทน (จุดที่ข้อมูลสินค้าจาก OFF ถูกแสดงจริง)
  // ตอนสร้าง Group 4 — ดู docs/API_CONTRACT.md หัวข้อ "ข้อกำหนดการใช้ข้อมูล Open Food Facts"
  dataCredit: "Product data from Open Food Facts, used under the ODbL licence.",

  // ปุ่มเปลี่ยนภาษา
  languageName: "English",
} as const;

export type TranslationKey = keyof typeof en;

export const th: Record<TranslationKey, string> = {
  tagline: "สแกนก่อน กินอย่างมั่นใจ",
  joinForFree: "สมัครฟรี",
  login: "เข้าสู่ระบบ",

  continue: "ถัดไป",
  skip: "ข้าม",

  close: "ปิด",
  loginTitle: "เข้าสู่ระบบ Scanalyze",
  createAccountTitle: "สร้างบัญชี",
  email: "อีเมล",
  logIn: "เข้าสู่ระบบ",
  signUp: "สมัครสมาชิก",
  or: "หรือ",
  // แต่ละ provider ใช้ชื่อไทยที่เจ้าของ brand เขาแปลเองมาแล้ว ไม่ใช่แปล "Continue with X" ตรงๆ
  continueWithGoogle: "ลงชื่อเข้าใช้ด้วย Google",
  continueWithFacebook: "ดำเนินการต่อด้วย Facebook",
  continueWithApple: "ลงชื่อเข้าใช้ด้วย Apple",
  legalPrefix: "การใช้งานต่อถือว่าคุณยอมรับ",
  termsOfService: "ข้อกำหนดในการให้บริการ",
  legalAnd: "และ",
  privacyPolicy: "นโยบายความเป็นส่วนตัว",

  aboutYouTitle: "บอกเราเกี่ยวกับคุณ",
  aboutYouSubtitle: "ช่วยให้เราแนะนำได้แม่นยำขึ้น",
  age: "อายุ",
  agePlaceholder: "ปี",
  gender: "เพศ",
  select: "เลือก",
  genderFemale: "หญิง",
  genderMale: "ชาย",
  genderOther: "อื่นๆ",
  height: "ส่วนสูง",
  currentWeight: "น้ำหนักปัจจุบัน",
  targetWeight: "น้ำหนักเป้าหมาย",
  activityLevel: "ระดับกิจกรรม",
  activitySedentary: "แทบไม่ขยับ",
  activitySedentaryHint: "แทบไม่ได้ออกกำลังกาย",
  activityLight: "ออกกำลังกายเบาๆ",
  activityLightHint: "1–3 วันต่อสัปดาห์",
  activityModerate: "ออกกำลังกายปานกลาง",
  activityModerateHint: "3–5 วันต่อสัปดาห์",
  activityVery: "ออกกำลังกายหนัก",
  activityVeryHint: "6–7 วันต่อสัปดาห์",

  healthGoalTitle: "เป้าหมายสุขภาพของคุณคืออะไร",
  healthGoalSubtitle: "เพื่อแนะนำอาหารให้ตรงกับคุณ",
  goalLoseWeight: "ลดน้ำหนัก",
  goalLoseWeightHint: "ลดพลังงานที่ได้รับ",
  goalBuildMuscle: "เพิ่มกล้ามเนื้อ",
  goalBuildMuscleHint: "เพิ่มโปรตีน",
  goalMaintainHealth: "ดูแลสุขภาพ",
  goalMaintainHealthHint: "โภชนาการสมดุล",
  goalImproveEnergy: "เพิ่มพลังงาน",
  goalImproveEnergyHint: "สดชื่นตลอดวัน",
  goalBetterSleep: "นอนหลับดีขึ้น",
  goalBetterSleepHint: "พักผ่อนมีคุณภาพ",
  goalDiseasePrevention: "ป้องกันโรค",
  goalDiseasePreventionHint: "สุขภาพระยะยาว",

  healthConcernsTitle: "สิ่งที่คุณใส่ใจ",
  healthConcernsSubtitle: "อะไรสำคัญกับคุณที่สุด",
  reduceUpf: "ลดอาหารแปรรูปขั้นสูง",
  reduceUpfHint: "เน้นอาหารแปรรูปน้อย",
  avoidSugar: "เลี่ยงน้ำตาล",
  avoidSugarHint: "ติดตามน้ำตาลและสารให้ความหวาน",
  weightCalories: "น้ำหนัก/พลังงาน",
  weightCaloriesHint: "ดูปริมาณพลังงาน",
  allergenAlerts: "แจ้งเตือนสารก่อภูมิแพ้",
  allergenAlertsHint: "เตือนเมื่อพบสารที่คุณระบุ",
  commonAllergens: "สารก่อภูมิแพ้ที่พบบ่อย",

  navHome: "หน้าแรก",
  navOverview: "ภาพรวม",
  navMealLog: "บันทึกมื้ออาหาร",
  upgrade: "อัปเกรด",
  cancel: "ยกเลิก",
  saveChanges: "บันทึก",

  dailyTargets: "เป้าหมายรายวัน",
  adjustGoals: "ปรับเป้าหมาย",
  adjustGoalsSubtitle: "ปรับเป้าหมายรายวันให้เหมาะกับคุณ",
  calories: "พลังงาน",
  protein: "โปรตีน",
  carbs: "คาร์บ",
  fiber: "ใยอาหาร",
  mockScan1Name: "กรีกโยเกิร์ต",
  mockScan1Subtitle: "Meji · 5 ชั่วโมงที่แล้ว",
  mockScan2Name: "บะหมี่กึ่งสำเร็จรูป",
  mockScan2Subtitle: "Mama · เมื่อวาน",

  scanButton: "สแกน",
  scannerTitle: "สแกน",
  scanBarcodeMode: "สแกนบาร์โค้ด",
  scanAiMealMode: "สแกนมื้ออาหารด้วย AI",
  scanHint: "จัดบาร์โค้ดให้อยู่กลางกรอบ",
  scanPermissionTitle: "ขออนุญาตใช้กล้อง",
  scanPermissionBody: "Scanalyze ต้องใช้กล้องเพื่ออ่านบาร์โค้ดบนสินค้า",
  scanPermissionButton: "อนุญาตให้ใช้กล้อง",
  scanCancel: "ยกเลิก",
  scanNotConnected: "ยังไม่ได้ต่อกับเซิร์ฟเวอร์ — บาร์โค้ดที่สแกนได้:",
  dataCredit: "ข้อมูลสินค้าจาก Open Food Facts ใช้ภายใต้สัญญาอนุญาต ODbL",

  languageName: "ไทย",
};

export const translations = { en, th };
