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
  password: "Password",
  logIn: "Log In",
  signUp: "Sign up",
  or: "Or",
  continueWithGoogle: "Continue with Google",
  continueWithFacebook: "Continue with Facebook",
  continueWithApple: "Continue with Apple",
  // แยกเป็น 3 ท่อนเพื่อเรียงชื่อเอกสารให้ถูกไวยากรณ์ในแต่ละภาษา แม้ตอนนี้ยังไม่มีหน้าเอกสาร
  // ให้เปิด จึงแสดงเป็นข้อความธรรมดาแทนการทำให้ดูเหมือนลิงก์ที่กดแล้วไม่ไปไหน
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
  // เห็น ณ ตอนเลือกเลย ไม่ใช่ไปเจอทีหลังว่าทำไม Daily Targets ไม่ขึ้น (ดู PROMPT K.6)
  genderNutritionNote: "Used to calculate your daily nutrition targets — the formula we use only supports female/male right now.",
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
  // เปลี่ยนกรอบคำถามจาก "เป้าหมายชีวิตคืออะไร" (เลือกแล้วเหมือนต้องทิ้งอีก 5 ข้อ) เป็น "อยากเริ่ม
  // จากอะไรก่อน" (จุดเริ่มต้น ไม่ใช่คำประกาศถาวร) — ดู PROMPT K.5 ทั้งชื่อคำถามและ subtitle ที่บอก
  // ตรงๆ ว่าเปลี่ยนได้ที่หน้าโปรไฟล์ ต้องเห็น ณ ตอนเลือกเลย ไม่ใช่ไปเจอทีหลังตอนเข้า Profile เอง
  //
  // subtitle เดิม "Help us personalize your food recommendations" เป็นการโอ้อวด — เช็คแล้วว่า goal
  // ไม่ได้ปรับ logic อะไรเลยในแอปวันนี้ (computeGoalMatch ใน product-analysis.tsx ดู NOVA อย่างเดียว
  // ไม่แตะ goal เลย) goal ถูกอ่านแค่โชว์ชื่อ/ไอคอนบนการ์ด Goal Match เท่านั้น ประโยคใหม่จึงพูดแค่สิ่งที่
  // เกิดขึ้นจริง (โชว์คู่กับผลสแกน) ไม่ใช่สัญญาว่าจะ "ปรับให้เหมาะกับคุณ" ที่ยังไม่มีจริง (ดู PROMPT K.5)
  healthGoalTitle: "What would you like to focus on first?",
  healthGoalSubtitle: "It'll show up on your scan results — change it anytime in Profile.",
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
  searchAllergens: "Search Allergens",
  searchAllergensPlaceholder: "Type an allergen name...",
  // ต่างจาก "no results" ทั่วไป — บอกเหตุผลจริงว่าทำไมหาไม่เจอ (ดู PROMPT J.8 item 4: ห้ามให้
  // ผู้ใช้เข้าใจผิดว่าพิมพ์อะไรก็ได้แล้วแอปจะตรวจสอบให้)
  allergenSearchNoMatch:
    "No match. Product allergen data only records 14 internationally standardised allergens, so anything outside that list can't be checked here.",

  // ซิงก์ onboarding ขึ้น backend ไม่สำเร็จ (04/05/06 ใช้ dialog เดียวกันหมด — ดู lib/profile.ts's
  // syncOrWarn) ข้อมูลยังอยู่ใน AsyncStorage เสมอไม่ว่าจะเลือกอะไร ข้อความจึงบอกตรงๆ ว่าไปต่อได้จริง
  onboardingSyncFailedTitle: "Couldn't save to your account",
  onboardingSyncFailedBody:
    "Your answers are safe on this device, but they didn't reach your account. If you continue without retrying, they'll stay local-only.",
  continueAnyway: "Continue Anyway",

  // นำทาง (แถบล่าง + ปุ่มที่ใช้ร่วมกันหลายจอ)
  navHome: "Home",
  navOverview: "Overview",
  navMealLog: "Meal Log",
  upgrade: "Upgrade",
  cancel: "Cancel",
  saveChanges: "Save Changes",

  // หน้า Home (07)
  dailyTargets: "Daily Targets",
  // เดิม "Adjust Goals" (t("adjustGoals")) — ตอนแรกตัดสินใจเก็บไว้เพราะเถียงว่า "แตะเพื่อไปดู/ไป
  // เปลี่ยนก็ยังจริงอยู่" (ดู PROMPT K.6's glossary call 8) แต่ผู้ใช้ตรวจแล้วเห็นว่ายังทำให้เข้าใจผิด
  // อยู่ดี — จอปลายทางอ่านอย่างเดียวจริงๆ ไม่มีฟอร์มให้แก้เลย ป้ายที่บอกว่า "ปรับ" (Adjust) ข้างการ์ด
  // ที่กดแล้วไปเจอแต่ตัวเลขอ่านอย่างเดียวจึงยังเป็นเท็จอยู่ ไม่ใช่แค่ต้องแม่นยำน้อยลง เปลี่ยนเป็นคำที่
  // อธิบายสิ่งที่กดแล้วเกิดขึ้นจริง (ไปดูรายละเอียด ไม่ใช่ไปแก้)
  dailyTargetsViewDetails: "View Details",
  calories: "Calories",
  protein: "Protein",
  carbs: "Carbs",
  fiber: "Fiber",
  // แทนที่ mockScan1/2Name/Subtitle เดิม (K.6) — ตอนนี้ต่อ GET /api/scan-history จริงแล้ว ลบ key
  // เก่าทิ้งไปเลยแทนที่จะปล่อยเป็น dead key ที่อาจถูกหยิบกลับมาใช้เงียบๆ ทีหลัง
  recentScansEmptyLine: "No scans yet — your recently scanned products will show up here.",
  recentScansEmptyAction: "Scan Now",
  recentScansErrorLine: "Couldn't load recent scans",
  timeJustNow: "Just now",
  timeMinutesAgoSuffix: "min ago",
  timeHoursAgoSuffix: "hr ago",
  timeYesterday: "Yesterday",
  timeDaysAgoSuffix: "days ago",

  // Daily Targets ทั้ง 3 จอ (07/08/14) — คำนวณจาก lib/nutritionTargets.ts (K.6)
  water: "Water",
  goToProfile: "Go to Profile",
  // profile ไม่มี age/height/weight/gender/activityLevel ครบ — nutritionTargets.ts's
  // "incomplete" status
  dailyTargetsIncompleteLine:
    "Add your age, height, weight, gender and activity level in Profile to see your personal daily targets.",
  // ตอบครบทุกข้อแล้วจริง แต่ gender เป็น "other" — สูตรไม่มีสัมประสิทธิ์รองรับ (nutritionTargets.ts's
  // "unsupported_sex" status) ไม่มีทางแก้ให้เสนอ ไม่ใช่ปัญหาที่โปรไฟล์ไม่ครบ
  dailyTargetsUnsupportedSexLine:
    "Daily targets aren't available — the formula we use only supports female/male right now.",
  // แยกให้เห็นชัดว่าตัวเลขไหนคำนวณจากโปรไฟล์จริง ตัวเลขไหนเป็นแนวทางทั่วไป (PROMPT K.6 ข้อ 2 — ห้าม
  // ปนสองอย่างนี้แบบเงียบๆ) — ใช้ร่วมกัน 2 จอที่โชว์แค่ 4 ค่า (ไม่มี fat): Home (07) และ Adjust Goals
  // (08) ชื่อ key ตั้งตามชุดตัวเลขที่พูดถึง ไม่ใช่ตามจอเดียว เพราะมี 2 จอใช้ค่าเดียวกันนี้จริง — แก้ข้อความ
  // นี้ให้ตรงกับ layout ของจอใดจอหนึ่งแล้วอีกจอจะพลอยเปลี่ยนไปด้วยโดยไม่ได้ตั้งใจ Goal Overview (14)
  // มีครบ 6 ค่า ใช้ dailyTargetsSourceNoteGoalOverview แยกต่างหาก
  dailyTargetsSourceNoteFourMetrics:
    "Calories, protein and carbs are calculated from your profile — fiber follows a general nutrition guideline.",
  dailyTargetsSourceNoteGoalOverview:
    "Calories, protein, carbs and fat are calculated from your profile — fiber and water follow general nutrition guidelines.",

  // หน้า Adjust Goals (08) — เปลี่ยนจากฟอร์มแก้ไขเป็นหน้าสรุปอ่านอย่างเดียว (K.6): เดิมแก้ "current"
  // (ยอดกินจริง) ได้ตรงๆ ซึ่งไม่ซื่อสัตย์ (เป็นข้อมูลที่วัดจริง ไม่ใช่ค่าที่ผู้ใช้กำหนดเอง) ส่วน "target"
  // แก้ได้แต่ไม่เคยถูกบันทึกที่ไหนเลย (save() เดิมแค่ console.log แล้วปิดหน้าต่าง) — คำถามเดิม (title
  // "Adjust Goals" + ปุ่ม Save Changes) จึงเป็นเท็จทั้งคู่ ไม่สร้างระบบ override ใหม่ (เหตุผลเดียวกับที่
  // ปฏิเสธ custom allergens ใน PROMPT J.8: ต้องมี migration ใหม่ + ต้องคง diff/carbs ให้บวกลงตัวเป๊ะ
  // กับ macro อื่นเสมอ ถ้า override แค่บางค่า — ทำครึ่งๆ กลางๆ ไม่คุ้มสำหรับแอปที่ต้องเอาไปสอบ) ทางแก้
  // จริงของ "ปรับเป้าหมาย" คือไปเปลี่ยน goal/activityLevel ที่หน้าโปรไฟล์ ตัวเลขจะคำนวณใหม่เอง — เดิม
  // คิดว่าลิงก์จาก Home เก็บชื่อ "adjustGoals" ไว้ได้ (ให้เหตุผลว่ากดเข้ามาดู/ไปเปลี่ยนก็ยังจริงอยู่)
  // แต่พบว่ายังทำให้เข้าใจผิดอยู่ดี (การ์ดข้างๆ ลิงก์เองก็ชื่อ "Daily Targets" คำว่า "ปรับ" จึงเป็นคำ
  // เดียวในแถวที่สัญญาว่ามีฟอร์มแก้ไขทั้งที่ไม่มีแล้ว) เปลี่ยนลิงก์เป็น dailyTargetsViewDetails แทน —
  // เป็นการใช้ adjustGoals key สุดท้ายจึงลบ key นั้นทิ้งไปเลยแทนที่จะปล่อยเป็น dead key
  adjustGoalsTitle: "Your Daily Targets",
  adjustGoalsSubtitle: "Calculated from your profile — change your goal or details in Profile to update these.",

  // หน้า Goal Overview (14)
  yourProgress: "Your Progress",
  recommendedFoods: "Recommended Foods",
  // ต้องบอกตรงๆ ว่าเป็นคำแนะนำทั่วไปต่อเป้าหมาย ไม่ใช่สิ่งที่วิเคราะห์จากข้อมูลผู้ใช้ (PROMPT K.6:
  // "don't let it imply it was generated from the user's data")
  recommendedFoodsNote: "General guidance for this goal — not personalized to your data.",
  recommendedFoodLoseWeight1: "Leafy greens & non-starchy vegetables",
  recommendedFoodLoseWeight2: "Lean protein (chicken breast, fish, tofu)",
  recommendedFoodLoseWeight3: "High-fiber whole grains",
  recommendedFoodLoseWeight4: "Plain water over sugary drinks",
  recommendedFoodLoseWeight5: "Fruit instead of processed snacks",
  recommendedFoodBuildMuscle1: "Lean protein at every meal",
  recommendedFoodBuildMuscle2: "Eggs and dairy",
  recommendedFoodBuildMuscle3: "Complex carbs (brown rice, oats)",
  recommendedFoodBuildMuscle4: "Nuts and seeds",
  recommendedFoodBuildMuscle5: "Protein + carbs after a workout",
  recommendedFoodMaintainHealth1: "A variety of colorful vegetables",
  recommendedFoodMaintainHealth2: "Whole grains over refined grains",
  recommendedFoodMaintainHealth3: "Lean protein sources",
  recommendedFoodMaintainHealth4: "Healthy fats (nuts, fish, olive oil)",
  recommendedFoodMaintainHealth5: "Plenty of water",
  recommendedFoodImproveEnergy1: "Iron-rich foods (spinach, lean beef)",
  recommendedFoodImproveEnergy2: "Whole grains for steady energy",
  recommendedFoodImproveEnergy3: "B-vitamin foods (eggs, whole grains)",
  recommendedFoodImproveEnergy4: "Regular hydration",
  recommendedFoodImproveEnergy5: "Limit sugary snacks that cause crashes",
  recommendedFoodBetterSleep1: "Magnesium-rich foods (nuts, leafy greens)",
  recommendedFoodBetterSleep2: "Warm milk or dairy",
  recommendedFoodBetterSleep3: "A light dinner — not heavy or spicy",
  recommendedFoodBetterSleep4: "Avoid caffeine after early afternoon",
  recommendedFoodBetterSleep5: "Complex carbs at dinner",
  recommendedFoodDiseasePrevention1: "Antioxidant-rich fruits & vegetables",
  recommendedFoodDiseasePrevention2: "Fatty fish (omega-3)",
  recommendedFoodDiseasePrevention3: "Whole grains over refined grains",
  recommendedFoodDiseasePrevention4: "Limit processed & high-sodium foods",
  recommendedFoodDiseasePrevention5: "Limit added sugar",
  // ยังไม่เคยเลือกเป้าหมายเลย (profile.goal เป็น null) — จอนี้ทั้งจอเป็นหน้ารายละเอียดของเป้าหมาย
  // เดียว ไม่มีเป้าหมายให้แสดงจริงๆ ต่างจาก dailyTargetsIncompleteLine (ตอบเป้าหมายแล้ว แค่ age/
  // height/weight/gender/activityLevel ไม่ครบ)
  goalOverviewNoGoalLine: "You haven't set a goal yet.",

  // หน้า home + การสแกน
  scanButton: "Scan",
  scannerTitle: "Scanner",
  scanBarcodeMode: "Barcode Scan",
  scanAiMealMode: "Read label with AI",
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

  // หน้าตั้งค่า (15)
  settingsTitle: "Settings",
  appearanceLabel: "Appearance",
  appearanceSystem: "System",
  appearanceLight: "Light",
  appearanceDark: "Dark",
  settingsLanguageRow: "Language / ภาษา",
  unitsLabel: "Units",
  unitsValue: "Metric",
  deepDiveLabel: "Scanalyze Deep Dive",
  free: "Free",
  notificationsLabel: "Notifications",
  comingSoon: "Coming soon",
  appVersionLabel: "App Version",
  logOut: "Log Out",
  logOutConfirmTitle: "Log Out?",
  logOutConfirmBody: "You'll need to log in again to access your account.",
  deleteAccount: "Delete Account",
  dataSyncUpdating: "Updating data… The test server may take a moment to wake up.",
  dataSyncSaved: "Showing saved data. Could not update — check your connection and retry.",
  dataSyncUnavailable: "Data is unavailable. Check your connection and retry shortly.",
  dataSyncLastUpdated: "Last updated:",
  deleteAccountConfirmTitle: "Delete Account?",
  deleteAccountConfirmBody:
    "This will permanently delete your account and all of your data. This cannot be undone.",
  notAvailableYet: "Not available yet",

  // หน้าโปรไฟล์ (16)
  profileTitle: "Profile",
  // display_name ยังไม่มีใครเขียนขึ้น backend เลย (onboarding เป็นแค่ AsyncStorage) — โชว์ข้อความ
  // กลางๆ ตรงๆ นี้แทนชื่อปลอม ("Jules") ตอนไม่รู้จักชื่อจริง ไม่ใช่การเดาชื่อ
  profileNameFallback: "Scanalyze User",
  edit: "Edit",
  yourProfile: "Your Profile",
  metricYears: "yrs",
  yourGoal: "Your Goal",
  // เดียวกับ subtitle ของ health-goal.tsx แต่ตัด "in Profile" ออก เพราะอยู่ในหน้า Profile อยู่แล้ว
  // (ดู PROMPT K.5) ให้สองจอ "อ่านสอดคล้องกัน" ตามที่ขอ ไม่ใช่ก็อปประโยคเดียวกันมาทั้งดุ้น
  goalChangeHint: "Not a fixed choice — change it anytime.",
  yourAllergens: "Your Allergens",
  noAllergensSet: "None set",
  // "Your Allergens" ต้องโชว์สิ่งที่ backend เช็คจริง (resolveAllergenCheck อ่านจาก user_allergens
  // ตรงๆ) ไม่ใช่ union ของในเครื่อง+เซิร์ฟเวอร์เหมือนเดิม — ที่มาของปัญหา "แสดงว่าป้องกันอยู่ทั้งที่
  // ยังไม่ถูกเช็คจริง" เพิ่ม 4 คีย์นี้พร้อมกันตอนแก้จุดนั้น
  allergensCouldNotVerify: "Couldn't check what's currently being scanned for.",
  allergensPendingPrefix: "Last entered on this device: ",
  allergensPendingSuffix: " — not yet confirmed saved.",
  allergensRetrySync: "Save now",
  change: "Change",
  changePassword: "Change Password",
  changeEmail: "Change Email",
  // Profile's 4 metric tiles (age/height/weight/target weight) — เพิ่มพร้อมต่อ syncOrWarn+
  // putMyProfile เข้ากับ saveEdit() ที่เดิมเขียนแค่ AsyncStorage เฉยๆ ไม่เคยขึ้น backend เลย
  ageInvalidRange: "Enter an age between 1 and 120.",
  heightInvalidRange: "Enter a height between 50 and 250 cm.",
  weightInvalidRange: "Enter a weight between 20 and 300 kg.",
  profileSaveFailedLocalTitle: "Couldn't save on this device",
  profileSaveFailedLocalBody: "Try again — this value wasn't saved.",

  // หน้าอัปเกรด / Paywall (17)
  paywallHeadline: "See exactly what's in your food",
  currentPlanLabel: "Your current plan",
  freePriceLabel: "฿0/month",
  freeBullet1: "Basic scan with traffic-light label",
  freeBullet2: "Limited scans per month",
  premiumLabel: "Premium",
  benefit1Title: "Unlimited Scans",
  benefit1Body: "Scan as many products and meals as you like",
  benefit2Title: "UPF Score & Deep Dive Analysis",
  benefit2Body: "See the full ingredient-level processing score behind every scan",
  benefit3Title: "Ingredient & Additive Alerts",
  benefit3Body: "Get notified the moment a scan contains something you're watching for",
  benefit4Title: "Custom Health Goals",
  benefit4Body: "Daily targets tailored to your own health goal",
  monthlyLabel: "Monthly",
  yearlyLabel: "Yearly",
  bestValueBadge: "Best Value",
  yearlyPriceValue: "฿1,599",
  perYear: "/year",
  yearlySavings: "≈ ฿133/month · Save ฿1,389 (46%) vs. Monthly",
  monthlyPriceValue: "฿249",
  perMonth: "/month",
  chooseMonthly: "Choose Monthly",
  chooseYearly: "Choose Yearly",
  restorePurchase: "Restore Purchase",
  cancelAnytimeFootnote: "Cancel anytime in Settings.",

  // ลืมรหัสผ่าน (18/19)
  forgotPasswordLink: "Forgot Password?",
  resetPasswordTitle: "Reset your password",
  resetPasswordBody: "Enter the email associated with your account and we'll send you a reset link",
  sendResetLink: "Send Reset Link",
  checkYourEmail: "Check your email",
  resetLinkSentPrefix: "We sent a password reset link to ",
  resendCooldownPrefix: "Didn't get it? Resend in ",
  resendResetLink: "Didn't get it? Resend",
  resendingResetLink: "Sending another link…",

  // ข้อความ error จาก Supabase Auth (ตัว SDK คืนเป็นอังกฤษเสมอ — แปลงเป็น key พวกนี้ผ่าน
  // lib/authErrors.ts ก่อนแสดงผล ข้อความที่ไม่เข้าเงื่อนไขไหนเลยจะโชว์ดิบๆ จาก SDK แทน)
  authInvalidCredentials: "Incorrect email or password",
  authInvalidEmail: "Enter a valid email address",
  authEmailAlreadyRegistered: "This email is already registered",
  authWeakPassword: "Password doesn't meet the requirements",
  authEmailRateLimited: "Too many emails requested — wait a while and try again",
  authRequestRateLimited: "Too many requests — wait a while and try again",
  authNetworkError: "Couldn't connect — check your internet connection and try again",
  authNotConfigured: "Supabase isn't configured yet — check your .env file",
  googleAuthNotConfigured: "Google Sign-In isn't configured yet — add the Google client IDs and rebuild the app",
  googleNativeAppRequired: "Google Sign-In is available in the iOS and Android app",
  googleProviderNotEnabled: "Google Sign-In hasn't been enabled for this Scanalyze project yet",
  googleIdTokenMissing: "Google didn't return an ID token — check the Web client ID for this app",
  googleSignInInProgress: "Google Sign-In is already in progress",
  googlePlayServicesUnavailable: "Google Play Services is unavailable or needs to be updated",
  googleNativeRebuildRequired: "This app build doesn't include Google Sign-In yet — rebuild the native app",
  googleClientConfigurationInvalid:
    "Google rejected this app's client configuration — check the package name, bundle ID, and signing SHA-1",
  googleEmailLinkFailed:
    "A Scanalyze account already uses this email, but Google couldn't link it — log in with email and password instead",
  googleIdentityAlreadyLinked: "This Google account is already linked to a different Scanalyze account",
  confirmEmailBody: "We sent a confirmation link to ",

  // ลิงก์ยืนยันอีเมล/รีเซ็ตรหัสผ่านที่เปิดจากอีเมล (confirm-email.tsx, reset-password.tsx,
  // new-password.tsx) — เพิ่มพร้อมกับตอนแก้ redirect ที่หายไปตั้งแต่ PROMPT J.3
  //
  // 4 สถานะที่แยกกันได้จริง (ไม่ใช่ 5 — "หมดอายุ" กับ "ถูกใช้ไปแล้ว" ใช้ error code เดียวกันเป๊ะจาก
  // Supabase เอง "otp_expired" ไม่มีทางแยกจริงได้ ดูคอมเมนต์ที่ AuthDeepLinkOutcome ใน
  // lib/authDeepLink.ts) ห้ามใช้ authLinkExpiredTitle/Body เป็น catch-all ของทุกสถานะเหมือนเดิม
  authLinkNoTokenTitle: "This link doesn't look right",
  authLinkNoTokenBody: "We couldn't find a confirmation code in it. Try opening it again from your email.",
  authLinkExpiredTitle: "This link no longer works",
  authLinkExpiredBody: "It may have expired or already been used. Request a new one from the app.",
  authLinkNetworkTitle: "Couldn't connect",
  authLinkNetworkBody: "Check your internet connection, then try opening the link again.",
  authLinkUnexpectedTitle: "Something went wrong",
  authLinkUnexpectedBody: "We couldn't complete this. Try opening the link again, or request a new one.",
  backToLogin: "Back to Log In",
  authSwitchAccountTitle: "Switch accounts?",
  authSwitchAccountBodyPrefix: "You're currently signed in as ",
  authSwitchAccountBodySuffix: ". Opening this link may sign you into a different account.",
  newPasswordTitle: "Set a new password",
  newPasswordBody: "Choose a new password for your account.",
  confirmPassword: "Confirm Password",
  passwordMismatch: "Passwords don't match",
  updatePassword: "Update Password",
  passwordUpdatedTitle: "Password updated",
  // เดิม "Continuing…" (auto-sign-in ต่อเข้าแอปเลย) — ตัดสินใจแล้วให้ sign out จาก recovery
  // session แล้วบังคับล็อกอินใหม่ด้วยรหัสผ่านใหม่แทน (ดู new-password.tsx's handleUpdatePassword)
  passwordUpdatedBody: "Log in with your new password to continue.",
  authRecoveryLinkRequired: "Open the reset link from your email first.",

  // สแกน — สถานะระหว่างเรียก backend จริง (loading/error overlay ทับกล้อง)
  scanAnalyzing: "Analyzing...",
  scanErrorTitle: "Something went wrong",
  retry: "Retry",
  back: "Back",
  unidentifiedProductFromPhoto: "Unidentified product (from photo)",
  lowConfidenceWarning: "AI wasn't fully confident reading this label — consider retaking the photo",

  // หน้าผลวิเคราะห์ (10/11) — คำศัพท์ล็อกตาม docs/design/thai-copy-glossary.md ทุกคำ
  productAnalysisTitle: "Product Analysis",
  segmentSimple: "Simple",
  segmentExplain: "Explain",
  segmentDeepDive: "Deep Dive",
  nutritionScoreLabel: "Nutrition Score",
  nutriScoreUnavailable: "Not available for this product",
  // 5 คำอธิบายสั้นๆ ต่อเกรด — glossary ให้ตัวอย่างไว้แค่เกรด E ("Very poor nutritional
  // quality") ที่เหลือเรียงตามมาตรฐานสาธารณะของ Nutri-Score เอง (A ดีที่สุด → E แย่ที่สุด)
  nutriScoreDescA: "Very good nutritional quality",
  nutriScoreDescB: "Good nutritional quality",
  nutriScoreDescC: "Moderate nutritional quality",
  nutriScoreDescD: "Poor nutritional quality",
  nutriScoreDescE: "Very poor nutritional quality",
  // เกรดนี้มาจาก field แยกของ Open Food Facts เอง ไม่ได้คำนวณจาก nutriments ของเราเอง — สินค้าหนึ่ง
  // มีเกรดจริงพร้อมกับ nutrimentsAvailable เป็น false ได้ (ดู KeyNotesCard) อ่านพร้อมกันแล้วดู
  // ขัดแย้งถ้าไม่บอกที่มา — โชว์เฉพาะตอน nutrimentsAvailable เป็น false
  nutriScoreProvenanceDisclaimer: "From Open Food Facts — no detailed nutrition data available for this product",
  upfLevelLabel: "UPF Level",
  upfLevelHigh: "High",
  upfLevelModerate: "Moderate",
  upfLevelLow: "Low",
  keyNotesLabel: "Key Notes",
  keyNotesEmpty: "No notable concerns",
  keyNotesUnavailable: "No nutrition data available to check",
  // รหัสจาก backend's productExplainer.ts (buildKeyNotes) — คงที่ตรงกับที่นั่นเป๊ะๆ ห้ามเปลี่ยนชื่อ
  // คีย์ที่นี่โดยไม่แก้ backend คู่กัน ไม่งั้น t() จะได้คีย์ดิบๆ กลับมาแสดงแทนข้อความจริง
  keyNoteHighFat: "High in fat",
  keyNoteHighSaturatedFat: "High in saturated fat",
  keyNoteHighSugar: "High in sugar",
  // ตรงกับ glossary's locked "High in sodium" (docs/design/thai-copy-glossary.md)
  keyNoteHighSodium: "High in sodium",
  // ตรงกับ glossary's locked "Contains artificial colors"
  keyNoteAdditiveColorant: "Contains artificial colors",
  keyNoteAdditivePreservative: "Contains preservatives",
  keyNoteAdditiveAntioxidant: "Contains antioxidants/acidity regulators",
  keyNoteAdditiveEmulsifier: "Contains emulsifiers/stabilizers",
  keyNoteAdditiveAcidityRegulator: "Contains acidity regulators",
  keyNoteAdditiveFlavorEnhancer: "Contains flavor enhancers",
  keyNoteAdditiveSweetenerOrGlaze: "Contains sweeteners/glazing agents",
  allergenAlertsLabel: "Allergen Alerts",
  noAllergensDetected: "No allergens detected",
  allergenCheckLoginPrompt: "Log in to check for your allergens",
  allergenCheckNoProfile: "You haven't set up an allergen list yet — add one so we can check for you",
  allergenCheckUnreliable: "We can't verify allergens for this product — please photograph the label",
  youAreAllergicToPrefix: "You're allergic to: ",
  goalMatchLabel: "Goal Match",
  goalMatchDoesNotMatch: "Does not match your goals",
  goalMatchesGoalPrefix: "Matches your goal: ",
  goalDoesNotMatchGoalPrefix: "Does not match your goal: ",
  goalMatchNotAvailable: "Goal Match not available yet",
  // ต่างจาก goalMatchNotAvailable ด้านบน — เคสนี้คือเช็คไม่สำเร็จเลย (server error/เน็ตหลุด) ไม่ใช่
  // แค่ยังไม่เคยตั้งเป้าหมาย ต้องอ่านออกว่าไม่ปกติ (ดู PROMPT K.6 ข้อ 4)
  goalMatchCheckFailed: "Couldn't check right now",
  goalMatchDisclaimer: "First-pass estimate, not a full nutrition analysis",
  addToMealLogButton: "Add to Meal Log",
  scanAnotherButton: "Scan Another",
  // เดิมคือ "Why is this considered UPF?" ตายตัวสำหรับ NOVA 4 อย่างเดียว ทั้งที่การ์ดนี้โชว์ทุก
  // NOVA group (1-4) — เจอจริงว่า NOVA 1 ก็ยังขึ้นหัวข้อ UPF อยู่ ขัดกับเนื้อความข้างล่างที่บอกว่า
  // ไม่ใช่อาหารแปรรูปขั้นสูงเลย เปลี่ยนเป็นหัวข้อกลางๆ ที่จริงสำหรับทั้ง 4 กลุ่ม แทนที่จะแยก 4 ข้อความ
  // (HANDOFF/reskin มีตัวอย่างแค่เคส UPF เคสเดียว ไม่ได้ระบุหัวข้อแยกตาม NOVA group ไว้)
  whyThisNovaClassification: "Why this NOVA classification?",
  ingredientBreakdownLabel: "Ingredient Breakdown",
  noIngredientData: "No ingredient data available",

  // Screen 12 — Add to Meal Log
  mealTypeLabel: "Meal Type",
  mealTypeBreakfast: "Breakfast",
  mealTypeLunch: "Lunch",
  mealTypeDinner: "Dinner",
  mealTypeSnack: "Snack",
  portionSizeLabel: "Portion Size",
  portionSingular: "portion",
  portionsPlural: "portions",
  // ป้ายกำกับฐานที่ติดไปกับตัวเลขจริงต่อเอนทรี (lib/nutritionBasis.ts's formatNutritionBasisLabel)
  // แทนที่ portionSizeDisclaimer เดิม (retired — ดู thai-copy-glossary.md) ต่างจากตัวนั้นตรงที่บอก
  // "ฐานที่ใช้จริง" ของแถวนี้โดยเฉพาะ ไม่ใช่คำเตือนกลางๆ ที่ใช้ร่วมกันทุกแถวเหมือนกันหมด
  perPackageLabel: "per package",
  per100gLabel: "per 100 g",
  summaryMixedBasisNote: "Includes both per-package and per-100 g estimates.",
  portionBasisExplainer: "Calculated per package when the size is known, otherwise per 100 g.",
  timeLabel: "Time",
  notesLabel: "Notes (optional)",
  mealLogNeedsBarcodeTitle: "Can't log this item yet",
  mealLogNeedsBarcodeBody:
    "Only barcode-scanned products can be added to the meal log right now — items identified from a photo aren't in the catalog yet.",

  // Screen 13 — Meal Log
  dailySummaryLabel: "Daily Summary",
  mealTodaySingular: "meal today",
  mealsTodayPlural: "meals today",
  fat: "Fat",
  upfMetricLabel: "UPF",
  summaryExcludesPrefix: "Totals don't include ",
  summaryExcludesItemSingular: " item with no nutrition data.",
  summaryExcludesItemPlural: " items with no nutrition data.",
  searchMealsPlaceholder: "Search meals…",
  segmentAllLabel: "All",
  todayLabel: "Today",
  mealLogEntryNoNutritionData: "No nutrition data for this product",
  mealLogEmptyLine: "No meals logged today yet.",
  mealLogAllLoggedLine: "That's everything logged today.",
  mealLogNoResultsLine: "No meals match your search.",
  mealLogClearSearchButton: "Clear search",
  mealLogLoginPrompt: "Log in to see your meal log",
  sessionExpiredTitle: "You've been signed out",
  sessionExpiredBody: "Log in again to continue.",

  // ปุ่มเปลี่ยนภาษา
  languageName: "English",
} as const;

export type TranslationKey = keyof typeof en;

export const th: Record<TranslationKey, string> = {
  joinForFree: "สมัครฟรี",
  login: "เข้าสู่ระบบ",

  continue: "ถัดไป",
  skip: "ข้าม",

  close: "ปิด",
  loginTitle: "เข้าสู่ระบบ Scanalyze",
  createAccountTitle: "สร้างบัญชี",
  email: "อีเมล",
  password: "รหัสผ่าน",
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
  genderNutritionNote: "ใช้คำนวณเป้าหมายโภชนาการรายวันของคุณ — ตอนนี้สูตรที่ใช้รองรับแค่หญิง/ชายเท่านั้น",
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

  healthGoalTitle: "ตอนนี้อยากโฟกัสอะไรก่อน",
  healthGoalSubtitle: "จะโชว์คู่กับผลสแกนของคุณ เปลี่ยนได้ทุกเมื่อที่หน้าโปรไฟล์",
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
  searchAllergens: "ค้นหาสารก่อภูมิแพ้",
  searchAllergensPlaceholder: "พิมพ์ชื่อสารก่อภูมิแพ้...",
  allergenSearchNoMatch:
    "ไม่พบรายการที่ตรงกัน ข้อมูลสารก่อภูมิแพ้ของสินค้าบันทึกไว้แค่ 14 ชนิดตามมาตรฐานสากลเท่านั้น สิ่งที่อยู่นอกรายการนี้ แอปจึงตรวจสอบให้ไม่ได้",

  onboardingSyncFailedTitle: "บันทึกขึ้นบัญชีไม่สำเร็จ",
  onboardingSyncFailedBody:
    "คำตอบของคุณปลอดภัยอยู่ในเครื่องนี้แล้ว แต่ยังไม่ถึงบัญชีของคุณ ถ้าเลือกไปต่อโดยไม่ลองใหม่ ข้อมูลนี้จะอยู่แค่ในเครื่องนี้เท่านั้น",
  continueAnyway: "ไปต่อเลย",

  navHome: "หน้าแรก",
  navOverview: "ภาพรวม",
  navMealLog: "บันทึกมื้ออาหาร",
  upgrade: "อัปเกรด",
  cancel: "ยกเลิก",
  saveChanges: "บันทึก",

  dailyTargets: "เป้าหมายรายวัน",
  dailyTargetsViewDetails: "ดูรายละเอียด",
  calories: "พลังงาน",
  protein: "โปรตีน",
  carbs: "คาร์บ",
  fiber: "ใยอาหาร",
  recentScansEmptyLine: "ยังไม่มีประวัติการสแกน — สินค้าที่คุณสแกนล่าสุดจะโชว์ที่นี่",
  recentScansEmptyAction: "สแกนเลย",
  recentScansErrorLine: "โหลดประวัติการสแกนไม่สำเร็จ",
  timeJustNow: "เมื่อสักครู่",
  timeMinutesAgoSuffix: "นาทีที่แล้ว",
  timeHoursAgoSuffix: "ชั่วโมงที่แล้ว",
  timeYesterday: "เมื่อวาน",
  timeDaysAgoSuffix: "วันที่แล้ว",

  water: "น้ำ",
  goToProfile: "ไปที่โปรไฟล์",
  dailyTargetsIncompleteLine: "เพิ่มอายุ ส่วนสูง น้ำหนัก เพศ และระดับกิจกรรมที่หน้าโปรไฟล์ เพื่อดูเป้าหมายรายวันของคุณ",
  dailyTargetsUnsupportedSexLine: "ยังแสดงเป้าหมายรายวันไม่ได้ — ตอนนี้สูตรที่ใช้รองรับแค่หญิง/ชายเท่านั้น",
  dailyTargetsSourceNoteFourMetrics: "พลังงาน โปรตีน และคาร์บคำนวณจากโปรไฟล์ของคุณ — ใยอาหารใช้ค่าแนะนำทั่วไป",
  dailyTargetsSourceNoteGoalOverview: "พลังงาน โปรตีน คาร์บ และไขมันคำนวณจากโปรไฟล์ของคุณ — ใยอาหารและน้ำใช้ค่าแนะนำทั่วไป",

  adjustGoalsTitle: "เป้าหมายรายวันของคุณ",
  adjustGoalsSubtitle: "คำนวณจากข้อมูลโปรไฟล์ของคุณ — เปลี่ยนเป้าหมายหรือข้อมูลส่วนตัวที่หน้าโปรไฟล์เพื่ออัปเดตตัวเลขนี้",

  yourProgress: "ความคืบหน้า",
  recommendedFoods: "อาหารที่แนะนำ",
  recommendedFoodsNote: "คำแนะนำทั่วไปสำหรับเป้าหมายนี้ — ไม่ได้วิเคราะห์จากข้อมูลของคุณ",
  recommendedFoodLoseWeight1: "ผักใบเขียวและผักที่มีแป้งน้อย",
  recommendedFoodLoseWeight2: "โปรตีนไขมันต่ำ (อกไก่ ปลา เต้าหู้)",
  recommendedFoodLoseWeight3: "ธัญพืชไม่ขัดสีที่มีใยอาหารสูง",
  recommendedFoodLoseWeight4: "ดื่มน้ำเปล่าแทนเครื่องดื่มรสหวาน",
  recommendedFoodLoseWeight5: "ผลไม้แทนขนมแปรรูป",
  recommendedFoodBuildMuscle1: "โปรตีนทุกมื้อ",
  recommendedFoodBuildMuscle2: "ไข่และผลิตภัณฑ์นม",
  recommendedFoodBuildMuscle3: "คาร์บเชิงซ้อน (ข้าวกล้อง ข้าวโอ๊ต)",
  recommendedFoodBuildMuscle4: "ถั่วและเมล็ดพืช",
  recommendedFoodBuildMuscle5: "โปรตีน + คาร์บหลังออกกำลังกาย",
  recommendedFoodMaintainHealth1: "ผักหลากสีให้ครบทุกวัน",
  recommendedFoodMaintainHealth2: "ธัญพืชไม่ขัดสีแทนแป้งขัดขาว",
  recommendedFoodMaintainHealth3: "โปรตีนไขมันต่ำ",
  recommendedFoodMaintainHealth4: "ไขมันดี (ถั่ว ปลา น้ำมันมะกอก)",
  recommendedFoodMaintainHealth5: "ดื่มน้ำให้เพียงพอ",
  recommendedFoodImproveEnergy1: "อาหารที่มีธาตุเหล็ก (ผักโขม เนื้อแดงไม่ติดมัน)",
  recommendedFoodImproveEnergy2: "ธัญพืชไม่ขัดสีให้พลังงานสม่ำเสมอ",
  recommendedFoodImproveEnergy3: "อาหารที่มีวิตามินบี (ไข่ ธัญพืชไม่ขัดสี)",
  recommendedFoodImproveEnergy4: "ดื่มน้ำสม่ำเสมอ",
  recommendedFoodImproveEnergy5: "ลดขนมหวานที่ทำให้พลังงานตก",
  recommendedFoodBetterSleep1: "อาหารที่มีแมกนีเซียม (ถั่ว ผักใบเขียว)",
  recommendedFoodBetterSleep2: "นมอุ่นหรือผลิตภัณฑ์นม",
  recommendedFoodBetterSleep3: "มื้อเย็นเบาๆ ไม่มันไม่เผ็ด",
  recommendedFoodBetterSleep4: "เลี่ยงคาเฟอีนหลังบ่าย",
  recommendedFoodBetterSleep5: "คาร์บเชิงซ้อนมื้อเย็น",
  recommendedFoodDiseasePrevention1: "ผักผลไม้ที่มีสารต้านอนุมูลอิสระ",
  recommendedFoodDiseasePrevention2: "ปลาที่มีโอเมก้า 3",
  recommendedFoodDiseasePrevention3: "ธัญพืชไม่ขัดสีแทนแป้งขัดขาว",
  recommendedFoodDiseasePrevention4: "ลดอาหารแปรรูปและโซเดียมสูง",
  recommendedFoodDiseasePrevention5: "ลดน้ำตาลที่เติมเพิ่ม",
  goalOverviewNoGoalLine: "คุณยังไม่ได้ตั้งเป้าหมาย",

  scanButton: "สแกน",
  scannerTitle: "สแกน",
  scanBarcodeMode: "สแกนบาร์โค้ด",
  scanAiMealMode: "อ่านฉลากด้วย AI",
  scanHint: "จัดบาร์โค้ดให้อยู่กลางกรอบ",
  scanPermissionTitle: "ขออนุญาตใช้กล้อง",
  scanPermissionBody: "Scanalyze ต้องใช้กล้องเพื่ออ่านบาร์โค้ดบนสินค้า",
  scanPermissionButton: "อนุญาตให้ใช้กล้อง",
  scanCancel: "ยกเลิก",
  scanNotConnected: "ยังไม่ได้ต่อกับเซิร์ฟเวอร์ — บาร์โค้ดที่สแกนได้:",
  dataCredit: "ข้อมูลสินค้าจาก Open Food Facts ใช้ภายใต้สัญญาอนุญาต ODbL",

  settingsTitle: "ตั้งค่า",
  appearanceLabel: "ธีม",
  appearanceSystem: "ระบบ",
  appearanceLight: "สว่าง",
  appearanceDark: "มืด",
  settingsLanguageRow: "Language / ภาษา",
  unitsLabel: "หน่วยวัด",
  unitsValue: "เมตริก",
  deepDiveLabel: "Scanalyze Deep Dive",
  free: "ฟรี",
  notificationsLabel: "การแจ้งเตือน",
  comingSoon: "เร็วๆ นี้",
  appVersionLabel: "เวอร์ชันแอป",
  logOut: "ออกจากระบบ",
  logOutConfirmTitle: "ออกจากระบบ?",
  logOutConfirmBody: "คุณจะต้องเข้าสู่ระบบใหม่เพื่อใช้งานบัญชีของคุณอีกครั้ง",
  deleteAccount: "ลบบัญชี",
  dataSyncUpdating: "กำลังอัปเดตข้อมูล… เซิร์ฟเวอร์ทดสอบอาจใช้เวลาสักครู่ในการเริ่มทำงาน",
  dataSyncSaved: "กำลังแสดงข้อมูลที่บันทึกไว้ อัปเดตไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่",
  dataSyncUnavailable: "ยังโหลดข้อมูลไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่อีกสักครู่",
  dataSyncLastUpdated: "อัปเดตล่าสุด:",
  deleteAccountConfirmTitle: "ลบบัญชี?",
  deleteAccountConfirmBody: "การลบบัญชีจะลบข้อมูลทั้งหมดของคุณอย่างถาวรและไม่สามารถกู้คืนได้",
  notAvailableYet: "ยังไม่เปิดให้ใช้งาน",

  profileTitle: "โปรไฟล์",
  profileNameFallback: "ผู้ใช้งาน Scanalyze",
  edit: "แก้ไข",
  yourProfile: "โปรไฟล์ของคุณ",
  metricYears: "ปี",
  yourGoal: "เป้าหมายของคุณ",
  goalChangeHint: "เปลี่ยนได้ทุกเมื่อ ไม่ใช่ตัวเลือกที่ตายตัว",
  yourAllergens: "สารก่อภูมิแพ้ของคุณ",
  noAllergensSet: "ยังไม่มีรายการ",
  allergensCouldNotVerify: "ตรวจสอบรายการที่กำลังเช็คอยู่ไม่สำเร็จ",
  allergensPendingPrefix: "ที่กรอกล่าสุดในเครื่องนี้: ",
  allergensPendingSuffix: " — ยังไม่ยืนยันว่าบันทึกสำเร็จ",
  allergensRetrySync: "บันทึกตอนนี้",
  change: "เปลี่ยน",
  changePassword: "เปลี่ยนรหัสผ่าน",
  changeEmail: "เปลี่ยนอีเมล",
  ageInvalidRange: "กรอกอายุระหว่าง 1 ถึง 120 ปี",
  heightInvalidRange: "กรอกส่วนสูงระหว่าง 50 ถึง 250 ซม.",
  weightInvalidRange: "กรอกน้ำหนักระหว่าง 20 ถึง 300 กก.",
  profileSaveFailedLocalTitle: "บันทึกในเครื่องไม่สำเร็จ",
  profileSaveFailedLocalBody: "ลองใหม่อีกครั้ง — ค่านี้ยังไม่ถูกบันทึก",

  paywallHeadline: "รู้ทุกอย่างที่อยู่ในอาหารของคุณ",
  currentPlanLabel: "แผนปัจจุบันของคุณ",
  freePriceLabel: "฿0/เดือน",
  freeBullet1: "สแกนพื้นฐานพร้อมป้ายไฟจราจร",
  freeBullet2: "จำกัดจำนวนสแกนต่อเดือน",
  premiumLabel: "พรีเมียม",
  benefit1Title: "สแกนได้ไม่จำกัด",
  benefit1Body: "สแกนสินค้าและมื้ออาหารได้มากเท่าที่ต้องการ",
  benefit2Title: "คะแนน UPF และวิเคราะห์เจาะลึก",
  benefit2Body: "ดูคะแนนการแปรรูปแบบเจาะลึกในทุกส่วนประกอบของทุกการสแกน",
  benefit3Title: "แจ้งเตือนส่วนประกอบและวัตถุเจือปน",
  benefit3Body: "รับการแจ้งเตือนทันทีที่พบส่วนประกอบหรือวัตถุเจือปนที่คุณกังวล",
  benefit4Title: "เป้าหมายสุขภาพเฉพาะบุคคล",
  benefit4Body: "ปรับเป้าหมายรายวันให้ตรงกับเป้าหมายสุขภาพของคุณ",
  monthlyLabel: "รายเดือน",
  yearlyLabel: "รายปี",
  bestValueBadge: "คุ้มที่สุด",
  yearlyPriceValue: "฿1,599",
  perYear: "/ปี",
  yearlySavings: "เฉลี่ย ฿133/เดือน · ประหยัด ฿1,389 (46%) เมื่อเทียบกับรายเดือน",
  monthlyPriceValue: "฿249",
  perMonth: "/เดือน",
  chooseMonthly: "เลือกรายเดือน",
  chooseYearly: "เลือกรายปี",
  restorePurchase: "กู้คืนการซื้อ",
  cancelAnytimeFootnote: "ยกเลิกได้ทุกเมื่อในหน้าตั้งค่า",

  forgotPasswordLink: "ลืมรหัสผ่าน?",
  resetPasswordTitle: "รีเซ็ตรหัสผ่านของคุณ",
  resetPasswordBody: "กรอกอีเมลที่ผูกกับบัญชีของคุณ แล้วเราจะส่งลิงก์รีเซ็ตให้คุณ",
  sendResetLink: "ส่งลิงก์รีเซ็ต",
  checkYourEmail: "ตรวจสอบอีเมลของคุณ",
  resetLinkSentPrefix: "เราได้ส่งลิงก์รีเซ็ตรหัสผ่านไปที่ ",
  resendCooldownPrefix: "ยังไม่ได้รับ? ส่งอีกครั้งใน ",
  resendResetLink: "ยังไม่ได้รับ? ส่งอีกครั้ง",
  resendingResetLink: "กำลังส่งลิงก์อีกครั้ง…",

  authInvalidCredentials: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  authInvalidEmail: "กรุณากรอกอีเมลให้ถูกต้อง",
  authEmailAlreadyRegistered: "อีเมลนี้ถูกใช้ลงทะเบียนแล้ว",
  authWeakPassword: "รหัสผ่านไม่ตรงตามเงื่อนไขที่กำหนด",
  authEmailRateLimited: "ขอส่งอีเมลบ่อยเกินไป — กรุณารอสักครู่แล้วลองใหม่",
  authRequestRateLimited: "ส่งคำขอบ่อยเกินไป — กรุณารอสักครู่แล้วลองใหม่",
  authNetworkError: "เชื่อมต่อไม่ได้ — ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่",
  authNotConfigured: "ยังไม่ได้ตั้งค่า Supabase — ตรวจสอบไฟล์ .env",
  googleAuthNotConfigured: "ยังไม่ได้ตั้งค่า Google Sign-In — เพิ่ม Google client ID แล้ว build แอปใหม่",
  googleNativeAppRequired: "Google Sign-In ใช้งานได้ในแอป iOS และ Android",
  googleProviderNotEnabled: "โปรเจกต์ Scanalyze นี้ยังไม่ได้เปิด Google Sign-In",
  googleIdTokenMissing: "Google ไม่ได้ส่ง ID token กลับมา — ตรวจสอบ Web client ID ของแอป",
  googleSignInInProgress: "กำลังลงชื่อเข้าใช้ด้วย Google อยู่แล้ว",
  googlePlayServicesUnavailable: "Google Play Services ใช้งานไม่ได้หรือต้องอัปเดต",
  googleNativeRebuildRequired: "แอป build นี้ยังไม่มี Google Sign-In — กรุณา build native app ใหม่",
  googleClientConfigurationInvalid:
    "Google ปฏิเสธการตั้งค่า client ของแอป — ตรวจสอบ package name, bundle ID และ SHA-1 ที่ใช้เซ็น",
  googleEmailLinkFailed:
    "มีบัญชี Scanalyze ที่ใช้อีเมลนี้อยู่แล้ว แต่ Google เชื่อมบัญชีให้ไม่ได้ — กรุณาเข้าใช้ด้วยอีเมลและรหัสผ่าน",
  googleIdentityAlreadyLinked: "บัญชี Google นี้เชื่อมกับบัญชี Scanalyze อื่นอยู่แล้ว",
  confirmEmailBody: "เราได้ส่งลิงก์ยืนยันบัญชีไปที่ ",

  authLinkNoTokenTitle: "ลิงก์นี้ดูไม่ถูกต้อง",
  authLinkNoTokenBody: "หารหัสยืนยันในลิงก์นี้ไม่เจอ ลองเปิดลิงก์จากอีเมลอีกครั้ง",
  authLinkExpiredTitle: "ลิงก์นี้ใช้ไม่ได้แล้ว",
  authLinkExpiredBody: "ลิงก์อาจหมดอายุหรือถูกใช้ไปแล้ว ขอลิงก์ใหม่จากในแอปได้เลย",
  authLinkNetworkTitle: "เชื่อมต่อไม่ได้",
  authLinkNetworkBody: "ตรวจสอบอินเทอร์เน็ตแล้วลองเปิดลิงก์อีกครั้ง",
  authLinkUnexpectedTitle: "เกิดข้อผิดพลาด",
  authLinkUnexpectedBody: "ทำรายการนี้ไม่สำเร็จ ลองเปิดลิงก์อีกครั้ง หรือขอลิงก์ใหม่",
  backToLogin: "กลับไปหน้าเข้าสู่ระบบ",
  authSwitchAccountTitle: "สลับบัญชี?",
  authSwitchAccountBodyPrefix: "ตอนนี้คุณเข้าสู่ระบบอยู่ในชื่อ ",
  authSwitchAccountBodySuffix: " การเปิดลิงก์นี้อาจเปลี่ยนไปเป็นอีกบัญชีหนึ่ง",
  newPasswordTitle: "ตั้งรหัสผ่านใหม่",
  newPasswordBody: "เลือกรหัสผ่านใหม่สำหรับบัญชีของคุณ",
  confirmPassword: "ยืนยันรหัสผ่าน",
  passwordMismatch: "รหัสผ่านไม่ตรงกัน",
  updatePassword: "เปลี่ยนรหัสผ่าน",
  passwordUpdatedTitle: "เปลี่ยนรหัสผ่านสำเร็จ",
  passwordUpdatedBody: "เข้าสู่ระบบด้วยรหัสผ่านใหม่เพื่อไปต่อ",
  authRecoveryLinkRequired: "เปิดลิงก์รีเซ็ตรหัสผ่านจากอีเมลก่อน",

  scanAnalyzing: "กำลังวิเคราะห์...",
  scanErrorTitle: "เกิดข้อผิดพลาด",
  retry: "ลองใหม่",
  back: "ย้อนกลับ",
  unidentifiedProductFromPhoto: "ไม่ทราบชื่อสินค้า (จากภาพถ่าย)",
  lowConfidenceWarning: "AI ยังไม่มั่นใจเต็มที่ในการอ่านฉลากนี้ — ลองถ่ายรูปใหม่ให้ชัดขึ้น",

  productAnalysisTitle: "ผลวิเคราะห์",
  segmentSimple: "สรุป",
  segmentExplain: "อธิบาย",
  segmentDeepDive: "เจาะลึก",
  nutritionScoreLabel: "คะแนนโภชนาการ",
  nutriScoreUnavailable: "ไม่มีข้อมูลสำหรับสินค้านี้",
  nutriScoreDescA: "คุณค่าทางโภชนาการดีมาก",
  nutriScoreDescB: "คุณค่าทางโภชนาการดี",
  nutriScoreDescC: "คุณค่าทางโภชนาการปานกลาง",
  nutriScoreDescD: "คุณค่าทางโภชนาการต่ำ",
  nutriScoreDescE: "คุณค่าทางโภชนาการต่ำมาก",
  nutriScoreProvenanceDisclaimer: "จาก Open Food Facts — ไม่มีข้อมูลโภชนาการละเอียดสำหรับสินค้านี้",
  upfLevelLabel: "ระดับการแปรรูป",
  upfLevelHigh: "สูง",
  upfLevelModerate: "ปานกลาง",
  upfLevelLow: "ต่ำ",
  keyNotesLabel: "ข้อควรรู้",
  keyNotesEmpty: "ไม่มีข้อควรระวังเป็นพิเศษ",
  keyNotesUnavailable: "ยังไม่มีข้อมูลโภชนาการให้ตรวจสอบ",
  // ข้อความเดิมเป๊ะๆ ที่เคยฮาร์ดโค้ดอยู่ใน backend's productExplainer.ts — ย้ายมาไว้ที่นี่เฉยๆ
  // ไม่ได้เปลี่ยนคำ ผู้ใช้ไทยไม่เห็นความต่างจากก่อนแก้บั๊กนี้เลย
  keyNoteHighFat: "ไขมันสูง",
  keyNoteHighSaturatedFat: "ไขมันอิ่มตัวสูง",
  keyNoteHighSugar: "น้ำตาลสูง",
  keyNoteHighSodium: "โซเดียม/เกลือสูง",
  keyNoteAdditiveColorant: "มีสีผสมอาหาร",
  keyNoteAdditivePreservative: "มีสารกันเสีย",
  keyNoteAdditiveAntioxidant: "มีสารต้านอนุมูลอิสระ/สารควบคุมความเป็นกรด",
  keyNoteAdditiveEmulsifier: "มีอิมัลซิไฟเออร์/สารเพิ่มความคงตัว",
  keyNoteAdditiveAcidityRegulator: "มีสารควบคุมความเป็นกรด",
  keyNoteAdditiveFlavorEnhancer: "มีวัตถุปรุงแต่งรส",
  keyNoteAdditiveSweetenerOrGlaze: "มีสารให้ความหวาน/สารเคลือบผิว",
  allergenAlertsLabel: "สารก่อภูมิแพ้",
  noAllergensDetected: "ไม่พบสารก่อภูมิแพ้",
  allergenCheckLoginPrompt: "เข้าสู่ระบบเพื่อตรวจสารที่คุณแพ้",
  allergenCheckNoProfile: "คุณยังไม่ได้ตั้งค่ารายการสารก่อภูมิแพ้ — เพิ่มรายการเพื่อให้เราตรวจสอบให้คุณได้",
  allergenCheckUnreliable: "ระบบตรวจสารก่อภูมิแพ้ให้ไม่ได้ กรุณาถ่ายรูปฉลาก",
  youAreAllergicToPrefix: "คุณแพ้: ",
  goalMatchLabel: "ตรงกับเป้าหมาย",
  goalMatchDoesNotMatch: "ไม่ตรงกับเป้าหมายของคุณ",
  goalMatchesGoalPrefix: "ตรงกับเป้าหมาย: ",
  goalDoesNotMatchGoalPrefix: "ไม่ตรงกับเป้าหมาย: ",
  goalMatchNotAvailable: "ยังไม่มีข้อมูลเป้าหมาย",
  goalMatchCheckFailed: "ตรวจสอบไม่สำเร็จตอนนี้",
  goalMatchDisclaimer: "เป็นการประเมินเบื้องต้น ไม่ใช่การวิเคราะห์ทางโภชนาการแบบเต็มรูปแบบ",
  addToMealLogButton: "เพิ่มลงบันทึกมื้ออาหาร",
  scanAnotherButton: "สแกนชิ้นต่อไป",
  whyThisNovaClassification: "ทำไมถึงจัดอยู่ใน NOVA กลุ่มนี้",
  ingredientBreakdownLabel: "แยกส่วนประกอบ",
  noIngredientData: "ไม่มีข้อมูลส่วนประกอบ",

  // จอ 12 — เพิ่มลงบันทึกมื้ออาหาร
  mealTypeLabel: "ประเภทมื้อ",
  mealTypeBreakfast: "เช้า",
  mealTypeLunch: "กลางวัน",
  mealTypeDinner: "เย็น",
  mealTypeSnack: "ของว่าง",
  portionSizeLabel: "ปริมาณ",
  // เปลี่ยนจาก "หน่วยบริโภค" (retired — ดูด้านล่างของไฟล์นี้) เป็นคำกลางๆ แบบเดียวกับ "portion"
  // ฝั่งอังกฤษ — "หน่วยบริโภค" อ้างว่าเป็นหน่วยบริโภคจริงตามฉลาก ทั้งที่ตัวเลขที่คำนวณได้อาจเป็นแค่
  // ค่าอ้างอิง 100 กรัมก็ได้ (ไม่รู้ขนาดบรรจุภัณฑ์) ป้าย perPackageLabel/per100gLabel ด้านล่างเป็น
  // ตัวบอกฐานจริงแทน คำนี้แค่นับจำนวนหน่วยเฉยๆ ไม่อ้างว่าหน่วยนั้นคือ "หนึ่งหน่วยบริโภค" จริง
  portionSingular: "หน่วย",
  portionsPlural: "หน่วย",
  perPackageLabel: "ต่อบรรจุภัณฑ์",
  per100gLabel: "ต่อ 100 ก.",
  summaryMixedBasisNote: "รวมทั้งค่าประมาณต่อบรรจุภัณฑ์และต่อ 100 กรัม",
  portionBasisExplainer: "คำนวณต่อบรรจุภัณฑ์เมื่อรู้ขนาดจริง หรือต่อ 100 กรัมเมื่อไม่รู้ขนาด",
  timeLabel: "เวลา",
  notesLabel: "บันทึกเพิ่มเติม (ไม่บังคับ)",
  mealLogNeedsBarcodeTitle: "ยังบันทึกรายการนี้ไม่ได้",
  mealLogNeedsBarcodeBody:
    "ตอนนี้บันทึกลงมื้ออาหารได้เฉพาะสินค้าที่สแกนบาร์โค้ดเท่านั้น — สินค้าที่ระบุจากรูปถ่ายยังไม่มีในแคตตาล็อก",

  // จอ 13 — บันทึกมื้ออาหาร
  dailySummaryLabel: "สรุปวันนี้",
  mealTodaySingular: "มื้อวันนี้",
  mealsTodayPlural: "มื้อวันนี้",
  fat: "ไขมัน",
  upfMetricLabel: "UPF",
  summaryExcludesPrefix: "ยอดรวมไม่รวม ",
  summaryExcludesItemSingular: " รายการที่ไม่มีข้อมูลโภชนาการ",
  summaryExcludesItemPlural: " รายการที่ไม่มีข้อมูลโภชนาการ",
  searchMealsPlaceholder: "ค้นหามื้ออาหาร...",
  segmentAllLabel: "ทั้งหมด",
  todayLabel: "วันนี้",
  mealLogEntryNoNutritionData: "ไม่มีข้อมูลโภชนาการสำหรับสินค้านี้",
  mealLogEmptyLine: "ยังไม่มีมื้ออาหารที่บันทึกวันนี้",
  mealLogAllLoggedLine: "บันทึกครบแล้วสำหรับวันนี้",
  mealLogNoResultsLine: "ไม่พบมื้ออาหารที่ค้นหา",
  mealLogClearSearchButton: "ล้างการค้นหา",
  mealLogLoginPrompt: "เข้าสู่ระบบเพื่อดูบันทึกการกิน",
  sessionExpiredTitle: "คุณถูกออกจากระบบแล้ว",
  sessionExpiredBody: "เข้าสู่ระบบอีกครั้งเพื่อไปต่อ",

  languageName: "ไทย",
};

export const translations = { en, th };
