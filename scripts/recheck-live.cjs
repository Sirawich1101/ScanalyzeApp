// Manual incident acceptance only. NEVER schedule this script: it writes its
// own disposable test profile/scan/meal and removes only that generated user.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { parse } = require('../backend/node_modules/dotenv');
const { createClient } = require('../backend/node_modules/@supabase/supabase-js');
const root = path.resolve(__dirname, '..');
const targets = {
  mobile: { origin: 'https://scanalyze-staging-api.onrender.com', server: 'backend/.env.staging', browser: 'frontend/.env.staging' },
  web: { origin: 'https://scanalyzewebapp.canalyze-pp.workers.dev', server: 'backend/.env', browser: 'frontend/.env' },
};
async function recheck(name) {
  assert.ok(Object.hasOwn(targets, name), 'Choose mobile or web explicitly');
  const target = targets[name];
  const server = parse(readFileSync(path.join(root, target.server)));
  const browser = parse(readFileSync(path.join(root, target.browser)));
  assert.equal(server.SUPABASE_URL, browser.EXPO_PUBLIC_SUPABASE_URL, 'Do not cross databases');
  const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(server.SUPABASE_URL, server.SUPABASE_SERVICE_ROLE_KEY, clientOptions);
  const auth = createClient(server.SUPABASE_URL, browser.EXPO_PUBLIC_SUPABASE_ANON_KEY, clientOptions);
  const report = { service: name, checks: [], cleanup: false, passed: false };
  let userId, token;
  async function api(method, route, body, expected) {
    const response = await fetch(target.origin + route, {
      method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60000),
    });
    assert.equal(response.status, expected, `${method} ${route} returned ${response.status}`);
    return response.json();
  }
  try {
    const email = `scanalyze-incident-${randomUUID()}@example.invalid`;
    const password = randomBytes(32).toString('base64url');
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true,
      user_metadata: { incident_qa: true, display_name: 'Disposable incident QA' } });
    if (created.error) throw Error(`Create disposable account: ${created.error.code}`);
    userId = created.data.user.id;
    const signedIn = await auth.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw Error(`QA sign-in: ${signedIn.error.code}`);
    token = signedIn.data.session.access_token;
    report.checks.push('password sign-in');
    await api('PUT', '/api/me', { displayName: 'Disposable incident QA', age: 25, heightCm: 170,
      weightKg: 65, goal: 'maintain_health', gender: 'other', activityLevel: 'moderate' }, 200);
    const profile = await api('GET', '/api/me', undefined, 200);
    assert.equal(profile.displayName, 'Disposable incident QA');
    report.checks.push('profile write/read');
    const barcode = '8859015707532';
    const scan = await api('POST', '/api/scan', { barcode }, 200);
    assert.equal(scan.found, true);
    const history = await api('GET', '/api/scan-history', undefined, 200);
    assert.ok(history.scans.some(scan => scan.barcode === barcode));
    report.checks.push('barcode scan and scan history');
    const options = await api('GET', `/api/meal-log/serving-options/${barcode}`, undefined, 200);
    assert.ok(Object.values(options.per100Nutrients).some(value => value !== null));
    assert.ok(['g', 'ml'].includes(options.nutritionUnit));
    const meal = { barcode, requestId: randomUUID(), portions: 1, mealType: 'snack', servingMode: 'amount',
      amountQuantity: 120, amountUnit: options.nutritionUnit, servingVersion: options.version };
    const saved = await api('POST', '/api/meal-log', meal, 201);
    const replay = await api('POST', '/api/meal-log', meal, 200);
    assert.equal(saved.id, replay.id);
    const meals = await api('GET', '/api/meal-log', undefined, 200);
    assert.equal(meals.entries.length, 1);
    const entry = meals.entries[0];
    assert.equal(entry.id, saved.id);
    for (const [field, key] of Object.entries({ cal: 'energy-kcal_100g', protein: 'proteins_100g',
      carbs: 'carbohydrates_100g', fat: 'fat_100g', fiber: 'fiber_100g' })) {
      const per100 = options.per100Nutrients[key];
      if (per100 === null) assert.equal(entry[field], null);
      else assert.ok(Math.abs(entry[field] - per100 * 1.2) < 0.00001, field);
    }
    report.checks.push('serving data', 'meal save and idempotent retry', 'meal history and nutrition snapshot');
    report.passed = true;
  } catch (error) {
    report.error = error.message;
  } finally {
    if (userId) {
      const removed = await admin.auth.admin.deleteUser(userId);
      if (removed.error) throw Error(`Cleanup disposable QA user: ${removed.error.code}`);
      const remaining = await admin.from('meal_log_entries').select('id', { head: true, count: 'exact' }).eq('user_id', userId);
      if (remaining.error) throw Error(`Cleanup verification: ${remaining.error.code}`);
      assert.equal(remaining.count, 0);
      report.cleanup = true;
    }
  }
  return report;
}
if (require.main === module) {
  recheck(process.argv[2]).then(report => {
    console.log(JSON.stringify(report, null, 2));
    if (!report.passed || !report.cleanup) process.exitCode = 1;
  }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
