import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeOffScores, scoreDetails } from "../src/routes/productScores";

test("details preserve zero and distinguish missing values", () => {
  const d = scoreDetails({ nutriscore_data: { components: { negative: [{ id: "salt", points: 0, points_max: 20, value: 0, unit: "g" }] } } });
  assert.equal(d.negative[0].points, 0);
  assert.equal(d.negative[0].value, 0);
  assert.equal(d.co2PerKg, null);
  assert.equal(d.nova, null);
  assert.deepEqual(d.additives, []);
});
test("carbon remains per kg, without inventing a per-package footprint", () => {
  const d = scoreDetails({ ecoscore_data: { agribalyse: { co2_total: 1.51 }, missing: { packagings: 1, origins: 1 } } });
  assert.equal(d.co2PerKg, 1.51);
  assert.equal(d.packagingMissing, true);
  assert.equal(d.originsMissing, true);
});

test("OFF scores remain independent", () => {
  assert.deepEqual(normalizeOffScores({ ecoscore_grade: "d", nutriscore_grade: "a" }), { greenGrade: "D", nutriGrade: "A" });
});
test("Missing/unknown/not-applicable scores never become a grade", () => {
  for (const grade of [undefined, null, "unknown", "not-applicable", "", 0, "g"]) {
    assert.equal(normalizeOffScores({ ecoscore_grade: grade }).greenGrade, null);
  }
});
test("Green-score extended grades are not constrained to Nutri-Score scale", () => {
  assert.equal(normalizeOffScores({ ecoscore_grade: "a-plus" }).greenGrade, "A+");
  assert.equal(normalizeOffScores({ ecoscore_grade: "f", nutriscore_grade: "f" }).nutriGrade, null);
  assert.equal(normalizeOffScores({ ecoscore_grade: "f" }).greenGrade, "F");
});
