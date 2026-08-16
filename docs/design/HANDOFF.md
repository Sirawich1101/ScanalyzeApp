# Scanalyze — engineering handoff

Target: Expo SDK 54+ · React Native · TypeScript · iOS 26.
Source of truth for tokens: [`theme.ts`](./theme.ts). Source of truth for layout: [`scanalyze-reskin.html`](./scanalyze-reskin.html).
Canvas 393 × 852 pt · safe top 59 · safe bottom 34 · 4pt base grid · screen margin 20 · section gap 28 · card padding 16.

---

## 1. theme.ts

See [`theme.ts`](./theme.ts). Exports: `theme` (default), `colorsFor(appearance)`, `typeFor(script, role, weight?)`, `elevationSurface(level, colors)`, `concentric(outer, padding)`, plus types `Theme`, `ColorTokens`, `TypeRole`, `TypeStyle`, `RNShadow`, `Appearance`.

Two notes that will bite if ignored:

- **Brand tokens are semantic, not numeric.** `brandPrimary` · `brandPressed` · `brandSecondary` · `brandBorder` · `brandSurface` · `onBrand`. The old numeric ramp inverted in dark (900 was the *lightest* value) and collapsed 700/500/300 onto one hex. **The .dc.html token sheet still uses the old numeric names — map them like this:** brand-700 → `brandPrimary`, brand-900 → `brandPressed`, brand-500 → `brandSecondary`, brand-300 → `brandBorder`, brand-100 → `brandSurface`. Dark now has real distinct values, and **presses lighten** (`brandPressed` #6FBCAD) rather than darken.
- **`progressFillStandalone`** exists as its own token — light `#2E7268` (4.85:1), dark `#4FA394` (4.92:1) — so the ProgressBar fallback resolves in both appearances.
- **Elevation is two stacked shadows in the design; RN supports one.** Each level ships `.rn` (single-layer approximation, tuned to match the visual weight) and `.css` (exact, for Expo web). Android reads `elevation`.
- **Dark mode does not use bigger shadows.** `elevationSurface(level, colors)` returns **canvas → surface-1 → surface-2 → surface-3**. Level 0 is flush-on-canvas plus a hairline; it must not return surface-1, or a flush element and a card become indistinguishable in dark. Shadows in dark are reserved for modals (E3).
- **`TypeStyle` carries `fontFamily`.** A bundled family does not respond to `fontWeight` on RN — it falls back to the system face or synthesises one. `typeFor()` returns the resolved face; `typeFor(script, role, weight)` re-resolves it when a weight is overridden.

---

## 2. Type ramp — Latin vs Thai

`fontFamily` Latin = `System` (SF Pro; Display ≥20pt, Text below — iOS switches automatically).
`fontFamily` Thai = `IBMPlexSansThaiLooped-*`. Never synthesise weight or slant.

| Role | Latin size/LH | Latin weight | Latin tracking | Thai size/LH | Thai weight | Thai tracking | Differs |
|---|---|---|---|---|---|---|---|
| Large Title | 34 / 41 | 700 | −0.4 | 34 / 44 | 700 | 0 | **LH +3, tracking** |
| Title 1 | 28 / 34 | 700 | −0.4 | 28 / 38 | 700 | 0 | **LH +4, tracking** |
| Title 2 | 22 / 28 | 700 | 0 | 22 / 30 | 700 | 0 | **LH +2** |
| Title 3 | 20 / 25 | 600 | 0 | 20 / 28 | 600 | 0 | **LH +3** |
| Headline | 17 / 22 | 600 | 0 | 18 / 26 | 600 | 0 | **size +1, LH +4** |
| Body | 17 / 22 | 400 | 0 | 18 / 26 | 400 | 0 | **size +1, LH +4** |
| Callout | 16 / 21 | 400 | 0 | 17 / 24 | 400 | 0 | **size +1, LH +3** |
| Subhead | 15 / 20 | 400 | 0 | 16 / 23 | 400 | 0 | **size +1, LH +3** |
| Footnote | 13 / 18 | 400 | 0 | 14 / 20 | 400 | 0 | **size +1, LH +2** |
| Caption | 12 / 16 | 400 | 0 | 13 / 18 | 400 | 0 | **size +1, LH +2** |
| Tab label (`tabLabel`) | 10 / 13 | 400 inactive / 600 active | 0 | 11 / 16 | 400 / 600 | 0 | **size +1, LH +3** |

Every role above is a `TypeRole` in `theme.ts`, `tabLabel` included. Active tab labels use `typeFor(script, 'tabLabel', tabLabelActiveWeight)` — weight changes, size does not.

Face resolution (never rely on `fontWeight` alone for Thai):

| Weight | Latin | Thai |
|---|---|---|
| 400 | `System` | `IBMPlexSansThaiLooped-Regular` |
| 500 | `System` | `IBMPlexSansThaiLooped-Medium` |
| 600 | `System` | `IBMPlexSansThaiLooped-SemiBold` |
| 700 | `System` | `IBMPlexSansThaiLooped-Bold` |

Rules that differ beyond the table:

- Tracking −0.4 is **Latin-only**. Thai is never letter-spaced.
- `textTransform: 'uppercase'` is **Latin-only** (mono section labels, the "Or" divider). Thai has no case.
- Numerals and units (`kcal`, `g`, `%`, `L`) stay Latin and tabular in both scripts. Never Thai numerals ๐–๙.
- **Units render one step DOWN the ramp** at `text2`, never the value's weight. "One step" resolves against the exported ordered `roleScale`: `largeTitle → title1 → title2 → title3 → headline → body → callout → subhead → footnote → caption → tabLabel`. Use `stepDown(role)` — a value at `title1` takes its unit at `title2`.
- Thai runs 15–20% longer: no fixed widths on buttons, chips, segmented items or tab labels; allow 2-line wrap; never truncate a primary action.
- Thai line breaking: mockup uses U+200B at real word boundaries. Production must set `NSLineBreakStrategy.standard` (RN: `lineBreakStrategyIOS="standard"` on `<Text>`).
- Max 2 type sizes per card. Max 3 text greys per screen (text-1/2/3).

---

## 3. Component inventory

`GlassView` = `expo-glass-effect`. **Navigation layer only** — tab bar, scan action, scanner chrome, sheet chrome. Never on cards, rows, scores, forms or lists. Never glass on glass.

Native props are `glassEffectStyle` (`'clear' | 'regular'`), `tintColor` and `isInteractive`. **There is no blur-radius or saturation prop** — the 28px blur / 180% saturate in the mockup is `backdrop-filter`, i.e. Expo **web** only (`material.web`). Per surface:

| Surface | `glassEffectStyle` | `isInteractive` | `tintColor` |
|---|---|---|---|
| Tab bar | `regular` | true | `colors.glass` |
| Scan action | `regular` | true | `colors.brandPrimary` |
| Scanner top row | `clear` | true | `rgba(20,28,26,0.62)` |
| Scanner mode segmented | `clear` | true | `rgba(20,28,26,0.62)` |
| Scanner side controls | `clear` | true | `rgba(250,250,248,0.16)` |
| Sheet chrome / grabber | `regular` | false | `colors.glass` |

### Motion — SwiftUI values converted for Reanimated 3

`motion.standard` and `motion.sheet` are stated in SwiftUI's response/damping. Reanimated 3 `withSpring` takes `duration` + `dampingRatio`. Both are in `theme.ts`; do not re-derive.

| Spring | SwiftUI | Reanimated 3 |
|---|---|---|
| standard | response 0.35, damping 0.86 | `{ duration: 350, dampingRatio: 0.86 }` |
| sheet / modal | response 0.5, damping 0.9 | `{ duration: 500, dampingRatio: 0.9 }` |

`clear` over the camera (content must stay visible), `regular` over app content. Typed as `material.surfaces` / `GlassSurface`.

| Component | Props | Variants | States | Screens | Expo module |
|---|---|---|---|---|---|
| `Button` | `title, onPress, variant, disabled, loading, icon?` | primary (brandPrimary, 56h) · secondary (surface-1 + hairline, 48–52h) · text (44h) | default · pressed (scale .97 / opacity .92) · disabled (.38, no shadow) · focused (2px ring) · loading (shimmer bar, not a spinner) | 01–14 | — |
| `Input` | `value, placeholder, onChangeText, error?, trailingIcon?` | text · password · select (chevron.down) · textarea (62h) | default · filled · focused (2px brandPrimary) · error (danger ring + footnote) · disabled (.38) | 02, 03, 05, 08, 12, 13 | — |
| `UnitField` | `value, unit, units[], onChange` | value + fixed unit column (76pt) | default · focused · disabled | 05, 08 | — |
| `Chip` | `label, selected, onPress` | capsule, 44h | default · selected (brandSurface fill, brandPrimary border + label, checkmark) · disabled | 06 | — |
| `Segmented` | `items[], index, onChange, badge?` — `badge` renders the PRO pill; it does **not** imply a paywall flow, which is unspecified | 2–5 items, capsule track surface-2, thumb surface-1 + E2 | default · selected · pressed · disabled | 09, 10, 11, 13 | — |
| `Card` | `children, padding, tint?` | surface-1 + E1 (default) · brandSurface tint · inset (surface-2 + hairline, no shadow) | default · pressed · loading (skeleton) | all | — |
| `ScoreBadge` | `kind: 'nutri'\|'nova', value, size, fill` | size lg (52–60) / sm (32) × fill solid / tint | default · reveal (ring draw 700ms + 60ms hold) | 07, 08, 10, 11, 13 | — |
| `ProgressBar` | `value, target, unit, label, showRemaining` — `label` is **required, not optional** | 8pt capsule, track surface-2, fill accent-mint, danger when over target. **Label-less variant, if ever needed, uses `progressFillStandalone` (light `#2E7268` 4.85:1, dark `#4FA394` 4.92:1) — never accent-mint** | default · over-target · animated fill · loading | 07, 14 | — |

> **Hard rule — ProgressBar never renders without its numeric value label.** accent-mint on surface-2 is 1.92:1, below the 3:1 required of a meaningful non-text graphic. The bar passes only as decoration *because* the tabular value and remaining-value caption carry the meaning beside it. Strip the label and the component becomes the sole carrier of the value and fails WCAG. Enforce at the type level: make `label` non-optional, and gate the label-less variant behind an explicit `fill="progressFillStandalone"`.
| `ListRow` | `title, subtitle, leading?, trailing?, onPress?` | icon-tile leading (44pt, radius 12, hue @14%) · dot + pill trailing · score-pair trailing | default · pressed · empty · loading | 06, 07, 08, 13, 14 | — |
| `Stepper` | `value, min, max, onChange, unit` | 44pt circular −/+ | default · pressed · min/max disabled | 12 | — |
| `TabBar` | `tabs[3], active, onChange` | 3 even tabs, 83pt, glass | active (brand, weight 600) · inactive (text-3) · symbol bounce on change | 07, 08, 13 | **GlassView** |
| `ScanAction` | `onPress` | 60pt circle, brandPrimary + E2, floats 20pt above bar / 20pt from right | default · pressed | 07, 08, 13 | **GlassView** (scanner chrome) |
| `NavBar` | `title, back?, trailing?, largeTitle?` | root large title (collapses inline on scroll) · pushed centred inline + chevron · modal (close X / Skip) | default · scrolled · transparent-over-camera | 02–14 | **GlassView** when over content |
| `Sheet` | `children, detents, onDismiss` | 28pt top radius, grabber, E3, scrim rgba(10,26,24,.42) + 12px blur | presenting (spring .5/.9 from 96% + 24pt) · dismissing | 08, 12 | **GlassView** (grabber/chrome) |
| `ScannerChrome` | `mode, onModeChange, torch, onCapture` | glass top row + glass segmented + 52/76/52 control cluster | idle · scanning · success · error | 09 | **GlassView** |
| `EmptyState` | `glyph, line, actionTitle, onPress` | SF Symbol at text-3 + one line + one text button | — | 13 | — |
| `Skeleton` | `width, height, radius` | shimmer on surface-2 | loading only | 07, 10, 13 | — |

---

## 4. Per-screen spec

Section gap is 28pt unless stated. "→ N" is the gap below that section.

| # | Screen | Sections, top to bottom | Components | States |
|---|---|---|---|---|
| 01 | Welcome | logo lockup (centred, flex) → CTA stack (Join for free 56h → 6 → Login 52h) → 24 → language control 44h | Button ×2, language pill | default |
| 02 | Log In | close X (top-right, 44) → 44 → title Large → 20 → Email label+input → 12 → Log In 56h → 28 → Or rule → 22 → 3 provider buttons (gap 10) → flex → legal footnote | NavBar(modal), Input, Button ×4 | default · focused · error · loading · disabled |
| 03 | Create an Account | close X → 44 → title Large → 24 → Google + Apple (gap 10) → 22 → Or rule → 22 → Email label+input → 16 → Sign up 56h (disabled while empty) → flex → legal footnote | same as 02 | **disabled (shown)** · error |
| 04 | Health Goal | nav (Skip) → title Large → 4 → subhead → 18 → hairline → 20 → 6 goal tiles, 2-up grid gap 12 → sticky Continue bar (12/20/34) | NavBar, Card ×6, Button | default · selected · pressed |
| 05 | Tell us about yourself | nav (back + Skip) → title → 2 → subhead → 10 → hairline → 12 → Age + Gender 2-up → 12 → Height card → 10 → Current Weight card → 10 → Target Weight card → 12 → Activity Level select → sticky Continue | Input, UnitField ×3, Card ×3, Button | **empty (shown)** · focused · error |
| 06 | Health Concerns | nav (back + Skip) → title → 2 → subhead → 10 → hairline → 12 → 4 concern rows (gap 8), 4th expands to Common Allergens + 8 chips 2-up → sticky Continue | ListRow ×4, Chip ×8, Button | default · **selected (shown)** |
| 07 | Home | status → app bar (wordmark · Upgrade · avatar) → hairline → 20 → Daily Targets card (4 ProgressBars, gap 26) → 20 → 2 recent scan rows (gap 12) → ScanAction → TabBar | Card, ProgressBar ×4, ListRow ×2, ScanAction, TabBar | default · loading (skeleton rows) |
| 08 | Adjust Goals | screen 07 behind, dimmed → scrim → modal card at y=132: title → 2 → subhead → 18 → 4 UnitField rows (gap 14) → 20 → Cancel + Save Changes | Sheet/modal, UnitField ×4, Button ×2 | default · focused · error · saving |
| 09 | Scanner | glass top row (X · Scanner · torch) at 59 → 12 → glass segmented (Barcode / AI Meal) → viewfinder 301×186 at y=333 → hint line → control cluster (photo 52 · shutter 76 · flip 52) | ScannerChrome, Segmented | idle · **error (shown in library)** · success · permission-denied |
| 10 | Product Analysis — Simple | nav (back · title · heart) → 8 → Segmented → 10 → product + 2 ScoreBadges → 8 → UPF Level → 8 → Key Notes (4) → 8 → Allergen Alerts → 8 → Goal Match → 12 → Add to Meal Log → 8 → Scan Another | Segmented, Card ×5, ScoreBadge ×2, Button ×2 | default · loading · error (unreadable code) |
| — | **Deep Dive** | **OUT OF SCOPE.** No screen was ever provided for the third segment. It exists only as a segment label with a PRO badge, and tapping it is undefined. Do not design or infer it. | Segmented (`badge` prop is a label only) | — |
| 11 | Product Analysis — Explain | identical chrome → Segmented → product + scores → 8 → Why is this UPF? → 8 → Ingredient Breakdown (5 inset tiles) → CTAs | same + inset tiles | default · loading |
| 12 | Add to Meal Log | screen 10 behind → scrim → sheet (grabber → title → subtitle → Meal Type 2×2 → Portion Size stepper → Time → Notes → Cancel + Add) | Sheet, Card ×4, Stepper, Input ×2, Button ×2 | default · **selected (shown)** · saving |
| 13 | Meal Log | nav (back · title · grid) → 12 → Daily Summary card (5 metrics) → 12 → search 48h → 12 → Segmented (All + 4 meal icons) → 20 → "Today" → 10 → 1 entry → 54 → near-empty state → ScanAction → TabBar | Card, Segmented, ListRow, EmptyState, TabBar | **near-empty (shown)** · empty · loading · search-no-results |
| 14 | Goal Overview | goal-tinted wash (300pt) → nav (Back) → header (56pt icon + Large Title + subtitle) → 10 → Daily Targets 6 tiles 2-up gap 8 → 12 → Your Progress (2 ProgressBars) → 10 → Recommended Foods (5 rows) | Card ×7, ProgressBar ×2, ListRow ×5 | default · loading |

Every screen exists in four renderings: English light · English dark · Thai light · Thai dark.

---

## 5. Accessibility audit

Measured with WCAG 2.1 relative luminance. Threshold 4.5:1 body, 3:1 for ≥18pt or bold ≥14pt.

| Mode | Foreground | Background | Ratio | Verdict | Used for |
|---|---|---|---|---|---|
| light | text-1 `#14211F` | canvas `#FAF4EC` | **15.17** | PASS | body, headlines, values |
| light | text-2 `#5A6663` | canvas `#FAF4EC` | **5.47** | PASS | subhead, footnote, units |
| light | text-3 `#666E6A` | canvas `#FAF4EC` | **4.80** | PASS | caption, placeholder |
| light | text-1 `#14211F` | surface-1 `#FFFFFF` | **16.57** | PASS | body, headlines, values |
| light | text-2 `#5A6663` | surface-1 `#FFFFFF` | **5.97** | PASS | subhead, footnote, units |
| light | text-3 `#666E6A` | surface-1 `#FFFFFF` | **5.25** | PASS | caption, placeholder |
| light | text-1 `#14211F` | surface-2 `#F4EDE3` | **14.26** | PASS | body, headlines, values |
| light | text-2 `#5A6663` | surface-2 `#F4EDE3` | **5.14** | PASS | subhead, footnote, units |
| light | text-3 `#666E6A` | surface-2 `#F4EDE3` | **4.51** | PASS | caption, placeholder |
| light | text-1 `#14211F` | surface-3 `#EBE1D4` | **12.83** | PASS | body, headlines, values |
| light | text-2 `#5A6663` | surface-3 `#EBE1D4` | **4.62** | PASS | subhead, footnote, units |
| light | text-3 `#666E6A` | surface-3 `#EBE1D4` | **4.06** | PASS (≥18pt only) | caption, placeholder |
| light | brandPrimary `#1C4A43` | canvas `#FAF4EC` | **9.11** | PASS | links, active tab, text buttons |
| light | brandPrimary `#1C4A43` | surface-1 `#FFFFFF` | **9.95** | PASS | secondary button label |
| light | brandPrimary `#1C4A43` | brandSurface `#DCEAE6` | **8.04** | PASS | selected chip, PRO badge, Upgrade pill |
| light | on-brand #FFFFFF `#FFFFFF` | brandPrimary `#1C4A43` | **9.95** | PASS | primary button label |
| light | success `#17864F` | surface-1 `#FFFFFF` | **4.61** | PASS | “No allergens detected”, NOVA 1 pill |
| light | warning `#C97A16` | surface-1 `#FFFFFF` | **3.34** | PASS (≥18pt only) | moderate UPF |
| light | danger `#D9422E` | surface-1 `#FFFFFF` | **4.40** | PASS (≥18pt only) | UPF HIGH, over-target values, key notes |
| light | text-3 `#666E6A` | glass over canvas `#F6F0E7` | **4.63** | PASS | inactive tab label (worst-case glass) |
| light | accent-mint `#57BFA8` | surface-2 `#F4EDE3` | **1.92** | FAIL | progress fill — non-text, 3:1 target |
| dark | text-1 `#F2EFE9` | canvas `#0E1513` | **16.12** | PASS | body, headlines, values |
| dark | text-2 `#A9B3AF` | canvas `#0E1513` | **8.59** | PASS | subhead, footnote, units |
| dark | text-3 `#77817D` | canvas `#0E1513` | **4.60** | PASS | caption, placeholder |
| dark | text-1 `#F2EFE9` | surface-1 `#171F1D` | **14.64** | PASS | body, headlines, values |
| dark | text-2 `#A9B3AF` | surface-1 `#171F1D` | **7.80** | PASS | subhead, footnote, units |
| dark | text-3 `#77817D` | surface-1 `#171F1D` | **4.18** | PASS (≥18pt only) | caption, placeholder |
| dark | text-1 `#F2EFE9` | surface-2 `#202A28` | **12.86** | PASS | body, headlines, values |
| dark | text-2 `#A9B3AF` | surface-2 `#202A28` | **6.85** | PASS | subhead, footnote, units |
| dark | text-3 `#77817D` | surface-2 `#202A28` | **3.67** | PASS (≥18pt only) | caption, placeholder |
| dark | text-1 `#F2EFE9` | surface-3 `#2A3633` | **10.93** | PASS | body, headlines, values |
| dark | text-2 `#A9B3AF` | surface-3 `#2A3633` | **5.83** | PASS | subhead, footnote, units |
| dark | text-3 `#77817D` | surface-3 `#2A3633` | **3.12** | PASS (≥18pt only) | caption, placeholder |
| dark | brandPrimary `#4FA394` | surface-1 `#171F1D` | **5.60** | PASS | links, active tab, text buttons |
| dark | brandPrimary `#4FA394` | canvas `#0E1513` | **6.16** | PASS | back chevron, Skip |
| dark | on-brand #08110F `#08110F` | brand `#4FA394` | **6.38** | PASS | primary button label |
| dark | success `#35B06E` | surface-1 `#171F1D` | **6.07** | PASS | positive rows |
| dark | warning `#E0A24A` | surface-1 `#171F1D` | **7.55** | PASS | moderate UPF |
| dark | danger `#FF6B57` | surface-1 `#171F1D` | **5.99** | PASS | UPF HIGH, over-target |
| dark | text-3 `#77817D` | glass over canvas `#141C1A` | **4.31** | PASS (≥18pt only) | inactive tab label (worst-case glass) |

### Score badges

| Score | Fill | Glyph | Ratio | Verdict |
|---|---|---|---|---|
| A | `#1E8F4E` | `#FFFFFF` | **4.12** | PASS at ≥18pt (badge glyph is 23–30pt bold) |
| B | `#85BB2F` | `#14211F` | **7.22** | PASS |
| C | `#F2C300` | `#14211F` | **9.93** | PASS |
| D | `#EE8100` | `#FFFFFF` | **2.70** | FAIL |
| E | `#E63E11` | `#FFFFFF` | **4.15** | PASS at ≥18pt (badge glyph is 23–30pt bold) |
| NOVA 1 | `#17864F` | `#FFFFFF` | **4.61** | PASS |
| NOVA 2 | `#85BB2F` | `#14211F` | **7.22** | PASS |
| NOVA 3 | `#EE8100` | `#FFFFFF` | **2.70** | FAIL |
| NOVA 4 | `#E63E11` | `#FFFFFF` | **4.15** | PASS at ≥18pt (badge glyph is 23–30pt bold) |

### Failures and required deviations

1. **Nutri-Score D and NOVA 3 (`#EE8100`) with a white glyph = 2.70:1 — fails even the large-text threshold. Shipped fix: dark glyph.** The fill is standards-fixed; the glyph colour is not. `theme.ts` ships `on: '#14211F'` for both, which measures **6.14:1**. Do not revert to white — a score badge that fails contrast defeats the product.
2. **accent-mint `#57BFA8` on surface-2 `#F4EDE3` = 1.92:1** — below the 3:1 required of a meaningful non-text graphic. **Accepted, conditional on the hard rule above:** the bar is never the only carrier of the value, because a tabular figure and a remaining-value caption always sit beside it. The condition is load-bearing — a label-less ProgressBar is a WCAG failure, and the label-less variant must use `progressFillStandalone` (light `#2E7268` 4.85:1, dark `#4FA394` 4.92:1). In dark, accent-mint is already 6.62:1 on surface-2.
3. text-3 was darkened from the original `#8A938F` (2.94:1 on canvas) to `#666E6A`. Do not restore the lighter value.

### Tap targets

| Element | Size | Verdict |
|---|---|---|
| Stepper − / + | 44 × 44 | PASS |
| Segmented item (3-up in 353pt) | ~117 × 44 | PASS |
| Segmented item (5-up, Meal Log filter) | ~68 × 44 | PASS |
| Allergen chip | ≥76 × 44 | PASS |
| Tab bar item | 131 × 49 | PASS |
| Scan action | 60 × 60 | PASS |
| Nav back / trailing icon | 44 × 44 | PASS |
| Text buttons (Skip, Forgot, empty-state) | ≥44 tall | PASS |
| Meal-type tile | ~163 × 54 | PASS |
| Unit picker (05, 08) | 76 × 48 | PASS |
| **"Adjust Goals" link, Home** | 90 × 28 visual, 90 × 44 touch | **PASS via `hitSlop={{ top: 8, bottom: 8 }}` — shipped. Do not grow the visual box; the 28pt height is the design.** |
| NOVA pill, recent-scan row | 66 × 26 | Not interactive — PASS as label |

### Dynamic Type

Layouts must survive xSmall → AX3. Metric values never truncate; long labels wrap to two lines and the row grows. Two-up grids (goal tiles 04, target tiles 14, meal types 12) collapse to one column at AX2. Every score, ring and bar carries a VoiceOver label with the meaning, not the digits — `"Nutrition score E, very poor nutritional quality"`.

---

## 6. Assets

### Fonts to bundle

| File | Weight | Use |
|---|---|---|
| `IBMPlexSansThaiLooped-Regular.ttf` | 400 | Thai body, subhead, footnote, caption |
| `IBMPlexSansThaiLooped-Medium.ttf` | 500 | Thai emphasis |
| `IBMPlexSansThaiLooped-SemiBold.ttf` | 600 | Thai headline, Title 3 |
| `IBMPlexSansThaiLooped-Bold.ttf` | 700 | Thai Large Title, Title 1, Title 2 |

SIL Open Font License — safe to embed. Load with `expo-font` / `useFonts`; **self-host, no CDN**. Latin is the system face (SF Pro), nothing to bundle. Ship the OFL text in the licences screen.

### Icons — SF Symbols 6, hierarchical rendering, stroke matched to adjacent text weight, optical size ≈ 1.15× cap height, no drop shadows

| Use | SF Symbol |
|---|---|
| Home tab | `house` |
| Overview tab | `chart.bar` |
| Meal Log tab | `calendar` |
| Scan action, secondary scan | `viewfinder` |
| Search | `magnifyingglass` |
| Meal Log grid toggle | `square.grid.3x3` |
| Favourite | `heart` |
| Back | `chevron.left` |
| Select / disclosure | `chevron.down` / `chevron.right` |
| Close | `xmark` |
| Torch on / off | `bolt` / `bolt.slash` |
| Photo library | `photo` |
| Shutter | `camera` |
| Flip camera | `arrow.triangle.2.circlepath` |
| Lose Weight | `target` |
| Build Muscle | `dumbbell` |
| Better Sleep, Dinner | `moon` |
| Improve Energy, Lunch | `bolt` / `sun.max` |
| Breakfast | `cup.and.saucer` |
| Maintain Health | `heart` |
| Disease Prevention | `cross.case` (mockup uses a shield-plus) |
| Reduce UPF | `checkmark.shield` |
| Avoid Sugar | `cube` |
| Weight / Calories | `gauge.medium` |
| Allergen Alerts, key notes | `exclamationmark.triangle` |
| Positive / negative / info inline | `checkmark.circle` · `xmark.circle` · `exclamationmark.circle` |
| Calories metric | `flame` |
| Fat, Water | `drop` |
| Fiber | `leaf` |
| Time | `clock` |
| Natural flavouring | `sparkles` |
| Premium / PRO | `crown` |
| Language | `globe` |
| Empty state | `tray` |
| Password reveal | `eye` |
| Stepper | `plus` / `minus` |
| Selected chip | `checkmark` |
| Apple sign-in | `apple.logo` |

**Not in SF Symbols 6 — draw as custom vectors matching SF geometry (1.7pt stroke at 24pt, round caps):**

- Wheat flour / Carbs (`i-wheat`) — no wheat glyph exists.
- UPF face (`i-frown`) — SF has no frowning face; `face.dashed` is the nearest and reads wrong.
- Snack apple (`i-apple`) — `apple.logo` is the brand mark, not a fruit; `carrot` is the only produce glyph.
- Emulsifier flask (`i-flask`) — use `testtube.2` or ship custom.
- Scanalyze wordmark lockup — brand asset, ship as SVG.

Google and Facebook marks are placeholders in the mockup. Ship each provider's official asset and its approved Thai string (`ลงชื่อเข้าใช้ด้วย Google`, `ลงชื่อเข้าใช้ด้วย Apple`, `ดำเนินการต่อด้วย Facebook`).

---

## Decisions on record

| Decision | Resolution |
|---|---|
| Nutri-Score D / NOVA 3 glyph | Dark `#14211F`, 6.14:1. Deviates from the mockup's white. Shipped. |
| accent-mint progress fill | Kept, conditional on the ProgressBar hard rule. Label-less variant uses `progressFillStandalone`. Shipped. |
| "Adjust Goals" tap target | `hitSlop` to 44pt, visual box unchanged at 28pt. Shipped. |
| Scan action placement | Floating, 20pt above the bar / 20pt from the right. Docked-centre variant rejected — it restructures the tab bar. |
| Summary surfaces | surface-1 + E1 everywhere (Daily Summary, Your Progress, Daily Targets). |
| text-3 | Darkened `#8A938F` → `#666E6A` for AA. |

## Open items

1. **Home is reconstructed** — no clean screenshot exists; it was read from behind the Adjust Goals modal. The summary card interior (4 metrics, values, "Adjust Goals" link) is inferred from the modal that edits it. Verify against the real build.
2. **"Language / ภาษา" has no home.** The prototype has no Settings screen and adding one breaks the frozen IA. The Welcome selector is wired; place the Settings row when that screen exists.
3. **The Upgrade pill, the PRO badge and the Deep Dive segment all point at a premium tier that has no screens.** Three references, zero specification. Marked out of scope above; needs a product decision before build.
4. **The assets section requires a licences screen that does not exist.** The OFL text for IBM Plex Sans Thai Looped must be reachable in-app, and the prototype has no Settings or About screen to host it — same blocker as the language row. Both land wherever Settings eventually lives.
5. **Thai copy needs native review**, particularly ingredient descriptions and NOVA/UPF terminology. Locked terms are fixed; everything else is provisional — the invented-string list is in the chat log.
