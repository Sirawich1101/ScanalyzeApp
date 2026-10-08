const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
function load(file, mocks = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, require: n => n in mocks ? mocks[n] : require(n) });
  return exports;
}
const label = { productName: null, brand: null, ingredients: ['水', '糖'], novaGroup: 4, trafficLight: 'red', confidence: 'high', allergensInProduct: [], allergensVerified: false, allergenCheckStatus: 'unknown_product', myAllergenMatches: null, keyNotes: [], nutrimentsAvailable: false, labelLogToken: 'receipt', labelNutrition: null };
test('barcode -> label preserves identity/image but never copies catalog ratings or invents nutrition', () => {
  const { labelAnalysis, needsLabel } = load('lib/labelAnalysis.ts');
  const original = { barcode: '12345678', name: 'Drink', brand: 'Brand', imageUrl: 'real-image', novaGroup: null, nutriscoreGrade: 'A', nutrimentsAvailable: false };
  assert.equal(needsLabel(original), true);
  const result = labelAnalysis(label, 'Unknown', original);
  assert.equal(result.barcode, original.barcode); assert.equal(result.name, 'Drink');
  assert.equal(result.imageUrl, 'real-image'); assert.equal(result.nutriscoreGrade, null);
  assert.equal(result.labelLogToken, 'receipt'); assert.equal(needsLabel(result), false);
  assert.equal(labelAnalysis(label, 'Unknown').barcode, null);
});
function harness(nutrition = null) {
  let cursor = 0, refCursor = 0, uuid = 0, posts = [], destination;
  const states = [], refs = [];
  const result = { ...label, source: 'label', name: 'Drink', labelNutrition: nutrition };
  let send = async () => {};
  const mocks = {
    react: { useState: initial => { const i = cursor++; if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial; return [states[i], v => { states[i] = typeof v === 'function' ? v(states[i]) : v; }]; },
      useRef: initial => { const i = refCursor++; return refs[i] ?? (refs[i] = { current: initial }); } },
    'react-native': { Text: 'Text', View: 'View', Platform: { OS: 'web' }, Keyboard: { dismiss() {} } },
    'expo-router': { useRouter: () => ({ back() {}, replace: to => { destination = to; } }) },
    'expo-crypto': { randomUUID: () => `uuid-${++uuid}` },
    '@/lib/api': { ApiRequestError: class extends Error {}, postLabelMealLog: async payload => { posts.push(payload); await send(); } },
    '@/lib/mealPortion': load('lib/mealPortion.ts'), '@/lib/i18n': { useLanguage: () => ({ language: 'en', t: key => key }) },
    '@/lib/theme/AppearanceProvider': { useAppearance: () => ({ colors: {} }) }, '@/lib/theme/useType': { useType: () => () => ({}) }, '@/lib/theme/tokens': { space: {} },
    './SessionExpiredNotice': { SessionExpiredNotice: 'Expired' },
  };
  for (const name of ['Button', 'Card', 'Chip', 'Input']) mocks[`./ui/${name}`] = { [name]: name };
  const { LabelMealForm } = load('components/LabelMealForm.tsx', mocks);
  function nodes(tree, output = []) { if (!tree) return output; if (Array.isArray(tree)) { tree.forEach(t => nodes(t, output)); return output; } if (typeof tree === 'object' && tree.props) { output.push(tree); nodes(tree.props.children, output); } return output; }
  const render = () => { cursor = 0; refCursor = 0; return LabelMealForm({ result, panel: 'Panel' }); };
  const find = (kind, predicate) => { const node = nodes(render()).find(t => t.type === kind && predicate(t.props)); assert.ok(node, kind); return node.props; };
  const save = () => find('Button', p => p.title === 'addToMealLogButton');
  const fill = () => { find('Chip', p => p.label === 'Snack').onPress(); if (!nutrition) find('Chip', p => p.label === 'mL').onPress(); find('Input', p => p.accessibilityLabel === 'Amount eaten').onChangeText('250'); find('Card', p => p.selected !== undefined).onPress(); };
  return { save, fill, find, posts, render, send: fn => { send = fn; }, destination: () => destination };
}
test('unknown-nutrition label meal can save after explicit amount, unit, meal and acknowledgement', async () => {
  const h = harness(); assert.equal(h.save().disabled, true);
  await h.save().onPress(); assert.equal(h.posts.length, 0);
  h.fill(); assert.equal(h.save().disabled, false); await h.save().onPress();
  assert.equal(h.posts[0].amountQuantity, 250); assert.equal(h.posts[0].amountUnit, 'ml');
  assert.equal(h.posts[0].confirmed, true); assert.equal(h.posts[0].barcode, undefined);
  assert.equal(h.destination(), '/meal-log');
});
test('label form retries with the same UUID, blocks double taps, and resets confirmation when amount changes', async () => {
  const h = harness(); h.fill(); let release;
  h.send(() => new Promise(r => { release = r; }));
  const button = h.save(); const pending = button.onPress(); await button.onPress();
  assert.equal(h.posts.length, 1); release(); await pending;
  h.send(async () => { throw new Error('timeout'); }); await h.save().onPress();
  assert.equal(h.posts[1].requestId, h.posts[0].requestId);
  h.find('Input', p => p.accessibilityLabel === 'Amount eaten').onChangeText('300'); assert.equal(h.save().disabled, true);
});
test('read label nutrition restricts units and does not depend on catalog serving data', () => {
  const h = harness({ quantity: 100, unit: 'ml', nutrients: { 'energy-kcal_100g': 40 }, per100Nutrients: { 'energy-kcal_100g': 40 } });
  assert.throws(() => h.find('Chip', p => p.label === 'grams'));
  h.fill(); assert.equal(h.save().disabled, false);
  assert.match(read('app/add-to-meal-log.tsx'), /if \(labelData \|\| !barcode\) return/);
  assert.match(read('app/scan.tsx'), /barcode \?\? undefined/);
  assert.match(read('components/ProductScores.tsx'), /result.source === "label"/);
  assert.match(read('components/ProductGuidance.tsx'), /if \(photo\) return/);
});
