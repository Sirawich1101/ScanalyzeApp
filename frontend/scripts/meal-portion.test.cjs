const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(require('node:path').join(__dirname, '../lib/mealPortion.ts'), 'utf8');
const exportsUnderTest = {};
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: exportsUnderTest });
const { parseAmount, portionState } = exportsUnderTest;
const options = { servingQuantity: null, unit: null, nutrients: { proteins_100g: null },
  per100Nutrients: { proteins_100g: 25, fat_100g: 0, fiber_100g: null }, nutritionUnit: 'g' };
test('amount accepts decimal commas, rejects blank, exponent, negative, infinity and unrealistic values', () => {
  assert.equal(parseAmount(' 85,5 '), 85.5);
  for (const value of ['', ' ', '0', '-1', '1e3', 'Infinity', '100001', '85 g']) assert.equal(parseAmount(value), null);
});
test('missing serving can be logged with a measured amount and matching unit', () => {
  const result = portionState(options, 'amount', 85, 'g', 1);
  assert.equal(result.ready, true);
  assert.equal(result.servingReady, false);
  assert.equal(result.nutrients.proteins_100g * result.factor, 21.25);
  assert.equal(result.nutrients.fat_100g, 0);
  assert.equal(result.nutrients.fiber_100g, null);
  assert.equal(portionState(options, 'amount', 85, 'ml', 1).ready, false);
  assert.equal(portionState(options, 'package', 185, 'g', 1).ready, false);
});
test('missing quantities, unknown units and absent nutrients do not enable Save', () => {
  assert.equal(portionState(options, 'amount', null, 'g', 1).ready, false);
  assert.equal(portionState({ ...options, nutritionUnit: null }, 'amount', 85, null, 1).ready, false);
  assert.equal(portionState({ ...options, per100Nutrients: { proteins_100g: null } }, 'amount', 85, 'g', 1).ready, false);
});
test('serving/package preview uses per-serving numbers, not per-100 numbers', () => {
  const result = portionState({ ...options, servingQuantity: 30, unit: 'g', nutrients: { proteins_100g: 3 } }, 'package', 90, 'g', 2);
  assert.equal(result.ready, true);
  assert.equal(result.nutrients.proteins_100g * result.factor, 18);
});
