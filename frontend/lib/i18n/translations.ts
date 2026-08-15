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
  loginTitle: "Log In to Scanalyze",
  email: "Email",
  logIn: "Log In",
  or: "Or",
  continueWithGoogle: "Continue with Google",
  continueWithFacebook: "Continue with Facebook",
  continueWithApple: "Continue with Apple",
  terms: "By continuing, you are agreeing to our Terms of Service and Privacy Policy.",

  // หน้าข้อมูลส่วนตัว
  aboutYouTitle: "Tell us about yourself",
  aboutYouSubtitle: "This helps us provide better recommendations",
  age: "Age",
  agePlaceholder: "e.g. 20",
  gender: "Gender",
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
  healthGoalSubtitle: "Help us personalize your food recommendations — pick as many as you like",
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
  addYourOwn: "Not listed above? Add your own",
  addAllergenPlaceholder: "e.g. Sesame",
  add: "Add",
  tapTagToRemove: "Tap a tag to remove it",

  // หน้า home + การสแกน
  homeGreeting: "Ready to scan?",
  homeSubtitle: "Point your camera at a product barcode",
  scanButton: "Scan",
  scanHint: "Center the barcode in the frame",
  scanPermissionTitle: "Camera access needed",
  scanPermissionBody: "Scanalyze needs your camera to read product barcodes.",
  scanPermissionButton: "Allow Camera",
  scanCancel: "Cancel",
  scanNotConnected: "Backend not connected yet — scanned barcode:",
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

  loginTitle: "เข้าสู่ระบบ Scanalyze",
  email: "อีเมล",
  logIn: "เข้าสู่ระบบ",
  or: "หรือ",
  continueWithGoogle: "ดำเนินการต่อด้วย Google",
  continueWithFacebook: "ดำเนินการต่อด้วย Facebook",
  continueWithApple: "ดำเนินการต่อด้วย Apple",
  terms: "การใช้งานต่อถือว่าคุณยอมรับเงื่อนไขการให้บริการและนโยบายความเป็นส่วนตัวของเรา",

  aboutYouTitle: "บอกเราเกี่ยวกับคุณหน่อย",
  aboutYouSubtitle: "ข้อมูลนี้ช่วยให้เราแนะนำได้ตรงกับคุณมากขึ้น",
  age: "อายุ",
  agePlaceholder: "เช่น 20",
  gender: "เพศ",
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

  healthGoalTitle: "เป้าหมายสุขภาพของคุณคืออะไร?",
  healthGoalSubtitle: "เลือกได้มากกว่า 1 ข้อ เพื่อให้เราแนะนำอาหารได้ตรงกับคุณ",
  goalLoseWeight: "ลดน้ำหนัก",
  goalLoseWeightHint: "ลดแคลอรีที่ได้รับ",
  goalBuildMuscle: "เพิ่มกล้ามเนื้อ",
  goalBuildMuscleHint: "เพิ่มโปรตีน",
  goalMaintainHealth: "รักษาสุขภาพ",
  goalMaintainHealthHint: "โภชนาการสมดุล",
  goalImproveEnergy: "เพิ่มพลังงาน",
  goalImproveEnergyHint: "รู้สึกกระปรี้กระเปร่า",
  goalBetterSleep: "นอนหลับดีขึ้น",
  goalBetterSleepHint: "พักผ่อนมีคุณภาพ",
  goalDiseasePrevention: "ป้องกันโรค",
  goalDiseasePreventionHint: "สุขภาพดีระยะยาว",

  healthConcernsTitle: "สิ่งที่คุณใส่ใจ",
  healthConcernsSubtitle: "อะไรสำคัญกับคุณที่สุด?",
  reduceUpf: "ลดอาหารแปรรูปสูง",
  reduceUpfHint: "เน้นอาหารที่ผ่านการแปรรูปน้อย",
  avoidSugar: "เลี่ยงน้ำตาล",
  avoidSugarHint: "ดูน้ำตาลที่เติมและสารให้ความหวาน",
  weightCalories: "น้ำหนัก / แคลอรี",
  weightCaloriesHint: "ดูปริมาณแคลอรี",
  allergenAlerts: "แจ้งเตือนสารก่อภูมิแพ้",
  allergenAlertsHint: "เตือนเมื่อพบสารที่คุณแพ้",
  commonAllergens: "สารก่อภูมิแพ้ที่พบบ่อย",
  addYourOwn: "ไม่มีในรายการ? เพิ่มเอง",
  addAllergenPlaceholder: "เช่น งา",
  add: "เพิ่ม",
  tapTagToRemove: "แตะที่แท็กเพื่อลบ",

  homeGreeting: "พร้อมสแกนแล้ว",
  homeSubtitle: "เล็งกล้องไปที่บาร์โค้ดบนสินค้า",
  scanButton: "สแกน",
  scanHint: "วางบาร์โค้ดให้อยู่ในกรอบ",
  scanPermissionTitle: "ขออนุญาตใช้กล้อง",
  scanPermissionBody: "Scanalyze ต้องใช้กล้องเพื่ออ่านบาร์โค้ดบนสินค้า",
  scanPermissionButton: "อนุญาตให้ใช้กล้อง",
  scanCancel: "ยกเลิก",
  scanNotConnected: "ยังไม่ได้ต่อกับเซิร์ฟเวอร์ — บาร์โค้ดที่สแกนได้:",
  dataCredit: "ข้อมูลสินค้าจาก Open Food Facts ใช้ภายใต้สัญญาอนุญาต ODbL",

  languageName: "ไทย",
};

export const translations = { en, th };
