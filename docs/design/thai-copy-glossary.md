# Scanalyze — Thai UI Glossary & QA Checklist

Claude Design is translating your UI strings right now. It will invent terms, and it will not
use the same term twice in the same way across 15 screens. That inconsistency is the single
most common thing that makes a Thai app feel amateur.

This file locks the vocabulary. Section D is a short prompt you paste into Claude Design to
enforce it.

---

## A. LOCKED GLOSSARY

Where the Thai FDA (อย.) has an official term for something on a nutrition label, this uses it.
That is deliberate — a Thai user who reads food labels will recognise the wording and the app
will read as credible rather than machine-translated.

### Navigation & brand

| EN | TH | note |
|---|---|---|
| Scanalyze | Scanalyze | never translate the brand |
| Home | หน้าแรก | |
| Overview | ภาพรวม | |
| Meal Log | บันทึกมื้ออาหาร | |
| Scan | สแกน | |
| Upgrade | อัปเกรด | |
| Settings | ตั้งค่า | |
| Language | ภาษา | |

### Auth

| EN | TH | note |
|---|---|---|
| Join for free | สมัครฟรี | |
| Login / Log In | เข้าสู่ระบบ | |
| Create an Account | สร้างบัญชี | |
| Sign up | สมัครสมาชิก | |
| Email | อีเมล | |
| Or | หรือ | |
| Continue with Google | **ลงชื่อเข้าใช้ด้วย Google** | provider's own Thai string — do not invent |
| Continue with Apple | **ลงชื่อเข้าใช้ด้วย Apple** | Apple's official Thai wording |
| Continue with Facebook | **ดำเนินการต่อด้วย Facebook** | |
| By continuing, you are agreeing to our… | การใช้งานต่อถือว่าคุณยอมรับ… | |
| Terms of Service | ข้อกำหนดในการให้บริการ | |
| Privacy Policy | นโยบายความเป็นส่วนตัว | |

⚠️ The three provider buttons must use each provider's **own** approved Thai string, not a
translation you or Claude Design writes. Apple in particular checks this at review.

### Onboarding

| EN | TH |
|---|---|
| Skip | ข้าม |
| Continue | ถัดไป |
| What would you like to focus on first? | ตอนนี้อยากโฟกัสอะไรก่อน |
| It'll show up on your scan results — change it anytime in Profile. | จะโชว์คู่กับผลสแกนของคุณ เปลี่ยนได้ทุกเมื่อที่หน้าโปรไฟล์ |
| Not a fixed choice — change it anytime. | เปลี่ยนได้ทุกเมื่อ ไม่ใช่ตัวเลือกที่ตายตัว |
| Lose Weight / Reduce calorie intake | ลดน้ำหนัก / ลดพลังงานที่ได้รับ |
| Build Muscle / Increase protein intake | เพิ่มกล้ามเนื้อ / เพิ่มโปรตีน |
| Maintain Health / Balanced nutrition | ดูแลสุขภาพ / โภชนาการสมดุล |
| Improve Energy / Boost vitality | เพิ่มพลังงาน / สดชื่นตลอดวัน |
| Better Sleep / Quality rest | นอนหลับดีขึ้น / พักผ่อนมีคุณภาพ |
| Disease Prevention / Long-term wellness | ป้องกันโรค / สุขภาพระยะยาว |
| Tell us about yourself | บอกเราเกี่ยวกับคุณ |
| This helps us provide better recommendations | ช่วยให้เราแนะนำได้แม่นยำขึ้น |
| Age · Gender · Height | อายุ · เพศ · ส่วนสูง |
| Current Weight · Target Weight | น้ำหนักปัจจุบัน · น้ำหนักเป้าหมาย |
| Activity Level | ระดับกิจกรรม |
| Health Concerns | สิ่งที่คุณใส่ใจ |
| What matters most to you? | อะไรสำคัญกับคุณที่สุด |
| Reduce UPF / Focus on minimally processed foods | ลดอาหารแปรรูปขั้นสูง / เน้นอาหารแปรรูปน้อย |
| Avoid Sugar / Track added sugars and sweeteners | เลี่ยงน้ำตาล / ติดตามน้ำตาลและสารให้ความหวาน |
| Weight / Calories · Monitor caloric content | น้ำหนัก/พลังงาน · ดูปริมาณพลังงาน |
| Allergen Alerts / Get warnings about specific allergens | แจ้งเตือนสารก่อภูมิแพ้ / เตือนเมื่อพบสารที่คุณระบุ |
| Common Allergens | สารก่อภูมิแพ้ที่พบบ่อย |
| Milk · Eggs · Fish · Shellfish | นม · ไข่ · ปลา · สัตว์น้ำมีเปลือกแข็ง |
| Tree Nuts · Peanuts · Wheat · Soy | ถั่วเปลือกแข็ง · ถั่วลิสง · ข้าวสาลี · ถั่วเหลือง |

### Scanner

| EN | TH |
|---|---|
| Scanner | สแกน |
| Barcode Scan | สแกนบาร์โค้ด |
| AI Meal Scan | สแกนมื้ออาหารด้วย AI |
| Center the barcode in the frame | จัดบาร์โค้ดให้อยู่กลางกรอบ |

### Product Analysis — the core vocabulary

| EN | TH | note |
|---|---|---|
| Product Analysis | ผลวิเคราะห์ | |
| Simple · Explain · Deep Dive | สรุป · อธิบาย · เจาะลึก | short — fits the segmented control |
| Nutrition Score | คะแนนโภชนาการ | |
| Very poor nutritional quality | คุณค่าทางโภชนาการต่ำมาก | |
| NOVA 4 | NOVA 4 | keep the Latin — it is a scientific classification |
| Ultra-Processed Foods | **อาหารแปรรูปขั้นสูง** | the dominant Thai rendering in health media |
| UPF Level | ระดับการแปรรูป | |
| High · Moderate · Low | สูง · ปานกลาง · ต่ำ | |
| Key Notes | ข้อควรรู้ | |
| Contains emulsifiers commonly found in UPF foods | มีสารอิมัลซิไฟเออร์ที่พบบ่อยในอาหารแปรรูปขั้นสูง | |
| High in sodium | โซเดียมสูง | |
| Contains added sugars | มีน้ำตาลที่เติมเพิ่ม | |
| Contains artificial colors | มีสีสังเคราะห์ | |
| Allergen Alerts | สารก่อภูมิแพ้ | |
| No allergens detected | ไม่พบสารก่อภูมิแพ้ | |
| Goal Match | ตรงกับเป้าหมาย | |
| Does not match your goals | ไม่ตรงกับเป้าหมายของคุณ | |
| Add to Meal Log | เพิ่มลงบันทึกมื้ออาหาร | longest button string — stress-test it |
| Scan Another | สแกนชิ้นต่อไป | |
| Why is this considered UPF? | ทำไมถึงจัดเป็นอาหารแปรรูปขั้นสูง | |
| Ingredient Breakdown | แยกส่วนประกอบ | |
| Base ingredient | ส่วนประกอบหลัก | |
| Texture modifier | สารปรับเนื้อสัมผัส | |
| Emulsifier | สารอิมัลซิไฟเออร์ | |
| Flavor enhancer | วัตถุปรุงแต่งรสอาหาร | อย. term |
| Preservative | วัตถุกันเสีย | อย. term |
| Wheat Flour · Modified Starch | แป้งสาลี · สตาร์ชดัดแปร | สตาร์ชดัดแปร is the อย. term |
| Natural Flavoring · Sodium Benzoate | แต่งกลิ่นธรรมชาติ · โซเดียมเบนโซเอต | |

### Meal Log, goals, macros

| EN | TH | note |
|---|---|---|
| Daily Summary | สรุปวันนี้ | |
| 1 meal today | 1 มื้อวันนี้ | Thai has no plural — the EN plural bug disappears here |
| Search meals… | ค้นหามื้ออาหาร | |
| All | ทั้งหมด | |
| Today | วันนี้ | |
| Meal Type | ประเภทมื้อ | |
| Breakfast · Lunch · Dinner · Snack | เช้า · กลางวัน · เย็น · ของว่าง | short forms — the tiles are narrow |
| Portion Size | ปริมาณ | |
| portions (2026-09-04: neutral count, no longer claims a real serving) | หน่วย | retired "หน่วยบริโภค" (อย. term for a serving) — overclaimed precision the data didn't have: the computed number could be a 100g reference *or* a real package amount, not necessarily the official FDA-style serving size the retired term specifically names. See perPackageLabel/per100gLabel below for what actually carries the basis now. |
| per package | ต่อบรรจุภัณฑ์ | pairs with the package size, e.g. "per package (340 mL)" / "ต่อบรรจุภัณฑ์ (340 มล.)" — never say "ขวด"/"bottle"/"box" etc., the data never says what kind of container it is |
| per 100 g | ต่อ 100 ก. | fallback when the package size isn't known — retires "1 portion = a 100g reference amount. Real serving sizes aren't available yet." / "1 หน่วยบริโภค = ปริมาณอ้างอิง 100 กรัม ยังไม่มีข้อมูลขนาดหน่วยบริโภคจริง" (portionSizeDisclaimer), which implied *every* entry used a flat 100g reference — no longer true once package-size-aware computation shipped (docs/API_CONTRACT.md §8) |
| Includes both per-package and per-100 g estimates. | รวมทั้งค่าประมาณต่อบรรจุภัณฑ์และต่อ 100 กรัม | shown under the daily summary only when that day's entries mix both bases (old entries logged before the fix above, next to new ones) |
| Calculated per package when the size is known, otherwise per 100 g. | คำนวณต่อบรรจุภัณฑ์เมื่อรู้ขนาดจริง หรือต่อ 100 กรัมเมื่อไม่รู้ขนาด | Add to Meal Log's stepper disclaimer — generic on purpose, this screen doesn't know which basis a barcode will resolve to before submitting |
| Time · Notes (optional) | เวลา · บันทึกเพิ่มเติม (ไม่บังคับ) | |
| Cancel · Save Changes | ยกเลิก · บันทึก | |
| Your Daily Targets (screen 08's own title, retired "Adjust Goals" as a title) | เป้าหมายรายวันของคุณ | see call 8 |
| View Details (Home's link text to screen 08 — retired "Adjust Goals" here too) | ดูรายละเอียด | see call 8 |
| Calculated from your profile — change your goal or details in Profile to update these. | คำนวณจากข้อมูลโปรไฟล์ของคุณ — เปลี่ยนเป้าหมายหรือข้อมูลส่วนตัวที่หน้าโปรไฟล์เพื่ออัปเดตตัวเลขนี้ | retired "Adjust your daily targets to better fit your needs" |
| Daily Targets · Your Progress | เป้าหมายรายวัน · ความคืบหน้า | |
| Recommended Foods | อาหารที่แนะนำ | |
| General guidance for this goal — not personalized to your data. | คำแนะนำทั่วไปสำหรับเป้าหมายนี้ — ไม่ได้วิเคราะห์จากข้อมูลของคุณ | screen 14, under Recommended Foods |
| **Calories** | **พลังงาน** | อย. label term, and 2 chars shorter than แคลอรี่ |
| Protein · Carbs · Fat | โปรตีน · **คาร์บ** · ไขมัน | คาร์โบไฮเดรต is far too long for the 5-metric row |
| Fiber · Water · Sodium | ใยอาหาร · น้ำ · โซเดียม | ใยอาหาร is the อย. term |
| UPF (in the summary row) | แปรรูปสูง | |
| Units: kcal, g, %, L | keep Latin | never Thai numerals |

---

## B. The seven calls worth knowing about

1. **Calories → พลังงาน, not แคลอรี่.** It is what the Thai FDA label says, and it is shorter —
   which matters because the Daily Summary crams five metrics into one row.
2. **Carbs → คาร์บ, not คาร์โบไฮเดรต.** The full word is 12 characters and will break that row
   at any Dynamic Type size above default.
3. **Health Concerns → สิ่งที่คุณใส่ใจ, not ความกังวลด้านสุขภาพ.** The literal translation reads
   clinical and slightly alarming for an onboarding screen. This is the screen where you are
   trying to keep someone moving forward.
4. **NOVA stays Latin.** It is a scientific classification, it appears as a badge with a number,
   and Thai health writing keeps it as "NOVA" too.
5. **UPF → อาหารแปรรูปขั้นสูง.** Thai media also uses อาหารแปรรูปขั้นสุด and อาหารแปรรูปสูง —
   pick one and never mix. ขั้นสูง is the most common.
6. **Provider buttons use the providers' own Thai strings.** Not yours.
7. **The goal question asks what to start with, not who you are.** "เป้าหมายสุขภาพของคุณคืออะไร"
   (retired — was "What's your health goal?") read as a one-time, exclusive declaration, when the
   data model, the Profile "Change" flow, and every user testing it actually treat it as a starting
   point among six things everyone cares about. "ตอนนี้อยากโฟกัสอะไรก่อน" ("What would you like to
   focus on first?") asks for a starting focus instead. The old subtitle ("Help us personalize your
   food recommendations" / "เพื่อแนะนำอาหารให้ตรงกับคุณ") was also retired — it promised
   personalization the app doesn't do (goal only ever changes what a card *says*, never what it
   *decides*, see Goal Match below). The new one names the one real, honest effect ("shows up on
   your scan results") and where to change it ("...เปลี่ยนได้ทุกเมื่อที่หน้าโปรไฟล์" / "...change it
   anytime in Profile") in the same breath, rather than leaving the user to discover Profile has a
   Change button on their own. Don't reuse either retired string anywhere it might still be
   copy-pasted from — including the reskin artboard, which was written before this reframe and
   still shows the old question on screen 04's mockup.
8. **Screen 08 stopped being an editing form, so its title and subtitle stopped being true.**
   PROMPT K.6 found "Save Changes" never persisted anything — hand-edited targets were logged to
   the console and discarded — so the screen was rebuilt read-only, showing the same computed
   ProgressBars Home already renders. "Adjust Goals" as a *title* implied an edit the screen no
   longer performs; retired to "Your Daily Targets" / "เป้าหมายรายวันของคุณ". The subtitle
   ("Adjust your daily targets to better fit your needs") had the same problem and is replaced
   with a sentence that names where the real adjustment happens ("...change your goal or details
   in Profile..."). First pass kept Home's own link text as "Adjust Goals," reasoning that tapping
   it to go see/change your targets was still accurate — on review that argument didn't hold: the
   card right next to the link is *also* titled "Daily Targets," so "Adjust" was the one word on
   the row promising an editing action that no longer exists behind it, not merely an imprecise
   description. Retired to "View Details" / "ดูรายละเอียด" (`dailyTargetsViewDetails`) — this was
   the link's only remaining use of the `adjustGoals` key, so that key was removed rather than
   left dead.

---

## C. What only you can check — Claude Design cannot

Go through the Thai render and look for these. Nothing here needs design skill, just Thai eyes.

**Typography**
- [ ] วรรณยุกต์และสระบนโดนตัดหรือชนบรรทัดบนไหม (ที่แก้ line-height ไป ได้ผลจริงหรือเปล่า)
- [ ] สระล่าง (ุ ู) ชนบรรทัดล่างไหม
- [ ] ฟอนต์เป็น IBM Plex Sans Thai Looped จริง หรือ fallback เป็นฟอนต์ระบบ — ถ้ามันดูเหมือน
      Helvetica ผสมไทย แปลว่า `@import` ไม่ทำงาน
- [ ] ตัวหนาเป็นน้ำหนักจริง ไม่ใช่ fake bold (สังเกตขอบตัวอักษรจะดูฟุ้ง)

**Layout**
- [ ] ปุ่ม "เพิ่มลงบันทึกมื้ออาหาร" ล้นหรือถูกตัดไหม
- [ ] segmented "สรุป / อธิบาย / เจาะลึก" พอดีไหม
- [ ] แถว 5 ตัวเลขใน Daily Summary — "พลังงาน โปรตีน คาร์บ ไขมัน แปรรูปสูง" ชนกันไหม
- [ ] label แท็บบาร์ 3 อันพอดีไหม

**Copy**
- [ ] อ่านแล้วเป็นภาษาคนไทยเขียน ไม่ใช่ภาษาแปล
- [ ] คำเดียวกันใช้เหมือนกันทุกหน้า (เช็ก "อาหารแปรรูปขั้นสูง" ทุกจุด)
- [ ] ปุ่ม Google / Apple / Facebook ใช้ข้อความทางการของแต่ละเจ้า
- [ ] ไม่มีตัวเลขไทย ๐–๙ โผล่ที่ไหน

**เจอปัญหาแล้วบอกมันแบบนี้:** ระบุหน้า + อาการ + สิ่งที่ควรเป็น เช่น
"On screen 11 Thai, the วรรณยุกต์ on คุณค่าทางโภชนาการต่ำมาก is clipped by the line above.
Increase the line box, don't shrink the type."

---

## D. PROMPT — paste this into Claude Design

```
Terminology lock for the Thai build. Use these exact strings everywhere. Do not paraphrase,
do not vary a term between screens, and do not re-translate a string you already used.

Nav: Home หน้าแรก · Overview ภาพรวม · Meal Log บันทึกมื้ออาหาร · Scan สแกน · Upgrade อัปเกรด
Auth: Join for free สมัครฟรี · Log In เข้าสู่ระบบ · Create an Account สร้างบัญชี · Sign up สมัครสมาชิก
  · Email อีเมล · Or หรือ · Terms of Service ข้อกำหนดในการให้บริการ · Privacy Policy นโยบายความเป็นส่วนตัว
  Provider buttons use each provider's OWN approved Thai string:
  ลงชื่อเข้าใช้ด้วย Google · ลงชื่อเข้าใช้ด้วย Apple · ดำเนินการต่อด้วย Facebook
Onboarding: Skip ข้าม · Continue ถัดไป · Health Concerns สิ่งที่คุณใส่ใจ
  · Tell us about yourself บอกเราเกี่ยวกับคุณ · Activity Level ระดับกิจกรรม
  · Common Allergens สารก่อภูมิแพ้ที่พบบ่อย
Scanner: Barcode Scan สแกนบาร์โค้ด · AI Meal Scan สแกนมื้ออาหารด้วย AI
  · Center the barcode in the frame จัดบาร์โค้ดให้อยู่กลางกรอบ
Analysis: Product Analysis ผลวิเคราะห์ · Simple สรุป · Explain อธิบาย · Deep Dive เจาะลึก
  · Nutrition Score คะแนนโภชนาการ · UPF Level ระดับการแปรรูป · Key Notes ข้อควรรู้
  · Goal Match ตรงกับเป้าหมาย · Add to Meal Log เพิ่มลงบันทึกมื้ออาหาร · Scan Another สแกนชิ้นต่อไป
  · Ingredient Breakdown แยกส่วนประกอบ
Meal Log: Daily Summary สรุปวันนี้ · Adjust Goals ปรับเป้าหมาย · Daily Targets เป้าหมายรายวัน
  · Your Progress ความคืบหน้า · Recommended Foods อาหารที่แนะนำ · Portion Size ปริมาณ
  · Breakfast เช้า · Lunch กลางวัน · Dinner เย็น · Snack ของว่าง
Macros — these are Thai FDA label terms, use them exactly:
  Calories พลังงาน · Protein โปรตีน · Carbs คาร์บ · Fat ไขมัน · Fiber ใยอาหาร
  · Water น้ำ · Sodium โซเดียม
  portions หน่วย (retired หน่วยบริโภค — that's the actual อย. serving term, which overclaims when
  the app doesn't know the real serving size; see "Meal Log, goals, macros" table above)
  per package ต่อบรรจุภัณฑ์ · per 100 g ต่อ 100 ก. — the basis label that travels with every
  nutrition number now, not a Thai FDA term itself
  "Carbs" is คาร์บ, never คาร์โบไฮเดรต — the full word breaks the 5-metric summary row.
  "Calories" is พลังงาน, never แคลอรี่.
Ultra-Processed Foods is ALWAYS อาหารแปรรูปขั้นสูง — never อาหารแปรรูปขั้นสุด or อาหารแปรรูปสูง.
NOVA stays Latin. Units (kcal, g, %, L) stay Latin. Never use Thai numerals ๐–๙.

Apply this pass across every Thai screen, then tell me any string you had to invent because
it is not on this list.
```
