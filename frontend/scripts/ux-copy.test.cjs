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
test('short English/Thai action labels preserve destructive and consent warnings', () => {
  const { en, th } = load('lib/i18n/translations.ts');
  for (const language of [en, th]) {
    assert.ok(language.addToMealLogButton.length <= 20);
    assert.ok(language.deleteAccountConfirmBody.length > 40);
  }
  assert.match(read('app/scan.tsx'), /OpenAI/);
  assert.match(read('app/add-to-meal-log.tsx'), /disabled=\{mealType === null \|\| !portion.ready \|\| !confirmed \|\| loadingOptions\}/);
});
