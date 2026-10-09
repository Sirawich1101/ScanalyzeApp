const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
function load(name, mocks = {}, env = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(read(name), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports, process: { env }, require: name => name in mocks ? mocks[name] : require(name),
  });
  return exports;
}
test('secondary details are collapsed, accessible and reversible', () => {
  let open = false;
  const { DetailsDisclosure } = load('components/ui/DetailsDisclosure.tsx', {
    react: { useState: () => [open, update => { open = update(open); }] },
    'react-native': { View: 'View', Text: 'Text', Pressable: 'Pressable' },
    '@/lib/i18n': { useLanguage: () => ({ language: 'th' }) },
    '@/lib/theme/AppearanceProvider': { useAppearance: () => ({ colors: {} }) },
    '@/lib/theme/useType': { useType: () => () => ({}) },
    '@/lib/theme/tokens': { space: { sm: 8 } },
  });
  const render = () => DetailsDisclosure({ children: 'Full explanation' });
  let tree = render(); let button = tree.props.children[0];
  assert.equal(button.props.accessibilityState.expanded, false);
  assert.equal(button.props['aria-expanded'], false);
  assert.equal(button.props.style.minHeight, 44);
  assert.equal(tree.props.children[1], null);
  button.props.onPress(); tree = render();
  assert.equal(tree.props.children[1].props.children, 'Full explanation');
  assert.equal(tree.props.children[0].props.accessibilityState.expanded, true);
  assert.equal(tree.props.children[0].props['aria-expanded'], true);
  tree.props.children[0].props.onPress();
  assert.equal(render().props.children[1], null);
});
test('guidance release excludes the fictional demo unless separately opted in', () => {
  assert.equal(load('lib/productGuidance.ts').guidancePreviewEnabled, false);
  assert.equal(load('lib/productGuidance.ts', {}, { EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED: 'true' }).guidancePreviewEnabled, true);
  assert.equal(load('lib/productGuidance.ts', {}, { EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED: 'true', EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED: 'false' }).guidancePreviewEnabled, false);
  assert.match(read('app/index.tsx'), /guidancePreviewEnabled \? <Button/);
  assert.match(read('app/guidance-preview.tsx'), /if \(!guidancePreviewEnabled\)/);
});
test('the food-log action is outside the scrolling result and allergens stay visible', () => {
  const s = read('app/product-analysis.tsx');
  const button = s.indexOf('variant="primary" onPress={handleAddToMealLog}');
  assert.ok(s.lastIndexOf('</ScrollView>', button) > s.lastIndexOf('<ScrollView', button));
  assert.ok(s.indexOf('<AllergenAlertsCard result={result} />') < s.indexOf('<ProductGuidance key='));
});

function analysisHarness(result) {
  const pushed = [];
  let backCount = 0;
  const { default: ProductAnalysis } = load('app/product-analysis.tsx', {
    react: { useMemo: fn => fn(), useState: () => [0, () => {}] },
    'expo-router': {
      useLocalSearchParams: () => ({ result: JSON.stringify(result) }),
      useRouter: () => ({ push: route => pushed.push(route), back: () => { backCount++; } }),
    },
    'react-native': { Image: 'Image', Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View' },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '@/lib/useCachedResource': { useCachedResource: () => ({ status: 'ready', data: null, reload: () => {} }) },
    '@/components/ui/Button': { Button: 'Button' },
    '@/components/ui/Card': { Card: 'Card' },
    '@/components/ui/Icon': { Icon: 'Icon' },
    '@/components/ui/ListRow': { ListRowIconTile: 'ListRowIconTile' },
    '@/components/ui/NavBar': { NavBar: 'NavBar' },
    '@/components/ui/Segmented': { Segmented: 'Segmented' },
    '@/components/ProductScores': { ProductScores: 'ProductScores' },
    '@/components/ProductGuidance': { ProductGuidance: 'ProductGuidance' },
    '@/components/CachedDataNotice': { CachedDataNotice: 'CachedDataNotice' },
    '@/lib/productGuidance': { productGuidanceEnabled: true },
    '@/lib/labelAnalysis': load('lib/labelAnalysis.ts'),
    '@/lib/api': { getMyProfile: () => {} },
    '@/lib/goals': { GOALS: [] },
    '@/lib/i18n': { useLanguage: () => ({ t: key => key, language: 'en' }) },
    '@/lib/productDisplay': {},
    '@/lib/theme/AppearanceProvider': { useAppearance: () => ({ colors: {} }) },
    '@/lib/theme/tokens': { radius: {}, scoreColors: { upf: {} }, space: {} },
    '@/lib/theme/useType': { useType: () => () => ({}) },
  });
  const tree = ProductAnalysis();
  const footer = tree.props.children.at(-1);
  return { footer, pushed, backCount: () => backCount };
}

test('Log food and Scan Another use equally sized full-width shared buttons', () => {
  const h = analysisHarness({ barcode: 'test-barcode', name: 'Test food', nutrimentsAvailable: true, keyNotes: [] });
  const [log, scan] = h.footer.props.children;
  assert.equal(log.type, 'Button');
  assert.equal(scan.type, 'Button');
  assert.equal(log.props.height, 56);
  assert.equal(scan.props.height, log.props.height);
  assert.equal(log.props.variant, 'primary');
  assert.equal(scan.props.variant, 'secondary');
  assert.equal(scan.props.title, 'scanAnotherButton');
  log.props.onPress();
  assert.equal(h.pushed[0].pathname, '/add-to-meal-log');
  scan.props.onPress();
  assert.equal(h.backCount(), 1);
});

test('removing the missing-product banner preserves barcode-to-label recovery and label logging', () => {
  assert.doesNotMatch(read('app/product-analysis.tsx'), /scanLabelIncomplete/);
  const missing = { barcode: 'test-barcode', name: 'Original food', nutrimentsAvailable: false, novaGroup: null, keyNotes: [] };
  const recovery = analysisHarness(missing);
  assert.equal(recovery.footer.props.children[0].props.title, 'scanLabelButton');
  recovery.footer.props.children[0].props.onPress();
  assert.equal(recovery.pushed[0].pathname, '/scan');
  assert.equal(recovery.pushed[0].params.mode, 'label');
  assert.equal(JSON.parse(recovery.pushed[0].params.labelContext).name, missing.name);

  const label = { ...missing, barcode: null, source: 'label', labelLogToken: 'mock-receipt' };
  const logging = analysisHarness(label);
  assert.equal(logging.footer.props.children[0].props.title, 'addToMealLogButton');
  logging.footer.props.children[0].props.onPress();
  assert.equal(logging.pushed[0].pathname, '/add-to-meal-log');
  assert.equal(JSON.parse(logging.pushed[0].params.labelResult).labelLogToken, label.labelLogToken);
});

test('product guidance contains suggestions but no daily-log read or attribution bar', () => {
  const source = read('components/ProductGuidance.tsx');
  assert.doesNotMatch(source, /DailyNutritionNote|getMealLog|mealLogResource|useCachedResource|FROM TODAY/);
  assert.doesNotMatch(source, /Data: Open Food Facts|CC BY-SA/);
  assert.match(source, /<RecommendationCards/);
  assert.match(source, /Check labels and allergens before choosing/);
  assert.match(source, /Your allergy profile could not be loaded/);
});

test('source and image credits remain accessible in Terms with working links', () => {
  const source = read('app/legal.tsx');
  assert.match(source, /Data sources and licences/);
  assert.match(source, /Open Food Facts and its contributors/);
  assert.match(source, /ODbL \/ Database Contents License/);
  assert.match(source, /CC BY-SA/);
  assert.match(source, /url: "https:\/\/openfoodfacts.org"/);
  assert.match(source, /license-be-on-the-legal-side/);
  assert.match(source, /accessibilityRole="link"/);
  assert.match(source, /Linking.openURL\(link.url\).catch/);
});
test('short English/Thai action labels preserve destructive and consent warnings', () => {
  const { en, th } = load('lib/i18n/translations.ts');
  for (const language of [en, th]) {
    assert.ok(language.addToMealLogButton.length <= 20);
    assert.ok(language.deleteAccountConfirmBody.length > 40);
  }
  assert.match(read('app/scan.tsx'), /OpenAI/);
  assert.match(read('app/add-to-meal-log.tsx'), /disabled=\{mealType === null \|\| !portion.ready \|\| !confirmed \|\| loadingOptions\}/);
});
