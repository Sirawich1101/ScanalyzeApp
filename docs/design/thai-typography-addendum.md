# Scanalyze — Thai Language Addendum (PROMPT 0-TH)

Paste this into the **same Claude Design session**, after the master prompt has finished.
It is deliberately short so it pastes in one go.

---

## THE PROMPT — copy from here

```
ADDENDUM TO THE MASTER SPEC — Thai language support. This does not change any layout.

Scanalyze must ship bilingual Thai / English. The Welcome screen already has a language
selector; wire it, and add "Language / ภาษา" to Settings. Every screen must be rendered in
Thai as well as English, at the same layout — Thai is a first-class language here, not an
afterthought translation pass.

THAI TYPEFACE — IBM Plex Sans Thai Looped
  Licence: SIL Open Font License — free for commercial use, safe to embed in an App Store build.
  Weights: 100–700 (Thin · ExtraLight · Light · Regular · Medium · SemiBold · Bold).
  Chosen because: (a) it is LOOPED — perceptual research on 180 native Thai readers found
  looped Thai is read faster in continuous reading and is perceived as more readable, at every
  age, which matters because the Explain tab and ingredient descriptions are dense body copy;
  (b) its loops are small and modern on a contemporary grotesque skeleton, so it reads current,
  not like Angsana or Cordia; (c) it carries its own Latin, so mixed strings like
  "โปรตีน 120g" and "NOVA 4" come from one family with matching metrics and never jump to a
  fallback face.

  Role mapping against the existing ramp:
    SF Pro Regular  400 → IBM Plex Sans Thai Looped Regular  400
    SF Pro Medium   500 → Medium   500
    SF Pro Semibold 600 → SemiBold 600
    SF Pro Bold     700 → Bold     700
  Font stack: font-family: "IBM Plex Sans Thai Looped", -apple-system, "SF Pro Text", sans-serif;
  Latin numerals and units (kcal, g, %) keep coming from SF Pro / the Latin side of Plex, and
  stay tabular. Never use Thai numerals (๐–๙).

THAI TYPESETTING RULES — apply these or the Thai will look broken

1. LINE HEIGHT IS THE BIG ONE. Thai stacks up to two marks above the baseline (vowel + tone)
   and one below. The Latin ramp's ~1.3 line height clips them. Override for Thai:
     Large Title 34/44   Title 1 28/38   Title 2 22/30   Title 3 20/28
     Headline 17/26      Body 17/26      Callout 16/24
     Subhead 15/23       Footnote 13/20  Caption 12/18
2. SIZE BUMP. Thai reads optically smaller than SF Pro at the same point size. Add +1pt to
   Thai at Body and below (Body 18, Callout 17, Subhead 16, Footnote 14, Caption 13). Titles
   stay at their Latin size.
3. TRACKING = 0 for Thai, always. The −0.4 tracking on Large Title and Title 1 is Latin-only.
   Never letter-space Thai.
4. NO UPPERCASE. Thai has no case. Any text-transform: uppercase in the system is Latin-only —
   check the section labels and the "OR" divider.
5. NO SYNTHETIC BOLD OR ITALIC. Use the real weights above. Thai has no italic; for emphasis
   use weight or colour, never slant.
6. LINE BREAKING. Thai is written without spaces between words, so a browser will break Thai
   mid-word. In the mockup, keep Thai strings short enough not to wrap, or insert breaks at
   real word boundaries by hand. Note in the handoff that production must use the platform's
   Thai line-break strategy (iOS: NSLineBreakStrategy .standard / SwiftUI default).
7. LENGTH. Thai runs roughly 15–20% longer than English for the same message. Buttons, chips,
   segmented controls and tab labels must be flexible-width and allowed to wrap to two lines —
   no fixed widths, no truncation on primary actions. Stress-test with these real strings:
     "เพิ่มลงบันทึกมื้ออาหาร"  (Add to Meal Log)
     "อาหารแปรรูปขั้นสูง"      (Ultra-Processed Foods)
     "คะแนนโภชนาการ"          (Nutrition Score)
     "จัดกึ่งกลางบาร์โค้ดในกรอบ" (Center the barcode in the frame)
     "โรคไม่ติดต่อเรื้อรัง"      (Disease Prevention)
8. NEVER MIX looped and loopless Thai anywhere in the product.
9. Segmented controls are the tightest spot in this app — "Simple / Explain / Deep Dive" becomes
   "สรุป / อธิบาย / เจาะลึก" and the meal-type filter row gets Thai labels. Verify neither
   truncates at any Dynamic Type size.

DELIVERABLE CHANGE
Add a Thai rendering of every screen alongside the existing English ones — so each screen now
appears as: English light · English dark · Thai light · Thai dark. Add a Thai row to the type
specimen on the token sheet showing the full ramp in IBM Plex Sans Thai Looped next to its SF
Pro equivalent, so the vertical rhythm can be compared directly.

Import in the file head:
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai+Looped:wght@100;200;300;400;500;600;700&display=swap');
```

## — copy to here

---

## Why this font (short version)

| Font | Loops | Weights | Licence | Verdict |
|---|---|---|---|---|
| **IBM Plex Sans Thai Looped** | Looped | 7 (100–700) | OFL | **Pick this.** Fastest continuous reading, modern loops, carries its own Latin |
| Anuphan | Loopless | Variable 100–700 | OFL | Runner-up. Same DNA (it *is* loopless IBM Plex Thai), by Cadson Demak. More modern, but loopless skews younger and tested worse for older readers at small sizes |
| IBM Plex Sans Thai | Loopless | 7 (100–700) | OFL | Same as Anuphan's case, fewer weights than Anuphan's variable axis |
| Noto Sans Thai | Loopless | Variable | OFL | Safe fallback only. Visually generic |
| Sarabun | Looped | 8 | OFL | Reads as government document, not app |
| Kanit / Prompt / Mitr | Loopless | Many | OFL | Display faces. Too much personality for body copy |
| LINE Seed Sans TH | Loopless | 5 | Free, LINE terms | Nice face, but licence is tied to LINE's own terms rather than OFL — more legal friction for an App Store build |

The deciding evidence: Typotheque's perceptual study with 180 native Thai readers found looped
Thai gave measurably faster continuous reading, and that loops read as more readable and more
formal — while loopless read as more contemporary but tested *worse* for older readers at small
sizes. Scanalyze tells people their food is bad for them and then explains why in several
paragraphs. Trust and reading speed beat trend here.

If Bom later decides the app should feel younger and more tech-forward, the swap to **Anuphan**
is one line — same skeleton, same metrics family, only the loops change.
