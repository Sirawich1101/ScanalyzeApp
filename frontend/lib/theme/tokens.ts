/**
 * Scanalyze — design tokens
 * Expo / React Native + TypeScript. Single source of truth.
 * Values are in points (RN density-independent px), identical to the 393×852 mockup.
 */

export type Appearance = 'light' | 'dark';

/* ── colour ───────────────────────────────────────────────────────── */

const palette = {
  light: {
    canvas: '#FAF4EC',
    surface1: '#FFFFFF',
    surface2: '#F4EDE3',
    surface3: '#EBE1D4',
    hairline: 'rgba(28,74,67,0.10)',
    /* Brand roles are SEMANTIC, not numeric. A numeric ramp inverts in dark
     * (900 would be the lightest value) and lies about which token is primary. */
    brandPrimary: '#1C4A43',    // buttons, active tab, links, titles
    brandPressed: '#10302C',    // pressed / deepest
    brandSecondary: '#2E7268',  // lower-emphasis brand text, standalone progress fill
    brandBorder: '#7FB3AA',     // selected-chip border, outlined secondary
    brandSurface: '#DCEAE6',    // tint fills: selected chip, PRO badge, Upgrade pill
    onBrand: '#FFFFFF',
    /** Progress fills ONLY, and only when a numeric label sits beside the bar.
     *  1.92:1 on surface-2 — a label-less bar must use progressFillStandalone. */
    accentMint: '#57BFA8',
    progressFillStandalone: '#2E7268', // 4.85:1 on surface-2
    text1: '#14211F',
    text2: '#5A6663',
    text3: '#666E6A', // darkened from #8A938F; #8A938F fails 4.5:1 on canvas (2.94)
    success: '#17864F',
    warning: '#C97A16',
    danger: '#D9422E',
    info: '#2E6FD9',
    scrim: 'rgba(10,26,24,0.42)',
    glass: 'rgba(250,244,236,0.72)',
    glassTopHighlight: 'rgba(255,255,255,0.55)',
    glassBottomEdge: 'rgba(16,48,44,0.06)',
  },
  dark: {
    canvas: '#0E1513',
    surface1: '#171F1D',
    surface2: '#202A28',
    surface3: '#2A3633',
    hairline: 'rgba(255,255,255,0.10)',
    brandPrimary: '#4FA394',    // 5.60:1 on surface-1
    brandPressed: '#6FBCAD',    // dark presses LIGHTER, not darker — 7.58:1
    brandSecondary: '#7FCBBC',  // 8.94:1 on surface-1
    brandBorder: 'rgba(79,163,148,0.45)',
    brandSurface: 'rgba(79,163,148,0.16)',
    onBrand: '#08110F',
    accentMint: '#57BFA8',      // 6.62:1 on surface-2 — passes unaided in dark
    progressFillStandalone: '#4FA394', // 4.92:1 on surface-2
    text1: '#F2EFE9',
    text2: '#A9B3AF',
    text3: '#77817D',
    success: '#35B06E',
    warning: '#E0A24A',
    danger: '#FF6B57',
    info: '#6E9BFF',
    scrim: 'rgba(4,10,9,0.52)',
    glass: 'rgba(20,28,26,0.68)',
    glassTopHighlight: 'rgba(255,255,255,0.10)',
    glassBottomEdge: 'rgba(0,0,0,0.30)',
  },
} as const;

/**
 * A mapped type, not `typeof palette.light` — the naive form pins every field to
 * light's literal string values (e.g. canvas must be exactly "#FAF4EC"), so dark's
 * differently-valued strings fail to satisfy it even though the shapes match.
 * Widening each field to `string` keeps the key set exact while accepting either
 * appearance's values. light/dark share the same 24 keys, checked structurally below.
 */
export type ColorTokens = { [K in keyof typeof palette.light]: string };

/** Standards-based, identical in both appearances. Never re-tint to fit the palette. */
export const scoreColors = {
  nutri: {
    A: { fill: '#1E8F4E', on: '#FFFFFF' },
    B: { fill: '#85BB2F', on: '#14211F' },
    C: { fill: '#F2C300', on: '#14211F' },
    D: { fill: '#EE8100', on: '#14211F' }, // deviation: white on #EE8100 = 2.70:1, fails
    E: { fill: '#E63E11', on: '#FFFFFF' },
  },
  nova: {
    1: { fill: '#17864F', on: '#FFFFFF' },
    2: { fill: '#85BB2F', on: '#14211F' },
    3: { fill: '#EE8100', on: '#14211F' }, // same deviation as Nutri-Score D
    4: { fill: '#E63E11', on: '#FFFFFF' },
  },
  upf: { low: 'success', moderate: 'warning', high: 'danger' },
} as const;

/* ── layout ───────────────────────────────────────────────────────── */

export const space = { base: 4, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const layout = {
  screenWidth: 393,
  screenHeight: 852,
  safeTop: 59,
  safeBottom: 34,
  screenMargin: 20,
  sectionGap: 28,
  cardPadding: 16,
  tabBarHeight: 83,
  navBarHeight: 52,
  fabSize: 60,
  fabInsetRight: 20,
  fabAboveTabBar: 20,
} as const;

export const radius = {
  card: 20,
  sheetContent: 20,
  tile: 12,
  button: 14,
  input: 14,
  sheetTop: 28,
  pill: 999,
  badge: 999,
  avatar: 999,
  fab: 999,
} as const;
/** Concentric rule: inner radius = outer radius − padding. */
export const concentric = (outer: number, padding: number) => Math.max(0, outer - padding);

/* ── elevation ────────────────────────────────────────────────────── */

export type RNShadow = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

/**
 * Design uses two stacked shadows; RN supports one. Each level ships the
 * single-layer RN approximation plus the exact CSS for web/Expo web.
 * Dark mode expresses elevation as a LIGHTER SURFACE — use elevationSurface().
 */
export const elevation: Record<'E0' | 'E1' | 'E2' | 'E3', { rn: RNShadow | null; css: string }> = {
  E0: { rn: null, css: 'none /* 1px hairline border instead */' },
  E1: {
    rn: { shadowColor: '#10302C', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.07, shadowRadius: 14, elevation: 2 },
    css: '0 1px 2px rgba(16,48,44,0.04), 0 6px 20px rgba(16,48,44,0.06)',
  },
  E2: {
    rn: { shadowColor: '#10302C', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 6 },
    css: '0 2px 6px rgba(16,48,44,0.06), 0 14px 34px rgba(16,48,44,0.10)',
  },
  E3: {
    rn: { shadowColor: '#10302C', shadowOffset: { width: 0, height: 24 }, shadowOpacity: 0.22, shadowRadius: 44, elevation: 16 },
    css: '0 8px 20px rgba(16,48,44,0.10), 0 32px 64px rgba(16,48,44,0.20)',
  },
};

/**
 * Dark elevation: step the surface, keep the hairline, drop the shadow.
 * Level 0 is FLUSH — it sits on the canvas and takes a hairline, so it must not
 * return surface-1, or a flush element and a card become indistinguishable in dark.
 */
export const elevationSurface = (level: 0 | 1 | 2 | 3, c: ColorTokens) =>
  [c.canvas, c.surface1, c.surface2, c.surface3][level];

/**
 * expo-glass-effect <GlassView> — navigation layer only, never on content.
 * Native props are glassEffectStyle ('clear' | 'regular'), tintColor, isInteractive.
 * There is NO blur-radius or saturation prop: glassBlur / glassSaturate below are
 * the Expo WEB fallback only (backdrop-filter), not native inputs.
 */
export const material = {
  web: { backdropBlur: 28, backdropSaturate: 1.8 },
  scrimBlur: 12,
  expoModule: 'expo-glass-effect',
  surfaces: {
    tabBar:           { glassEffectStyle: 'regular', isInteractive: true,  tintColor: 'glass' },
    scanAction:       { glassEffectStyle: 'regular', isInteractive: true,  tintColor: 'brandPrimary' },
    scannerTopRow:    { glassEffectStyle: 'clear',   isInteractive: true,  tintColor: 'rgba(20,28,26,0.62)' },
    scannerSegmented: { glassEffectStyle: 'clear',   isInteractive: true,  tintColor: 'rgba(20,28,26,0.62)' },
    scannerControls:  { glassEffectStyle: 'clear',   isInteractive: true,  tintColor: 'rgba(250,250,248,0.16)' },
    sheetChrome:      { glassEffectStyle: 'regular', isInteractive: false, tintColor: 'glass' },
  },
} as const;
export type GlassSurface = keyof typeof material.surfaces;

/* ── type ─────────────────────────────────────────────────────────── */

export const fonts = {
  latin: { regular: 'System', medium: 'System', semibold: 'System', bold: 'System' }, // SF Pro
  // Swapped from IBM Plex Sans Thai Looped: it drops the mai-ek tone mark on
  // สระ-ue combinations (e.g. "เพื่อ" → "เพือ"), confirmed reproducible in the
  // real production code path. Anuphan (same Cadson Demak metrics family,
  // loopless sibling, OFL) renders the same strings with the mark intact.
  thai: {
    regular: 'Anuphan-Regular',
    medium: 'Anuphan-Medium',
    semibold: 'Anuphan-SemiBold',
    bold: 'Anuphan-Bold',
  },
} as const;

export type TypeRole =
  | 'largeTitle' | 'title1' | 'title2' | 'title3' | 'headline'
  | 'body' | 'callout' | 'subhead' | 'footnote' | 'caption' | 'tabLabel';

export type FontWeightToken = '400' | '500' | '600' | '700';

/**
 * fontFamily is REQUIRED. A bundled family does not respond to fontWeight on RN —
 * it falls back to the system face or synthesises. Always ship the resolved face.
 */
export type TypeStyle = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeightToken;
  letterSpacing: number;
};

const latinType: Record<TypeRole, TypeStyle> = {
  largeTitle:  { fontFamily: fonts.latin.bold, fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.4 },
  title1:      { fontFamily: fonts.latin.bold, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  title2:      { fontFamily: fonts.latin.bold, fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: 0 },
  title3:      { fontFamily: fonts.latin.semibold, fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: 0 },
  headline:    { fontFamily: fonts.latin.semibold, fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: 0 },
  body:        { fontFamily: fonts.latin.regular, fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: 0 },
  callout:     { fontFamily: fonts.latin.regular, fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: 0 },
  subhead:     { fontFamily: fonts.latin.regular, fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: 0 },
  footnote:    { fontFamily: fonts.latin.regular, fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  caption:     { fontFamily: fonts.latin.regular, fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  tabLabel:    { fontFamily: fonts.latin.regular, fontSize: 10, lineHeight: 13, fontWeight: '400', letterSpacing: 0 },
};

/** Thai: opened line height for two marks above / one below; +1pt at body and smaller; tracking always 0. */
const thaiType: Record<TypeRole, TypeStyle> = {
  largeTitle:  { fontFamily: fonts.thai.bold, fontSize: 34, lineHeight: 44, fontWeight: '700', letterSpacing: 0 },
  title1:      { fontFamily: fonts.thai.bold, fontSize: 28, lineHeight: 38, fontWeight: '700', letterSpacing: 0 },
  title2:      { fontFamily: fonts.thai.bold, fontSize: 22, lineHeight: 30, fontWeight: '700', letterSpacing: 0 },
  title3:      { fontFamily: fonts.thai.semibold, fontSize: 20, lineHeight: 28, fontWeight: '600', letterSpacing: 0 },
  headline:    { fontFamily: fonts.thai.semibold, fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: 0 },
  body:        { fontFamily: fonts.thai.regular, fontSize: 18, lineHeight: 26, fontWeight: '400', letterSpacing: 0 },
  callout:     { fontFamily: fonts.thai.regular, fontSize: 17, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
  subhead:     { fontFamily: fonts.thai.regular, fontSize: 16, lineHeight: 23, fontWeight: '400', letterSpacing: 0 },
  footnote:    { fontFamily: fonts.thai.regular, fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0 },
  caption:     { fontFamily: fonts.thai.regular, fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  tabLabel:    { fontFamily: fonts.thai.regular, fontSize: 11, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
};

/** Tab labels switch weight, not size: inactive 400, active 600. */
export const tabLabelActiveWeight: FontWeightToken = '600';

export const typography = { latin: latinType, thai: thaiType } as const;

/**
 * Ordered largest → smallest. TypeRole is an unordered union, so "one step down"
 * is only computable against this array. Units resolve through stepDown().
 */
export const roleScale: readonly TypeRole[] = [
  'largeTitle', 'title1', 'title2', 'title3', 'headline',
  'body', 'callout', 'subhead', 'footnote', 'caption', 'tabLabel',
] as const;

/** One step down the ramp, clamped at the smallest role. */
export const stepDown = (role: TypeRole, steps = 1): TypeRole =>
  roleScale[Math.min(roleScale.indexOf(role) + steps, roleScale.length - 1)];

/** Numerals are Latin and tabular in every locale. */
export const numeric = {
  fontVariant: ['tabular-nums'] as const,
  neverThaiNumerals: true,
  /** Units render at stepDown(valueRole), coloured text2, never the value's weight. */
  unitStepDown: 1,
  unitColor: 'text2',
} as const;

/* ── motion ───────────────────────────────────────────────────────── */

/**
 * response/damping is the SwiftUI convention the design was authored in.
 * Reanimated 3 withSpring() takes duration (ms) + dampingRatio — both shipped
 * so nobody has to convert by eye. Use .reanimated on RN, .swiftui for parity checks.
 */
export const motion = {
  standard: {
    swiftui: { type: 'spring', response: 0.35, damping: 0.86 },
    reanimated: { duration: 350, dampingRatio: 0.86 },
  },
  sheet: {
    swiftui: { type: 'spring', response: 0.5, damping: 0.9 },
    reanimated: { duration: 500, dampingRatio: 0.9 },
    fromScale: 0.96,
    fromTranslateY: 24,
  },
  press:     { scale: 0.97, opacity: 0.92, durationMs: 120, easing: 'ease-out' },
  listStaggerMs: 40,
  listRise: 12,
  scoreRevealMs: 700,
  scoreHoldMs: 60,
  tabCrossfadeMs: 180,
  reduceMotionCrossfadeMs: 150,
} as const;

export const haptics = {
  selection: 'Haptics.ImpactFeedbackStyle.Light',
  scanSuccess: 'Haptics.NotificationFeedbackType.Success',
  scanFail: 'Haptics.NotificationFeedbackType.Error',
  goalSaved: 'Haptics.ImpactFeedbackStyle.Medium',
} as const;

export const a11y = { minTapTarget: 44, bodyContrast: 4.5, largeTextContrast: 3.0, disabledOpacity: 0.38 } as const;

/* ── export ───────────────────────────────────────────────────────── */

export const theme = {
  colors: palette,
  scoreColors,
  space,
  layout,
  radius,
  elevation,
  elevationSurface,
  material,
  fonts,
  typography,
  roleScale,
  stepDown,
  numeric,
  motion,
  haptics,
  a11y,
} as const;

export type Theme = typeof theme;
export const colorsFor = (a: Appearance): ColorTokens => palette[a];

/**
 * Reskin's outlined-secondary buttons (Login/Signup provider buttons) use a literal
 * `color-mix(in srgb, var(--b700) 45%, transparent)` border — brandPrimary at 45% alpha.
 * That's a different value than the brandBorder token in light mode (brandBorder is an
 * opaque hex there), so it can't be swapped for the token; compute it from the hex instead.
 */
export const withAlpha = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};
/**
 * Resolves size, line height, tracking AND the concrete font face.
 * Pass weight to override (e.g. an active tab label): the family is re-resolved
 * so Thai never falls back to the system face or synthesises a weight.
 */
export const typeFor = (
  script: 'latin' | 'thai',
  role: TypeRole,
  weight?: FontWeightToken,
): TypeStyle => {
  const base = typography[script][role];
  if (!weight || weight === base.fontWeight) return base;
  const faces = script === 'thai' ? fonts.thai : fonts.latin;
  const key = ({ '400': 'regular', '500': 'medium', '600': 'semibold', '700': 'bold' } as const)[weight];
  return { ...base, fontWeight: weight, fontFamily: faces[key] };
};

export default theme;
