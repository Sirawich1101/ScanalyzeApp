const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(require('node:path').join(__dirname, '../lib/productGuidance.ts'), 'utf8');
const exported = {};
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: exported, process: { env: {} } });
const { nutritionGrade, dailyNutritionContext, filterForAllergies, summaryCopy, alternativeAnalysis } = exported;
test('repeated cached-image load/error events preserve state identity (no render loop)', () => {
  const initial = ['8853002305367'];
  assert.equal(exported.rememberImage(initial, '8853002305367'), initial);
  const next = exported.rememberImage(initial, '5411188115533');
  assert.equal(next.length, 2); assert.notEqual(next, initial);
});
test('released guidance defaults on, but fictional demo defaults off', () => {
  assert.equal(exported.productGuidanceEnabled, true);
  assert.equal(exported.guidancePreviewEnabled, false);
});
test('daily context counts saved entries, not portions or scan frequency', () => {
  const result = dailyNutritionContext([{ nutriScore: 'd', portions: 3 }, { nutriScore: 'E' }, { nutriScore: 'd' }, { nutriScore: 'B' }, { nutriScore: null }, { nutriScore: 'unknown' }]);
  assert.equal(result.lessFavorable, 3); assert.equal(result.known, 4); assert.equal(result.unknown, 2); assert.equal(result.total, 6);
});
test('A/B with NOVA 4 is not counted as less favorable nutrition', () => {
  assert.equal(dailyNutritionContext([{ nutriScore: 'A', nova: 4 }, { nutriScore: 'B', nova: 4 }]).lessFavorable, 0);
});
test('zero entries and unknown ratings are not invented grades', () => {
  assert.equal(dailyNutritionContext([]).total, 0);
  for (const value of [null, 'unknown', 'A+', 'AB', 'F', 0]) assert.equal(nutritionGrade(value), null);
});
test('nutrition, processing and environment stay independent in the summary', () => {
  for (const th of [false, true]) {
    const copy = summaryCopy({ nutriGrade: 'B', greenGrade: 'A', details: { nova: 4 } }, th);
    assert.match(copy.headline, th ? /โภชนาการดี.*แปรรูปสูง/ : /Good nutrition.*ultra-processed/);
    assert.ok(copy.brief.length < 70);
    assert.match(copy.processing, /NOVA 4/); assert.match(copy.environment, /Green-Score A/);
    assert.match(copy.balance, th ? /ปริมาณและอาหารโดยรวม/ : /portion size.*overall eating pattern/);
    assert.doesNotMatch(copy.balance, /safe|unhealthy|times per week/i);
  }
});
test('unknown score copy makes no favorable/unfavorable verdict', () => {
  assert.match(summaryCopy(undefined, false).headline, /unavailable/);
  assert.equal(summaryCopy({ nutriGrade: 'unknown' }, false).balance, null);
});
test('filter excludes known allergen/trace matches and insufficient source data', () => {
  const products = [{ barcode: 'soy', allergenDataKnown: true, allergens: ['ถั่วเหลือง'] }, { barcode: 'milk', allergenDataKnown: true, allergens: ['นม'] }, { barcode: 'unknown', allergenDataKnown: false, allergens: [] }];
  const result = filterForAllergies(products, ['ถั่วเหลือง']);
  assert.equal(result.length, 1); assert.equal(result[0].barcode, 'milk');
  assert.equal(filterForAllergies(products, null).length, 3); // Still not a safety claim.
});
test('opening a recommendation preserves fresh allergy status and unknown matches', () => {
  assert.equal(alternativeAnalysis({ found: false }), null);
  const result = alternativeAnalysis({ found: true, product: { barcode: '8853002305367', name: 'DNA', imageUrl: null, ingredients: [], novaGroup: 4, trafficLight: 'red', allergensInProduct: ['ถั่วเหลือง'], allergensVerified: true }, allergenCheckStatus: 'source_unreliable', myAllergenMatches: null });
  assert.equal(result.myAllergenMatches, null); assert.equal(result.allergenCheckStatus, 'source_unreliable');
  assert.equal(result.nutriscoreGrade, null);
});
