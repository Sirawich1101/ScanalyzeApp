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
    const copy = summaryCopy({ nutriGrade: 'B', greenGrade: 'C', details: { nova: 4 } }, th);
    assert.equal(copy.lines.length, 3);
    assert.equal(copy.lines[0].text, th ? 'คุณภาพโภชนาการระดับดี' : 'Good nutritional quality');
    assert.equal(copy.lines[1].text, th ? 'อาหารผ่านการแปรรูปขั้นสูง' : 'Ultra-processed food');
    assert.equal(copy.lines[2].text, th ? 'ผลกระทบต่อสิ่งแวดล้อมปานกลาง' : 'Moderate environmental impact');
    assert.match(copy.processing, /NOVA 4/); assert.match(copy.environment, /Green-Score C/);
    assert.match(copy.balance, th ? /ปริมาณและอาหารโดยรวม/ : /portion size.*overall eating pattern/);
    assert.doesNotMatch(copy.balance, /safe|unhealthy|times per week/i);
  }
});
test('unknown score copy makes no favorable/unfavorable verdict', () => {
  assert.equal(summaryCopy(undefined, false).lines.length, 0);
  assert.match(summaryCopy(undefined, false).empty, /No rating data/);
  assert.match(summaryCopy(undefined, true).empty, /ไม่มีข้อมูล/);
  assert.equal(summaryCopy({ nutriGrade: 'unknown' }, false).balance, null);
});
test('all Nutri-Score grades have concise quality descriptions in English and Thai', () => {
  const en = ['Very good', 'Good', 'Moderate', 'Low', 'Very low'];
  const th = ['ดีมาก', 'ดี', 'ปานกลาง', 'ต่ำ', 'ต่ำมาก'];
  [...'ABCDE'].forEach((grade, index) => {
    assert.equal(summaryCopy({ nutriGrade: grade.toLowerCase() }, false).lines[0].text, `${en[index]} nutritional quality`);
    assert.equal(summaryCopy({ nutriGrade: grade }, true).lines[0].text, `คุณภาพโภชนาการระดับ${th[index]}`);
  });
});
test('NOVA 1–4 descriptions do not turn culinary ingredients into an overall health verdict', () => {
  const en = ['Unprocessed or minimally processed', 'Processed culinary ingredient', 'Processed food', 'Ultra-processed food'];
  const th = ['อาหารไม่แปรรูปหรือแปรรูปน้อย', 'ส่วนประกอบอาหารผ่านการแปรรูป', 'อาหารผ่านการแปรรูป', 'อาหารผ่านการแปรรูปขั้นสูง'];
  for (let nova = 1; nova <= 4; nova++) {
    assert.equal(summaryCopy({ details: { nova } }, false).lines[0].text, en[nova - 1]);
    assert.equal(summaryCopy({ details: { nova } }, true).lines[0].text, th[nova - 1]);
  }
});
test('Green-Score A+ to F describes environmental impact, never nutritional quality', () => {
  const grades = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'];
  const en = ['Very low', 'Low', 'Fairly low', 'Moderate', 'Fairly high', 'High', 'Very high'];
  const th = ['ต่ำมาก', 'ต่ำ', 'ค่อนข้างต่ำ', 'ปานกลาง', 'ค่อนข้างสูง', 'สูง', 'สูงมาก'];
  grades.forEach((grade, index) => {
    assert.equal(summaryCopy({ greenGrade: grade.toLowerCase() }, false).lines[0].text, `${en[index]} environmental impact`);
    assert.equal(summaryCopy({ greenGrade: grade }, true).lines[0].text, `ผลกระทบต่อสิ่งแวดล้อม${th[index]}`);
  });
  const tuna = summaryCopy({ nutriGrade: 'A', details: { nova: 1 }, greenGrade: 'F' }, true);
  assert.match(tuna.lines[0].text, /ดีมาก/); assert.match(tuna.lines[1].text, /แปรรูปน้อย/); assert.match(tuna.lines[2].text, /สูงมาก/);
});
test('every combination of absent ratings omits only the missing dimensions', () => {
  for (let mask = 0; mask < 8; mask++) for (const th of [false, true]) {
    const copy = summaryCopy({ nutriGrade: mask & 1 ? 'B' : null, details: { nova: mask & 2 ? 4 : null }, greenGrade: mask & 4 ? 'C' : null }, th);
    const expected = ['nutrition', 'processing', 'environment'].filter((_, i) => mask & (1 << i));
    assert.equal(JSON.stringify(copy.lines.map(line => line.key)), JSON.stringify(expected));
    assert.equal(copy.nutrition !== null, !!(mask & 1));
    assert.equal(copy.processing !== null, !!(mask & 2));
    assert.equal(copy.environment !== null, !!(mask & 4));
    for (const line of copy.lines) assert.ok(line.text.length < 50);
  }
});
test('invalid, non-applicable and malformed ratings are not used to invent a summary', () => {
  for (const invalid of [null, undefined, '', 'unknown', 'not-applicable', 'AB', 'G', 0, false, {}, ' A ']) {
    const copy = summaryCopy({ nutriGrade: invalid, greenGrade: invalid, details: { nova: invalid } }, false);
    assert.equal(copy.lines.length, 0);
    assert.equal(copy.balance, null);
  }
  for (const nova of ['4', 0, 5, 2.5, NaN, Infinity]) assert.equal(summaryCopy({ details: { nova } }, false).processing, null);
  assert.equal(summaryCopy({ nutriGrade: 'A+' }, false).nutrition, null);
  assert.equal(summaryCopy({ nutriGrade: 'F' }, false).nutrition, null);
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
