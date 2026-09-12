import assert from "node:assert/strict";
import { test } from "node:test";
import { buildServingOptions, selectServing } from "../src/services/servingOptions";
import { buildMealLogResponse } from "../src/services/mealLogSummary";

const label = {
  serving_size: "1 portion (240 ml)", serving_quantity: 240,
  product_quantity: 33, product_quantity_unit: "g",
  nutriments: { proteins_serving: 17, "energy-kcal_serving": 70, fat_serving: 0 },
};
test("VITADAY: reject erroneous 33 g package; explicit 480 mL gives 34 g protein", () => {
  const options = buildServingOptions(label, "open_food_facts");
  assert.equal(options.packageQuantity, null);
  const one = selectServing(options, "serving", undefined);
  assert.equal(one.basisQuantity, 240);
  assert.equal(one.nutritionSnapshot.proteins_100g! * 2.4, 17);
  const whole = selectServing(options, "package", 480);
  assert.equal(whole.nutritionSnapshot.proteins_100g! * 4.8, 34);
  assert.equal(whole.nutritionSnapshot["energy-kcal_100g"]! * 4.8, 140);
  assert.equal(whole.nutritionSnapshot.fat_100g, 0);
  assert.equal(whole.nutritionSnapshot.fiber_100g, null);
});
test("unknown serving size is not inferred from quantity or nutrient claims", () => {
  const options = buildServingOptions({ product_quantity: 480, nutriments: { proteins_100g: 7 } }, "catalog");
  assert.equal(options.servingQuantity, null);
  assert.throws(() => selectServing(options, "serving", undefined));
});
test("mass and volume cannot be silently interchanged; bad inputs rejected", () => {
  const options = buildServingOptions(label, "open_food_facts");
  for (const value of [0, -1, NaN, Infinity, "480", 33, 100001]) {
    assert.throws(() => selectServing(options, "package", value));
  }
  assert.throws(() => selectServing(options, "unknown", 480));
});
test("ordinary multi-serving package and per-100 fallback", () => {
  const options = buildServingOptions({ serving_size: "30 g", serving_quantity: 30,
    product_quantity: 90, product_quantity_unit: "g", nutriments: { proteins_100g: 10 } }, "open_food_facts");
  assert.equal(options.nutrients.proteins_100g, 3);
  assert.equal(options.packageQuantity, 90);
  assert.equal(selectServing(options, "package", 90).nutritionSnapshot.proteins_100g, 10);
});

test("saved nutrition snapshot overrides changed catalog; missing nutrients stay unknown", () => {
  const basis = selectServing(buildServingOptions(label, "open_food_facts"), "package", 480);
  const result = buildMealLogResponse("2026-09-09", [{
    id: "snapshot", barcode: "8859015707532", portions: 1, meal_type: "snack", logged_at: "2026-09-09T08:00:00Z",
    nutrition_basis: "package", basis_quantity: 480, basis_quantity_unit: "ml",
    nutrition_snapshot: basis.nutritionSnapshot,
    products: { name_en: "VITADAY", name_th: null, brand: null, quantity: "33 g", nova_group: 4,
      nutriscore_grade: null, nutriments: { proteins_100g: 999 } },
  }]);
  assert.equal(result.summary.protein, 34);
  assert.equal(result.summary.cal, 140);
  assert.equal(result.summary.fiber, null);
  assert.equal(result.summary.fat, 0);
});
